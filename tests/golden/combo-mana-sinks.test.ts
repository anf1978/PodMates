// Infinite mana + mana sink lines (change 090): a repeatable, mana-only damage/drain ability in the deck
// turns an infinite-mana line into a win, when the loop's mana can pay for it.
import { describe, expect, it } from "vitest";
import { manaSink, manaSinkCost } from "../../src/engine/combo-mana-sinks.ts";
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

describe("deck-out and counter sinks (094)", () => {
  const card = (n: string) => harness.cards.find((c) => c.n === n)!;
  it("Kenrith's {3}{U} draw targets a player, so infinite blue mana decks every opponent out", () => {
    expect(manaSink(card("Kenrith, the Returned King"), null)).toEqual({
      cost: "{3}{U}",
      kind: "deckout",
    });
    expect(manaSink(card("Kenrith, the Returned King"), "G")).toBeNull();
  });
  it("Walking Ballista buys counters with mana and removes them for damage", () => {
    expect(manaSink(card("Walking Ballista"), "")).toEqual({ cost: "{4}", kind: "damage" });
  });
  it("leaves out draws for yourself, tapping counters and counters without a damage ability", () => {
    expect(manaSink({ o: "{2}: Draw a card." }, null)).toBeNull();
    expect(manaSink(card("Thrasios, Triton Hero"), null)).toBeNull();
    expect(manaSink(card("Hangarback Walker"), null)).toBeNull();
    expect(manaSink(card("Triskelion"), null)).toBeNull();
  });
  it("lists every sink in one slot, the commander first", () => {
    const lines = harness
      .analyzeSample({
        key: "test",
        commander: "Kenrith, the Returned King",
        decklist: [
          "1 Kenrith, the Returned King",
          "1 Isochron Scepter",
          "1 Dramatic Reversal",
          "1 Walking Ballista",
          "1 Sol Ring",
          "1 Arcane Signet",
          "1 Fellwar Stone",
          "30 Island",
          "30 Mountain",
        ].join("\n"),
      })
      .analysis.detectedComboDetails.filter((d) => /mana sink/.test(d.outcome || ""));
    expect(lines).toHaveLength(1);
    expect(lines[0]!.cards.at(-1)).toBe("Kenrith, the Returned King / Walking Ballista");
    expect(lines[0]!.outcome).toBe("infinite damage or a deck-out win from a mana sink");
    expect(lines[0]!.winsAlone).toBe(true);
    expect(lines[0]!.commanderPiece).toBe(true);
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
