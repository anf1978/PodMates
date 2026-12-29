// The existing Log/Repeat/New Battle controls, rendered without string HTML.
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
        <button id="battleWinnerBtn" class="ghost" @click=${actions.winner}>Who won?</button>
      </div>`;
    return html`
      <div class="panel chronicles-battle-panel">
        <p class="pm-battle-logged-pop chronicles-battle-heading">Battle logged. What's next?</p>
        <div class="row chronicles-battle-buttons">
          <button id="battleWinnerBtn" @click=${actions.winner}>Who won?</button>
          <button id="repeatBattleBtn" class="ghost" @click=${actions.repeat}>Repeat battle</button>
          <button id="startNewBattleBtn" class="ghost" @click=${actions.startNew}>
            Start new battle
          </button>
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
    Log battle
  </button>`;
}
