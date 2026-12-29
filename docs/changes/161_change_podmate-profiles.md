# 161: Podmates' profiles are easy to find, and the tips catch up

Date: 2026-12-29

## Summary

A player could open a podmate's profile only from a small icon in the member list at the bottom of a pod's page, so the
owner took it to be impossible. Podmates now have a place on MyPods. The welcome card, tour and tips also cover the
latest changes.

## What users see

- **MyPods → Your podmates:** everyone from all the player's pods, once each. Tap one to see their profile.
- **A pod's page:** the member list is higher up, and each whole row opens the profile and says **View profile**. The
  invite link is just above it.
- **Pod profile → Decks:** highlighting a player offers **View … profile**.
- **Closing a profile** goes back to the pod or pod profile it was opened from, not to the page behind.
- **Onboarding:** a new tip for Your podmates. The welcome card, the end of the tour and the tips for My profile, a pod,
  a gathering, a player's profile, the pod profile and Decks mention podmates' profiles, Background lands, table mode and
  Battle over.

## How it works

- `src/features/pods/people.ts` holds the podmates list and the member list. Names come from `podCrowd()`, which MyPods
  already reads, so there are no extra reads. Opening uses the existing `profile:player` event.
- `openPlayerProfileOverlay()` stacks when a dialog is open.
- A tip about a stacked dialog now shows on top of it; before, tips there stayed hidden.
- What a profile shows, and who may read it, is unchanged: podmates only, without secret decks. No Firestore changes.
- Existing players see the new tip once. Reworded tips show only to players who haven't seen them, or after Show all tips
  again.

## Testing

Unit tests cover the podmates list, both ways in, closing back to the pod and tips on stacked dialogs. The pages were
checked in Chromium at phone size with made-up members, not with a signed-in account.

## Risks and rollback

Low. Revert the commit to undo it.

## Follow-ups

None.

## Related

[014](014_feature_profile.md), [042](042_feature_tutorials-social.md), [155](155_change_mypods-next-thing.md)
