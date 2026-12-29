// Comparison shell and table views; all deck/player text is escaped by lit.
import { playerAvatar } from "../../ui/avatar";
import { bracketCrest, bracketParts } from "../../ui/bracket-crest";
import { artCredits, deckArt, deckFace, deckVars } from "../../ui/deck-art";
import { html, nothing, render, styleMap, type TemplateResult } from "../../ui/html";
import { panelAnswers } from "./answers";
import { AXES, bestTier, generatePodSummary, type ComparisonDeck, type TableState } from "./state";
export function shellView(): TemplateResult {
  return html`<div id="podLineup"></div>
    <div id="tableModeLaunchArea"></div>
    <div id="battleControlsArea"></div>
    <div id="maelstromLaunchArea"></div>
    <div id="guildsLaunchArea"></div>
    <div id="podSummaryBanner" class="pod-summary-banner" hidden></div>
    <div class="panel">
      <details class="panel-collapsible">
        <summary class="panel-toggle">
          <span class="panel-title">Table alignment</span><span class="pv" id="pvAlignment"></span>
        </summary>
        <div id="podBalanceArea"></div>
      </details>
    </div>
    <div class="panel">
      <details class="panel-collapsible">
        <summary class="panel-toggle">
          <span class="panel-title">Seats at a glance</span><span class="pv" id="pvSeats"></span>
        </summary>
        <div id="podRankArea"></div>
      </details>
    </div>
    <div class="panel">
      <details class="panel-collapsible">
        <summary class="panel-toggle">
          <span class="panel-title">How we differ</span><span class="pv" id="pvDiffer"></span>
        </summary>
        <div id="podAxisArea"></div>
      </details>
    </div>
    <div class="panel">
      <details class="panel-collapsible">
        <summary class="panel-toggle">
          <span class="panel-title">Archetype matchup radar</span
          ><span class="pv" id="pvPace"></span>
        </summary>
        <p class="comparison-radar-intro">
          Spark parity doesn't guarantee a close game — this checks whether these decks share a
          similar relationship to time and interaction, not just raw power.
        </p>
        <div id="paceRadarArea"></div>
      </details>
    </div>
    <div class="panel">
      <details class="panel-collapsible">
        <summary class="panel-toggle">
          <span class="panel-title">Each deck’s shape</span><span class="pv" id="pvShapes"></span>
        </summary>
        <div id="podChartsArea"></div>
      </details>
    </div>
    ${artCredits()}`;
}
/** A player's avatar in their seat's colour, or for a sample deck (nobody plays it) just the colour. */
const seatMark = (d: ComparisonDeck): TemplateResult =>
  d.uid === undefined
    ? html`<i class="cmp-seat" style=${styleMap({ background: d.color ?? "" })}></i>`
    : playerAvatar(d.uid, d.playerName || d.commanderLabel, "m", d.color);

/** Every deck side by side as slanted strips of art. A picture: the cards below name them. */
export function lineupView(decks: readonly ComparisonDeck[]): TemplateResult {
  return html`<div class="cmp-lineup" aria-hidden="true">
    ${decks.map(
      (d) =>
        html`<div class="cmp-slice">
          ${deckArt(d.commanders[0] ?? "")}
          <div class="cmp-slice-foot">${seatMark(d)}<b>${d.commandSpark.toFixed(1)}</b></div>
        </div>`,
    )}
  </div>`;
}

const count = (n: number, word: string): string => `${n} ${word}${n === 1 ? "" : "s"}`;

export function summaryView(
  decks: ComparisonDeck[],
  open: (index: number) => void = () => {},
): TemplateResult {
  return html`<div class="pod-summary-label">Rule Zero overview</div>
    <div class="pod-summary-text">${generatePodSummary(decks)}</div>
    <div class="deck-tiles">${decks.map((d, i) => ruleZeroView(d, () => open(i)))}</div>`;
}
function ruleZeroView(d: ComparisonDeck, open: () => void): TemplateResult {
  const { number, name } = bracketParts(d.bracket.bracket ?? "?");
  const combos = (d.agg.detectedCombos || []).length;
  const changers = (d.agg.gameChangers || []).length;
  const runs = [
    combos ? count(combos, "known combo") : "",
    changers ? count(changers, "Game Changer") : "",
  ].filter(Boolean);
  const title = d.playerName || d.commanderLabel;
  return html`<button
    type="button"
    class="deck-tile cmp-card"
    style=${styleMap(deckVars(...d.commanders))}
    @click=${open}
  >
    ${deckFace(
      d.commanders.join(" / "),
      html`<b>${title}</b>
        ${title === d.commanderLabel ? nothing : html`<span translate="no">${d.commanderLabel}</span>`}
        <span class="cmp-bracket"
          >${bracketCrest(number)}<span
            >${`Bracket ${number}`}<br /><small>${name}</small></span
          ></span
        >
        <span class="deck-soft">${[d.style, ...runs].join(" · ")}</span>`,
      d.uid === undefined
        ? null
        : { uid: d.uid, name: d.playerName || d.commanderLabel, color: d.color },
    )}
    <i class="cmp-seat-line" style=${styleMap({ background: d.color ?? "" })}></i>
  </button>`;
}

/** The answer beside each closed panel's heading. */
export function renderAnswers(host: HTMLElement, state: TableState): void {
  for (const [id, text] of Object.entries(panelAnswers(state)))
    render(html`${text}`, host.querySelector<HTMLElement>(`#${id}`)!);
}
const deltaClass = (delta: number, threshold: number): string =>
  delta >= threshold ? "comparison-ahead" : delta <= -threshold ? "comparison-behind" : "";
export function rankView(state: TableState, open: (index: number) => void): TemplateResult {
  return html`<table class="comparison-rank">
      <thead>
        <tr>
          <th>Deck</th>
          <th>Spark</th>
          <th>vs average</th>
          <th>Cmdr tier</th>
          <th>Spirit</th>
          <th>Style</th>
          <th>Bracket signals</th>
          <th>Vibe</th>
        </tr>
      </thead>
      <tbody>
        ${state.decks.map((d, i) => {
          const delta = d.commandSpark - state.avgSpark,
            tier = bestTier(d);
          return html`<tr class=${i === 0 ? "cmp-archmage" : ""}>
            <td>
              <span class="comparison-dot" style=${`background:${d.color}`}></span>
              <strong class="pod-deck-clickable" data-pod-deck-index=${i} @click=${() => open(i)}
                >${d.name}</strong
              >
              ${i === 0 ? archmageBadge : nothing}
              <div class="comparison-commander">
                ${d.commanders.length ? d.commanders.join(" / ") : "—"}
              </div>
            </td>
            <td>${d.commandSpark.toFixed(1)}</td>
            <td class=${deltaClass(delta, 0.7)}>${(delta >= 0 ? "+" : "") + delta.toFixed(1)}</td>
            <td>
              ${tier ? html`<span class=${`comparison-tier comparison-tier-${tier.t}`}>${tier.t}</span> <span class="comparison-winrate">${tier.w.toFixed(0) + "%"}</span>` : html`<span class="comparison-no-tier">—</span>`}
            </td>
            <td>${d.bracket.spirit?.band || "—"}</td>
            <td>${d.style}</td>
            <td>${d.bracket.bracket || "—"}</td>
            <td>${d.tableFeel.label}</td>
          </tr>`;
        })}
      </tbody>
    </table>
    <p class="comparison-caption comparison-rank-caption">
      Spark is a weighted average of all five axes — Power level and Venom count for more, since
      they're what most directly predicts whether a deck will dominate a table. Cmdr tier is real
      win-rate data from Playgroup.gg (S=35%+, A=30-35%, B=23-30%, C=18-23%, D=below 18%), shown
      only when the commander has enough tracked games — a different kind of evidence than
      everything else in this table. Tap a deck's name for the full breakdown behind these numbers.
    </p>`;
}
export function axisView(decks: ComparisonDeck[]): TemplateResult {
  return html`<div class="comparison-axis-scroll">
      <table class="comparison-axis">
        <thead>
          <tr>
            <th>Axis</th>
            ${decks.map((d) => html`<th><span class="comparison-dot comparison-axis-dot" style=${`background:${d.color}`}></span>${d.name.length > 12 ? d.name.slice(0, 11) + "…" : d.name}</th>`)}
            <th>Avg</th>
          </tr>
        </thead>
        <tbody>
          ${AXES.map((ax) => {
            const avg = decks.reduce((sum, d) => sum + d.scores[ax.key], 0) / decks.length;
            return html`<tr>
              <td>${ax.label}</td>
              ${decks.map((d) => html`<td class=${deltaClass(d.scores[ax.key] - avg, 0.8)}>${d.scores[ax.key].toFixed(1)}</td>`)}
              <td>${avg.toFixed(1)}</td>
            </tr>`;
          })}
        </tbody>
      </table>
    </div>
    <p class="comparison-caption">
      Values notably above average are highlighted. Use this to see why one deck sits higher (e.g.
      much more Venom or Speed).
    </p>`;
}
/** The strongest deck at the table: the one Mana Maelstrom's Boons measure against. */
const archmageBadge = html`<span class="cmp-archmage-badge" title="Strongest deck at the table"
  ><svg class="cmp-gem" viewBox="0 0 12 14" aria-hidden="true">
    <path class="cmp-gem-body" d="M6 0 12 5 6 14 0 5Z" />
    <path class="cmp-gem-facet" d="M6 0 9 5 6 14 3 5Z" /></svg
  >Archmage</span
>`;

export function miniCardView(
  d: ComparisonDeck,
  chart: TemplateResult,
  archmage = false,
): TemplateResult {
  return html`<div class=${archmage ? "comparison-mini cmp-archmage-card" : "comparison-mini"}>
    ${
      archmage
        ? html`<span class="cmp-corners" aria-hidden="true"><i></i><i></i><i></i><i></i></span>`
        : nothing
    }
    ${archmage ? archmageBadge : nothing}
    <div class="comparison-mini-name">
      <span class="comparison-dot comparison-mini-dot" style=${`background:${d.color}`}></span>
      ${d.name}
    </div>
    <div class="comparison-mini-spark">${d.commandSpark.toFixed(1)}</div>
    <div class="comparison-mini-style">${`${d.style} · ${d.bracket.bracket}`}</div>
    ${chart}
  </div>`;
}
