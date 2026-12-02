// Draws a Boon from a tier: weighted towards the player's favoured families, mythics rarer, no
// Boon twice for the same player in one game. Rolls the Boon's dice and any extra Boons it grants.
import { BOONS, type Boon, type BoonFamily, type BoonTier } from "../../data/maelstrom-boons";
import { rollDice, type Rng } from "./dice";

export interface DrawnBoon {
  id: string;
  rolls: Record<string, number>;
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
  const drawn: DrawnBoon = { id: boon.id, rolls: rollDice(boon.text, rng) };
  const more = (t: BoonTier): DrawnBoon[] => [
    drawBoon(t, favoured, exclude, rng, false),
    drawBoon(t, favoured, exclude, rng, false),
  ];
  if (boon.special === "bazaar") drawn.extras = more("generous");
  if (boon.special === "eye") {
    const d100 = drawn.rolls.d100;
    if (d100 <= 60) drawn.extras = more("generous");
    else {
      drawn.extras = more("extravagant");
      if (d100 <= 95) drawn.chooseOne = true;
    }
  }
  return drawn;
}
