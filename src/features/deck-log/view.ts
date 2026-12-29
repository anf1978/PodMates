// Deck Log templates. Card names, deck names, player names and notes are user or podmate text and
// are always interpolated (escaped by lit), never inserted as markup.
import { cardNameLink } from "../../ui/card-name";
import { artCredits, artReel, deckArt, deckVars, emptyNote } from "../../ui/deck-art";
import { html, nothing, styleMap, type TemplateResult } from "../../ui/html";
import type { DeckChange, DeckResult } from "../../services/cloud/deck-log";
import {
  ago,
  battlesTotal,
  sparkChecksLine,
  cardLine,
  changeSummary,
  firstCharted,
  sparkMove,
  formatDate,
  winRate,
  type PanelState,
} from "./state";

export interface DeckLogActions {
  result(kind: DeckResult, delta: 1 | -1): void;
  editNote(changeId: string | null): void;
  saveNote(changeId: string, note: string): void;
}

const message = (text: string) => html`<p class="dlog-message">${text}</p>`;

function row(label: string, value: TemplateResult | string): TemplateResult {
  return html`<div class="dlog-row">
    <dt>${label}</dt>
    <dd>${value}</dd>
  </div>`;
}

function chips(lines: readonly string[], kind: "have" | "miss"): TemplateResult {
  return html`${lines.map((line) => {
    const { qty, name } = cardLine(line);
    return html`<span class=${`kp-chip kp-chip-${kind}`}
      >${qty > 1 ? `${qty}× ` : ""}${cardNameLink(name)}</span
    >`;
  })}`;
}

function noteBlock(
  change: DeckChange,
  state: Extract<PanelState, { kind: "log" }>,
  actions: DeckLogActions,
): TemplateResult {
  if (state.mine && state.editing === change.id) {
    return html`<form
      class="dlog-note-form"
      @submit=${(event: Event) => {
        event.preventDefault();
        const input = (event.currentTarget as HTMLFormElement).elements.namedItem(
          "note",
        ) as HTMLInputElement;
        actions.saveNote(change.id, input.value);
      }}
    >
      <input name="note" maxlength="280" .value=${change.note || ""} aria-label="Note" />
      <button type="submit" ?disabled=${state.busy}>Save note</button>
      <button type="button" class="ghost" @click=${() => actions.editNote(null)}>Cancel</button>
    </form>`;
  }
  return html`${change.note ? html`<p class="dlog-note">${change.note}</p>` : nothing}
  ${
    state.mine
      ? html`<button
          type="button"
          class="ghost dlog-note-btn"
          @click=${() => actions.editNote(change.id)}
        >
          ${change.note ? "Edit note" : "Add a note"}
        </button>`
      : nothing
  }`;
}

/** The first cards that went in (or came out, when nothing did), as small squares of art. */
function changeArt(change: DeckChange): TemplateResult {
  const lines = change.added?.length ? change.added : change.removed || [];
  const shown = lines.slice(0, 4);
  return html`<span class="dlog-change-art" aria-hidden="true"
    >${shown.map((line) => html`<span class="deck-thumb">${deckArt(cardLine(line).name)}</span>`)}${lines.length > shown.length ? html`<small>${`+${lines.length - shown.length}`}</small>` : nothing}</span
  >`;
}

function changeEntry(
  change: DeckChange,
  state: Extract<PanelState, { kind: "log" }>,
  actions: DeckLogActions,
): TemplateResult {
  return html`<li class=${`dlog-step dlog-step-${sparkMove(change)}`}>
    <details class="dlog-change" ?open=${state.editing === change.id}>
      <summary class="dlog-change-head">
        <span class="dlog-change-date">${formatDate(change.at)}</span>
        <span class="dlog-change-sum">${changeSummary(change)}</span>
        ${changeArt(change)}
      </summary>
      <div class="dlog-change-body">
        ${
          change.added?.length
            ? html`<div class="kp-how-label">Added</div>
                <div class="dlog-chips">${chips(change.added, "have")}</div>`
            : nothing
        }
        ${
          change.removed?.length
            ? html`<div class="kp-how-label">Removed</div>
                <div class="dlog-chips">${chips(change.removed, "miss")}</div>`
            : nothing
        }
      </div>
    </details>
    ${noteBlock(change, state, actions)}
  </li>`;
}

/** Wins, losses and battles nobody marked, as one strip with the win rate beside it. */
function record(wins: number, losses: number, battles: number): TemplateResult {
  const unmarked = Math.max(0, battles - wins - losses);
  const parts: [string, string, number][] = [
    ["win", wins === 1 ? "win" : "wins", wins],
    ["loss", losses === 1 ? "loss" : "losses", losses],
    ["open", "not marked", unmarked],
  ];
  const rate = winRate(wins, losses, battles);
  return html`<div class="dlog-record">
    <div class="dlog-rate">
      <strong>${rate ?? "–"}</strong><span>${rate ? "Win rate" : "Win rate after 3 games"}</span>
    </div>
    <div class="dlog-strip-side">
      <div class="dlog-strip" aria-hidden="true">
        ${parts.map(([kind, , n]) => (n ? html`<i class=${`dlog-strip-${kind}`} style=${styleMap({ flexGrow: String(n) })}></i>` : nothing))}
      </div>
      <p>
        ${parts.map(([kind, label, n]) => (n || kind !== "open" ? html`<span class=${`dlog-key-${kind}`}><b>${n}</b> ${label}</span>` : nothing))}
      </p>
    </div>
  </div>`;
}

function resultButtons(
  kind: DeckResult,
  name: "Win" | "Loss",
  count: number,
  busy: boolean,
  actions: DeckLogActions,
): TemplateResult {
  return html`<button
      type="button"
      id=${`deckLog${name}Btn`}
      ?disabled=${busy}
      @click=${() => actions.result(kind, 1)}
    >
      ${`+1 ${name.toLowerCase()}`}
    </button>
    <button
      type="button"
      class="ghost"
      id=${`deckLogUndo${name}Btn`}
      ?disabled=${busy || count === 0}
      @click=${() => actions.result(kind, -1)}
    >
      ${`Undo ${name.toLowerCase()}`}
    </button>`;
}

export function panelView(state: PanelState, actions: DeckLogActions, now: number): TemplateResult {
  switch (state.kind) {
    case "signed-out":
      return message("Sign in and save this deck to keep its Deck log.");
    case "unsaved":
      return message(
        "Deck log follows saved decks. Save this deck, or open one with Load a deck, to see its history here.",
      );
    case "loading":
      return message(`Loading the Deck log for ${state.name}…`);
    case "missing":
      return message(
        `The Deck log for ${state.name} isn't available. It may have been deleted or made secret.`,
      );
  }
  const { deck, battles, changes } = state.log;
  const wins = Number(deck.wins) || 0;
  const losses = Number(deck.losses) || 0;
  const total = battlesTotal(battles);
  const spark = sparkChecksLine(state.log.sparkChecks ?? { stronger: 0, right: 0, weaker: 0 });
  const last = deck.lastChartedAt
    ? `${ago(deck.lastChartedAt, now)}${deck.lastChartedBy ? ` by ${deck.lastChartedBy}` : ""}`
    : "Not yet";
  const commander = deck.commander || "";
  return html`<div class="dlog">
    <div class="art-banner dlog-banner" style=${styleMap(deckVars(commander))}>
      ${artReel(commander ? [commander] : [])}
      <div class="dlog-title">${state.name}</div>
      <p>${`First charted: ${firstCharted(deck)}`}</p>
    </div>
    ${record(wins, losses, total)}
    ${
      state.mine
        ? html`<div class="dlog-results">
            ${resultButtons("wins", "Win", wins, state.busy, actions)}
            ${resultButtons("losses", "Loss", losses, state.busy, actions)}
          </div>`
        : nothing
    }
    <dl class="dlog-grid">
      ${row(state.mine ? "Charted by you" : "Charted by its owner", String(Number(deck.chartCount) || 0))}
      ${row("Viewed by podmates", String(Number(deck.podViewCount) || 0))}
      ${row("Last charted", last)}
      ${row(
        "Battles",
        battles.approximate ? `${total} (${battles.approximate} approximate)` : String(total),
      )}
      ${spark ? row("Against its Spark", spark) : nothing}
    </dl>
    ${state.error ? html`<p class="dlog-error" role="alert">${state.error}</p>` : nothing}
    <div class="dlog-changes-title">${`Change log (${changes.length})`}</div>
    ${
      changes.length
        ? html`<ol class="dlog-timeline">
            ${changes.map((change) => changeEntry(change, state, actions))}
          </ol>`
        : emptyNote(
            "leaf",
            "No card changes yet. Each save that adds or removes cards is listed here.",
          )
    }
    ${
      battles.approximate
        ? html`<p class="dlog-foot">
            Approximate battles are older Chronicles entries by the same player with the same
            commander, from before battles recorded which saved deck was played.
          </p>`
        : nothing
    }
    ${artCredits()}
  </div>`;
}
