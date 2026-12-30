# src/features: one folder per user-facing area

How each feature works: [docs/architecture-features.md](../../docs/architecture-features.md). Its history: search
`docs/changes/` for the folder name.

## Shape of a feature

- `index.ts` is the public API (mount and ports), `state.ts` the pure rules, `view.ts` or `panels/` the templates,
  `<name>.css` the styles and `*.test.ts` the tests. Not every feature needs them all.
- A feature may use `ui`, `engine`, `cards`, `services`, `data` and `shared`. It never imports another feature or `src/app`:
  what it needs from elsewhere arrives through ports from `src/app/<name>.ts`, or as an event (`src/services/events.ts`).
  Lint does not catch every way of writing such an import, so check yours.
- Read and write Firestore through the repositories in `src/services/cloud`.
- No DOM work when the module is imported; do it in the mount call.
- A new feature starts with `/new-feature <name>` and needs a `docs/changes/NNN_feature_<name>.md` (a test checks).

## Styles

- Every class starts with the feature's prefix (listed in the features doc).
- The stylesheet is a `<link>` in `index.html` **and** an entry in `vite.config.js`'s stylesheet list. Never `import` CSS from
  TypeScript: the build then ships a second copy that nothing uses (`102`).
- Effects stop under `prefers-reduced-motion`.

## Traps

- **Late answers:** a dialog can be closed or replaced, or the account or pod changed, while data loads. Check before painting
  or saving, and stop listeners and timers when the view goes.
- **Names, notes and card text are other people's text:** put them in templates as ordinary values, never `trustedHtml()`.
- **First-use tips:** a new feature gets one in `tutorials/tips.ts`, short and plain. Tips and tour steps find their place by a
  heading's class or an id, and a test fails if it disappears: when you rename one, update the tip.
- **Saved on this device:** keep the existing storage keys and their fields, and carry on when storage is full or blocked.
