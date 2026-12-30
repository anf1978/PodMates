# Open items

The owner's short list of what to pick up next, most important first. At the start of a session, mention any open
items to the owner before starting other work. When a push finishes an item, remove it here in that push and name
its change doc in the commit. Add items only when the owner asks.

## 1. Tidy stale branches and pull requests

- `wip/setup-needs` (2026-12-07): checked 2026-12-17. Both its commits are on `main` (`098`, and `099` re-did the
  `[wip]` setup-needs commit with every file it adds), so nothing is lost. Sessions cannot delete it (the
  GitHub proxy only lets a session push its own branch, tried 2026-12-17 and 2026-12-29), so it stays until the owner deletes it in
  GitHub → Branches; it is harmless meanwhile. Then remove this item. (PR #78 was closed when #80 replaced and merged it.)

## 2. Tighten the Firestore rules before the app opens up

**Not now** (owner, 2026-12-30): only the owner's own group uses PodMates today. Do this if the app takes off, before inviting people
outside that group.

- Any signed-in account can go around the app to read any pod, join without an invite, take the lead of a pod or read non-secret
  decks. The full list, each with an expected-failure test, is in `firebase/coverage.md`.
- A session writes and tests the new rules; the owner publishes them in the Firebase console.
