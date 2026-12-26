// Stress Test panel (126): blind spots (what the deck's cards can answer) and commander reliance (how much later
// it wins without its commander). Display only. The answers are read at once; the simulation runs after the
// chart has painted, and a newer chart cancels it.

import type { CardRecord } from "../../../cards/tuple.ts";
import {
  buildMatchDeck,
  measureCommanderReliance,
  PRECON_TYPICAL_ANSWERS,
  readAnswers,
} from "../../../engine/index.ts";
import type {
  AnswerCoverage,
  AnswerKind,
  CommanderReliance,
  DeckAnalysis,
} from "../../../engine/index.ts";
import type { DeckEntry } from "../../../engine/types.ts";
import { cardNameLinkHtml } from "../../../ui/card-name.ts";
import { html, nothing, render, trustedHtml } from "../../../ui/html.ts";
import type { TemplateResult } from "../../../ui/html.ts";
import { howBuilt } from "../view.ts";

const HOW_BUILT =
  "Blind spots are read from each card's text: anything that destroys, exiles, damages, shrinks, bounces, steals or shuts off that kind of card counts, and a flexible card counts in every row it fits. The percentage is the chance of having drawn at least one by turn 8 (15 cards), without tutors or extra card draw; under 45% reads as Few. Commander reliance plays your deck 200 times against an opponent who does nothing, with your commander and then without it, and compares the average winning turn. That simulation knows a commander's body, mana, combos and common abilities (tokens, damage, card draw, counters, team pumps), but not unusual ones, so it can understate a commander; Commander Centrality reads the text. The winning turn with your commander also feeds Speed; nothing else here changes your scores or Spark.";

const KIND_LABELS: Record<AnswerKind, string> = {
  creature: "Creatures",
  board: "Wide boards",
  artifact: "Artifacts",
  enchantment: "Enchantments",
  planeswalker: "Planeswalkers",
  graveyard: "Graveyards",
  stack: "Spells on the stack",
};
const LEVEL_LABELS: Record<AnswerCoverage["level"], string> = {
  none: "None",
  thin: "Few",
  covered: "Good",
};
const RELIANCE_LABELS: Record<CommanderReliance["level"], string> = {
  low: "Barely slows down",
  some: "Slows down a little",
  high: "Leans on its commander",
  extreme: "Built around its commander",
};

/** Which rows are open. A row's cards are drawn when it opens, which is also what triggers the first-use tip. */
export interface RowView {
  open: ReadonlySet<AnswerKind>;
  toggle(kind: AnswerKind, open: boolean): void;
}

/** "waiting" while the simulation has yet to run; null when it has nothing to measure. */
export type RelianceState = CommanderReliance | "waiting" | null;

/** "Your deck has no answer to graveyards and few for artifacts." */
export function blindSpotSummary(rows: readonly AnswerCoverage[]): string {
  const names = (level: AnswerCoverage["level"]) =>
    rows.filter((r) => r.level === level).map((r) => KIND_LABELS[r.kind].toLowerCase());
  const join = (list: string[]) => list.join(", ").replace(/, ([^,]*)$/, " or $1");
  const [none, thin] = [names("none"), names("thin")];
  if (none.length) return `Nothing in this deck answers ${join(none)}.`;
  if (thin.length) return `No complete blind spots. You may not find an answer to ${join(thin)}.`;
  return "No blind spots: this deck can answer every kind of problem here.";
}

function answerRow(row: AnswerCoverage, view: RowView): TemplateResult {
  const cards = row.count === 1 ? "1 card" : `${row.count} cards`;
  const odds = row.commander
    ? "your commander does this"
    : row.count
      ? `${Math.round(row.chance * 100)}% by turn 8`
      : "no answer";
  const detail = `${cards} (typical precon ${PRECON_TYPICAL_ANSWERS[row.kind]}) · ${odds}`;
  const names = [...(row.commander ? [row.commander] : []), ...row.cards];
  const head = html`<span class="dc-st-kind">${KIND_LABELS[row.kind]}</span
    ><span class=${`dc-st-chip dc-st-${row.level}`}>${LEVEL_LABELS[row.level]}</span
    ><span class="dc-st-detail">${detail}</span>`;
  if (!names.length) return html`<div class="dc-st-row dc-st-head">${head}</div>`;
  return html`<details
    class="dc-st-row"
    @toggle=${(event: Event) => view.toggle(row.kind, (event.target as HTMLDetailsElement).open)}
  >
    <summary class="dc-st-head">${head}</summary>
    ${
      view.open.has(row.kind)
        ? html`<div class="dc-st-cards">
            ${
              // Trusted: every name is escaped by cardNameLinkHtml; the separator is constant.
              trustedHtml(names.map(cardNameLinkHtml).join(", "))
            }
          </div>`
        : nothing
    }
  </details>`;
}

function relianceTemplate(state: RelianceState): TemplateResult {
  if (state === "waiting")
    return html`<p class="dc-st-note">Playing 200 games with and without your commander…</p>`;
  if (!state)
    return html`<p class="dc-st-note">
      Not measured: the simulator can't play this commander or this deck's way of winning.
    </p>`;
  const lost = state.turnsLost;
  const turns = (n: number) => `${n.toFixed(1)} ${n === 1 ? "turn" : "turns"}`;
  const verdict = lost > 0 ? `${turns(lost)} slower without it` : "No slower without it";
  const figures = `Against one idle opponent at 40 life, this deck wins around turn ${state.withCommander.toFixed(1)}, or turn ${state.withoutCommander.toFixed(1)} if its commander never arrives. A typical precon loses about 0.6 turns.`;
  return html`<p class="dc-st-verdict">
      <strong class="dc-strong-gold">${RELIANCE_LABELS[state.level]}</strong>
      <span>${verdict}</span>
    </p>
    <p class="dc-st-note">${figures}</p>`;
}

export function stressTestTemplate(
  rows: readonly AnswerCoverage[],
  reliance: RelianceState,
  view: RowView,
): TemplateResult {
  return html`<h3 class="dc-st-title">Blind spots</h3>
    <p class="dc-st-note">${blindSpotSummary(rows)}</p>
    <div class="dc-st-rows">${rows.map((row) => answerRow(row, view))}</div>
    <h3 class="dc-st-title">Commander reliance</h3>
    <div aria-live="polite">${relianceTemplate(reliance)}</div>
    ${howBuilt("How did we build this?", HOW_BUILT)}`;
}

let latest = 0;
const open = new Set<AnswerKind>();

/** Draws the panel, then runs the commander simulation once the chart is on screen. */
export function renderStressTest(
  matched: readonly DeckEntry[],
  commanders: readonly CardRecord[],
  combos: DeckAnalysis["detectedComboDetails"],
): void {
  const run = ++latest;
  const panel = document.getElementById("stressTestPanel");
  const area = document.getElementById("stressTestArea");
  if (!panel || !area) return;
  const names = commanders.map((c) => c.n);
  const rows = readAnswers(matched, names);
  let reliance: RelianceState = names.length ? "waiting" : null;
  const view: RowView = {
    open,
    toggle(kind, isOpen) {
      if (isOpen) open.add(kind);
      else open.delete(kind);
      draw();
    },
  };
  const draw = () => render(stressTestTemplate(rows, reliance, view), area);
  draw();
  panel.hidden = false;
  if (!names.length) return;
  setTimeout(() => {
    if (run !== latest) return;
    const identity = [...new Set(commanders.flatMap((c) => [...(c.ci || "")]))].join("");
    const playable = matched.filter((m) => !m.card.b);
    const deck = buildMatchDeck("", playable, names, identity, combos);
    reliance = measureCommanderReliance(deck);
    draw();
  }, 60);
}
