// One plan, one line (change 092): the same combo reached with different pieces is folded into
// the strongest line, which lists every option slot by slot. Change 095 folds pairs that swap one card.
import { describe, expect, it } from "vitest";
import { alignSlots, foldMap } from "../../src/engine/combo-fold.ts";
import { createHarness } from "./harness.ts";

const harness = createHarness();
const combos = (cards: string[]) =>
  harness.analyzeSample({
    key: "test",
    commander: "Jhoira, Weatherlight Captain",
    decklist: [
      "1 Jhoira, Weatherlight Captain",
      ...cards.map((n) => "1 " + n),
      "20 Island",
      "20 Mountain",
    ].join("\n"),
  }).analysis.detectedComboDetails;

describe("slot alignment", () => {
  it("pairs every slot with a distinct host slot sharing a card, in any order", () => {
    expect(alignSlots([["A"], ["B", "C"], ["D"]], [["A"], ["D"], ["C"]])).toEqual([0, 2, 1]);
    expect(alignSlots([["A"], ["B"], ["C"]], [["A"], ["B"], ["X"]])).toBeNull();
    expect(alignSlots([["A", "B"], ["C"]], [["A"], ["B"]])).toBeNull(); // one host slot, used once
    expect(alignSlots([["A"], ["B"]], [["A"], ["B"], ["C"]])).toBeNull();
  });
});

describe("Sensei's Divining Top lines", () => {
  const pieces = [
    "Sensei's Divining Top",
    "Mystic Forge",
    "The Reality Chip",
    "Mm'menon, the Right Hand",
    "Foundry Inspector",
    "Etherium Sculptor",
    "Jhoira's Familiar",
    "Semblance Anvil",
    "Enthusiastic Mechanaut",
  ];
  it("are one line whose slots list every cast-from-the-top card and cost reducer", () => {
    const lines = combos(pieces).filter((d) => d.cards.some((s) => s.includes("Sensei's")));
    expect(lines).toHaveLength(1);
    const slots = lines[0]!.cards.map((s) => s.split(" / ").sort());
    expect(slots).toContainEqual(["Sensei's Divining Top"]);
    expect(slots).toContainEqual(
      ["Mm'menon, the Right Hand", "Mystic Forge", "The Reality Chip"].sort(),
    );
    expect(slots.find((s) => s.includes("Foundry Inspector"))).toEqual(
      expect.arrayContaining(["Etherium Sculptor", "Jhoira's Familiar", "Foundry Inspector"]),
    );
    // Backups add reliability once (capped), not once per variant.
    expect(lines[0]!.redundancy).toBeGreaterThanOrEqual(5);
  });
  it("a deck with only one variant keeps that line unchanged", () => {
    const lines = combos(["Sensei's Divining Top", "Mystic Forge", "Foundry Inspector"]);
    expect(lines.map((d) => d.cards)).toEqual([
      ["Sensei's Divining Top", "Foundry Inspector", "Mystic Forge"],
    ]);
  });
});

describe("lines that swap one card (095)", () => {
  const line = (names: string[], cards = names) =>
    ({ cards, matchedNames: names }) as Parameters<typeof foldMap>[0];
  it("adds the swapped card to the slot of the piece it replaces", () => {
    expect(foldMap(line(["Kiki", "Exarch"]), line(["Kiki", "Pestermite"]))).toEqual([0, 1]);
    expect(foldMap(line(["Exarch", "Kiki"]), line(["Kiki", "Pestermite"]))).toEqual([1, 0]);
  });
  it("needs every other piece kept", () => {
    expect(foldMap(line(["A", "B", "C"]), line(["A", "X", "Y"]))).toBeNull();
    expect(foldMap(line(["A", "B"]), line(["A", "B", "C"]))).toBeNull();
  });
  const kenrith = (cards: string[]) =>
    harness.analyzeSample({
      key: "test",
      commander: "Kenrith, the Returned King",
      decklist: ["1 Kenrith, the Returned King", ...cards.map((n) => "1 " + n), "30 Island"].join(
        "\n",
      ),
    }).analysis.detectedComboDetails;
  it("lists Kiki-Jiki with each untapper as one line, and keeps unrelated finishers apart", () => {
    const lines = kenrith([
      "Kiki-Jiki, Mirror Breaker",
      "Deceiver Exarch",
      "Pestermite",
      "Heliod, Sun-Crowned",
      "Walking Ballista",
      "Triskelion",
      "Mikaeus, the Unhallowed",
    ]);
    const kiki = lines.filter((d) => d.matchedNames.includes("Kiki-Jiki, Mirror Breaker"));
    const combat = kiki.filter((d) => d.outcome === "infinite combat");
    expect(combat).toHaveLength(1);
    expect(combat[0]!.cards.join(" + ")).toMatch(
      /Deceiver Exarch \/ Pestermite|Pestermite \/ Deceiver Exarch/,
    );
    const heliod = lines.filter((d) => d.matchedNames.includes("Heliod, Sun-Crowned"));
    expect(heliod).toHaveLength(1);
    expect(heliod[0]!.cards.join(" + ")).toMatch(/Walking Ballista \/ Triskelion/);
    expect(lines.some((d) => d.matchedNames.join() === "Mikaeus, the Unhallowed,Triskelion")).toBe(
      true,
    );
  });
});
