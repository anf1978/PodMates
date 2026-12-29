// The Versus tab: two players facing off, their averages as bars pushing out from the centre.
import { html, nothing, styleMap, type TemplateResult } from "../../../ui/html.ts";
import { podRadar } from "./charts.ts";
import { ownerBadge } from "./owner-badge.ts";
import { section } from "./sections.ts";
import { faceArt, type PodActions, type PodPlayer, type PodState } from "./state.ts";
import {
  averagePace,
  averageSpark,
  axisAverages,
  POD_AXES,
  winStyles,
  type PodDeck,
} from "./stats.ts";

function picker(
  state: PodState,
  side: 0 | 1,
  chosen: [PodPlayer, PodPlayer],
  actions: PodActions,
): TemplateResult {
  return html`<select
    aria-label=${side ? "Second player" : "First player"}
    @change=${(event: Event) => {
      const next = (event.currentTarget as HTMLSelectElement).value;
      const pair: [string, string] = [chosen[0].key, chosen[1].key];
      // Choosing the other side's player swaps the two.
      if (pair[side ? 0 : 1] === next) pair[side ? 0 : 1] = pair[side];
      pair[side] = next;
      actions.update({ versus: pair });
    }}
  >
    ${state.players.map(
      (player) =>
        html`<option value=${player.key} .selected=${player.key === chosen[side].key}>
          ${player.name}
        </option>`,
    )}
  </select>`;
}

function faceOff(state: PodState, chosen: [PodPlayer, PodPlayer], colors: string[]) {
  return html`<div class="pod-faceoff">
    ${chosen.map((player, side) => {
      const url = faceArt(state, player.key);
      return html`<div class=${`pod-face pod-face-${side}`} aria-hidden="true">
          ${url ? html`<img src=${url} alt="" />` : nothing}
        </div>
        <b class=${`pod-face-name pod-face-name-${side}`}
          >${ownerBadge(state, player.key, player.name, "m")}<span>${player.name}</span
          ><i style=${styleMap({ background: colors[side] })}></i
        ></b>`;
    })}
    <strong class="pod-face-vs">VS</strong>
  </div>`;
}

/** Both bars start at the centre and share the 0 to 10 scale; the longer side is ahead. */
function clash(rows: readonly [string, number, number][], colors: string[]) {
  const side = (value: number, other: number, color: string) =>
    html`<span
      class=${`pod-clash-side${value.toFixed(1) > other.toFixed(1) && value > other ? " pod-clash-ahead" : ""}`}
      ><strong>${value.toFixed(1)}</strong
      ><span aria-hidden="true"
        ><i style=${styleMap({ width: `${value * 10}%`, background: color })}></i></span
    ></span>`;
  return html`<ul class="pod-clash">
    ${rows.map(
      ([label, a, b]) =>
        html`<li>
          <span class="pod-clash-label">${label}</span>
          ${side(a, b, colors[0]!)}${side(b, a, colors[1]!)}
        </li>`,
    )}
  </ul>`;
}

export function versusTab(state: PodState, decks: PodDeck[], actions: PodActions): TemplateResult {
  if (state.players.length < 2)
    return html`<p class="pp-empty">
      Two players with shared decks are needed for this. Ask a podmate to save a deck.
    </p>`;
  const find = (key: string | undefined) => state.players.find((player) => player.key === key);
  const chosen: [PodPlayer, PodPlayer] = [
    find(state.versus?.[0]) || state.players[0]!,
    find(state.versus?.[1]) || state.players[1]!,
  ];
  const [mine, theirs] = chosen.map((player) =>
    decks.filter((deck) => deck.owner === player.key),
  ) as [PodDeck[], PodDeck[]];
  // Two players past the end of the palette can share a colour; the second then takes the accent.
  const colors = [chosen[0].color, chosen[1].color];
  if (colors[0] === colors[1]) colors[1] = "var(--cyan)";
  const pair = state.battles?.rivalries.find(
    (row) =>
      (row.a === chosen[0].key && row.b === chosen[1].key) ||
      (row.b === chosen[0].key && row.a === chosen[1].key),
  );
  const wins =
    pair && (pair.a === chosen[0].key ? [pair.aWins, pair.bWins] : [pair.bWins, pair.aWins]);
  const [a, b] = [axisAverages(mine), axisAverages(theirs)];
  const facts: [string, string, string][] = [
    ["Decks", String(mine.length), String(theirs.length)],
    ["Usual win", winStyles(mine)[0]?.name || "–", winStyles(theirs)[0]?.name || "–"],
  ];
  if (wins) facts.unshift(["Wins when both play", String(wins[0]), String(wins[1])]);
  return html`${faceOff(state, chosen, colors)}
    <div class="pod-versus">
      ${picker(state, 0, chosen, actions)}${picker(state, 1, chosen, actions)}
    </div>
    ${section(
      `${chosen[0].name} and ${chosen[1].name}`,
      html`${clash(
          [
            ["Command Spark", averageSpark(mine), averageSpark(theirs)],
            ...POD_AXES.map(({ key, label }): [string, number, number] => [label, a[key], b[key]]),
            ["Pace", averagePace(mine), averagePace(theirs)],
          ],
          colors,
        )}
        <table class="pod-versus-table">
          <tbody>
            ${facts.map(
              ([label, left, right]) =>
                html`<tr>
                  <td>${left}</td>
                  <th scope="row">${label}</th>
                  <td>${right}</td>
                </tr>`,
            )}
          </tbody>
        </table>`,
      pair
        ? `The average of each player's decks. They have shared ${pair.battles} battle${pair.battles === 1 ? "" : "s"}.`
        : "The average of each player's decks.",
    )}
    ${section(
      "Shape against shape",
      podRadar([
        { name: chosen[0].name, color: colors[0]!, values: a },
        { name: chosen[1].name, color: colors[1]!, values: b },
      ]),
    )}`;
}
