# 116: Extra turns count toward the bracket only when they can chain

Date: 2026-12-17

## Summary

The Bracket check used to call any deck with two or more extra-turn cards an "extra-turn chain" (Bracket 4).
A friend of the owner pointed out that red cards such as Final Fortune, Last Chance and Warrior's Oath cannot
chain: you lose the game at the end of the extra turn they give, so a second extra turn never comes. PodMates now
leaves those cards out of the count unless the deck can stop that loss, for example with Sundial of the Infinite
(end the turn with the trigger on the stack), Stifle (counter the trigger) or Platinum Angel (you can't lose).
It also reads chaining more fully: one card that takes extra turns again and again (Sage of Hours, Time Sieve)
or a combo that loops extra turns now counts as a chain on its own, and a deck with one extra-turn spell is told
which of its cards could recast or copy it.

## What users see

Deck Chart → Bracket panel reasoning:

- A deck whose extra-turn cards are only Final Fortune-style cards, with nothing that stops the loss, is no longer
  pushed to Bracket 4 by them; a line explains why they are not counted.
- With an escape card the line names it ("Final Fortune would make you lose at the end of the extra turn, but
  Sundial of the Infinite can stop that…") and the cards count as before.
- A repeatable extra-turn permanent, or a combo whose result is infinite turns (any number of pieces), puts the
  deck at Bracket 4 with a line saying so.
- One extra-turn instant or sorcery plus cards such as Mnemonic Wall, Eternal Witness or Twincast: the line names
  those cards and says Brackets 1–3 allow it only if the deck is not built to take more than one extra turn. The
  bracket itself does not move (a decklist cannot show intent).

No score, axis, Spark, Spirit Band or centrality changes.

## How it works

- `src/engine/extra-turns.ts` (new): `readExtraTurnChain(entries)` reads, for a deck with at least one extra-turn
  card, the self-loss extra-turn cards (one entry per copy; text says "you lose the game", with a cleave
  card's bracketed text removed first, so a cleaved Alchemist's Gambit is a normal extra turn), the repeatable
  sources, the escape cards (`end the turn`, `counter target … triggered ability`, `you/players can't lose the
game`, `if you would lose the game`) and the recursion/copy cards (only kept when an extra-turn card is an
  instant or sorcery). `readExtraTurnVerdict(agg, max)` turns that, plus any detected combo whose outcome is
  "infinite turns", into the over-the-limit flag and the reasoning lines.
- `src/data/curated-cards.ts`: `REPEATABLE_EXTRA_TURN_SOURCES` (Time Sieve, Magistrate's Scepter, Magosi, the
  Waterveil, Lighthouse Chronologist, Sage of Hours, Wanderwine Prophets, Ichormoon Gauntlet), hand-picked from
  every non-spell extra-turn card in the card database; one-shot sources (sacrifice, exile, planeswalker
  ultimates), Medomai the Ageless ("can't attack during extra turns") and Time Vault (needs an untapper: a
  Spellbook combo) are left out.
- `src/engine/analyze.ts` stores the result as the optional `agg.extraTurnChain` (absent without an extra-turn
  card); `src/engine/brackets.ts` uses the verdict in place of the raw `extraTurn > 1` test.
- No data changes; no Firestore, dataset or storage changes.

## Testing

- New `src/engine/extra-turns.test.ts`: the card reading (self-loss, cleave, escapes, an activated-only counter
  that is not an escape, a repeatable source, recursion) and the bracket outcomes (self-loss cards not counted;
  counted with an escape; a self-loss card next to normal ones; a repeatable source; a three-card infinite-turns
  loop; recursion named without raising the bracket). `brackets.test.ts` unchanged and passing (two plain
  extra-turn cards still mean Bracket 4).
- Golden baseline before the change: 181 passed. `npm run golden:update`: 12 snapshots updated, 181 passed.

```
$ git diff --stat -- tests/golden
 .../__snapshots__/engine.golden.test.ts.snap       | 78 ++++++++++++++++++++++
 1 file changed, 78 insertions(+)
```

```diff
     "extraTurn": 1,
+    "extraTurnChain": {
+      "escapes": [],
+      "recursion": [
+        "Mirrorpool"
+      ],
+      "repeatable": [],
+      "selfLoss": []
+    },
     "extraTurnWeighted": 0.5,
```

Justification: the only changed field is the new `analysis.extraTurnChain`, added to the 12 sample decks that hold
an extra-turn card (cmd2019-mysticintellect, cmd2020-sneakattack, cmd2020-arcanemaelstrom, cmd2023-elvencouncil,
cmd2023-eldrazi-unbound, cmd2023-blastfromthepast, cmd2023-timeywimey, cmd2023-paradoxpower, cmd2023-ahoymateys,
cmd2024-creativeenergy, cmd2024-peaceoffering, showcase-kinnan-siege-2026). Escapes appear in two (Everybody
Lives!, Adric, Mathematical Genius), recursion in one (Mirrorpool, for Rise of the Eldrazi). No other field moves:
Speed, Consistency, Versatility, Disruption and Power Level, Spark, the Spirit Band and centrality are byte-identical
(the extra-turn counts that feed Power and the win paths are unchanged).

Brackets are not in the golden snapshot, so they were compared directly over all 180 samples before and after:
no deck changes bracket (no sample holds a self-loss extra-turn card, a repeatable source or a turn loop). One
reasoning line changes: cmd2023-eldrazi-unbound (Bracket 1–2) now names Mirrorpool as able to copy Rise of the
Eldrazi.

On the live site after the deploy: paste a deck with Final Fortune and Last Chance and no Sundial: the Bracket
panel explains they are not counted. Add Sundial of the Infinite: they count, and two of them mean Bracket 4.

## Risks and rollback

The escape and recursion patterns read card text, so an unusual wording may be missed (the deck then keeps the
old, stricter reading) or a card may be named as an escape when it only helps in some cases (Courageous Resolve
needs fateful hour). The repeatable list is curated and needs new cards added by hand. Undo with `git revert` of
the commit and push; no data to restore.

## Follow-ups

- Should one extra-turn spell plus recursion or copying raise the deck to Bracket 4? It is named only for now;
  the owner decides (ADR 0010 point 2).
- Pre-existing, unchanged here: the extra-turn pattern also matches cards that give an opponent an extra turn
  (Eon Frolicker) or only sometimes give one (Plea for Power, Perch Protection). They still count as extra-turn cards.

## Related

`109` (December 2026 bracket rules), `113`, ADR 0010.

Later changes: 117
