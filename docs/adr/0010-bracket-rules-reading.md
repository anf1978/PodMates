# ADR 0010: How PodMates reads the December 2026 Commander Brackets from a decklist

**Status:** Point 1 accepted (2026-12-15: the owner agreed that "two card combos that do nothing by themselves
are still two card combos"); points 2–4 proposed (Claude applied the suggested answers when the owner said to
start, pending the owner's agreement)

## Context

Wizards' Commander Brackets update of 2026-12-14 made every bracket limit a count of cards: Game Changers (0 / 3 /
6 / any), the Permanent Fast Mana Game Changers (0 in Bracket 3, 3 in Bracket 4), two-card combos (none below
Bracket 4), extra turns ("no intent to take more than one" below Bracket 4) and mass land denial (Bracket 5 only).
A few points still need a reading before code can apply them:

1. Is a two-card infinite loop that wins nothing by itself (infinite death triggers, infinite magecraft) a
   "two-card combo"? And a two-card line that needs a payoff (infinite combat phases, infinite mana)?
2. "No intent to take more than one extra turn" and "no way to recur or loop it" cannot be read from intent.
3. Bracket 5 now includes cEDH but is not limited to it, and Wizards expects a Bracket 5 deck to hold its own in a
   cEDH pod. PodMates already flags decks whose numbers sit in the cEDH range ("could function at a cEDH level").
4. Brackets 1 and 2 share every card rule.

## Decision

1. **Every two-card line counts.** A Spellbook or curated two-card combo (whether it wins alone or needs a payoff)
   and a two-card infinite loop that wins nothing both make a deck Bracket 4 at least. Wizards bars every two-card
   combo below Bracket 4 and gives no exception for loops; the deck containing one is what matters. Lines marked
   not bracket-relevant and combos of three or more cards set no bracket.
2. **Extra turns:** two or more extra-turn cards make a deck Bracket 4; one is allowed below it, with a reminder
   that it must not be recurred or looped. Since `116` and `117` PodMates reads whether the deck can chain
   extra turns, and any way of doing so makes it Bracket 4: two of its own extra-turn cards that can follow one
   another, one card that gives several or takes them again and again, an extra-turn spell plus a way to recur it
   (if it stays in the graveyard) or copy it, or a combo that loops extra turns. Final Fortune-style cards count only
   when the deck can end the turn, counter the trigger or stop the loss; extra turns for an opponent do not count,
   and a vote or coin flip is not worth recurring or copying.
3. **cEDH flag stays separate.** Bracket 5 is read from the cards alone (mass land denial, more than six Game
   Changers, more than three Permanent Fast Mana). The "could function at a cEDH level" line keeps its fitted
   thresholds; for a deck whose cards say Bracket 4 or lower it now suggests calling the deck Bracket 5 if it is
   built to win as fast as it can.
4. **"1–2" stays one result**, named Exhibition / Battlecruiser.

## Consequences

On the 180 sample decks (pinned fixtures), 14 precons move from Bracket 3 to 4 (one winning two-card combo, six
loops that win nothing, seven lines that need a payoff) and 7 decks from 4 to 5. The owner confirmed point 1, so these
moves stand. Change docs `109` and `113`.
