// Loop + payoff lines (change 085): Kiki-Jiki + Felidar Guardian wins nothing alone, but with a
// "whenever a creature enters / dies" damage payoff in the deck it is a three-card win.
import { describe, expect, it } from "vitest";
import { isCreaturePayoff } from "../../src/engine/combo-payoffs.ts";
import { createHarness } from "./harness.ts";
import type { Sample } from "./harness.ts";

const harness = createHarness();
const card = (n: string) => {
  const c = harness.cards.find((x) => x.n === n);
  if (!c) throw new Error("fixture card missing: " + n);
  return c;
};
const deck = (cards: string[], commander = "Tana, the Bloodsower\nTymna the Weaver"): Sample => ({
  key: "test",
  commander,
  decklist: [
    "1 Tana, the Bloodsower",
    "1 Tymna the Weaver",
    ...cards.map((n) => "1 " + n),
    "20 Forest",
    "20 Plains",
  ].join("\n"),
});
const payoffLines = (cards: string[]) =>
  harness
    .analyzeSample(deck(cards))
    .analysis.detectedComboDetails.filter((d) => d.source === "payoff");

describe("creature payoffs read from rules text", () => {
  it.each([
    "Impact Tremors",
    "Purphoros, God of the Forge",
    "Warleader's Call",
    "Molten Gatekeeper",
    "Weftstalker Ardent",
  ])("%s pays off creatures entering", (n) => {
    expect(isCreaturePayoff(card(n), "enter", false)).toBe(true);
  });
  it("Terror of the Peaks counts only when the loop's creatures have power", () => {
    expect(isCreaturePayoff(card("Terror of the Peaks"), "enter", true)).toBe(true);
    expect(isCreaturePayoff(card("Terror of the Peaks"), "enter", false)).toBe(false);
  });
  it("death payoffs: Cauldron of Essence and Blood Artist", () => {
    expect(isCreaturePayoff(card("Cauldron of Essence"), "die", false)).toBe(true);
    expect(isCreaturePayoff(card("Blood Artist"), "die", false)).toBe(true);
    expect(isCreaturePayoff(card("Impact Tremors"), "die", false)).toBe(false);
  });
  it("leaves out draw payoffs that cost mana each time", () => {
    expect(isCreaturePayoff(card("Mentor of the Meek"), "enter", true)).toBe(false);
  });
});

describe("Kiki-Jiki + Felidar Guardian with payoffs", () => {
  it("adds a winning three-card line naming every enter payoff", () => {
    const lines = payoffLines([
      "Kiki-Jiki, Mirror Breaker",
      "Felidar Guardian",
      "Impact Tremors",
      "Purphoros, God of the Forge",
      "Molten Gatekeeper",
    ]);
    expect(lines).toHaveLength(1);
    const [line] = lines;
    expect(line?.matchedNames.slice(0, 2).sort()).toEqual([
      "Felidar Guardian",
      "Kiki-Jiki, Mirror Breaker",
    ]);
    expect(line?.pieceCount).toBe(3);
    expect(line?.winsAlone).toBe(true);
    expect(line?.redundancy).toBe(2);
    expect(line?.cards[2]).toBe("Impact Tremors / Molten Gatekeeper / Purphoros, God of the Forge");
  });

  it("gives one loop one line: the enter payoff wins over the drain", () => {
    const lines = payoffLines([
      "Kiki-Jiki, Mirror Breaker",
      "Felidar Guardian",
      "Impact Tremors",
      "Cauldron of Essence",
    ]);
    expect(lines.map((l) => l.outcome)).toEqual(["infinite damage as each creature enters"]);
  });

  it("adds a drain line when the end-step sacrifice feeds a death payoff", () => {
    const lines = payoffLines([
      "Kiki-Jiki, Mirror Breaker",
      "Felidar Guardian",
      "Cauldron of Essence",
    ]);
    expect(lines.map((l) => l.outcome)).toEqual([
      "infinite life loss when the tokens are sacrificed at the end step",
    ]);
  });

  it("adds nothing without a payoff, and keeps the bare loop unscored", () => {
    const result = harness.analyzeSample(
      deck(["Kiki-Jiki, Mirror Breaker", "Felidar Guardian", "Mentor of the Meek"]),
    );
    expect(result.analysis.detectedComboDetails.filter((d) => d.source === "payoff")).toEqual([]);
    expect(
      (result.analysis.infiniteLoopTwoCard || []).some((l) => l.cards.includes("Felidar Guardian")),
    ).toBe(true);
  });
});
