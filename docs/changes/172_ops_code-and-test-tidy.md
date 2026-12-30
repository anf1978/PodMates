# 172: Tests that pass on Windows, stricter checks and less leftover code

Date: 2026-12-30

## Summary

The last stage of the repo tidy: small repairs to the code, tests and automatic jobs that need no knowledge of the game. A weekly
data job that hangs is now stopped instead of running for hours, the tests pass on a Windows PC, and lint checks two rules that the
docs only described. Old comments and scripts left over from the November refactor are gone.

## What users see

Nothing.

## How it works

- **Time limits:** `rebuild-winrate-database.yml` stops after 90 minutes (it normally takes under 50, and once hung for six hours,
  `168`) and `rebuild-card-database.yml` after 15 (normally about a minute). A stopped job publishes nothing, so the site keeps the
  previous data.
- **Tests on Windows:** newer Node versions have their own `localStorage`, which hid the test browser's. `vite.config.js` switches it
  off in the test workers. Two tests built file paths in a way that only works on Linux, and the `auto-merge.sh` tests needed more
  time.
- **PriceScry scripts:** twelve files in `pipelines/pricescry/` decided whether they were being run with a comparison that is never
  true on Windows, so they did nothing there. They now use `isMain()` from `pipelines/lib/cli.mjs`, like the other pipelines.
- **Lint:** `eslint.config.js` now rejects a feature that imports another as `../other/…`, and checks the imports in every folder of
  `src/engine`. Nothing broke these rules. `import()` calls are still not checked.
- **Comments:** headers that described the refactor as unfinished now say what the code does. `speed.ts` said 2,000 simulated opening
  hands; it is 1,000. The dated fit results in `spark.ts` and `brackets.ts` are in the table below.
- **Removed:** `scripts/extract-bot-datasets.mjs` and `scripts/extract-static-datasets.mjs`, which took data out of the old
  `index.html` once in November; the CSS rules `.g-f135` and `.g-weight600`; and the browser tests' reply for Google Fonts.
- **Tests split:** line-ups, gatherings and the Chronicles moved from `repositories.test.ts`, which was one line under the limit, to
  `repositories-game-nights.test.ts`.

Results behind the Spirit band and the "cEDH level" note, from the removed comments. Those after `057` and before `127` are in `170`.

| After                   | Precons: Core, Focused, Tuned | Tuned decks in Tuned | cEDH lists in Tuned | "cEDH level" note: cEDH, tuned, precons  |
| ----------------------- | ----------------------------- | -------------------- | ------------------- | ---------------------------------------- |
| First fit, 12 October   | 123, 30, 0 of 153             | 34 of 36             | 20 of 20            | 18 of 20, 10 of 36, 0 of 153             |
| `055`                   | 134, 34, 0 of 168             | 34 of 36             | 20 of 20            | 19 of 20 (not Etali), 11 of 36, 0 of 168 |
| `057`                   | 136, 32, 0 of 168             | 35 of 36             | 20 of 20            | unchanged                                |
| `127`, before refitting | not recorded                  | not recorded         | not recorded        | 18, 15 and 0                             |
| `127`                   | 142, 30, 0 of 172             | 37 of 38             | 20 of 20            | 19 of 20 (not Etali), 8 of 38, 0 of 172  |

No behaviour, score or data changes.

## Testing

- New `tests/layer-lint.test.ts` tries forbidden and allowed imports from each layer. New `pipelines/pricescry/cli.test.mjs` starts
  every PriceScry script without arguments and expects its usage text. The manifest checks in `tests/dataset-publishing.test.ts` call
  the shared code directly, now that the script they ran is gone.
- After the comment changes the built site was byte-identical to the one before. Golden is unchanged.
- On a Windows PC with Node 26 and no flags: typecheck, lint, all unit tests, build, budget and browser tests pass. One unit run
  beside the browser tests ended with Vitest's `onTaskUpdate` timeout although every test passed; without them it is clean.
- The Firestore rules tests were not run: they need Java 21, which that PC does not have. CI runs them when the pull request opens.
- After the merge: check that the next PriceScry Daily Snapshot and the Monday rebuilds are green under Actions.

## Risks and rollback

- The daily PriceScry update runs eight of the twelve changed scripts. If their check were wrong they would do nothing and the prices
  would stop updating; the new test starts each script to rule that out. The first daily run after the merge confirms it.
- The time limits can only be seen working in a real run, the next one on a Monday. If the win-rate job is ever cut off while still
  working, raise its limit.

Each change is its own commit: undo one with `git revert`.

## Related

`055`, `057`, `127`, `168`, `169`, `170`, `171`.
