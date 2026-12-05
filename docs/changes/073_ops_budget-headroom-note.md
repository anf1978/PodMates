# 073: A reminder that the code budget is nearly full

Date: 2026-12-03

## Summary

After the Deck Chart effects (`072`) the code is 745,373 of the 750,000 gzip bytes the budget allows, so about
4.6 KB is left. The owner chose to keep the limit for now and asked to be reminded before more changes are made.
This note puts that reminder where every future session reads it.

## What users see

Nothing.

## How it works

- `CLAUDE.md` Gotchas: a line asking the next session to state the headroom to the human before adding visible
  features or effects, and to offer trimming or an agreed higher limit.
- `docs/deploy.md`, Bundle budget: the measured headroom and the owner's choice.
- No code or data changes.

## Testing

`npm run check` (change-doc names and headings).

## Risks and rollback

None. Remove the two notes once the limit or the headroom changes; `git revert` undoes this.

## Follow-ups

Update or remove the note when the budget is trimmed or the limit is raised.

## Related

`072` (Deck Chart storm effects).

Later changes: 083
