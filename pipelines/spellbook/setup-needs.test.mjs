// Setup needs: "You have a way to gain life." in a combo's prerequisites, kept for the app to check.
import { describe, expect, it } from "vitest";
import { validateAppSnapshot } from "./build-app-snapshot.mjs";
import { setupNeeds } from "./setup-needs.mjs";
import { compactSnapshot } from "./spellbook-compact.mjs";

describe("setup needs from prerequisites", () => {
  it("reads every 'You have a way to …' sentence, once each", () => {
    expect(
      setupNeeds({
        notablePrerequisites:
          "Curiosity attached to Niv-Mizzet. You have a way to draw a card. Your library is\n greater than opponent life total. You have a way to Draw a card.",
        easyPrerequisites: "You have a way to gain life.",
      }),
    ).toEqual(["gain life", "draw a card"]);
  });
  it("keeps nothing from board-state prerequisites", () => {
    expect(
      setupNeeds({ notablePrerequisites: "Walking Ballista has two +1/+1 counters." }),
    ).toEqual([]);
    expect(setupNeeds({})).toEqual([]);
  });
});

describe("setup needs in the app snapshot", () => {
  // v1 rows: [cards, tag, popularity, manaValueNeeded, features, prerequisites, templates | null, needs?]
  const v1 = {
    v: 1,
    date: "d",
    src: "s",
    n: ["Sanguine Bond", "Exquisite Blood", "Niv-Mizzet, Parun", "Curiosity"],
    f: ["Infinite lifeloss", "Near-infinite damage"],
    t: [],
    s: ["draw a card", "gain life"],
    c: [
      [[0, 1], "R", 900, 0, [0], 1, null, [1]],
      [[2, 3], "R", 800, 0, [1], 1, null, [0]],
      [[2, 3], "R", 10, 0, [1], 0], // the same cards with no need: preferred
    ],
  };
  it("keeps each row's needs and prefers a variant without them", () => {
    const app = compactSnapshot(v1);
    expect(app.q).toEqual(["gain life"]);
    const rows = app.c.map((row) => [row[0].map((i) => app.n[i]), row[4], row[5]]);
    expect(rows).toEqual([
      [["Sanguine Bond", "Exquisite Blood"], null, [0]],
      [["Niv-Mizzet, Parun", "Curiosity"], undefined, undefined],
    ]);
  });
  it("refuses a need index out of range", () => {
    const app = compactSnapshot(v1);
    const bad = { ...app, c: Array.from({ length: 30000 }, () => [[0, 1], 6, 0, 1, null, [5]]) };
    expect(() => validateAppSnapshot(bad)).toThrow(/setup need/);
  });
});
