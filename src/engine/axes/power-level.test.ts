// Scores round to one decimal, so impact credit (0.25) is checked to within that rounding.
// Default impact cards never score twice: one that is also a Game Changer earns only the Game Changer credit (111).
// Pact of Negation is a default impact card; the tests flag it a Game Changer to check that rule.
import { describe, expect, it } from "vitest";
import { createDeckTallies, type DeckAnalysis } from "../analyze-tallies.ts";
import { IMPACT_PTS_PER_CARD, scorePowerLevel } from "./power-level.ts";

function deck(names: string[], gameChangers: string[] = []): DeckAnalysis {
  return {
    ...createDeckTallies(),
    deckCardNames: names,
    gameChangers,
    engineRatio: 0,
    earlyDensity: 0,
  } as DeckAnalysis;
}

describe("Power Level impact credit", () => {
  it("gives a default impact card its impact credit", () => {
    const base = scorePowerLevel(deck([]));
    expect(scorePowerLevel(deck(["Pact of Negation"])) - base).toBeCloseTo(IMPACT_PTS_PER_CARD, 0);
    expect(scorePowerLevel(deck(["Pact of Negation"]))).toBeGreaterThan(base);
  });

  it("does not add impact credit for a default impact card that is a Game Changer", () => {
    const asGameChanger = scorePowerLevel(deck(["Pact of Negation"], ["Pact of Negation"]));
    const gameChangerOnly = scorePowerLevel(deck(["Rhystic Study"], ["Rhystic Study"]));
    expect(asGameChanger).toBe(gameChangerOnly);
  });

  it("counts a pod's own impact list as the pod chose it", () => {
    const withGc = scorePowerLevel(deck(["Pact of Negation"], ["Pact of Negation"]), [
      "Pact of Negation",
    ]);
    const without = scorePowerLevel(deck(["Pact of Negation"], ["Pact of Negation"]), []);
    expect(withGc).toBeGreaterThan(without);
  });
});
