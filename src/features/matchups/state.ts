// Matchup Lab: pure state and wording. Which decks can be picked and how the picker filters them, what a
// simulated result says, and the bars and cards it is drawn from. No DOM.
import type { MatchupResult, SideSummary } from "../../engine";

export type DeckGroup = "mine" | "precon" | "curated" | "podmate";

export interface DeckOption {
  id: string;
  /** Deck name (or the commander when the deck has none). */
  label: string;
  commander: string;
  list: string;
  group: DeckGroup;
  /** Colour identity letters, WUBRG order ("" for colourless). */
  colors: string;
  /** One line under the name: archetype and set, a podmate's name… */
  meta: string;
}

/** A deck as it arrives from storage or the library, where any field can be missing or not a string
 * (decks linked from Moxfield or Archidekt, and decks saved by older versions, may lack a commander). */
export interface RawDeck {
  id: string;
  group: DeckGroup;
  label?: unknown;
  list?: unknown;
  commander?: unknown;
  meta?: unknown;
}

const str = (value: unknown): string => (typeof value === "string" ? value.trim() : "");

/** A pickable deck, or null when it has no decklist. A missing commander is left empty (the deck's
 * commander is then detected from its list) and the label falls back to the commander. */
export function toDeckOption(
  raw: RawDeck,
  colorsOf: (commander: string) => string,
): DeckOption | null {
  const list = str(raw.list);
  if (!list) return null;
  const commander = str(raw.commander);
  let colors = "";
  try {
    colors = commander ? colorsOf(commander) : "";
  } catch {
    colors = "";
  }
  return {
    id: raw.id,
    group: raw.group,
    list,
    commander,
    label: str(raw.label) || commander || "Untitled deck",
    colors,
    meta: str(raw.meta),
  };
}

/** What the tile shows once a deck has been analysed. */
export interface DeckSummary {
  spark: number;
  bracket: string;
}

export interface MatchupEntry {
  mine: DeckOption;
  opponent: DeckOption;
  result: MatchupResult;
}

export type Phase = "closed" | "signedOut" | "loading" | "ready" | "error";

export interface Progress {
  label: string;
  /** 0..1 */
  share: number;
}

export interface MatchupState {
  phase: Phase;
  mine: DeckOption[];
  opponents: DeckOption[];
  mineId: string | null;
  opponentId: string | null;
  summaries: Record<string, DeckSummary | null>;
  /** Opponent ids suggested for the chosen deck, best first. */
  suggested: string[];
  progress: Progress | null;
  /** The matchup on show. */
  current: MatchupEntry | null;
  /** The last gauntlet, toughest opponent first. */
  gauntlet: MatchupEntry[] | null;
  /** Which opponents your deck's gauntlets have used, so each press brings a fresh six. */
  gauntletHistory: GauntletHistory | null;
  /** This visit's single matchups (not gauntlet runs), newest first (at most RECENT_MAX). */
  recent: MatchupEntry[];
  message: string | null;
}

export const RECENT_MAX = 6;
export const GAUNTLET_SIZE = 6;

export const initialState = (): MatchupState => ({
  phase: "closed",
  mine: [],
  opponents: [],
  mineId: null,
  opponentId: null,
  summaries: {},
  suggested: [],
  progress: null,
  current: null,
  gauntlet: null,
  gauntletHistory: null,
  recent: [],
  message: null,
});

const byLabel = (a: DeckOption, b: DeckOption) => a.label.localeCompare(b.label);
const GROUP_ORDER: Record<DeckGroup, number> = { podmate: 0, precon: 1, curated: 2, mine: 3 };

/** Stores the deck lists, keeping still-valid choices; on the first load your first deck is
 * preselected, the opponent is left for the player to choose. */
export function withDecks(
  state: MatchupState,
  mine: DeckOption[],
  opponents: DeckOption[],
): MatchupState {
  const sortedMine = mine.slice().sort(byLabel);
  const sortedOpp = opponents
    .slice()
    .sort((a, b) => GROUP_ORDER[a.group] - GROUP_ORDER[b.group] || byLabel(a, b));
  const valid = (id: string | null, list: DeckOption[]) =>
    id && list.some((d) => d.id === id) ? id : null;
  return {
    ...state,
    phase: sortedMine.length ? "ready" : "error",
    mine: sortedMine,
    opponents: sortedOpp,
    // Your first deck is chosen for you on the first load only, so a cleared choice stays cleared.
    mineId:
      valid(state.mineId, sortedMine) ?? (state.mine.length ? null : (sortedMine[0]?.id ?? null)),
    opponentId: valid(state.opponentId, sortedOpp),
    message: sortedMine.length
      ? null
      : "Save a deck to your account first (Deck chart → Save), then test it here.",
  };
}

export const GROUP_LABELS: Readonly<Record<DeckGroup, string>> = {
  mine: "Your decks",
  podmate: "Podmates",
  precon: "Precons",
  curated: "Curated",
};

export interface PickerFilter {
  query: string;
  group: DeckGroup | "all" | "suggested";
  /** Colours the deck must include. */
  colors: string;
}

/** The decks the picker lists for a filter. "suggested" keeps the suggestion order. */
export function filterDecks(
  options: readonly DeckOption[],
  filter: PickerFilter,
  suggested: readonly string[] = [],
): DeckOption[] {
  const words = filter.query.toLowerCase().split(/\s+/).filter(Boolean);
  const hay = (d: DeckOption) => `${d.label} ${d.commander} ${d.meta}`.toLowerCase();
  let list =
    filter.group === "suggested"
      ? suggested.map((id) => options.find((d) => d.id === id)).filter((d): d is DeckOption => !!d)
      : options.filter((d) => filter.group === "all" || d.group === filter.group);
  if (filter.colors)
    list = list.filter((d) => [...filter.colors].every((c) => d.colors.includes(c)));
  if (words.length) list = list.filter((d) => words.every((w) => hay(d).includes(w)));
  return list;
}

/** How many decks each group holds, for the filter chips. */
export function groupCounts(options: readonly DeckOption[]): Partial<Record<DeckGroup, number>> {
  const out: Partial<Record<DeckGroup, number>> = {};
  for (const d of options) out[d.group] = (out[d.group] || 0) + 1;
  return out;
}

export const pct = (x: number): string => `${Math.round(x * 100)}%`;

export type Tone = "favoured" | "even" | "underdog";

/** The verdict badge and headline. Within 6 points is too close to call. */
export function verdict(result: MatchupResult): { tone: Tone; badge: string; headline: string } {
  const [me, them] = result.sides;
  const gap = me.winRate - them.winRate;
  const games = `${result.games.toLocaleString("en-US")} simulated games`;
  if (Math.abs(gap) < 0.06)
    return {
      tone: "even",
      badge: "Even",
      headline: `Too close to call over ${games}: ${pct(me.winRate)} to ${pct(them.winRate)}.`,
    };
  if (gap > 0)
    return {
      tone: "favoured",
      badge: gap >= 0.3 ? "Strong favourite" : "Favoured",
      headline: `Your deck won ${pct(me.winRate)} of ${games}; the opponent won ${pct(them.winRate)}.`,
    };
  return {
    tone: "underdog",
    badge: gap <= -0.3 ? "Big underdog" : "Underdog",
    headline: `The opponent won ${pct(them.winRate)} of ${games}; your deck won ${pct(me.winRate)}.`,
  };
}

/** The split win bar, in whole percents that add up to 100: yours, undecided, theirs. */
export function winBar(result: MatchupResult): [number, number, number] {
  const a = Math.round(result.sides[0].winRate * 100);
  const b = Math.round(result.sides[1].winRate * 100);
  return [a, Math.max(0, 100 - a - b), b];
}

/** How a side's wins split, largest first, leaving out methods under 2%. */
export function methodShares(side: SideSummary): { label: string; share: number }[] {
  const parts = [
    { label: "Combat", share: side.methods.combat },
    { label: "Combo", share: side.methods.combo },
    { label: "Direct damage", share: side.methods.burn },
    { label: "Mill", share: side.methods.mill },
    { label: "On points", share: side.methods.points },
  ];
  return parts.filter((p) => p.share >= 0.02).sort((a, b) => b.share - a.share);
}

/** A side's key figures, as label/value pairs for its stat card. */
export function statCard(side: SideSummary): [string, string][] {
  const turn = (n: number) => (n ? `Turn ${n}` : "—");
  return [
    ["Going first / second", `${pct(side.winRateFirst)} / ${pct(side.winRateSecond)}`],
    ["Typical winning turn", turn(side.medianWinRound)],
    ["Commander out", side.medianCommanderTurn > 15 ? "Rarely" : turn(side.medianCommanderTurn)],
    ["Board power, turn 6", side.boardRound6.toFixed(1)],
  ];
}

/** The full figures for the Details table: label, yours, theirs. */
export function detailRows(result: MatchupResult): [string, string, string][] {
  const [a, b] = result.sides;
  const both = (f: (s: SideSummary) => string): [string, string] => [f(a), f(b)];
  return [
    ["Won", ...both((s) => pct(s.winRate))],
    ["Won going first", ...both((s) => pct(s.winRateFirst))],
    ["Won going second", ...both((s) => pct(s.winRateSecond))],
    ["Removal per game", ...both((s) => s.removal.toFixed(1))],
    ["Board wipes per game", ...both((s) => s.wipes.toFixed(1))],
    ["Counterspells per game", ...both((s) => s.counters.toFixed(1))],
    ["Combo attempts per game", ...both((s) => s.comboAttempts.toFixed(1))],
    ["Mulligans per game", ...both((s) => s.mulligans.toFixed(1))],
  ];
}

/** Undecided games, when there were any worth mentioning. */
export function unresolvedNote(result: MatchupResult): string | null {
  return result.unresolved >= 0.02
    ? `${pct(result.unresolved)} of games were still even at turn 15 and count for neither deck.`
    : null;
}

/** Adds a matchup to the recent list, replacing an earlier run of the same pair. */
export function addRecent(recent: readonly MatchupEntry[], entry: MatchupEntry): MatchupEntry[] {
  const same = (e: MatchupEntry) =>
    e.mine.id === entry.mine.id && e.opponent.id === entry.opponent.id;
  return [entry, ...recent.filter((e) => !same(e))].slice(0, RECENT_MAX);
}

/** Every possible gauntlet opponent, best first: the suggestions, then podmates' decks, then precons
 * sharing the most colours with yours, then curated decks; never your own list. */
export function gauntletOrder(
  mine: DeckOption,
  opponents: readonly DeckOption[],
  suggested: readonly string[],
): DeckOption[] {
  const out: DeckOption[] = [];
  const add = (d: DeckOption | undefined) => {
    if (d && !out.includes(d) && d.list !== mine.list) out.push(d);
  };
  for (const id of suggested) add(opponents.find((d) => d.id === id));
  for (const d of opponents.filter((o) => o.group === "podmate")) add(d);
  const shared = (d: DeckOption) => [...d.colors].filter((c) => mine.colors.includes(c)).length;
  const byColours = (group: DeckGroup) =>
    opponents
      .filter((o) => o.group === group)
      .sort((a, b) => shared(b) - shared(a) || byLabel(a, b));
  for (const d of byColours("precon")) add(d);
  for (const d of byColours("curated")) add(d);
  return out;
}

/** Which gauntlet rounds a deck has played: the opponents faced since the cycle began and the last round. */
export interface GauntletHistory {
  mineId: string;
  round: number;
  faced: string[];
  last: string[];
}

/** The next GAUNTLET_SIZE opponents: ones not faced yet in this cycle, best first. When every opponent has
 * been faced the cycle starts again, leaving out the round just played where possible (a pool too small
 * for that repeats it rather than playing nothing). */
export function nextGauntlet(
  mine: DeckOption,
  opponents: readonly DeckOption[],
  suggested: readonly string[],
  history: GauntletHistory | null,
): { field: DeckOption[]; history: GauntletHistory } {
  const order = gauntletOrder(mine, opponents, suggested);
  const past = history && history.mineId === mine.id ? history : null;
  let faced = new Set(past?.faced ?? []);
  const last = new Set(past?.last ?? []);
  let fresh = order.filter((d) => !faced.has(d.id));
  if (!fresh.length) {
    faced = new Set();
    fresh = order.filter((d) => !last.has(d.id));
  }
  const field = fresh.slice(0, GAUNTLET_SIZE);
  for (const d of order) {
    if (field.length >= GAUNTLET_SIZE) break;
    if (!field.includes(d) && !last.has(d.id)) field.push(d);
  }
  // Too few opponents to avoid a repeat: play the last ones again rather than nothing.
  for (const d of order) {
    if (field.length >= GAUNTLET_SIZE) break;
    if (!field.includes(d)) field.push(d);
  }
  const ids = field.map((d) => d.id);
  return {
    field,
    history: {
      mineId: mine.id,
      round: (past?.round ?? 0) + 1,
      faced: [...faced, ...ids],
      last: ids,
    },
  };
}

/** Gauntlet results, toughest opponent (your lowest win rate) first. */
export function sortGauntlet(entries: readonly MatchupEntry[]): MatchupEntry[] {
  return entries.slice().sort((x, y) => x.result.sides[0].winRate - y.result.sides[0].winRate);
}
