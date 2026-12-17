import { datasetUrl, loadDataset, loadManifest } from "../data/load-dataset";
import { reportError } from "../services/report-error";
import { applyCardText, decodeCardDatabase, decodeGzipBase64Json } from "./db-codec.js";
import type { CardTextPayload } from "./db-codec.js";
import { buildLookupIndexes } from "./lookup.ts";
import type { Card, WorkerMessage } from "./db.worker";

type Progress = (message: string, percent: number) => void;
type Database = {
  cards: Card[];
  compressed: string;
  indexes: ReturnType<typeof buildLookupIndexes>;
  /** True when the cards came from the core file and still need the card text file (119). */
  textSplit: boolean;
};

/** The core file when the deploy published the split (119, ADR 0011); the whole database otherwise. */
export async function cardDatasetName(): Promise<"cards-core" | "cards"> {
  const manifest = await loadManifest();
  return manifest.files["cards-core.json"] && manifest.files["cards-text.json"]
    ? "cards-core"
    : "cards";
}

export function loadCardDatabase(report: Progress): Promise<Database> {
  const dataset = cardDatasetName();
  let worker: Worker | undefined;
  let timer: ReturnType<typeof setTimeout>;
  let settled = false;
  return new Promise<Database>((resolve, reject) => {
    const cleanup = () => {
      clearTimeout(timer);
      worker?.terminate();
      worker = undefined;
    };
    const fail = (error: Error) => {
      if (settled) return;
      settled = true;
      cleanup();
      reportError(error, { operation: "card-database" });
      reject(error);
    };
    const progress: Progress = (message, percent) => {
      if (settled) return;
      clearTimeout(timer);
      timer = setTimeout(
        () => fail(new Error("Card database progress stalled for 30 seconds")),
        30_000,
      );
      report(message, percent);
    };
    const fallback = async () => {
      try {
        progress("Loading card database on the main thread...", 8);
        const name = await dataset;
        const compressed = await loadDataset<string>(name);
        if (settled) return;
        const cards = await decodeCardDatabase(compressed, progress);
        if (settled) return;
        const indexes = buildLookupIndexes(cards, progress);
        settled = true;
        cleanup();
        resolve({ cards, compressed, indexes, textSplit: name === "cards-core" });
      } catch (error) {
        fail(error instanceof Error ? error : new Error(String(error)));
      }
    };
    if (
      typeof Worker === "undefined" ||
      typeof DecompressionStream === "undefined" ||
      navigator.onLine === false
    ) {
      void fallback();
      return;
    }
    try {
      progress("Starting card database worker...", 8);
      worker = new Worker(new URL("./db.worker.ts", import.meta.url), { type: "module" });
      worker.onmessage = ({ data }: MessageEvent<WorkerMessage>) => {
        if (settled) return;
        if (data.type === "progress") {
          progress(data.message, data.percent);
        } else if (data.type === "unsupported") {
          cleanup();
          void fallback();
        } else if (data.type === "error") {
          fail(new Error(data.message));
        } else if (data.type === "ready") {
          performance.mark("pm-card-index-hydration-start");
          const indexes = {
            byExactName: new Map(data.indexes.byExactName),
            byFrontFaceName: new Map(data.indexes.byFrontFaceName),
            byBackFaceName: new Map(data.indexes.byBackFaceName),
          };
          performance.measure("pm-card-index-hydration", "pm-card-index-hydration-start");
          settled = true;
          cleanup();
          void dataset.then((name) =>
            resolve({
              cards: data.cards,
              compressed: data.compressed,
              indexes,
              textSplit: name === "cards-core",
            }),
          );
        }
      };
      worker.onerror = (event) => fail(new Error(`Card database worker failed: ${event.message}`));
      worker.onmessageerror = () =>
        fail(new Error("Could not receive the card database worker result"));
      void dataset
        .then((name) => datasetUrl(name))
        .then((url) => {
          if (!settled) worker?.postMessage({ url: new URL(url, document.baseURI).href });
        })
        .catch((error: unknown) => fail(error instanceof Error ? error : new Error(String(error))));
    } catch (error) {
      fail(error instanceof Error ? error : new Error(String(error)));
    }
  });
}

/** Fills the core file's cards with their Oracle text from the card text file (119), in place. */
export async function loadCardText(cards: Card[], report: Progress): Promise<void> {
  report("Loading card text...", 96);
  const compressed = await loadDataset<string>("cards-text");
  applyCardText(cards, (await decodeGzipBase64Json(compressed)) as CardTextPayload);
}
