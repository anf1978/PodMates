# 147: Badges

Date: 2026-12-29

## Summary

Players earn 54 square badges with Un-set card art: 42 automatically, 12 given by a pod's Stewards. A badge can be
used as an avatar.

## What users see

- **My profile → Badges** shows the ten badges earned last. **Show all 54 badges** opens the full list, grey until
  earned. Tapping one shows how it is earned, how far along you are, when you got it, and the card and artist.
- **MyPods → a pod** has the same shelf for the whole pod, with the avatars of everyone who has a badge under it.
  A podmate's profile shows theirs.
- **Give badge** beside a member lets a Steward or Co-Steward give one of the 12 awards with an optional reason, or
  take it back. Nobody can give themselves one.
- **Use as my avatar** on a badge you have opens the avatar dialog with it chosen. The dialog also has a **Badge**
  tab, and there is a new Square frame.
- A message appears when you earn a badge, and the bell lists new badges, yours and your podmates'. Both can be
  switched off under "What to tell me about".
- Battles, wins and hosted gatherings count across all your pods, including those from before this change. Wins need
  a recorded winner. Secret decks don't count, because a badge could give them away.
- A badge stays once earned, even if Chronicles are cleared or the deck is deleted.

## How it works

- `src/ui/badge-list.ts` is the list. **Accounts store the ids: never rename, remove or reuse one.** Each row holds
  the Scryfall id of the Un-set printing, so the picture is never a reprint's and needs no lookup.
- `src/services/badge-rules.ts` (pure) turns battles, decks and pods into progress. `src/services/badges.ts` reads only
  what the badges still missing need, saves new ones and copies them to the pods.
- `src/app/badges.ts` runs that check in the background: after the cards load, on opening a pod (at most every ten
  minutes) and after saving a deck. My profile always runs it.
- `src/ui/badge-model.ts` checks what comes from other people's documents; `src/ui/badge-shelf.ts` draws the shelf and
  the sheet; `src/features/pods/badges.ts` is the Stewards' dialog.
- **Data:** optional `badges` (`{ id: { at, found } }`) on `users/{uid}`, copied to `pods/{podId}/members/{uid}`, and
  optional `awards` (`{ id: { at, by, byName, note } }`) on the member document. `avatar` gains the kind `badge` and an
  optional `badge` id. The published rules already allow these writes, so nothing is deployed to Firebase.
- Awards belong to one pod, and leaving it loses them.
- Notices are built on the device from the member lists, because the rules allow no new activity type.

## Testing

Unit tests cover every group of rules, reading old and damaged records, the check against an in-memory Firestore
(several pods, a failed read, secret decks, no repeats), the shelf, the sheet, the Stewards' dialog, notices and badge
avatars. A rules test covers who may write awards. The screens were looked at in Chromium at phone size with made-up
players and the real art, not with real accounts.

## Risks and rollback

- Each player's own app decides what they earned, and a player may write to their own member document, so someone
  who writes to Firebase directly could forge a badge. Stopping that needs stricter rules.
- Someone on an older version sees initials for a player whose avatar is a badge.
- A check reads the pods' Chronicles again, which adds Firestore reads.

Revert the commit to remove it; the extra fields are then ignored.

## Follow-ups

None.

## Related

[142](142_feature_player-avatars.md), [139](139_feature_profile-pod-stats.md)

Later changes: [165](165_fix_badge-names-one-line.md) (names on one line, fewer badges in a row, twelve newest), [166](166_feature_badge-tiers.md)
(frames by tier, series), [167](167_fix_deck-badges-and-secret-links.md) (unreadable decks)
