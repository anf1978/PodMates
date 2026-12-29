// The Deck Chart form fields Saved Decks reads and fills (static markup in index.html).
import { setStatusText } from "../../ui/status";
import { showToast } from "../../ui/toast";

export const field = <T extends HTMLElement>(id: string) => document.getElementById(id) as T | null;

/** The status line under the save/load buttons. */
export function setDeckStatus(message: string, isError?: boolean): void {
  const line = field("deckMgmtStatus");
  setStatusText(line, message, isError);
  // Save sits under the results, where the form's status line is off screen.
  const box = line?.getBoundingClientRect();
  if (box && message && (box.bottom < 0 || box.top > window.innerHeight)) showToast(message);
}
