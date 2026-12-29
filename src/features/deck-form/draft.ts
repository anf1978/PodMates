// Keeps what is in the Deck Chart form on this device, so a reload (or a phone closing the app) doesn't lose it.
import {
  chartedDeck,
  deckNameChosen,
  fillDeckForm,
  importedDeckUrl,
  sampleInForm,
  setChartedDeck,
  setDeckNameChosen,
  setImportedDeckUrl,
  setSampleInForm,
  type ChartedDeck,
} from "../../services/deck-form";
import { on } from "../../services/events";
import { reportError } from "../../services/report-error";

const KEY = "pm-deck-form";
const WAIT_MS = 300;
const FIELDS = ["decklistInput", "commanderInput", "playerInput", "deckNameInput"] as const;

interface FormDraft {
  decklist: string;
  commander: string;
  player: string;
  name: string;
  nameChosen: boolean;
  secret: boolean;
  sample: boolean;
  importedUrl: string | null;
  charted: ChartedDeck | null;
}

const input = (id: string) => document.getElementById(id) as HTMLInputElement | null;
const text = (value: unknown): string => (typeof value === "string" ? value : "");

/** After signing out nothing is kept until the form is used again. */
let paused = false;

function save(): void {
  if (paused) return;
  const [decklist, commander, player, name] = FIELDS.map((id) => input(id)?.value ?? "");
  try {
    if (!decklist!.trim() && !commander!.trim() && !player!.trim() && !name!.trim())
      return localStorage.removeItem(KEY);
    const draft: FormDraft = {
      decklist: decklist!,
      commander: commander!,
      player: player!,
      name: name!,
      nameChosen: deckNameChosen(),
      secret: !!input("deckSecretCheckbox")?.checked,
      sample: sampleInForm(),
      importedUrl: importedDeckUrl(),
      charted: chartedDeck(),
    };
    localStorage.setItem(KEY, JSON.stringify(draft));
  } catch (error) {
    reportError(error, { operation: "deck-form", severity: "warning" });
  }
}

/** Puts the kept form back, unless something is already in it. True when a decklist came back. */
export function restoreForm(): boolean {
  try {
    const draft = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<FormDraft> | null;
    if (!draft || FIELDS.some((id) => input(id)?.value.trim())) return false;
    fillDeckForm({
      decklist: text(draft.decklist),
      commander: text(draft.commander),
      player: text(draft.player),
      name: text(draft.name),
    });
    setDeckNameChosen(draft.nameChosen === true);
    setImportedDeckUrl(text(draft.importedUrl) || null);
    const secret = input("deckSecretCheckbox");
    if (secret) secret.checked = draft.secret === true;
    if (draft.charted) setChartedDeck(draft.charted);
    setSampleInForm(draft.sample === true);
    return !!text(draft.decklist).trim();
  } catch (error) {
    reportError(error, { operation: "deck-form", severity: "warning" });
    return false;
  }
}

/** Forgets the kept form (signing out, perhaps on a shared phone). */
export function forgetForm(): void {
  paused = true;
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Storage blocked: nothing was kept.
  }
}

/** Keeps the form from now on: shortly after each change, and at once when the page is put away. */
export function keepForm(): void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const later = (): void => {
    paused = false;
    clearTimeout(timer);
    timer = setTimeout(save, WAIT_MS);
  };
  for (const id of FIELDS) input(id)?.addEventListener("input", later);
  input("deckSecretCheckbox")?.addEventListener("change", later);
  on("form:filled", later);
  on("chart:done", later); // charting fills in the commander it found
  window.addEventListener("pagehide", save);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") save();
  });
}
