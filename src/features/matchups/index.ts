// Matchup Lab (MyPods tab): test one of your saved decks against a precon, a curated deck or a podmate's
// shared deck with the engine's matchup simulator (src/engine/matchup). Signed-in only. Nothing is
// stored: decks come from the saved-deck services and the Try-a-Deck library through ports, and the
// result lives only on screen. The panel loads its decks the first time it is opened, and again on each
// later open.
import { simulateMatchup, type MatchDeck } from "../../engine";
import { reportError } from "../../services/report-error";
import { render } from "../../ui/html";
import { initialState, withDecks, type DeckOption, type MatchupState } from "./state";
import { panelView, type MatchupActions } from "./view";

export type { DeckOption } from "./state";

export interface MatchupPorts {
  /** The card database is loaded. */
  ready(): boolean;
  signedIn(): boolean;
  /** The signed-in player's saved decks. */
  myDecks(): Promise<DeckOption[]>;
  /** Precons, curated decks and podmates' shared decks. */
  opponents(): Promise<DeckOption[]>;
  /** A deck the simulator can play, or null when the list does not read. */
  build(option: DeckOption): MatchDeck | null;
}

export interface MatchupsFeature {
  refresh(): Promise<void>;
  destroy(): void;
}

export function mount(panel: HTMLElement, ports: MatchupPorts): MatchupsFeature {
  const details = panel.querySelector<HTMLDetailsElement>("details") || null;
  const area = panel.querySelector<HTMLElement>("#matchupsArea") || panel;
  let state: MatchupState = initialState();
  let generation = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const draw = () => render(panelView(state, actions), area);
  const find = (list: DeckOption[], id: string | null) => list.find((d) => d.id === id) || null;

  const actions: MatchupActions = {
    pickMine(id) {
      state = { ...state, mineId: id };
      draw();
    },
    pickOpponent(id) {
      state = { ...state, opponentId: id };
      draw();
    },
    run() {
      const mine = find(state.mine, state.mineId);
      const opponent = find(state.opponents, state.opponentId);
      if (!mine || !opponent || state.phase === "running") return;
      state = { ...state, phase: "running", message: "Playing 400 games…", result: null };
      draw();
      const run = ++generation;
      // Let the "Simulating…" state paint before the CPU-bound run.
      timer = setTimeout(() => {
        timer = null;
        if (run !== generation) return;
        try {
          const a = ports.build(mine);
          const b = ports.build(opponent);
          const result = a && b ? simulateMatchup(a, b) : null;
          state = result
            ? {
                ...state,
                phase: "done",
                result,
                resultFor: [mine.label, opponent.label],
                message: null,
              }
            : {
                ...state,
                phase: "ready",
                message:
                  "One of these decks has fewer than 40 cards PodMates can read, so it can't be simulated.",
              };
        } catch (error) {
          reportError(error, { operation: "matchup", userTriggered: true });
          state = { ...state, phase: "ready", message: "The simulation failed. Try again." };
        }
        draw();
      }, 30);
    },
  };

  async function refresh(): Promise<void> {
    const run = ++generation;
    if (!ports.signedIn()) {
      state = { ...initialState(), phase: "signedOut" };
      draw();
      return;
    }
    if (!ports.ready()) {
      state = {
        ...state,
        phase: "error",
        message: "Card database still loading — try again in a moment.",
      };
      draw();
      return;
    }
    state = { ...state, phase: "loading", message: null };
    draw();
    try {
      const [mine, opponents] = await Promise.all([ports.myDecks(), ports.opponents()]);
      if (run !== generation) return;
      state = withDecks(state, mine, opponents);
    } catch (error) {
      reportError(error, { operation: "matchup", userTriggered: true });
      if (run !== generation) return;
      state = { ...state, phase: "error", message: "Couldn't load the decks. Try again." };
    }
    draw();
  }

  const onToggle = () => {
    if (details?.open) void refresh();
  };
  details?.addEventListener("toggle", onToggle);

  return {
    refresh,
    destroy() {
      generation++;
      if (timer) clearTimeout(timer);
      details?.removeEventListener("toggle", onToggle);
      render(nothingTemplate(), area);
    },
  };
}

const nothingTemplate = () =>
  panelView(
    { ...initialState(), phase: "closed" },
    {
      pickMine() {},
      pickOpponent() {},
      run() {},
    },
  );
