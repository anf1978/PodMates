# How each feature works

One section per folder in `src/features/`: what it owns, how it connects and what to watch for. The shared layers are in
[architecture.md](architecture.md), the rules every feature follows in
[`src/features/CLAUDE.md`](../src/features/CLAUDE.md), and why things are as they are in [changes/](changes/README.md).

- **Wiring** is always `src/app/<name>.ts` unless a section says otherwise.
- **Prefix** is the start of the feature's CSS class names. Dialogs also use the shared `tad-` classes.
- Events are messages in `src/services/events.ts`. The first lines of each file say what it does.

## Deck tools

### `deck-form`: getting a deck in

- **Owns** the start of the Deck chart tab: one box for a list or a link, then the deck as PodMates read it. Prefixes `df-`,
  `dp-`.
- **Files:** `steps.ts` sets `data-step` on `#deckPanel` (`start`, `ready`, `edit`), which decides what is on screen; `link.ts`
  turns a pasted link into its deck; `preview.ts` draws the strip above Chart Deck; `draft.ts` keeps the form on this device
  until Clear or signing out (`pm-deck-form`).
- **Connects:** its state is `src/services/deck-form.ts`, which other features use through their ports: whether the name was
  typed by hand, the last imported link, the saved deck held. Mounted by `src/app/page.ts`. Code that changes the form emits
  `form:filled`; `form:edit` opens a field.
- **Watch for:** `playerName()` is the deck's own player, otherwise the account's name; nobody is asked for one. Clear asks first
  when the form holds an unsaved deck.

### `deck-chart`: the results

- **Owns** Chart Deck and every result panel. `run-analysis.ts` reads the form, analyses the list and paints; `index.ts` binds the
  button.
- **Parts:**

| Folder or file              | What it draws                                                                                           | Prefix                     |
| --------------------------- | ------------------------------------------------------------------------------------------------------- | -------------------------- |
| `panels/`                   | Structure and legality, mana curve, mana base, type table, Stress test                                  | `dc-`                      |
| `results/`                  | Win condition, closest match, table vibe, radar, bracket, notices; `chart-vfx.css` dresses them by tier | `rs-`, `dc-`               |
| `story/`                    | Title card, the answer on each closed panel, charting moment, shareable deck card, results bar          | `tc-`, `pv-`, `rv-`, `fn-` |
| `key-pieces/`               | Key pieces and combos                                                                                   | `kp-`                      |
| `synergy/`, `interactions/` | The Synergy panel, Commander track record, and "Cards you could add"                                    | `syn-`, `tr-`, `ix-`       |
| `centrality/`               | Commander centrality                                                                                    | `cc-`                      |
| `explainers/`               | Every "How was this built?" dialog                                                                      | `ex-`                      |

- **Connects:** the charted deck is in `src/services/current-chart.ts`. Emits `chart:commanders`, `chart:radar` (the radar and its
  `#impactChart` place exist) and `chart:done`. Save asks with `decks:save`; Test it in Matchup lab sends `matchups:test`.
- **Watch for:**
  - `interactions/` and the Stress test are for reading only: nothing in them feeds a score.
  - `ixDescribePackage` builds its text as a string of markup, with card text escaped, and the panel inserts it with a commented
    `trustedHtml()`.
  - The explainers own clicks on `[data-go-key-pieces]`, `[data-explain]` and `[data-gc-card]`; the page-wide card delegate
    (`src/app/card-clicks.ts`) is registered first and skips them.
  - Entrances and count-ups play for a new chart, not for a redraw. The three chapters are static markup in `index.html`.

### `try-a-deck`: sample decks

- **Owns** browsing the library of precons, curated and Showcase decks. Prefix `tad-`.
- **Connects:** the library loads on first use (`loadDeckLibrary()` in `src/services/card-data.ts`). Choosing a deck fills the
  form and emits `samples:chosen`.
- **Watch for:** lists marked `showcase` stay out of the benchmarks. New precons arrive through the precon importer
  ([`pipelines/README.md`](../pipelines/README.md#precon-importer-precons)), not by hand.

### `deck-crafter`: building a deck

- **Owns** the search-and-add deck builder. Prefixes `deck-crafter` and `db-`.
- **Connects:** `ports.ts` lists what the page supplies: ranked search, the form's name, Save and Chart. Scan Cards edits it through
  `src/services/deck-editing.ts`. It never touches the cloud itself.
- **Watch for:** the draft is saved on this device (`podmates-deck-builder-draft`; fields `cards`, `commander`, `player`). It has a
  card picker of its own; every other screen uses `src/ui/card-search.ts`.

### `scan-cards`: photo to card names

- **Owns** reading card names from photos. `ocr.ts` loads Tesseract on first use, `enhance.ts` cleans the picture (once per name
  colour), `state.ts` matches names, longest first. Prefix `scan-`.
- **Watch for:** photos never leave the browser. Quantities never come from a photo. An old run must not write into a
  new dialog, and a photo that failed stays reported when another succeeds.

### `card-viewer`: card art

- **Owns** View Deck, the cards behind a type row, a single card's art and the commander portraits. Prefix `cv-`.
- **Connects:** art comes from `src/services/card-art.ts`, which keeps links in memory only. Listens to `chart:commanders`. View Deck
  has a slot (`DeckViewExtras`) that deck notes fill.
- **Watch for:** the flip button keeps its `data-flip-btn` and `data-alt` attributes: the page-wide click delegate reads them.

### `saved-decks`: Save, Load a deck and the tables

- **Owns** Save (`save.ts`), Load a deck, also for a Gathering seat (`load-deck.ts`), Build Table (`table.ts`) and the front page's
  newest decks (`shelf.ts`). Prefix `load-`, `saved-`.
- **Connects:** the decks are in `src/services/saved-decks.ts`, a copy in memory of the account's own. Listens to `decks:save` and
  `decks:pick`; emits `decks:saved`; redraws on `decks:changed`.
- **Watch for:** a linked deck has a hidden copy whose id starts with `linked-`. `src/services/linked-duplicates.ts` keeps it from
  showing twice.

### `deck-log`: a deck's history

- **Owns** the Deck Log panel: first save, charts, battles, wins and losses, card changes. Prefix `dlog-`.
- **Connects:** on `chart:done` it reads `chartedDeck()` from `src/services/deck-form.ts`, counts the chart (`recordDeckChart()`),
  then shows `loadDeckLog()`. `src/app/deck-log.ts` also gives `saveDeck()` the Spark for each change entry.
- **Watch for:** only the newest changes are kept (`PM_LIMITS.deckChangeLog`). Battles logged before decks were linked are matched
  by player and commander and marked approximate. Wins and losses typed here are the owner's own, apart from pod standings.

### `deck-notes`: primer and card notes

- **Owns** the Deck Primer and card notes inside View Deck, and copying everything as one text. Prefix `dn-`. Wired by
  `src/app/card-viewer.ts`.
- **Connects:** notes are one document per deck (`src/services/cloud/deck-notes.ts`). A new note's role chips start from PodMates' own
  reading, saved beside the owner's as `app` so the two can be compared.
- **Watch for:** the owner writes, podmates read. Edits save themselves (`autosave.ts`: one write at a time, flushed on close).

### `export`

- **Owns** the text for Archidekt and Moxfield. Prefix `export-`.
- **Watch for:** keep full card names, including both faces, and leave the commander out of the main deck.

## Social

### `auth`: signing in

- **Owns** the account bar, sign-up, log-in, other providers, password reset and the guard that asks for an account before saving.
  Prefix `auth-`.
- **Connects:** opens on `auth:open`; a new account goes on to `profile:open`.

### `profile`: My profile and everyone else's

- **Owns** My profile (`view.ts`, `account.ts`, `deck-list.ts`, `backup.ts`), the avatar dialog (`avatar-picker.ts`), player
  profiles (`public-*.ts`), the deck preview (`deck-preview.ts`) and the pod profile (`pod/`). Prefixes `profile-`, `pp-`, `public-`,
  `avatar-`, `pod-`.
- **Connects:** listens to `profile:open`, `profile:player`, `profile:pod`, `profile:avatar`, `decks:preview` and `samples:preview`.
  Themes, background lands and PriceScry are reached through ports and events.
- **Pod profile:** `stats.ts` (from saved decks) and `battles.ts` (from Chronicles) are pure; the rest draws them. It opens at once and
  fills in as data arrives (`139`, `141`).
- **Watch for:** My Data backs up saved decks only, not linked ones, which still have their source. Other players' names, links and
  avatars are untrusted.

### `pods`: MyPods

- **Owns** creating and joining pods, invites, members, Steward settings, badges a Steward gives, and the list of podmates
  (`people.ts`). Prefix `pods-`.
- **Connects:** emits `pods:active`, `pods:listed` and `pods:navigate`, and opens profiles, Gatherings and Spoiler Bait by event.
  Redraws on `pods:refresh`. `src/app/active-pod.ts` gives the open pod to others.
- **Watch for:** a pod's `memberIds` is the only record of membership; `cloud/pods.ts` explains why. Joining from a link needs
  consent. `live-invites.ts` must dispose its listeners on every redraw.

### `gatherings`: game nights

- **Owns** hosting, guests, saved lineups, replies, seats, going live and ending, and Sample a Gathering. Prefix `g-`.
- **Files:** `host.ts`, `waiting.ts` and `view.ts` are the dialogs, `tray.ts` and `controls.ts` the seats, `landing.ts` the cards
  on MyPods, `state.ts` the pure rules, `watch.ts` the live listener.
- **Connects:** `gatherings:host`, `gatherings:open`, `gatherings:sample` and `gatherings:paint` open or draw it. Charting the table
  hands the decks to `showPodResults()` in `src/app/battle.ts`.
- **Watch for:** two people edit seats at once, so each write targets one seat's field. A live update must not wipe an "End?"
  question. If the listener fails, `watch.ts` polls instead. An old reply with no RSVP field means accepted.

### `comparison`: Pod Comparison

- **Owns** the battle results: Rule Zero, alignment, seat ranking, axis table, risks and each deck's detail. Prefixes
  `comparison-`, `cmp-`.
- **Connects:** `src/app/comparison.ts` registers it as the battle view. Its shell holds the places where Mana Maelstrom, War of the
  Guilds and Table mode put their buttons. Decks are analysed by `src/services/deck-analysis.ts`.
- **Watch for:** `vfx.ts` replays entrances for each battle; number count-ups never touch lit's text.

### `chronicles`: the pod's history

- **Owns** logging a battle, the journal, notes, ratings, Battles to rate and clearing. Prefixes `chronicles-`, `chron-`,
  `finish-`.
- **Files:** `finish.ts` ends a battle (who won, how fun), `story-view.ts` draws one as a card and `battle-picture.ts` as a
  picture to share, `surveys.ts` is Battles to rate, `clear.ts` the two-Steward clearing, `watch.ts` follows the result.
- **Connects:** follows `pods:active` and `pods:listed`; `pods:choose` changes the pod. `chronicles:surveys` opens the ratings and
  `chronicles:pending` tells the bell how many wait. `src/app/chronicles-auth.ts` refreshes it when the account changes.
- **Watch for:** the survey never opens during a game. Skipping one is remembered on this device only. A saved winner is a
  position in the battle's `decks`, or -1 for a draw. A result for an earlier battle must be ignored.

### `matchups`: Matchup lab

- **Owns** playing one deck against another, or against a six-deck gauntlet. Prefix `mu-`.
- **Connects:** `src/app/matchups.ts` supplies your decks, podmates' decks and the library; `src/services/matchup-decks.ts` prepares
  them; `matchups:test` brings the charted deck.
- **Watch for:** games run in small steps between paints so the page stays usable. Nothing is stored.

### `impact`: Impact cards

- **Owns** the default list, the pod's proposed changes, nominations and the Pod view line. Prefix `impact-`.
- **Connects:** draws its line on `chart:radar`. Candidate cards load when the dialog opens. The chosen pod is remembered in
  `pm_impact_pod`.
- **Watch for:** **a pod's changes only move the Pod view line, never the main scores.** The pod's document holds the differences
  from the default list. Members may nominate; only Stewards may edit.

### `spoiler-bait`: voting on new cards

- **Owns** the swipe queue, votes, lists and pod board. Prefix `sb-`. It is a tab in PriceScry, mounted by `src/app/pricescry.ts`,
  and the board opens from a pod (`spoilers:open`).
- **Watch for:** cards come from Scryfall or from PriceScry's recorded signals. `gestures.ts` owns the pointer listeners and must
  clean up when closed mid-swipe.

### `notifications`: the bell

- **Owns** the inbox merged from the feeds of all your pods, its settings and muting. Prefix `pm-notif-`. Mounted by `src/main.ts`.
- **Connects:** each notice opens its screen by event. Some are built on the device rather than read from a feed: new Try a Deck
  decks, badges and battles to rate. `kindOf()` in `state.ts` splits one stored activity type into several kinds by its `ref`.
- **Watch for:** the rules allow a fixed set of activity types, so a new notice needs a `ref` or has to be built on the device.
  Seen and muted state is per account and per device. `src/services/cloud/deck-update-notice.ts` decides when saving a deck
  tells the pod.

## At the table

All three are offered under a charted Gathering, to its host, and under a sample table. They share turn order and clocks
(`src/services/table-turns.ts`, `src/ui/turn-tracker.ts`), are saved on this device so a closed app loses nothing, and are listed in
`src/services/saved-games.ts` for the Resume bars (`src/app/resume-game.ts`). None of them writes to Firestore itself.

### `table-mode`: one phone, one table

- **Owns** whose turn it is, turn clocks and game turns. Prefix `tm-`. Saved as `pm-table:<key>`.
- **Connects:** the saved game carries what Chronicles needs, so a game resumed later can still be logged with `finishBattle()`.

### `maelstrom`: Mana Maelstrom

- **Owns** a Boon at each upkeep. Prefix `mm-`. Saved as `pm-maelstrom:<key>`. Everything but the launch button is a lazy chunk,
  with its catalogue in `src/data/maelstrom-boons.ts`.
- **Files:** `tiers.ts` (how far a player trails sets the odds), `draw.ts`, `dice.ts` and `state.ts` are pure and take their
  randomness from outside; `lasting.ts` finds Boons still in effect from their wording; `game-log.ts` draws the log.
- **Watch for:** players roll real dice; the app only names them. "Until your next turn" and "end of your next turn" in a Boon's text
  are read by code, so keep those phrases. Ending a turn summons the next player's Boon in one tap. The old Boon cards open in a
  `popover`, so closing one leaves the game open.

### `guilds`: War of the Guilds

- **Owns** pledges, secret tasks, Rumours, Boons and the guilds' endings. Prefix `wg-`. Saved as `pm-guilds:<key>`, with the tasks
  this device has seen in `pm-guilds-seen`. Everything but the launch button is a lazy chunk.
- **Files:** `traits.ts` reads what a deck can do, `deal.ts` picks a task it can attempt, `state.ts` holds the rules, `seal.ts` the
  press-and-hold secrets, `art.ts` and `emblems.ts` our own drawings, `scenes.ts` the endings.
- **Watch for:**
  - The content is `src/data/guilds/`. **Ids come from list positions: add at the end, never reorder or delete.**
  - Each task carries an honest effort score; a test keeps the guilds equally hard, and a golden test checks every sample deck
    has enough tasks.
  - A closed secret is never in the page. `artDefs()` must be on the page once.
  - The emblems are ours: never use Wizards' guild symbols.

## Prices

### `pricescry`

Loading, data format and the owner's standing decisions are in
[`src/features/pricescry/CLAUDE.md`](../src/features/pricescry/CLAUDE.md). Prefix `ps-`. Opened by `pricescry:open`;
`pricescry:tab` returns to a tab.

### `trades`: buying and selling

- **Owns** the purchase, sale, price-check and delete dialogs and the CSV export. Prefix `trades-`.
- **Connects:** the Ledger and the card page ask for them with `trades:*` events. Lots, costs and fees are worked out in
  `src/services/trade-ledger.ts`, prices in `src/services/price-data.ts`.
- **Watch for:** yen are rounded, a purchase cannot be cut below what is already sold, and a late price must not change a newer dialog.

### `ledger`

- **Owns** PriceScry's Ledger tab: filters, totals, open and closed positions. Prefix `ledger-`. Mounted by `src/app/pricescry.ts`.
- **Watch for:** a slow answer must not draw over another tab, nor publish old lots after the account changes. Totals say when some
  prices are missing.

## Look and help

### `themes`

- **Owns** the colour themes, the text size and the Display settings in My profile. Prefixes `pm-theme-`, `pm-size-`,
  `pm-display-`.
- **Files:** `palette.ts` holds the themes and the colour maths; `apply.ts` writes the CSS variables and saves the choice
  (`podmates-theme`, `pm-text-scale`); `prepaint.ts` applies it before first paint.
- **Watch for:** `prepaint.ts` is bundled on its own as a plain script and inlined (`scripts/theme-prepaint.mjs`), so keep it small. A
  test audits every theme's contrast and must stay empty. The attributes on `<html>` are the one record of what is applied.

### `home-lands`: background lands

- **Owns** the choice in My profile. Prefix `hl-`. `src/services/home-lands.ts` keeps it on this device and picks the colours,
  `<pm-lands>` in `src/ui/land-backdrop.ts` draws them, and `src/app/home-lands.ts` follows the open deck, the tab and the theme.
- **Watch for:** `#pageLands` sits behind the page; Table mode has one of its own.

### `tutorials`: welcome, tour and tips

- **Owns** the welcome card, the first-chart tour, first-use tips and the **?** button. Prefix `tut-`. Mounted by `src/main.ts`.
- **Files:** `tips.ts` is the list of tips, `state.ts` the tour's steps, `place.ts` moves the card out of the way.
- **Watch for:** the tour never opens or closes a dialog: each step points at a control and waits for `samples:chosen`,
  `chart:done` or Next. A step whose panel is missing is skipped. Tips never show during the welcome or the tour. A dialog's tip
  closes with it. Remembered on this device (`pm_tips`; Later is for this visit, `pm_tips_later`).
