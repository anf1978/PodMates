# 106: The card build writes the column layout now

Date: 2026-12-08

## Summary

`105` taught every reader the column layout of `cards.json` but held the builder on rows until 2027-01-05. The
owner asked not to wait, so the builder now writes columns by default, and the next card rebuild publishes them.
`cards.json` drops from about 2,213,600 to about 1,930,400 gzip bytes in the budget (−283 KB).

## What users see

The first visit after the next card rebuild downloads about 375 KB less, with the same cards. A copy of the app
from before `105` that is still open (an installed app whose user hasn't tapped Reload since 2026-12-08) can't
read the new layout: it shows the card-database load error until they tap Reload, then works.

## How it works

- `pipelines/card-db/build-card-db.mjs`: `DEFAULT_LAYOUT` is `"columns"` and replaces `COLUMN_LAYOUT_FROM` and
  `defaultLayout()`. `--layout=rows` still writes the old layout.
- The workflow is unchanged; the weekly rebuild (or a manual run) publishes the new layout.

## Testing

- `pipelines/card-db/build-card-db.test.mjs`: both layouts still build, decode and validate; the default is
  columns.
- The column layout was checked in Chromium under `105`.

## Risks and rollback

The stale-copy error above is the cost of not waiting. To go back to rows, revert this commit and run the card
rebuild. Don't revert `105` while a columns `cards.json` is published.

## Follow-ups

None.

## Related

`105`.
