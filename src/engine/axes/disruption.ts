import type { DeckAnalysis } from "../analyze-tallies.ts";
import { axisScore, softCap } from "./shared.ts";

/**
 * Venom (called Disruption until 127; the stored key is still `disruption`): how much this deck can hurt
 * opponents' plans. Only cards that act on opponents count. Protection (Swiftfoot Boots, Flawless
 * Maneuver) keeps your own plan alive, and Consistency already credits it.
 *
 * Every term is soft-capped, so a deck with twelve free spells still reads as more potent than one with
 * five. Counterspells, stax, discard, mass land destruction, removal, wipes and punishers are weighted by
 * castability; the free / cheap / expensive buckets already sort by cost, so weighting them again would
 * count cost twice.
 */
/**
 * One shared pool for every kind of card in venom.ts (128), so a wider reach cannot stack its way to 10. The
 * base came down from 1.2 by what a typical precon earns from the pool (two such cards, about 0.5): only a
 * deck with more of them than usual gains.
 */
const BASE = 0.7;
const REACH_PER_CARD = 0.3;
const REACH_CAP = 1.6;

export function scoreDisruption(agg: DeckAnalysis): number {
  return axisScore(
    BASE +
      softCap(agg.venomReach, REACH_PER_CARD, REACH_CAP) +
      softCap(agg.venomFree, 1.1, 5) +
      softCap(agg.venomCheap, 0.26, 3) +
      softCap(agg.venomExpensive, 0.1, 1) +
      softCap(agg.counterMagicWeighted || agg.counterMagic, 0.22, 2.2) +
      softCap(agg.staxWeighted || agg.stax, 0.35, 3.5) +
      softCap(agg.discardWeighted || agg.discard, 0.25, 1.8) +
      softCap(agg.mldWeighted || agg.mld, 2.1, 4.5) +
      softCap(agg.removalWeighted || agg.removal, 0.15, 2) +
      softCap(agg.wipeWeighted || agg.wipe, 0.6, 2.6) +
      softCap(agg.punisherWeighted || agg.punisher, 0.2, 1.5) +
      // -1/-1 counters shrink and kill creatures over time.
      softCap(agg.themes.minusCounters, 0.06, 1.5),
  );
}
