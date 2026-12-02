// Pure tier rules: how far a player trails the table in deck power (Command Spark) and in mana on
// board decides the Boon tier; their weakest axis against the strongest deck steers the family.
import type { BoonFamily, BoonTier } from "../../data/maelstrom-boons";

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

export interface TierReading {
  tier: BoonTier;
  deckGap: number;
  manaGap: number | null;
  deckPoints: number;
  manaPoints: number;
  /** Opponent with the strongest deck (highest Spark). */
  sparkLeader: number | null;
  /** Opponent with the most mana at the start of their last turn. */
  manaLeader: number | null;
  weakestAxis: Axis | null;
  favoured: readonly BoonFamily[];
}

/** Spark gap bands sit around the Pod Comparison's 0.8 (balanced) and 1.6 (high variance). */
export function deckPoints(gap: number): number {
  if (gap >= 2) return 3;
  if (gap >= 1.2) return 2;
  if (gap >= 0.6) return 1;
  return 0;
}

export function manaPoints(gap: number | null): number {
  if (gap === null) return 0;
  if (gap >= 6) return 3;
  if (gap >= 4) return 2;
  if (gap >= 2) return 1;
  return 0;
}

export function tierFromPoints(points: number): BoonTier {
  if (points >= 4) return "extravagant";
  if (points >= 2) return "generous";
  return "lesser";
}

/** A natural 20 on the Storm Surge raises the tier one step. */
export function surgeTier(tier: BoonTier, surge: number): BoonTier {
  if (surge !== 20) return tier;
  return TIERS[Math.min(TIERS.length - 1, TIERS.indexOf(tier) + 1)];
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
  const dp = deckPoints(deckGap);
  const mp = manaPoints(manaGap);
  return {
    tier: tierFromPoints(dp + mp),
    deckGap,
    manaGap,
    deckPoints: dp,
    manaPoints: mp,
    sparkLeader: strongest?.seat ?? null,
    manaLeader: richest?.seat ?? null,
    weakestAxis,
    favoured: weakestAxis ? AXIS_FAMILIES[weakestAxis] : [],
  };
}
