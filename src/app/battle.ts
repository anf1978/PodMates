// The battle on the MyPods tab: the decks charted together (Pod Comparison) and, when they came
// from a Gathering, the battle context Chronicles logs against. Gatherings, Chronicles,
// Comparison and the mode switch share it here. No side effects on import.
import type { ComparisonDeck, ComparisonView } from "../features/comparison";
import type { ChronicleBattle } from "../features/chronicles/state";
import { renderMatchLog } from "../features/chronicles";

let context: ChronicleBattle | null = null;
let decks: ComparisonDeck[] | null = null;
let view: ComparisonView | null = null;
/** The compared decks are a Sample a Gathering table (no Gathering behind them). */
let sample = false;
const listeners: (() => void)[] = [];

/** Runs after the battle context or the compared decks change (Mana Maelstrom's launch button). */
export function onBattleChange(listener: () => void): void {
  listeners.push(listener);
}
export const battleChanged = (): void => listeners.forEach((listener) => listener());
const changed = battleChanged;

/** Set right before the results show; null whenever they have no Gathering behind them. */
export const battleContext = (): ChronicleBattle | null => context;
export function setBattleContext(value: ChronicleBattle | null): void {
  context = value;
  changed();
}

/** The decks the Pod Comparison shows, or null when nothing has been compared yet. */
export const podDecks = (): ComparisonDeck[] | null => decks;
export function clearPodDecks(): void {
  decks = null;
  sample = false;
  changed();
}

/** Comparison registers its mounted view (src/app/comparison.ts). */
export function provideComparisonView(value: ComparisonView): void {
  view = value;
}

/** True while the Pod Comparison shows a Sample a Gathering table. */
export const isSampleBattle = (): boolean => sample;

/** Shows decks in the Pod Comparison, strongest first, and refreshes the journal under it.
 * `options.sample` marks a Sample a Gathering table (Mana Maelstrom offers itself for it). */
export function showPodResults(
  results: ComparisonDeck[],
  options: { sample?: boolean } = {},
): { avgSpark: number; spread: number } {
  if (!view) throw new Error("Pod comparison is not mounted.");
  results.sort((a, b) => b.commandSpark - a.commandSpark);
  decks = results;
  sample = !!options.sample;
  const summary = view.show(decks);
  renderMatchLog();
  changed();
  return summary;
}
