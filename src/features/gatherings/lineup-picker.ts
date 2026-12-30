// The pod's saved lineups on the Host a gathering form: load one, or delete one (168).
import { deleteTableFormation, type SavedLineups } from "../../services/cloud/table-formations";
import { reportError } from "../../services/report-error";
import { html, nothing, render } from "../../ui/html";
import { showToast } from "../../ui/toast";
import { errorMessage } from "./controls";

interface LineupPicker {
  podId: string;
  /** Shared with the form; a deleted lineup is taken out of it. */
  lineups: SavedLineups;
  load(name: string): void;
  status(message: string): void;
}

/**
 * Draws the picker, or nothing when the pod has no saved lineup. Deleting asks in place, not in a
 * dialog, because a dialog would replace the half-filled form.
 */
export function renderLineupPicker(area: HTMLElement, options: LineupPicker, asking = ""): void {
  const { podId, lineups, load, status } = options;
  const names = Object.keys(lineups).sort();
  const chosen = (): string => {
    const name = area.querySelector<HTMLSelectElement>("#loadLineupSelect")!.value;
    return lineups[name] ? name : "";
  };
  const remove = async (event: Event): Promise<void> => {
    (event.currentTarget as HTMLButtonElement).disabled = true;
    try {
      await deleteTableFormation(podId, asking);
      delete lineups[asking];
      showToast(`Deleted lineup "${asking}".`);
    } catch (error) {
      reportError(error, { operation: "gatherings" });
      status("Could not delete that lineup: " + errorMessage(error));
    }
    if (area.isConnected) renderLineupPicker(area, options);
  };
  const choose = html`<div class="row g-gap8 g-mb14">
    <select id="loadLineupSelect" class="g-input g-flex g-min0" aria-label="Saved lineups">
      <option value="">— Load a saved lineup —</option>
      ${names.map((name) => html`<option value=${name}>${name}</option>`)}
    </select>
    <button
      id="loadLineupBtn"
      class="ghost g-nowrap"
      @click=${() => {
        if (chosen()) load(chosen());
      }}
    >
      Load
    </button>
    <button
      id="deleteLineupBtn"
      class="ghost g-nowrap"
      @click=${() => {
        if (chosen()) renderLineupPicker(area, options, chosen());
      }}
    >
      Delete
    </button>
  </div>`;
  const ask = html`<div class="row g-gap8 g-mb14" role="group" aria-label="Delete a saved lineup">
    <span class="g-flex g-min0">${`Delete "${asking}" for the whole pod?`}</span>
    <button
      id="keepLineupBtn"
      class="ghost g-nowrap"
      @click=${() => renderLineupPicker(area, options)}
    >
      Keep
    </button>
    <button id="confirmDeleteLineupBtn" class="ghost g-nowrap tad-confirm-danger" @click=${remove}>
      Delete
    </button>
  </div>`;
  render(names.length ? (asking ? ask : choose) : nothing, area);
}
