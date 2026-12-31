# 175: Cards whose name was typed with a curly apostrophe

Date: 2026-12-31

## Summary

The art for Y'shtola, Night's Blessed stayed blank after `173`. Phones and some sites write a curly apostrophe (’), while card names use a
straight one ('), and parts of the site took the two for different cards. They now count as the same.

## What users see

With a commander typed or pasted with curly apostrophes:

- The strip above Chart deck shows the commander's name, colours and art. Before, it said "Your deck" with no picture.
- Deck tiles, thumbnails and avatars show its art, and deck colours and colour badges count it.

## How it works

`normalizeName()` (`src/cards/lookup.ts`) is the key card names are compared by. It now turns curly apostrophes into straight ones.
`card-art.ts` uses it too, and so do four places that made their own lower-case key: `findPageCard()`, the colour badges, the pod
profile's deck colours and the most used commander.

Such names in a decklist were already found, as a near match; they are now an exact one. No data or score changes.

## Testing

- New tests for the key, the form's preview and the batch picture lookup.
- The built site was charted with both spellings of this card. Before the change the preview was blank with the curly one; after it, both
  show the art.

## Risks and rollback

No two card names differ only by their apostrophe. Revert the commit to undo it.

## Related

`152`, `173`.
