import { describe, expect, it } from "vitest";
import type { CardRecord } from "../../cards/tuple.ts";
import type { DeckEntry } from "../types.ts";
import { colorMask, withMasks } from "./cards.ts";
import { pay } from "./game.ts";
import { chooseBottom } from "./mulligan.ts";
import { makeRng, shuffled } from "./rng.ts";
import {
  buildSimDeck,
  entersTapped,
  isKeepable,
  parseCost,
  simulateOpeningHands,
  type SimCard,
} from "./index.ts";

const card = (n: string, t: string, c: string, m: number, o = "", pm = ""): CardRecord => ({
  n,
  t,
  c,
  m,
  o,
  ci: "G",
  p: "",
  r: "common",
  pm,
  rt: false,
  g: false,
  b: false,
});
const forest = card("Forest", "Basic Land — Forest", "", 0, "({T}: Add {G}.)", "G");
const tapland = card("Tapped Grove", "Land", "", 0, "This land enters tapped.\n{T}: Add {G}.", "G");
const bear = card("Grizzly Bears", "Creature — Bear", "{1}{G}", 2);
const ogre = card("Big Ogre", "Creature — Ogre", "{4}{G}", 5);
const rock = card("Mind Stone", "Artifact", "{2}", 2, "{T}: Add {C}.", "C");
const commander = card("Test Commander", "Legendary Creature — Elf", "{2}{G}", 3);

const deck = (lands: number): DeckEntry[] => [
  { qty: 1, card: commander },
  { qty: lands, card: forest },
  { qty: 99 - lands - 20, card: bear },
  { qty: 15, card: ogre },
  { qty: 5, card: rock },
];

describe("card model", () => {
  it("parses front-face costs, hybrid and phyrexian pips", () => {
    expect(parseCost("{2}{G}{G}")).toEqual({ generic: 2, pips: ["G", "G"] });
    expect(parseCost("{X}{G/U}{B/P}")).toEqual({ generic: 1, pips: ["GU"] });
    expect(parseCost("{1}{R} // {1}{U}")).toEqual({ generic: 1, pips: ["R"] });
  });

  it("knows lands that always enter tapped", () => {
    expect(entersTapped("This land enters tapped.")).toBe(true);
    expect(
      entersTapped("This land enters tapped unless you control two or fewer other lands."),
    ).toBe(false);
    expect(
      entersTapped("As this land enters, you may pay 2 life. If you don't, it enters tapped."),
    ).toBe(false);
  });

  it("keeps the commander out of the library and classifies mana", () => {
    const { library, commanders } = buildSimDeck(deck(36), ["Test Commander"], "G");
    expect(library).toHaveLength(99);
    expect(commanders.map((c) => c.name)).toEqual(["Test Commander"]);
    expect(library.find((c) => c.name === "Mind Stone")?.kind).toBe("source");
    expect(library.find((c) => c.name === "Forest")?.kind).toBe("land");
  });
});

describe("keep rule and payment", () => {
  const sim = (kind: SimCard["kind"], generic = 0): SimCard =>
    withMasks({
      name: kind,
      kind,
      generic,
      pips: [],
      produces: kind === "spell" ? "" : "G",
      output: kind === "spell" ? 0 : 1,
      tapped: false,
      creature: false,
      tutor: false,
      isCommander: false,
    });
  const hand = (lands: number, extra: SimCard[] = []) => [
    ...Array.from({ length: lands }, () => sim("land")),
    ...extra,
    ...Array.from({ length: 7 - lands - extra.length }, () => sim("spell", 4)),
  ];

  it("keeps 3-5 landers, cheap-mana 2-landers and fast-mana 1-landers on seven", () => {
    expect(isKeepable(hand(3), 7)).toBe(true);
    expect(isKeepable(hand(6), 7)).toBe(false);
    expect(isKeepable(hand(2), 7)).toBe(false);
    expect(isKeepable(hand(2, [sim("source", 2)]), 7)).toBe(true);
    expect(isKeepable(hand(1, [sim("source", 1), sim("oneShot", 0)]), 7)).toBe(true);
    expect(isKeepable(hand(1), 6)).toBe(false);
    expect(isKeepable(hand(0), 4)).toBe(true);
  });

  it("bottoms excess lands, then the dearest spells", () => {
    const h = [...hand(6)];
    expect([...chooseBottom(h, 2)].sort()).toEqual([4, 5]);
    const mixed = [
      sim("land"),
      sim("land"),
      sim("land"),
      sim("source", 1),
      sim("spell", 6),
      sim("spell", 2),
      sim("spell", 3),
    ];
    expect([...chooseBottom(mixed, 1)]).toEqual([4]);
  });

  it("pays coloured pips from the narrowest source first", () => {
    const m = colorMask;
    const units = [m("G"), m("WUBRG"), m("C")];
    expect(pay(units, { generic: 1, pipMasks: [m("G"), m("W")] })).toBe(true);
    expect(units).toEqual([]);
    expect(pay([m("G"), m("G")], { generic: 0, pipMasks: [m("U")] })).toBe(false);
    // The narrow source pays the narrow pip, leaving the flexible one for the hybrid.
    const left = [m("WUBRG"), m("G")];
    expect(pay(left, { generic: 0, pipMasks: [m("G")] })).toBe(true);
    expect(left).toEqual([m("WUBRG")]);
  });
});

describe("simulation", () => {
  it("is deterministic and shuffles only what it is asked to", () => {
    const a = shuffled([1, 2, 3, 4, 5, 6], makeRng(7));
    expect(shuffled([1, 2, 3, 4, 5, 6], makeRng(7))).toEqual(a);
    expect([...a].sort()).toEqual([1, 2, 3, 4, 5, 6]);
    const first = simulateOpeningHands(deck(36), ["Test Commander"], "G", 300);
    expect(simulateOpeningHands(deck(36), ["Test Commander"], "G", 300)).toEqual(first);
  });

  it("starts more reliably and floods more with more lands", () => {
    const low = simulateOpeningHands(deck(30), ["Test Commander"], "G", 1000);
    const high = simulateOpeningHands(deck(40), ["Test Commander"], "G", 1000);
    expect(low && high).toBeTruthy();
    expect(high!.functionalStart).toBeGreaterThan(low!.functionalStart);
    expect(high!.manaStallTurn3).toBeLessThan(low!.manaStallTurn3);
    expect(high!.flood).toBeGreaterThan(low!.flood);
    expect(high!.commanderByTurn4).toBeGreaterThan(0.5);
  });

  it("counts tapped lands as slower", () => {
    const tapped = deck(36).map((e) => (e.card === forest ? { ...e, card: tapland } : e));
    const fast = simulateOpeningHands(deck(36), ["Test Commander"], "G", 1000)!;
    const slow = simulateOpeningHands(tapped, ["Test Commander"], "G", 1000)!;
    expect(slow.manaStallTurn3).toBeGreaterThan(fast.manaStallTurn3);
    expect(slow.spentTurns1to4.mean).toBeLessThan(fast.spentTurns1to4.mean);
  });

  it("refuses decks too small to simulate", () => {
    expect(simulateOpeningHands([{ qty: 20, card: forest }], [], "G")).toBeNull();
  });
});
