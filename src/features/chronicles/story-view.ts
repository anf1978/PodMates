// One battle as a page of the pod's story: the winner's art large, the rest as small squares, then how it
// felt (ratings and best moments) and what the pod wrote down. Names and notes are podmates' text, always
// interpolated.
import { playerAvatar } from "../../ui/avatar";
import { deckArt, deckThumb, deckVars } from "../../ui/deck-art";
import { html, nothing, styleMap, type TemplateResult } from "../../ui/html";
import {
  canEditChronicle,
  chronicleDeck,
  feedbackSummary,
  playedLabel,
  winnerLabel,
  type Chronicle,
  type ChronicleDeck,
  type ChroniclesState,
} from "./state";

export interface StoryActions {
  edit(id: string): void;
  remove(id: string): void;
  winner(id: string): void;
  share(id: string): void;
  more(): void;
}

export const deckTitle = (deck: ChronicleDeck): string => deck.commander || deck.name || "?";
const owner = (deck: ChronicleDeck) => ({ uid: deck.uid, name: deck.player || "?" });

/** Five stars, the last one filled in part: 3.5 of 5 is three and a half. */
function stars(score: string): TemplateResult {
  return html`<span
    class="chron-stars"
    style=${styleMap({ "--fill": `${(Number(score) / 5) * 100}%` })}
    aria-hidden="true"
    >★★★★★</span
  >`;
}

function ratings(entry: Chronicle): TemplateResult | typeof nothing {
  const responses = entry.feedbackResponses || [];
  const { fun, accuracy, moments } = feedbackSummary(responses);
  return html`${
    fun || accuracy
      ? html`<div class="chronicles-ratings">
          ${fun ? html`<span>${stars(fun)} ${`Fun: ${fun}/5`}</span>` : nothing}
          ${accuracy ? html`<span>${`Alignment: ${accuracy}/5`}</span>` : nothing}
          <small>${`${responses.length} response${responses.length === 1 ? "" : "s"}`}</small>
        </div>`
      : nothing
  }
  ${moments.map((moment) => html`<blockquote class="chronicles-moments">${moment}</blockquote>`)}`;
}

function deckLine(deck: ChronicleDeck): TemplateResult {
  const spark = typeof deck.spark === "number" ? `Spark ${deck.spark.toFixed(1)}` : "";
  return html`<li>
    ${deckThumb(deck.commander || "", owner(deck))}
    <span
      ><strong>${deckTitle(deck)}</strong
      ><small>${[deck.player, spark].filter(Boolean).join(" · ")}</small></span
    >
  </li>`;
}

export function storyCard(
  entry: Chronicle,
  state: ChroniclesState,
  actions: StoryActions,
): TemplateResult {
  const decks = (entry.decks || []).map(chronicleDeck);
  const won = winnerLabel(entry);
  const champion = decks[entry.winnerDeck ?? -1];
  // Without a winner every deck shares the picture, and is still listed below it.
  const art = champion ? [champion] : decks.slice(0, 6);
  const button = (attribute: string, label: string, act: (id: string) => void, danger = false) =>
    html`<button
      type="button"
      class=${`ghost ${danger ? "chronicles-delete" : "chronicles-edit"}`}
      data-chron=${attribute}
      @click=${() => act(entry.id)}
    >
      ${label}
    </button>`;
  const can = canEditChronicle(entry, state);
  return html`<article
    class="chronicles-entry"
    style=${styleMap(deckVars(...art.map((deck) => deck.commander || "")))}
  >
    <div class="chron-art" aria-hidden="true">
      ${art.map((deck) => deckArt(deck.commander || ""))}
    </div>
    <div class="chron-page">
      <div class="chronicles-date">
        ${[entry.date, playedLabel(entry)].filter(Boolean).join(" · ")}
      </div>
      ${
        won
          ? html`<div class="chronicles-won">
              ${champion ? playerAvatar(champion.uid, champion.player || "?", "m") : nothing}<b
                >${won}</b
              >
            </div>`
          : nothing
      }
      <ul class="chron-decks">
        ${decks.filter((deck) => deck !== champion).map(deckLine)}
      </ul>
      ${ratings(entry)}
      ${entry.notes ? html`<div class="chronicles-notes">${entry.notes}</div>` : nothing}
      <div class="chronicles-actions">
        ${
          can
            ? html`${button("winner", won ? "Change winner" : "Who won?", actions.winner)}
              ${button("edit", entry.notes ? "Edit notes" : "Add notes", actions.edit)}`
            : nothing
        }
        ${decks.length ? button("share", "Share picture", actions.share) : nothing}
        ${can ? button("del", "Delete", actions.remove, true) : nothing}
      </div>
    </div>
  </article>`;
}
