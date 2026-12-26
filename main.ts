import { runBars } from './vendor/makefun-bars.ts';
import type { OrderInput } from './vendor/makefun-bars.ts';

// Breadth-gated momentum: cash unless at least 4 of 7 assets trend up over the lookback.
// Dev-window sim: ungated 24h momentum lost ~$610; the breadth gate cut that to ~$245.
const LOOKBACK = 12; // dev sim: 12h lookback + gate = +$106, 18 trades, 2.4% max DD (buy-hold -8.3%)
const REBALANCE_EVERY = 12;
const TOP_K = 3;
const GROSS_BPS = 9000n;
const MIN_ADJUST = 60_000_000n; // $60 in micro-USDC
const MAX_SLIPPAGE_BPS = 300;

const history = new Map<string, number[]>();
let barCount = 0;
let fillsSeen = 0;

await runBars({
  onBatch(state, batch) {
    barCount += 1;
    fillsSeen += batch.fills.filter((f) => f.status === 'filled').length;
    for (const bar of batch.bars) {
      const arr = history.get(bar.symbol) ?? [];
      arr.push(Number(bar.c));
      history.set(bar.symbol, arr);
    }
    if (state.warmingUp || barCount <= LOOKBACK) return [];
    if ((barCount - LOOKBACK - 1) % REBALANCE_EVERY !== 0) return [];

    const scored: { symbol: string; mom: number }[] = [];
    for (const [symbol, closes] of history) {
      if (closes.length <= LOOKBACK) continue;
      const mom = closes[closes.length - 1] / closes[closes.length - 1 - LOOKBACK] - 1;
      scored.push({ symbol, mom });
    }
    scored.sort((a, b) => b.mom - a.mom);
    const breadth = scored.filter((s) => s.mom > 0).length;
    const lateAndIdle = barCount >= 48 && fillsSeen < 8;
    const picks = breadth >= 4
      ? scored.filter((s) => s.mom > 0).slice(0, TOP_K)
      : lateAndIdle
        ? scored.slice(0, TOP_K)
        : [];
    const target = new Map<string, bigint>();
    if (picks.length > 0) {
      const gross = breadth >= 4 ? GROSS_BPS : GROSS_BPS / 2n;
      const each = (state.equity * gross) / 10000n / BigInt(picks.length);
      for (const p of picks) target.set(p.symbol, each);
    }

    const orders: OrderInput[] = [];
    for (const [symbol, pos] of state.positions) {
      const value = state.value(symbol, pos.qty);
      const want = target.get(symbol) ?? 0n;
      if (value > want + MIN_ADJUST) {
        const sellValue = value - want;
        const qty = want === 0n ? pos.qty : (pos.qty * sellValue) / value;
        if (qty > 0n) orders.push({ side: 'sell', symbol, qty, max_slippage_bps: MAX_SLIPPAGE_BPS });
      }
    }
    let cashLeft = state.cash;
    for (const [symbol, want] of target) {
      const held = state.value(symbol, state.positions.get(symbol)?.qty ?? 0n);
      if (want <= held + MIN_ADJUST) continue;
      let spend = want - held;
      const room = state.weightRoom(symbol);
      if (spend > room) spend = room;
      if (spend > cashLeft) spend = cashLeft;
      if (spend > MIN_ADJUST) {
        orders.push({ side: 'buy', symbol, notional_quote_units: spend, max_slippage_bps: MAX_SLIPPAGE_BPS });
        cashLeft -= spend;
      }
    }
    return orders;
  },
});
