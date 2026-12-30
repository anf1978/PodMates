# 160: Full-art lands behind the app

Date: 2026-12-29

## Summary

Players can put full-art lands from the Un sets behind the whole app. The background changes to the colours of the deck
they open. The owner suggested it, and wanted variety.

## What users see

- **My profile → Background lands:** No lands (as before, and the default), Unhinged, Unstable, Unglued, Unsanctioned, two
  Unfinity sets, or **Surprise me**, another set each day. Works signed out. Saved on the device.
- **Change with the deck** (on unless switched off): a green and white deck on Deck chart shows that set's Plains melting
  into its Forest, and so on up to five colours.
- **Your land** shows when no deck is open and in MyPods: a basic, or the colour theme's own colours. With Change with
  the deck off, it always shows.
- **Table mode** shows the lands of the player whose turn it is.
- The page names the set and its artists above the footer.
- With lands on, panels let a little of the art through, and the newest decks' art in the header makes way.

## How it works

- `src/data/home-lands.ts` lists each set's five lands by Scryfall card id; `services/home-lands.ts` holds the choice
  (`pm-home-lands` in local storage) and decides the colours.
- `<pm-lands>` (`src/ui/land-backdrop.ts`) draws them. It waits for every picture, then fades the new scene in. If one
  can't be loaded, the background stays as it was. The service worker keeps card art, so chosen lands work offline.
- `src/app/home-lands.ts` feeds it from the chart, the deck form, the tabs (new event `mode:shown`) and the theme. My
  profile hands its section over with `profile:lands`.
- A veil in the page's own dark colour keeps text readable. It deepens once the header has scrolled away.

## Testing

Unit tests cover the colours, the daily set, the saved choice, the picker and a picture that fails. A browser test
picks lands, reloads, charts a deck and changes tab. Contrast of the text that stands on the art was measured in all six
sets on a phone screen.

## Risks and rollback

Each land is a download of about 60 to 180 KB, only for players who turn this on. Pictures are 470 to 750 pixels wide,
so they look softer on large screens. Revert the commit to undo it.

## Follow-ups

None.

## Related

[025](025_feature_themes.md), [143](143_change_deck-art-and-game-night-visuals.md), [156](156_feature_table-mode.md)

Later changes: 162, 163
