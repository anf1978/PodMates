// Mana Maelstrom's public API: the host's "Unleash the Storm" button under a charted Gathering
// battle. The game itself is a lazy chunk (maelstrom-screen.ts) that loads on the first tap.
import { html, nothing, render } from "../../ui/html";
import { showToast } from "../../ui/toast";
import { reportError } from "../../services/report-error";
import type { MaelstromDeck } from "./state";
export type { MaelstromDeck } from "./state";

export interface MaelstromBattle {
  /** Identifies the battle the saved game belongs to (the Gathering id). */
  key: string;
  title: string;
  isHost: boolean;
}

export interface MaelstromPorts {
  /** The charted Gathering battle, or null when there is none. */
  battle(): MaelstromBattle | null;
  decks(): MaelstromDeck[];
}

export async function openMaelstromGame(
  battle: MaelstromBattle,
  decks: MaelstromDeck[],
): Promise<void> {
  try {
    const { openMaelstrom } = await import("./maelstrom-screen");
    openMaelstrom(battle, decks);
  } catch (error) {
    reportError(error, { operation: "maelstrom", userTriggered: true });
    showToast("Could not open Mana Maelstrom. Check your connection and try again.");
  }
}

/** Reopens a game saved on this device; false when it is gone or can't be read. */
export async function resumeMaelstromGame(key: string): Promise<boolean> {
  try {
    const { resumeMaelstrom } = await import("./maelstrom-screen");
    return resumeMaelstrom(key);
  } catch (error) {
    reportError(error, { operation: "maelstrom", userTriggered: true });
    showToast("Could not open Mana Maelstrom. Check your connection and try again.");
    return true;
  }
}

/** Renders the launch button into `host`; call the returned function whenever the battle changes. */
export function mountLaunch(host: HTMLElement, ports: MaelstromPorts): () => void {
  const refresh = (): void => {
    const battle = ports.battle();
    const decks = battle?.isHost ? ports.decks() : [];
    render(
      battle?.isHost && decks.length >= 2
        ? html`<div class="panel mm-launch">
            <span class="mm-launch-sparks" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
            <div class="mm-launch-aura">
              <div class="mm-launch-ring">
                <button
                  type="button"
                  id="maelstromLaunchBtn"
                  class="mm-launch-btn"
                  @click=${() => void openMaelstromGame(battle, ports.decks())}
                >
                  Unleash the Storm
                </button>
              </div>
            </div>
            <p class="mm-launch-note">
              Mana Maelstrom: a Boon at every upkeep, bigger for the decks that trail the table.
            </p>
          </div>`
        : nothing,
      host,
    );
  };
  refresh();
  return refresh;
}
