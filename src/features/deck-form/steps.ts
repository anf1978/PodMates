// The form's three steps: "start" (one box for a list or a link), "ready" (the deck as PodMates read it: commander
// and name with a Change button each) and "edit" (the same with the box open, while a list is typed or edited). CSS shows each step's parts
// from the panel's data-step.
import { emit, on } from "../../services/events";
import { autoFillDeckName, playerName } from "../../services/deck-form";
import { isLink } from "./link";
import type { FormReading } from "./preview";

type Step = "start" | "ready" | "edit";

const byId = <T extends HTMLElement = HTMLInputElement>(id: string) =>
  document.getElementById(id) as T | null;
const value = (id: string): string => byId(id)?.value.trim() ?? "";

const LINES = {
  commanderInput: { line: "commanderLine", row: "commanderRow" },
  deckNameInput: { line: "deckNameLine", row: "deckNameRow" },
} as const;
type LineField = keyof typeof LINES;

export function showStep(step: Step): void {
  const panel = byId<HTMLElement>("deckPanel");
  if (panel) panel.dataset.step = step;
}

/** Swaps a "Commander: X, Change" line for its field, or back. */
function openLine(id: LineField, open: boolean): void {
  const line = byId<HTMLElement>(LINES[id].line);
  const row = byId<HTMLElement>(LINES[id].row);
  if (line) line.hidden = open;
  if (row) row.hidden = !open;
}

/** The commander shown when the field itself is empty. */
let found = "";

/** Puts the commander PodMates found into its empty field, for Change and Deck crafter to start from. */
export function keepFoundCommander(): void {
  const field = byId("commanderInput");
  if (!field || field.value.trim() || !found || !value("decklistInput")) return;
  field.value = found;
  autoFillDeckName();
}

/** Shows what the form reads: who leads the deck, how PodMates knows, and the name it will have. */
export function showReading({ commanders, source }: FormReading): void {
  const typed = value("commanderInput");
  const names = commanders.map((card) => card.n).join(" / ") || typed;
  found = names;
  const set = (id: string, text: string) => {
    const el = byId<HTMLElement>(id);
    if (el) el.textContent = text;
  };
  set(
    "commanderHow",
    source === "list"
      ? "Commander (named in your list)"
      : source === "guess"
        ? "Commander (PodMates' best guess)"
        : "Commander",
  );
  set("commanderShown", names || "Not found in your list");
  set("commanderChangeBtn", names ? "Change" : "Add");
  const player = playerName();
  set(
    "deckNameShown",
    value("deckNameInput") || (names && player ? `${names} (${player})` : names) || "No name yet",
  );
}

/** `typing` is true while the form handles the person's own keystrokes, which never close the box. */
export function mountSteps(typing: () => boolean): void {
  const list = byId<HTMLTextAreaElement>("decklistInput");
  const settle = (): void => {
    for (const id of Object.keys(LINES) as LineField[]) openLine(id, false);
    showStep(list?.value.trim() ? "ready" : "start");
  };
  on("form:filled", () => {
    if (!typing()) settle();
  });
  on("chart:done", settle);
  list?.addEventListener("input", () => {
    const text = list.value.trim();
    showStep(text && !isLink(text) ? "edit" : "start");
  });
  on("form:edit", (id) => {
    if (byId<HTMLElement>("deckPanel")?.dataset.step === "start") showStep("ready");
    if (id === "commanderInput") keepFoundCommander();
    openLine(id, true);
    byId(id)?.focus();
  });
  byId("commanderChangeBtn")?.addEventListener("click", () => emit("form:edit", "commanderInput"));
  byId("deckNameChangeBtn")?.addEventListener("click", () => emit("form:edit", "deckNameInput"));
  for (const id of Object.keys(LINES) as LineField[])
    byId(id)?.addEventListener("keydown", (event) => {
      if ((event as KeyboardEvent).key === "Enter") openLine(id, false);
    });
  byId("editListBtn")?.addEventListener("click", () => {
    showStep("edit");
    list?.focus();
  });
}
