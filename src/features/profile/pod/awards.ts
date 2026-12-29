// Superlatives as trading cards: the deck's art, a frame in its colours and a crest per award.
import { deckColors, deckColorVars } from "../../../ui/deck-colors.ts";
import { html, nothing, styleMap, svg } from "../../../ui/html.ts";
import { ownerBadge } from "./owner-badge.ts";
import type { PodActions, PodState } from "./state.ts";
import type { Superlative } from "./stats.ts";

/** Crests on a 24 by 24 grid, by award title. */
const CRESTS: Record<string, string> = {
  Fastest: "M13.5 2 5 13.5h5.5L9.5 22 19 9.8h-6z",
  "Most venomous": "M12 2.5c3.6 5 6 8.3 6 11.8a6 6 0 0 1-12 0c0-3.5 2.4-6.8 6-11.8z",
  "Most consistent":
    "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 3a6 6 0 1 1 0 12 6 6 0 0 1 0-12zm0 3.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z",
  "Biggest all-rounder":
    "m12 2.5 2.8 6.2 6.7.7-5 4.5 1.4 6.6L12 17.1l-5.9 3.4 1.4-6.6-5-4.5 6.7-.7z",
  Strangest:
    "M12 5C6.5 5 3 9.5 2 12c1 2.5 4.5 7 10 7s9-4.5 10-7c-1-2.5-4.5-7-10-7zm0 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8zm0 2.2a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6z",
};

const crest = (title: string) =>
  html`<span class="pod-crest" aria-hidden="true"
    >${svg`<svg viewBox="0 0 24 24"><path fill-rule="evenodd" d=${CRESTS[title] || CRESTS["Biggest all-rounder"]!}/></svg>`}</span
  >`;

export function awardCards(state: PodState, awards: readonly Superlative[], actions: PodActions) {
  return html`<div class="pod-awards">
    ${awards.map((award) => {
      const url = state.art.get(award.deck.commander);
      return html`<button
        type="button"
        class="pod-award"
        style=${styleMap(deckColorVars(deckColors([award.deck.identity])))}
        @click=${() => actions.openDeck(award.deck)}
      >
        <span class="pod-award-face">
          <span class="pod-award-art"
            >${url ? html`<img src=${url} alt="" loading="lazy" />` : nothing}</span
          >
          ${crest(award.title)} ${ownerBadge(state, award.deck.owner, award.deck.ownerName, "m")}
          <span class="pod-award-text"
            ><b>${award.title}</b><span>${award.deck.label}</span
            ><small>${award.deck.ownerName}</small><small>${award.detail}</small></span
          >
        </span>
      </button>`;
    })}
  </div>`;
}
