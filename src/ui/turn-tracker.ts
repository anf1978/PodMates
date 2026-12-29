// The turn tracker the in-game companions share: the game turn on a dial, which goes up once every player
// still in has had their turn, and a pip per player (done, taking their turn, still to come). The number is
// keyed so a new turn replays its entrance (turn-tracker.css). Each player's pip carries their cumulative
// turn clock, and the tracker the whole game's.
import { playerAvatar } from "./avatar";
import { html, keyed, type TemplateResult } from "./html";

export interface ClockTime {
  /** Time already spent, in ms. */
  spent: number;
  /** When the stretch under way began (ms since 1970), or null when the clock is stopped. */
  since: number | null;
}

export interface TrackerPip {
  name: string;
  /** The player's account, for their avatar; none for guests and older saved games. */
  uid?: string | null;
  mark: "done" | "now" | "waiting";
  time: ClockTime;
}

export interface TrackerState {
  turn: number;
  over: boolean;
  gameTime: ClockTime;
  pips: readonly TrackerPip[];
}

/** "0:42", "12:05", "1:03:20". */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const [h, m, s] = [Math.floor(total / 3600), Math.floor(total / 60) % 60, total % 60];
  const pad = (n: number): string => String(n).padStart(2, "0");
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

/** An empty clock: `tickClocks()` writes its text, so it can count every second without a
 * re-render (which would reset a number being typed). */
export const clockView = (time: ClockTime): TemplateResult =>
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

const MARK_LABEL = { done: "has had their turn", now: "is up", waiting: "is still to come" };

export function trackerView({ turn, over, gameTime, pips }: TrackerState): TemplateResult {
  return html`<div class=${over ? "mm-turns mm-turns-over" : "mm-turns"} id="mmTurnTracker">
    <div class="mm-turn-dial" aria-hidden="true">
      ${keyed(
        turn,
        html`<span class="mm-turn-shock"></span><span class="mm-turn-num">${String(turn)}</span>`,
      )}
    </div>
    <div class="mm-turn-info">
      <p class="mm-turn-label" role="status">${`${over ? "Final turn" : "Game turn"} ${turn}`}</p>
      <p class="mm-turn-time">Game time ${clockView(gameTime)}</p>
      <ol class="mm-turn-pips">
        ${pips.map(
          ({ name, uid, mark, time }) =>
            html`<li class=${`mm-pip mm-pip-${mark}`} title=${`${name} ${MARK_LABEL[mark]}`}>
              <span class="mm-pip-badge" aria-hidden="true">${playerAvatar(uid, name)}</span>
              <span class="mm-pip-name">${name}</span>
              ${clockView(time)}
            </li>`,
        )}
      </ol>
    </div>
  </div>`;
}
