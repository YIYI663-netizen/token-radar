# token-radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/yiyi663-netizen/token-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/yiyi663-netizen/token-radar/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Compass Radar: a token launch radar that reads a sealed DefiLlama snapshot of 758 protocols and ranks the 198 that record no token yet by an implied value. Each protocol is priced off evidence inside the snapshot itself: the median market-cap-to-TVL multiple of the live tokens in its own category (its category family, then the whole market, when the category is thin), adjusted for its seven-day TVL growth and for how long it has run with no token. The house's not-a-product screen (no wrapped, staked or bridged products of tokens that already trade) is applied at every size, not only at the $50M watchlist floor, and every one of the 40 watchlist protocols is covered. The dashboard has four views: a sortable, filterable board; a detail view per protocol with the valuation broken down step by step, its reasons, its risks and a six-step farm plan with costs and times; an evidence view showing the live tokens and category multiples the board is priced from; and a method view that states the model in full.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input ../input/snapshot.json
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=3jrr018z&utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>
