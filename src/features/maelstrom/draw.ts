// Draws a Boon from a tier: weighted towards the player's favoured families, mythics rarer, no
// Boon twice for the same player in one game. Draws any extra Boons it grants; Eye of the Storm
// waits for the player's real d100.
import { BOONS, type Boon, type BoonFamily, type BoonTier } from "../../data/maelstrom-boons";
import type { Rng } from "./dice";

export interface DrawnBoon {
  id: string;
  /** Eye of the Storm: waiting for the player to enter their d100. */
  awaitingRoll?: boolean;
  /** The d100 the player entered for Eye of the Storm. */
  roll?: number;
  /** Boons granted by Grand Bazaar or Eye of the Storm. */
  extras?: DrawnBoon[];
  /** When the extras are a choice rather than a gift. */
  chooseOne?: boolean;
}

const BASE_WEIGHT = 3;
const MYTHIC_WEIGHT = 1;

export function boonWeight(boon: Boon, favoured: readonly BoonFamily[]): number {
  const base = boon.mythic ? MYTHIC_WEIGHT : BASE_WEIGHT;
  return favoured.includes(boon.family) ? base * 2 : base;
}

function pick(
  tier: BoonTier,
  favoured: readonly BoonFamily[],
  exclude: Set<string>,
  rng: Rng,
  allowSpecial: boolean,
): Boon {
  const all = BOONS.filter((b) => b.tier === tier && (allowSpecial || !b.special));
  const fresh = all.filter((b) => !exclude.has(b.id));
  // A player who has seen every Boon in a tier starts that tier over.
  const pool = fresh.length ? fresh : all;
  const total = pool.reduce((sum, b) => sum + boonWeight(b, favoured), 0);
  let ticket = rng() * total;
  for (const boon of pool) {
    ticket -= boonWeight(boon, favoured);
    if (ticket < 0) return boon;
  }
  return pool[pool.length - 1];
}

/** Draws one Boon. `exclude` holds the ids this player has already had; drawn ids are added. */
export function drawBoon(
  tier: BoonTier,
  favoured: readonly BoonFamily[],
  exclude: Set<string>,
  rng: Rng,
  allowSpecial = true,
): DrawnBoon {
  const boon = pick(tier, favoured, exclude, rng, allowSpecial);
  exclude.add(boon.id);
  const drawn: DrawnBoon = { id: boon.id };
  if (boon.special === "bazaar") drawn.extras = two("generous", favoured, exclude, rng);
  if (boon.special === "eye") drawn.awaitingRoll = true;
  return drawn;
}

const two = (t: BoonTier, favoured: readonly BoonFamily[], exclude: Set<string>, rng: Rng) => [
  drawBoon(t, favoured, exclude, rng, false),
  drawBoon(t, favoured, exclude, rng, false),
];

/** Eye of the Storm, once the player has rolled their d100 (1–100). */
export function eyeOfTheStorm(
  drawn: DrawnBoon,
  d100: number,
  favoured: readonly BoonFamily[],
  exclude: Set<string>,
  rng: Rng,
): DrawnBoon {
  const roll = Math.max(1, Math.min(100, Math.round(d100)));
  const rest: DrawnBoon = { id: drawn.id };
  if (roll <= 60) return { ...rest, roll, extras: two("generous", favoured, exclude, rng) };
  const extras = two("extravagant", favoured, exclude, rng);
  return roll <= 95 ? { ...rest, roll, extras, chooseOne: true } : { ...rest, roll, extras };
}
