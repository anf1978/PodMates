// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { buildLookupIndexes } from "../../cards/lookup";
import type { CardRecord } from "../../cards/tuple";
import { exactFinder, readForm } from "./preview";

const card = (n: string, t: string, m = 0, ci = "") => ({ n, t, m, ci }) as CardRecord;
const find = exactFinder(
  buildLookupIndexes([
    card("Tymna the Weaver", "Legendary Creature", 3, "WB"),
    card("Kraum, Ludevic's Opus", "Legendary Creature", 5, "UR"),
    card("Fire // Ice", "Instant // Instant", 2, "UR"),
    card("Forest", "Basic Land — Forest", 0, "G"),
    card("Emrakul", "Legendary Creature", 15),
  ]),
);

describe("readForm", () => {
  it("counts copies, lands and the curve, and adds a commander the list leaves out", () => {
    const reading = readForm(
      "90 Forest\n7 Fire / Ice\n1 Emrakul\n1 Not A Card",
      "Tymna the Weaver",
      find,
    );
    expect(reading).toMatchObject({ copies: 100, lands: 90, curve: [0, 0, 7, 0, 0, 0, 0, 1] });
  });
  it("does not count a listed commander twice, and reads it from the Commander section", () => {
    const reading = readForm("Commander:\n1 Tymna the Weaver\nDeck:\n99 Forest", "", find);
    expect(reading.copies).toBe(100);
    expect(reading.commanders.map((c) => c.n)).toEqual(["Tymna the Weaver"]);
  });
  it("finds both partners, and never guesses at a half-typed name", () => {
    expect(readForm("", "Tymna the Weaver / Kraum, Ludevic's Opus", find).commanders).toHaveLength(
      2,
    );
    expect(readForm("", "Tymna the W", find)).toMatchObject({ commanders: [], copies: 0 });
  });
  it("knows a commander typed with a phone's curly apostrophe", () => {
    const reading = readForm("99 Forest", "Kraum, Ludevic’s Opus", find);
    expect(reading.commanders.map((c) => c.n)).toEqual(["Kraum, Ludevic's Opus"]);
  });
  it("guesses by colours only when nothing names the commander, and says which it was", () => {
    const list = "1 Tymna the Weaver\n1 Fire // Ice\n1 Kraum, Ludevic's Opus";
    expect(readForm(list, "", find)).toMatchObject({ source: "guess", copies: 3 });
    expect(readForm(list, "Tymna the Weaver", find).source).toBe("field");
    expect(readForm("Commander:\n1 Tymna the Weaver\nDeck:\n1 Forest", "", find).source).toBe(
      "list",
    );
    expect(readForm("99 Forest", "", find)).toMatchObject({ source: null, commanders: [] });
  });
});
