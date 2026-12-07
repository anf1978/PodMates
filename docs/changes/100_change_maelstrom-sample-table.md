# 100: Mana Maelstrom on a Sample a Gathering table

Date: 2026-12-07

## Summary

**Sample a Gathering** now offers Mana Maelstrom. Once the six sample decks are charted, the **Unleash the Storm**
button appears under them, just as it does for the host of a real Gathering. That gives anyone an easy way to try
the feature, or to test it, without hosting a Gathering.

## What users see

- MyPods → **Sample a Gathering** → the sample table's Pod Comparison shows the Unleash the Storm panel. Tapping it
  opens Mana Maelstrom with the six sample decks (named by their sample player names), titled "Sample table".
- A new sample table (different decks) starts a fresh game. The game in progress comes back in the same tab only
  for the same six decks.
- Charting a real Gathering, or a Chronicles battle, still shows the button to the host only.
- The launch tip now reads "For a Gathering's host, or any sample table."

## How it works

- `src/app/battle.ts`: `showPodResults(decks, { sample })` records whether the decks are a sample table, and
  `isSampleBattle()` reads it. Any other `showPodResults()` call or `clearPodDecks()` clears it.
- `src/app/gatherings.ts`: passes `sample: true` when the results come with no Gathering context (only the sample
  table does).
- `src/app/maelstrom.ts`: with no Gathering context but a sample table, the battle port returns
  `{ key: "sample", title: "Sample table", isHost: true }`. `features/maelstrom` is unchanged.

## Testing

- `tests/e2e/gatherings.modules.spec.ts`: after the sample hand-off, `isSampleBattle()` is true and
  `#maelstromLaunchBtn` is on the page.
- `npm run typecheck`, lint; CI runs the rest.

## Risks and rollback

None to stored data. Roll back with `git revert`.

## Follow-ups

None.

## Related

`065` (Mana Maelstrom), `016` (Gatherings).
