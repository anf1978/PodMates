// Spellbook rows that are not the whole combo (change 096) are neither matched nor shown as one card away.
import { describe, expect, it } from "vitest";
import { SPELLBOOK_INCOMPLETE } from "../../src/data/combos.ts";
import { createHarness } from "./harness.ts";

const harness = createHarness();
const analyse = (cards: string[]) =>
  harness.analyzeSample({
    key: "test",
    commander: "Kinnan, Bonder Prodigy",
    decklist: [
      "1 Kinnan, Bonder Prodigy",
      ...cards.map((n) => "1 " + n),
      "30 Island",
      "30 Forest",
    ].join("\n"),
  }).analysis;

describe("incomplete Spellbook rows (096)", () => {
  it("lists only rows that are in the snapshot", () => {
    const names = new Set(harness.context.spellbook!.snap.n);
    for (const row of SPELLBOOK_INCOMPLETE) for (const n of row) expect(names).toContain(n);
  });
  it("Mox Amber + Hullbreaker Horror is not a combo on its own", () => {
    const a = analyse(["Mox Amber", "Hullbreaker Horror"]);
    expect(a.detectedComboDetails.filter((d) => d.matchedNames.includes("Mox Amber"))).toEqual([]);
  });
  it("nor is Mox Amber suggested as the missing piece for Hullbreaker Horror", () => {
    const a = analyse(["Hullbreaker Horror"]);
    expect(JSON.stringify(a.comboNear)).not.toContain("Mox Amber");
  });
});
