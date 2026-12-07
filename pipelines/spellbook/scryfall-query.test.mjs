// The Scryfall search subset used for Spellbook's fill-in pieces (097), on hand-made card objects.
import { describe, expect, it } from "vitest";
import { compileQuery, UnsupportedQuery } from "./scryfall-query.mjs";

const card = (name, extra = {}) => ({ name, legalities: { commander: "legal" }, ...extra });
const CARDS = [
  card("Mox Opal", {
    type_line: "Legendary Artifact",
    mana_cost: "{0}",
    cmc: 0,
    colors: [],
    color_identity: [],
    oracle_text: "Metalcraft — {T}: Add one mana of any color.",
  }),
  card("Chromatic Star", {
    type_line: "Artifact",
    mana_cost: "{1}",
    cmc: 1,
    colors: [],
    color_identity: [],
    oracle_text:
      "{1}, {T}, Sacrifice Chromatic Star: Add one mana of any color.\nWhen Chromatic Star is put into a graveyard from the battlefield, draw a card.",
  }),
  card("Ornithopter", {
    type_line: "Artifact Creature — Thopter",
    mana_cost: "{0}",
    cmc: 0,
    power: "0",
    toughness: "2",
    colors: [],
    color_identity: [],
    keywords: ["Flying"],
  }),
  card("Memnite", {
    type_line: "Artifact Creature — Construct",
    mana_cost: "{0}",
    cmc: 0,
    power: "1",
    toughness: "1",
    colors: [],
    color_identity: [],
  }),
  card("Ancestral Vision", {
    type_line: "Sorcery",
    mana_cost: "",
    cmc: 0,
    colors: ["U"],
    color_identity: ["U"],
    keywords: ["Suspend"],
  }),
  card("Kitchen Finks", {
    type_line: "Creature — Ouphe",
    mana_cost: "{1}{G/W}{G/W}",
    cmc: 3,
    power: "3",
    toughness: "2",
    colors: ["G", "W"],
    color_identity: ["G", "W"],
    keywords: ["Persist"],
  }),
  card("Llanowar Elves", {
    type_line: "Creature — Elf Druid",
    mana_cost: "{G}",
    cmc: 1,
    power: "1",
    toughness: "1",
    colors: ["G"],
    color_identity: ["G"],
    oracle_text: "{T}: Add {G}.",
  }),
  card("Chalice of the Void", {
    type_line: "Artifact",
    mana_cost: "{X}{X}",
    cmc: 0,
    colors: [],
    color_identity: [],
  }),
  card("Delver of Secrets // Insectile Aberration", {
    type_line: "Creature — Human Wizard // Creature — Human Insect",
    layout: "transform",
    cmc: 1,
    colors: ["U"],
    color_identity: ["U"],
    card_faces: [
      {
        name: "Delver of Secrets",
        type_line: "Creature — Human Wizard",
        mana_cost: "{U}",
        power: "1",
        toughness: "1",
        oracle_text: "At the beginning of your upkeep, look at the top card of your library.",
      },
      {
        name: "Insectile Aberration",
        type_line: "Creature — Human Insect",
        mana_cost: "",
        power: "3",
        toughness: "2",
        oracle_text: "Flying",
      },
    ],
  }),
];
const matches = (query) => CARDS.filter(compileQuery(query)).map((c) => c.name);

describe("Scryfall search subset", () => {
  it("types, mana value, keywords and negation", () => {
    expect(matches("t:artifact mv=0 -t:creature")).toEqual(["Mox Opal", "Chalice of the Void"]);
    expect(matches("keyword:persist t:creature")).toEqual(["Kitchen Finks"]);
    expect(matches("kw:flying")).toEqual(["Ornithopter"]);
    expect(matches("t:creature mv<=1 -t:artifact")).toEqual([
      "Llanowar Elves",
      "Delver of Secrets // Insectile Aberration",
    ]);
  });
  it("or, parentheses and exact names", () => {
    expect(matches('t:creature (pow>=3 or !"Memnite")')).toEqual([
      "Memnite",
      "Kitchen Finks",
      "Delver of Secrets // Insectile Aberration",
    ]);
    expect(matches('t:artifact -!"Mox Opal" -(t:creature or mv>=1)')).toEqual([
      "Chalice of the Void",
    ]);
  });
  it("mana costs compare as Scryfall's do: m<{0} is a card with no mana cost at all", () => {
    expect(matches("mv=0 -m<{0}")).toEqual([
      "Mox Opal",
      "Ornithopter",
      "Memnite",
      "Chalice of the Void",
    ]);
    expect(matches("mana={X}{X}")).toEqual(["Chalice of the Void"]);
    expect(matches("t:creature mana:{G}")).toEqual(["Llanowar Elves"]);
  });
  it("rules text, with ~ for the card's own name and /regex/", () => {
    expect(matches('o:"sacrifice ~: add"')).toEqual(["Chromatic Star"]);
    expect(matches("o:/^\\{T\\}: Add \\{G\\}\\.$/")).toEqual(["Llanowar Elves"]);
    expect(matches("o:/add \\sm/")).toEqual(["Llanowar Elves"]);
  });
  it("colours and identity", () => {
    expect(matches("t:creature color=c")).toEqual(["Ornithopter", "Memnite"]);
    expect(matches("t:creature c:g")).toEqual(["Kitchen Finks", "Llanowar Elves"]);
    expect(matches("t:creature id:g")).toEqual(["Ornithopter", "Memnite", "Llanowar Elves"]);
    expect(matches("t:creature identity>=u")).toEqual([
      "Delver of Secrets // Insectile Aberration",
    ]);
  });
  it("double-faced cards match on either face", () => {
    expect(matches("t:insect")).toEqual(["Delver of Secrets // Insectile Aberration"]);
    expect(matches("is:tdfc")).toEqual(["Delver of Secrets // Insectile Aberration"]);
    expect(matches("t:creature tou>=2 -is:dfc")).toEqual(["Ornithopter", "Kitchen Finks"]);
  });
  it("refuses what it does not support rather than guessing", () => {
    for (const q of ["otag:mana-dork", "t:creature (mv=1", "art:squirrel", "o:/\\spt/", "c:m"])
      expect(() => compileQuery(q)).toThrow(UnsupportedQuery);
  });
  it("reads Spellbook's own searches", () => {
    for (const q of [
      "t:artifact (mv=0 or otag:potentially-free) (-t:creature or toughness>0) -m<{0}",
      "(t:creature mv=1 -mana:{X} -mana:{C}) or (t:creature mv=0 mana={X}) or (t:creature mv=0 toughness>=1 -t:land)",
      "o:/^cycling (\\{1\\}|\\sc)$/ t:land",
      'type:legendary power>=2 (identity>=u or otag:pair-commander) -!"Bebop, Skull & Crossbones"',
    ]) {
      try {
        compileQuery(q);
      } catch (error) {
        expect(error).toBeInstanceOf(UnsupportedQuery); // otag: is out of reach
        expect(q).toContain("otag:");
      }
    }
    expect(matches("t:artifact (mv=0) (-t:creature or toughness>0) -m<{0}")).toEqual([
      "Mox Opal",
      "Ornithopter",
      "Memnite",
      "Chalice of the Void",
    ]);
  });
});
