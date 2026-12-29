// The end of a battle in two taps: who won (which saves the battle), then how fun it was. From there the host
// plays again, changes decks or ends the night. A sample table goes through the same steps and saves nothing.
import { deckVars, artReel } from "../../ui/deck-art";
import { html, nothing, render, styleMap, type TemplateResult } from "../../ui/html";
import { closeTryADeckModal, openTadOverlay } from "../../ui/tad-modal";
import { showToast } from "../../ui/toast";
import { reportError } from "../../services/report-error";
import { lengthLabel, type GameLength } from "../../services/table-turns";
import { ratingTemplate, winnerChoices } from "./dialogs";
import {
  battleEntry,
  chronicleDeck,
  type ChronicleBattle,
  type ChronicleBattleDeck,
} from "./state";

export interface FinishedBattle {
  /** The Gathering battle, or null for a sample table. */
  context: ChronicleBattle | null;
  decks: ChronicleBattleDeck[];
  /** How long it took, from Table mode. */
  length?: GameLength;
  /** Not over after all. */
  back?(): void;
  /** Who won has been settled. */
  settled?(): void;
  /** Play again has put the decks back on the table. */
  again?(): void;
}

export interface FinishPorts {
  save(
    context: ChronicleBattle,
    decks: ChronicleBattleDeck[],
    winnerDeck: number | null,
    length?: GameLength,
  ): Promise<string>;
  rate(podId: string, chronicleId: string, fun: number): Promise<void>;
  /** The full survey, starting from this fun rating. */
  survey(podId: string, chronicleId: string, fun: number, done: () => void): void;
  again(context: ChronicleBattle): Promise<boolean>;
  change(context: ChronicleBattle): Promise<void>;
  end(context: ChronicleBattle): void;
}

const SAMPLE: ChronicleBattle = { podId: "", gatheringId: "", participants: [] };
const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

export function openFinish(battle: FinishedBattle, ports: FinishPorts): void {
  const { context } = battle;
  const decks = battleEntry(context ?? SAMPLE, battle.decks).decks ?? [];
  let winner: number | null = null;
  let saved: string | null = null;
  let saving = false;
  let fun = 0;
  let rated = false;
  let modal: HTMLElement;

  const back = (): void => {
    closeTryADeckModal();
    battle.back?.();
  };
  const settle = async (value: number | null): Promise<void> => {
    if (saving) return;
    saving = true;
    const status = modal.querySelector<HTMLElement>("#finishStatus")!;
    status.className = "status";
    status.textContent = context ? "Saving…" : "";
    try {
      if (context) saved = await ports.save(context, battle.decks, value, battle.length);
      winner = value;
      battle.settled?.();
      if (modal.isConnected) paintNext();
    } catch (error) {
      reportError(error, { operation: "cloud", userTriggered: true });
      status.className = "status err";
      status.textContent = "Could not save the battle: " + errorMessage(error);
    } finally {
      saving = false;
    }
  };
  /** The fun rating is sent on the way out, so a wrong tap can be put right first. */
  const sendFun = async (): Promise<void> => {
    if (!context || !saved || !fun || rated) return;
    rated = true;
    try {
      await ports.rate(context.podId, saved, fun);
    } catch (error) {
      rated = false;
      reportError(error, { operation: "cloud", userTriggered: true });
      showToast("Could not save your rating. You'll find the battle under Battles to rate.");
    }
  };
  const leave = (next?: () => void): void => {
    closeTryADeckModal();
    void sendFun().then(next);
  };
  const open = (): void => {
    modal = openTadOverlay({
      modalStyle: "max-width:460px",
      onDismiss: () => (saved || winner !== null ? leave() : back()),
    }).modal;
  };

  function paintWinner(): void {
    render(
      html`<button class="tad-close" id="tadCloseBtn" @click=${back}>Close ×</button>
        <p class="finish-step">Battle over</p>
        <h2 class="finish-title">Who won?</h2>
        <p class="tad-sub">
          ${context ? "Tap the winner. The battle goes into Chronicles straight away." : "Tap the winner. This is a sample, so nothing is saved."}
        </p>
        ${winnerChoices(decks, winner, (value) => void settle(value))}
        <div id="finishStatus" class="status" role="status"></div>
        <div class="finish-more">
          ${
            context && !saved
              ? html`<button
                  type="button"
                  class="ghost"
                  id="finishNoWinnerBtn"
                  @click=${() => void settle(null)}
                >
                  Save without a winner
                </button>`
              : nothing
          }
          ${
            battle.back && !saved
              ? html`<button type="button" class="ghost" id="finishBackBtn" @click=${back}>
                  Not over yet
                </button>`
              : nothing
          }
        </div>`,
      modal,
    );
  }

  function result(): TemplateResult {
    const deck = winner !== null && winner >= 0 ? chronicleDeck(decks[winner]) : null;
    const commander = deck?.commander || "";
    const title = deck
      ? `${deck.player || commander || "They"} won`
      : winner === null
        ? "Battle saved"
        : "A draw";
    return html`<div class="art-banner finish-result" style=${styleMap(deckVars(commander))}>
      ${artReel(commander ? [commander] : [])}
      <p class="finish-step">${context ? "Saved to Chronicles" : "Sample table"}</p>
      <h2 class="finish-title">${title}</h2>
      <p class="finish-detail">
        ${[deck?.player ? commander : "", battle.length ? lengthLabel(battle.length) : ""].filter(Boolean).join(" · ")}
      </p>
    </div>`;
  }

  function paintNext(): void {
    if (!context) {
      render(
        html`<button class="tad-close" id="tadCloseBtn" @click=${() => leave()}>Close ×</button>
          ${result()}
          <p class="finish-detail">
            With a pod of your own, every battle is kept in Chronicles for the whole table.
          </p>
          <button type="button" class="finish-main" @click=${() => leave()}>
            Back to the decks
          </button>`,
        modal,
      );
      return;
    }
    render(
      html`<button class="tad-close" id="tadCloseBtn" @click=${() => leave()}>Close ×</button>
        ${result()}
        <button type="button" class="ghost" id="finishChangeBtn" @click=${paintWinner}>
          Change winner
        </button>
        ${
          rated
            ? nothing
            : html`<h3 class="finish-question">How fun was it?</h3>
                <div class="row chronicles-rating-row finish-fun">
                  ${ratingTemplate(fun, (value) => {
                    fun = value;
                    paintNext();
                  })}
                </div>
                <div class="finish-scale"><span>Not for me</span><span>Brilliant</span></div>
                <button
                  type="button"
                  class="ghost"
                  id="finishMoreBtn"
                  @click=${() =>
                    ports.survey(context.podId, saved!, fun, () => {
                      rated = true;
                      open();
                      paintNext();
                    })}
                >
                  Add a best moment
                </button>`
        }
        <button
          type="button"
          class="finish-main"
          id="finishAgainBtn"
          @click=${() =>
            leave(() => void ports.again(context).then((shown) => shown && battle.again?.()))}
        >
          Play again
        </button>
        <div class="finish-two">
          <button
            type="button"
            class="ghost"
            id="finishDecksBtn"
            @click=${() => leave(() => void ports.change(context))}
          >
            Change decks
          </button>
          <button
            type="button"
            class="ghost"
            id="finishEndBtn"
            @click=${() => leave(() => ports.end(context))}
          >
            End gathering
          </button>
        </div>`,
      modal,
    );
  }

  open();
  paintWinner();
}
