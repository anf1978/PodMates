# 174: A proposal for PodMates' infrastructure

Date: 2026-12-31

## Summary

A proposal for the owner to decide on: how PodMates could leave GitHub Pages and open to people outside the group. It suggests a new
host, a small server beside the site and stricter database rules, in stages. It recommends staying with Google (Firebase) and adding
Cloudflare for the site, and explains why a move to Azure or Supabase is not needed. Nothing in it is agreed or built.

## What users see

Nothing.

## How it works

`docs/proposals/infrastructure.md` is new. Its section 9 lists the decisions for the owner. No code, workflow, rule or data changes.

## Testing

The change doc and doc link tests pass. There is nothing to try on the live site.

## Risks and rollback

None: it is a document. Undo with `git revert`.

## Related

`168`, `171`, [ADR 0004](../adr/0004-hosting.md), [ADR 0008](../adr/0008-no-pr-previews.md).
