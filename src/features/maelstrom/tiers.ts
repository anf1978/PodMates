// Pure tier rules: how far a player trails the table in deck power (Command Spark) and in mana on
// board sets the odds of each Boon tier, and the tier is rolled; their weakest axis against the
// strongest deck steers the family.
import type { BoonFamily, BoonTier } from "../../data/maelstrom-boons";
import type { Rng } from "./dice";

export type Axis = "speed" | "consistency" | "versatility" | "disruption" | "powerLevel";
export const AXES: readonly Axis[] = [
  "speed",
  "consistency",
  "versatility",
  "disruption",
  "powerLevel",
];
export const AXIS_LABEL: Record<Axis, string> = {
  speed: "Speed",
  consistency: "Consistency",
  versatility: "Versatility",
  disruption: "Disruption",
  powerLevel: "Power Level",
};

/** Families a deck is more likely to draw when this is its weakest axis against the leader. */
export const AXIS_FAMILIES: Record<Axis, readonly BoonFamily[]> = {
  speed: ["mana", "extra"],
  consistency: ["draw", "tutor"],
  versatility: ["recursion", "copy", "wild"],
  disruption: ["removal", "disruption", "counter"],
  powerLevel: ["tokens", "counters", "combat"],
};

export const TIERS: readonly BoonTier[] = ["lesser", "generous", "extravagant"];
export const TIER_LABEL: Record<BoonTier, string> = {
  lesser: "Lesser",
  generous: "Generous",
  extravagant: "Extravagant",
};

export interface TierSeat {
  seat: number;
  spark: number;
  scores: Record<Axis, number>;
}
export interface TierOpponent extends TierSeat {
  /** Mana they entered at the start of their most recent turn, if any yet. */
  lastMana: number | null;
}

export type TierOdds = Record<BoonTier, number>;

export interface TierReading {
  deckGap: number;
  manaGap: number | null;
  /** 0 (level with the table) to 1 (far behind): 40% Spark gap, 60% mana gap. */
  pressure: number;
  odds: TierOdds;
  /** Opponent with the strongest deck (highest Spark). */
  sparkLeader: number | null;
  /** Opponent with the most mana at the start of their last turn. */
  manaLeader: number | null;
  weakestAxis: Axis | null;
  favoured: readonly BoonFamily[];
}

/** A Spark gap of 2.5 or more counts in full (the Pod Comparison calls 1.6 high variance). */
const FULL_SPARK_GAP = 2.5;
/** A mana gap of 6 or more counts in full. */
const FULL_MANA_GAP = 6;

/** How far behind a player is, 0 to 1. Mana weighs more than Spark: Spark never changes during a
 * game, while mana on board shows who is actually behind now. Before anyone else has entered
 * mana only the Spark part counts. */
export function pressure(deckGap: number, manaGap: number | null): number {
  const deck = Math.min(1, deckGap / FULL_SPARK_GAP);
  const mana = Math.min(1, (manaGap ?? 0) / FULL_MANA_GAP);
  return Math.round((0.4 * deck + 0.6 * mana) * 100) / 100;
}

/** Lesser / Generous / Extravagant odds at pressure 0, ½ and 1; in between they slide linearly. */
const ODDS: readonly (readonly number[])[] = [
  [0.7, 0.25, 0.05],
  [0.45, 0.45, 0.1],
  [0.1, 0.5, 0.4],
];

export function tierOdds(p: number): TierOdds {
  const upper = p > 0.5;
  const [from, to] = upper ? [ODDS[1], ODDS[2]] : [ODDS[0], ODDS[1]];
  const t = Math.max(0, Math.min(1, upper ? p * 2 - 1 : p * 2));
  const odds = TIERS.map((_, i) => from[i] + (to[i] - from[i]) * t);
  return { lesser: odds[0], generous: odds[1], extravagant: odds[2] };
}

/** Rolls a tier with these odds. */
export function rollTier(odds: TierOdds, rng: Rng): BoonTier {
  let roll = rng();
  for (const tier of TIERS) {
    roll -= odds[tier];
    if (roll < 0) return tier;
  }
  return odds.extravagant > 0 ? "extravagant" : "generous";
}

const round1 = (value: number): number => Math.round(value * 10) / 10;

export function readTier(
  me: TierSeat,
  mana: number,
  opponents: readonly TierOpponent[],
): TierReading {
  const strongest = opponents.reduce<TierOpponent | null>(
    (best, o) => (!best || o.spark > best.spark ? o : best),
    null,
  );
  const withMana = opponents.filter((o) => o.lastMana !== null);
  const richest = withMana.reduce<TierOpponent | null>(
    (best, o) => (!best || (o.lastMana ?? 0) > (best.lastMana ?? 0) ? o : best),
    null,
  );
  const deckGap = strongest ? Math.max(0, round1(strongest.spark - me.spark)) : 0;
  const manaGap = richest ? Math.max(0, (richest.lastMana ?? 0) - mana) : null;
  let weakestAxis: Axis | null = null;
  if (strongest) {
    let worst = 0;
    for (const axis of AXES) {
      const deficit = strongest.scores[axis] - me.scores[axis];
      if (deficit > worst) {
        worst = deficit;
        weakestAxis = axis;
      }
    }
  }
  const p = pressure(deckGap, manaGap);
  return {
    deckGap,
    manaGap,
    pressure: p,
    odds: tierOdds(p),
    sparkLeader: strongest?.seat ?? null,
    manaLeader: richest?.seat ?? null,
    weakestAxis,
    favoured: weakestAxis ? AXIS_FAMILIES[weakestAxis] : [],
  };
}
