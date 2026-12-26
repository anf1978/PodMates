// What the simulator reads from card text (129), by the wording printed on real cards.
import { describe, expect, it } from "vitest";
import type { CardRecord } from "../../cards/tuple.ts";
import { classifyCard } from "../classify.ts";
import { readPowers } from "./powers.ts";

const powers = (t: string, o: string) => {
  const card = { n: "Test", t, o, m: 3, c: "{3}", ci: "" } as CardRecord;
  return readPowers(card, classifyCard(card));
};

describe("readPowers", () => {
  it("tells what happens once from what happens every turn", () => {
    const once = powers("Creature", "When this creature enters, each opponent loses 2 life.");
    expect([once.arrive.damage, once.eachTurn.damage]).toEqual([2, 0]);
    const always = powers("Enchantment", "Whenever a creature dies, each opponent loses 1 life.");
    expect([always.arrive.damage, always.eachTurn.damage]).toEqual([0, 1]);
    const landfall = powers(
      "Creature",
      "Landfall — Whenever a land you control enters, target player mills three cards.",
    );
    expect(landfall.eachTurn.mill).toBe(3);
  });

  it("keeps a trigger's second sentence with the trigger", () => {
    const p = powers(
      "Creature",
      "At the beginning of your upkeep, you may pay {1}. If you do, draw a card.",
    );
    expect(p.eachTurn.draw).toBe(1);
  });

  it("reads tokens, counters and team bonuses", () => {
    const tokens = powers(
      "Enchantment",
      "At the beginning of your upkeep, create a 1/1 black Faerie Rogue creature token with flying.",
    ).eachTurn;
    expect([tokens.tokens, tokens.tokenPower, tokens.tokenEvasive]).toEqual([1, 1, true]);
    expect(powers("Creature", "Other Elves you control get +1/+1.").team).toBe(1);
    expect(
      powers("Enchantment", "Whenever a creature enters, put a +1/+1 counter on each creature.")
        .teamGrow,
    ).toBe(1);
    expect(powers("Creature", "This creature enters with X +1/+1 counters on it.").counters).toBe(
      "x",
    );
  });

  it("reads one-turn team pumps, not activated ones", () => {
    const hoof = powers(
      "Creature",
      "Haste\nWhen this creature enters, creatures you control gain trample and get +X/+X until end of turn, where X is the number of creatures you control.",
    );
    expect([hoof.surge, hoof.surgeEvasive, hoof.team]).toEqual(["count", true, 0]);
    const activated = powers("Land", "{5}{W}: Creatures you control get +1/+1 until end of turn.");
    expect([activated.surge, activated.team]).toEqual([0, 0]);
  });

  it("reads Equipment and Auras, but not Auras that hold a creature back", () => {
    expect(
      powers("Artifact — Equipment", "Equipped creature gets +2/+2 and has trample.\nEquip {2}")
        .attach,
    ).toEqual({ power: 2, evasive: true, doubles: false, equip: 2, aura: false });
    expect(
      powers("Enchantment — Aura", "Enchant creature\nEnchanted creature can't attack or block.")
        .attach,
    ).toBeNull();
  });

  it("reads poison, extra turns and extra combats", () => {
    expect(powers("Creature", "Flying, infect").infect).toBe(true);
    expect(powers("Sorcery", "Take an extra turn after this one.").extraTurn).toBe(true);
    expect(
      powers("Sorcery", "After this main phase, there is an additional combat phase.").extraCombat,
    ).toBe(true);
  });
});
