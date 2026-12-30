# 165: Badge names stay on one line

Date: 2026-12-30

## Summary

On a phone, five badges shared a row and longer names ran onto a second or third line. Each name now stays on one line at
every screen size.

## What users see

- Bigger badges, fewer in a row: three on most phones, two on very narrow ones or with larger text, four on wide screens.
- Every name on one line. A long one, such as "Master of ceremonies", has smaller letters on narrow badges.
- The twelve newest badges at the top, up from ten, to fill whole rows.

This covers My profile, the pod's badges, a podmate's profile, "Give a badge" and the avatar dialog.

## How it works

- `badgeName()` (`src/ui/badge-shelf.ts`) gives each name its number of letters. `badges.css` makes the badge a size
  container and picks the largest size up to 12px at which that many letters fit. A longer name added later fits too.
- `.badge-grid` and `.badge-choice` share one `auto-fill` grid.

## Testing

A unit test covers the count and the letter number. In Chromium, all 54 names were measured at 320, 360, 375, 390 (also with
text at 130%), 430, 768 and 1280 pixels wide: each took one line and none was wider than its badge.

## Risks and rollback

"Master of ceremonies" is about 8px on a 360-pixel phone. Tapping a badge shows its name in full size. Revert the commit
to undo it.

## Follow-ups

None.

## Related

[147](147_feature_badges.md), [164](164_change_card-like-fonts.md)
