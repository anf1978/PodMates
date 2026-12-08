# 105: The card database can be stored column by column, about 13% smaller

Date: 2026-12-08

## Summary

`cards.json` holds every card as one 16-field tuple (rows). Stored instead as one array per field (columns),
the same data gzips about 13% smaller, because each column's values look alike (names next to names, rules text
next to rules text). Every reader now accepts both layouts, and the weekly card build writes columns from
2027-01-05. With today's data that takes `cards.json` from 2,213,589 to 1,930,381 gzip bytes in the budget
(−283,208), the biggest single item in the boot-data total.

## What users see

Nothing changes now. After the switch, the first visit downloads about 375 KB less (the base64 file drops from
2,939,140 to 2,563,244 bytes before HTTP compression), with the same 35,858 cards.

## How it works

- `src/cards/db-codec.js`: `cardTuples(payload)` returns the tuples from `cards` (rows) or rebuilds them from
  `cols` (columns, marked `v: 2`). It throws when a payload has neither, or when the columns differ in length.
  `cardColumns(rows)` turns rows into columns. `decodeCardRecords` reads through `cardTuples`, so the app's
  worker and main-thread fallback, the golden fixture generator, the precon importer and the benchmark builder
  all read either layout. Tuple positions and the length guards for older rows are unchanged.
- `pipelines/card-db/build-card-db.mjs`: the plausibility checks still run on rows; the payload is then written as
  rows or columns. `--layout=rows|columns` chooses explicitly. Without it, `defaultLayout()` writes rows before
  `COLUMN_LAYOUT_FROM` (2027-01-05) and columns from then on. The delay matters because the app asks before
  updating: an installed copy keeps its old code until its user taps Reload, and code from before this change
  reads only rows. A month lets those copies update first. The workflow file is unchanged.
- `pipelines/lib/dataset-files.mjs`: publication validation reads either layout, so a columns build publishes.
- `public/data/cards.json` is generated and untouched; the saving lands with the first weekly rebuild on or
  after 2027-01-05.

## Testing

- `pipelines/card-db/build-card-db.test.mjs`: the real CLI builds the fixture as rows and as columns (gzip and
  plain input). Both decode to the same tuples, and both pass `validateDataset`. The default switches exactly at
  `COLUMN_LAYOUT_FROM`.
- `src/cards/db-codec.test.ts`: columns decode to the same card records as rows; mismatched or missing columns
  throw.
- Sizes measured on the committed `cards.json` re-encoded both ways.
- Chromium against a built preview whose `cards.json` was re-encoded as columns (manifest hash updated):
  "Ready — 35,858 cards and 74,540 combos", no console errors.
- `pipelines/lib/shared-runtime.test.mjs` still loads the builder under plain Node (it now imports
  `db-codec.js`, as the precon importer already does).

## Risks and rollback

A copy of the app from before this change that is still open after 2027-01-05 can't read a columns
`cards.json`; it shows the load error until its user taps Reload. To stop the switch, push the date later or
pass `--layout=rows` in the workflow. Reverting this commit after a columns build has published would break the
app, so revert only together with a rows rebuild (`workflow_dispatch` with the date pushed back).

## Follow-ups

- The Spellbook snapshot (466 KB gzip) might shrink the same way; not measured yet.
- Once the switch has shipped, rows-only code paths can go (keep reading rows for older cached datasets).

## Related

`102`, `103`, `104` (the code savings in the same request). `037` (the precon importer reads the card DB).

Later changes: 106
