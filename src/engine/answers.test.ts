import { describe, expect, it } from "vitest";
import type { CardRecord } from "../cards/tuple.ts";
import { cardAnswers, drawChance, readAnswers } from "./answers.ts";

const card = (n: string, o: string, t = "Instant") => ({ n, o, t, m: 2, ci: "" }) as CardRecord;
const answers = (o: string, t?: string) => cardAnswers(card("Test", o, t)).join(" ");

describe("cardAnswers", () => {
  it.each([
    ["Exile target creature. Its controller gains life equal to its power.", "creature"],
    [
      "Destroy target nonland permanent an opponent controls.",
      "creature artifact enchantment planeswalker",
    ],
    ["Exile target noncreature permanent.", "artifact enchantment planeswalker"],
    [
      "Destroy target artifact, enchantment, or creature with flying.",
      "creature artifact enchantment",
    ],
    ["Test deals 3 damage to any target.", "creature planeswalker"],
    ["All creatures get -X/-X until end of turn.", "creature board"],
    [
      "Return target nonland permanent you don't control to its owner's hand.\nOverload {6}{U}",
      "creature board artifact enchantment planeswalker",
    ],
    ["Each opponent sacrifices a creature of their choice.", "creature"],
    ["When this land enters, exile target player's graveyard.", "graveyard"],
    ["If a card would be put into a graveyard from anywhere, exile it instead.", "graveyard"],
    ["Counter target noncreature spell.", "stack"],
    ["You may choose new targets for target spell or ability.", "stack"],
  ])("reads %s", (text, kinds) => {
    expect(answers(text)).toBe(kinds);
  });

  it.each([
    "Exile target creature you control, then return it to the battlefield under its owner's control.",
    "Return target creature card from your graveyard to the battlefield.",
    "Put a +1/+1 counter on each creature you control.",
    "Target creature gets -3/-0 until end of turn.",
    "Exile target instant or sorcery card from your graveyard.",
    "Creatures you control gain hexproof and indestructible until end of turn.",
  ])("does not count %s", (text) => {
    expect(answers(text)).toBe("");
  });

  it("counts an Aura that shuts its creature off", () => {
    expect(
      answers("Enchant creature\nEnchanted creature can't attack or block.", "Enchantment — Aura"),
    ).toBe("creature");
  });
});

describe("readAnswers", () => {
  const plain = { qty: 95, card: card("Plains", "", "Basic Land — Plains") };
  const row = (rows: ReturnType<typeof readAnswers>, kind: string) =>
    rows.find((r) => r.kind === kind)!;

  it("grades a gap, a few and enough answers, and leaves banned cards out", () => {
    const deck = [
      plain,
      { qty: 4, card: card("Kill", "Destroy target creature.") },
      { qty: 1, card: card("Smash", "Destroy target artifact.") },
      { qty: 1, card: { ...card("Banned", "Destroy target enchantment."), b: true } as CardRecord },
    ];
    const rows = readAnswers(deck, []);
    expect(row(rows, "creature")).toMatchObject({ count: 4, level: "covered", cards: ["Kill"] });
    expect(row(rows, "artifact").level).toBe("thin");
    expect(row(rows, "enchantment")).toMatchObject({ count: 0, chance: 0, level: "none" });
  });
  it("counts a commander that answers it as always there", () => {
    const boss = card("Boss", "{T}: Exile target card from a graveyard.", "Legendary Creature");
    const found = row(readAnswers([plain, { qty: 1, card: boss }], ["Boss"]), "graveyard");
    expect(found).toMatchObject({ count: 0, commander: "Boss", level: "covered" });
  });
  it("works out the chance of drawing one", () => {
    expect(drawChance(1, 99)).toBeCloseTo(15 / 99, 6);
    expect(drawChance(0, 99)).toBe(0);
    expect(drawChance(10, 10)).toBe(1);
  });
});
