// The opening-hand terms of Speed and Consistency (057): reliability and early spending from the
// Monte Carlo simulation, centred on a typical precon and capped.
import { describe, expect, it } from "vitest";
import { createDeckTallies } from "../analyze-tallies.ts";
import type { DeckAnalysis } from "../analyze-tallies.ts";
import type { OpeningHandStats } from "../opening-hand/index.ts";
import { CONSISTENCY_RELIABILITY_BASELINE, scoreConsistency } from "./consistency.ts";
import { SPEED_SPENT_BASELINE, scoreSpeed } from "./speed.ts";

const spread = (mean: number) => ({ p25: mean, median: mean, p75: mean, mean });
const stats = (over: Partial<OpeningHandStats>): OpeningHandStats => ({
  games: 1000,
  keepFirstSeven: 0.7,
  mulliganBelowSeven: 0.08,
  landDropsByTurn3: 0.9,
  screwTurn4: 0.05,
  flood: 0.05,
  colorsByTurn3: 0.9,
  manaTurn4: spread(4),
  spentTurns1to4: spread(SPEED_SPENT_BASELINE),
  commanderTurn: spread(4),
  commanderByTurn4: 0.6,
  tutoredLand: 0,
  manaStallTurn3: 0.08,
  manaStallTurn4: 0.12,
  functionalStart: CONSISTENCY_RELIABILITY_BASELINE + 0.05,
  ...over,
});
const deck = (openingHand: OpeningHandStats | null): DeckAnalysis =>
  ({
    ...createDeckTallies(),
    avgCmc: 3,
    avgCmcLibrary: 3,
    nonlandCount: 62,
    openingHand,
  }) as unknown as DeckAnalysis;

describe("Consistency's mana-base reliability", () => {
  // Eight tutors lift the base clear of the 1-10 clamp, and below the bend at 8.
  const at = (oh: OpeningHandStats | null) =>
    scoreConsistency({ ...deck(oh), tutor: 8, tutorWeighted: 8 } as DeckAnalysis);
  const neutral = at(null);
  // Scores round to one decimal, so a difference can be off by just under 0.1.
  const moves = (over: Partial<OpeningHandStats>, by: number) =>
    expect(Math.abs(at(stats(over)) - neutral - by)).toBeLessThan(0.099);

  it("adds nothing for a typical precon's working-start minus flood rate", () => {
    expect(at(stats({}))).toBe(neutral);
  });

  it("is worth 0.5 per 0.1 of working-start minus flood, from -1.5 to +0.75", () => {
    moves({ functionalStart: 0.8, flood: 0.0 }, 0.5);
    moves({ functionalStart: 0.55, flood: 0.05 }, -1);
    moves({ functionalStart: 1, flood: 0 }, 0.75);
    moves({ functionalStart: 0.3, flood: 0.2 }, -1.5);
  });
});

describe("Speed's early spending", () => {
  // Eight ramp pieces lift the base clear of the clamp.
  const at = (spent: number) =>
    scoreSpeed(
      {
        ...deck(stats({ spentTurns1to4: spread(spent) })),
        ramp: 8,
        rampWeighted: 8,
      } as DeckAnalysis,
      false,
    );

  it("credits mana spent on turns 1-4 beyond a typical precon, up to +1.0, and costs down to -0.6", () => {
    const typical = at(SPEED_SPENT_BASELINE);
    expect(at(SPEED_SPENT_BASELINE + 1)).toBeCloseTo(typical + 0.3, 5);
    expect(at(20)).toBeCloseTo(typical + 1.0, 5);
    expect(at(SPEED_SPENT_BASELINE - 1)).toBeCloseTo(typical - 0.3, 5);
    expect(at(0)).toBeCloseTo(typical - 0.6, 5);
  });
});
