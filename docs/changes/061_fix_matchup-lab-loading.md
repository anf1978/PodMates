# 061: Matchup Lab loads reliably and says what went wrong

Date: 2026-11-29

## Summary

A player reported an error message when using Matchup Lab. Its simulation works with real decks (checked end
to end in the browser with the real card database), so the failure was in loading. Opening the panel while
the card database was still loading stopped on "Card database still loading" until it was closed and opened
again; a saved-decks fetch that failed looked like "Save a deck to your account first"; one failing source
(for example a podmate's decks) hid everything; and a stored deck with a missing or odd field could stop the
whole list from loading. Each of these is now handled.

## What users see

- Opening Matchup Lab before the card database is ready shows "Gathering decks…" and loads by itself when
  the data arrives.
- If your saved decks fail to load: "Couldn't load your saved decks." with a **Try again** button (instead of
  "Save a deck…").
- If the opponents fail to load, your decks still show, with "Couldn't load the opponents (precons and
  podmates' decks)."
- Decks without a decklist are left out of the pickers; a deck without a commander still appears (its
  commander is found from its list).

## How it works

- `src/features/matchups/state.ts`: `toDeckOption(raw, colorsOf)` turns a stored or library deck into a picker
  option, tolerating missing or non-string fields and a failing colour lookup; it returns null without a
  decklist. Exported from the feature with the `RawDeck` type.
- `src/app/matchups.ts`: builds every option through `toDeckOption`; `myDecks` throws when
  `refreshSavedDecks()` reports a failed fetch and nothing is loaded; `opponents` loads the library and
  podmates' decks with `Promise.allSettled`, so only a library failure fails the list.
- `src/features/matchups/index.ts`: `refresh` waits for the card database (checking every second while the
  panel is open), loads your decks and the opponents independently with their own messages, and offers
  `retry`. `view.ts` shows the Try again button.
- No data changes.

## Testing

`matchups.test.ts`: decks with missing, non-string or padded fields and a throwing colour lookup; one source
failing while the other shows; Try again after your decks fail; waiting for the card database. A browser run
with the real card database mounted the panel with real precons (one without a commander field), ran a
matchup and a gauntlet, with no console errors. `npm run check`.

## Risks and rollback

Small. `git revert` restores 060's loading.

## Follow-ups

If the error persists, its exact text will show which step failed: each failure now has its own message.

## Related

`059`, `060`.

Later changes: 063
