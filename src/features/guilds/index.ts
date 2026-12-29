// War of the Guilds' public API: the host's "Open the Gates" button under a charted Gathering battle. The game
// itself is a lazy chunk (guilds-screen.ts) that loads on the first tap.
import { html, nothing, render } from "../../ui/html";
import { showToast } from "../../ui/toast";
import { reportError } from "../../services/report-error";
import type { GuildSeat } from "./state";
export type { GuildSeat } from "./state";
export { deckTraits } from "./traits";

export interface GuildBattle {
  /** Identifies the battle the saved game belongs to (the Gathering id). */
  key: string;
  title: string;
  isHost: boolean;
}

export interface GuildPorts {
  /** The charted Gathering battle, or null when there is none. */
  battle(): GuildBattle | null;
  /** How many decks are charted, and the seats made from them (read only when the game opens). */
  deckCount(): number;
  seats(): GuildSeat[];
}

export async function openGuildsGame(battle: GuildBattle, ports: GuildPorts): Promise<void> {
  try {
    const { openGuilds } = await import("./guilds-screen");
    openGuilds(battle, ports.seats());
  } catch (error) {
    reportError(error, { operation: "guilds", userTriggered: true });
    showToast("Could not open War of the Guilds. Check your connection and try again.");
  }
}

/** Reopens a game saved on this device; false when it is gone or can't be read. */
export async function resumeGuildsGame(key: string): Promise<boolean> {
  try {
    const { resumeGuilds } = await import("./guilds-screen");
    return resumeGuilds(key);
  } catch (error) {
    reportError(error, { operation: "guilds", userTriggered: true });
    showToast("Could not open War of the Guilds. Check your connection and try again.");
    return true;
  }
}

/** Renders the launch button into `host`; call the returned function whenever the battle changes. */
export function mountLaunch(host: HTMLElement, ports: GuildPorts): () => void {
  const refresh = (): void => {
    const battle = ports.battle();
    render(
      battle?.isHost && ports.deckCount() >= 2
        ? html`<div class="panel wg-launch">
            <button
              type="button"
              id="guildsLaunchBtn"
              class="wg-launch-btn"
              @click=${() => void openGuildsGame(battle, ports)}
            >
              Open the Gates
            </button>
            <p class="wg-launch-note">
              War of the Guilds: pledge to a guild, complete its secret tasks and rise to win the
              game.
            </p>
          </div>`
        : nothing,
      host,
    );
  };
  refresh();
  return refresh;
}
