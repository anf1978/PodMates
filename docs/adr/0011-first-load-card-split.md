# ADR 0011: The first load is the code plus the card core; card text and the Spellbook follow

**Status:** Accepted (2026-12-17: the owner chose option A of
[docs/history/proposals/first-load-size.md](../history/proposals/first-load-size.md), "Do A")

## Context

Plan §10 sets a first-visit download target of under 1,500,000 gzip bytes. The page downloaded about 2,937,000:
code about 488,000, the card database about 1,942,000 and the Commander Spellbook about 473,000. Oracle text is
two thirds of the card database, and only analysis (and the card viewer) needs it. Names, type lines and costs
are what the deck form, card search and decklist checking need.

## Decision

1. The deploy publishes the card database as two more files split from `cards.json`: `cards-core.json` (every
   field, with the Oracle text positions `o` and `ob` left empty) and `cards-text.json` (those two columns, with
   the card count and three check names). `cards.json` is still published unchanged, for older cached pages and as
   the fallback when the split files are missing from the manifest.
2. The page loads the code, `cards-core.json` and the small datasets first, then `cards-text.json` and the
   Spellbook together. The text is merged into the same card objects before the loading bar says Ready, so nothing
   charts until it is in and every score stays byte-identical. A text file that does not match the core is refused
   and the boot error shows.
3. **"First load" in plan §10 means code + `cards-core.json` + the small boot datasets and the manifest.** The
   budget checks it against 1,500,000 gzip bytes. Code stays under 800,000 (ADR 0009) and everything up to the first
   chart (first load + card text + Spellbook) stays under 3,500,000.

## Consequences

- First load measured at 1,119,953 gzip bytes (2026-12-17), about 380,000 under the target. Total bytes before the
  first chart are unchanged (2,903,882); a visit that never charts (MyPods, PriceScry) saves about 1.3 MB.
- Tuple positions and the published `cards.json` schema do not change; the split is derived at build and deploy
  time (`pipelines/lib/split-card-db.mjs`), so the weekly card bots need no change.
- Option B (a smaller text file) is declined (2026-12-18): the card text stays whole, every card and its reminder
  text, because players do not always follow the rules and in some pods anything goes (`120`).
