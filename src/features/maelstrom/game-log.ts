// Mana Maelstrom's lower panels: the players still in the game and the Storm log.
import { boonById } from "../../data/maelstrom-boons";
import { html, type TemplateResult } from "../../ui/html";
import type { DrawnBoon } from "./draw";
import { phase, seatLabel, type MaelstromGame, type Turn } from "./state";
import { TIER_LABEL } from "./tiers";
import type { ViewActions } from "./view";

// Boons are dealt "resolved"; the table plays any counter for real. "countered" is from older games.
const OUTCOME: Record<Turn["outcome"], string> = {
  stack: " (waiting for the d100)",
  resolved: "",
  countered: " (countered)",
};

export function logView(game: MaelstromGame): TemplateResult {
  const name = (d: DrawnBoon): string =>
    [boonById(d.id)?.name ?? d.id, ...(d.extras ?? []).map(name)].join(" + ");
  return html`<details class="mm-log">
    <summary>${`Storm log (${game.turns.length})`}</summary>
    ${
      game.turns.length
        ? html`<ol class="mm-log-list">
            ${[...game.turns]
              .reverse()
              .map(
                (t) =>
                  html`<li class=${`mm-log-${t.outcome}`}>
                    ${`Turn ${t.round} · ${seatLabel(game, t.seat)} · ${TIER_LABEL[t.tier]} · ${name(t.boon)}${OUTCOME[t.outcome]}`}
                  </li>`,
              )}
          </ol>`
        : html`<p class="mm-small">No Boons yet.</p>`
    }
  </details>`;
}

export function tableView(game: MaelstromGame, a: ViewActions): TemplateResult {
  const locked = phase(game) === "stack";
  return html`<details class="mm-table">
    <summary>Players still in the game</summary>
    ${game.seats.map(
      (deck, i) =>
        html`<label class="mm-out">
          <input
            type="checkbox"
            .checked=${!game.out.includes(i)}
            ?disabled=${locked}
            @change=${() => a.toggleOut(i)}
          />
          ${`${seatLabel(game, i)} · ${deck.commander}`}
        </label>`,
    )}
  </details>`;
}
