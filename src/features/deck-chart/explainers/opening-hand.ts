// The deck's own opening-hand figures under the Speed and Consistency explainers (057).
import type { OpeningHandStats } from "../../../engine/index.ts";

const pct = (share: number) => `${Math.round(share * 100)}%`;

/** One plain sentence for the axis, or null when the deck was not simulated or the axis uses none. */
export function openingHandLine(
  stats: OpeningHandStats | null | undefined,
  key: string,
): string | null {
  if (!stats) return null;
  const games = stats.games.toLocaleString("en-US");
  if (key === "speed") {
    return `In ${games} simulated starts this deck spent ${stats.spentTurns1to4.mean.toFixed(1)} mana on average over turns 1-4 (a typical precon spends about 8.5), and cast its commander by turn 4 in ${pct(stats.commanderByTurn4)} of games.`;
  }
  if (key === "consistency") {
    return `In ${games} simulated starts this deck had a working start ${pct(stats.functionalStart)} of the time and flooded ${pct(stats.flood)} (a typical precon: about 78% and 8%). It kept its first seven cards ${pct(stats.keepFirstSeven)} of the time, made under 3 mana on turn 3 in ${pct(stats.manaStallTurn3)} and could make every colour by turn 3 in ${pct(stats.colorsByTurn3)}.`;
  }
  return null;
}
