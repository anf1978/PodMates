// The turn tracker at the top of the game: the game turn, which goes up once every player still in
// has had their turn, and a pip per player (done, taking their turn, still to come). The number is
// keyed so a new turn replays its entrance (turn-tracker.css).
import { html, keyed, nothing, type TemplateResult } from "../../ui/html";
import { gameTurn, phase, seatLabel, turnProgress, type MaelstromGame } from "./state";

const MARK_LABEL = { done: "has had their turn", now: "is up", waiting: "is still to come" };

export function turnTrackerView(game: MaelstromGame): TemplateResult | typeof nothing {
  if (phase(game) === "setup") return nothing;
  const turn = gameTurn(game);
  const progress = turnProgress(game);
  const over = phase(game) === "over";
  return html`<div class=${over ? "mm-turns mm-turns-over" : "mm-turns"} id="mmTurnTracker">
    <div class="mm-turn-dial" aria-hidden="true">
      ${keyed(
        turn,
        html`<span class="mm-turn-shock"></span><span class="mm-turn-num">${String(turn)}</span>`,
      )}
    </div>
    <div class="mm-turn-info">
      <p class="mm-turn-label" role="status">${`${over ? "Final turn" : "Game turn"} ${turn}`}</p>
      <ol class="mm-turn-pips">
        ${progress.map(
          ({ seat, mark }) =>
            html`<li
              class=${`mm-pip mm-pip-${mark}`}
              title=${`${seatLabel(game, seat)} ${MARK_LABEL[mark]}`}
            >
              <span class="mm-pip-dot" aria-hidden="true"></span>
              <span class="mm-pip-name">${seatLabel(game, seat)}</span>
            </li>`,
        )}
      </ol>
    </div>
  </div>`;
}
