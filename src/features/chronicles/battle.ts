// Chronicle battle controls; comparison analysis and Gathering navigation cross explicit ports.
import * as cloud from "../../services/cloud/gatherings";
import { reportError } from "../../services/report-error";
import { render } from "../../ui/html";
import { showToast } from "../../ui/toast";
import { emit } from "../../services/events";
import { battleTemplate } from "./battle-view";
import { watchBattleResults } from "./watch";
import { chronicleDeck, type ChronicleBattle, type ChronicleBattleDeck } from "./state";

export interface BattleRuntime {
  context: () => ChronicleBattle | null;
  setContext: (context: ChronicleBattle | null) => void;
  clearDecks: () => void;
  ready: () => boolean;
  analyze: (list: string, player: string, commander: string) => ChronicleBattleDeck | null;
  colors: readonly string[];
  results: (decks: ChronicleBattleDeck[]) => void;
  openGathering: (podId: string, gatheringId: string) => void;
  confirmAction: (message: string, label: string, action: () => Promise<void>) => void;
}

let runtime: BattleRuntime;
let log: () => void;
let pickWinner: (podId: string, chronicleId: string) => void = () => {};
let stopWatching: (() => void) | undefined;

export function configureBattle(
  value: BattleRuntime,
  logBattle: typeof log,
  winner: typeof pickWinner = () => {},
): void {
  stopResultsPolling();
  runtime = value;
  log = logBattle;
  pickWinner = winner;
}

export function stopResultsPolling(): void {
  stopWatching?.();
  stopWatching = undefined;
}

export function startResultsPolling(): void {
  stopResultsPolling();
  const context = runtime.context();
  if (!context) return;
  stopWatching = watchBattleResults(
    context,
    () => runtime.context() === context,
    (id) => {
      context.loggedChronicleId = id;
      // No survey mid-game: players rate the battle later from Chronicles.
      renderBattleControls();
    },
  );
}

const message = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

export function renderBattleControls(): void {
  const area = document.getElementById("battleControlsArea");
  if (!area) return;
  render(
    battleTemplate(runtime.context(), {
      log,
      winner: () => {
        const context = runtime.context();
        if (context?.loggedChronicleId) pickWinner(context.podId, context.loggedChronicleId);
      },
      repeat: () => void repeatBattle(),
      startNew: () => void changeDecks(),
      end: confirmEndGathering,
    }),
    area,
  );
}

export function confirmEndGathering(): void {
  const context = runtime.context();
  if (!context) return;
  runtime.confirmAction(
    "End this gathering? Everyone still seated will see it’s over next time they check -- this doesn’t delete anything, it just closes it out.",
    "End gathering",
    async () => {
      try {
        await cloud.endGathering(context.podId, context.gatheringId);
        if (runtime.context() === context) {
          runtime.setContext(null);
          stopResultsPolling();
          renderBattleControls();
        }
        showToast("Gathering ended.");
        // The night is over: now is the time to rate its battles.
        emit("chronicles:surveys", {
          podId: context.podId,
          heading: context.gatheringTitle || "This gathering",
          onlyIfPending: true,
        });
      } catch (error) {
        reportError(error, { operation: "cloud", userTriggered: true });
        showToast("Could not end the gathering: " + message(error));
      }
    },
  );
}

/** Charts the same seats and decks again; true once they show. */
export async function repeatBattle(): Promise<boolean> {
  const context = runtime.context();
  if (!context) return false;
  if (!runtime.ready()) {
    showToast("Card database still loading — try again in a moment.");
    return false;
  }
  let gathering;
  try {
    gathering = await cloud.loadGathering(context.podId, context.gatheringId);
  } catch (error) {
    reportError(error, { operation: "cloud", userTriggered: true });
    showToast("Could not repeat the battle: " + message(error));
    return false;
  }
  if (runtime.context() !== context) return false;
  if (!gathering) {
    showToast("This gathering could not be found.");
    return false;
  }
  const decks: ChronicleBattleDeck[] = [];
  for (const key of ["0", "1", "2", "3", "4", "5"]) {
    const seat = gathering.seats?.[key];
    if (!seat?.uid || !seat.deck?.list) continue;
    const result = runtime.analyze(
      seat.deck.list,
      seat.displayName || "",
      typeof seat.deck.commander === "string" ? seat.deck.commander : "",
    );
    if (result) {
      result.uid = seat.guest ? null : seat.uid;
      // The saved deck played, so its Deck Log counts this battle too.
      const { deckRef } = chronicleDeck(seat.deck);
      if (deckRef) result.deckRef = deckRef;
      result.color = runtime.colors[decks.length % runtime.colors.length];
      decks.push(result);
    }
  }
  if (decks.length < 2) {
    showToast("Not enough decks loaded to repeat this battle.");
    return false;
  }
  try {
    await cloud.markGatheringCharted(context.podId, context.gatheringId);
  } catch (error) {
    reportError(error, { operation: "cloud" });
  }
  if (runtime.context() !== context) return false;
  context.ignoreChronicleId = gathering.lastLoggedChronicleId || context.loggedChronicleId || null;
  context.loggedChronicleId = null;
  runtime.results(decks);
  renderBattleControls();
  startResultsPolling();
  return true;
}

/** Empties the seats' decks and goes back to the gathering to pick others. */
export async function changeDecks(): Promise<void> {
  const context = runtime.context();
  if (!context) return;
  try {
    await cloud.resetGatheringDecks(context.podId, context.gatheringId);
  } catch (error) {
    reportError(error, { operation: "cloud", userTriggered: true });
    showToast("Could not start a new battle: " + message(error));
    return;
  }
  if (runtime.context() !== context) return;
  stopResultsPolling();
  runtime.setContext(null);
  runtime.clearDecks();
  renderBattleControls();
  const results = document.getElementById("podResultsSection");
  if (results) results.style.display = "none";
  runtime.openGathering(context.podId, context.gatheringId);
}
