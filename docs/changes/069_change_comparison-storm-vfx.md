# 069: Storm effects on the charted decks view

Date: 2026-12-02

## Summary

The Pod Comparison (the charted decks view after a battle) now uses the visual language of the Mana Maelstrom Boons.
The Table Alignment panel gets a frame chosen by how balanced the table is. The numbers count up. The strongest deck
is crowned the Archmage. Mini cards are dealt in and their radars trace themselves. The host's "Unleash the Storm"
button gets a turning storm ring and sparks. No scores, data or wording change.

## What users see

- **Table Alignment frame**, chosen by the table's spread:
  - Well Balanced: a calm green keyline.
  - Moderate Spread: a gilded double frame with gold studs and a passing sheen.
  - High Variance: the storm. A turning cyan, wine and gold ring, crystal studs and drifting sparks; it arrives as a
    vortex.
  - The Spread number glows in the frame's colour.
- **Count-up**: Avg Spark, Spread and Decks count up from zero the first time they scroll or open into view.
- **Rule Zero banner**: a shockwave on arrival and a gold-to-cyan sweep across its label.
- **Archmage**: the top-ranked deck's row and mini card carry an "Archmage" badge with a turning ring and a
  twinkling gem. Its mini card also gets crystal corner studs. "vs Avg" cells glint once.
- **Mini cards** are dealt in one after another. Each radar's outline traces itself, then fills, then the dots
  appear.
- **Unleash the Storm**: the button sits inside a turning storm ring with a pulsing glow and sparks.
- With "reduce motion" on, nothing moves and the numbers show at once. The frames and badges still show.

## How it works

- `src/features/comparison/comparison-vfx.css` (new): a `<link>` in `index.html` and an entry in the
  `vite.config.js` stylesheet loop. It holds:
  - the frames, badge, studs, sparks and keyframes;
  - the turning ring, drawn on the registered `--cmp-spin` angle (`@property`);
  - a reduced-motion block.
- `src/features/comparison/vfx.ts` (new):
  - `reveal(host)` restarts the entrances each time results show.
  - It counts numbers marked `data-count` up with `requestAnimationFrame` once an IntersectionObserver sees them.
  - The count is drawn from a `data-shown` attribute over transparent text, so lit's text nodes are never touched.
  - `index.ts` calls it from `show()` and disconnects it on `destroy()`.
- `balance-view.ts`: `frameTier(label)` maps the alignment label to `calm`, `gilded` or `storm`, and adds the
  decorative layers (`aria-hidden`).
- `view.ts`: the Archmage badge goes on the first ranked row and the first mini card.
- `charts.ts`: the radar shape gets `pathLength="1"` and classes for the trace.
- `maelstrom/index.ts` and `maelstrom.css`: the launch button is wrapped in the storm ring and gets the spark layer.
- No engine, data or Firestore changes. Golden is unchanged.

## Testing

- `comparison.test.ts`:
  - each alignment label maps to its frame;
  - High Variance draws the storm frame and its six sparks;
  - only the top deck carries the Archmage badge, on its row and its card.
- `comparison.modules.spec.ts` counts only the radar SVGs, not the badge gem.
- `npm run check`.
- Checked by eye in Chromium:
  - all three frames, mid-count and settled;
  - the banner, ranking, mini cards and the launch button.

## Risks and rollback

- CSS animation on phones: the animations use `transform`, `opacity`, `filter`, stroke dashes and one custom angle,
  on a handful of elements.
- Browsers without IntersectionObserver show the final numbers straight away.
- Roll back with `git revert`.

## Follow-ups

None.

## Related

`023` (comparison), `065` (Mana Maelstrom), `068` (Boon tier frames).

Later changes: 072
