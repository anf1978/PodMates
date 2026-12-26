import type { DeckAnalysis } from "../analyze-tallies.ts";
import { axisScore, softCap } from "./shared.ts";
import { comboGroupCredit, versatilityPathCount } from "./versatility-paths.ts";

export function scoreVersatility(agg: DeckAnalysis): number {
  // Blended: how many ways can this deck win, AND how many different jobs can
  // it do along the way. Win paths still anchor the score (a deck with two
  // real win paths should clearly outscore one with a single fragile plan),
  // but functional breadth (ramp/draw/removal/tutor/protection/theme roles/
  // modal cards) separates decks that share the same number of win paths.
  //
  // Non-combo win paths (mill, infect, burn, Voltron, drain, extra turns, and
  // alternate wins at half weight) get flat, capped credit, with each card
  // counted toward one path only and combo pieces not counted again here.
  // Combos get reliability-weighted credit per *group*: combos sharing a
  // non-commander card are one engine, credited at its best line, and each
  // further group counts less (COMBO_GROUP_DECAY). See versatility-paths.ts
  // (change 076) for why: overlapping detections let ordinary tuned decks
  // max both terms and reach 10.
  const winPts = Math.min(versatilityPathCount(agg) * 1.5, 3.0);
  const comboVersatilityPts = Math.min(comboGroupCredit(agg) * 0.7, 2.5);
  // Every deck covers about seven jobs, so breadth counts from there (127).
  const featurePts = softCap((agg.versatilityFeatures || 0) - 7, 0.42, 5);
  const modePts = softCap(agg.versatilityModes, 0.1, 1.4);
  const drawPts = softCap(agg.drawWeighted || agg.draw, 0.045, 0.9);
  // Sacrifice outlets are a real functional-breadth signal previously
  // untracked here entirely -- they let a deck respond to removal by
  // sacrificing in response, and often fuel a second plan (aristocrats)
  // alongside whatever the deck's main gameplan is.
  const sacOutletPts = Math.min((agg.sacOutletsWeighted || agg.sacOutlets || 0) * 0.05, 0.5);
  // (Previously a small, unexplained ramp bonus lived here too -- removed
  // for the same reason as in Consistency: no stated case for why raw ramp
  // count specifically broadens what a deck can DO, versus how fast it
  // gets there, which Speed already covers.)
  const raw = 1.0 + winPts + comboVersatilityPts + featurePts + modePts + drawPts + sacOutletPts;
  return axisScore(raw);
}
