// Spellbook fill-in pieces (change 097): a combo that needs "a persist creature" counts when the deck
// holds a card that fills it, lists every such card in that slot, and is suggested as one piece away
// when the deck has the named cards but nothing to fill the piece.
import { describe, expect, it } from "vitest";
import type { SpellbookSnapshot } from "../../src/engine/context.ts";
import { createHarness, readFixture } from "./harness.ts";

const n = [
  "Ashnod's Altar",
  "Mikaeus, the Unhallowed",
  "Kitchen Finks",
  "Glen Elendra Archmage",
  "Murderous Redcap",
  "Sol Ring",
];
const snapshot: SpellbookSnapshot = {
  n,
  o: ["Infinite colorless mana"],
  t: [["Persist Creature", [2, 3, 4]]],
  // Ashnod's Altar + Mikaeus + a persist creature: infinite colorless mana (a warp, infinite).
  c: [[[0, 1], 5, 0, 16, [0]]],
};
const harness = createHarness(readFixture("cards.json"), snapshot);
const analyse = (cards: string[], commander = "Mikaeus, the Unhallowed") =>
  harness.analyzeSample({
    key: "test",
    commander,
    decklist: [`1 ${commander}`, ...cards.map((c) => "1 " + c), "30 Swamp", "30 Forest"].join("\n"),
  }).analysis;

describe("combos with a fill-in piece", () => {
  it("count when the deck fills the piece, listing every card that fills it", () => {
    const a = analyse(["Ashnod's Altar", "Kitchen Finks", "Murderous Redcap"]);
    const line = a.detectedComboDetails.find((d) => d.source === "spellbook")!;
    expect(line.cards).toEqual([
      "Ashnod's Altar",
      "Mikaeus, the Unhallowed",
      "Kitchen Finks / Murderous Redcap",
    ]);
    expect(line.fillIns).toEqual([null, null, "Persist Creature"]);
    expect(line.pieceCount).toBe(3);
    expect(line.redundancy).toBe(1);
    expect(line.comboClass).toBe("warp");
  });
  it("do not count without a card for the piece, and suggest the cheapest cards that fill it", () => {
    const a = analyse(["Ashnod's Altar", "Mikaeus, the Unhallowed"], "Kenrith, the Returned King");
    expect(a.detectedComboDetails.filter((d) => d.source === "spellbook")).toEqual([]);
    const need = a.comboNear.find((g) => g.fillIn)!;
    expect(need.missing).toBe("Persist Creature");
    expect(need.fillIn).toEqual({
      choices: 3,
      examples: ["Kitchen Finks", "Glen Elendra Archmage", "Murderous Redcap"],
    });
    expect(need.lines[0]!.held).toEqual(["Ashnod's Altar", "Mikaeus, the Unhallowed"]);
    // Outside the commander's colours nothing fills it, so nothing is suggested.
    expect(analyse(["Ashnod's Altar"]).comboNear.filter((g) => g.fillIn)).toEqual([]);
  });
  it("a named card cannot also fill the piece", () => {
    const own = createHarness(readFixture("cards.json"), {
      ...snapshot,
      t: [["Persist Creature", [1, 2]]],
    }).analyzeSample({
      key: "test",
      commander: "Mikaeus, the Unhallowed",
      decklist: ["1 Mikaeus, the Unhallowed", "1 Ashnod's Altar", "60 Swamp"].join("\n"),
    }).analysis;
    expect(own.detectedComboDetails.filter((d) => d.source === "spellbook")).toEqual([]);
  });
});
