// Infinite mana with nothing to spend it on (change 098): the line is marked `stranded` and counts for
// half its reliability, and a deck whose only combos do not win by themselves keeps the one win path
// Versatility gives every deck (it can still attack).
import { describe, expect, it } from "vitest";
import { STRANDED_MANA_FACTOR } from "../../src/engine/combo-mana-sinks.ts";
import { versatilityPathCount } from "../../src/engine/axes/versatility-paths.ts";
import { createHarness } from "./harness.ts";

const harness = createHarness();
const engine = ["Emiel the Blessed", "Derevi, Empyrial Tactician", "Faeburrow Elder"];
const details = (cards: string[]) =>
  harness.analyzeSample({
    key: "test",
    commander: "Sisay, Weatherlight Captain",
    decklist: [
      "1 Sisay, Weatherlight Captain",
      ...cards.map((n) => "1 " + n),
      "30 Island",
      "30 Forest",
    ].join("\n"),
  }).analysis.detectedComboDetails;

describe("stranded infinite mana", () => {
  it("is marked and counts for half when nothing in the deck spends the mana", () => {
    const mana = details(engine).filter((d) => /mana/i.test(d.outcome || ""));
    expect(mana.length).toBeGreaterThan(0);
    for (const d of mana) expect(d.stranded).toBe(true);
    expect(STRANDED_MANA_FACTOR).toBe(0.5);
  });
  it("is not stranded when a mana sink turns it into a win", () => {
    const all = details([...engine, "Niv-Mizzet, Dracogenius"]);
    expect(all.some((d) => d.source === "payoff" && d.winsAlone)).toBe(true);
    expect(all.filter((d) => d.stranded)).toEqual([]);
  });
});

describe("Versatility's attack path", () => {
  const paths = { altWinCards: [], commanderNames: [] } as const;
  const winPathCards = {
    millOpponent: [],
    infect: [],
    burnFace: [],
    drain: [],
    voltron: [],
    extraTurn: [],
  };
  const combo = (winsAlone: boolean) => ({ matchedNames: ["A", "B"], winsAlone });
  it("stays when the deck's only combos do not win by themselves", () => {
    const agg = { ...paths, winPathCards, detectedComboDetails: [combo(false)] };
    expect(versatilityPathCount(agg as never)).toBe(1);
  });
  it("is replaced by a combo that wins", () => {
    const agg = { ...paths, winPathCards, detectedComboDetails: [combo(true)] };
    expect(versatilityPathCount(agg as never)).toBe(0);
  });
});
