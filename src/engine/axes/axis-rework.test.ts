// The axis rework (127): soft caps keep strong decks apart, nothing runs into 10, and Venom counts only
// cards that act on opponents.
import { describe, expect, it } from "vitest";
import { actsOnOpponents } from "../analyze-card.ts";
import { createDeckTallies, type DeckAnalysis } from "../analyze-tallies.ts";
import { CARD_TAGS, type CardTraits } from "../types.ts";
import { scoreDisruption } from "./disruption.ts";
import { scorePowerLevel } from "./power-level.ts";
import { axisScore, softCap } from "./shared.ts";

const deck = (over: Partial<DeckAnalysis>): DeckAnalysis =>
  ({ ...createDeckTallies(), deckCardNames: [], engineRatio: 0, ...over }) as DeckAnalysis;
const traits = (over: Partial<CardTraits>): CardTraits =>
  ({ ...Object.fromEntries(CARD_TAGS.map((t) => [t, false])), ...over }) as CardTraits;

describe("softCap and axisScore", () => {
  it("starts near the per-unit value, always grows and never passes the cap", () => {
    expect(softCap(1, 0.2, 4)).toBeCloseTo(0.2, 1);
    expect(softCap(12, 1, 4)).toBeGreaterThan(softCap(6, 1, 4));
    expect(softCap(12, 1, 4)).toBeLessThan(4);
    expect(softCap(-3, 1, 4)).toBe(0);
  });
  it("leaves scores up to 8 alone, bends the rest and keeps the 1-10 range", () => {
    expect(axisScore(5.23)).toBe(5.2);
    expect(axisScore(8)).toBe(8);
    expect(axisScore(10)).toBeLessThan(9.5);
    expect(axisScore(12)).toBeGreaterThan(axisScore(10));
    expect(axisScore(-2)).toBe(1);
    expect(axisScore(500)).toBe(10);
  });
});

describe("Venom", () => {
  it("counts free spells past the old cap of four", () => {
    expect(scoreDisruption(deck({ venomFree: 9 }))).toBeGreaterThan(
      scoreDisruption(deck({ venomFree: 5 })),
    );
  });
  it("gives the wider reach one limited pool (128)", () => {
    const at = (venomReach: number) => scoreDisruption(deck({ venomReach, venomFree: 2 }));
    expect(at(2)).toBeGreaterThan(at(0));
    expect(at(40) - at(0)).toBeLessThanOrEqual(1.7);
  });
  it("ignores interaction that only protects", () => {
    expect(scoreDisruption(deck({ freeInteraction: 3, cheapInteraction: 9 }))).toBe(
      scoreDisruption(deck({})),
    );
  });
  it("tells cards that act on opponents from shields", () => {
    expect(actsOnOpponents(traits({ cheapInteraction: true, protection: true }), "Boots")).toBe(
      false,
    );
    expect(actsOnOpponents(traits({ cheapInteraction: true, removal: true }), "Bolt")).toBe(true);
    expect(actsOnOpponents(traits({ freeInteraction: true }), "Flawless Maneuver")).toBe(false);
    // Neither card's text is read as removal or a counterspell, but both act on opponents.
    expect(actsOnOpponents(traits({ freeInteraction: true }), "Force of Vigor")).toBe(true);
    expect(actsOnOpponents(traits({ freeInteraction: true }), "Mindbreak Trap")).toBe(true);
  });
});

describe("Power Level", () => {
  const withGameChangers = (n: number) =>
    scorePowerLevel(deck({ gameChangers: Array.from({ length: n }, (_, i) => `GC ${i}`) }));
  it("still separates decks with very many Game Changers, below 10", () => {
    expect(withGameChangers(24)).toBeGreaterThan(withGameChangers(17));
    expect(withGameChangers(24)).toBeLessThan(10);
  });
  it("starts at 1 for a deck with no power signals", () => {
    expect(scorePowerLevel(deck({}))).toBe(1);
  });
});
