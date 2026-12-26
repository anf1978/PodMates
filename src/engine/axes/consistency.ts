import type { DeckAnalysis } from "../analyze-tallies.ts";
import { axisScore, softCap } from "./shared.ts";

/** Working-start minus flood rate of a typical precon in the opening-hand simulation (057). */
export const CONSISTENCY_RELIABILITY_BASELINE = 0.7;

export function scoreConsistency(agg: DeckAnalysis): number {
  // Tutors matter -- castability-weighted, since a tutor is only as good
  // as your ability to actually cast it before the game's decided; theme
  // redundancy and engines help less. Soft caps (127) keep a deck with
  // twelve tutors ahead of one with five.
  const tutorPts = softCap(agg.tutorWeighted || agg.tutor, 0.65, 4);
  const drawPts = softCap(agg.drawWeighted || agg.draw, 0.12, 1.8);
  const redun = softCap(agg.redundancy, 0.085, 1.5);
  const eng = Math.min((agg.engineRatio || 0) * 3.0, 1.2);
  const prot = softCap(agg.protectionWeighted || agg.protection, 0.22, 1.2);
  // (Previously a small, unexplained ramp bonus lived here -- removed. No
  // clear case for why raw ramp count should make a deck more consistent
  // specifically, versus just faster (Speed already covers that), and every
  // other cross-axis signal in this app has a stated reason to be shared.)
  // Mana-base reliability (057): from the Monte Carlo opening hands, the share of games with a working
  // start (kept seven cards, 3+ mana on turn 3, every colour by turn 3) minus the share that flooded
  // (8+ lands seen by turn 6). Rocks, dorks, fast mana and tutors used for lands count, so a low land
  // count backed by fast mana is not punished, but a mana base that stalls or floods is. Centred on
  // the typical precon (0.70): each 0.1 is worth 0.5, from -1.5 (0.40 or worse) to +0.75 (0.85+).
  const oh = agg.openingHand;
  const reliabilityPts = oh
    ? Math.min(
        Math.max((oh.functionalStart - oh.flood - CONSISTENCY_RELIABILITY_BASELINE) * 5, -1.5),
        0.75,
      )
    : 0;
  const raw = 1.5 + tutorPts + drawPts + redun + eng + prot + reliabilityPts;
  return axisScore(raw);
}
