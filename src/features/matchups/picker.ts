// Matchup Lab: the deck picker dialog. A search box, source chips with counts (Suggested, Podmates,
// Precons, Curated), colour filters and a scrolling list of decks; picking one closes the dialog.
import { openModal, type ModalHandle } from "../../ui/modal";
import { artCredits, deckThumb } from "../../ui/deck-art";
import { html, nothing, render, type TemplateResult } from "../../ui/html";
import { manaSymbol } from "../../ui/mana-symbol";
import {
  GROUP_LABELS,
  filterDecks,
  groupCounts,
  type DeckGroup,
  type DeckOption,
  type PickerFilter,
} from "./state";

export interface PickerRequest {
  title: string;
  options: readonly DeckOption[];
  selected: string | null;
  /** Suggested ids, best first; the Suggested chip shows when there are any. */
  suggested: readonly string[];
  onPick(id: string): void;
}

const COLORS = ["W", "U", "B", "R", "G"];
/** Lists longer than this ask for a search or filter before showing everything. */
const SHOW_MAX = 60;

export function colorPips(colors: string, size = 16): TemplateResult {
  const list = colors ? [...colors] : ["C"];
  return html`<span class="mu-pips" aria-label=${colors ? `Colours ${colors}` : "Colourless"}
    >${list.map((c) => manaSymbol(c, size))}</span
  >`;
}

function deckRow(deck: DeckOption, selected: boolean, pick: (id: string) => void): TemplateResult {
  return html`<li>
    <button
      type="button"
      class="mu-row ${selected ? "is-selected" : ""}"
      aria-pressed=${selected ? "true" : "false"}
      data-deck=${deck.id}
      @click=${() => pick(deck.id)}
    >
      ${deckThumb(deck.commander)}
      <span class="mu-row-text">
        <span class="mu-row-name">${deck.label}</span>
        <span class="mu-row-meta">${deck.meta}</span>
      </span>
      ${colorPips(deck.colors, 14)}
    </button>
  </li>`;
}

function pickerView(
  req: PickerRequest,
  filter: PickerFilter,
  set: (next: Partial<PickerFilter>) => void,
  pick: (id: string) => void,
  close: () => void,
): TemplateResult {
  const counts = groupCounts(req.options);
  const groups = (["podmate", "precon", "curated", "mine"] as DeckGroup[]).filter((g) => counts[g]);
  const chips: { key: PickerFilter["group"]; label: string }[] = [
    ...(req.suggested.length
      ? [{ key: "suggested" as const, label: `Suggested · ${req.suggested.length}` }]
      : []),
    { key: "all", label: `All · ${req.options.length}` },
    ...groups.map((g) => ({ key: g, label: `${GROUP_LABELS[g]} · ${counts[g]}` })),
  ];
  const list = filterDecks(req.options, filter, req.suggested);
  const narrowed = filter.query || filter.colors || filter.group !== "all";
  const shown = narrowed ? list : list.slice(0, SHOW_MAX);
  return html`<button class="tad-close" type="button" @click=${close}>Close ×</button>
    <h2 class="mu-picker-title">${req.title}</h2>
    <input
      class="mu-search"
      type="search"
      placeholder="Search commander, deck, archetype or set"
      aria-label="Search decks"
      .value=${filter.query}
      @input=${(e: Event) => set({ query: (e.currentTarget as HTMLInputElement).value })}
    />
    <div class="mu-chips" role="group" aria-label="Show">
      ${chips.map(
        (c) =>
          html`<button
            type="button"
            class="mu-chip ${filter.group === c.key ? "is-on" : ""}"
            aria-pressed=${filter.group === c.key ? "true" : "false"}
            @click=${() => set({ group: c.key })}
          >
            ${c.label}
          </button>`,
      )}
    </div>
    <div class="mu-colors" role="group" aria-label="Must include colours">
      ${COLORS.map((c) => {
        const on = filter.colors.includes(c);
        return html`<button
          type="button"
          class="mu-color ${on ? "is-on" : ""}"
          aria-pressed=${on ? "true" : "false"}
          aria-label=${`Includes ${c}`}
          @click=${() =>
            set({
              colors: on
                ? filter.colors.replace(c, "")
                : COLORS.filter((x) => x === c || filter.colors.includes(x)).join(""),
            })}
        >
          ${manaSymbol(c, 20)}
        </button>`;
      })}
    </div>
    ${
      filter.group === "suggested"
        ? html`<p class="mu-picker-note">
            ${"Closest in game plan to your deck, then your podmates' decks."}
          </p>`
        : nothing
    }
    ${
      list.length
        ? html`<ul class="mu-list">
            ${shown.map((d) => deckRow(d, d.id === req.selected, pick))}
          </ul>`
        : html`<p class="mu-picker-note">${"No decks match. Clear the search or a filter."}</p>`
    }
    ${
      shown.length < list.length
        ? html`<p class="mu-picker-note">
            ${`Showing ${shown.length} of ${list.length}. Search or filter to find the rest.`}
          </p>`
        : nothing
    }
    ${artCredits()}`;
}

/** Opens the picker; resolves nothing, calls `onPick` and closes on a choice. */
export function openDeckPicker(req: PickerRequest): ModalHandle {
  const handle = openModal({
    modalClass: "tad-modal mu-picker",
    label: req.title,
  });
  let filter: PickerFilter = {
    query: "",
    group: req.suggested.length ? "suggested" : "all",
    colors: "",
  };
  const close = () => handle.close();
  const pick = (id: string) => {
    handle.close();
    req.onPick(id);
  };
  const draw = () =>
    render(
      pickerView(
        req,
        filter,
        (next) => {
          filter = { ...filter, ...next };
          draw();
        },
        pick,
        close,
      ),
      handle.dialog,
    );
  draw();
  handle.dialog.querySelector<HTMLInputElement>(".mu-search")?.focus();
  return handle;
}
