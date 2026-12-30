// The Spellbook template report : fill-in pieces and setup notes, from a tiny fixture export.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { addVariant, emptyReport, formatReport } from "./template-report.mjs";

const card = (name) => ({ card: { name } });
const zeroCost = { template: { id: 7, name: "Zero-cost spell", scryfallQuery: "mv=0 -t:land" } };
const variants = [
  {
    status: "OK",
    uses: [card("Mox Amber"), card("Hullbreaker Horror")],
    requires: [zeroCost],
    produces: [{ feature: { name: "Infinite colored mana" } }],
    popularity: 40,
  },
  {
    status: "OK",
    uses: [card("Thassa's Oracle"), card("Demonic Consultation")],
    produces: [{ feature: { name: "Win the game" } }],
    notablePrerequisites: "Your library has\n fewer cards than your devotion to blue.",
    popularity: 900,
  },
  {
    status: "OK",
    uses: [card("A"), card("B")],
    requires: [zeroCost],
    produces: [{ feature: { name: "Infinite ETB" } }],
    popularity: 1,
  },
];

describe("Spellbook template report", () => {
  it("counts templates by the win-or-warp combos that need them and keeps setup notes", () => {
    const report = emptyReport();
    variants.forEach((v) => addVariant(report, v));
    expect(report.withTemplates).toBe(2);
    expect(report.templatesWinOrWarp).toBe(1);
    expect(report.templates.get("7")).toEqual({
      name: "Zero-cost spell",
      query: "mv=0 -t:land",
      combos: 2,
      winOrWarp: 1,
      popularity: 41,
      examples: ["Mox Amber + Hullbreaker Horror -> Infinite colored mana"],
    });
    expect(report.notes).toEqual([
      {
        pop: 900,
        cards: ["Thassa's Oracle", "Demonic Consultation"],
        text: "Your library has fewer cards than your devotion to blue.",
      },
    ]);
    const text = formatReport(report);
    expect(text).toContain(
      "1\t2\t41\tZero-cost spell\tmv=0 -t:land\tMox Amber + Hullbreaker Horror",
    );
    expect(text).toContain("900\tThassa's Oracle + Demonic Consultation\tYour library has");
  });

  it("is written by the snapshot build next to its stats", () => {
    const dir = mkdtempSync(join(tmpdir(), "sb-"));
    writeFileSync(
      join(dir, "variants.json"),
      JSON.stringify({ timestamp: "t", version: "v", variants }),
    );
    execFileSync(
      process.execPath,
      [
        fileURLToPath(new URL("./spellbook-snapshot.mjs", import.meta.url)),
        join(dir, "variants.json"),
        join(dir, "out"),
      ],
      { stdio: "pipe" },
    );
    const text = readFileSync(join(dir, "out", "spellbook-templates.txt"), "utf8");
    expect(text).toContain("Zero-cost spell");
    expect(readFileSync(join(dir, "out", "spellbook-stats.txt"), "utf8")).toContain(
      "KEPT 3 (2 with fill-in pieces, 1 distinct)",
    );
  });
});
