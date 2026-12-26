import { describe, expect, it } from "vitest";
import type { OpeningHandStats } from "../../../engine/index.ts";
import { openingHandLine, winSpeedLine } from "./opening-hand.ts";

const spread = (mean: number) => ({ p25: mean, median: mean, p75: mean, mean });
const stats = {
  games: 1000,
  keepFirstSeven: 0.71,
  mulliganBelowSeven: 0.08,
  landDropsByTurn3: 0.9,
  screwTurn4: 0.04,
  flood: 0.063,
  colorsByTurn3: 0.92,
  manaTurn4: spread(4),
  spentTurns1to4: spread(9.26),
  commanderTurn: spread(4),
  commanderByTurn4: 0.65,
  tutoredLand: 0,
  manaStallTurn3: 0.081,
  manaStallTurn4: 0.1,
  functionalStart: 0.804,
} satisfies OpeningHandStats;

describe("opening-hand explainer line", () => {
  it("describes the deck's own simulated starts for Speed and Consistency only", () => {
    expect(openingHandLine(stats, "speed")).toBe(
      "In 1,000 simulated starts this deck spent 9.3 mana on average over turns 1-4 (a typical precon spends about 8.5), and cast its commander by turn 4 in 65% of games.",
    );
    expect(openingHandLine(stats, "consistency")).toContain(
      "working start 80% of the time and flooded 6%",
    );
    expect(openingHandLine(stats, "power")).toBeNull();
    expect(openingHandLine(null, "speed")).toBeNull();
  });
});

describe("winSpeedLine", () => {
  const win = { games: 200, turn: 6.5, unfinished: 0, method: "combo" } as const;
  it("says when the deck wins, how, and what that does to Speed", () => {
    expect(winSpeedLine({ winSpeed: win }, "speed")).toBe(
      "In 200 simulated games against an opponent who does nothing, this deck won around turn 6.5 on average, mostly by a combo (a typical precon: turn 8.5), adding 1.0 Speed before rounding.",
    );
    expect(winSpeedLine({ winSpeed: { ...win, turn: 9.5 } }, "speed")).toContain("costing 0.5");
    expect(winSpeedLine({ winSpeed: { ...win, turn: 8.5 } }, "speed")).toContain("unchanged");
    expect(winSpeedLine({ winSpeed: null }, "speed")).toContain("could not simulate");
    expect(winSpeedLine({ winSpeed: win }, "consistency")).toBeNull();
  });
});
