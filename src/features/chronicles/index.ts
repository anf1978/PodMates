// Pod-scoped history and feedback. Cloud reads/writes go directly through repositories.
import * as chronicles from "../../services/cloud/chronicles";
import { loadPodMembers } from "../../services/cloud/members";
import { liveClearRequest, podStewards } from "../../services/cloud/chronicle-clear";
import { loadPodDoc } from "../../services/cloud/pods";
import { getCurrentUser } from "../../services/cloud/session";
import { PM_LIMITS } from "../../services/cloud/limits";
import { logBattle } from "../../services/cloud/gatherings";
import { reportError } from "../../services/report-error";
import { render } from "../../ui/html";
import { emit, on } from "../../services/events";
import { openTadOverlay, closeTryADeckModal } from "../../ui/tad-modal";
import { showToast } from "../../ui/toast";
import type { GameLength } from "../../services/table-turns";
import { saveSparkCheck } from "../../services/cloud/deck-notes";
import type { DeckRef } from "../../services/cloud/deck-log";
import type { SparkVerdict } from "../../services/cloud/types";
import {
  feedbackTemplate,
  notesTemplate,
  ratingTemplate,
  sparkCheckTemplate,
  winnerTemplate,
  type SurveyDeck,
} from "./dialogs";
import {
  emptyState,
  chronicleDeck,
  battleEntry,
  pendingSurveys,
  surveyDeckFor,
  type Chronicle,
  type ChroniclesState,
  type ChronicleBattle,
  type ChronicleBattleDeck,
} from "./state";
import { historyTemplate, loadingTemplate, PAGE, panelTemplate, podsTemplate } from "./view";
import { openBattlePicture } from "./battle-picture";
import {
  loadSkipped,
  skipSurvey,
  surveysDialogTemplate,
  surveysPanelTemplate,
  type SurveyListActions,
} from "./surveys";
import {
  changeDecks,
  configureBattle,
  confirmEndGathering,
  repeatBattle,
  type BattleRuntime,
} from "./battle";
import { openFinish, type FinishedBattle } from "./finish";
import { clearActions, clearTemplate, type ClearActions } from "./clear";

export interface ChroniclesRuntime extends BattleRuntime {
  podId: () => string | null;
  requireAccount: (what: string) => boolean;
  confirm: (message: string, action: () => Promise<void>) => void;
  confirmDelete: (message: string, action: () => Promise<void>) => void;
  battle: () => { context: ChronicleBattle; decks: ChronicleBattleDeck[] } | null;
  battleLogged: (context: ChronicleBattle, chronicleId: string) => boolean;
}

let runtime: ChroniclesRuntime;
let state: ChroniclesState = emptyState();
let refreshVersion = 0;
/** How many battles the journal shows; back to the first page when the pod changes. */
let shown = PAGE;
let shownPod: string | null = null;
/** The player's pods, to choose between when there are several. */
let myPods: { id: string; name: string }[] = [];
/** Which account and pod `state` belongs to, and whether that journal is still on its way. */
let journalOf = "";
let loading = false;
let offSurveys: (() => void) | undefined;
let offPods: (() => void) | undefined;
let clear: ClearActions;

export function configureChronicles(value: ChroniclesRuntime): void {
  runtime = value;
  configureBattle(
    value,
    () => {
      const battle = runtime.battle();
      if (battle) finishBattle(battle);
    },
    (podId, id) => void openWinnerPicker(podId, id),
  );
  clear = clearActions({
    podId: value.podId,
    requireAccount: value.requireAccount,
    confirm: value.confirm,
    state: () => state,
    refresh: refreshCloudChroniclesCache,
  });
}

/** Rate / Skip for battles on a "Battles to rate" list in `podId`; `after` runs once either is done. */
function surveyActions(podId: string, after: () => void): SurveyListActions {
  return {
    rate: (entry) =>
      showFeedbackSurvey(podId, entry.id, surveyDeckFor(entry, getCurrentUser()?.uid || null), {
        done: after,
        skipped: after,
      }),
    skip: (entry) => {
      skipSurvey(getCurrentUser()?.uid || null, entry.id);
      after();
    },
  };
}

export function renderMatchLog(): void {
  const podId = runtime?.podId() || null;
  if (podId !== shownPod) [shownPod, shown] = [podId, PAGE];
  const pending = podId
    ? pendingSurveys(state.entries, state.uid, loadSkipped(state.uid), Date.now())
    : [];
  // Above the collapsed journal, so it shows on MyPods without opening Chronicles & Stories.
  const surveys = document.getElementById("chroniclesSurveysArea");
  if (surveys)
    render(surveysPanelTemplate(pending, surveyActions(podId || "", renderAfterSurvey)), surveys);
  const podsArea = document.getElementById("chroniclesPods");
  if (podsArea)
    render(
      podsTemplate(myPods, podId, (id) => emit("pods:choose", id)),
      podsArea,
    );
  const area = document.getElementById("matchLogArea");
  if (area)
    render(
      loading
        ? loadingTemplate()
        : historyTemplate(
            state,
            {
              edit: openChronicleNotesEditor,
              remove: confirmDeleteChronicle,
              winner: (id) => {
                const active = runtime.podId();
                if (active) void openWinnerPicker(active, id);
              },
              share: (id) => {
                const entry = state.entries.find((item) => item.id === id);
                if (entry) openBattlePicture(entry);
              },
              more: () => {
                shown += PAGE;
                renderMatchLog();
              },
            },
            shown,
          ),
      area,
    );
  const clearArea = document.getElementById("chroniclesClearArea");
  if (clearArea && clear) render(clearTemplate(state, clear), clearArea);
  // The bell keeps a standing "battles to rate" reminder for this pod (also for the host, who
  // never gets a notice about their own End Gathering).
  if (state.uid && podId && !loading)
    emit("chronicles:pending", {
      uid: state.uid,
      podId,
      count: pending.length,
      latestAt: pending[0]?.createdAt || 0,
    });
}

function renderAfterSurvey(): void {
  renderMatchLog();
  void refreshCloudChroniclesCache();
}

/**
 * The battles still to rate in `podId`, whichever pod is active (from the bell, or right after
 * ending a Gathering, when `onlyIfPending` keeps an empty list from opening).
 */
export async function openSurveys(
  podId: string,
  heading: string,
  onlyIfPending = false,
): Promise<void> {
  const uid = getCurrentUser()?.uid || null;
  if (!uid || !podId) return;
  let entries: Chronicle[] = [];
  try {
    entries = await chronicles.loadAllChronicles(podId);
  } catch (error) {
    reportError(error, { operation: "cloud", userTriggered: true });
    showToast("Could not load the battles: " + errorMessage(error));
    return;
  }
  if (getCurrentUser()?.uid !== uid) return;
  const pending = pendingSurveys(entries, uid, loadSkipped(uid), Date.now());
  if (onlyIfPending && !pending.length) return;
  if (podId === runtime?.podId()) void refreshCloudChroniclesCache();
  const again = (): void => void openSurveys(podId, heading);
  const { modal } = openTadOverlay({ modalStyle: "max-width:460px" });
  render(
    surveysDialogTemplate(heading, pending, closeTryADeckModal, surveyActions(podId, again)),
    modal,
  );
}

export async function refreshCloudChroniclesCache(): Promise<void> {
  const version = ++refreshVersion;
  const podId = runtime.podId();
  const uid = getCurrentUser()?.uid || null;
  const next = emptyState(uid);
  const journal = `${uid}/${podId}`;
  if (journal !== journalOf) {
    // Never one pod's battles under another pod's name while the new ones load.
    journalOf = journal;
    state = emptyState(uid);
    loading = !!uid && !!podId;
    renderMatchLog();
  }
  if (uid && podId) {
    try {
      next.entries = await chronicles.loadAllChronicles(podId);
    } catch (error) {
      reportError(error, { operation: "cloud" });
    }
    try {
      const members = await loadPodMembers(podId);
      next.role = members.find((member) => member.uid === uid)?.role || "member";
    } catch (error) {
      reportError(error, { operation: "cloud" });
    }
    try {
      const pod = await loadPodDoc(podId);
      next.stewards = podStewards(pod);
      next.clearRequest = liveClearRequest(pod);
    } catch (error) {
      reportError(error, { operation: "cloud" });
    }
  }
  // A slow read from the previous pod/account must not replace the current journal.
  if (
    version !== refreshVersion ||
    podId !== runtime.podId() ||
    uid !== (getCurrentUser()?.uid || null)
  )
    return;
  state = next;
  loading = false;
  renderMatchLog();
}

const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

function openChronicleNotesEditor(entryId: string): void {
  const entry = state.entries.find((item) => item.id === entryId);
  const podId = runtime.podId();
  if (!entry || !podId) return;
  const { modal } = openTadOverlay({ modalStyle: "max-width:460px" });
  render(
    notesTemplate(entry, PM_LIMITS.notes, closeTryADeckModal, async () => {
      const input = modal.querySelector<HTMLTextAreaElement>("#chronicleNotesInput")!;
      const button = modal.querySelector<HTMLButtonElement>("#chronicleNotesSaveBtn")!;
      const status = modal.querySelector<HTMLElement>("#chronicleNotesStatus")!;
      button.disabled = true;
      status.className = "status chronicles-notes-status";
      status.textContent = "Saving…";
      try {
        await chronicles.updateChronicleNotes(podId, entryId, input.value);
        if (modal.isConnected) closeTryADeckModal();
        showToast("Notes saved.");
        await refreshCloudChroniclesCache();
      } catch (error) {
        reportError(error, { operation: "cloud", userTriggered: true });
        status.className = "status err chronicles-notes-status";
        status.textContent = "Could not save: " + errorMessage(error);
        button.disabled = false;
      }
    }),
    modal,
  );
  modal.querySelector<HTMLTextAreaElement>("#chronicleNotesInput")?.focus();
}

/** Asks who won a logged battle and saves the answer on its Chronicles entry. */
export async function openWinnerPicker(podId: string, entryId: string): Promise<void> {
  let entry = podId === runtime.podId() ? state.entries.find((e) => e.id === entryId) : undefined;
  if (!entry) {
    // Just logged: the journal may not have caught up yet.
    try {
      entry = (await chronicles.loadAllChronicles(podId)).find((e) => e.id === entryId);
    } catch (error) {
      reportError(error, { operation: "cloud", userTriggered: true });
      showToast("Could not load the battle: " + errorMessage(error));
      return;
    }
  }
  if (!entry) return showToast("That Chronicle entry no longer exists.");
  const { modal } = openTadOverlay({ modalStyle: "max-width:460px" });
  let saving = false;
  const save = async (winnerDeck: number | null): Promise<void> => {
    if (saving) return;
    saving = true;
    const status = modal.querySelector<HTMLElement>("#chronicleWinnerStatus")!;
    status.className = "status";
    status.textContent = "Saving…";
    try {
      await chronicles.setChronicleWinner(podId, entryId, winnerDeck);
      if (modal.isConnected) closeTryADeckModal();
      showToast(winnerDeck === null ? "Result cleared." : "Result saved.");
      if (podId === runtime.podId()) await refreshCloudChroniclesCache();
    } catch (error) {
      reportError(error, { operation: "cloud", userTriggered: true });
      status.className = "status err";
      status.textContent = "Could not save: " + errorMessage(error);
      saving = false;
    }
  };
  render(
    winnerTemplate(entry, closeTryADeckModal, (winnerDeck) => void save(winnerDeck)),
    modal,
  );
}

function confirmDeleteChronicle(entryId: string): void {
  const entry = state.entries.find((item) => item.id === entryId);
  const podId = runtime.podId();
  if (!entry || !podId) return;
  const what = (entry.decks || [])
    .map(chronicleDeck)
    .map((deck) => deck.commander || deck.name)
    .filter(Boolean)
    .slice(0, 4)
    .join(", ");
  runtime.confirmDelete(
    `Delete this Chronicle entry${entry.date ? " from " + entry.date : ""}${what ? " (" + what + ")" : ""}? Its notes and ratings go with it, and this can't be undone. Are you sure?`,
    async () => {
      try {
        await chronicles.deleteChronicleEntry(podId, entryId);
        showToast("Entry deleted.");
        await refreshCloudChroniclesCache();
      } catch (error) {
        reportError(error, { operation: "cloud", userTriggered: true });
        showToast("Could not delete: " + errorMessage(error));
      }
    },
  );
}

/** Saves who won: with the battle itself the first time, on its entry after that. Returns the entry's id. */
export async function saveResult(
  context: ChronicleBattle,
  decks: ChronicleBattleDeck[],
  winnerDeck: number | null,
  length?: GameLength,
): Promise<string> {
  let id = context.loggedChronicleId;
  if (id) await chronicles.setChronicleWinner(context.podId, id, winnerDeck);
  else {
    id = await logBattle(context.podId, context.gatheringId, {
      ...battleEntry(context, decks),
      winnerDeck,
      length,
    });
    runtime.battleLogged(context, id);
  }
  if (context.podId === runtime.podId()) void refreshCloudChroniclesCache();
  return id;
}

/** The battle is over: who won, how fun was it, and what next. */
export function finishBattle(battle: FinishedBattle): void {
  /** A battle resumed on this device becomes the current one, never mixed with another one's decks. */
  const current = (context: ChronicleBattle): void => {
    if (runtime.context() === context) return;
    runtime.clearDecks();
    runtime.setContext(context);
  };
  openFinish(battle, {
    save: saveResult,
    rate: async (podId, id, fun) => {
      await chronicles.addChronicleFeedback(podId, id, { fun, accuracy: null });
      if (podId === runtime.podId()) void refreshCloudChroniclesCache();
    },
    survey: (podId, id, fun, done) => showFeedbackSurvey(podId, id, myBattleDeck(), { fun, done }),
    again: (context) => {
      current(context);
      return repeatBattle();
    },
    change: (context) => {
      current(context);
      return changeDecks();
    },
    end: (context) => {
      current(context);
      confirmEndGathering();
    },
  });
}

/** The signed-in player's own saved deck in the current battle, for the Spark question. */
export function myBattleDeck(): (SurveyDeck & { ref: DeckRef }) | null {
  const me = getCurrentUser()?.uid;
  const deck = me ? runtime?.battle()?.decks.find((d) => d.deckRef?.uid === me) : undefined;
  if (!deck?.deckRef || !Number.isFinite(deck.commandSpark)) return null;
  return {
    ref: { uid: deck.deckRef.uid, id: deck.deckRef.id },
    name: deck.name || deck.commanderLabel || "your deck",
    spark: deck.commandSpark,
  };
}

export function showFeedbackSurvey(
  podId: string,
  chronicleId: string,
  mine: (SurveyDeck & { ref: DeckRef }) | null = myBattleDeck(),
  after: { done?: () => void; skipped?: () => void; fun?: number } = {},
): void {
  let fun = after.fun ?? 0;
  let accuracy = 0;
  let verdict: SparkVerdict | null = null;
  const { modal } = openTadOverlay();
  render(
    feedbackTemplate(
      closeTryADeckModal,
      async () => {
        const bestMoment = modal
          .querySelector<HTMLTextAreaElement>("#bestMomentInput")!
          .value.trim();
        try {
          // The Spark answer goes on the player's own deck (its Deck Log); the ratings on the battle.
          // Best effort: a failed Spark answer never blocks the battle's ratings.
          if (mine && verdict)
            await saveSparkCheck(mine.ref, chronicleId, podId, verdict, mine.spark).catch(
              (error: unknown) => reportError(error, { operation: "cloud" }),
            );
          await chronicles.addChronicleFeedback(podId, chronicleId, {
            fun: fun || null,
            accuracy: accuracy || null,
            bestMoment,
          });
          if (modal.isConnected) closeTryADeckModal();
          showToast("Thanks for the feedback!");
          after.done?.();
        } catch (error) {
          reportError(error, { operation: "cloud", userTriggered: true });
          const status = modal.querySelector<HTMLElement>("#feedbackStatus")!;
          status.textContent = "Could not save: " + errorMessage(error);
          status.className = "status err chronicles-feedback-status";
        }
      },
      mine,
      // Skip from a "Battles to rate" list takes the battle off it (on this device); Close keeps it.
      () => {
        closeTryADeckModal();
        if (!after.skipped) return;
        skipSurvey(getCurrentUser()?.uid || null, chronicleId);
        after.skipped();
      },
    ),
    modal,
  );
  const sparkArea = modal.querySelector<HTMLElement>("#sparkCheckArea");
  const setVerdict = (next: SparkVerdict): void => {
    verdict = next;
    if (mine && sparkArea) render(sparkCheckTemplate(mine, verdict, setVerdict), sparkArea);
  };
  if (mine && sparkArea) render(sparkCheckTemplate(mine, verdict, setVerdict), sparkArea);
  const funRow = modal.querySelector<HTMLElement>("#funRatingRow")!;
  const accuracyRow = modal.querySelector<HTMLElement>("#accuracyRatingRow")!;
  const setFun = (rating: number): void => {
    fun = rating;
    render(ratingTemplate(fun, setFun), funRow);
  };
  const setAccuracy = (rating: number): void => {
    accuracy = rating;
    render(ratingTemplate(accuracy, setAccuracy), accuracyRow);
  };
  setFun(fun);
  setAccuracy(accuracy);
}

export function mount(): void {
  const panel = document.getElementById("matchHistoryPanel");
  if (!panel) return;
  render(panelTemplate(), panel);
  renderMatchLog();
  offPods?.();
  offPods = on("pods:listed", (pods) => {
    myPods = pods;
    renderMatchLog();
  });
  offSurveys?.();
  offSurveys = on(
    "chronicles:surveys",
    ({ podId, heading, onlyIfPending }) => void openSurveys(podId, heading, onlyIfPending),
  );
}
