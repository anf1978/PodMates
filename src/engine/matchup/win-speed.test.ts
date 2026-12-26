// Win speed (129): the simulated race, and what it is worth to Speed.
import { describe, expect, it } from "vitest";
import type { CardRecord } from "../../cards/tuple.ts";
import { winSpeedPoints } from "../axes/speed.ts";
import { buildMatchDeck } from "./cards.ts";
import { measureWinSpeed } from "./win-speed.ts";

const card = (n: string, t: string, c: string, m: number, o = "", pt = "") =>
  ({ n, t, c, m, o, ci: "G", pm: /Land/.test(t) ? "G" : "", pw: pt, tg: pt }) as CardRecord;
const forest = card("Forest", "Basic Land — Forest", "", 0, "({T}: Add {G}.)");
const bear = card("Bear", "Creature — Bear", "{1}{G}", 2, "", "2");
const deckOf = (extra: CardRecord, commander: CardRecord, qty = 30) =>
  buildMatchDeck(
    "Test",
    [
      { qty: 1, card: commander },
      { qty: 37, card: forest },
      { qty, card: extra },
      { qty: 62 - qty, card: bear },
    ],
    [commander.n],
    "G",
    [],
  );
const plain = card("Chief", "Legendary Creature — Elf", "{2}{G}", 3, "", "3");
const turn = (extra: CardRecord, commander = plain) =>
  measureWinSpeed(deckOf(extra, commander))!.turn;

describe("measureWinSpeed", () => {
  it("gives the same answer every time and none for a deck too small to play", () => {
    const deck = deckOf(bear, plain);
    expect(measureWinSpeed(deck)).toEqual(measureWinSpeed(deck));
    expect(measureWinSpeed({ ...deck, library: deck.library.slice(0, 20) })).toBeNull();
  });

  it("is faster with Equipment, and with a commander that does something every turn", () => {
    const blank = card("Blank", "Artifact", "{2}", 2);
    const sword = card(
      "Sword",
      "Artifact — Equipment",
      "{2}",
      2,
      "Equipped creature gets +4/+4 and has trample.\nEquip {1}",
    );
    expect(turn(sword)).toBeLessThan(turn(blank));
    const maker = card(
      "Maker",
      "Legendary Creature — Elf",
      "{2}{G}",
      3,
      "At the beginning of your upkeep, create two 2/2 green Bear creature tokens.",
      "3",
    );
    expect(turn(blank, maker)).toBeLessThan(turn(blank));
  });

  it("wins with 21 commander damage or 10 poison before 40 life is gone", () => {
    const blank = card("Blank", "Artifact", "{2}", 2);
    const infect = card("Blighted", "Legendary Creature — Elf", "{2}{G}", 3, "Infect", "3");
    expect(turn(blank, infect)).toBeLessThan(turn(blank));
  });

  it("says nothing about a deck that cannot win", () => {
    const blank = card("Blank", "Artifact", "{2}", 2);
    const deck = deckOf(blank, card("Pacifist", "Legendary Creature", "{2}{G}", 3, "", "0"), 62);
    expect(measureWinSpeed(deck)).toBeNull();
  });
});

describe("winSpeedPoints", () => {
  it("is half a point a turn around a typical precon, from -1.2 to +1.5, and neutral when unknown", () => {
    expect(winSpeedPoints(8.5)).toBe(0);
    expect(winSpeedPoints(7.5)).toBeCloseTo(0.5);
    expect(winSpeedPoints(9.5)).toBeCloseTo(-0.5);
    expect(winSpeedPoints(2)).toBe(1.5);
    expect(winSpeedPoints(15)).toBe(-1.2);
    expect(winSpeedPoints(null)).toBe(0);
  });
});
