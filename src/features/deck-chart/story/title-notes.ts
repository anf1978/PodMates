// Two short lines under the title card, instead of a dialog over the result: the commander was a guess, and the
// list breaks an official rule.
import { html, nothing, render, type TemplateResult } from "../../../ui/html.ts";
import { showLegalityPopup } from "../results/notices.ts";

export interface TitleNotes {
  commanders: readonly string[];
  /** Legends that could lead the deck just as well; empty when the commander wasn't a guess. */
  others: readonly string[];
  violations: readonly string[];
  /** Charts the deck again with this commander. */
  choose(name: string): void;
}

const OTHERS_SHOWN = 4;

export function titleNotesTemplate(notes: TitleNotes): TemplateResult {
  const { commanders, others, violations } = notes;
  const count = violations.length;
  return html`${
    others.length
      ? html`<div class="tc-note">
          <span
            >${`Your list doesn't say who leads it, so PodMates chose ${commanders.join(" / ")}. Is it someone else?`}</span
          >
          <div class="tc-note-choices">
            ${others.slice(0, OTHERS_SHOWN).map((name) => html`<button type="button" class="ghost" @click=${() => notes.choose(name)}>${name}</button>`)}
          </div>
        </div>`
      : nothing
  }${
    count
      ? html`<div class="tc-note tc-note-legal">
          <span
            >${`${count} ${count === 1 ? "thing breaks" : "things break"} the official deck rules`}</span
          >
          <button type="button" class="ghost" @click=${() => showLegalityPopup(violations)}>
            See what
          </button>
        </div>`
      : nothing
  }`;
}

export function renderTitleNotes(notes: TitleNotes): void {
  const area = document.getElementById("titleCardNotes");
  if (area) render(titleNotesTemplate(notes), area);
}
