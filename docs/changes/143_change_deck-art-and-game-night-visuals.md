# 143: Deck art and game night visuals

Date: 2026-12-29

## Summary

Deck lists, MyPods and game nights now look like the pod profile: commander art, deck-coloured frames and avatars.
Eleven more avatar frames, and a fix for an unreadable button. Scores and saved data don't change.

## What users see

- **Deck tiles:** Load a Deck, My Profile and Try a Deck show each deck as a card with its commander's art, a frame
  in the deck's colours, its mana symbols and its owner's avatar. Try a Deck's descriptions are no longer in capitals.
- **MyPods:** each pod is a banner with the art of the commanders it played lately and its members' avatars. A pod's
  own page opens on the same banner, and Host a Gathering, View Pod Profile and Spoiler Bait are picture tiles.
- **Game nights on MyPods:** live nights and invitations are banners that show who is coming.
- **Gathering:** a table seen from above. Each chair gets its commander's art when a deck is picked. Below it, a tile
  per seat. **End Gathering** moved to the bottom.
- **Battle results** open on a line-up of every deck. Rule Zero is a card per deck (bracket, style, combos and Game
  Changers) instead of paragraphs; tap one for the full breakdown. Closed panels show their answer in the heading.
- **Avatar frames:** Card, Diamond, Gem, Octagon, Crystal, Banner, Tower, Leaf, Flower, Sunburst and Gear.
- **Fix:** hovering over **Open the Gates** made its label unreadable (pale on yellow).

## How it works

- `src/ui/deck-art.ts` and `.css` are the shared pieces: `<pm-art card>` (asks for a picture only once it is on
  screen, one request for all that appear together), `deckFace()` inside a `.deck-tile`, `artReel()` inside an
  `.art-banner`, `deckVars()` for the frame's colours and `artCredits()`, which names the artists of the art
  shown in the same dialog. Text sits on a `--bg-slot` fade. `src/services/deck-art.ts` supplies colours and artists.
- The pod profile's crossfading banner, the bracket shield (`src/ui/bracket-crest.ts`) and the closed-panel answers
  (`.pv`) moved there from their features, so there is one of each.
- `src/services/pod-crowd.ts` reads a pod's members and its eight newest Chronicles once per visit for its banner. A
  pod without battles uses its players' newest saved decks.
- `gatherings/table-view.ts` draws the table; `comparison/answers.ts` writes the panel answers.
- Accounts store frame **ids**: never rename or remove one. A page that hasn't updated yet shows a new frame as round.

## Testing

New: `deck-art.test.ts`, `pod-crowd.test.ts`, `gatherings/visuals.test.ts` and a comparison test. Screens were checked
at phone size with made-up players and placeholder art, not on a real phone or with a real pod.

## Risks and rollback

More pictures are downloaded from Scryfall, but only those on screen. MyPods reads up to eight more documents per pod
per visit. Reverting the commit restores the old screens; a saved new frame then shows as round.

## Follow-ups

Chronicles, Matchup Lab, Deck Log and a finishing pass over the smaller screens.

## Related

[007](007_feature_try-a-deck.md), [015](015_feature_pods.md), [016](016_feature_gatherings.md),
[023](023_feature_comparison.md), [131](131_change_charting-journey-visuals.md),
[141](141_feature_pod-profile-artwork.md), [142](142_feature_player-avatars.md)

Later changes: 144, 145, 154, 155
