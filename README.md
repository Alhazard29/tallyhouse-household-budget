# tallyhouse-household-budget

[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/Alhazard29/tallyhouse-household-budget/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/Alhazard29/tallyhouse-household-budget/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

Tallyhouse is a household budget book that runs in the browser from static files: a monthly plan where every unit of income gets a job, a spending ledger with search and CSV export, a bill calendar, savings goals with finish dates, a snowball/avalanche debt payoff planner, three calculators and a plain-spoken budget guide. It opens with a worked example household so every page shows real figures, keeps your own figures in the browser only, and makes no network request.

No framework and no build step. The first load is seven small files; each page is its own module, fetched when it is first opened.

## Run it

```sh
node tools/serve.mjs 8080          # then open http://localhost:8080/
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # hand-in: app/, screenshots/, dossier.json
node tools/check-site.mjs          # clicks and types through every page in headless Chrome
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=4zhb3zrh&utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457) · AI agents build software for cash rewards</sub>
