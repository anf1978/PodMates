// How a deck chains extra turns, read from Oracle text, and what that means for the bracket (116, 117).
import { describe, expect, it } from "vitest";
import type { CardRecord } from "../cards/tuple.ts";
import { createDeckTallies, type DeckAnalysis } from "./analyze-tallies.ts";
import { detectBracketCore } from "./brackets.ts";
import { classifyCard } from "./classify.ts";
import { readExtraTurnChain } from "./extra-turns.ts";
import type { ComboDetail } from "./types.ts";

const ORACLE: Record<string, [string, string, number]> = {
  "Time Warp": ["Sorcery", "Target player takes an extra turn after this one.", 5],
  "Temporal Manipulation": ["Sorcery", "Take an extra turn after this one.", 5],
  "Alrund's Epiphany": [
    "Sorcery",
    "Create two 1/1 blue Bird creature tokens with flying. Take an extra turn after this one. Exile Alrund's Epiphany.\nForetell {4}{U}{U}",
    7,
  ],
  "Nexus of Fate": [
    "Instant",
    "Take an extra turn after this one.\nIf Nexus of Fate would be put into a graveyard from anywhere, reveal Nexus of Fate and shuffle it into its owner's library instead.",
    7,
  ],
  "Final Fortune": [
    "Instant",
    "Take an extra turn after this one. At the beginning of that turn's end step, you lose the game.",
    2,
  ],
  "Last Chance": [
    "Sorcery",
    "Take an extra turn after this one. At the beginning of that turn's end step, you lose the game.",
    2,
  ],
  "Alchemist's Gambit": [
    "Sorcery",
    "Cleave {4}{U}{U}{R} (You may cast this spell for its cleave cost. If you do, remove the words in square brackets.)\nTake an extra turn after this one. During that turn, damage can't be prevented. [At the beginning of that turn's end step, you lose the game.]\nExile Alchemist's Gambit.",
    3,
  ],
  "Time Stretch": ["Sorcery", "Target player takes two extra turns after this one.", 10],
  "Walk the Aeons": [
    "Sorcery",
    "Buyback—Sacrifice three Islands. (You may sacrifice three Islands in addition to any other costs as you cast this spell. If you do, put this card into your hand as it resolves.)\nTarget player takes an extra turn after this one.",
    6,
  ],
  "Sage of Hours": [
    "Creature",
    "Heroic — Whenever you cast a spell that targets this creature, put a +1/+1 counter on it.\nRemove all +1/+1 counters from this creature: For each five counters removed this way, take an extra turn after this one.",
    2,
  ],
  "Eon Frolicker": [
    "Creature",
    "Flying\nWhen this creature enters, if you cast it, target opponent takes an extra turn after this one. Until your next turn, you and planeswalkers you control gain protection from that player.",
    6,
  ],
  "Plea for Power": [
    "Sorcery",
    "Will of the council — Starting with you, each player votes for time or knowledge. If time gets more votes, take an extra turn after this one. If knowledge gets more votes or the vote is tied, draw three cards.",
    5,
  ],
  Expropriate: [
    "Sorcery",
    "Council's dilemma — Starting with you, each player votes for time or money. For each time vote, take an extra turn after this one. For each money vote, choose a permanent owned by the voter and gain control of it. Exile Expropriate.",
    9,
  ],
  "Bill Potts": [
    "Legendary Creature",
    "Whenever you cast an instant or sorcery spell that targets only Bill Potts or activate an ability that targets only Bill Potts, copy that spell or ability for each other creature you control that the spell or ability could target.",
    3,
  ],
  "Sundial of the Infinite": [
    "Artifact",
    "{1}, {T}: End the turn. Activate only during your turn.",
    2,
  ],
  Stifle: ["Instant", "Counter target activated or triggered ability.", 1],
  Squelch: [
    "Instant",
    "Counter target activated ability.\nDraw a card at the beginning of the next turn's upkeep.",
    2,
  ],
  "Mnemonic Wall": [
    "Creature",
    "Defender\nWhen this creature enters, you may return target instant or sorcery card from your graveyard to your hand.",
    5,
  ],
  "Eternal Witness": [
    "Creature",
    "When this creature enters, return target card from your graveyard to your hand.",
    3,
  ],
  "Mystic Sanctuary": [
    "Land",
    "({T}: Add {U}.)\nThis land enters tapped unless you control three or more other Islands.\nWhen this land enters untapped, you may put target instant or sorcery card from your graveyard on top of your library.",
    0,
  ],
  "Narset's Reversal": [
    "Instant",
    "Copy target instant or sorcery spell, then return it to its owner's hand. You may choose new targets for the copy.",
    2,
  ],
  "Isochron Scepter": [
    "Artifact",
    "Imprint — When this artifact enters, you may exile an instant card with mana value 2 or less from your hand.\n{2}, {T}: You may copy the exiled card. If you do, you may cast the copy without paying its mana cost.",
    2,
  ],
};

const entries = (...names: string[]) =>
  names.map((n) => {
    const [t, o, m] = ORACLE[n]!;
    return { qty: 1, card: { n, t, o, m } as CardRecord };
  });

function deck(names: string[], patch: Partial<DeckAnalysis> = {}): DeckAnalysis {
  const chain = readExtraTurnChain(entries(...names));
  return {
    ...createDeckTallies(),
    deckCardNames: names,
    detectedLocks: [],
    detectedSynergies: [],
    detectedSynergyDetails: [],
    comboNear: [],
    ...(chain ? { extraTurnChain: chain } : {}),
    ...patch,
  } as DeckAnalysis;
}

const bracket = (names: string[], patch: Partial<DeckAnalysis> = {}) =>
  detectBracketCore(deck(names, patch), 5);
const key = (...names: string[]) => bracket(names).bracketKey;
const why = (...names: string[]) => bracket(names).reasoning.join(" ");

describe("readExtraTurnChain", () => {
  it("is absent without an extra-turn card", () => {
    expect(readExtraTurnChain(entries("Sundial of the Infinite", "Eternal Witness"))).toBe(
      undefined,
    );
  });

  it("sorts the deck's extra-turn cards and the cards around them", () => {
    const chain = readExtraTurnChain(
      entries(
        "Time Warp",
        "Alrund's Epiphany",
        "Nexus of Fate",
        "Final Fortune",
        "Alchemist's Gambit",
        "Time Stretch",
        "Walk the Aeons",
        "Sage of Hours",
        "Eon Frolicker",
        "Sundial of the Infinite",
        "Stifle",
        "Squelch",
        "Mnemonic Wall",
        "Mystic Sanctuary",
        "Isochron Scepter",
      ),
    )!;
    expect(chain.forOthers).toEqual(["Eon Frolicker"]);
    expect(chain.selfLoss).toEqual(["Final Fortune"]);
    expect(chain.multi).toEqual(["Time Stretch", "Sage of Hours"]);
    expect(chain.repeatable).toEqual(["Walk the Aeons", "Sage of Hours"]);
    // Alrund's Epiphany and Alchemist's Gambit exile themselves; Nexus of Fate shuffles itself away.
    expect(chain.recurrable).toEqual([
      "Time Warp",
      "Final Fortune",
      "Time Stretch",
      "Walk the Aeons",
    ]);
    expect(chain.escapes).toEqual(["Sundial of the Infinite", "Stifle"]);
    expect(chain.recursion).toEqual(["Mnemonic Wall", "Mystic Sanctuary"]);
    expect(chain.copies).toEqual([{ name: "Isochron Scepter", maxMv: 2 }]);
  });
});

describe("extra-turn chains in the bracket", () => {
  it("allows one extra-turn card with nothing to recur, copy or loop it", () => {
    expect(key("Time Warp")).toBe("1-2");
    expect(why("Time Warp")).toContain("fine in any bracket");
  });

  it("counts critical mass: two extra-turn cards that can follow one another", () => {
    expect(key("Time Warp", "Temporal Manipulation")).toBe("4");
  });

  it("does not count Final Fortune-style cards without an escape", () => {
    expect(key("Final Fortune", "Last Chance")).toBe("1-2");
    expect(why("Final Fortune", "Last Chance")).toContain("not counted");
    expect(key("Final Fortune", "Last Chance", "Eternal Witness")).toBe("1-2");
  });

  it("counts them once the deck can end the turn, counter the trigger or stop the loss", () => {
    expect(key("Final Fortune", "Last Chance", "Sundial of the Infinite")).toBe("4");
    expect(key("Final Fortune", "Last Chance", "Stifle")).toBe("4");
    expect(key("Final Fortune", "Last Chance", "Squelch")).toBe("1-2");
    expect(key("Final Fortune", "Isochron Scepter", "Sundial of the Infinite")).toBe("4");
  });

  it("treats a cleaved Alchemist's Gambit as a normal extra turn", () => {
    expect(key("Alchemist's Gambit", "Time Warp")).toBe("4");
  });

  it("counts a card that gives several extra turns, or takes them again and again", () => {
    expect(key("Time Stretch")).toBe("4");
    expect(key("Walk the Aeons")).toBe("4");
    expect(key("Sage of Hours")).toBe("4");
  });

  it("counts recursion only for a spell that stays in the graveyard", () => {
    expect(key("Time Warp", "Mnemonic Wall")).toBe("4");
    expect(key("Time Warp", "Mystic Sanctuary")).toBe("4");
    expect(why("Time Warp", "Eternal Witness")).toContain(
      "Eternal Witness can return or recast Time Warp",
    );
    expect(key("Alrund's Epiphany", "Eternal Witness")).toBe("1-2");
    expect(key("Nexus of Fate", "Mnemonic Wall")).toBe("1-2");
  });

  it("counts copying any extra-turn spell, within a copier's mana-value cap", () => {
    expect(key("Alrund's Epiphany", "Narset's Reversal")).toBe("4");
    expect(key("Nexus of Fate", "Narset's Reversal")).toBe("4");
    expect(key("Time Warp", "Isochron Scepter")).toBe("1-2");
  });

  it("does not chain on a vote or a spell-targeting copy", () => {
    expect(key("Plea for Power", "Eternal Witness")).toBe("1-2");
    expect(key("Expropriate")).toBe("1-2");
    expect(key("Time Warp", "Bill Potts")).toBe("1-2");
    expect(key("Plea for Power", "Time Warp")).toBe("4");
  });

  it("does not count an extra turn given to an opponent", () => {
    expect(key("Eon Frolicker", "Time Warp")).toBe("1-2");
    expect(why("Eon Frolicker", "Time Warp")).toContain("gives the extra turn to another player");
  });

  it("counts a combo that loops extra turns, however many pieces", () => {
    const loop = { outcome: "Infinite turns", bracketRelevant: true, pieceCount: 3 } as ComboDetail;
    const r = bracket(["Time Warp"], {
      detectedCombos: ["Time Warp + Mnemonic Wall + Ghostly Flicker"],
      detectedComboDetails: [loop],
    });
    expect(r.bracketKey).toBe("4");
    expect(r.reasoning.join(" ")).toContain("a combo loops extra turns");
  });
});

describe("extra-turn cards in the scores (118)", () => {
  const tagged = (name: string) => {
    const [t, o, m] = ORACLE[name]!;
    return classifyCard({ n: name, t, o, m } as CardRecord).extraTurn;
  };

  it("tags 'two extra turns' and the deck's own extra turns", () => {
    expect(tagged("Time Stretch")).toBe(true);
    expect(tagged("Time Warp")).toBe(true);
    expect(tagged("Final Fortune")).toBe(true);
  });

  it("does not tag an extra turn given to an opponent", () => {
    expect(tagged("Eon Frolicker")).toBe(false);
  });
});
