# 166: Badge frames that show how hard a badge is

Date: 2026-12-30

## Summary

All badges had the same gold frame. Each badge now has a tier, named like card rarities, and the tier decides its frame. Badges
that count the same thing form a series, which their sheet shows.

## What users see

| Tier            | Frame                                        | Badges |
| --------------- | -------------------------------------------- | ------ |
| Common          | Thin dark iron                               | 12     |
| Uncommon        | Silver with a second line inside             | 13     |
| Rare            | Gold with cut corners                        | 12     |
| Mythic          | Thick orange-red, corner gems, glow          | 5      |
| Steward's award | Teal with round corners and a star on a seal | 12     |

- Badges not earned yet show their frame, faded, with the art still grey.
- "Show all 54 badges" opens with a key to the frames.
- Tapping a badge names its tier. For the six series (battles, wins, win streaks, decks, deck changes, gatherings) it lists
  every step. In My profile, an earned badge also shows progress to the next one, "You: 37 of 50 for Veteran".
- Badges already earned get their frames at once. A lower badge stays when a higher one is earned.

## How it works

- `src/ui/badge-tiers.ts` holds the tier of each id and the series. A new badge without a tier does not compile.
- Tiers were set by judgement, not from how many players hold each badge. They are not saved, so one can be moved by
  changing one word.
- `badgeSquare()` (`badge-shelf.ts`) draws art and frame everywhere: shelves, sheet, "Give a badge" and the avatar dialog.
  `badges.css` holds the frames. Tiers differ in shape as well as colour, and screen readers hear the tier's name.
- `openBadgeSheet()` takes everything the player or pod has (`held`), and `have()` for progress.
- Badge avatars and notifications keep their own frames.

## Testing

Unit tests check the count in each tier, that every series gets harder step by step, the sheet and its progress line. The
shelf, key and sheet were looked at in Chromium at 320, 390 (also with text at 130%) and 1280 pixels, with sample players.

## Risks and rollback

No stored data changes. Revert the commit to undo it.

## Follow-ups

None.

## Related

[147](147_feature_badges.md), [165](165_fix_badge-names-one-line.md)
