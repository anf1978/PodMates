# 138: Closing a deck dot returns to the pace chart

Date: 2026-12-28

## Summary

In a pod's profile, tapping a dot in **Pace & Interaction, Across the Library** asks whether to chart that deck.
Closing that question used to load the whole profile again and jump to its top. The question now opens on top of
the profile, so closing it leaves you at the chart, exactly where you were.

## What users see

- Cancel, Escape or a tap outside the question closes only the question. The profile stays open at the same scroll
  position, with no reload.
- **Chart Deck** closes both and charts the deck, as before.

## How it works

- `src/ui/confirm.ts`: new `showStackedConfirmModal()`, a confirm in a stacked layer. It shares its buttons with
  `showActionConfirmModal()`, whose behaviour is unchanged.
- The public profile port `showActionConfirmModal` is now `confirmOverProfile` (`public-runtime.ts`,
  `src/app/profile.ts`) and needs no cancel callback, because the profile is never closed.
- No data changes. Cancelling also no longer re-reads the pod's members and decks from Firestore.

## Testing

`public-profile.test.ts` opens the real dialogs: Cancel, a click outside and Escape each keep the same profile
without loading again; confirming closes both and charts the deck. On the live site: MyPods, open a pod, View Pod
Profile, scroll to the chart, tap a dot, then tap outside the question.

## Risks and rollback

Display only. `git revert` the commit.

## Follow-ups

None.

## Related

`014` (public profiles), `015` (pods).

Later changes: 139
