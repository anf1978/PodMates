// Notes and optional battle feedback templates; actions are supplied by the controller.
import { html, nothing, styleMap, type TemplateResult } from "../../ui/html";
import { deckFace, deckVars } from "../../ui/deck-art";
import type { SparkVerdict } from "../../services/cloud/types";
import { chronicleDeck, type Chronicle } from "./state";

export function notesTemplate(
  entry: Chronicle,
  limit: number,
  close: () => void,
  save: () => void,
): TemplateResult {
  return html`
    <button class="tad-close" id="tadCloseBtn" @click=${close}>Close ×</button>
    <h2 class="chronicles-dialog-heading">${entry.notes ? "Edit notes" : "Add notes"}</h2>
    <p class="tad-sub chronicles-dialog-sub">${entry.date || ""}</p>
    <textarea
      id="chronicleNotesInput"
      class="chronicles-notes-input"
      maxlength=${limit}
      placeholder="What happened? Anything worth remembering?"
      .value=${entry.notes || ""}
      @input=${(event: Event) => {
        const input = event.currentTarget as HTMLTextAreaElement;
        const counter = input.parentElement?.querySelector("#chronicleNotesCount");
        if (counter) counter.textContent = `${input.value.length} / ${limit}`;
      }}
    ></textarea>
    <div id="chronicleNotesCount" class="chronicles-count">
      ${`${(entry.notes || "").length} / ${limit}`}
    </div>
    <div id="chronicleNotesStatus" class="status chronicles-notes-status"></div>
    <div class="row chronicles-notes-buttons">
      <button id="chronicleNotesCancelBtn" class="ghost" @click=${close}>Cancel</button>
      <button id="chronicleNotesSaveBtn" @click=${save}>Save notes</button>
    </div>
  `;
}

/** One button per deck, then a draw. */
export function winnerChoices(
  decks: readonly unknown[],
  current: number | null,
  pick: (winnerDeck: number) => void,
): TemplateResult {
  const choice = (value: number, body: TemplateResult, commander?: string) =>
    html`<button
      type="button"
      data-winner=${value}
      aria-pressed=${value === current ? "true" : "false"}
      class=${`chronicles-winner ${commander === undefined ? "ghost" : "deck-tile"}${value === current ? " chronicles-winner-now" : ""}`}
      style=${styleMap(commander === undefined ? {} : deckVars(commander))}
      @click=${() => pick(value)}
    >
      ${body}
    </button>`;
  return html`<div class="deck-tiles chronicles-winners">
    ${decks.map((value, index) => {
      const deck = chronicleDeck(value);
      const body = html`<b>${deck.commander || deck.name || "?"}</b>
        <span>${deck.player || ""}</span>`;
      const player = deck.player ? { uid: deck.uid, name: deck.player } : null;
      return choice(index, deckFace(deck.commander || "", body, player), deck.commander || "");
    })}
    ${choice(-1, html`It was a draw`)}
  </div>`;
}

/** Who won a logged battle, or not recorded. */
export function winnerTemplate(
  entry: Chronicle,
  close: () => void,
  pick: (winnerDeck: number | null) => void,
): TemplateResult {
  const current = typeof entry.winnerDeck === "number" ? entry.winnerDeck : null;
  return html`
    <button class="tad-close" id="tadCloseBtn" @click=${close}>Close ×</button>
    <h2 class="chronicles-dialog-heading">Who won?</h2>
    <p class="tad-sub chronicles-dialog-sub">
      ${entry.date ? `${entry.date}. ` : ""}Counts in your pod's standings, not in a deck's own Deck
      log.
    </p>
    ${winnerChoices(entry.decks || [], current, pick)}
    <div id="chronicleWinnerStatus" class="status" role="status"></div>
    ${
      current !== null
        ? html`<button type="button" class="ghost" data-winner="clear" @click=${() => pick(null)}>
            Clear the result
          </button>`
        : nothing
    }
  `;
}

export function ratingTemplate(current: number, pick: (rating: number) => void): TemplateResult {
  return html`${[1, 2, 3, 4, 5].map(
    (rating) => html`
      <button
        type="button"
        data-rate=${rating}
        class=${`ghost chronicles-rating${rating === current ? " chronicles-rating-selected" : ""}`}
        @click=${() => pick(rating)}
      >
        ${rating}
      </button>
    `,
  )}`;
}

/** The player's own saved deck in the battle, for the Spark question. */
export interface SurveyDeck {
  name: string;
  spark: number;
}

const VERDICTS: { value: SparkVerdict; label: string }[] = [
  { value: "stronger", label: "Stronger" },
  { value: "right", label: "About right" },
  { value: "weaker", label: "Weaker" },
];

export function sparkCheckTemplate(
  deck: SurveyDeck,
  current: SparkVerdict | null,
  pick: (verdict: SparkVerdict) => void,
): TemplateResult {
  return html`<label class="chronicles-feedback-label">
      ${`How did ${deck.name} play against its Spark (${deck.spark.toFixed(1)})?`}
    </label>
    <div class="row chronicles-rating-row" role="group" aria-label="Your deck against its Spark">
      ${VERDICTS.map(
        (verdict) =>
          html`<button
            type="button"
            data-verdict=${verdict.value}
            aria-pressed=${verdict.value === current ? "true" : "false"}
            class=${`ghost chronicles-rating${verdict.value === current ? " chronicles-rating-selected" : ""}`}
            @click=${() => pick(verdict.value)}
          >
            ${verdict.label}
          </button>`,
      )}
    </div>`;
}

export function feedbackTemplate(
  close: () => void,
  submit: () => void,
  mine: SurveyDeck | null = null,
  skip: () => void = close,
): TemplateResult {
  return html`
    <button class="tad-close" id="tadCloseBtn" @click=${close}>Close ×</button>
    <h2 class="chronicles-dialog-heading">How was the battle?</h2>
    <p class="chronicles-feedback-intro">Totally optional — skip if you'd rather not.</p>
    <div class="chronicles-feedback-rating">
      <label class="chronicles-feedback-label">Fun</label>
      <div id="funRatingRow" class="row chronicles-rating-row"></div>
    </div>
    <div class="chronicles-feedback-rating">
      <label class="chronicles-feedback-label">Alignment accuracy</label>
      <div id="accuracyRatingRow" class="row chronicles-rating-row"></div>
    </div>
    ${mine ? html`<div class="chronicles-feedback-rating" id="sparkCheckArea"></div>` : nothing}
    <div class="chronicles-feedback-moment">
      <label class="chronicles-feedback-label">Best moment</label>
      <textarea
        id="bestMomentInput"
        class="chronicles-moment-input"
        placeholder="Anything worth remembering?"
      ></textarea>
    </div>
    <div class="row chronicles-feedback-buttons">
      <button id="skipFeedbackBtn" class="ghost" @click=${skip}>Skip</button>
      <button id="submitFeedbackBtn" @click=${submit}>Submit</button>
    </div>
    <div id="feedbackStatus" class="chronicles-feedback-status"></div>
  `;
}
