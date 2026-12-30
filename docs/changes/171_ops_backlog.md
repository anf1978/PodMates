# 171: One backlog for everything not done yet

Date: 2026-12-30

## Summary

Ideas for later were in two places: a short todo and a Follow-ups section in nearly every change doc, which nobody went back to.
`docs/backlog.md` is now the only place. Every old follow-up was checked against the code and the later change docs, and what is
still open is in the backlog. Change docs only say what was done.

## What users see

Nothing. For the owner: `/backlog` in a session shows what is open and what to do next, and "do BL-6" starts on an item.

## How it works

- **`docs/backlog.md`** replaces `docs/todo.md`. Next is worth picking up soon, Parked says what brings each item back, Dropped says
  why not. Ids are permanent. The first sorting is Claude's suggestion and the page says that the owner has not looked at it yet.
- **`.claude/commands/backlog.md`**: the read-only `/backlog` command.
- **`CLAUDE.md`**: a session starts by reading Next, a finished item leaves the backlog in the same push, and something worth doing
  later is offered to the owner in the same session.
- **Change docs:** the template and `tests/change-docs.test.ts` no longer ask for a Follow-ups section, and neither does the pull
  request template. Older docs keep theirs as history.
- **`docs/phone-workflow.md`** says how to use the backlog from a phone.
- Permanent ids, the Dropped list and the command come from the backlog of another project. Its file per item was left out:
  the change docs already record what was built.

Left out of the backlog because the tidy plan has them: stale comments, casts between feature types, job timeouts and tests on Windows.

Leftover branches deleted on GitHub, with their last commits. The Dependabot ones were merged; the `data-…` ones held November
copies of the files that `data` has in newer form.

| Branch                                   | Last commit |
| ---------------------------------------- | ----------- |
| `data-p2-2-cutover-bot-datasets`         | `bc7371c`   |
| `data-p5-1-pipelines-move`               | `0649512`   |
| `data-p5-2-workflows-tidy`               | `f0b23dd`   |
| `dependabot/npm_and_yarn/npm-23db7a9ce4` | `d762201`   |
| `dependabot/npm_and_yarn/npm-97b16ec8e4` | `9e3925d`   |
| `dependabot/npm_and_yarn/npm-b2535450aa` | `a97d8ec`   |
| `dependabot/npm_and_yarn/npm-c33e352708` | `122b825`   |

No app code, score or data changes.

## Testing

- `npm run typecheck` and `npm run lint` pass; golden is unchanged. The unit tests ran on a Windows PC with Node 26 and
  `NODE_OPTIONS=--no-experimental-webstorage`. All pass except `template-report.test.mjs` and `firestore-indexes.test.ts`, which build
  file paths in a way that only works on Linux; both are listed under stage 5 of the tidy plan.
- No browser or Firestore rules tests were run: no app code changed. CI runs them when the pull request opens.

## Risks and rollback

An old follow-up that still mattered could have been judged done. The change docs still have them all. Undo with `git revert`; that
does not bring the branches back.

## Related

`107`, `168`, `169`, `170`.
