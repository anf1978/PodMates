// The turn tracker at the top of the game: the game turn, which goes up once every player still in
// has had their turn, and a pip per player (done, taking their turn, still to come). The number is
// keyed so a new turn replays its entrance (turn-tracker.css). Each player's pip carries their
// cumulative turn clock, and the tracker the whole game's.
import { html, keyed, nothing, type TemplateResult } from "../../ui/html";
import {
  gameTurn,
  phase,
  seatLabel,
  turnProgress,
  turnTime,
  type MaelstromGame,
  type TurnTime,
} from "./state";

/** "0:42", "12:05", "1:03:20". */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const [h, m, s] = [Math.floor(total / 3600), Math.floor(total / 60) % 60, total % 60];
  const pad = (n: number): string => String(n).padStart(2, "0");
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

/** An empty clock: `tickClocks()` writes its text, so it can count every second without a
 * re-render (which would reset a mana count being typed). */
export const clockView = (time: TurnTime): TemplateResult =>
  html`<span
    class=${time.since === null ? "mm-clock" : "mm-clock mm-clock-running"}
    data-spent=${String(time.spent)}
    data-since=${time.since === null ? "" : String(time.since)}
  ></span>`;

/** Brings every clock under `root` up to `now`. */
export function tickClocks(root: ParentNode, now = Date.now()): void {
  for (const el of root.querySelectorAll<HTMLElement>(".mm-clock")) {
    const since = el.dataset.since ? Number(el.dataset.since) : null;
    el.textContent = formatClock(Number(el.dataset.spent) + (since === null ? 0 : now - since));
  }
}

/** The whole game's clock: every player's turns, those who left included. */
function gameTime(game: MaelstromGame): TurnTime {
  const times = game.seats.map((_, seat) => turnTime(game, seat));
  return {
    spent: times.reduce((sum, t) => sum + t.spent, 0),
    since: times.find((t) => t.since !== null)?.since ?? null,
  };
}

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
      <p class="mm-turn-time">Game time ${clockView(gameTime(game))}</p>
      <ol class="mm-turn-pips">
        ${progress.map(
          ({ seat, mark }) =>
            html`<li
              class=${`mm-pip mm-pip-${mark}`}
              title=${`${seatLabel(game, seat)} ${MARK_LABEL[mark]}`}
            >
              <span class="mm-pip-dot" aria-hidden="true"></span>
              <span class="mm-pip-name">${seatLabel(game, seat)}</span>
              ${clockView(turnTime(game, seat))}
            </li>`,
        )}
      </ol>
    </div>
  </div>`;
}
