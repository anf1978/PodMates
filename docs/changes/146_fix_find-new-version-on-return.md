# 146: Find a new version when returning to the app

Date: 2026-12-29

## Summary

An app left open on a phone kept showing the old version after a deploy. It now looks for a new one on return.

## What users see

Coming back to PodMates after five minutes or more brings up **New version available** if there is one. Choosing
**Later** hides it until a later return. Nothing reloads until **Reload** is tapped.

## How it works

The browser only checks the service worker when a page loads, and a home-screen app can stay loaded for days.
`src/services/pwa.ts` calls `registration.update()` when the page becomes visible, at most every five minutes, and
offers a version that is already waiting again.

## Testing

`src/services/pwa.test.ts` covers the return, the five-minute limit and the repeated offer. Not tried on a real phone.

## Risks and rollback

One small extra request per return. Reverting the commit restores checks on page load only.

## Follow-ups

None.

## Related

[Deploy: service worker](../deploy.md)
