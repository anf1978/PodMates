# 119: The first visit downloads the card text after the core card data

Date: 2026-12-17

## Summary

The first visit downloaded about 2.9 MB before the page was usable, twice the plan's 1.5 MB target. Two thirds of the
card database is rules text, which only deck analysis needs. The card database is now also published as a small
"core" file (names, types, costs and the rest) and a "card text" file. The page loads the core first and the text
alongside the combo snapshot, so the first load is now about 1.12 MB. The owner chose this (option A of
`docs/proposals/first-load-size.md`) on 2026-12-17; ADR 0011 records it.

## What users see

The loading bar shows "Loading card text..." near the end. The page says Ready and charting works once the text and
the combo snapshot are in, as before. Scores, card search and every other feature are unchanged. Visits that never
chart a deck download about 1.3 MB less.

## How it works

- New `pipelines/lib/split-card-db.mjs`: `splitCardContents()` turns the published `cards.json` into the core (the
  same payload with columns `o` and `ob` empty and `textSplit: true`) and the text file (`{ v: 1, count, check,
o, ob }`, `check` holding the first, middle and last card names); `addSplitCardFiles()` adds both files and their
  manifest entries ("Split from cards.json <version>").
- `pipelines/lib/assemble-datasets.mjs` adds the split files when the deploy assembles `dist/data/`. A Vite plugin in
  `vite.config.js` does the same for `npm run build` (into the configured output folder) and serves them from memory
  on the dev server.
- `src/cards/db-codec.js`: `decodeGzipBase64Json()` (shared by the card and text decoders) and `applyCardText()`,
  which checks the count, column lengths and check names, then fills `o`/`ob` on the same card objects.
- `src/cards/load-db.ts`: `cardDatasetName()` picks `cards-core` when the manifest lists both split files, else
  `cards`; the result says `textSplit`; `loadCardText()` fetches and merges the text.
- `src/services/card-db-boot.ts`: starts the text download as soon as the core is in, beside the Spellbook, and
  waits for it before Ready. A text failure is a required-data failure (the boot error), like the core.
- `scripts/bundle-budget.mjs`: first load = code + manifest + `cards-core` + tags, win-rates and the four reference
  files (< 1,500,000); ready to chart = first load + `cards-text` + Spellbook (< 3,500,000); code < 800,000.
- Data: `cards.json` and its manifest entry are unchanged and still published; two new published files,
  `cards-core.json` and `cards-text.json`. The committed `public/data/` is not changed. No Firestore changes.

## Testing

- `pipelines/lib/split-card-db.test.mjs`: the core keeps every other field, core + text rebuilds exactly the
  whole file's records (row and column layouts), text from another card list is refused, manifest entries.
- `src/cards/load-db.test.ts`: the split manifest loads `cards-core.json` and reports `textSplit`.
- `src/services/card-db-boot.test.ts`: Ready waits for the text; a text failure rejects without Ready; the whole
  file skips the text.
- e2e: `db-worker.spec.ts` expects exactly one `cards-core` and one `cards-text` request (never `cards.json`);
  `pwa.spec.ts` expects both in the dataset cache.
- With the real data (35,984 cards) the merged records equal the whole file's. `npm run build && npm run budget`:
  code 488,648; first load 1,119,953; ready to chart 2,903,882.
- On the live site: open PodMates in a private window, DevTools → Network: `cards-core.json` and `cards-text.json`
  load, `cards.json` does not; chart a deck as usual.

## Risks and rollback

If the text file and core ever disagree (a deploy writing one without the other), the check refuses the text and
the boot error asks for a reload; a manifest without the split files falls back to `cards.json`. Pages cached by the
service worker keep working: they ask the new manifest for `cards.json`, which is still published. Roll back with
`git revert <sha>` and push; no data needs undoing.

## Follow-ups

Option B (drop reminder text and unplayable cards from the text file) needs an `/engine-change`; decide once these
numbers have been seen.

## Related

`105`, `106` (column layout), `099` (Spellbook size), ADR 0009 (code budget), ADR 0011,
`docs/proposals/first-load-size.md`.

Later changes: 120
