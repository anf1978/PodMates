// Clear Chronicles needs two Stewards (091): one asks, and another agrees before anything is deleted.
import {
  approveChronicleClear,
  cancelChronicleClear,
  requestChronicleClear,
} from "../../services/cloud/chronicle-clear";
import { reportError } from "../../services/report-error";
import { html, nothing, type TemplateResult } from "../../ui/html";
import { showToast } from "../../ui/toast";
import type { ChroniclesState } from "./state";

export interface ClearRuntime {
  podId: () => string | null;
  requireAccount: (what: string) => boolean;
  confirm: (message: string, action: () => Promise<void>) => void;
  state: () => ChroniclesState;
  refresh: () => Promise<void>;
}

export interface ClearActions {
  ask: () => void;
  agree: () => void;
  withdraw: () => void;
}

const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

const isSteward = (state: ChroniclesState): boolean =>
  !!state.uid && (state.role === "leader" || state.role === "co-leader");

export function clearActions(rt: ClearRuntime): ClearActions {
  const run = async (podId: string, act: (podId: string) => Promise<void>, done: string) => {
    try {
      await act(podId);
      showToast(done);
    } catch (error) {
      reportError(error, { operation: "cloud", userTriggered: true });
      showToast("Could not clear: " + errorMessage(error));
    }
    await rt.refresh();
  };
  return {
    ask() {
      if (!rt.requireAccount("chronicles")) return;
      const podId = rt.podId();
      if (!podId) return;
      const state = rt.state();
      if (!isSteward(state)) {
        showToast(
          "Only the pod's Stewards can clear all Chronicles. You can still delete entries from battles you played in.",
        );
        return;
      }
      if (state.stewards.length < 2) {
        showToast(
          "Clearing all Chronicles needs a second Steward to agree. Make a podmate a Co-Steward first.",
        );
        return;
      }
      rt.confirm(
        "Ask another Steward to agree to clearing all Chronicles entries for this pod? Nothing is deleted until they agree.",
        () => run(podId, requestChronicleClear, "Request sent. Another Steward has to agree."),
      );
    },
    agree() {
      const podId = rt.podId();
      if (!podId) return;
      rt.confirm(
        "Agree and clear all Chronicles entries for this pod? This cannot be undone, and affects everyone in the pod.",
        () => run(podId, approveChronicleClear, "Chronicles cleared."),
      );
    },
    withdraw() {
      const podId = rt.podId();
      if (!podId) return;
      const mine = rt.state().clearRequest?.byUid === rt.state().uid;
      void run(podId, cancelChronicleClear, mine ? "Request withdrawn." : "Request declined.");
    },
  };
}

export function clearTemplate(state: ChroniclesState, actions: ClearActions): TemplateResult {
  const request = state.clearRequest;
  if (!request)
    return html`<button id="clearMatchHistoryBtn" class="ghost" @click=${actions.ask}>
      Clear Chronicles
    </button>`;
  const when = new Date(request.at).toLocaleDateString();
  const mine = request.byUid === state.uid;
  const text = `${request.byName || "A Steward"} asked to clear all Chronicles on ${when}. Another Steward has to agree before anything is deleted.`;
  return html`
    <p id="chroniclesClearRequest" class="chronicles-clear-request">${text}</p>
    ${
      mine
        ? html`<button id="chroniclesClearCancelBtn" class="ghost" @click=${actions.withdraw}>
            Withdraw request
          </button>`
        : isSteward(state)
          ? html`<button id="chroniclesClearAgreeBtn" class="ghost" @click=${actions.agree}>
                Agree and clear
              </button>
              <button id="chroniclesClearDeclineBtn" class="ghost" @click=${actions.withdraw}>
                Decline
              </button>`
          : nothing
    }
  `;
}
