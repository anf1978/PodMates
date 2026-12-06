// Infinite mana + mana sink lines (change 090): a repeatable, mana-only damage/drain ability in the deck
// turns an infinite-mana line into a win, when the loop's mana can pay for it.
import { describe, expect, it } from "vitest";
import { manaSinkCost } from "../../src/engine/combo-mana-sinks.ts";
import { createHarness } from "./harness.ts";

const harness = createHarness();
const sinkLines = (commander: string, cards: string[]) =>
  harness
    .analyzeSample({
      key: "test",
      commander,
      decklist: [`1 ${commander}`, ...cards.map((n) => "1 " + n), "30 Island", "30 Mountain"].join(
        "\n",
      ),
    })
    .analysis.detectedComboDetails.filter((d) => d.outcome === "infinite damage from a mana sink");

describe("mana sinks read from rules text", () => {
  const card = (o: string) => ({ o });
  it("accepts repeatable mana-only damage and drain", () => {
    expect(manaSinkCost(card("{3}: This creature deals 1 damage to each opponent."), "")).toBe(
      "{3}",
    );
    expect(manaSinkCost(card("{1}{R}: Kumano deals 1 damage to any target."), "R")).toBe("{1}{R}");
    expect(manaSinkCost(card("{2}{B}: Each opponent loses 1 life."), null)).toBe("{2}{B}");
  });
  it("needs mana the loop can make", () => {
    expect(manaSinkCost(card("{U}{R}: Niv-Mizzet deals 1 damage to any target."), "")).toBeNull();
    expect(manaSinkCost(card("{1}{R}: Kumano deals 1 damage to any target."), "G")).toBeNull();
  });
  it("leaves out tap, sacrifice and once-only abilities", () => {
    expect(manaSinkCost(card("{1}, {T}: This deals 1 damage to any target."), null)).toBeNull();
    expect(
      manaSinkCost(card("{2}: This deals 1 damage to any target. Sacrifice this artifact."), null),
    ).toBeNull();
    expect(
      manaSinkCost(card("{X}: Deals X damage to any target. Activate only once each turn."), null),
    ).toBeNull();
  });
});

describe("infinite mana + a sink in the deck", () => {
  it("wins with Niv-Mizzet when the engine makes coloured mana", () => {
    const lines = sinkLines("Sisay, Weatherlight Captain", [
      "Emiel the Blessed",
      "Derevi, Empyrial Tactician",
      "Faeburrow Elder",
      "Niv-Mizzet, Dracogenius",
    ]);
    expect(lines).toHaveLength(1);
    expect(lines[0]?.matchedNames).toContain("Niv-Mizzet, Dracogenius");
    expect(lines[0]?.winsAlone).toBe(true);
    expect(lines[0]?.pieceCount).toBe(4);
  });
  it("does not pair colourless mana with a coloured sink", () => {
    expect(
      sinkLines("Kinnan, Bonder Prodigy", ["Basalt Monolith", "Niv-Mizzet, Dracogenius"]),
    ).toEqual([]);
  });
});
