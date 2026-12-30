import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { randomBytes } from "node:crypto";
import { expect, it } from "vitest";

it("gates code, the first load and the ready-to-chart data, and rejects missing datasets (119)", () => {
  const root = mkdtempSync(join(tmpdir(), "podmates-budget-"));
  const run = () =>
    execFileSync(process.execPath, [resolve("scripts", "bundle-budget.mjs"), root], {
      encoding: "utf8",
      stdio: "pipe",
    });
  try {
    mkdirSync(join(root, "data"));
    mkdirSync(join(root, "fonts"));
    for (const name of [
      "manifest",
      "cards-core",
      "cards-text",
      "tags",
      "winrates",
      "SPELLBOOK_SNAPSHOT_B64",
      "REFERENCE_SCORES",
      "REFERENCE_TIERS",
      "STAPLES_BASELINE",
      "MANABASE_BASELINE",
    ]) {
      writeFileSync(join(root, "data", `${name}.json`), "{}");
    }
    writeFileSync(join(root, "index.html"), "<script>boot()</script>");
    expect(run()).toContain("first load");
    writeFileSync(join(root, "index.html"), randomBytes(800_000));
    expect(run).toThrow("Bundle budget exceeded");
    writeFileSync(join(root, "index.html"), "<script>boot()</script>");
    // The core counts against the 1.5 MB first load; the text only against the 3.5 MB total.
    writeFileSync(join(root, "data", "cards-text.json"), randomBytes(1_600_000));
    expect(run()).toContain("Ready to chart");
    writeFileSync(join(root, "data", "cards-core.json"), randomBytes(1_500_000));
    expect(run).toThrow("Bundle budget exceeded");
    writeFileSync(join(root, "data", "cards-core.json"), "{}");
    // Fonts are part of the first load, not of the code (164).
    writeFileSync(join(root, "fonts", "text.woff2"), randomBytes(1_500_000));
    expect(run).toThrow("Bundle budget exceeded");
    rmSync(join(root, "fonts", "text.woff2"));
    writeFileSync(join(root, "data", "cards-text.json"), randomBytes(3_500_000));
    expect(run).toThrow("Bundle budget exceeded");
    rmSync(join(root, "data", "cards-core.json"));
    expect(run).toThrow("ENOENT");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
