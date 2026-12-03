// The radar ("radial") chart area: the SVG from src/ui/radar-chart.ts, the scores as plain text
// (that list grows with the Text size setting), Spark, the commander track-record badge, the
// reference-set caption and the mount point for the Impact caption. The tier (from the Spark
// percentile) dresses the radar, the Spark seal and the score bars (chart-vfx.css).

import type { SparkDiscrepancy } from "../../../engine/commander-tiers.ts";
import type { AxisScores } from "../../../services/current-chart.ts";
import { ordinal } from "../../../ui/format.ts";
import { html, nothing, styleMap, svg, trustedHtml } from "../../../ui/html.ts";
import type { TemplateResult } from "../../../ui/html.ts";
import { radarChartSvg, type RadarTier } from "../../../ui/radar-chart.ts";
// The button without its own leading space, so the label before it stays one text node.
import { explainerButton } from "../view.ts";

export const AXES = [
  { key: "speed", label: "Speed", short: "Speed" },
  { key: "consistency", label: "Consistency", short: "Consist." },
  { key: "versatility", label: "Versatility", short: "Versat." },
  { key: "disruption", label: "Disruption", short: "Disrupt." },
  { key: "powerLevel", label: "Power Level", short: "Power" },
] as const;

export interface RadarInput {
  scores: AxisScores;
  commandSpark: number;
  tierDiscrepancy: SparkDiscrepancy | null;
  /** Whether to leave room for the Impact caption (only when a deck analysis exists). */
  withImpact: boolean;
  boxWidth: number;
  textZoom: number;
  axisPercentile(key: string, value: number): number | null;
  sparkPercentile(value: number): number;
  referenceSummary(): string;
}

const DISCREPANCY_LABELS: Record<SparkDiscrepancy["direction"], string> = {
  underbuilt: "Underbuilt for this commander",
  overbuilt: "Overbuilt for this commander",
  matched: "Matches this commander's track record",
};

/** Below the 40th percentile of the reference set: verdant; to the 80th: gilded; above: the storm. */
export function tierOf(percentile: number | null): RadarTier {
  if (percentile === null || percentile < 40) return "verdant";
  return percentile < 80 ? "gilded" : "storm";
}

/** The Spark seal: a ring that turns, an arc filled to the percentile, and the number. */
function sparkSeal(commandSpark: number, percentile: number, tier: RadarTier): TemplateResult {
  const arc = Math.max(0, Math.min(100, percentile));
  // prettier-ignore
  return html`<div class="spark-dial">${svg`<svg class="spark-arc" viewBox="0 0 80 80" aria-hidden="true"><circle class="spark-arc-track" cx="40" cy="40" r="34" pathLength="100"/><circle class="spark-arc-fill" cx="40" cy="40" r="34" pathLength="100" stroke-dasharray=${`${arc} 100`}/></svg>`}<span class="spark-shock" aria-hidden="true"></span><span class="num" data-count=${commandSpark.toFixed(1)} data-decimals="1">${commandSpark.toFixed(1)}</span></div>${tier === "verdant" ? nothing : html`<span class="spark-studs" aria-hidden="true"><i></i><i></i><i></i><i></i></span>`}`;
}

export function radarTemplate(input: RadarInput): TemplateResult {
  const { scores, commandSpark, tierDiscrepancy } = input;
  const sparkPct = input.sparkPercentile(commandSpark);
  const tier = tierOf(sparkPct);
  const chart = radarChartSvg({
    axes: AXES,
    scores,
    percentile: input.axisPercentile,
    boxWidth: input.boxWidth,
    textZoom: input.textZoom,
    tier,
  });
  const scoreRows = AXES.map((a, i) => {
    const v = scores[a.key];
    const pc = input.axisPercentile(a.key, v);
    const bar = styleMap({ width: `${Math.max(0, Math.min(100, v * 10))}%` });
    // prettier-ignore
    return html`<span>${a.label}</span><strong class="rs-gold" data-count=${v.toFixed(1)} data-decimals="1">${v.toFixed(1)}</strong><span class="rs-soft">${pc !== null ? ordinal(pc) + " pct." : ""}</span><span class=${`score-bar score-bar-${tierOf(pc)} axis-n${i}`} aria-hidden="true"><i style=${bar}></i></span>`;
  });
  const badge = tierDiscrepancy
    ? // prettier-ignore
      html`<div class="rs-disc"><span class=${`rs-disc-badge rs-disc-${tierDiscrepancy.direction}`} title=${tierDiscrepancy.detail}>${DISCREPANCY_LABELS[tierDiscrepancy.direction]}</span></div>`
    : nothing;
  // prettier-ignore
  return html`${
    // Trusted: radarChartSvg builds the SVG from the constant axis labels and numeric scores.
    trustedHtml(chart)
  }<div class="chart-scores" aria-label="Scores as text">${scoreRows}</div><div class=${`command-spark spark-tier-${tier}`} data-explain="commandSpark" title="What is Spark?">${sparkSeal(commandSpark, sparkPct, tier)}<div class="spark-text"><div class="spark-main"><span class="lbl">Spark</span> ${explainerButton("commandSpark")}</div><span class="spark-percentile">${`Table-alignment signal · ${ordinal(sparkPct)} percentile of the PodMates reference set`}</span></div></div>${badge}<div class="chart-caption">${`Percentiles compare against the PodMates reference set (${input.referenceSummary()}), not all Commander decks. Higher tiers are included so tuned and competitive decks are not all squeezed into the top few percent.`}</div>${input.withImpact ? html`<div id="impactChart"></div>` : nothing}`;
}
