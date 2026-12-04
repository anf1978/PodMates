// Versatility's win paths and combo groups (076): a card counts toward one win path only, an
// alternate win is half a path, combos sharing a non-commander card are one engine, and a plan's
// credit rises on a slope rather than a step.
import { describe, expect, it } from "vitest";
import { createDeckTallies } from "../analyze-tallies.ts";
import type { DeckAnalysis } from "../analyze-tallies.ts";
import type { ComboDetail } from "../types.ts";
import { scoreVersatility } from "./versatility.ts";
import {
  comboGroupCredit,
  comboGroupReliabilities,
  pathWeight,
  versatilityPathCount,
  versatilityWinPaths,
} from "./versatility-paths.ts";

const names = (prefix: string, n: number) => Array.from({ length: n }, (_, i) => `${prefix} ${i}`);

const combo = (matchedNames: string[], reliability = 1.5): ComboDetail => ({
  cards: matchedNames,
  outcome: null,
  infinite: true,
  bracketRelevant: true,
  winsAlone: true,
  commanderPiece: false,
  redundancy: 0,
  reliability,
  totalCastCost: 0,
  pieceCosts: [],
  pieceCount: matchedNames.length,
  matchedNames,
});

function deck(over: {
  winPathCards?: Partial<DeckAnalysis["winPathCards"]>;
  altWinCards?: string[];
  combos?: ComboDetail[];
  commanderNames?: string[];
}): DeckAnalysis {
  const base = createDeckTallies();
  return {
    ...base,
    winPathCards: { ...base.winPathCards, ...over.winPathCards },
    altWinCards: over.altWinCards ?? [],
    detectedComboDetails: over.combos ?? [],
    commanderNames: over.commanderNames ?? [],
    versatilityFeatures: 14,
    versatilityModes: 2,
    draw: 15,
  } as unknown as DeckAnalysis;
}

describe("Versatility win paths", () => {
  it("counts a card toward one path only", () => {
    // Six pinger Auras/Equipment are the whole burn plan and five of the nine Voltron pieces.
    const pingers = names("Pinger", 6);
    const overlapping = deck({
      winPathCards: {
        burnFace: pingers,
        voltron: [...pingers.slice(0, 5), ...names("Equipment", 4)],
      },
    });
    expect(versatilityWinPaths(overlapping).map((p) => p.key)).toEqual(["burnFace"]);
    const separate = deck({
      winPathCards: { burnFace: pingers, voltron: names("Equipment", 9) },
    });
    expect(versatilityWinPaths(separate).map((p) => p.key)).toEqual(["burnFace", "voltron"]);
    expect(scoreVersatility(overlapping)).toBeLessThan(scoreVersatility(separate));
  });

  it("does not count combo pieces toward another path", () => {
    const d = deck({
      altWinCards: ["Revel in Riches"],
      winPathCards: { drain: [...names("Drainer", 3), "Goblin Bombardment"] },
      combos: [
        combo(["Altar of Dementia", "Revel in Riches", "Mahadi"]),
        combo(["Goblin Bombardment", "X"]),
      ],
    });
    // Three drainers left of six needed: the bottom of the slope, so no credit.
    expect(versatilityWinPaths(d)).toEqual([]);
    expect(versatilityPathCount(d)).toBe(0);
  });

  it("counts an alternate win as half a path, however many such cards", () => {
    const d = deck({
      altWinCards: ["Knuckles the Echidna", "Hellkite Tyrant", "Halo Fountain"],
      winPathCards: { voltron: names("Equipment", 11) },
    });
    expect(versatilityPathCount(d)).toBe(1.5);
  });

  it("gives a deck without combos at least its combat path", () => {
    expect(versatilityPathCount(deck({}))).toBe(1);
    expect(versatilityPathCount(deck({ altWinCards: ["Approach of the Second Sun"] }))).toBe(1);
    expect(versatilityPathCount(deck({ combos: [combo(["A", "B"])] }))).toBe(0);
  });

  it("credits drain only for cards the burn plan has not already claimed", () => {
    // Burn-to-face cards are also tagged drain; burn claims them first.
    const burn = names("Burn", 6);
    const d = deck({ winPathCards: { burnFace: burn, drain: [...burn, ...names("Drain", 2)] } });
    expect(versatilityWinPaths(d).map((p) => p.key)).toEqual(["burnFace"]);
  });

  it("credits a plan on a slope from half its card count to the full count", () => {
    expect(pathWeight(3, 6)).toBe(0);
    expect(pathWeight(4, 6)).toBeCloseTo(1 / 3, 10);
    expect(pathWeight(5, 6)).toBeCloseTo(2 / 3, 10);
    expect(pathWeight(6, 6)).toBe(1);
    expect(pathWeight(12, 6)).toBe(1);
    expect(pathWeight(6, 8)).toBe(0.5);
    // One card short of a plan is most of a plan, not none of it.
    const d = deck({
      winPathCards: { burnFace: names("Burn", 5) },
      combos: [combo(["A", "B"])],
    });
    expect(versatilityPathCount(d)).toBeCloseTo(2 / 3, 10);
  });
});

describe("Versatility combo groups", () => {
  it("treats combos that share a card as one engine, credited at its best line", () => {
    const d = deck({
      combos: [
        combo(["Sensei's Divining Top", "Foundry Inspector", "Mystic Forge"], 1.85),
        combo(["Sensei's Divining Top", "The Reality Chip", "Etherium Sculptor"], 0.93),
        combo(["Crystal Skull", "Foundry Inspector"], 0.93),
        combo(["Aetherflux Reservoir", "Cyberdrive Awakener"], 1.85),
      ],
    });
    expect(comboGroupReliabilities(d)).toEqual([1.85, 1.85]);
  });

  it("does not join two lines only because both use the commander", () => {
    const d = deck({
      commanderNames: ["Dargo, the Shipwrecker"],
      combos: [
        combo(["Goblin Bombardment", "Pitiless Plunderer", "Dargo, the Shipwrecker"], 1.9),
        combo(["Deadpool, Trading Card", "Ruthless Technomancer", "Dargo, the Shipwrecker"], 1.2),
      ],
    });
    expect(comboGroupReliabilities(d)).toEqual([1.9, 1.2]);
  });

  it("decays each further group by 0.6", () => {
    const d = deck({ combos: [combo(["A", "B"], 2), combo(["C", "D"], 2), combo(["E", "F"], 1)] });
    expect(comboGroupCredit(d)).toBeCloseTo(2 + 1.2 + 0.36, 10);
  });

  it("stops repeated lines of one engine from maxing the combo term", () => {
    const top = (piece: string) => combo(["Sensei's Divining Top", piece], 1.85);
    const oneEngine = deck({ combos: [top("A"), top("B"), top("C"), top("D")] });
    const single = deck({ combos: [top("A")] });
    expect(scoreVersatility(oneEngine)).toBe(scoreVersatility(single));
  });
});
