# 059: Matchup Lab: simulated matchups against precons and podmates' decks

Date: 2026-11-29

## Summary

Signed-in players can now test one of their saved decks against a precon, a curated deck or a podmate's
shared deck. PodMates plays the two decks against each other 400 times, one on one at 40 life, and reports
who came out ahead, how fast, how the games were won and what each deck did along the way. It extends the
opening-hand simulation (056) with creatures, combat, removal, wipes, counterspells, burn, card draw, token
makers and combos. It is a model, not a game engine: a full rules engine with an AI opponent (as in Forge
or XMage, which are large Java programs) cannot run in PodMates' static site. The panel says so.

## What users see

- **MyPods** tab → new collapsed panel **Matchup Lab**, below The Full Ledger.
- Signed out: "Sign in to test your saved decks…". Signed in: two pickers. **Your deck** lists your saved
  decks. **Opponent** lists your podmates' shared decks first, then the Try-a-Deck precons, then the
  curated decks.
- **Run 400 games** shows "Simulating…" for a moment, then a headline ("Your deck is favoured: your deck won
  62% and … 36% of 400 simulated games", or "Too close to call" within 6 points) and a side-by-side table:
  won; won going first / second; typical winning turn; how it won (combat, combo, direct damage, on
  points); commander usually cast; board power on turn 6; removal, wipes and counters per game;
  mulligans per game. A note gives the share of games still even at turn 15.
- **How does this work?** explains the model and its limits.
- A first-use tip appears the first time the Run button shows.

## How it works

- Engine, `src/engine/matchup/` (pure, exported from `src/engine/index.ts`):
  - `cards.ts`: `buildMatchDeck` adds to the opening-hand card model each card's printed power and toughness
    ("*" counts 2), evasion, haste and one role: counter, wipe, removal, burn, tokens or draw (in that order of
    precedence, from the engine's card classification), whether it is free (Force of Will and the like), and
    the deck's win combos: lines that win alone or are infinite, at most four pieces (`winCombos`).
  - `combat.ts`: attacking (evasive creatures always; others when at least three quarters of the defender's
    untapped power, or when no blocker could kill them) and blocking (kill-and-survive first, then an even
    trade, chump only to survive; no first strike, trample or deathtouch).
  - `game.ts`: one game, up to 15 rounds. Each turn: untap, draw (the starting player skips the first draw;
    draw engines add one), land drop, a tutor for a land when short, a combo attempt (pieces in play, hand or
    command zone, tutors for missing pieces, one-shot mana allowed), mana pieces, a tutor toward the nearest
    combo, the commander (+2 tax each time it died; it can be countered), then other spells dearest first
    (removal on the biggest creature; a wipe only when 3+ power behind; burn 3; tokens; draw 2; combo decks
    hold tutors and instant/sorcery pieces; counterspells are held), then combat. Unspent mana stays open
    for the opponent's turn. Token-making permanents add a 1/1 each turn. Undecided at turn 15: the side ahead
    on life + 3 × board power by over 10% wins "on points".
  - `index.ts`: `simulateMatchup(a, b, games = 400)`, each deck first in half; a fixed seed and libraries
    sorted by name, so results are deterministic.
  - `opening-hand/game.ts` now exports `pay`, `unitsOf` and `drawOpeningHand` (with a draw-depth argument);
    the opening hands are unchanged (golden byte-identical).
- `src/services/matchup-decks.ts`: `matchDeckFromList` parses, matches, detects the commander, runs
  `analyzeDeck` for the combos and builds the `MatchDeck`.
- Feature `src/features/matchups/`: `index.ts` (mount, ports, loads decks on each open, runs after a 30 ms
  timeout), `state.ts` (picker order, headline, rows, notes), `view.ts`, `matchups.css` (linked in
  `index.html` and `vite.config.js`). Wiring: `src/app/matchups.ts`, imported in `src/main.ts` after
  saved-decks. `report-error.ts` gains the `matchup` operation.
- `index.html`: the `#matchupsPanel` panel. Tip `tip-matchups` in `tutorials/tips.ts`.
- Data: reads saved decks and podmates' shared decks through the existing services (no new Firestore paths,
  fields or writes) and the Try-a-Deck library. Nothing is stored.

## Testing

- `src/engine/matchup/matchup.test.ts`: stats parsing, combo filtering, blocking and chump rules, attack
  choices, determinism, an even mirror, bigger creatures winning, a deck winning by its combo far more often
  than the same cards without it, and refusing undersized decks.
- `src/features/matchups/matchups.test.ts`: picker order and preserved choices, the no-saved-deck message,
  the headline and table wording, the signed-out panel, a full load → run → result cycle, and the
  undersized-deck message.
- Calibration by hand over 8 decks per tier, every pairing (200 games each): precon vs precon 50%, tuned vs
  tuned 50%, cEDH vs cEDH 49%; tuned beat precons 73%; cEDH beat precons 60% and tuned decks 44%.
- `npm run check`; golden unchanged.
- On the live site: sign in, MyPods → Matchup Lab, pick a deck and a precon, Run 400 games.

## Risks and rollback

- **cEDH is understated.** PodMates recognises only a few of a competitive list's win lines (its combo list
  and the pinned Commander Spellbook snapshot find 0-9 per cEDH list), so combo decks that win through other
  lines lose games to creature decks that they would win in practice. The panel's explainer says so.
- A run takes about 0.1-0.2 s on a desktop and longer on a phone, on the main thread.
- Display only. `git revert` removes the panel; no data to undo.

## Follow-ups

- Wider combo knowledge for matchups (more Spellbook lines, Thassa's Oracle-style lines) would lift cEDH.
- Not modelled: multiplayer pods, commander damage, lifegain, anthems and equipment, first strike, trample,
  deathtouch, stax pieces and politics.

## Related

`056` and `057` (opening-hand simulation), `023` (Pod Comparison), `016` (MyPods).

Later changes: 060, 126, 129, 135
