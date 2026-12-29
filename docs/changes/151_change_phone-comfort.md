# 151: Easier to tap and read on a phone

Date: 2026-12-29

## Summary

The deck tools were seven icons without words, and several buttons were too small for a finger. The tools now have
labels, small targets grew, and iPhones no longer zoom in on the deck form's fields.

## What users see

- **Try a deck, Load, Save, View, Export and Clear** are labelled buttons in a grid under Chart deck. The lock is a line
  that says "Keep this deck secret from my pod".
- On phones Chart deck is full width.
- On touch screens the account bar, dialog buttons and fields, panel headings and small panel buttons are at least 44px
  high. The round "?" is larger, with a finger-sized area around it.
- The form's fields use 16px text on touch screens. The form is a little longer because of it.

## How it works

The form's inline styles moved to `src/features/deck-form/deck-form.css`, so the page's 16px rule for touch screens now
applies to them; its labels are tied to their fields. The other sizes are one `pointer: coarse` block in
`src/styles/base.css`. Element ids are unchanged. No data changes.

## Testing

Measured in Chromium at 390px, signed out. The signed-in screens get the same rules but were not looked at.

## Risks and rollback

A row of small buttons in a signed-in dialog could wrap differently. Revert the commit to undo it.

## Follow-ups

A simpler start screen (one box for a list or a link) is waiting for the owner's opinion of a mock-up.

## Related

[006](006_feature_deck-form.md), [040](040_feature_tutorials.md)
