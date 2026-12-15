import { afterEach, describe, expect, it } from "vitest";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { datasetEntry } from "../lib/dataset-manifest.mjs";
import { takePublishedCards } from "./take-published-db.mjs";

const dirs = [];
afterEach(() => dirs.splice(0).forEach((d) => rmSync(d, { recursive: true, force: true })));

function folders(rows = 1200, gc = ["Mana Vault"]) {
  const from = mkdtempSync(join(tmpdir(), "published-"));
  const to = mkdtempSync(join(tmpdir(), "public-data-"));
  dirs.push(from, to);
  const cards = Array.from({ length: rows }, (_, i) => [`Card ${i}`, "Artifact", "", "{1}", "", 1]);
  const contents = JSON.stringify(
    gzipSync(JSON.stringify({ cards, gc, banned: [] })).toString("base64"),
  );
  const entry = datasetEntry(contents, "Scryfall Oracle Cards", "2026-12-14T23:45:44.509Z");
  writeFileSync(join(from, "cards.json"), contents);
  writeFileSync(join(from, "manifest.json"), JSON.stringify({ files: { "cards.json": entry } }));
  const other = { version: "x", generatedAt: "2026-01-01", sha256: "x", bytes: 1, source: "kept" };
  writeFileSync(join(to, "cards.json"), '"old"');
  writeFileSync(
    join(to, "manifest.json"),
    JSON.stringify({ files: { "cards.json": {}, "tags.json": other } }),
  );
  return { from, to, contents, entry, other };
}

describe("takePublishedCards", () => {
  it("copies the published card database byte for byte with its manifest entry", () => {
    const { from, to, contents, entry, other } = folders();
    expect(takePublishedCards(from, to)).toEqual({
      cards: 1200,
      gameChangers: 1,
      version: entry.version,
    });
    expect(readFileSync(join(to, "cards.json"), "utf8")).toBe(contents);
    const manifest = JSON.parse(readFileSync(join(to, "manifest.json"), "utf8"));
    expect(manifest.files["cards.json"]).toEqual(entry);
    expect(manifest.files["tags.json"]).toEqual(other);
  });

  it("writes nothing when the file does not match its manifest", () => {
    const { from, to } = folders();
    writeFileSync(join(from, "cards.json"), '"tampered"');
    expect(() => takePublishedCards(from, to)).toThrow(/does not match/);
    expect(readFileSync(join(to, "cards.json"), "utf8")).toBe('"old"');
  });

  it("writes nothing for a database that is not a full one", () => {
    const { from, to } = folders(10);
    expect(() => takePublishedCards(from, to)).toThrow(/full card database/);
    expect(readFileSync(join(to, "cards.json"), "utf8")).toBe('"old"');
  });
});
