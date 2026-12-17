# 117: Every way a deck chains extra turns counts toward the bracket

Date: 2026-12-17

## Summary

"Chaining extra turns" means taking more than one extra turn in a row, so opponents never get their turn. `116`
stopped counting Final Fortune-style cards that cannot chain; this change, from an owner-supplied write-up of how
players chain extra turns, reads every way a deck can do it. Below Bracket 4 the brackets allow one extra turn and
"no way to recur or loop it", so PodMates now puts a deck at Bracket 4 when it can recur or copy its extra-turn
spell, when one card gives several extra turns or takes them again and again, when several extra-turn cards can
follow one another, or when a combo loops extra turns. Extra turns that go to an opponent, and turns that hang on
a vote or a coin flip, no longer count as the deck chaining.

## What users see

Deck Chart → Bracket panel. One line, "Can chain extra turns: …", names each way the deck can do it, for example
"Mnemonic Wall can return or recast Time Warp" or "Time Stretch gives more than one extra turn", and the deck is at
Bracket 4. Other lines explain cards that are not counted (Final Fortune without an escape; Eon Frolicker gives the
turn to an opponent). A deck with one extra-turn card and nothing to recur, copy or loop it is told it is fine in any
bracket.

Of the 180 Try a Deck samples one changes bracket: Eldrazi Unbound (2023) goes from 1–2 to 4, because Mirrorpool can
copy Rise of the Eldrazi. No score, axis, Spark, Spirit Band or centrality changes.

## How it works

`src/engine/extra-turns.ts` reads the deck (`readExtraTurnChain`) and decides (`readExtraTurnVerdict`). Its own
reading, not `PATTERNS.extraTurn`, so the calibrated scores are untouched:

| Way to chain (write-up section) | How PodMates reads it                                                                                                                                                                                                                                                                       |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Graveyard recursion (1)         | An extra-turn instant or sorcery that does not exile or shuffle itself (Time Warp, Temporal Manipulation, Capture of Jingzhou, Notorious Throng) plus a card that returns or recasts one: Archaeomancer, Eternal Witness, Mnemonic Wall, Mystic Sanctuary, Snapcaster Mage, Past in Flames. |
| Built-in buyback (1)            | Walk the Aeons counts as repeatable on its own.                                                                                                                                                                                                                                             |
| Library shuffle and tutors (2)  | Nexus of Fate and Beacon of Tomorrows are not recurrable from the graveyard; their tutor loops (Planar Portal, Isochron Scepter + Mystical Tutor) come from the Spellbook and curated "infinite turns" combos.                                                                              |
| Copies and multi-turn cards (3) | Any extra-turn instant or sorcery plus a copy effect (Narset's Reversal, Twinferno, Reverberate, Swarm Intelligence, Isochron Scepter and Panoptic Mirror within their mana-value cap); Time Stretch, Teferi, Master of Time and Ral Zarek give more than one turn.                         |
| Critical mass (3)               | Two or more of the deck's own extra-turn cards that can follow one another (as before).                                                                                                                                                                                                     |
| Repeatable permanents (4)       | `REPEATABLE_EXTRA_TURN_SOURCES` (Time Sieve, Magistrate's Scepter, Sage of Hours, Magosi, Lighthouse Chronologist, Wanderwine Prophets, Ichormoon Gauntlet); their infinite loops with token makers and proliferators come from combo data.                                                 |
| Red "lose the game" turns (5)   | As in `116`: counted only with an escape (Sundial of the Infinite, Obeka, Stifle, Platinum Angel); Final Fortune + Isochron Scepter + Sundial chains.                                                                                                                                       |
| Combos                          | Any detected combo whose result is infinite turns, however many pieces.                                                                                                                                                                                                                     |

Not counted: extra turns for another player (Eon Frolicker, Emrakul, the Promised End, Perch Protection's gift,
Timesifter); a vote, a single coin flip or an opponent's action (Plea for Power, Expropriate, Stitch in Time,
Seedtime) still counts as an extra-turn card but is not worth recurring or copying, and Expropriate gives no sure
second turn. A "copy that spell" trigger limited to spells that target something (Bill Potts) is not a copy effect
here.

`agg.extraTurnChain` gains `cards`, `forOthers`, `chance`, `multi`, `recurrable`, `spells` and `copies` (with an
optional mana-value cap); `brackets.ts` reads only the verdict. No data changes.

## Testing

- `src/engine/extra-turns.test.ts` (rewritten, 13 tests) uses the real Oracle wording of each card above: the
  card reading, and one bracket case for each way (and each exception: exiling and shuffling spells, Squelch,
  Isochron's cap, votes, Bill Potts, opponents' extra turns). `brackets.test.ts`' two-card case now gives a chain.
- `npm run check`: 138 files, 1,183 tests passed. Golden before the change: 181 passed; `npm run golden:update`:
  12 snapshots updated, 181 passed.

```
$ git diff --stat -- tests/golden
 .../__snapshots__/engine.golden.test.ts.snap       | 222 +++++++++++++++++++--
 1 file changed, 203 insertions(+), 19 deletions(-)
```

```diff
     "extraTurnChain": {
-      "escapes": [],
-      "recursion": [
-        "Mirrorpool"
+      "cards": [
+        "Rise of the Eldrazi"
+      ],
+      "chance": [],
+      "copies": [
+        {
+          "maxMv": null,
+          "name": "Mirrorpool"
+        }
       ],
```

Justification: the only changed field is `analysis.extraTurnChain` on the same 12 samples as `116` (every deck with
an extra-turn card). Every added and removed line is inside it; no score, axis, Spark, Spirit Band or centrality
value moves. Brackets are not in the snapshot, so they were compared over all 180 samples against `116`: one deck
moves (Eldrazi Unbound, 1–2 → 4, Mirrorpool copies Rise of the Eldrazi); the reasoning now names Ral Zarek (more
than one turn) in Mystic Intellect, which was already Bracket 4, and Plea for Power stays one extra-turn card in
Elven Council (a vote; Seeds of Renewal can return it, which is not counted).

On the live site: chart a deck with Time Warp and Mnemonic Wall (Bracket 4, "Mnemonic Wall can return or recast
Time Warp"); swap Time Warp for Alrund's Epiphany (it exiles itself: fine below Bracket 4).

## Risks and rollback

Recursion and copy effects are read from card text, so a deck holding Eternal Witness or Reverberate for other
reasons is still read as able to recur or copy its extra-turn spell; the brackets ask for no way to do so, and the
panel names the cards. Unusual wordings may be missed. Undo with `git revert` and push; no data to restore.

## Follow-ups

- (Done in `118`.) The calibrated scores still use `PATTERNS.extraTurn`, which misses "two extra turns" (Time Stretch, Teferi,
  Master of Time) and counts extra turns given to opponents. Fixing it moves Power and win paths for every such deck:
  an `/engine-change` for the owner to ask for.
- Bracket 5 reasoning lists no extra-turn line (unchanged).

## Related

`116`, `109`, ADR 0010.

Later changes: 118
