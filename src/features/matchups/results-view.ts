// Matchup Lab: how a result is drawn. The verdict and split win bar, a stat card per deck with how its
// wins came, the full figures under Details, the gauntlet table and this visit's recent matchups.
import type { SideSummary } from "../../engine";
import { deckArt, deckThumb, versusSplit, type VersusSide } from "../../ui/deck-art";
import { html, nothing, styleMap, type TemplateResult } from "../../ui/html";
import { colorPips } from "./picker";
import {
  detailRows,
  methodShares,
  pct,
  statCard,
  unresolvedNote,
  verdict,
  winBar,
  type DeckOption,
  type MatchupEntry,
} from "./state";

export interface ResultActions {
  /** Show this matchup in full. */
  open(entry: MatchupEntry): void;
}

function sideCard(side: SideSummary, deck: DeckOption, mine: boolean): TemplateResult {
  const methods = methodShares(side);
  return html`<section class="mu-card ${mine ? "is-mine" : "is-theirs"}">
    <div class="mu-card-head">
      ${colorPips(deck.colors, 14)}
      <span class="mu-card-name">${deck.label}</span>
    </div>
    <dl class="mu-stats">
      ${statCard(side).map(
        ([label, value]) =>
          html`<div class="mu-stat">
            <dt>${label}</dt>
            <dd>${value}</dd>
          </div>`,
      )}
    </dl>
    <div class="mu-methods">
      <span class="mu-methods-label">${"How it wins"}</span>
      ${
        methods.length
          ? methods.map(
              (m) =>
                html`<div class="mu-method">
                  <span class="mu-method-name">${m.label}</span>
                  <span class="mu-method-track"
                    ><span
                      class="mu-method-fill"
                      style=${styleMap({ width: `${Math.round(m.share * 100)}%` })}
                    ></span
                  ></span>
                  <span class="mu-method-pct">${pct(m.share)}</span>
                </div>`,
            )
          : html`<p class="mu-muted">${"No wins in these games."}</p>`
      }
    </div>
  </section>`;
}

/** The split bar: your share, undecided, the opponent's. */
export function winBarView(entry: MatchupEntry, compact = false): TemplateResult {
  const [a, mid, b] = winBar(entry.result);
  const label = `Your deck ${a}%, opponent ${b}%${mid ? `, undecided ${mid}%` : ""}`;
  return html`<div class="mu-bar ${compact ? "is-compact" : ""}" role="img" aria-label=${label}>
    <span class="mu-bar-mine" style=${styleMap({ width: `${a}%` })}
      >${compact || a < 12 ? "" : `${a}%`}</span
    >
    ${mid ? html`<span class="mu-bar-mid" style=${styleMap({ width: `${mid}%` })}></span>` : nothing}
    <span class="mu-bar-theirs" style=${styleMap({ width: `${b}%` })}
      >${compact || b < 12 ? "" : `${b}%`}</span
    >
  </div>`;
}

const faceOf = (deck: DeckOption, rate: number, color: string): VersusSide => ({
  art: deckArt(deck.commander),
  name: html`<span class="mu-face-rate">${pct(rate)}</span><span>${deck.label}</span>`,
  color,
});

export function resultView(entry: MatchupEntry): TemplateResult {
  const v = verdict(entry.result);
  const note = unresolvedNote(entry.result);
  const [me, them] = entry.result.sides;
  return html`<div class="mu-result" aria-live="polite">
    <div class="mu-verdict">
      <span class="mu-badge is-${v.tone}">${v.badge}</span>
      <p class="mu-headline">${v.headline}</p>
    </div>
    ${versusSplit([
      faceOf(entry.mine, me.winRate, "var(--gold)"),
      faceOf(entry.opponent, them.winRate, "var(--cyan)"),
    ])}
    ${winBarView(entry)}
    <div class="mu-cards">
      ${sideCard(me, entry.mine, true)}${sideCard(them, entry.opponent, false)}
    </div>
    ${note ? html`<p class="mu-muted">${note}</p>` : nothing}
    <details class="mu-details">
      <summary>${"Details"}</summary>
      <table class="mu-table">
        <thead>
          <tr>
            <th scope="col"></th>
            <th scope="col">${"Your deck"}</th>
            <th scope="col">${"Opponent"}</th>
          </tr>
        </thead>
        <tbody>
          ${detailRows(entry.result).map(
            ([label, a, b]) =>
              html`<tr>
                <th scope="row">${label}</th>
                <td>${a}</td>
                <td>${b}</td>
              </tr>`,
          )}
        </tbody>
      </table>
    </details>
  </div>`;
}

function entryRow(entry: MatchupEntry, actions: ResultActions, showMine: boolean): TemplateResult {
  const me = entry.result.sides[0].winRate;
  return html`<li>
    <button type="button" class="mu-run-row" @click=${() => actions.open(entry)}>
      ${deckThumb(entry.opponent.commander)}
      <span class="mu-run-names">
        ${showMine ? html`<span class="mu-run-mine">${entry.mine.label}</span>` : nothing}
        <span class="mu-run-opp">${`vs ${entry.opponent.label}`}</span>
      </span>
      ${winBarView(entry, true)}
      <span class="mu-run-pct">${pct(me)}</span>
    </button>
  </li>`;
}

export function gauntletView(
  entries: readonly MatchupEntry[],
  round: number,
  actions: ResultActions,
): TemplateResult {
  const wins = entries.filter((e) => e.result.sides[0].winRate > e.result.sides[1].winRate).length;
  return html`<section class="mu-gauntlet">
    <h3 class="mu-section-title">
      ${`Gauntlet ${round}: favoured in ${wins} of ${entries.length}`}
    </h3>
    <p class="mu-muted">
      ${"Toughest first. Tap a matchup for the full result, or run the Gauntlet again for six new opponents."}
    </p>
    <ul class="mu-runs">
      ${entries.map((e) => entryRow(e, actions, false))}
    </ul>
  </section>`;
}

export function recentView(
  entries: readonly MatchupEntry[],
  actions: ResultActions,
): TemplateResult {
  return html`<section class="mu-recent">
    <h3 class="mu-section-title">${"Recent matchups"}</h3>
    <p class="mu-muted">${"This visit only. Run a deck again after editing it to compare."}</p>
    <ul class="mu-runs">
      ${entries.map((e) => entryRow(e, actions, true))}
    </ul>
  </section>`;
}
