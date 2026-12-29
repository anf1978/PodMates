// The answer on each closed result panel: a small graphic and a few words in its heading, so the
// results can be read without opening anything. Hidden while the panel is open (story.css).

import { CENTRALITY_BANDS } from "../../../engine/centrality-rules.ts";
import type { CommanderTierRecord } from "../../../engine/context.ts";
import type { DeckAnalysis } from "../../../engine/analyze-tallies.ts";
import type { AnswerCoverage } from "../../../engine/index.ts";
import type { ManaCurvePoint } from "../../../engine/types.ts";
import { html, nothing, render, svg } from "../../../ui/html.ts";
import type { TemplateResult } from "../../../ui/html.ts";
import { manaSymbol } from "../../../ui/mana-symbol.ts";
import type { Centrality } from "../centrality/panel.ts";
import { typeStrip } from "../panels/type-table.ts";
import type { ManaBaseRow } from "../state.ts";
import { themeLabel } from "../synergy/sections.ts";
import { bracketCrest, bracketParts } from "../../../ui/bracket-crest.ts";
import { type DeckStory } from "./title-card.ts";

export interface PreviewInput {
  story: DeckStory;
  agg: DeckAnalysis;
  curve: readonly ManaCurvePoint[];
  manaRows: readonly ManaBaseRow[];
  answers: readonly AnswerCoverage[];
  centrality: Centrality | null;
  tierRecords: readonly CommanderTierRecord[] | null | undefined;
}

const count = (n: number, word: string): string => `${n} ${word}${n === 1 ? "" : "s"}`;

/** The most telling thing in Key Pieces: combos, then loops, near misses and Game Changers. */
export function keyPiecesAnswer(
  agg: Pick<DeckAnalysis, "detectedCombos" | "infiniteLoopTwoCard" | "comboNear" | "gameChangers">,
): string {
  if (agg.detectedCombos.length) return count(agg.detectedCombos.length, "combo");
  const loops = (agg.infiniteLoopTwoCard || []).length;
  if (loops) return count(loops, "two-card loop");
  const near = (agg.comboNear || []).length;
  if (near === 1) return "1 card would complete a combo";
  if (near) return `${near} cards would each complete a combo`;
  if (agg.gameChangers.length) return count(agg.gameChangers.length, "Game Changer");
  return "No combos";
}

function sparkline(curve: readonly ManaCurvePoint[]): TemplateResult {
  const max = Math.max(10, ...curve.map((p) => p.mana));
  const at = (p: ManaCurvePoint) => `${(p.turn / 10) * 60},${22 - (p.mana / max) * 20}`;
  const points = curve.map(at).join(" ");
  return html`<svg class="pv-spark" viewBox="0 0 60 24" aria-hidden="true">
    ${svg`<polyline points=${points} />`}
  </svg>`;
}

function answersText(answers: readonly AnswerCoverage[]): string {
  const none = answers.filter((a) => a.level === "none").length;
  return none ? count(none, "blind spot") : "No blind spots";
}

function answerDots(answers: readonly AnswerCoverage[]): TemplateResult {
  return html`<span class="pv-dots" aria-hidden="true"
    >${answers.map((a) => html`<i class=${`pv-dot-${a.level}`}></i>`)}</span
  >`;
}

function manaBase(rows: readonly ManaBaseRow[]): TemplateResult {
  const short = rows.filter((r) => r.shortfall).length;
  return html`<span class="pv-pips" aria-hidden="true"
      >${rows.map((r) => html`<span class=${r.shortfall ? "pv-pip-short" : ""}>${manaSymbol(r.color, 16)}</span>`)}</span
    >
    ${short ? count(short, "colour") + " short" : "Balanced"}`;
}

function centralityStrip(c: Centrality): TemplateResult {
  return html`<span class="pv-steps" aria-hidden="true"
      >${CENTRALITY_BANDS.map((_, i) => html`<i class=${i <= c.bandIndex ? "on" : ""}></i>`)}</span
    >
    ${c.band}`;
}

export function previewTemplates(input: PreviewInput): Record<string, unknown> {
  const { story, agg, curve, manaRows, answers, centrality } = input;
  const { number, name } = bracketParts(story.bracket.bracket);
  const theme = (agg.topThemes || [])[0];
  const record = input.tierRecords?.[0];
  return {
    pvKeyPieces: keyPiecesAnswer(agg),
    pvWinCondition: story.winCon?.label ?? nothing,
    pvBracket: html`${bracketCrest(story.bracket.bracket)} ${name || number}`,
    pvTrackRecord: record
      ? html`<span class="pv-tier">${record.t}</span> ${`${record.w.toFixed(1)}% wins`}`
      : "Not tracked yet",
    pvManaCurve: curve[4]
      ? html`${sparkline(curve)} ${`${curve[4].mana} mana on turn 4`}`
      : nothing,
    pvTypes: html`<span class="pv-strip">${typeStrip(agg.typeFrequency)}</span>
      ${`${agg.landCount} lands`}`,
    pvManaBase: manaRows.length ? manaBase(manaRows) : nothing,
    pvSynergy: theme ? themeLabel(theme.theme) : "No main theme",
    pvStressTest: html`${answerDots(answers)} ${answersText(answers)}`,
    pvCentrality: centrality ? centralityStrip(centrality) : nothing,
  };
}

export function renderPreviews(input: PreviewInput): void {
  for (const [id, content] of Object.entries(previewTemplates(input))) {
    const slot = document.getElementById(id);
    if (slot) render(content, slot);
  }
}
