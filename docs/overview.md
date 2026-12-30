# PodMates: what it is and what it does

What the app does for its players, the data it keeps and the services it depends on. How it is built:
[architecture.md](architecture.md). Terms: [glossary.md](glossary.md). Update this page whenever a change adds, removes
or alters something described here.

## 1. In one paragraph

**PodMates** is a web app for a regular _Magic: The Gathering_ **Commander** playgroup ("pod"). Its tagline is
_"Our table · Our tempo · Our stories"_. Players paste or import a decklist and get a detailed **deck profile**
(power, speed, bracket signals, combos, mana analysis…) so the group can match decks fairly and keep game nights
about shared fun. On top of that it has a **social layer**: pods, game-night "Gatherings" with RSVPs and seating,
in-game companions, a shared match log ("Chronicles"), pod-voted "Impact cards", spoiler voting, and trades. A separate,
password-gated tool, **PriceScry**, tracks card prices (shown in yen) and tries to predict price movers from spoilers.

- **Live site:** <https://anf1978.github.io/PodMates/> (GitHub Pages, deployed by GitHub Actions)
- **Audience:** a Japan-based playgroup (prices in ¥, Japanese shops, an in-app hint for using the browser's
  Japanese translation). The UI itself is English-only.
- **Installable:** web manifest, icons and a Workbox service worker (`src/services/pwa.ts`); the app shell and
  previously loaded data work offline.

## 2. Features

One line per feature. The details are in its change docs: search [changes/](changes/README.md) for the feature's name.

### 2.1 Deck Chart (single-deck analysis): works without an account

**Getting a deck in**

- **Paste a list or a link** in one box. The parser accepts `1 Sol Ring`, `1x Sol Ring`, Moxfield/Archidekt exports and
  a `Commander:` line. Links go through a **Cloudflare Worker** proxy and can be kept synced. PodMates fills in the
  commander and the deck's name.
- **Deck Crafter:** in-app deck builder with card search.
- **Scan cards:** photo → OCR in the browser with **Tesseract.js** → card names.
- **Try a Deck:** official precons, curated examples and Showcase Decks.
- **Load a Deck:** your saved decks, or decks your pod shares with you.

**What you get back**

- **Title card and results bar:** the deck's art, Spark, bracket and win condition; a deck card to share as a picture.
- **Deck profile radar** on five axes (_Speed, Consistency, Versatility, Venom, Power Level_), each with a percentile
  and tier against a reference set of precon, tuned and cEDH decks, and the overall **Command Spark**.
- **How it wins:** Key pieces and combos (a curated list plus a **Commander Spellbook** snapshot), Win condition and
  table vibe, Official Bracket signals (Commander Brackets, December 2026 rules), Commander track record (win rates
  from Playgroup.gg).
- **How it runs:** Mana curve, Card type frequency and curve, Mana base: cost vs production, Synergy profile (with
  "Cards you could add").
- **Where it's weak:** Stress test (problems the deck cannot answer, and how it does without its commander), Commander
  centrality, structure and legality.
- **Deck Log:** a saved deck's charts, battles, wins and losses, and every change to its cards.
- **View Deck:** card gallery, with the owner's **Deck Primer** and card notes.
- **Export** for Archidekt/Moxfield and **Save** (with a "secret from my pod" choice).

### 2.2 MyPods (social): needs an account

- **Pods:** create, join by code or invite link, Steward and Co-Steward controls, several pods per person, podmates'
  profiles.
- **Pod profile:** the pod's decks, style, battles and standings, and how two players compare.
- **The full ledger:** sortable table of every deck saved by you and shared by your pod.
- **Pod Comparison:** chart up to 6 decks side by side.
- **Matchup lab:** play two decks against each other in a simulation, or one deck through a six-opponent gauntlet.
- **Gatherings:** host a game night, invite, RSVP, seats (incl. guests), saved lineups, go live, end. Anyone can sample one.
- **At the table** (for a charted Gathering or a sample table):
  - **Table mode:** turn order, turn clocks and game turns on one phone.
  - **Mana Maelstrom:** a random Boon each upkeep, stronger for players who trail.
  - **War of the Guilds:** each deck pledges to a guild and completes secret tasks.
- **Chronicles and stories:** the pod's match history: who won, how fun it was, notes, lessons, a picture to share, and
  "Battles to rate" after the Gathering.
- **Impact cards:** a default list of high-impact cards; pods can nominate and propose changes. Pod edits only affect a
  separate "Pod view" line, never the main scores.
- **Spoiler Bait:** swipe-vote ("bang" / "bin") on freshly spoiled cards; a pod board adds up the votes.
- **Trades:** per-user trade list.
- **Badges:** earned automatically or given by a Steward.
- **Notifications:** in-app activity inbox merged from your pods' feeds (no email or push).

### 2.3 Accounts and profile

- Visitors start **signed out**; charting works without an account. (Anonymous sign-in is not enabled in
  Firebase and the code never calls it.)
- Optional sign-up: email/password, Google, Yahoo. Console settings are recorded in
  [`firebase/console-settings.md`](../firebase/console-settings.md).
- **My Profile:** avatar, linked Archidekt/Moxfield decks (kept in sync), profile links, badges, display settings, and
  **My Data** backup/restore of saved decks.

### 2.4 PriceScry (password-gated)

Card price history and speculation tooling, tabs: _Search, Movers, Signals, Radar, Ledger, Bait_. Prices from
Scryfall, MTGJSON (TCGplayer, Cardmarket, Card Kingdom, Manapool) and tcgcsv, converted to yen. A daily pipeline also
watches spoilers/leaks (Reddit API; leak images read by Claude via the Anthropic API) and keeps an honest
"shadow prediction" scoreboard. The password is a **client-side soft gate**, not security, and the data lives on a
public branch.

### 2.5 Look and help

- **Themes** (Classic, plus MTG colour-pair and tri-colour ones) and text size, applied before first paint.
- **Background lands:** full-art lands behind the page that can follow the open deck's colours.
- **Help and tips:** welcome card, first-chart tour and first-use tips.

## 3. Data and services

### 3.1 System context

```mermaid
flowchart LR
  subgraph Browser
    APP["index.html + src/<br/>(Vite build)"]
    DATA["data/*.json + manifest"] --> APP
  end
  APP -- "Auth + Firestore" --> FB[(Firebase<br/>podmates2027)]
  APP -- "?deckUrl=" --> CW[Cloudflare Worker<br/>deck sync proxy]
  CW --> AX[Archidekt / Moxfield]
  APP -- "card art, spoilers" --> SF[Scryfall API]
  APP -- "price shards" --> RAW["raw.githubusercontent.com<br/>pricescry-data branch"]
  APP -- "OCR (lazy)" --> JSD["jsDelivr: Tesseract.js"]

  subgraph GHA["GitHub Actions"]
    W1["Weekly: card DB"] -- "data branch, then deploy" --> DATA
    W2["Weekly: win-rates"] -- "data branch, then deploy" --> DATA
    W3["Daily: PriceScry"] -- "force-pushes" --> RAW
  end
  W1 --> SF
  W2 --> PG[Playgroup.gg API]
  W3 --> SF & MJ[MTGJSON] & TCG[tcgcsv] & RD[Reddit API] & AN[Anthropic API]
```

### 3.2 Datasets

Generated files in `public/data/` (never edited by hand). `manifest.json` lists each one's version, date and hash. How
they load: [architecture.md](architecture.md), "Data". How they are built: [`pipelines/README.md`](../pipelines/README.md).

| File                                                           | Source                                             | Refreshed by                                                       |
| -------------------------------------------------------------- | -------------------------------------------------- | ------------------------------------------------------------------ |
| `cards.json` (split into `cards-core`, `cards-text` at build)  | Scryfall oracle bulk data                          | `rebuild-card-database.yml` (weekly, on the `data` branch)         |
| `tags.json`                                                    | Scryfall Tagger function tags                      | same workflow                                                      |
| `winrates.json`                                                | Playgroup.gg win rates                             | `rebuild-winrate-database.yml` (weekly, on the `data` branch)      |
| `SPELLBOOK_SNAPSHOT_B64.json`                                  | Commander Spellbook export                         | `spellbook-snapshot-probe.yml` (on request)                        |
| `TRY_A_DECK_OPTIONS.json`, `TRY_A_DECK_METADATA.json`          | precons, curated and showcase decklists            | `precon-import.yml` (weekly proposal), `pipelines/showcase-decks/` |
| `REFERENCE_SCORES.json`, `REFERENCE_TIERS.json`                | the engine over the samples and 50 reference decks | `pipelines/reference-corpus/benchmark-baselines.mjs` (by hand)     |
| `PRECON_FINGERPRINTS`, `STAPLES_BASELINE`, `MANABASE_BASELINE` | the engine over the sample decks                   | same script                                                        |
| `KNOW_JSON.json`, `IMPACT_CANDS.json`                          | ranked community card lists; lists + precons       | nothing: their build scripts were never recovered                  |

Small hand-edited tables (`HARD_COMBOS`, `SOFT_SYNERGIES`, `DEFAULT_IMPACT_CARDS`, `GAME_CHANGER_REASONS`…) are code, in
`src/data/`.

### 3.3 Data model (Firestore)

```text
users/{uid}                 profile, avatar, badges
  decks/{deckId}            saved decks (deck id = encoded "Commander (Player)" or custom name)
    changes/{id}            Deck Log: card changes
    notes/current           Deck Primer and card notes
    sparkChecks/{chronicleId}  "did it play like its Spark?" answers
  linkedDecks/{platform-id} Archidekt/Moxfield links (mirrored into decks/ so pods can see them)
  spoilerVotes/{card}       Spoiler Bait votes (readable by podmates)
  trades/{id}
pods/{podId}
  members/{uid}             membership, with a copy of the member's avatar and badges
  gatherings/{gatheringId}  game nights: seats, RSVPs, live state
  chronicles/{entryId}      match log + notes + feedback
  tableFormations/{name}    saved lineups
  activity/{autoId}         notification feed
  impactNominations/{id}
  settings/impactCards      pod's diff against the default impact list
```

Security rules are versioned at `firebase/firestore.rules` with emulator tests; known gaps are in
[`firebase/coverage.md`](../firebase/coverage.md). There are no composite indexes.

**Browser storage** (`localStorage`, `sessionStorage`) holds preferences, the deck form's draft, the Deck Crafter draft
and games in progress. **Saved decks are cloud-only** (`users/{uid}/decks`): saving needs an account, decks are
available on any device you sign in on, and there is no offline copy apart from a _My Data_ backup the user downloads.

### 3.4 Scheduled and manual data jobs

| Workflow                                           | Trigger                  | What it does                                                                               |
| -------------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------ |
| `rebuild-card-database.yml`                        | Mon 06:00 UTC + manual   | Scryfall → `cards.json` and `tags.json` on the `data` branch, then a deploy                |
| `rebuild-winrate-database.yml`                     | Mon 07:00 UTC + manual   | Playgroup.gg → `winrates.json` on the `data` branch, then a deploy                         |
| `precon-import.yml`                                | after the card rebuild   | Proposes new precons as a pull request                                                     |
| `pricescry-daily.yml`                              | daily 06:30 UTC + manual | Prices, FX, movers, spoiler radar and shadow predictions, force-pushed to `pricescry-data` |
| `spellbook-snapshot-probe.yml`                     | manual                   | Builds the Spellbook data on `wip/spellbook-refresh`                                       |
| `card-db-fallback-refresh.yml`                     | manual                   | Copies the published card database to `wip/card-db-refresh`                                |
| `scryfall-tags.yml`                                | manual                   | Tag dump, as an artifact                                                                   |
| `pricescry-backtest.yml`, `pricescry-bulkjump.yml` | manual                   | Research backtests, as artifacts                                                           |

CI, Auto-merge, Deploy Pages and Update Snapshots are described in [deploy.md](deploy.md). Secrets used:
`GITHUB_TOKEN`, `REDDIT_CLIENT_ID`, `REDDIT_CLIENT_SECRET`, `ANTHROPIC_API_KEY`.

### 3.5 Not in this repository

- The build scripts `know-build.cjs` and `impact-cands.cjs` (searched for in full; their data is frozen).
- The Cloudflare account that runs the deck-sync Worker (`spring-unit-49d9.anthony-ef7.workers.dev`). Its source is
  `deck-link-sync-worker.js`; the owner deploys it by pasting it into Cloudflare.
- The Firebase project's console settings, recorded in `firebase/console-settings.md`.
