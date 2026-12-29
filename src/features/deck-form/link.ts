// Archidekt and Moxfield links pasted or typed into the list box: the deck they point to replaces them.
import { parseDecklist } from "../../cards/parse-decklist";
import { fetchDeckByLink } from "../../services/cloud/linked-decks";
import {
  setChartedDeck,
  setDeckNameChosen,
  setImportedDeckUrl,
  setSampleInForm,
} from "../../services/deck-form";
import { setStatusText } from "../../ui/status";

const byId = <T extends HTMLElement = HTMLInputElement>(id: string) =>
  document.getElementById(id) as T | null;

/** One word with a dot and a slash in it: a web address, never a card name. */
export const isLink = (text: string): boolean => /^\S+\.[^\s/]+\/\S+$/.test(text.trim());

/** Shows "Keep this deck synced" for a list that came from this deck link; null hides it. */
export function offerSync(url: string | null): void {
  const option = byId<HTMLElement>("deckLinkSyncOption");
  if (option) option.hidden = !url;
  const box = byId("deckLinkSyncCheckbox");
  if (box) box.checked = false;
  const site = byId<HTMLElement>("deckLinkSyncPlatform");
  if (site && url)
    site.textContent = /moxfield/i.test(url)
      ? "Moxfield"
      : /archidekt/i.test(url)
        ? "Archidekt"
        : "the source";
}

let latest = 0;

/** Replaces the link in the list box with its deck. False when that failed, or the box changed meanwhile. */
export async function importLink(url: string): Promise<boolean> {
  const run = ++latest;
  const list = byId<HTMLTextAreaElement>("decklistInput")!;
  const status = byId<HTMLElement>("deckLinkStatus");
  offerSync(null);
  setImportedDeckUrl(null);
  setStatusText(status, "Fetching that deck…");
  const result = await fetchDeckByLink(url);
  if (run !== latest || list.value.trim() !== url) return false;
  if (!result.ok) {
    setStatusText(status, result.error, true);
    return false;
  }
  const { deck } = result;
  const text = deck.decklistText || "";
  list.value = text;
  byId("commanderInput")!.value = deck.commander || "";
  byId("playerInput")!.value = "";
  // The site's own deck name says more than "Commander (Player)", and is the name "keep synced" uses.
  byId("deckNameInput")!.value = deck.name || "";
  setDeckNameChosen(!!deck.name);
  // Every copy, as the chart counts them (`cardCount` counts different card names).
  const copies = parseDecklist(text).entries.reduce((sum, entry) => sum + entry.qty, 0);
  setStatusText(status, `Loaded “${deck.name}”: ${copies} cards.`);
  setImportedDeckUrl(url);
  offerSync(url);
  // An imported list is a new, unsaved deck (not the saved deck or precon the form held before).
  setSampleInForm(false);
  setChartedDeck(null);
  return true;
}
