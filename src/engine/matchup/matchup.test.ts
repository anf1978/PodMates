import { describe, expect, it } from "vitest";
import type { CardRecord } from "../../cards/tuple.ts";
import type { ComboDetail, DeckEntry } from "../types.ts";
import { resolveCombat, chooseAttackers } from "./combat.ts";
import type { Creature } from "./combat.ts";
import { buildMatchDeck, createMatchupRun, simulateMatchup, statOf, winCombos } from "./index.ts";

const card = (
  n: string,
  t: string,
  c: string,
  m: number,
  o = "",
  extra: Partial<CardRecord> = {},
) =>
  ({
    n,
    t,
    c,
    m,
    o,
    ci: "G",
    p: "",
    r: "common",
    pm: "",
    rt: false,
    g: false,
    b: false,
    ...extra,
  }) as CardRecord;
const forest = card("Forest", "Basic Land — Forest", "", 0, "({T}: Add {G}.)", { pm: "G" });
const bear = card("Grizzly Bears", "Creature — Bear", "{1}{G}", 2, "", { pw: "2", tg: "2" });
const giant = card("Big Giant", "Creature — Giant", "{3}{G}{G}", 5, "", { pw: "6", tg: "6" });
const elf = card("Test Commander", "Legendary Creature — Elf", "{2}{G}", 3, "", {
  pw: "3",
  tg: "3",
});
const pieceA = card("Combo Piece A", "Artifact", "{2}", 2, "Does something.");
const pieceB = card("Combo Piece B", "Enchantment", "{1}{G}", 2, "Does something else.");

const deckOf = (spells: DeckEntry[]): DeckEntry[] => {
  const used = spells.reduce((s, e) => s + e.qty, 0);
  return [
    { qty: 1, card: elf },
    { qty: 37, card: forest },
    ...spells,
    { qty: 62 - used, card: bear },
  ];
};
const build = (name: string, entries: DeckEntry[], combos: ComboDetail[] = []) =>
  buildMatchDeck(name, entries, ["Test Commander"], "G", combos);
const combo = (cards: string[], extra: Partial<ComboDetail> = {}): ComboDetail => ({
  cards,
  outcome: "win",
  infinite: false,
  bracketRelevant: true,
  winsAlone: true,
  commanderPiece: false,
  redundancy: 0,
  reliability: 1,
  totalCastCost: 4,
  pieceCosts: [2, 2],
  pieceCount: cards.length,
  matchedNames: cards,
  ...extra,
});

describe("card model", () => {
  it("reads printed stats and keeps only winning or infinite combos of up to four pieces", () => {
    expect(statOf("3")).toBe(3);
    expect(statOf("*")).toBe(2);
    expect(statOf("1+*")).toBe(2);
    expect(statOf("")).toBe(0);
    expect(
      winCombos([
        combo(["A", "B"]),
        combo(["B", "A"]),
        combo(["C", "D"], { winsAlone: false, infinite: true }),
        combo(["E", "F"], { winsAlone: false }),
        combo(["1", "2", "3", "4", "5"]),
      ]),
    ).toEqual([
      ["A", "B"],
      ["C", "D"],
    ]);
  });
});

describe("combat", () => {
  const c = (power: number, toughness: number, extra: Partial<Creature> = {}): Creature => ({
    card: {} as Creature["card"],
    power,
    toughness,
    evasive: false,
    doubleStrike: false,
    attached: 0,
    sick: false,
    tapped: false,
    isCommander: false,
    ...extra,
  });

  it("blocks to kill and survive, trades evenly, and lets evasion through", () => {
    const big = c(4, 4);
    const flyer = c(3, 1, { evasive: true });
    const wall = c(1, 5);
    const r = resolveCombat([big, flyer], [wall], 40);
    expect(r.damage).toBe(3);
    expect(r.attackerLosses).toEqual([]);
    expect(r.defenderLosses).toEqual([]);
    const trade = resolveCombat([c(2, 2)], [c(2, 2)], 40);
    expect(trade.attackerLosses).toHaveLength(1);
    expect(trade.defenderLosses).toHaveLength(1);
  });

  it("chump-blocks only to survive", () => {
    const small = c(1, 1);
    expect(resolveCombat([c(5, 5)], [small], 40).damage).toBe(5);
    expect(resolveCombat([c(5, 5)], [small], 5).damage).toBe(0);
  });

  it("holds back creatures that would die when behind on board", () => {
    const mine = [c(2, 2)];
    expect(chooseAttackers(mine, [c(6, 6)])).toEqual([]);
    expect(chooseAttackers([c(2, 2, { evasive: true })], [c(6, 6)])).toHaveLength(1);
    expect(chooseAttackers([c(2, 2, { sick: true })], [])).toEqual([]);
  });
});

describe("simulateMatchup", () => {
  const plain = build("Plain", deckOf([]));

  it("is deterministic and even in a mirror, with each side starting half the games", () => {
    const first = simulateMatchup(plain, plain, 200)!;
    expect(simulateMatchup(plain, plain, 200)).toEqual(first);
    expect(first.games).toBe(200);
    const [a, b] = first.sides;
    expect(Math.abs(a.winRate - b.winRate)).toBeLessThan(0.12);
    expect(a.winRate + b.winRate + first.unresolved).toBeCloseTo(1, 5);
  });

  it("favours bigger creatures", () => {
    const giants = build("Giants", deckOf([{ qty: 20, card: giant }]));
    const r = simulateMatchup(giants, plain, 200)!;
    expect(r.sides[0].winRate).toBeGreaterThan(r.sides[1].winRate);
    expect(r.sides[0].methods.combat).toBeGreaterThan(0.5);
  });

  it("wins by combo when the deck holds one, more often than the same cards without it", () => {
    const pieces: DeckEntry[] = [
      { qty: 8, card: pieceA },
      { qty: 8, card: pieceB },
    ];
    const withCombo = build("Combo", deckOf(pieces), [combo(["Combo Piece A", "Combo Piece B"])]);
    const without = build("No combo", deckOf(pieces));
    const r = simulateMatchup(withCombo, plain, 200)!;
    const base = simulateMatchup(without, plain, 200)!;
    expect(r.sides[0].methods.combo).toBeGreaterThan(0.5);
    expect(base.sides[0].methods.combo).toBe(0);
    expect(r.sides[0].winRate).toBeGreaterThan(base.sides[0].winRate + 0.15);
  });

  it("refuses decks too small to play", () => {
    const tiny = build("Tiny", [{ qty: 20, card: forest }]);
    expect(simulateMatchup(tiny, plain)).toBeNull();
  });
});

describe("createMatchupRun", () => {
  it("plays in steps to exactly the games and result of one simulateMatchup call", () => {
    const a = build("A", deckOf([{ qty: 10, card: giant }]));
    const b = build("B", deckOf([]));
    const run = createMatchupRun(a, b, 120)!;
    expect(run.total).toBe(120);
    run.step(50);
    expect(run.played).toBe(50);
    expect(run.result()).toBeNull();
    run.step(1000);
    expect(run.played).toBe(120);
    expect(run.result()).toEqual(simulateMatchup(a, b, 120));
  });
});
