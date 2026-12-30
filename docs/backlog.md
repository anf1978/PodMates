# Backlog

The one place for work that is not done yet. What was done is in the [change docs](changes/README.md).

**First list, made on 2026-12-30** from the old change docs' follow-ups. The order and the drops are Claude's suggestions and the
owner has not looked at them yet: move or drop anything, then delete this paragraph.

## How it works

- **Ids are permanent** and never reused. "Do BL-6" is enough to start a session. **Next free id: BL-27** (raise it when you add one).
- **Next** is worth picking up soon, most important first. **Parked** waits for what its last column says. **Dropped** is decided
  against: don't suggest it again unless something has changed.
- **Only the owner adds, moves or drops items.** A session that finds something worth doing later offers it there and then.
- **Finished:** take the item out in the same push, and name its id in the change doc and the commit message.
- An item too big for a row gets a doc in `docs/proposals/`, linked from here.

## Next

| Id   | What                                                                                                                                                                                                                                           | Area       |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| BL-1 | **Owner to answer:** are points 2–4 of [ADR 0010](adr/0010-bracket-rules-reading.md) right? Extra turns, the separate cEDH note, and Brackets 1 and 2 shown as one. The site already works this way.                                           | Brackets   |
| BL-2 | **Owner to choose:** the tick box "Share my notes and decklist to help tune Spark" is saved, but nothing reads it. Remove the box, or build the report it was meant for (`047`). Suggested: remove it.                                         | Deck notes |
| BL-3 | Deleting a pod leaves its battles, gatherings and activity in Firestore, where the app can no longer reach them (`168`). Delete them with the pod, before the pod itself. The current rules seem to allow it; check with `npm run test:rules`. | MyPods     |
| BL-4 | Scan cards loads Tesseract.js from jsDelivr by major version only, so it can change without a deploy (`009`). Pin the exact version in `src/features/scan-cards/ocr.ts`.                                                                       | Scan cards |
| BL-5 | Auto-merge does not check change doc numbers again after rebasing, so a duplicate number turns `main` red (`027`). Check in `scripts/auto-merge.sh` before it pushes.                                                                          | Workflow   |
| BL-6 | `scripts/ci-status.mjs` prints a stack trace when GitHub rate-limits it (`027`). Say so in plain words, with the time to try again.                                                                                                            | Workflow   |
| BL-7 | Major upgrades, which Dependabot skips (`168`): Firebase, Vite with `vite-plugin-pwa`, Vitest, Firebase tools, and the GitHub Actions. One at a time, each with its own change doc. `npm audit` shows which clear a warning.                   | Upkeep     |

## Parked

| Id    | What                                                                                                                                                                                                                                                                                                                                     | Area            | Comes back when                                                            |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- | -------------------------------------------------------------------------- |
| BL-8  | Tighten the Firestore rules. Any signed-in account can go around the app to read any pod, join without an invite, take the lead of a pod or read non-secret decks: the full list, each with an expected-failure test, is in [coverage.md](../firebase/coverage.md). A session writes and tests the rules; the owner publishes them.      | Firestore       | Before anyone outside the owner's own group is invited (owner, 2026-12-30) |
| BL-9  | One Mana Maelstrom or War of the Guilds game shared across several phones (`065`). Needs new Firestore paths and rules.                                                                                                                                                                                                                  | Game companions | BL-8 is done                                                               |
| BL-10 | Tune Boon odds, and the effort and amounts of guild tasks, from real games (`082`, `130`, `134`).                                                                                                                                                                                                                                        | Game companions | There are new playtest reports                                             |
| BL-11 | A bell notice for the other Stewards when one asks to clear all Chronicles; the request expires after a week (`091`).                                                                                                                                                                                                                    | Chronicles      | A pod misses a request                                                     |
| BL-12 | "Battles to rate" reminders for every pod, not only the active one (`053`).                                                                                                                                                                                                                                                              | Chronicles      | Someone plays regularly in several pods                                    |
| BL-13 | Score leftovers: refit Spark's offsets by deck type and the expected ranges after `127`; count the four Star Trek precons in the percentiles (`035`); read the second half of split cards (`126`); decide whether combos that don't win outright keep their Versatility floor (`097`).                                                   | Scores          | The owner asks for a score recalibration (`/engine-change`)                |
| BL-14 | Combo gaps: fill-in pieces that need Scryfall's community tags (`097`); drawing the whole deck with Thassa's Oracle as a win (`094`, `098`); only the strongest lines are kept before folding (`092`); check Intruder Alarm + Hullbreaker Horror (`096`); setup needs for curated combos (`099`).                                        | Combos          | The next Spellbook refresh, or a real deck reads wrong                     |
| BL-15 | Matchup lab and the stress test ignore equipment, stax, multiplayer and most commander abilities (`059`, `126`). Matchup lab could also suggest opponents by power (`060`).                                                                                                                                                              | Matchup lab     | Players say the results look wrong                                         |
| BL-16 | New builders for the card suggestion lists (`KNOW_JSON`) and the Impact candidates (`IMPACT_CANDS`): the old scripts are lost, so the data is frozen (`020`).                                                                                                                                                                            | Suggestions     | Suggestions look dated                                                     |
| BL-24 | Some `src/app/` ports cast between feature types that differ in shape: the deck library rows of Try a Deck and Gatherings (`try-a-deck.ts`, `gatherings.ts`), and comparison and Gathering decks (`172`). A shared type would let the compiler check them.                                                                               | Code            | One of these types changes, or a mismatch causes a bug                     |
| BL-25 | **Owner to choose:** keep or delete the manual workflows that look unused (`172`). Update Snapshots has never run, Scryfall Tags last ran on 2026-11-11 and failed, and the PriceScry backtest and bulk jump last ran that day. Suggested: keep Update Snapshots, the only way to update snapshots from a phone, and ask about the rest. | Workflow        | The owner next looks at the Actions tab                                    |
| BL-26 | `src/features/chronicles/index.ts` and `src/features/profile/avatar-picker.ts` are over 400 lines and near the 500 where lint fails (`172`). Split them by responsibility.                                                                                                                                                               | Code            | One of them needs a bigger change                                          |

## Dropped

| Id    | What                                                                                       | Why                                                                        |
| ----- | ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| BL-17 | A weekly digest reminder for pods (`052`)                                                  | The app has no way to send one, and the bell covers it                     |
| BL-18 | A pause button for the turn clocks (`101`), and the Boon log saved with the battle (`065`) | Small gain for the work                                                    |
| BL-19 | Avatar frames earned through play (`142`)                                                  | Badges have tier frames, and a badge can be the avatar (`147`, `166`)      |
| BL-20 | One daily limit on deck update notices across a player's devices (`032`)                   | The worst case is a second notice in a day                                 |
| BL-21 | Recording the sign-up quota, password policy and email templates (`030`)                   | The Firebase console is the source of truth, and nothing here needs them   |
| BL-22 | Browser tests with real signed-in accounts (`004`)                                         | Mocked repositories and the rules tests cover the same ground without them |
| BL-23 | Leaving reminder text and unplayable cards out of the card text file (`119`)               | The owner declined it (`120`)                                              |
