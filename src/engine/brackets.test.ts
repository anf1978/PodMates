// The Commander Brackets rules of Wizards' Dec 14, 2026 update, as detectBracketCore reads them from a decklist.
import { describe, expect, it } from "vitest";
import { createDeckTallies, type DeckAnalysis } from "./analyze-tallies.ts";
import { bracketName, detectBracket, detectBracketCore } from "./brackets.ts";
import type { ComboDetail } from "./types.ts";

function deck(patch: Partial<DeckAnalysis> = {}): DeckAnalysis {
  return {
    ...createDeckTallies(),
    bannedCount: 0,
    deckCardNames: [],
    avgCmc: 3,
    avgCmcLibrary: 3,
    earlyDensity: 0,
    engineRatio: 0,
    themeScores: [],
    topThemes: [],
    redundancy: 0,
    spellbookMatched: 0,
    comboNear: [],
    detectedLocks: [],
    detectedSynergies: [],
    detectedSynergyDetails: [],
    ...patch,
  } as DeckAnalysis;
}

function twoCard(cost: number, extra: Partial<ComboDetail> = {}): ComboDetail {
  return {
    cards: ["A", "B"],
    outcome: "Infinite damage",
    infinite: true,
    bracketRelevant: true,
    winsAlone: true,
    commanderPiece: false,
    redundancy: 1,
    reliability: 1,
    totalCastCost: cost,
    pieceCosts: [cost / 2, cost / 2],
    pieceCount: 2,
    matchedNames: ["A", "B"],
    ...extra,
  };
}

const key = (patch: Partial<DeckAnalysis>) => detectBracketCore(deck(patch), 5).bracketKey;
const gcs = (...names: string[]) => ({ gameChangers: names });

describe("detectBracketCore (Dec 14, 2026 rules)", () => {
  it("names the brackets with the new official names", () => {
    expect(["1-2", "3", "4", "5"].map(bracketName)).toEqual([
      "1–2 (Exhibition / Battlecruiser)",
      "3 (Clash)",
      "4 (High-Power)",
      "5 (Unlimited)",
    ]);
    expect(detectBracketCore(deck(), 5).bracket).toBe("1–2 (Exhibition / Battlecruiser)");
  });

  it("puts up to three Game Changers without fast mana in Bracket 3", () => {
    expect(key(gcs("Rhystic Study"))).toBe("3");
    expect(key(gcs("Rhystic Study", "Entomb", "Griselbrand"))).toBe("3");
  });

  it("puts any Permanent Fast Mana Game Changer in Bracket 4", () => {
    const r = detectBracketCore(deck(gcs("Mana Vault")), 5);
    expect(r.bracketKey).toBe("4");
    expect(r.reasoning.join(" ")).toMatch(/Permanent Fast Mana \(Mana Vault\)/);
  });

  it("allows four to six Game Changers, at most three of them fast mana, in Bracket 4", () => {
    expect(key(gcs("Rhystic Study", "Entomb", "Griselbrand", "Necropotence"))).toBe("4");
    expect(key(gcs("A", "B", "C", "Mana Vault", "Chrome Mox", "Ancient Tomb"))).toBe("4");
  });

  it("puts more than six Game Changers or more than three fast mana in Bracket 5", () => {
    expect(key(gcs("A", "B", "C", "D", "E", "F", "G"))).toBe("5");
    expect(key(gcs("Mana Vault", "Chrome Mox", "Ancient Tomb", "Mox Opal"))).toBe("5");
  });

  it("counts a repeated Game Changer once", () => {
    expect(key(gcs("Rhystic Study", "Rhystic Study", "Rhystic Study", "Rhystic Study"))).toBe("3");
  });

  it("puts mass land denial in Bracket 5", () => {
    expect(key({ mld: 1 })).toBe("5");
  });

  it("puts every two-card combo in Bracket 4, however slow", () => {
    const fast = { detectedCombos: ["Fast"], detectedComboDetails: [twoCard(2)] };
    const slow = { detectedCombos: ["Slow"], detectedComboDetails: [twoCard(30)] };
    const payoff = {
      detectedCombos: ["Needs payoff"],
      detectedComboDetails: [twoCard(4, { winsAlone: false })],
    };
    expect(key(fast)).toBe("4");
    expect(key(slow)).toBe("4");
    expect(key(payoff)).toBe("4");
  });

  it("counts a two-card loop that wins nothing as a two-card combo", () => {
    const loop = { name: "A + B", cards: ["A", "B"], pieceCosts: [2, 2] };
    expect(key({ infiniteLoopTwoCard: [loop] })).toBe("4");
  });

  it("ignores combos of three or more cards and lines that are not bracket-relevant", () => {
    const three = twoCard(3, { pieceCount: 3, cards: ["A", "B", "C"], pieceCosts: [1, 1, 1] });
    const irrelevant = twoCard(2, { bracketRelevant: false });
    expect(key({ detectedCombos: ["X", "Y"], detectedComboDetails: [three, irrelevant] })).toBe(
      "1-2",
    );
  });

  it("allows one extra-turn card below Bracket 4, not two (extra-turns.test.ts has the chain rules)", () => {
    const chain = (cards: string[]) => ({
      extraTurnChain: {
        ...{ forOthers: [], selfLoss: [], chance: [], multi: [], repeatable: [] },
        cards,
        recurrable: [],
        spells: [],
        escapes: [],
        recursion: [],
        copies: [],
      },
    });
    expect(key(chain(["Time Warp"]))).toBe("1-2");
    expect(key(chain(["Time Warp", "Temporal Manipulation"]))).toBe("4");
  });

  it("keeps the cEDH-capable note separate from the bracket", () => {
    const r = detectBracket(deck(gcs("Rhystic Study")), 1);
    expect(r.cedhCapable).toBe(false);
    expect(r.cedhNote).toBeNull();
  });
});
