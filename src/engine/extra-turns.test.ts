// Extra turns count toward the bracket only when they can chain (116).
import { describe, expect, it } from "vitest";
import type { CardRecord } from "../cards/tuple.ts";
import { createDeckTallies, type DeckAnalysis } from "./analyze-tallies.ts";
import { detectBracketCore } from "./brackets.ts";
import { readExtraTurnChain, type ExtraTurnChain } from "./extra-turns.ts";
import type { ComboDetail } from "./types.ts";

const FINAL_FORTUNE =
  "Take an extra turn after this one. At the beginning of that turn's end step, you lose the game.";

function card(n: string, o: string, t = "Sorcery"): { qty: number; card: CardRecord } {
  return { qty: 1, card: { n, o, t, m: 2 } as CardRecord };
}

function deck(patch: Partial<DeckAnalysis>): DeckAnalysis {
  return {
    ...createDeckTallies(),
    deckCardNames: [],
    detectedLocks: [],
    detectedSynergies: [],
    detectedSynergyDetails: [],
    comboNear: [],
    ...patch,
  } as DeckAnalysis;
}

const chain = (patch: Partial<ExtraTurnChain>): ExtraTurnChain => ({
  selfLoss: [],
  repeatable: [],
  escapes: [],
  recursion: [],
  ...patch,
});
const bracket = (patch: Partial<DeckAnalysis>) => detectBracketCore(deck(patch), 5);

describe("readExtraTurnChain", () => {
  it("is absent for a deck with no extra-turn card", () => {
    expect(readExtraTurnChain([card("Sundial of the Infinite", "{1}, {T}: End the turn.")])).toBe(
      undefined,
    );
  });

  it("reads self-loss cards, escapes, repeatable sources and recursion", () => {
    const r = readExtraTurnChain([
      card("Final Fortune", FINAL_FORTUNE, "Instant"),
      { ...card("Last Chance", FINAL_FORTUNE), qty: 2 },
      card(
        "Alchemist's Gambit",
        "Cleave {4}{U}{U}{R}\nTake an extra turn after this one. During that turn, damage can't be prevented. [At the beginning of that turn's end step, you lose the game.]",
      ),
      card(
        "Sage of Hours",
        "Remove all +1/+1 counters from this creature: for each five counters removed this way, take an extra turn after this one.",
        "Creature",
      ),
      card(
        "Sundial of the Infinite",
        "{1}, {T}: End the turn. Activate only during your turn.",
        "Artifact",
      ),
      card("Stifle", "Counter target activated or triggered ability.", "Instant"),
      card("Squelch", "Counter target activated ability.", "Instant"),
      card(
        "Mnemonic Wall",
        "When this creature enters, you may return target instant or sorcery card from your graveyard to your hand.",
        "Creature",
      ),
    ]);
    expect(r).toEqual({
      selfLoss: ["Final Fortune", "Last Chance", "Last Chance"],
      repeatable: ["Sage of Hours"],
      escapes: ["Sundial of the Infinite", "Stifle"],
      recursion: ["Mnemonic Wall"],
    });
  });
});

describe("extra turns in the bracket", () => {
  it("does not count Final Fortune-style cards that cannot chain", () => {
    const r = bracket({
      extraTurn: 2,
      extraTurnChain: chain({ selfLoss: ["Final Fortune", "Last Chance"] }),
    });
    expect(r.bracketKey).toBe("1-2");
    expect(r.reasoning.join(" ")).toContain("not counted toward the extra-turn limit");
  });

  it("counts them when the deck can end the turn or stop the loss", () => {
    const r = bracket({
      extraTurn: 2,
      extraTurnChain: chain({
        selfLoss: ["Final Fortune", "Last Chance"],
        escapes: ["Sundial of the Infinite"],
      }),
    });
    expect(r.bracketKey).toBe("4");
    expect(r.reasoning.join(" ")).toContain("Sundial of the Infinite can stop that");
  });

  it("still counts a self-loss card alongside a normal one only once each can chain", () => {
    const withLoss = chain({ selfLoss: ["Final Fortune"] });
    expect(bracket({ extraTurn: 2, extraTurnChain: withLoss }).bracketKey).toBe("1-2");
    expect(bracket({ extraTurn: 3, extraTurnChain: withLoss }).bracketKey).toBe("4");
  });

  it("puts a repeatable extra-turn source at Bracket 4 on its own", () => {
    const r = bracket({ extraTurn: 1, extraTurnChain: chain({ repeatable: ["Sage of Hours"] }) });
    expect(r.bracketKey).toBe("4");
  });

  it("puts a combo that loops extra turns at Bracket 4, however many pieces", () => {
    const loop = {
      cards: ["Time Warp", "Mnemonic Wall", "Ghostly Flicker"],
      outcome: "Infinite turns",
      bracketRelevant: true,
      pieceCount: 3,
      pieceCosts: [5, 5, 3],
    } as ComboDetail;
    const r = bracket({
      extraTurn: 1,
      detectedCombos: ["Time Warp + Mnemonic Wall + Ghostly Flicker"],
      detectedComboDetails: [loop],
    });
    expect(r.bracketKey).toBe("4");
    expect(r.reasoning.join(" ")).toContain("Loops extra turns");
  });

  it("names recursion for a single extra-turn card without raising the bracket", () => {
    const r = bracket({ extraTurn: 1, extraTurnChain: chain({ recursion: ["Mnemonic Wall"] }) });
    expect(r.bracketKey).toBe("1-2");
    expect(r.reasoning.join(" ")).toContain("Mnemonic Wall can recast or copy it");
  });
});
