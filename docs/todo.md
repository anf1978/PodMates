# Open items

The owner's short list of what to pick up next, most important first. At the start of a session, mention any open
items to the owner before starting other work. When a push finishes an item, remove it here in that push and name
its change doc in the commit. Add items only when the owner asks.

## 1. Take in the Commander Spellbook refresh

`wip/spellbook-refresh` (2026-12-07) holds a **Spellbook Snapshot Build** run that no session has taken in yet.
Take it in as `pipelines/README.md` describes: rebase it onto `origin/main`, re-pin the fixtures, explain the golden
diff in a change doc (`/engine-change`), and push it on your session branch. If it is too stale, run the workflow
again and take in the new run instead.

## 2. Tidy stale branches and pull requests

- `wip/setup-needs` (2026-12-07) looks superseded by `099` (Spellbook setup needs, already on `main`). Check that
  nothing on it is missing from `main`, then ask the owner to delete the branch.
- Dependabot PR #78 (npm group, opened 2026-12-09): see whether CI passes on it, and tell the owner whether it can
  be merged or needs a change.

## 3. Plan the first-load size (plan §10)

The first visit still downloads far more than the plan §10 target of <1,500,000 gzip bytes; `npm run budget`
prints the gap. Code is about 515 KB after `102`–`104`, and `106` makes `cards.json` about 13% smaller, but the card
database and the eager Spellbook are still most of it. `docs/deploy.md` (Bundle budget and the plan target gap)
says meeting §10 needs an agreed card/Spellbook loading redesign. Write a short proposal in `docs/proposals/` with
options (for example lazy or split card data, or loading the Spellbook only when combos are shown) and agree one
with the owner before building it.
