# ADR 0002: Vanilla DOM with lit-html templates (D2)

**Status:** Accepted (2026-12-30)

## Context

The existing UI uses DOM APIs and HTML template strings. A framework rewrite
would widen the scope of a behaviour-preserving extraction.

## Decision

Keep vanilla DOM orchestration, with lit-html templates through a shared UI helper
(`src/ui/html.ts`). Do not introduce React, Preact or Svelte.

## Consequences

Extraction can proceed feature by feature with escaped templates.
Shared primitives and browser tests remain necessary; this does not retroactively
make legacy `innerHTML` safe. See [plan D2](../history/refactor-plan.md#9-decisions-for-review).
