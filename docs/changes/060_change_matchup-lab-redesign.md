# 060: Matchup Lab redesign: versus card, deck picker, gauntlet and visual results

Date: 2026-11-29

## Summary

Matchup Lab (059) worked, but choosing decks meant scrolling two long dropdowns, the Run button did not
stand out, and the result was a plain table. It now shows the two decks side by side as a "versus" card,
picks decks in a searchable dialog with filters and suggested opponents, has one clear Run button with a
progress bar, and draws the result as a verdict, a split win bar and a card per deck. A new Gauntlet runs your
deck against six suggested opponents at once and ranks them, and this visit's matchups are listed for
comparison. The simulation itself is unchanged.

## What users see

On **MyPods → Matchup Lab** (signed in):

- **Versus card**: a tile for **Your deck** (gold) and **Opponent** (cyan), each with colour symbols, the deck
  name, commander or archetype and set, **Spark and bracket**, and a **Change** button. The opponent starts
  empty ("Choose an opponent"). On phones the tiles stack around the VS badge.
- **Deck picker** dialog: a search box (commander, deck name, archetype, set or podmate), chips with counts
  (**Suggested**, All, Podmates, Precons, Curated), colour filters (the deck must include each chosen colour),
  and readable rows. Suggested lists the three precons closest in game plan to your deck (the Deck Chart's
  Closest Match), and opens first when there are suggestions. Long lists show the first 60 until you search or
  filter.
- **Run matchup**: the main button ("Choose an opponent to run" until both are chosen), with a progress bar
  that counts games.
- **Result**: a verdict badge (Strong favourite, Favoured, Even, Underdog, Big underdog) with a one-line
  headline; a split win bar (yours, undecided, theirs); a card per deck with its win rate, going first /
  second, typical winning turn, when the commander comes out, board power on turn 6 and bars for how it
  wins; the full figures under **Details**.
- **Gauntlet: 6 opponents** plays your deck against the suggestions, then up to three podmates' decks, then
  precons sharing your colours, and ranks them toughest first ("Gauntlet: favoured in 4 of 6"). Tap a row
  for the full result.
- **Recent matchups**: this visit's single runs, newest first, so you can rerun a deck after editing it and
  compare.

## How it works

- Engine: `createMatchupRun(a, b, games)` in `src/engine/matchup/index.ts` plays a matchup in steps
  (`step(n)`, `played`, `result()`); `simulateMatchup` now runs it in one go, so results are identical (a
  test checks a stepped run equals a single call).
- Feature `src/features/matchups/`: `state.ts` (deck options with colours and a meta line, picker filtering
  and counts, verdict, win bar, method shares, stat cards, recent list, gauntlet choice and order), `picker.ts`
  (the dialog via `openModal`), `results-view.ts` (result, gauntlet, recent), `view.ts` (versus card, actions,
  progress), `index.ts` (controller: runs 40 games per step between paints; reopening the panel reloads the
  decks). New ports `describe` (Spark and bracket via `analyzeOneList`) and `suggest` (closest precons via
  `archetypeMatch` after `loadAnalysisDatasets`), supplied in `src/app/matchups.ts`, which also gives each deck
  its colour identity (`findPageCard`) and meta line.
- `matchups.css` rewritten (gold for your deck, cyan for the opponent; tokens only; a 560 px phone layout).
- No data changes; nothing is stored.

## Testing

- `matchups.test.ts`: deck sorting and preselection, picker search, source, colour and suggested filters and
  counts, verdict tones and badges, win bar totals, method shares, recent list order and de-duplication,
  gauntlet order and opponent choice, and the panel: signed-out text; choosing an opponent in the dialog,
  running with progress and showing the verdict and cards; a gauntlet run and opening one of its rows; the
  undersized-deck message.
- `matchup.test.ts`: stepped runs equal one `simulateMatchup` call.
- Screenshots by hand at 1100 px and 390 px with stand-in decks: empty, picker, result and gauntlet.
- `npm run check`.
- On the live site: sign in, MyPods → Matchup Lab, Choose an opponent → Suggested → pick one → Run matchup;
  then Gauntlet.

## Risks and rollback

Display only. `git revert` restores the 059 panel.

## Follow-ups

- Suggestions by power (Spark-matched precons) as well as by game plan.
- The simulator's cEDH limits (059) are unchanged.

## Related

`059` (Matchup Lab), `023` (Pod Comparison).

Later changes: 061, 075, 145
