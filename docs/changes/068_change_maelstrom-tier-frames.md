# 068: Mana Maelstrom: a frame for each Boon tier, and the Arch Mage

Date: 2026-12-02

## Summary

The three Boon tiers now look different at a glance, mostly through their frames. Lesser Boons have a simple green
frame. Generous Boons have a gilded double frame. Extravagant Boons have a turning storm ring with sparks. Each tier
also has its own entrance animation. Mythic Boons take the five colours of mana. The opponent a Boon measures against
or targets, previously "the pace-setter", is now **the Arch Mage**.

## What users see

- **Lesser (verdant)**: a leaf-green frame with a fine inner keyline and a green crest with one gem. The card rises
  gently into place.
- **Generous (gilded)**: a double gold frame, four gold corner studs and a metallic gold crest with two gems. The
  card flips in, and a sheen of light sweeps across it every few seconds.
- **Extravagant (the storm)**: a ring of cyan, wine and gold that keeps turning around the card, cyan crystal studs,
  three twinkling gems, gold-to-cyan lettering on the crest, a pulsing glow and sparks drifting up. It arrives as a
  vortex (spinning in from small and blurred) with a shockwave.
- **Mythic**: the storm ring uses the five mana colours (white, blue, black, red, green), is thicker and turns
  faster.
- Extra Boons inside a Boon (Grand Bazaar, Eye of the Storm) keep their own tier's frame, but only rise in, with no
  sparks or shockwave.
- With the system's "reduce motion" setting on, nothing moves, but the frames still differ.
- Boon text and the card line now say "The Arch Mage", for example "The Arch Mage: Ben (strongest deck) or Cy (most
  mana). You choose."

## How it works

- `src/features/maelstrom/boon-frames.css` (new; a `<link>` in `index.html`, an entry in the `vite.config.js`
  stylesheet loop and an import in `index.ts`):
  - the frames, crests, corner studs, sparks and keyframes;
  - the turning ring is a `conic-gradient` border driven by the registered `--mm-spin` angle (`@property`);
  - colours come from the theme tokens (`--leaf`, `--gold*`, `--bronze`, `--cyan*`, `--wine-bright`, and the mana
    colours `--w --u --b --r --g` for Mythics);
  - tier rules use child selectors, so a nested Boon never inherits its parent's frame;
  - a `prefers-reduced-motion` block stops every animation.
- `view.ts`: each card gets decorative layers (`aria-hidden`): `.mm-frame`, plus `.mm-corners` (Generous and
  Extravagant) and `.mm-sparks` (top-level Extravagant), and a `.mm-crest` with one to three SVG gems.
- `maelstrom.css`: the old left-stripe card styles moved out.
- Rename: "the pace-setter" became "the Arch Mage" in 15 Boon texts (`src/data/maelstrom-boons.ts`), `archMages()`
  in `state.ts`, the card line, the glossary and the proposal. Earlier change docs keep the old word as history.
- No data changes. Size: `boon-frames.css` is 2.6 KB gzipped; the code budget stays under its limit (732,015 of
  750,000 gzip bytes).

## Testing

- `maelstrom.test.ts`: gems, corner studs and sparks per tier; no sparks on nested Boons; the Mythic class; the Arch
  Mage in Boon text and on the card. `npm run check`.
- Checked by eye in Chromium: stills of every tier, the Mythic and Grand Bazaar's nested Boons, and frames of the
  Extravagant entrance.

## Risks and rollback

CSS animation on phones: everything animates `transform`, `opacity`, `filter` and one custom angle, with a handful of
elements per card. A browser without `@property` support shows a still storm ring. Roll back with `git revert`.

## Follow-ups

None.

## Related

`065` (Mana Maelstrom), `067` (real dice).
