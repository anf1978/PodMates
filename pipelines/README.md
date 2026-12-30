# Data pipelines

Run from the repository root with Node.js 22.18+ (built-in type stripping runs `src/shared/*.ts`). Scripts remain `.mjs`; `npm run typecheck`
includes their JSDoc/`checkJs` project in `tsconfig.json`. `npm run check` includes the
builder fixtures and deterministic PriceScry simulation tests. No live API is used by tests.
Workflow definitions stay in `.github/workflows/`; paths below are relative to the repo root.

## Card database and function tags (`card-db/`)

- Inputs: Scryfall Oracle Cards bulk JSONL (plain or gzip, detected by magic bytes), plus
  Scryfall `otag:blink` and `otag:extra-combat` searches.
- Outputs: `build-card-db.mjs <bulk> [output.b64] [--layout=rows|columns]` writes the gzip/base64
  16-field tuple payload, as rows (`cards`) or as columns (`v: 2`, `cols`: one array per tuple position,
  about 13% smaller gzipped). Columns by default (`105`, `106`); `fetch-function-tags.mjs [tags.json]` writes sorted front-face names.
  Malformed JSON rows and implausible counts fail before overwriting output.
- Schedule: `rebuild-card-database.yml`, Monday 06:00 UTC and `workflow_dispatch`; stopped after 15 minutes.
- Secrets: automatic `GITHUB_TOKEN` (`contents: write`) for publication. No provider keys.
  Publication uses `lib/publish-datasets.mjs`: `data` on main, otherwise `data-<source-branch>`,
  retaining validated sibling datasets and manifest dates.
- Traffic: identified requests, 120 ms between Scryfall search pages; bounded transient retries.
- Committed fallback: `public/data/cards.json` is the card database the golden fixtures are pinned to
  (`db-codec.test.ts` checks the two together); it is not refreshed weekly. The manual
  `card-db-fallback-refresh.yml` runs `take-published-db.mjs <published-dir> <public-data-dir>`, which copies the
  `data` branch's `cards.json` byte for byte with its manifest entry (it must match the published SHA-256 and size
  and decode to a full database with Game Changers, or nothing is written), and pushes it to the
  `wip/card-db-refresh` branch (never merged as it is). A session takes the two files, re-pins the fixtures
  (`npm run golden:fixture`), refits the default impact cards and reference set, and ships them with a change doc.
- The manual `scryfall-tags.yml` research export runs `scryfall-tags.mjs`, preserving
  all its tags and full printed names in `scryfall-tags.json`. It is not replaced by
  the two-tag, normalized front-face export used by the app.

## Commander win-rates (`winrates/`)

- Inputs: Playgroup.gg public `/commanders/{id}` responses, scanned sequentially until
  300 consecutive missing IDs. Keep records with at least 250 games and 10 decks.
- Outputs: `build-winrate-db.mjs [winrates.json]`, ranked `{n,t,w,g,r}` rows;
  500-5,000 qualifying commanders required before writing. Uses the same isolated
  publication helper as cards.
- Schedule: `rebuild-winrate-database.yml`, Monday 07:00 UTC and `workflow_dispatch`; stopped after 90 minutes.
- Secrets: automatic `GITHUB_TOKEN` (`contents: write`), no Playgroup.gg key.
- Traffic: descriptive User-Agent, 250 requests/minute (240 ms between IDs), bounded
  retries honoring numeric `Retry-After` seconds; an exhausted scan fails, never publishes partial output.

## Commander Spellbook (`spellbook/`)

- Inputs: the public `variants.json` export, streamed because it exceeds safe string sizes, and
  Scryfall's `oracle_cards` bulk export (the shared `scryfall-bulk` action).
- Outputs: `spellbook-snapshot.mjs <variants.json> <out-folder>` writes the full
  `spellbook-snapshot.json.gz`, `spellbook-stats.txt` and `spellbook-templates.txt` (combos with fill-in
  pieces and setup notes, `template-report.mjs`). `build-app-snapshot.mjs <full snapshot> --bulk <file>`
  then finds the cards that fill each fill-in piece ("Persist Creature") by running the piece's Scryfall
  search over the bulk data (`scryfall-query.mjs`, `resolve-templates.mjs`; a search it cannot read, or
  one more than 400 cards match, leaves the piece out), compacts the snapshot (`spellbook-compact.mjs`)
  and writes `public/data/SPELLBOOK_SNAPSHOT_B64.json` with its manifest entry (097). Each combo's
  "You have a way to gain life." prerequisites are kept as setup needs (`setup-needs.mjs`; the snapshot's
  `q` list and a sixth row element, 099); the report lists them by how many win-or-warp combos use them.
- Schedule: manual `spellbook-snapshot-probe.yml` only. It pushes the result to the
  `wip/spellbook-refresh` branch (never merged as it is). A session fetches that branch, takes the data
  file, re-pins the golden fixtures (`node tests/golden/generate-fixture.mjs --add public/data/cards.json`),
  reviews the golden and reference-set changes and ships them with a change doc.
- Secrets: no provider secrets; automatic `GITHUB_TOKEN` with `contents: write` to push that branch.
- Traffic: one identified export download and the shared, cached Scryfall bulk download; no Scryfall
  search calls (they are refused from shared CI machines). Stop on refusal, do not crawl.

## PriceScry (`pricescry/`)

- Inputs: Scryfall `default_cards` bulk data, existing `pricescry-data` history,
  MTGJSON AllIdentifiers/AllPrices(Today), tcgcsv set/price data and exchange rates.
  Optional radar inputs are Reddit posts and publicly linked card images.
- Outputs: gzip card shards, index, FX rates, movers, radar, shadow/cheap-watch logs
  and evaluation data in the supplied data directory. `pricescry-lib.mjs` lives
  in `lib/`; its name normalization/hash/shard, day and consensus helpers are re-exported from
  `src/shared/pricescry.ts` (shared with the app), and `planTrade` from `src/shared/trade-plan.ts`.
- Schedule: `pricescry-daily.yml`, daily 06:30 UTC and manual. **Daily still
  publishes to production `pricescry-data`, even when dispatched on a feature branch.**
  Its production concurrency lock is unchanged; do not dispatch it merely to validate changes.
- Manual workflows: `pricescry-backtest.yml` and `pricescry-bulkjump.yml` read history
  and upload reports. The one-off probes/backfill are archived below.
  Study/risers/sim/link helpers support local research and tests; no extra schedules.
- Secrets: automatic `GITHUB_TOKEN` (write for daily, read for reports);
  optional `REDDIT_CLIENT_ID`, `REDDIT_CLIENT_SECRET`, `ANTHROPIC_API_KEY` for radar.
  Never print secret values. Existing tcgcsv/Scryfall/MTGJSON User-Agents, spacing,
  retries and refusal handling remain in their provider-specific collectors.

## Publication, assembly and shared helpers (`lib/`)

- Inputs: completed card/tag/win-rate files and validated SHA-256 manifests;
  source branch (`GITHUB_REF_NAME`), revision (`GITHUB_SHA`), or an explicit assembly data ref.
- Outputs: `publish-datasets.mjs <cards|winrates> <input> [tags.json]` lease-pushes an
  orphan data-only commit; `assemble-datasets.mjs [data-ref]` writes `dist/data/` and
  provenance without resetting sibling metadata, and adds `cards-core.json` and `cards-text.json` split
  from `cards.json` by `split-card-db.mjs` (`119`, ADR 0011; the Vite build does the same). `dataset-manifest.mjs` also supports
  `scripts/generate-data-manifest.mjs`.
- Schedule: publication follows the two Monday rebuilds; assembly runs in `deploy.yml`
  (when it runs: [deploy.md](../docs/deploy.md)).
- Secrets: automatic `GITHUB_TOKEN` (write for publication, read for assembly);
  production Pages deployment separately uses its existing OIDC permissions.
- Both rebuilds share a concurrency group, keep the other dataset files and push with a lease, so two cannot overwrite each
  other. Every published revision is an orphan commit, so weekly data leaves no history. A failed tag fetch keeps the
  previous tags with a warning; invalid tags abort.
- **Manifest entries** have a content-addressed `version`, ISO `generatedAt`, `sha256`, `bytes` and `source`. A publisher updates
  the date of what it fetched, even when the content is the same, and leaves the others alone. Publications from before
  the manifest are dated by their Git commit, never by the deploy. Committed fallbacks carry their extraction date.
- `node scripts/generate-data-manifest.mjs` rewrites the metadata of the committed snapshots and the deck metadata, keeping the
  dates of identical files. Never run it just to silence a stale-data warning: run the refresh.
- `http.mjs` owns identified JSON requests with polite bounded retry delays;
  `io.mjs` owns gzip input and gzip/base64 JSON writing; `cli.mjs` guards import-safe CLIs.

## Workflow maintenance

Every Scryfall bulk consumer uses `.github/actions/scryfall-bulk/action.yml`.
`lib/scryfall-bulk.mjs` resolves fresh metadata on every run, prefers JSONL, streams
the download and preserves file-level gzip (consumers detect magic bytes). It sends
the project User-Agent, spaces requests, retries transient HTTP failures up to four
attempts, honors Retry-After (stopping if the requested wait exceeds 60 seconds)
and stops on refusal. Failed/empty
downloads never enter the cache. Cache keys include type, upstream timestamp and URL;
there is no stale restore-prefix fallback. HTTP Content-Encoding is decoded by fetch.

The weekly rebuilds stay two workflows on purpose: each can be run alone, and Deploy Pages and Precon Import listen for them by
name.

All third-party Actions are pinned to full commit SHAs with version comments.
Permissions are explicit per job; data/report workflows have concurrency groups.
Dependabot checks both Actions and npm weekly.

### Archived one-off workflows

These definitions last lived at commit
[`d35ef2d57d894eadfb7191f9f40f26a9a49955ea`](https://github.com/anf1978/PodMates/tree/d35ef2d57d894eadfb7191f9f40f26a9a49955ea/.github/workflows).
Their local pipeline scripts are retained; restoring a publishing workflow needs review.

| Deleted workflow             | Purpose / replacement                                                                                                  |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `pricescry-probe.yml`        | One-URL response capture for source investigation; local `pricescry/pricescry-probe.mjs` remains.                      |
| `pricescry-tcgcsv-probe.yml` | One-off tcgcsv endpoints/network investigation; production collector is `pricescry/pricescry-tcgplayer.mjs`.           |
| `pricescry-backfill.yml`     | Run-once MTGJSON historical import into production; `pricescry/pricescry-mtgjson.mjs` remains for deliberate recovery. |

`spellbook-snapshot-probe.yml` is still in use despite its name: see Commander Spellbook above.

## Precon benchmarks (`reference-corpus/`)

- `benchmark-baselines.mjs <out-dir>` builds `PRECON_FINGERPRINTS`, `STAPLES_BASELINE` and
  `MANABASE_BASELINE` from all Try-a-Deck samples with the engine and the committed card DB;
  `--update-public-data` writes them into `public/data/` and refreshes their manifest entries.
  The baselines round and take medians the way Python does (`statistics.median`, `round(x, 3)`), like the script they were
  first built with; fingerprints are `buildFingerprintVector()` per sample.
- `benchmark-baselines.test.mjs` requires the committed files to equal the builder's output (pinned
  golden fixtures). If an engine or sample-deck change breaks it, the benchmarks are stale: refitting
  moves the Deck Chart's Closest Match, staples and mana-base checks, so do it deliberately with a
  change doc (as in 034).
- Run by hand; no schedule, network access or secrets. `recovered/` keeps the original chat-session
  scripts verbatim as a record (see its README); they are never run.

- The same builder writes the reference set, `REFERENCE_SCORES` / `REFERENCE_TIERS`: one row of five
  one-decimal axis scores per sample (precons `p`, curated decks `t`; `NOT_IN_REFERENCE` lists samples
  not scored in yet), then one row per committed tuned and cEDH reference deck (`reference-decks.mjs` reads
  them in manifest order: tuned, then cEDH).
- `fetch-reference-decks.mjs` fetches those decks (054): `reference-decks.json` is the spec and record
  (tier, commander, archetype, source URL and fetch date, event for cEDH, primer links) and
  `decks/{tuned,cedh}/<key>.txt` the committed 100-card lists. Tuned: EDHREC optimized average decks; cEDH:
  EDHTop16's 20 most-played commanders, best finish each; primer links from the cEDH Decklist Database's
  GitHub data. Needs network (edhrec.com, json.edhrec.com, edhtop16.com, raw.githubusercontent.com;
  `NODE_USE_ENV_PROXY=1` behind a proxy); existing files are kept unless `--refresh`. The reference set scores them (055), and the golden fixtures
  pin their cards (`generate-fixture.mjs` includes them).

- `opening-hand-study.mjs [out.json]` runs the opening-hand simulator over the samples and reference decks
  (pinned fixtures) next to that day's Speed and Consistency and writes `opening-hand-study.json`, a dated
  research snapshot (056). Nothing reads it and no test pins it.

- `impact-cards.mjs` fits the default impact cards from the stored reference decks (058: 7+ of 20 cEDH, at
  most 2 of 30 tuned, at most 1 precon; no Game Changers; lands only when fast mana) and prints the list;
  `impact-cards.test.mjs` fails until `src/data/impact-defaults.ts` matches it.

## Precon importer (`precons/`)

- Inputs: MTGJSON `DeckList.json`, `SetList.json` and one `decks/<file>.json` per candidate (public, no key),
  the latest `cards.json` (the `data` branch, else the committed snapshot) and the committed datasets.
- `import-precons.mjs --cards <cards.json> --report <md> [--change-doc-dir docs/changes]` appends new Commander
  precons (released on/after `IMPORT_SINCE`, not already present by name, key or commanders, exactly 100 cards, every
  card in the database) to `TRY_A_DECK_OPTIONS` with `addedAt` and suggested labels, refreshes the deck metadata
  and manifest entries, and writes the report and a change doc. Decks still missing cards or not yet released are
  reported as waiting.
- `snapshot-guard.mjs <before.snap> <after.snap>` allows golden snapshot additions only.
- Schedule: `precon-import.yml`, after each successful main `Rebuild Card Database`, and manual. It adds the new cards to the
  golden fixtures (pinned cards stay first and unchanged), rebuilds the benchmarks and reference set from the fixtures, writes
  snapshots for the new decks, runs the guard and `npm run check`, then force-pushes `wip/precon-import`, opens or updates a pull
  request that asks the owner for a review, and runs CI on it. It never merges. With nothing new it stops after its report.
  Secrets: none (`GITHUB_TOKEN` only).
- Traffic: identified User-Agent (`PodMatesPreconImport/1.0`), two list files plus one deck file per new deck,
  1 s apart, bounded retries via `lib/http.mjs`; deck files are fetched only for new candidates.

## Showcase decks (`showcase-decks/`)

- `showcase-decks.json` (labels, `addedAt`, the list file and a `provenance` note that is not published) and
  `decks/<file>.txt` (100 cards, commander first) are the source of the Try a Deck **Showcase** decks (093):
  intrinsically interesting lists such as a tournament winner or a combo reference.
- `node pipelines/showcase-decks/add-showcase-decks.mjs` writes them into `TRY_A_DECK_OPTIONS` (`source: "curated"`,
  `showcase: true`; a deck with the same key is replaced in place) and refreshes the deck metadata and manifest.
  Then pin their cards with `node tests/golden/generate-fixture.mjs --add public/data/cards.json` and add their golden
  snapshots (`npm run golden:update`, checked with `precons/snapshot-guard.mjs`). The test fails until the published
  file matches the source. No network.
- Showcase decks stay out of the precon benchmarks and the reference set (`benchmarkSamples()` in
  `reference-corpus/benchmark-baselines.mjs`), so adding one moves no Closest Match, staples, mana-base or percentile.

## Knowledge lists (not recovered)

`know-build` (`KNOW_JSON`) and `impact-cands` (`IMPACT_CANDS`) are not in this repository; its full history
and the owner's chat sessions were searched (`020`). They also need
inputs that are not here (the ranked community card lists). The committed datasets are frozen: they work,
but cannot be refreshed. Do not invent replacements or rewrite them.
