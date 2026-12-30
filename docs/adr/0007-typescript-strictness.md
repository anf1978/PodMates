# ADR 0007: Strict TypeScript with a legacy JavaScript bridge (D7)

**Status:** Accepted (2026-12-30)

## Context

The app is being extracted incrementally from inline JavaScript. Requiring a
complete conversion first would defeat the strangler approach.

## Decision

Strict TypeScript for all app code. `allowJs` stays only for the few files that are still
JavaScript (`docs/architecture.md`, "Lint-enforced boundaries").

## Consequences

New public APIs need explicit types and no unexplained `any`.
Legacy lint warnings and unchecked JavaScript remain migration debt, not a pattern
for new modules. D7 concerns typing, not PriceScry access control.
See [plan D7](../history/refactor-plan.md#9-decisions-for-review).
