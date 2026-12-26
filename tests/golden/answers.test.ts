// Stress Test (126): the "typical precon" answer counts are the medians of the pinned precons, and the commander
// simulation separates a deck built around its commander from one that is not.
import { describe, expect, it } from "vitest";
import {
  buildMatchDeck,
  measureCommanderReliance,
  PRECON_TYPICAL_ANSWERS,
  readAnswers,
} from "../../src/engine/index.ts";
import { createHarness, readDataset } from "./harness.ts";

const harness = createHarness();
const sources = new Map(
  readDataset<{ key: string; source: string }[]>("TRY_A_DECK_OPTIONS").map((s) => [
    s.key,
    s.source,
  ]),
);

describe("Stress Test figures", () => {
  it("compares with the median precon", () => {
    const rows = harness.samples
      .filter((s) => sources.get(s.key) === "precon")
      .map((s) => {
        const { matched, commanders } = harness.matchSample(s);
        return readAnswers(matched, commanders);
      });
    for (const [i, first] of (rows[0] ?? []).entries()) {
      const counts = rows.map((r) => r[i]!.count).sort((a, b) => a - b);
      const median = counts[Math.floor(counts.length / 2)];
      expect(median, first.kind).toBe(PRECON_TYPICAL_ANSWERS[first.kind]);
    }
  });

  const reliance = (key: string) => {
    const sample = harness.samples.find((s) => s.key === key)!;
    const { matched, commanders } = harness.matchSample(sample);
    const { analysis } = harness.analyzeSample(sample);
    const identity = [
      ...new Set(
        matched.filter((m) => commanders.includes(m.card.n)).flatMap((m) => [...(m.card.ci || "")]),
      ),
    ].join("");
    return measureCommanderReliance(
      buildMatchDeck(key, matched, commanders, identity, analysis.detectedComboDetails),
    );
  };
  it("finds Kinnan's deck far slower without Kinnan, the same way every time", () => {
    const first = reliance("showcase-kinnan-siege-2026");
    expect(first?.level).toBe("extreme");
    expect(first).toEqual(reliance("showcase-kinnan-siege-2026"));
  });
  it("does not measure a commander the simulator cannot play", () => {
    expect(reliance("cmd2025-counterintelligence")).toBeNull();
  });
});
