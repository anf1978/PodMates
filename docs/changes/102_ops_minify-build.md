# 102: Minified build, and no duplicate stylesheet

Date: 2026-12-08

## Summary

The owner asked to cut what can be cut without losing functionality. This first step changes how the site is built,
not what it does, and takes the code from 759,358 to 561,615 gzip bytes (−197,743, about 26%):

- **Minification on.** `vite.config.js` had `minify: false`, left over from when `index.html` still held large
  inline scripts that minification could break. Those scripts are long gone, so JavaScript and CSS are now
  minified with esbuild.
- **Linked stylesheets minified.** The feature stylesheets that `index.html` links are now minified as they're
  emitted.
- **No unused `main.css`.** 25 feature modules also imported their stylesheet from TypeScript. That built a second
  copy of the same CSS into `main.css` (19,465 gzip bytes), which the page never linked; only the service worker
  downloaded it, into its cache. The imports are removed; every one of those stylesheets was already linked.

## What users see

Nothing changes. Pages download less: about 26% less code, and the service worker no longer caches an unused
stylesheet.

## How it works

- `vite.config.js`: `build.minify: "esbuild"`. The `page-html` plugin runs each linked stylesheet through
  `transformWithEsbuild` (`loader: "css"`, `minify: true`) before emitting it. The theme pre-paint script is built
  separately and stays unminified, so its CSP hash process is unchanged.
- 25 `import "./x.css"` lines removed from feature modules. A check confirmed none of those stylesheets was
  import-only: each is a `<link>` in `index.html` and an entry in the stylesheet loop.
- `CLAUDE.md` and `docs/architecture.md`: feature CSS is never imported from TypeScript.
- Nothing in `src/` relies on function or class names, which minification shortens.

## Testing

- `npm test` (1,125 tests), typecheck, lint, `npm run build && npm run budget`: 561,615 code bytes.
- Chromium against the built preview: the page boots, the card database loads and there are no console errors.
- The minified and unminified builds were screenshot side by side on the Deck Chart and MyPods tabs: 9 and 12
  pixels differ by 1 in one colour channel (rounding in a minified gradient colour). Nothing visible.
- CI runs the browser tests, including the PWA update test, against the minified build.

## Risks and rollback

- Stack traces in error reports point at minified code, so they are harder to read. No source maps are published.
- Roll back with `git revert`.

## Follow-ups

`103`–`105`: the next savings.

## Related

`073`, `083` (the code budget).
