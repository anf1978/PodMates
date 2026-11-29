// Matchup Lab: the pure state and wording. Which decks can be picked, and what a simulated matchup
// result says in plain English. No DOM.
import type { MatchupResult, SideSummary } from "../../engine";

export type DeckGroup = "mine" | "precon" | "curated" | "podmate";

export interface DeckOption {
  id: string;
  label: string;
  list: string;
  commander: string;
  group: DeckGroup;
}

export type Phase = "closed" | "signedOut" | "loading" | "ready" | "running" | "done" | "error";

export interface MatchupState {
  phase: Phase;
  mine: DeckOption[];
  opponents: DeckOption[];
  mineId: string | null;
  opponentId: string | null;
  result: MatchupResult | null;
  /** The two labels the result is for. */
  resultFor: [string, string] | null;
  message: string | null;
}

export const initialState = (): MatchupState => ({
  phase: "closed",
  mine: [],
  opponents: [],
  mineId: null,
  opponentId: null,
  result: null,
  resultFor: null,
  message: null,
});

const byLabel = (a: DeckOption, b: DeckOption) => a.label.localeCompare(b.label);

/** Options sorted for the pickers; the first of each list is preselected. */
export function withDecks(
  state: MatchupState,
  mine: DeckOption[],
  opponents: DeckOption[],
): MatchupState {
  const order: Record<DeckGroup, number> = { podmate: 0, precon: 1, curated: 2, mine: 3 };
  const sortedMine = mine.slice().sort(byLabel);
  const sortedOpp = opponents
    .slice()
    .sort((a, b) => order[a.group] - order[b.group] || byLabel(a, b));
  const keep = (id: string | null, list: DeckOption[]) =>
    id && list.some((d) => d.id === id) ? id : (list[0]?.id ?? null);
  return {
    ...state,
    phase: sortedMine.length ? "ready" : "error",
    mine: sortedMine,
    opponents: sortedOpp,
    mineId: keep(state.mineId, sortedMine),
    opponentId: keep(state.opponentId, sortedOpp),
    message: sortedMine.length
      ? null
      : "Save a deck to your account first (Deck Chart → Save), then test it here.",
  };
}

export const GROUP_LABELS: Readonly<Record<DeckGroup, string>> = {
  mine: "Your decks",
  podmate: "Your podmates' decks",
  precon: "Precons",
  curated: "Curated decks",
};

const pct = (x: number) => `${Math.round(x * 100)}%`;

/** The headline: who came out ahead, and by how much. */
export function headline(result: MatchupResult): string {
  const [me, them] = result.sides;
  const gap = me.winRate - them.winRate;
  const games = `${result.games.toLocaleString("en-US")} simulated games`;
  if (Math.abs(gap) < 0.06)
    return `Too close to call: your deck won ${pct(me.winRate)} and ${them.name} ${pct(them.winRate)} of ${games}.`;
  const lead = gap > 0 ? "Your deck is favoured" : `${them.name} is favoured`;
  return `${lead}: your deck won ${pct(me.winRate)} and ${them.name} ${pct(them.winRate)} of ${games}.`;
}

/** How one side won, as a short phrase ("mostly in combat, 30% by combo"). */
export function howItWins(side: SideSummary): string {
  const parts: [string, number][] = [
    ["in combat", side.methods.combat],
    ["by combo", side.methods.combo],
    ["by direct damage", side.methods.burn],
    ["ahead on points at turn 15", side.methods.points],
  ];
  const shown = parts.filter(([, share]) => share >= 0.05).sort((a, b) => b[1] - a[1]);
  if (!shown.length) return "no wins";
  return shown.map(([label, share]) => `${pct(share)} ${label}`).join(", ");
}

/** The rows of the side-by-side table: label, then each side's value. */
export function detailRows(result: MatchupResult): [string, string, string][] {
  const [a, b] = result.sides;
  const turn = (n: number) => (n ? `turn ${n}` : "never");
  const cmd = (n: number) => (n > 15 ? "not by turn 15" : `turn ${n}`);
  return [
    ["Won", pct(a.winRate), pct(b.winRate)],
    [
      "Won going first / second",
      `${pct(a.winRateFirst)} / ${pct(a.winRateSecond)}`,
      `${pct(b.winRateFirst)} / ${pct(b.winRateSecond)}`,
    ],
    ["Typical winning turn", turn(a.medianWinRound), turn(b.medianWinRound)],
    ["How it won", howItWins(a), howItWins(b)],
    ["Commander usually cast", cmd(a.medianCommanderTurn), cmd(b.medianCommanderTurn)],
    ["Board power on turn 6", a.boardRound6.toFixed(1), b.boardRound6.toFixed(1)],
    [
      "Removal, wipes, counters per game",
      `${a.removal} · ${a.wipes} · ${a.counters}`,
      `${b.removal} · ${b.wipes} · ${b.counters}`,
    ],
    ["Mulligans per game", a.mulligans.toFixed(1), b.mulligans.toFixed(1)],
  ];
}

/** Undecided games, when there were any worth mentioning. */
export function unresolvedNote(result: MatchupResult): string | null {
  return result.unresolved >= 0.02
    ? `${pct(result.unresolved)} of games were still even at turn 15 and count for neither deck.`
    : null;
}
