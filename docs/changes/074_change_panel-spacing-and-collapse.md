# 074: Even spacing between result panels, and a Collapse button at the bottom of long panels

Date: 2026-12-03

## Summary

- The gaps between boxes on the Deck Chart results are now the same everywhere: 18px.
- A long open panel, such as Key Pieces & Combos, gets a "Collapse −" button at its bottom, so it can be closed
  without scrolling back to its heading.
- No scores, data or wording change.

## What users see

- **Spacing:**
  - On phones, Official Bracket Signals and Card Type Frequency sat 36px apart, double every other gap. Now 18px.
  - The two boxes inside Win Condition & Table Vibe were 14px apart. Now 18px.
- **Collapse button:**
  - It shows at the bottom of an open collapsible panel only while the panel is taller than the screen. Short panels
    are unchanged.
  - It looks like the panel heading: gold capitals with a "−" on the right, under a thin rule.
  - Tapping it closes the panel and, if the heading is above the screen, scrolls back to it.
  - It applies to every collapsible panel: the Deck Chart results, the charted decks view and MyPods panels.

## How it works

- `index.html`:
  - `.two-col` has a column gap only (`gap: 0 18px`). Each panel already ends in an 18px margin, so the row gap
    doubled the space when the columns stack on a phone.
  - `.callout-row` gap 14px → 18px.
- `src/ui/collapse-footer.ts` (new), installed from `main.ts`:
  - It listens for `toggle` in the capture phase, so it covers panels that features render later.
  - It appends one `button.panel-collapse-foot` to an open panel and hides it while the panel fits the screen.
  - It re-checks on a ResizeObserver (in the next animation frame, because showing the footer resizes the observed
    panel and doing that inside the callback raises a "ResizeObserver loop" error) and on window resize.
  - It measures the panel without the footer, so showing the footer can't flip the answer back.
- `src/ui/collapse-footer.css` (new): a `<link>` in `index.html` and an entry in the `vite.config.js` stylesheet loop.
  It resets the site's bevelled button look (clip-path, gradient, shadow).

## Testing

- `collapse-footer.test.ts`: a long panel gets one visible footer (no duplicate on reopen); a short one keeps it
  hidden; a click closes the panel and scrolls to the heading; other `details` are ignored.
- `npm run check`.
- Measured in Chromium at 390px and 1100px with every panel open: every vertical gap between panels is 18px.
  At 390px the footer showed on the five long panels and collapsing returned to the heading.

## Risks and rollback

- The button adds about 1.3 KB of gzip code and CSS: the code budget is now 746,768 of 750,000 bytes (`docs/deploy.md`).
- Roll back with `git revert`.

## Follow-ups

None.

## Related

`005` (Deck Chart), `023` (comparison), `072` (Deck Chart effects).
