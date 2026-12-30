# PriceScry feature

Card price history, movers, signals, spoiler radar and a trade planner, shown in yen. Read the root `CLAUDE.md`
first; data plumbing is in `src/services/price-data.ts`, and the publishing side is `pipelines/pricescry/` plus
`.github/workflows/pricescry-daily.yml`.

## Loading

- `index.ts` (public API, event listeners), `runtime.ts` (ports) and `pricescry.css` load with the page.
- `access.ts`, `screen.ts` and every view are one lazy chunk (`pricescry-screen-*.js`), fetched the first time
  someone opens PriceScry. `index.ts` reaches it only through `import("./pricescry-screen")`; never import the
  lazy files statically from eager code, or they merge into the main bundle. Don't use `manualChunks` for this:
  it pulls the whole app graph into the named chunk. The chunk imports shared code from main by hashed name, so
  a main change re-downloads it on update (`tests/e2e/pwa.spec.ts` expects exactly that).
- Entry: profile emits `pricescry:open`; Trades emits `pricescry:tab` ("ledger") after a save (ignored while the
  screen is closed). `src/app/pricescry.ts` supplies the ports (the Ledger and Spoiler Bait mounts, the shared
  `ui/card-search` picker over the page card DB, card-DB badges).

## Data branch

- Read-only from `https://raw.githubusercontent.com/anf1978/PodMates/pricescry-data/`, written once a day by the
  daily workflow (force-pushed). Files: `index.json` (day, firstDay, card count), `fx.json`, `movers.json`,
  `signals.json.gz`, `shadow-report.json`, `cheapwatch-report.json`, `radar.json`, `cards/NNN.json.gz`.
- `fetchPriceData` caches each path for the page's lifetime and unzips gzip by magic bytes (a server may already
  have unzipped it). A 404 means "not published yet", which views show as a message, not an error.
- Never dispatch the daily/backfill workflows from a feature branch: they publish to production `pricescry-data`.

## Shard format

- Cards live in 512 shards: `cards/` + `fnv1a(nameKey(name)) % 512` padded to 3 digits + `.json.gz`, holding
  `{ cards: { [nameKey]: record } }`. A record has `n` (name), `rs` (Reserved List), `gc` (Game Changer), `er`/`ers`
  (EDHREC rank and history), `p` (printings: Scryfall `id`, set `s`/`sn`, `cn`, release `r`, series `pr`) and `jp`.
- Series are change points `[[day, value], …]`: the value holds from that day until the next point. Days count
  from 2020-01-01 UTC; USD/EUR are cents, yen is yen, `fx.json` rates are yen × 10,000.
- Series keys: Scryfall `u`/`e` (non-foil US/EU), `uf`/`ef`, `ue`; MTGJSON `x` + provider (`t`/`c`/`k`/`m`) +
  kind (`r` retail, `b` buylist) + finish (`n`/`f`/`e`). MTGJSON wins for US/EU when present (back-filled history).

## Shared with the pipelines

- `src/shared/pricescry.ts` holds the one copy of `nameKey()`, `fnv1a()`, `shardOf()`/`shardFile()`, day numbers,
  `valueAt()` and the consensus price (`consensusAt()`); `services/price-data.ts` wraps them (`shardPath`,
  `consensusCents`) and `pipelines/lib/pricescry-lib.mjs` re-exports them. A different hash makes every published
  shard unreachable: `src/shared/pricescry.test.ts` pins shard numbers for known names.
- `src/shared/trade-plan.ts` holds `planTrade()`, used by `plan.ts` and `pipelines/pricescry/pricescry-study.mjs`.

## Standing decisions (Anthony's rules; do not relitigate without asking)

From the [Product Bible](../../../docs/history/product-bible-2026-11-10.md) §14.1, still in force:

- **Buying in Japan only; flipping on Mercari.** Anthony accepts the risk. Sellers of interest: Hareruya, Card Rush
  / BigMagic, Mercari / Yahoo Auctions. The horizon is days (flips around spoiler reveals).
- **The riser screen must never show a card unlikely to at least double.** The gate is one in three: `pShow: 0.33`
  in `pipelines/pricescry/pricescry-risers.mjs`.
- **Cost bar = Mercari's tracked rate:** 10 % fee + 230 yen shipping + 30 yen packing. Keep `japanCostModel`
  (`pipelines/pricescry/pricescry-study.mjs`) and `COSTS` (`src/services/trade-ledger.ts`) in step.
- Automatic reading of leaked images is allowed (API credits are fine); the spoiler radar may use non-official
  sources too.
- **No scraping, no spoofing, no evading blocks.** If a site refuses, say so and stop. Keep the honest User-Agent
  `PodMatesPriceScry/1.0 (+https://github.com/anf1978/PodMates)`.

(The Bible's last rule, "Claude delivers complete files; Anthony uploads them", is replaced by the branch workflow
in the root `CLAUDE.md`.)

## The password is a soft gate

The SHA-256 of the word is in `access.ts` and the page is public, so anyone can find or guess it. It keeps
casual visitors out, nothing more. Never put anything sensitive behind it; real protection needs a server.
"Unlocked" lasts for the browser session (`sessionStorage.pricescryUnlocked`).

## Rendering rules

- Views `paint()` into `#psBody` (render into a fragment, then replace), matching the old `innerHTML` screen.
  The Ledger and Spoiler Bait ports replace `#psBody`'s children themselves, so never keep a lit part on it.
- Keep cached re-renders synchronous (no `await` when data is already loaded). The modal focus trap refocuses
  when the clicked chip disappears; if that happens while "Loading…" is showing, the screen scrolls to the top.
- Inline text runs: one interpolation per run (see `src/ui/CLAUDE.md`); `cardLink` is `prettier-ignore` for that reason.
- `pricescry.css` loads before the main stylesheet. A selector that ties on specificity with an earlier global rule
  (e.g. `button:hover`) now loses, so restate it (see the tab/range button rules).
- The planner's result lines use `.ps-lotline` from `ledger.css`; trade dialogs use `trades.css`.
