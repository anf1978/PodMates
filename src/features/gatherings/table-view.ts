// The table seen from above: a chair for everyone seated, holding their commander's art once a deck is picked.
// A picture only (the seats below it carry the names and the buttons), so screen readers skip it.
import { playerAvatar } from "../../ui/avatar";
import { deckArt, deckVars } from "../../ui/deck-art";
import { html, nothing, styleMap, type TemplateResult } from "../../ui/html";
import type { Gathering } from "../../services/cloud/gatherings";
import type { GatheringSeat } from "../../services/cloud/types";
import { gatheringRsvpOf, occupied } from "./state";

export const seatCommander = (seat: GatheringSeat): string =>
  seat.deck ? String(seat.deck.commander || "") : "";

/** Where chair `i` of `count` stands, in percent of the picture, clockwise from the bottom. */
export function chairAt(i: number, count: number): { left: string; top: string } {
  const angle = Math.PI / 2 + (i / count) * Math.PI * 2;
  const at = (middle: number, reach: number, part: number) =>
    `${Math.round((middle + reach * part) * 10) / 10}%`;
  return { left: at(50, 38, Math.cos(angle)), top: at(50, 34, Math.sin(angle)) };
}

export function tableView(g: Gathering): TemplateResult {
  const seated = occupied(g).filter(({ s }) => gatheringRsvpOf(s) !== "declined");
  const ready = seated.filter(({ s }) => s.deck).length;
  return html`<div class="g-table" aria-hidden="true">
    <div class="g-table-top">
      <strong>${`${ready} of ${seated.length}`}</strong><span>decks ready</span>
    </div>
    ${seated.map(({ s }, i) => {
      const commander = seatCommander(s);
      const waiting = gatheringRsvpOf(s) === "invited";
      return html`<div
        class=${`g-chair${s.deck ? " g-chair-ready" : ""}${waiting ? " g-chair-waiting" : ""}`}
        style=${styleMap({ ...deckVars(commander), ...chairAt(i, seated.length) })}
      >
        ${s.deck ? html`<span class="g-chair-art">${deckArt(commander)}</span>` : nothing}
        ${playerAvatar(s.guest ? null : s.uid, s.displayName || "Podmate", "m")}
      </div>`;
    })}
  </div>`;
}
