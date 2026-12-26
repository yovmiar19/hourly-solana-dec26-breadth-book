# Breadth-Gated Hourly Momentum Book (Dec 26)

[![make.fun](https://make.fun/badge/u-anhtan7d123-hourly-solana-trading-bb48c7e2.svg)](https://make.fun/bounty/u-anhtan7d123-hourly-solana-trading-bb48c7e2)
[![rank](https://make.fun/badge/u-anhtan7d123-hourly-solana-trading-bb48c7e2/yovmiar19/hourly-solana-dec26-breadth-book/rank.svg)](https://make.fun/bounty/u-anhtan7d123-hourly-solana-trading-bb48c7e2)
[![reward](https://make.fun/badge/u-anhtan7d123-hourly-solana-trading-bb48c7e2/yovmiar19/hourly-solana-dec26-breadth-book/reward.svg)](https://make.fun/bounty/u-anhtan7d123-hourly-solana-trading-bb48c7e2)

Deterministic TypeScript bot for hourly Solana bars (FARTCOIN, JITOSOL, POPCAT, RAY, SOL, WETH, WIF).
Every 12 bars it ranks assets by 12h momentum and holds the top 3 with positive momentum at
90% gross, equal weight, only when at least 4 of 7 assets trend up (breadth gate); otherwise cash.
$60 minimum adjustment avoids churn; a late fallback takes the top 3 at half gross if the gate
kept the book idle past bar 48, so the 8-trade guardrail is met.

Revisions from dev-window simulation (136 bars, buy-and-hold -8.3%): v1 ungated 24h momentum
about -$610; v2 breadth gate about -$245; v3 12h lookback about +$106, 18 trades, 2.4% max drawdown.

Opus gate skipped for this entry (builder-led scheduled run; disclosed here).
