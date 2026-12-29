# 145: Chronicles as a storybook, Matchup lab and Deck log in art, and a finishing pass

Date: 2026-12-29

## Summary

The visual language of the pod profile (141) and the art-led screens (143) now reaches the rest of the app: Chronicles,
Matchup lab, Deck log, player profiles, deck previews, Deck crafter, the two games' turn-order lists, notifications,
empty screens and the front page. No score, saved field or Firestore path changed.

## What users see

- **Chronicles**: each battle is a card with the winner's art across the top (every deck's when nobody won), the other
  decks as small squares with their players' avatars, the fun rating as stars and best moments as quotes. The journal
  no longer scrolls inside a box: it opens with six battles, and **Show older battles** adds six more.
- **Share picture** on every battle draws it as a picture to share or save. Nothing is uploaded.
- **Who won?** shows the decks as art tiles. Battles to rate show their decks.
- **Matchup lab**: both decks are art tiles facing off, the result is the slanted VS split with each win rate, and
  the picker, gauntlet and recent matchups show each deck's art.
- **Deck log**: a banner, wins, losses and unmarked battles as one strip, and the changes as a timeline with the cards
  that went in. Each change's gem is green when the Spark rose, red when it fell and gold when it held.
- **Player profile and deck preview**: a banner of the player's commanders, or the deck's, replaces the card picture.
- **Mana Maelstrom and War of the Guilds**: the turn-order lists show each deck's art and its player's avatar.
- **Notifications** show who each notice is about. The coloured dot moved to the corner of their avatar.
- **Front page**: signed-in players see their newest decks above the form, one tap from loading, and behind the
  logo. Without saved decks there are two ways to begin: ready-made decks or Deck crafter.
- **Empty screens** in MyPods, My profile, Spoiler Bait, Deck crafter and notifications have a symbol and say what to
  do next.

## How it works

- `src/ui/deck-art.ts` gained `deckThumb()` (a framed square), `versusSplit()` (moved from the pod profile's Versus
  tab, `.pod-face*` became `.vs-*`) and `emptyNote()`. `share-picture.ts` gained `drawCover()`; the dialog's
  `.share-canvas` styles are shared.
- `chronicles/story-view.ts` renders one battle and `battle-picture.ts` draws it; `view.ts` groups and pages them.
  The entry buttons are `data-chron="edit|del|winner|share"`.
- `saved-decks/shelf.ts` renders `#deckShelf` and `#frontArt` from the decks already loaded, after sign-in, each quiet
  refresh, a save, and the new `cards:ready` event (a deck's colours need the card data).
- Opening the inbox loads the pods' members once per visit for their avatars (`meetPodmates()`); nothing is read
  before it is opened.
- The profile runtime no longer needs `fetchCardImageUrl`.

## Testing

New: `chronicles/story.test.ts` and `saved-decks/shelf.test.ts`; the Deck log and Chronicles tests follow the new
layout. Screens were checked at phone size with made-up players and placeholder art, not on a real phone or with a
real pod.

## Risks and rollback

More art is downloaded from Scryfall, but only what is on screen, and it is reused within a visit. A Chronicle keeps
the commander's name only, so a misspelt one shows an empty frame beside its name. Reverting the commit restores the
old screens; nothing saved depends on the new ones.

## Follow-ups

None.

## Related

[017](017_feature_chronicles.md), [038](038_feature_deck-log.md), [059](059_feature_matchups.md),
[060](060_change_matchup-lab-redesign.md), [141](141_feature_pod-profile-artwork.md),
[142](142_feature_player-avatars.md), [143](143_change_deck-art-and-game-night-visuals.md)

Later changes: 152, 153, 156
