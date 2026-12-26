# 124: The import service file runs on Cloudflare

Date: 2026-12-26

## Summary

When the owner pasted the import service file (`123`) into Cloudflare, every deck link import failed. The file used
a setting that Cloudflare does not accept, although the tests, which run on Node, do. The setting is replaced.
The owner deployed
the corrected file the same day.

## What users see

Between the two pastes, Import Deck, linking and re-sync showed "Unexpected failure: Invalid redirect
value". They work again now.

## How it works

`deck-link-sync-worker.js`, `readUpstream`: `redirect: "error"` becomes `redirect: "manual"`, and a 3xx answer is
refused. The rule is the same as before: the Worker never follows a redirect away from Archidekt or Moxfield.

The setting was in the file before `123`, so the code running before that paste cannot have been this file, despite
the comparison recorded in `031`.

## Testing

- `tests/deck-sync-worker.test.ts`: a redirect is refused and not followed.
- By hand in Cloudflare's runtime (Miniflare 3, compatibility dates 2023-01-01 and 2025-06-01): the old file gives the
  live error; the new one returns a real Archidekt deck with 100 cards, reads a Moxfield-shaped deck and refuses a
  redirect.
- Live Worker after the deploy: three Archidekt decks match their page (100, 100 and 90 cards); three Moxfield decks
  return their 98 or 99 other cards plus the commander names, which the site adds to make 100 (`121`).

## Risks and rollback

If a site starts redirecting its API, imports from it fail with "The deck site redirected the request" and the address
in the Worker needs updating. To undo, use Cloudflare's Deployments → Rollback to the version before `123`.

## Follow-ups

None.

## Related

`031`, `123`.
