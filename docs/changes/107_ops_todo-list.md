# 107: An open-items list that every session reads

Date: 2026-12-13

## Summary

There was no single place to leave "what to do next" for the next Claude session. `docs/todo.md` now lists the
owner's top open items, and `CLAUDE.md` tells every session to read it and mention open items at the start. The
first three items are taking in the Spellbook refresh, tidying stale branches and pull requests, and planning how to
meet the first-load size target.

## What users see

Nothing.

## How it works

- `docs/todo.md`: the numbered open items, most important first, each with enough context to start.
- `CLAUDE.md`: the header links `docs/todo.md`, and a new rule 12 says to check it at the start of a session, mention
  open items to the owner, and remove an item in the push that finishes it.

No code or data changes.

## Testing

Docs only. `tests/change-docs.test.ts` checks this doc's name and headings.

## Risks and rollback

None beyond a stale list; remove finished items as they ship. Undo with `git revert <sha>`.

## Follow-ups

The items in `docs/todo.md`.

## Related

`099`, `102`–`106`, ADR 0009.

Later changes: 171
