# 164: Fonts close to the ones on Magic cards

Date: 2026-12-30

## Summary

The styles named Cinzel, Cormorant SC and Crimson Pro, but no font file was ever shipped, so every device showed its own
serif (Georgia on an iPhone, for example). PodMates now brings its own: Alegreya for names, headings and buttons, near the
cards' Beleren, and STIX Two Text for the rest, near their rules text. The owner chose this pair from a mock-up.

## What users see

- The same fonts on every phone and computer. Deck and card names take less room.
- Numbers stand at one height ("3.7" no longer dips).
- The deck card, pod card, battle picture and avatar initials use them too.

## How it works

- `public/fonts/` holds four Latin `woff2` files (83 KB) from Fontsource and their licences. Both fonts are under the SIL
  Open Font License. Beleren and MPlantin are not used, because they are not ours to give out.
- `index.html` declares them with `@font-face` and preloads two. `size-adjust` (110% and 103%) brings them to the size
  of the Georgia the pages were laid out in. Until they arrive, the device's Georgia or serif shows.
- `tokens.css` has `--font-heading` and `--font-text`. Every `font-family` uses one of them, apart from the decklist box in
  Export (monospace).
- Alegreya has one weight, bold; lighter headings use it too. Letters outside Latin fall back to the device's serif.
- Pictures drawn on a canvas wait for `pictureFonts()` (`src/ui/share-picture.ts`) and are drawn again when it is done.
- The service worker keeps the fonts for offline use. The budget script counts them in the first load, not in the code.

## Testing

A browser test checks that both fonts load. Unit tests cover the budget. In Chromium at 390 and 320 pixels wide, the form,
results, all result panels, deck card, My profile, Ready-made, MyPods, a sample table and Table mode were checked for
words that wrap or spill out of buttons. At 390 all
fit. At 320, "View deck" and "Ready-made" take two lines, inside their buttons. Signed-in pages and real phones were not
checked.

## Risks and rollback

A label on a page that was not checked could wrap differently. The first visit downloads 83 KB more: 1,353,980 of
1,500,000 bytes. Revert the commit to undo it.

## Follow-ups

None.

## Related

[025](025_feature_themes.md), [131](131_change_charting-journey-visuals.md)
