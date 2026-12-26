// The deck's own simulation figures under the Speed and Consistency explainers (057, 129).
import { SPEED_WIN_TURN_BASELINE, winSpeedPoints } from "../../../engine/index.ts";
import type { OpeningHandStats, WinMethod, WinSpeed } from "../../../engine/index.ts";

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

const METHODS: Record<WinMethod, string> = {
  combat: "attacking",
  combo: "a combo",
  burn: "direct damage",
  mill: "milling",
  points: "attacking",
};

/** How soon the deck wins and what that does to Speed, or null for other axes and undersized decks. */
export function winSpeedLine(
  agg: { winSpeed?: WinSpeed | null } | null | undefined,
  key: string,
): string | null {
  if (key !== "speed" || !agg || agg.winSpeed === undefined) return null;
  const win = agg.winSpeed;
  if (!win)
    return "PodMates could not simulate how this deck wins, so that part adds nothing to its Speed and takes nothing away.";
  const points = winSpeedPoints(win.turn);
  const effect =
    Math.abs(points) < 0.05
      ? "about the same as a typical precon, so Speed is unchanged by it"
      : `${points > 0 ? "adding" : "costing"} ${Math.abs(points).toFixed(1)} Speed before rounding`;
  return `In ${win.games} simulated games against an opponent who does nothing, this deck won around turn ${win.turn.toFixed(1)} on average, mostly by ${METHODS[win.method]} (a typical precon: turn ${SPEED_WIN_TURN_BASELINE}), ${effect}.`;
}
