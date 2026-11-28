import { expect, it } from "vitest";
import type { CardRecord } from "../../src/cards/tuple.ts";
import type { CommanderTierRecord, SpellbookSnapshot } from "../../src/engine/index.ts";
import { yieldToEventLoop } from "../../pipelines/pricescry/yield-to-event-loop.mjs";
import { createHarness, readFixture, stableJson } from "./harness.ts";

function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const item of Object.values(value)) deepFreeze(item);
  }
  return value;
}

// Two complete library passes, each deck with its opening-hand simulation (057), take well over
// Vitest's default 5s on hosted runners; yielding between decks keeps the worker's RPC answering.
it("analyses every sample without mutating its inputs or keeping state between runs", async () => {
  const original = createHarness();
  const frozen = createHarness(
    deepFreeze(readFixture<CardRecord[]>("cards.json")),
    deepFreeze(readFixture<SpellbookSnapshot>("spellbook.json")),
    deepFreeze(readFixture<CommanderTierRecord[]>("winrates.json")),
  );
  const first: string[] = [];
  for (const sample of original.samples) {
    first.push(stableJson(original.analyzeSample(sample)));
    await yieldToEventLoop();
  }
  // Reverse order: a result must not depend on which decks were analysed before it.
  const second: string[] = [];
  for (const sample of [...frozen.samples].reverse()) {
    second.unshift(stableJson(frozen.analyzeSample(sample)));
    await yieldToEventLoop();
  }
  expect(second).toEqual(first);
}, 60_000);
