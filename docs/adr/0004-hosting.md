# ADR 0004: GitHub Pages deployed through Actions (D4)

**Status:** Accepted (2026-12-30)

## Context

The app is static and already hosted on GitHub Pages. Deployment should consume
verified build output rather than a manually uploaded HTML file.

## Decision

Stay on GitHub Pages, deployed through Actions, with a service worker. Firebase Hosting and Cloudflare Pages remain alternatives.

## Consequences

Hosting stays familiar, but Pages cannot supply arbitrary cache headers.
The service worker needs explicit update/offline tests. Switching the Pages source
and enabling protection require human administration.
See [plan D4](../history/refactor-plan.md#9-decisions-for-review).
