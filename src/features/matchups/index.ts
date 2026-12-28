// Matchup Lab (MyPods tab): test one of your saved decks against a precon, a curated deck or a podmate's
// shared deck with the engine's matchup simulator (src/engine/matchup), one opponent at a time or as a
// gauntlet of suggested opponents. Signed-in only. Nothing is stored: decks come through ports (saved
// decks, the Try-a-Deck library, podmates' shared decks), results live on screen for this visit. Games
// run in small steps between paints, so the progress bar moves and the page stays responsive.
import { createMatchupRun, type MatchDeck, type MatchupResult } from "../../engine";
import { reportError } from "../../services/report-error";
import { render } from "../../ui/html";
import { openDeckPicker } from "./picker";
import {
  addRecent,
  nextGauntlet,
  initialState,
  sortGauntlet,
  withDecks,
  type DeckOption,
  type DeckSummary,
  type MatchupEntry,
  type MatchupState,
} from "./state";
import { panelView, type MatchupActions } from "./view";

export { toDeckOption } from "./state";
export type { DeckOption, DeckSummary, RawDeck } from "./state";

export interface MatchupPorts {
  /** The card database is loaded. */
  ready(): boolean;
  signedIn(): boolean;
  /** The signed-in player's saved decks. */
  myDecks(): Promise<DeckOption[]>;
  /** Your saved deck with exactly this deck's cards, or null. */
  savedAs(option: DeckOption, saved: DeckOption[]): DeckOption | null;
  /** Precons, curated decks and podmates' shared decks. */
  opponents(): Promise<DeckOption[]>;
  /** A deck the simulator can play, or null when the list does not read. */
  build(option: DeckOption): MatchDeck | null;
  /** Spark and bracket for a deck's tile, or null. */
  describe(option: DeckOption): DeckSummary | null;
  /** Opponent ids to suggest for this deck (closest precons by game plan), best first. */
  suggest(option: DeckOption): Promise<string[]>;
}

export interface MatchupsFeature {
  refresh(): Promise<void>;
  /** Opens the panel with this deck chosen as yours, whether or not it is saved. */
  test(deck: DeckOption): void;
  destroy(): void;
}

/** Games per step between paints. */
const STEP = 40;
const tick = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

export function mount(panel: HTMLElement, ports: MatchupPorts): MatchupsFeature {
  const details = panel.querySelector<HTMLDetailsElement>("details") || null;
  const area = panel.querySelector<HTMLElement>("#matchupsArea") || panel;
  let state: MatchupState = initialState();
  let generation = 0;
  let alive = true;
  /** The deck sent from Deck Chart, offered beside the saved ones, and whether it still has to be chosen. */
  let sent: DeckOption | null = null;
  let choosing = false;
  const draw = () => {
    if (alive) render(panelView(state, actions), area);
  };
  const deck = (list: DeckOption[], id: string | null) => list.find((d) => d.id === id) || null;

  /** Fills in a deck's Spark and bracket once, after the tile has painted. */
  function summarise(option: DeckOption | null): void {
    if (!option || option.id in state.summaries) return;
    state = { ...state, summaries: { ...state.summaries, [option.id]: null } };
    setTimeout(() => {
      let summary: DeckSummary | null = null;
      try {
        summary = ports.describe(option);
      } catch (error) {
        reportError(error, { operation: "matchup" });
      }
      state = { ...state, summaries: { ...state.summaries, [option.id]: summary } };
      draw();
    }, 0);
  }

  async function loadSuggestions(option: DeckOption | null): Promise<void> {
    if (!option) return;
    const run = generation;
    try {
      const ids = await ports.suggest(option);
      if (run !== generation || state.mineId !== option.id) return;
      state = { ...state, suggested: ids };
    } catch (error) {
      reportError(error, { operation: "matchup" });
    }
  }

  /** Plays one matchup in steps, reporting progress as `done + share` of `of` matchups. */
  async function play(
    mine: DeckOption,
    opponent: DeckOption,
    done: number,
    of: number,
    run: number,
  ): Promise<MatchupResult | null> {
    const a = ports.build(mine);
    const b = ports.build(opponent);
    const sim = a && b ? createMatchupRun(a, b) : null;
    if (!sim) return null;
    while (sim.played < sim.total) {
      sim.step(STEP);
      const label =
        of > 1
          ? `Gauntlet: ${opponent.label} (${done + 1} of ${of})`
          : `Playing ${sim.played} of ${sim.total} games…`;
      state = { ...state, progress: { label, share: (done + sim.played / sim.total) / of } };
      draw();
      await tick();
      if (run !== generation) return null;
    }
    return sim.result();
  }

  const failed = (error: unknown) => {
    reportError(error, { operation: "matchup", userTriggered: true });
    state = { ...state, progress: null, message: "The simulation failed. Try again." };
    draw();
  };

  const actions: MatchupActions = {
    chooseMine() {
      openDeckPicker({
        title: "Choose your deck",
        options: state.mine,
        selected: state.mineId,
        suggested: [],
        onPick(id) {
          state = { ...state, mineId: id, suggested: [], gauntlet: null };
          const chosen = deck(state.mine, id);
          summarise(chosen);
          void loadSuggestions(chosen);
          draw();
        },
      });
    },
    chooseOpponent() {
      openDeckPicker({
        title: "Choose an opponent",
        options: state.opponents,
        selected: state.opponentId,
        suggested: state.suggested,
        onPick(id) {
          state = { ...state, opponentId: id };
          summarise(deck(state.opponents, id));
          draw();
        },
      });
    },
    run() {
      const mine = deck(state.mine, state.mineId);
      const opponent = deck(state.opponents, state.opponentId);
      if (!mine || !opponent || state.progress) return;
      const run = ++generation;
      state = { ...state, message: null, gauntlet: null };
      play(mine, opponent, 0, 1, run)
        .then((result) => {
          if (run !== generation) return;
          if (!result) {
            state = {
              ...state,
              progress: null,
              message:
                "One of these decks has fewer than 40 cards PodMates can read, so it can't be simulated.",
            };
          } else {
            const entry: MatchupEntry = { mine, opponent, result };
            state = {
              ...state,
              progress: null,
              current: entry,
              recent: addRecent(state.recent, entry),
            };
          }
          draw();
        })
        .catch(failed);
    },
    gauntlet() {
      const mine = deck(state.mine, state.mineId);
      if (!mine || state.progress) return;
      const { field, history } = nextGauntlet(
        mine,
        state.opponents,
        state.suggested,
        state.gauntletHistory,
      );
      if (!field.length) return;
      const run = ++generation;
      state = { ...state, message: null, current: null, gauntlet: null, gauntletHistory: history };
      (async () => {
        const entries: MatchupEntry[] = [];
        for (const [i, opponent] of field.entries()) {
          const result = await play(mine, opponent, i, field.length, run);
          if (run !== generation) return;
          if (result) entries.push({ mine, opponent, result });
        }
        state = {
          ...state,
          progress: null,
          gauntlet: sortGauntlet(entries),
          message: entries.length ? null : "None of these decks could be simulated.",
        };
        draw();
      })().catch(failed);
    },
    clear(side) {
      if (state.progress) return;
      state =
        side === "mine"
          ? { ...state, mineId: null, suggested: [], gauntlet: null }
          : { ...state, opponentId: null };
      draw();
    },
    startOver() {
      if (state.progress) return;
      state = {
        ...state,
        mineId: null,
        opponentId: null,
        suggested: [],
        current: null,
        gauntlet: null,
        gauntletHistory: null,
        message: null,
      };
      draw();
    },
    retry() {
      void refresh();
    },
    open(entry) {
      state = { ...state, current: entry, opponentId: entry.opponent.id, mineId: entry.mine.id };
      draw();
      area.querySelector(".mu-result")?.scrollIntoView({ block: "nearest" });
    },
  };

  /** While the panel is open and the card database is still loading, checks again every second. */
  let waitTimer: ReturnType<typeof setTimeout> | null = null;

  async function refresh(): Promise<void> {
    const run = ++generation;
    if (waitTimer) clearTimeout(waitTimer);
    waitTimer = null;
    if (!ports.signedIn()) {
      state = { ...initialState(), phase: "signedOut" };
      draw();
      return;
    }
    if (!ports.ready()) {
      state = { ...state, phase: "loading", message: null };
      draw();
      waitTimer = setTimeout(() => {
        waitTimer = null;
        if (alive && run === generation && (!details || details.open)) void refresh();
      }, 1000);
      return;
    }
    if (state.phase !== "ready") {
      state = { ...state, phase: "loading", message: null };
      draw();
    }
    // Your decks and the opponents load on their own, so one failing does not hide the other.
    const [mineResult, oppResult] = await Promise.allSettled([ports.myDecks(), ports.opponents()]);
    if (run !== generation) return;
    for (const r of [mineResult, oppResult])
      if (r.status === "rejected")
        reportError(r.reason, { operation: "matchup", userTriggered: true });
    const mine = mineResult.status === "fulfilled" ? mineResult.value : [];
    const opponents = oppResult.status === "fulfilled" ? oppResult.value : [];
    const saved = sent && ports.savedAs(sent, mine);
    if (sent && (choosing || state.mineId === sent.id)) {
      const id = (saved ?? sent).id;
      // Results on show belong to the deck that was chosen before.
      if (choosing && id !== state.mineId)
        state = { ...state, suggested: [], current: null, gauntlet: null };
      state = { ...state, mineId: id };
    }
    choosing = false;
    state = withDecks(
      { ...state, progress: null },
      sent && !saved ? [sent, ...mine] : mine,
      opponents,
    );
    if (mineResult.status === "rejected")
      state = { ...state, phase: "error", message: "Couldn't load your saved decks." };
    else if (oppResult.status === "rejected")
      state = { ...state, message: "Couldn't load the opponents (precons and podmates' decks)." };
    const chosen = deck(state.mine, state.mineId);
    summarise(chosen);
    summarise(deck(state.opponents, state.opponentId));
    draw();
    await loadSuggestions(chosen);
    draw();
  }

  const onToggle = () => {
    if (details?.open) void refresh();
  };
  details?.addEventListener("toggle", onToggle);

  return {
    refresh,
    test(deck) {
      sent = deck;
      choosing = true;
      // Opening the panel loads the decks; one already open has to be told.
      if (details && !details.open) details.open = true;
      else void refresh();
    },
    destroy() {
      generation++;
      alive = false;
      if (waitTimer) clearTimeout(waitTimer);
      details?.removeEventListener("toggle", onToggle);
      render(panelView({ ...initialState(), phase: "closed" }, actions), area);
    },
  };
}
