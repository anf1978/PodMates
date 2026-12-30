# src/services: shared state and behaviour below the features

Services may import `ui`, `engine`, `cards`, `data` and `shared`; never a feature or `src/app` (lint). What each part does in
detail: [docs/architecture.md](../../docs/architecture.md). Each file's first lines say more.

| For…                   | Files                                                                                                                                                                               |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Card data              | `card-data.ts` (cards, Spellbook, win rates, tags, deck library, `pageContext()`), `card-db-boot.ts` (loads them), `boot-status.ts` (loading bar), `reference-data.ts` (benchmarks) |
| The deck on the page   | `deck-form.ts` (the form's state), `current-chart.ts` (the charted deck, `runChart()`), `deck-editing.ts` (Scan Cards → Deck Crafter)                                               |
| Reading any deck       | `deck-analysis.ts`, `deck-rows.ts` (table rows), `matchup-decks.ts` (for the simulator), `commander-key.ts`, `decklist-limits.ts`                                                   |
| Saved decks            | `saved-decks.ts` (in-memory copy of the account's decks), `linked-duplicates.ts` (one deck, one row)                                                                                |
| Between features       | `events.ts` (typed events), `trade-ledger.ts` (lots and costs, shared by Trades and Ledger)                                                                                         |
| Pictures and players   | `card-art.ts`, `deck-art.ts`, `avatars.ts`, `pod-crowd.ts` (who and what stands for a pod), `home-lands.ts` (background lands)                                                      |
| Badges                 | `badges.ts` (reads the facts, saves new ones), `badge-rules.ts` (pure: decides)                                                                                                     |
| Games at the table     | `table-turns.ts` (turn order and clocks), `saved-games.ts` (games still going), `wake-lock.ts`                                                                                      |
| Outside data           | `scryfall.ts`, `price-data.ts` (PriceScry's published prices)                                                                                                                       |
| The app itself         | `report-error.ts`, `pwa.ts` (offline and updates), `safe-url.ts` (links people typed)                                                                                               |
| Firestore and accounts | `cloud/`: one repository per area                                                                                                                                                   |

## Rules

- **Only `cloud/` talks to Firebase**, and inside it only `firebase.ts` imports the SDK. Tests replace `./firebase` with
  `cloud/testing/fake-firebase.ts`.
- **Never change a Firestore path or field name.** `cloud/types.ts` holds the shapes. The rules are in
  [firebase/](../../firebase/CLAUDE.md); a query that filters or sorts on two fields needs an index nobody has created, and a
  test rejects it.
- **Limits:** `cloud/limits.ts` (`PM_LIMITS`) is the one table for the input boxes and the repositories. Write through
  `cloud/shared.ts`'s helpers so nothing goes over.
- **Errors:** wrap cloud calls in `action()` (the player asked: a message shows) or `load()` (background) from
  `cloud/operations.ts`, and report others with `reportError(error, { operation, userTriggered })`. Never put raw messages,
  links or document paths in it. Reporting changes nothing else: a function that rejects still rejects, one that returns a
  result still does.
- **Outside services:** keep the spacing, caching and retry limits that are there.
- **Links people typed** go through `safe-url.ts` before they become an `href`; escaping does not stop `javascript:`.
- Saved decks are never stored on the device: they live in the account.
