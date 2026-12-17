import { loadCardDatabase, loadCardText } from "../cards/load-db";
import { loadDataset, updateDataFreshness } from "../data/load-dataset";
import { buildSpellbookIndex } from "../engine/combos";
import type { CommanderTierRecord, SpellbookIndex, SpellbookSnapshot } from "../engine/context";
import type { ManaBaseBaseline, StaplesBaseline } from "../engine/benchmarks";
import { reportError } from "./report-error";
import { setStaticReference } from "./reference-data";

export interface StaticDatasets {
  referenceScores: number[][];
  referenceTiers: string[];
  staplesBaseline: StaplesBaseline;
  manabaseBaseline: ManaBaseBaseline;
  tags: Record<string, string[]>;
  commanderTiers: CommanderTierRecord[];
}

interface BootPorts {
  progress(message: string, percent: number): void;
  staticDatasets(data: StaticDatasets): void;
  database(database: Awaited<ReturnType<typeof loadCardDatabase>>): void;
  loadingSpellbook(): void;
  spellbook(index: SpellbookIndex | null): void;
  ready(message: string): void;
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(
      () => reject(new Error(`Timed out during: ${label} (waited ${Math.round(ms / 1000)}s)`)),
      ms,
    );
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timeoutId));
}

async function loadStaticDatasets(publish: BootPorts["staticDatasets"]): Promise<void> {
  const [referenceScores, referenceTiers, staplesBaseline, manabaseBaseline, tags, commanderTiers] =
    await Promise.all([
      loadDataset<StaticDatasets["referenceScores"]>("REFERENCE_SCORES"),
      loadDataset<StaticDatasets["referenceTiers"]>("REFERENCE_TIERS"),
      loadDataset<StaticDatasets["staplesBaseline"]>("STAPLES_BASELINE"),
      loadDataset<StaticDatasets["manabaseBaseline"]>("MANABASE_BASELINE"),
      loadDataset<StaticDatasets["tags"]>("tags"),
      loadDataset<StaticDatasets["commanderTiers"]>("winrates"),
    ]);
  setStaticReference({ referenceScores, referenceTiers, staplesBaseline, manabaseBaseline });
  publish({
    referenceScores,
    referenceTiers,
    staplesBaseline,
    manabaseBaseline,
    tags,
    commanderTiers,
  });
  await updateDataFreshness();
}

async function loadSpellbookSnapshot(ports: BootPorts) {
  const source = await loadDataset<string>("SPELLBOOK_SNAPSHOT_B64");
  const binaryStr = atob(source);
  const bytes = new Uint8Array(binaryStr.length);
  for (let i = 0; i < binaryStr.length; i++) bytes[i] = binaryStr.charCodeAt(i);
  const ds = new DecompressionStream("gzip");
  const writer = ds.writable.getWriter();
  const [, , buffer] = await Promise.all([
    writer.write(bytes),
    writer.close(),
    // Drain concurrently: a large snapshot can fill the stream's output buffer.
    new Response(ds.readable).arrayBuffer(),
  ]);
  const snap: SpellbookSnapshot = JSON.parse(new TextDecoder().decode(buffer));
  const index = buildSpellbookIndex(snap);
  ports.spellbook(index);
  return index;
}

/** Loads required data first; optional Spellbook failures retain the curated-combo fallback. */
export async function bootCardDatabase(ports: BootPorts): Promise<void> {
  try {
    const [, database] = await Promise.all([
      loadStaticDatasets(ports.staticDatasets),
      loadCardDatabase(ports.progress),
    ]);
    ports.database(database);
    if (!database.cards?.length) throw new Error("CARD_DB missing or empty after decompression");
    // The card text downloads alongside the Spellbook once the core file is in (119); it is required, so
    // nothing reports ready (and nothing charts) until it has been merged into the cards.
    const text = database.textSplit
      ? loadCardText(database.cards, ports.progress)
      : Promise.resolve();
    text.catch(() => {}); // Awaited below; this only keeps an early failure from being reported twice.

    ports.loadingSpellbook();
    let spellbook: SpellbookIndex | null = null;
    try {
      spellbook = await withTimeout(loadSpellbookSnapshot(ports), 15_000, "combo snapshot load");
    } catch {
      ports.spellbook(null);
    }
    await text;
    ports.ready(
      `Ready — ${database.cards.length.toLocaleString()} cards${spellbook ? " and " + spellbook.snap.c.length.toLocaleString() + " combos (Spellbook lines that win, warp or loop)" : ""} loaded.` +
        (spellbook
          ? ""
          : " The combo snapshot could not be loaded, so only the built-in combo list is used.") +
        " You can chart decks now.",
    );
  } catch (error) {
    reportError(error, { operation: "card-database" });
    throw error;
  }
}
