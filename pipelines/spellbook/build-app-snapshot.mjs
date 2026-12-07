// Builds the app's Commander Spellbook data from the full snapshot:
//   node pipelines/spellbook/build-app-snapshot.mjs <spellbook-snapshot.json.gz> --bulk <scryfall-bulk>
//     [--report <file>]
// 1. finds in Scryfall's bulk card data the cards that fill each fill-in piece the kept combos need
//    (resolve-templates.mjs), 2. compacts the snapshot (spellbook-compact.mjs), 3. writes
//    public/data/SPELLBOOK_SNAPSHOT_B64.json and its manifest entry.
// Run by spellbook-snapshot-probe.yml after spellbook-snapshot.mjs; see pipelines/README.md.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { isMain } from "../lib/cli.mjs";
import { updateManifest } from "../lib/dataset-manifest.mjs";
import { compactSnapshot, gzipJson, WARP_RE, WIN_RE } from "./spellbook-compact.mjs";
import { readBulkCards, resolveTemplates } from "./resolve-templates.mjs";

/**
 * Indexes of the templates that some win-or-warp combo needs: only those are looked up.
 * @param {any} v1
 * @returns {Set<number>}
 */
export function neededTemplates(v1) {
  const strong = v1.f.map((/** @type {string} */ f) => WIN_RE.test(f) || WARP_RE.test(f));
  const needed = new Set();
  for (const row of v1.c) {
    const tpl = row[6];
    if (tpl && row[4].some((/** @type {number} */ i) => strong[i]))
      for (const t of tpl) needed.add(t);
  }
  return needed;
}

/**
 * The app snapshot as the published dataset: a JSON string of the gzipped, base64-encoded snapshot.
 * @param {any} app
 */
export function encodeAppSnapshot(app) {
  return JSON.stringify(gzipJson(app).toString("base64")) + "\n";
}

/**
 * Checks the compacted snapshot before it is published: malformed output must throw.
 * @param {any} app
 */
export function validateAppSnapshot(app) {
  if (app.v !== 2 || !Array.isArray(app.n) || !Array.isArray(app.o) || !Array.isArray(app.c))
    throw new Error("Spellbook app snapshot: wrong shape");
  if (app.c.length < 30000) throw new Error(`Spellbook app snapshot: only ${app.c.length} combos`);
  const templates = app.t || [];
  for (const row of app.c) {
    if (!row[0].every((/** @type {number} */ i) => typeof app.n[i] === "string"))
      throw new Error("Spellbook app snapshot: card index out of range");
    if (
      row[4] &&
      !row[4].every((/** @type {number} */ i) => templates[i] && templates[i][1].length)
    )
      throw new Error("Spellbook app snapshot: fill-in piece without cards");
    if (row[5] && !row[5].every((/** @type {number} */ i) => typeof (app.q || [])[i] === "string"))
      throw new Error("Spellbook app snapshot: setup need index out of range");
  }
}

async function main() {
  const [input] = process.argv.slice(2);
  const bulkAt = process.argv.indexOf("--bulk");
  if (!input || bulkAt < 0)
    throw new Error(
      "usage: build-app-snapshot.mjs <spellbook-snapshot.json.gz> --bulk <scryfall-bulk> [--report <file>]",
    );
  const reportAt = process.argv.indexOf("--report");
  const cards = readBulkCards(process.argv[bulkAt + 1]);
  const v1 = JSON.parse(gunzipSync(readFileSync(input)).toString("utf8"));
  const needed = neededTemplates(v1);
  const lines = [
    `fill-in pieces needed by win-or-warp combos: ${needed.size} of ${(v1.t || []).length}`,
  ];
  const order = [...needed].sort((a, b) => a - b);
  const found = resolveTemplates(
    order.map((i) => v1.t[i]),
    cards,
    { log: (line) => lines.push(line) },
  );
  lines.splice(
    1,
    0,
    `checkable: ${found.filter((r) => r.names && r.names.length).length}; Commander-legal cards searched: ${cards.length}`,
  );
  /** @type {({ names: string[] | null } | undefined)[]} */
  const resolutions = [];
  order.forEach((t, k) => (resolutions[t] = found[k]));
  const app = compactSnapshot(v1, resolutions);
  validateAppSnapshot(app);
  const dataDir = fileURLToPath(new URL("../../public/data/", import.meta.url));
  const text = encodeAppSnapshot(app);
  writeFileSync(`${dataDir}SPELLBOOK_SNAPSHOT_B64.json`, text);
  updateManifest(
    dataDir,
    ["SPELLBOOK_SNAPSHOT_B64"],
    "Commander Spellbook export (spellbook-snapshot-probe.yml)",
  );
  const withTemplates = app.c.filter((/** @type {any[]} */ row) => row[4]).length;
  const withNeeds = app.c.filter((/** @type {any[]} */ row) => row[5]).length;
  lines.unshift(
    `export ${app.date} (${app.src}); combos ${app.c.length}, of which ${withTemplates} need a fill-in piece, ${withNeeds} a setup need; ` +
      `fill-in pieces ${(app.t || []).length}; setup needs ${(app.q || []).length}; card names ${app.n.length}; published ${text.length} bytes`,
  );
  const report = lines.join("\n") + "\n";
  console.log(report);
  if (reportAt > 0) writeFileSync(process.argv[reportAt + 1], report);
}

if (isMain(import.meta.url)) await main();
