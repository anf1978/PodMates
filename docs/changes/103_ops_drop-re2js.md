# 103: Leave Firestore's unused regex engine out of the build

Date: 2026-12-08

## Summary

Firestore 4.17 bundles `re2js`, a 258 KB regex library, which it uses only to evaluate regex and LIKE filters in its
Pipelines queries. PodMates never runs a Pipelines query. The build now resolves `re2js` to a tiny stub, which takes
the code from 561,615 to 514,761 gzip bytes (−46,854).

## What users see

Nothing changes. The page downloads less code.

## How it works

- `vite.config.js`: `resolve.alias` maps `re2js` to `scripts/re2js-stub.mjs`, whose `RE2JS.compile()` throws.
- Firestore calls re2js in three places (`__PRIVATE_CoreLike`, `__PRIVATE_CoreRegexContains` and
  `__PRIVATE_CoreRegexMatch`), each inside try/catch. If one were ever reached, it would log a warning and return an
  error value; it wouldn't break the page.
- `tests/re2js-stub.test.ts` reads the installed Firestore bundle and checks that it still uses only
  `RE2JS.compile`, at most three times. A Firebase upgrade (Dependabot) that starts using re2js elsewhere fails
  that test; then drop the alias or extend the stub.

## Testing

- `tests/re2js-stub.test.ts`; `src/services/cloud` tests; typecheck and lint.
- `npm run build && npm run budget`: 514,761 code bytes.
- Chromium against the built preview: the page boots and loads the card data, with no console errors.

## Risks and rollback

- If PodMates ever uses Firestore Pipelines regex or LIKE filters, remove the alias first.
- Roll back with `git revert`.

## Follow-ups

None.

## Related

`102` (minified build).
