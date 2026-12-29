# 153: Back to top, lists that keep up, and Chronicles that open by themselves

Date: 2026-12-29

## Summary

Follow-ups from the owner's first look at 150 to 152 on a phone.

## What users see

- **Results bar:** an arrow at the left goes back to the top of the page.
- **Latest decks:** a deck deleted in My decks or My profile leaves the list on the front page at once. If the form
  still holds that deck, Start again asks before throwing it away, since it is the only copy left.
- **Edit list, Deck crafter and Start again** keep their names on one line on narrow phones.
- **Chronicles and stories** shows the first pod's battles as soon as MyPods opens. A player in several pods gets a button
  for each, and the choice stays while the page is open. The chosen pod is also the active one for the rest of MyPods.
- **Reloading on MyPods** while signed in shows the pods once sign-in is confirmed, not the sign-in message (a fault of
  150).

## How it works

- `services/saved-decks.ts` emits `decks:changed` whenever the account's decks are read again or one is forgotten; the
  shelf redraws on it. My profile's delete and refresh now read them again.
- MyPods emits `pods:listed`, and `pods:active` when its first or chosen pod differs from the last one announced, so
  coming back to the tab doesn't reload every panel. Chronicles emits `pods:choose`.
- When the pod or account changes, Chronicles empties its journal and says it is opening, so one pod's battles are never
  shown, or edited, under another's name.
- If the pods can't be read, the active pod is kept.
- `src/app/pods.ts` draws MyPods again when the account changes and the tab is showing.

## Testing

Unit tests cover the shelf after a delete, choosing a pod, the switch between journals and back to top. Measured signed out
in Chromium at 360px and 320px. The signed-in screens were not looked at.

## Risks and rollback

Opening MyPods now reads the first pod's Chronicles once per visit. Revert the commit to undo it; no stored data changes.

## Follow-ups

None.

## Related

[145](145_change_storybook-lab-and-finishing-pass.md), [150](150_change_nothing-gets-lost.md),
[152](152_change_one-box-start.md)
