// The Deck Chart form: one box for a list or a link, then the deck as PodMates read it (steps.ts). Links are link.ts,
// the strip is preview.ts, what survives a reload is draft.ts; shared form state is src/services/deck-form.ts.
import { parseDecklist } from "../../cards/parse-decklist";
import { runChart } from "../../services/current-chart";
import {
  autoFillDeckName,
  chartedDeck,
  importedDeckUrl,
  sampleInForm,
  setChartedDeck,
  setDeckNameChosen,
  setImportedDeckUrl,
  setSampleInForm,
} from "../../services/deck-form";
import { showActionConfirmModal } from "../../ui/confirm";
import { setStatusText } from "../../ui/status";
import { keepForm, restoreForm } from "./draft";
import { importLink, isLink, offerSync } from "./link";
import { mountPreview } from "./preview";
import { keepFoundCommander, mountSteps, showReading } from "./steps";

export { forgetForm } from "./draft";

const byId = <T extends HTMLElement = HTMLInputElement>(id: string) =>
  document.getElementById(id) as T | null;

function clearForm(): void {
  for (const id of ["decklistInput", "commanderInput", "playerInput", "deckNameInput"]) {
    const input = byId(id);
    if (input) input.value = "";
  }
  setDeckNameChosen(false);
  setImportedDeckUrl(null);
  setChartedDeck(null);
  setSampleInForm(false);
  offerSync(null);
  setStatusText(byId("deckLinkStatus"), "");
  setStatusText(byId("status"), "");
  setStatusText(byId("deckMgmtStatus"), "");
  byId<HTMLElement>("notFoundBox")!.replaceChildren();
  byId<HTMLElement>("resultsSection")!.style.display = "none";
}

/** A decklist that would be lost: one in the form that isn't a saved deck (as loaded or just saved)
 * or an untouched Try a Deck precon. */
export function unsavedDeckInForm(): boolean {
  const list = byId<HTMLTextAreaElement>("decklistInput")?.value.trim() ?? "";
  return list.length > 0 && !chartedDeck() && !sampleInForm();
}

/** Clear asks first when it would throw away a deck that hasn't been saved. */
export function requestClear(): void {
  if (!unsavedDeckInForm()) {
    clearForm();
    return;
  }
  showActionConfirmModal(
    "This deck hasn't been saved. Clear it anyway? It can't be brought back.",
    "Clear anyway",
    clearForm,
    null,
    "Keep it",
  );
}

/** A whole list pasted over an empty or fully selected box is another deck: what the form knew about the last one goes. */
function forgetLastDeck(): void {
  for (const id of ["commanderInput", "playerInput", "deckNameInput"]) {
    const input = byId(id);
    if (input) input.value = "";
  }
  setDeckNameChosen(false);
  setImportedDeckUrl(null);
  offerSync(null);
  setStatusText(byId("deckLinkStatus"), "");
}

/** A paste of at least this many different cards is a list, not a few cards being added. */
const LIST_CARDS = 10;

function mountListBox(list: HTMLTextAreaElement): void {
  list.addEventListener("paste", () => {
    const whole = list.selectionStart === 0 && list.selectionEnd === list.value.length;
    // The text lands after this event.
    setTimeout(() => {
      const text = list.value.trim();
      if (whole) forgetLastDeck();
      if (isLink(text)) void importLink(text);
      else if (parseDecklist(text).entries.length >= LIST_CARDS) setChartedDeck(null);
    }, 0);
  });
  // Before Deck Chart's own listener (this mounts first): a typed link becomes its deck, then charts.
  byId("chartBtn")?.addEventListener("click", (event) => {
    const text = list.value.trim();
    if (!isLink(text)) return;
    event.stopImmediatePropagation();
    void importLink(text).then((ok) => (ok ? runChart() : undefined));
  });
}

/** Returns a redraw of the deck preview, for when the card data arrives. */
export function mount(): { refreshPreview(): void } {
  let typing = false;
  byId("clearBtn")!.addEventListener("click", requestClear);
  // Typing into the list or commander makes it a different deck from the saved one (Deck Log) and
  // from the precon it started as.
  for (const id of ["decklistInput", "commanderInput"])
    byId(id)?.addEventListener("input", () => {
      typing = true;
      setSampleInForm(false);
      setChartedDeck(null);
      typing = false;
    });
  byId("commanderInput")?.addEventListener("input", autoFillDeckName);
  const name = byId("deckNameInput");
  name?.addEventListener("input", () => setDeckNameChosen(name.value.trim().length > 0));
  byId("craftDeckBtn")?.addEventListener("click", () => {
    keepFoundCommander();
    byId("openDeckBuilderBtn")?.click();
  });
  mountSteps(() => typing);
  mountListBox(byId<HTMLTextAreaElement>("decklistInput")!);
  if (restoreForm()) {
    offerSync(importedDeckUrl());
    setStatusText(byId("status"), "Your last deck is still here. Tap Chart deck to see it.");
  }
  keepForm();
  return { refreshPreview: mountPreview(showReading) };
}
