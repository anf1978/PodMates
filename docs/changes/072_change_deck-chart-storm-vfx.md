# 072: Storm effects on the Deck Chart results, and a bigger radar on phones

Date: 2026-12-03

## Summary

The Deck Chart results take on the look of the Mana Maelstrom and the charted decks view (`069`).

- The radar ("radial") gets a ringed outer edge and a crystal on the deck's strongest axis.
- The shape now draws itself in when a deck is charted.
- Spark becomes a seal with a turning ring and an arc filled to its percentile.
- The score list gets bars.
- The radar, the seal and the bars take one of three looks from the deck's Spark percentile.
- On phones the radar is drawn bigger, as big as each screen width allows.
- No scores, data or wording change.

## What users see

- **Tier, from the Spark percentile in the PodMates reference set:**
  - verdant green below the 40th percentile;
  - gilded gold from the 40th to the 80th;
  - the storm (cyan, with a pulsing glow) from the 80th up.
- **The radar:**
  - The outer ring is tinted in the tier colour. Three runs of cyan, wine and gold chase around it, faster for a storm
    deck.
  - The deck shape takes the tier colour.
  - The strongest axis's point becomes a twinkling crystal, and its label glows gold.
- **Entrance (each new chart, not a redraw after a resize or text-size change):**
  - the shape grows out of the centre while its outline traces itself;
  - the five points pop in one after another, then the crystal appears;
  - the axis numbers rise into place.
- **Spark seal:**
  - The number sits in a turning storm ring and counts up from zero.
  - An arc inside the ring fills to the percentile: a deck at the 61st percentile fills about 60% of it.
  - Gilded seals have a double gold border and gold corner studs; storm seals have crystal studs and a pulsing glow.
  - A shockwave rings out once.
  - It is the same modest size, still under the radar, and still opens the explainer when tapped.
- **Score list:** each row has a thin bar filled to the score out of 10.
  - The bar is coloured by that axis's own percentile, using the same three tiers.
  - The bars fill one after another and the numbers count up.
- **Track-record badge:** it glints once.
- **Result panels:** opening one (Mana Curve, Synergy and the others) makes its contents rise into place. The panel's
  gold corner grows and glows while it is open.
- **Phones (below 480px wide):**
  - The radar shape grows by up to 40% (radius 118 → up to 165 viewBox units). It is sized from the screen width, so
    it fits 320px phones as well as 430px ones.
  - The axis names shorten to make room: "Consist.", "Versat.", "Disrupt." and "Power". The full names are in the score
    list just below.
  - The percentile lines move out of the chart; the score list already shows them.
  - Desktop is unchanged.
- With "reduce motion" on, nothing moves and the numbers show at once. The tiers, crystal and bars still show.

## How it works

- `src/ui/radar-chart.ts`:
  - takes an optional `tier`, which becomes `class="radar radar-tier-…"`;
  - marks the outer ring and draws three `ring-flow` copies of it (`pathLength="1"`, animated dash offsets);
  - gives each value and point an `axis-n0`–`axis-n4` class for the stagger;
  - marks the strongest axis (`axis-label-top`, `deck-point-top`) and draws a `deck-crystal` there.
  - On narrow screens it fixes the label size first, then picks the radius that the widest short label leaves room
    for, clamped to 118–165. It uses `RadarAxis.short` and drops the percentile lines.
  - Desktop geometry is unchanged. The desktop snapshot changes only by the new classes and elements.
- `results/radar.ts`:
  - `tierOf()` bands a percentile;
  - the Spark seal (`spark-dial`, `spark-arc`, `.num`) and the score bars (`score-bar-<tier>`, width via
    `styleMap`) carry `data-count` for the count-up;
  - `AXES` Versatility's short name is now "Versat.".
- `results/render.ts`: `renderChart()` takes `reveal` (true by default; the resize/text-size redraw passes false). It
  replays `#chartArea.dc-reveal` and starts the count-ups only for a new chart.
- `src/ui/count-up.ts` (new): the count-up and entrance-replay helpers. They moved out of `comparison/vfx.ts`, which
  now uses them unchanged.
  - The Deck Chart's counting class hides the real number's glyphs with `-webkit-text-fill-color`, not a transparent
    colour, so its colour and an accessibility check's contrast reading stay true.
  - Text entrances only move, they never fade, so text is readable at every moment.
- `results/chart-vfx.css` (new): a `<link>` in `index.html` and an entry in the `vite.config.js` stylesheet loop. It
  holds:
  - the tiers, ring, crystal, seal, bars and panel effects;
  - the registered `--dc-spin` angle;
  - a reduced-motion block.
- `index.html`: the comment on `.command-spark` now points to the seal.

## Testing

- `radar-chart.test.ts`:
  - tier class, outer ring and its three chasing copies;
  - the crystal on the strongest axis;
  - a bigger shape at 320px and 390px;
  - short names and no percentiles on phones;
  - the desktop snapshot was updated: classes and elements only, no coordinates changed.
- `results.test.ts`: the tier bands; the seal (number, `data-count`, arc length, studs) and the bars (tier per axis,
  widths).
- `smoke.spec.ts` looks for the radar as `svg.radar`, since the Spark arc is a second SVG in the chart area.
- `npm run check`.
- Checked by eye in Chromium at 320, 390 and 430px and on desktop: mid-entrance, settled, the count-up and an opened
  panel.

## Risks and rollback

- Animation cost on phones: `transform`, `opacity`, stroke dashes and two custom angles, on a few elements.
- A browser without `@property` shows a still seal ring.
- The shorter phone labels are a visible wording change on phones only.
- Roll back with `git revert`.

## Follow-ups

None.

## Related

`005` (Deck Chart), `068` (Boon tier frames), `069` (charted decks view effects).

Later changes: 131
