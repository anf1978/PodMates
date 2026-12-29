# 142: Player avatars

Date: 2026-12-29

## Summary

Players choose an avatar that stands for them wherever podmates see their name.

## What users see

- **My Profile → Choose avatar** opens a dialog with a live preview and **Surprise me**. A player picks:
  - a **picture**: one of 42 symbols drawn for PodMates, any card's art (search, zoom, slide or drag it into
    place), or their initials;
  - a **colour**, out of 12. A dot marks colours podmates already use, and sharing one is allowed;
  - a **frame**: round, shield or hexagon.
- Anyone who hasn't chosen shows their initials on a colour that stays the same for their account.
- The avatar appears in the pod's member list, player profiles, throughout the pod profile (Highlight buttons,
  awards, podium, standings, rivalries, Versus, deck card and the shared pod card), Gathering seats and invites,
  the turn trackers of Mana Maelstrom and War of the Guilds, Chronicles and "Who won?".
- The colour is also the player's colour in the pod profile's charts. When two players chose the same one, one of
  them is shown in a nearby shade there. Colours no longer depend on which deck loads first.
- The Deck Chart's battle comparison keeps its own seat colours.
- The member list's Steward buttons wrap under the name on a phone instead of covering it.

## How it works

- `src/ui/avatar-model.ts` is the pure model: the saved shape, `parseAvatar()` (podmates' avatars are untrusted
  data, so only known ids and clamped numbers pass), chart colours (`playerColors()`) and the register of avatars
  read so far. `src/ui/avatar-symbols.ts` holds the symbols. Accounts store symbol, colour and frame **ids**:
  never rename or remove one.
- `src/ui/avatar.ts` is `<pm-avatar uid name>`, a custom element that draws itself from the register and redraws
  when an avatar or its art arrives. Screens call `playerAvatar(uid, name)`. Initials are drawn by CSS, so they
  never become part of the page's text. `src/ui/avatar-canvas.ts` draws the same badge on shared pictures.
- `src/services/avatars.ts` fetches card art in one batch, and a pod's members for guests at a Gathering.
- **Data:** an optional `avatar` map on `users/{uid}` (the master copy) and on `pods/{podId}/members/{uid}` (what
  podmates read). `updateMyAvatar()` writes both; creating or joining a pod copies it in. The existing rules
  already allow both self-writes, so nothing is deployed to Firebase. Only a card's name and position are stored,
  never a picture or address.
- Past battles hold account ids, so they show each player's current avatar. Guests and players who left the pod
  show initials. Games of Maelstrom or Guilds saved before this change show initials.
- Artists are credited in the picker, on the player's profile, in the pod profile's Art credits and on the pod card.

## Testing

Unit tests cover reading and repairing saved avatars, initials, colour sharing, the self-updating badge, the
picker (nothing saved before Save, failed saves), dragging, and the cloud writes. The dialog, pod profile, pod
card, member list, seats, tracker and Chronicles were looked at in Chromium at phone size with made-up players
and placeholder art, not with real accounts.

## Risks and rollback

Revert the commit. The extra `avatar` fields are then simply ignored. If one pod's copy can't be written, the
player is told and can save again.

## Follow-ups

Frames earned through play (scoped, not built).

## Related

[139](139_feature_profile-pod-stats.md), [140](140_fix_pod-profile-highlight-player.md),
[141](141_feature_pod-profile-artwork.md)

Later changes: 143, 147
