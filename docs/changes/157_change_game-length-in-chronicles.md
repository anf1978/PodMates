# 157: Chronicles keep how long a game was

Date: 2026-12-29

## Summary

A battle run in Table mode is saved with its game turns and its length, at the owner's request.

## What users see

A battle's card in Chronicles reads, for example, "27 December 2026, 21:14 · 9 turns · 1 h 02 min". The picture to share
says it too. Battles logged without Table mode, and older ones, look as before.

## How it works

`addChronicleEntry()` writes two new optional fields on the entry, `gameTurns` and `gameMinutes`, together with the battle.
Existing fields are unchanged and the Firestore rules already allow them. A clock over 12 hours means nobody ended the
game, so nothing is written for it. `lengthLabel()` in `services/table-turns.ts` is the one place that words it.

## Testing

Unit tests cover the saved fields, the 12-hour limit, and the card with and without them.

## Risks and rollback

Revert the commit to undo it; entries already saved keep two fields nothing reads.

## Follow-ups

None.

## Related

[156](156_feature_table-mode.md)
