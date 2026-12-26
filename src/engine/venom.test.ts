// Which cards the wider Venom reach picks up (128), by the wording printed on real cards.
import { describe, expect, it } from "vitest";
import type { CardRecord } from "../cards/tuple.ts";
import { reachKind } from "./venom.ts";

const kind = (o: string, t = "Instant") => reachKind({ n: "Test", t, o, m: 2 } as CardRecord);

describe("reachKind", () => {
  it.each([
    ["Lightning Bolt deals 3 damage to any target.", "damage"],
    ["It deals 4 damage divided as you choose among any number of target creatures.", "damage"],
    ["Return target nonland permanent to its owner's hand.", "bounce"],
    ["Return all creatures to their owners' hands.", "bounce"],
    ["Whenever a creature you control dies, each opponent sacrifices a creature.", "sacrifice"],
    ["Gain control of target creature.", "theft"],
    ["Gain control of target noncreature spell.", "theft"],
    ["Gain control of target creature until end of turn. Untap it.", "borrow"],
    ["Goad all creatures you don't control.", "goad"],
    ["When this land enters, exile target player's graveyard.", "graveyard"],
  ])("%s", (text, expected) => {
    expect(kind(text)).toBe(expected);
  });

  it.each([
    "Each player gains control of all creatures they own.",
    "Return target creature you control to its owner's hand.",
    "Return target creature card from your graveyard to your hand.",
    "Sacrifice a creature: Draw a card.",
    "This spell deals 3 damage to each opponent.",
    "Investigate for each goaded creature you control.",
    "Draw two cards.",
  ])("not: %s", (text) => {
    expect(kind(text)).toBeNull();
  });
});
