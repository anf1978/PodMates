# ADR 0006: Defer optional history cleanup (D6)

**Status:** Accepted (2026-12-30): deferred, no rewrite is planned

## Context

Historical whole-file uploads inflated repository history. Rewriting shared
history while several extraction sessions run would disrupt branches and clones.

## Decision

Defer history cleanup. If it is ever done, it is a separate, explicitly coordinated
operation. Sessions never rewrite shared history.

## Consequences

Existing branches and review references remain usable; clone size is not fixed now.
Any future cleanup needs backups, collaborator agreement and instructions for
recreating affected clones. See [plan D6](../history/refactor-plan.md#9-decisions-for-review).
