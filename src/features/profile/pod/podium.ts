// The top of the pod's standings: up to three winners on their steps, with their usual commander.
import { html, nothing, styleMap } from "../../../ui/html.ts";
import type { Standing } from "./battles.ts";
import { ownerBadge } from "./owner-badge.ts";
import { faceArt, playerColor, type PodState } from "./state.ts";

const same = (a: Standing, b: Standing) => a.wins === b.wins && a.decided === b.decided;
export const winRate = (row: Standing): string => `${Math.round((row.wins / row.decided) * 100)}%`;

/** Players with a win, at most three. Equal records share a place. */
export function podiumPlaces(standings: readonly Standing[]): { row: Standing; place: number }[] {
  return standings
    .filter((row) => row.wins > 0)
    .slice(0, 3)
    .map((row) => ({ row, place: standings.findIndex((other) => same(other, row)) + 1 }));
}

export function podium(state: PodState, places: ReturnType<typeof podiumPlaces>) {
  return html`<ol class="pod-podium">
    ${places.map(({ row, place }, i) => {
      const url = faceArt(state, row.key);
      return html`<li class=${`pod-step pod-step-${place} pod-seat-${i + 1}`}>
        <span class="pod-step-art" style=${styleMap({ borderColor: playerColor(state, row.key) })}
          >${url ? html`<img src=${url} alt="" />` : nothing}</span
        >
        ${ownerBadge(state, row.key, row.name, "m")}
        <strong>${row.name}</strong>
        <span class="pod-step-block"
          ><b>${place}</b><span>${`${row.wins} of ${row.decided}`}</span
          ><span>${winRate(row)}</span></span
        >
      </li>`;
    })}
  </ol>`;
}
