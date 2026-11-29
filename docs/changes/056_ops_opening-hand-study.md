# 056: Monte Carlo opening-hand simulator and research study

Date: 2026-11-28

## Summary

PodMates can now simulate how a deck's games really start: it shuffles the deck, draws opening hands,
takes mulligans by a fixed rule and plays the first six turns, 2,000 times per deck. This change adds the
simulator and a study of every sample and reference deck. It changes no scores yet. The study shows that
today's Speed already tracks how much mana a deck spends early, but Consistency ignores the mana base, so a
deck that often stalls on lands can still score well. Change 057 uses the simulator to fix that.

## What users see

Nothing yet.

## How it works

- `src/engine/opening-hand/` (pure, exported from `src/engine/index.ts` as `simulateOpeningHands`):
  - `cards.ts`: each library card becomes a land, a mana source (2 mana for fast mana, land engines and
    `{C}{C}` rocks, else 1; creatures from the next turn), one-shot mana (rituals, Lotus Petal, Spirit
    Guides), land ramp, or a spell; costs from the front face; lands that always enter tapped; fetch lands
    make the deck's colours; colours outside the identity are dropped. Commanders are always available.
  - `mulligan.ts`: the standard keep rule. On seven cards (the first hand and the free Commander mulligan)
    keep 3-5 lands, or 2 lands with a mana source costing 2 or less or two spells costing 2 or less, or 1
    land with two cheap mana sources, one costing 0-1. Then London mulligans: at six keep 2-5 lands or 1
    land with cheap mana; at five keep 1-5 lands; at four keep anything. Bottom excess lands (beyond four),
    then the dearest spells.
  - `game.ts`: turns 1-6, drawing every turn. Play a land (a missing colour first, untapped before
    tapped). If there is no land to play and fewer than four in play, cast a tutor for a land (the owner's
    rule: tutors are used for lands when desperate). Cast mana pieces cheapest first, then the commander,
    then other spells dearest first. One-shot mana goes only to mana pieces and the commander.
  - `rng.ts`: Mulberry32 with one fixed seed for every deck over its library sorted by name, so results are
    deterministic and a one-card edit changes only the games that card is in.
  - `index.ts`: rates and spreads: keeping the first seven, mulligans below seven, land drops and screw,
    flood (8+ lands seen by turn 6), every colour by turn 3, mana on turn 4, mana spent on turns 1-4,
    commander turn, tutors fetching lands, mana stalls (under 3 mana on turn 3, under 4 on turn 4), and a
    **working start**: kept seven, 3+ mana on turn 3 and every colour by turn 3.
- `pipelines/reference-corpus/opening-hand-study.mjs` writes `opening-hand-study.json`: a dated snapshot of
  the 228 decks (pinned golden fixtures) with that day's Speed and Consistency, per-tier quartiles and
  correlations. Nothing reads it.
- About 50 ms per deck on a fast desktop (2,000 games).
- No data changes.

## Testing

`opening-hand.test.ts`: cost parsing, tapped lands, the commander kept out of the library, the keep rule
cases, bottoming, colour payment, determinism, more lands giving more working starts, fewer stalls and more
flood, and tapped lands being slower. `npm run check`; golden unchanged (nothing calls the simulator yet).

**Findings** (medians per tier, precons / tuned / cEDH): lands 38 / 34 / 27; mana spent on turns 1-4 8.4 /
10.1 / 11.85; commander by turn 4 67% / 72% / 95%; working start 78% / 84% / 83%; flood 7.8% / 3.7% /
0.7%; tutors fetched a land in 0% / 9% / 25% of games. Across all decks, mana spent on turns 1-4 correlates
0.80 with Speed. Consistency correlates -0.66 with land count and its working-start correlation is weak
(0.28), so it barely sees reliability. Swapping basics for spells in a precon moves the working-start minus
flood figure as expected: it peaks around 36-38 lands. The worst starters are precons with many tapped lands
(Draconic Domination: 15 tapped lands, a working start in 39% of games).

## Risks and rollback

None to the site. Revert the commit to remove the simulator and the study.

## Follow-ups

- 057: use the simulator in Speed and Consistency.
- Not modelled: card draw and filtering in the first turns, cost reducers, opponents' interaction,
  conditional lands beyond "always tapped", and the commander tax.

## Related

`054`, `055` (the reference decks the study runs on).

Later changes: 057, 059
