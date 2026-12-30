# 168: Codebase audit: pod powers, saved lineups, stuck jobs and dead code

Date: 2026-12-30

## Summary

The owner asked for the whole codebase to be checked for flaws, redundancy and dead ends. This fixes what was clear and safe;
findings that need the owner's decision are under Follow-ups.

## What users see

- **Host a gathering:** a saved lineup can be deleted (it asks first, in place). Before, the limit message said "Delete an old
  one first" but nothing on the page could.
- **Pods:** a co-leader who leaves or is removed loses those powers. Before, they stayed on the pod's co-leader list, so they
  could still change the pod, and had the role back without being promoted if they rejoined.
- The Key Interactions sheet uses the theme's panel colour instead of a fixed near-black.

## How it works

- `leavePod()` and `removePodMember()` take the person out of `coLeaderIds` with `memberIds`. `joinPodByInviteCode()` does the
  same, for people who left before this change.
- `lineup-picker.ts` draws the lineup row and calls `deleteTableFormation()`, which existed but was never used.
- `getJson()` (`pipelines/lib/http.mjs`) gives up on a request after 30 seconds and retries dropped or stalled connections. The
  win-rate job of 28 December hung on one request until GitHub stopped it after six hours, so win rates stayed at 21 December.
- Removed: exports nothing used (`winningDeck`, `explainerButtonHtml`, `renderInto`, `formatScreen`, `watchLiveGatherings`,
  `loadLiveGatherings`, `forceSyncMyPodIds`, `classMap`, `ManaColor` and two Firebase types), unused CSS and ids, and the Deck
  Crafter's copies of the shared card-search styles and helpers.
- `npm audit fix` updated tool packages within their current major versions.

## Testing

New tests: leaving, removal and rejoining as a former co-leader; deleting a lineup without losing the half-filled form; a hanging
request that is retried. Golden snapshots are unchanged.

## Risks and rollback

No field, path or score changes. Someone removed before this change stays on the co-leader list until they rejoin. Revert the
commit to undo it.

## Follow-ups

- The Firestore rules gaps listed in `firebase/coverage.md` are still open; the owner chose to
  leave them until the app opens beyond their own group (`docs/todo.md`, item 2).
- Deleting a pod leaves its battles, gatherings and activity in Firestore, where the app can no longer reach them.
- Firebase 13, Vite 8, Vitest 5 and Firebase tools 16 are major upgrades that clear the remaining `npm audit` warnings.
- `rebuild-winrate-database.yml` has no `timeout-minutes`.

## Related

[167](167_fix_deck-badges-and-secret-links.md)
