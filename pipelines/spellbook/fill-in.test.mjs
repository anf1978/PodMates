// Fill-in pieces (097): combos that need "a persist creature" are kept with the cards that fill it.
import { describe, expect, it } from "vitest";
import { encodeAppSnapshot, neededTemplates, validateAppSnapshot } from "./build-app-snapshot.mjs";
import { resolveTemplate, resolveTemplates } from "./resolve-templates.mjs";
import { compactSnapshot } from "./spellbook-compact.mjs";

// v1 rows: [cards, tag, popularity, manaValueNeeded, features, prerequisites, templates?]
const v1 = {
  v: 1,
  date: "d",
  src: "s",
  n: [
    "Blasting Station",
    "Phyrexian Altar",
    "Kitchen Finks",
    "Glen Elendra Archmage",
    "Altar Twin",
  ],
  f: ["Infinite colored mana", "Infinite creature ETB", "Infinite damage"],
  t: [
    { name: "Persist Creature", query: "keyword:persist t:creature" },
    { name: "Too Broad", query: "t:creature" },
  ],
  c: [
    [[1], "R", 100, 0, [0], 0, [0]], // Altar + a persist creature: infinite mana
    [[0], "R", 50, 0, [1], 0, [0]], // Station + a persist creature: value loop only, dropped
    [[1], "R", 10, 0, [2], 0, [1]], // its fill-in piece is too broad: dropped
    [[1, 4], "R", 9, 0, [2], 0, [0]], // extends a named combo below: dropped
    [[1, 4], "R", 30, 0, [2], 0], // a named two-card win
  ],
};
const resolutions = [{ names: ["Kitchen Finks", "Glen Elendra Archmage"] }, { names: null }];

describe("fill-in pieces in the app snapshot", () => {
  it("keeps win-or-warp rows whose fill-in pieces were looked up, with the cards that fill them", () => {
    const app = compactSnapshot(v1, resolutions);
    const named = (row) => row[0].map((i) => app.n[i]);
    expect(app.t).toEqual([
      ["Persist Creature", ["Kitchen Finks", "Glen Elendra Archmage"].map((n) => app.n.indexOf(n))],
    ]);
    const rows = app.c.map((row) => [
      named(row),
      app.o[row[2]],
      row[4] ? row[4].map((t) => app.t[t][0]) : null,
    ]);
    expect(rows).toEqual([
      [["Phyrexian Altar"], "Infinite colored mana", ["Persist Creature"]],
      [["Phyrexian Altar", "Altar Twin"], "Infinite damage", null],
    ]);
  });
  it("leaves fill-in rows out without looked-up cards, as before", () => {
    const app = compactSnapshot(v1);
    expect(app.t).toBeUndefined();
    expect(app.c.every((row) => row.length === 4)).toBe(true);
  });
  it("looks up only the pieces a win-or-warp combo needs", () => {
    expect([...neededTemplates(v1)].sort()).toEqual([0, 1]);
    expect([...neededTemplates({ ...v1, c: [v1.c[1]] })]).toEqual([]);
  });
  it("refuses a malformed snapshot and encodes a good one as a base64 string", () => {
    expect(() => validateAppSnapshot({ v: 2, n: [], o: [], c: [] })).toThrow(/only 0 combos/);
    const app = compactSnapshot(v1, resolutions);
    expect(() => validateAppSnapshot({ ...app, c: Array(30000).fill(app.c[0]) })).not.toThrow();
    expect(() =>
      validateAppSnapshot({ ...app, t: [["x", []]], c: Array(30000).fill(app.c[0]) }),
    ).toThrow(/without cards/);
    expect(JSON.parse(encodeAppSnapshot(app))).toMatch(/^[A-Za-z0-9+/=]+$/);
  });
});

describe("cards that fill a piece", () => {
  const card = (name, extra = {}) => ({
    object: "card",
    name,
    legalities: { commander: "legal" },
    ...extra,
  });
  const cards = [
    card("Kitchen Finks", { type_line: "Creature — Ouphe", keywords: ["Persist"] }),
    card("Glen Elendra Archmage", {
      type_line: "Creature — Faerie Wizard",
      keywords: ["Flying", "Persist"],
    }),
    card("Persistent Petitioners", { type_line: "Creature — Human Advisor", keywords: [] }),
  ];
  it("lists the cards a search matches, by name", () => {
    expect(resolveTemplate({ name: "P", query: "keyword:persist t:creature" }, cards)).toEqual({
      names: ["Glen Elendra Archmage", "Kitchen Finks"],
      total: 2,
    });
  });
  it("leaves out a broad search and one it cannot read, saying why", () => {
    expect(
      resolveTemplates(
        [
          { name: "B", query: "t:creature" },
          { name: "T", query: "otag:mana-dork" },
        ],
        cards,
        { maxCards: 2 },
      ),
    ).toEqual([
      { names: null, total: 3, reason: "too broad (3 cards)" },
      { names: null, total: 0, reason: "unsupported search: otag:" },
    ]);
  });
});
