# 152: One box to start, and a bar on the results

Date: 2026-12-29

## Summary

Charting a deck began with four empty fields, a link box, a list box and eight buttons. It now begins with one box that
takes a list or a link. PodMates fills in the commander and the name, and the person changes them only if they are wrong.
The results have a bar that stays at the bottom of the screen.

## What users see

- **Start:** "Chart a deck", one box ("Paste your decklist, or a Moxfield or Archidekt link"), Chart deck, then "Or start
  from" with **My decks**, **Ready-made** and **Build one**. Signed-in players' newest decks follow.
- **After pasting a list or a link:** the box gives way to the deck strip, then "Commander (PodMates' best guess)" or
  "Commander (named in your list)", and "Deck name", each with **Change** (**Add** when no commander is found). Below
  Chart deck are **Edit list**, **Deck crafter** and **Start again** (which still asks first about an unsaved deck).
  Typing a list by hand keeps the box open.
- **A whole new list pasted over the old one** starts afresh: the last deck's commander, player and name go.
- **The Player field is gone.** A saved deck takes the signed-in account's name. Decks that already name a player keep it.
  Deck crafter fills in the account's name and no longer insists on one.
- "Keep this deck secret from my pod" shows only when signed in.
- **On the results:** a bar with **Wins**, **Runs**, **Weak**, **Share** and **Save**. The chapter on screen is marked.
  View deck and Export are under the title card. The bar replaces the title card's three jump buttons.
- Saving without a commander opens the Commander field. When the form is off screen, Save's message also shows as a
  toast.

## How it works

- `deck-form/steps.ts` sets `data-step` (`start`, `ready` or `edit`) on `#deckPanel`, and `deck-form.css` shows each
  step's parts. The fields keep their ids and stay in the page, so drafts, Deck crafter and Saved Decks read them as before.
- `deck-form/link.ts` recognises a link and imports it through the same Worker call. A late answer never overwrites
  what was typed meanwhile. A typed link is imported when Chart deck is pressed.
- `deck-form/preview.ts` uses the engine's `guessCommander` (149) and reports where the commander came from.
- `playerName()` in `services/deck-form.ts` is the form's hidden player, otherwise the account's display name. The saved
  field `player` is unchanged.
- The `form:edit` event opens a field. `deck-chart/story/results-bar.ts` runs the bar, a sticky element inside the results.
- The "Import a deck" tip went with its field; "Paste a decklist" now mentions links. The tour names the new buttons.
  Charting closes an open tip, which would cover the bar.

## Testing

Unit tests cover the steps, pasting, links (including a failed and a late one), the guess, and the bar. The browser specs
follow the new buttons. Walked through signed out at phone size with a made-up link answer; the signed-in screens and a
real phone were not checked.

## Risks and rollback

A list of fewer than ten different cards pasted by hand keeps the box open. Accounts without a display name save with the
player "Player". Revert the commit to undo it; no stored data changes.

## Follow-ups

None.

## Related

[006](006_feature_deck-form.md), [131](131_change_charting-journey-visuals.md), [145](145_change_storybook-lab-and-finishing-pass.md),
[149](149_fix_commander-guess.md), [151](151_change_phone-comfort.md)

Later changes: 153, 158
