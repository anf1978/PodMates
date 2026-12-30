import { readdir, readFile } from "node:fs/promises";
import { resolve, join, relative } from "node:path";
import { gzipSync } from "node:zlib";

const root = resolve(process.argv[2] ?? "dist");
// What the page fetches before a visitor can search for cards ("first load", ADR 0011), and what it fetches
// right after to chart decks: the card text split from cards.json and the Spellbook (119, ADR 0011).
const firstLoadData = [
  "manifest",
  "cards-core",
  "tags",
  "winrates",
  "REFERENCE_SCORES",
  "REFERENCE_TIERS",
  "STAPLES_BASELINE",
  "MANABASE_BASELINE",
];
const chartData = ["cards-text", "SPELLBOOK_SNAPSHOT_B64"];

async function codeBytes(directory) {
  let bytes = 0;
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== "data") bytes += await codeBytes(path);
    } else if (/\.(?:html|js|css)$/.test(entry.name)) {
      const size = gzipSync(await readFile(path)).length;
      console.log(`${relative(root, path)}: ${size} gzip bytes`);
      bytes += size;
    }
  }
  return bytes;
}

// The page's fonts (164) are part of the first visit, not of the code. They are compressed already.
let fonts = 0;
for (const name of await readdir(join(root, "fonts")))
  if (name.endsWith(".woff2")) fonts += (await readFile(join(root, "fonts", name))).length;

// Count all chunks (even lazy ones), the uncached DB worker and the full inline HTML.
const code = await codeBytes(root);
const gzipped = async (names) => {
  let bytes = 0;
  for (const name of names)
    bytes += gzipSync(await readFile(join(root, "data", `${name}.json`))).length;
  return bytes;
};
const first = code + fonts + (await gzipped(firstLoadData));
const total = first + (await gzipped(chartData));
console.log(
  `Code including inline HTML: ${code}; first load (code + ${fonts} of fonts + card core + small data): ${first}`,
);
console.log(`Ready to chart (first load + card text + Spellbook): ${total} gzip bytes`);
console.log(`First-load limit (ADR 0011): <1500000; headroom: ${1_499_999 - first} bytes`);
if (code >= 800_000 || first >= 1_500_000 || total >= 3_500_000) {
  throw new Error(
    "Bundle budget exceeded: code <800000, first load <1500000 and ready-to-chart total <3500000 gzip bytes",
  );
}
