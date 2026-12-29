// Real cards held like a hand. A tap opens the card (the page's [data-card-name] listener).
import { html, nothing, styleMap } from "../../../ui/html.ts";
import type { CardCount } from "./stats.ts";

export function cardFan(
  cards: readonly CardCount[],
  imageOf: (name: string) => string | undefined,
  small = false,
) {
  const middle = (cards.length - 1) / 2;
  return html`<div class=${`pod-fan${small ? " pod-fan-small" : ""}`}>
    ${cards.map((card, i) => {
      const url = imageOf(card.name);
      const turn = i - middle;
      return html`<button
        type="button"
        class="pod-fan-card"
        data-card-name=${card.name}
        aria-label=${`${card.name}, in ${card.count} decks`}
        style=${styleMap({ "--turn": `${turn * 5}deg`, "--drop": `${turn * turn * 4}px`, "--i": String(i) })}
      >
        <span>${card.name}</span>${url ? html`<img src=${url} alt="" loading="lazy" />` : nothing}
        <b>${`×${card.count}`}</b>
      </button>`;
    })}
  </div>`;
}
