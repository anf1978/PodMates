import { describe, expect, it } from "vitest";
import type { CardRecord } from "../cards/tuple.ts";
import { completeCommanderPair } from "./partner-pair.ts";

const card = (n: string, ci: string, o = "", t = "Legendary Creature — Human") => ({
  qty: 1,
  card: { n, ci, o, t, m: 2 } as CardRecord,
});
const frodo = card("Frodo", "BW", "Partner with Sam\nVigilance");
const sam = card("Sam", "GW", "Partner with Frodo (When this creature enters, …)\nFood.");
const green = card("Growth", "G", "", "Sorcery");
const companion = (n: string, ci = "W") =>
  card(n, ci, "Doctor's companion (You can have two commanders if the other is the Doctor.)");
const doctor = card("The Doctor", "GU", "", "Legendary Creature — Time Lord Doctor");
const white = card("Swords", "W", "", "Instant");

describe("completeCommanderPair", () => {
  it("adds a named partner when the deck's colours need it", () => {
    expect(completeCommanderPair(["Frodo"], [green, sam, frodo])).toEqual(["Frodo", "Sam"]);
  });
  it("leaves a deck alone when every card fits the named commander", () => {
    const plains = card("Swords", "W", "", "Instant");
    const inColour = card("Sam", "W", "Partner with Frodo");
    expect(completeCommanderPair(["Frodo"], [frodo, inColour, plains])).toEqual(["Frodo"]);
  });
  it("leaves it alone when the partner would not cover every colour", () => {
    const red = card("Bolt", "R", "", "Instant");
    expect(completeCommanderPair(["Frodo"], [frodo, sam, green, red])).toEqual(["Frodo"]);
  });
  it("picks among several companions only when the list opens with the pair", () => {
    const [sarah, jo] = [companion("Sarah"), companion("Jo")];
    expect(completeCommanderPair(["The Doctor"], [doctor, sarah, jo, white])).toEqual([
      "The Doctor",
      "Sarah",
    ]);
    expect(completeCommanderPair(["The Doctor"], [sarah, doctor, jo, white])).toEqual([
      "The Doctor",
    ]);
  });
  it("matches partner keywords by kind", () => {
    const plain = card("Tymna", "BW", "Lifelink\nPartner (You can have two commanders…)");
    const other = card("Kraum", "RU", "Flying, haste\nPartner");
    const special = card("Kraum", "RU", "Partner—Survivors");
    const blue = card("Ponder", "U", "", "Sorcery");
    expect(completeCommanderPair(["Tymna"], [plain, blue, other])).toEqual(["Tymna", "Kraum"]);
    expect(completeCommanderPair(["Tymna"], [plain, blue, special])).toEqual(["Tymna"]);
    expect(completeCommanderPair(["Tymna"], [plain, blue, sam])).toEqual(["Tymna"]);
  });
  it("pairs a Background", () => {
    const chooser = card("Faldorn", "GR", "Choose a Background (You can have a Background…)");
    const background = card("Haunted One", "B", "", "Legendary Enchantment — Background");
    const black = card("Duress", "B", "", "Sorcery");
    expect(completeCommanderPair(["Faldorn"], [chooser, background, black])).toEqual([
      "Faldorn",
      "Haunted One",
    ]);
  });
  it("keeps a full pair and an unknown commander as typed", () => {
    expect(completeCommanderPair(["A", "B"], [frodo, sam])).toEqual(["A", "B"]);
    expect(completeCommanderPair(["Nobody"], [frodo, sam])).toEqual(["Nobody"]);
  });
});
