// The battle controls (Battle over, then Play again / Change decks / Change winner), rendered without string HTML.
import { html, nothing, type TemplateResult } from "../../ui/html";
import type { ChronicleBattle } from "./state";

export interface BattleActions {
  log: () => void;
  winner: () => void;
  repeat: () => void;
  startNew: () => void;
  end: () => void;
}

export function battleTemplate(
  context: ChronicleBattle | null,
  actions: BattleActions,
): TemplateResult | typeof nothing {
  if (!context) return nothing;
  if (context.loggedChronicleId) {
    if (!context.isHost)
      return html`<div class="panel chronicles-battle-thanks">
        <p>
          Battle logged — thanks for playing! Rate it later under Battles to rate in Chronicles.
        </p>
      </div>`;
    return html`
      <div class="panel chronicles-battle-panel">
        <p class="pm-battle-logged-pop chronicles-battle-heading">Battle logged. What's next?</p>
        <div class="row chronicles-battle-buttons">
          <button id="repeatBattleBtn" @click=${actions.repeat}>Play again</button>
          <button id="startNewBattleBtn" class="ghost" @click=${actions.startNew}>
            Change decks
          </button>
          <button id="battleWinnerBtn" class="ghost" @click=${actions.winner}>Change winner</button>
        </div>
        <button
          id="endGatheringFromResultsBtn"
          class="ghost chronicles-battle-end"
          @click=${actions.end}
        >
          End gathering
        </button>
      </div>
    `;
  }
  if (!context.isHost)
    return html`<p class="chronicles-battle-waiting">
      ${`Waiting for ${context.hostName || "the host"} to log this battle.`}
    </p>`;
  return html`<button id="logBattleBtn" class="ghost chronicles-battle-log" @click=${actions.log}>
    Battle over
  </button>`;
}
