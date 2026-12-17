# Open items

The owner's short list of what to pick up next, most important first. At the start of a session, mention any open
items to the owner before starting other work. When a push finishes an item, remove it here in that push and name
its change doc in the commit. Add items only when the owner asks.

## 1. Tidy stale branches and pull requests

- `wip/setup-needs` (2026-12-07): checked 2026-12-17. Both its commits are on `main` (`098`, and `099` re-did the
  `[wip]` setup-needs commit with every file it adds), so nothing is lost. Sessions cannot delete it (the
  GitHub proxy only lets a session push its own branch, tried 2026-12-17), so it stays until the owner deletes it in
  GitHub → Branches; it is harmless meanwhile. Then remove this item. (PR #78 was closed when #80 replaced and merged it.)

## 2. Plan the first-load size (plan §10)

The first visit still downloads far more than the plan §10 target of <1,500,000 gzip bytes; `npm run budget`
prints the gap. Code is about 515 KB after `102`–`104`, and `106` makes `cards.json` about 13% smaller, but the card
database and the eager Spellbook are still most of it. `docs/deploy.md` (Bundle budget and the plan target gap)
says meeting §10 needs an agreed card/Spellbook loading redesign. The proposal is
[docs/proposals/first-load-size.md](proposals/first-load-size.md) (2026-12-17; recommends loading card text and the
Spellbook after first paint). The owner picks an option; record it as an ADR before building it.
