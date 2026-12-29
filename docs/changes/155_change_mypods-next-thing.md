# 155: MyPods leads with the next thing to do

Date: 2026-12-29

## Summary

MyPods answers "what do I do now?" first, and lets someone without an account try a game night. The first half of the
owner-approved step 4; `156` is the second.

## What users see

- **Signed out:** a sample table to try without an account comes first, then **Sign in**. Before, there was only the
  sign-in button.
- **Signed in:** one banner for the most urgent game night: a live table, then an invitation, then your own invites
  waiting for replies, then nights you said yes to. Anything else is one line each below it.
- **Battles to rate** in the active pod get a line there too, which opens the list.
- **Host a gathering** is on the page itself. With several pods it asks which one is playing.

## How it works

`gatherings/landing.ts` ranks the open nights (`nightRank`) and draws only the first as a banner. The pods feature listens
to `chronicles:pending` for the count and emits `chronicles:surveys` and `gatherings:host`.

## Testing

Unit tests cover the order, the lines, hosting with one or several pods and the rating line. The signed-out page was
looked at in Chromium at phone size; the signed-in one was not.

## Risks and rollback

No stored data changes. Revert the commit to undo it.

## Follow-ups

None.

## Related

[143](143_change_deck-art-and-game-night-visuals.md), [156](156_feature_table-mode.md)

Later changes: 161
