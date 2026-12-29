// The Overview, Decks and Style tabs of a pod's profile.
import { bracketName } from "../../../engine/brackets.ts";
import { cardNameLink } from "../../../ui/card-name.ts";
import { html, nothing, styleMap, type TemplateResult } from "../../../ui/html.ts";
import { manaSymbol } from "../../../ui/mana-symbol.ts";
import {
  computeProfileColorBreakdown,
  computeProfileTypeBreakdown,
  computeProfileVibeTrait,
} from "../public-analytics.ts";
import { renderProfileBreakdowns, renderProfileType } from "../public-sections.ts";
import { monthRecap } from "./battles.ts";
import { barRows, podRadar } from "./charts.ts";
import { paceChart } from "./pace-chart.ts";
import { playerColor, type PodActions, type PodState } from "./state.ts";
import {
  averageSpark,
  axisAverages,
  bracketsByPlayer,
  colourPairs,
  petCards,
  podFavourites,
  sparkLadder,
  superlatives,
  unusedWinStyles,
  winStyles,
  type PodDeck,
} from "./stats.ts";

const LADDER_START = 10;

export const section = (title: string, body: unknown, note = ""): TemplateResult =>
  html`<section class="pod-section">
    <h3 class="pod-heading">${title}</h3>
    ${note ? html`<p class="pod-note">${note}</p>` : nothing} ${body}
  </section>`;

export const ownerDot = (state: PodState, key: string): TemplateResult =>
  html`<i class="pod-owner" style=${styleMap({ background: playerColor(state, key) })}></i>`;

const thumb = (state: PodState, deck: PodDeck) => {
  const url = state.art.get(deck.commander);
  return html`<span
    class="pod-thumb"
    style=${styleMap({ borderColor: playerColor(state, deck.owner) })}
    >${url ? html`<img src=${url} alt="" loading="lazy" />` : nothing}</span
  >`;
};

function recap(state: PodState, actions: PodActions) {
  if (!state.entries) return nothing;
  const savedAt = state.raw.map((deck) => deck.savedAt || 0);
  const { label, stats, decksSaved } = monthRecap(
    state.entries,
    state.members,
    savedAt,
    Date.now(),
    state.monthsBack,
  );
  const winner = [...stats.players].sort((a, b) => b.wins - a.wins)[0];
  const facts: [string, string][] = [["Battles", String(stats.total)]];
  facts.push(["Decks saved", String(decksSaved)]);
  if (stats.commanders[0]) facts.push(["Most played", stats.commanders[0].name]);
  if (winner?.wins) facts.push(["Most wins", `${winner.name} (${winner.wins})`]);
  if (stats.fun !== null) facts.push(["Fun", `${stats.fun.toFixed(1)} / 5`]);
  const moment = stats.moments[0];
  return section(
    "The pod this month",
    html`<div class="pod-month-nav">
        <button
          type="button"
          class="ghost"
          aria-label="Earlier month"
          @click=${() => actions.update({ monthsBack: state.monthsBack + 1 })}
        >
          ‹
        </button>
        <strong aria-live="polite">${label}</strong>
        <button
          type="button"
          class="ghost"
          aria-label="Later month"
          ?disabled=${state.monthsBack === 0}
          @click=${() => actions.update({ monthsBack: state.monthsBack - 1 })}
        >
          ›
        </button>
      </div>
      <dl class="pod-facts">
        ${facts.map(
          ([name, value]) =>
            html`<div>
              <dt>${name}</dt>
              <dd>${value}</dd>
            </div>`,
        )}
      </dl>
      ${
        moment
          ? html`<blockquote class="pod-quote">${moment.text}<cite>${moment.by}</cite></blockquote>`
          : nothing
      }`,
  );
}

export function overviewTab(state: PodState, decks: PodDeck[], actions: PodActions) {
  const sources = decks.map((deck) => deck.source);
  const awards = superlatives(decks);
  return html`
    ${renderProfileType(computeProfileVibeTrait(sources), "Pod Type")} ${recap(state, actions)}
    ${
      awards.length
        ? section(
            "Pod superlatives",
            html`<div class="pod-awards">
              ${awards.map(
                (award) =>
                  html`<button
                    type="button"
                    class="pod-award"
                    @click=${() => actions.openDeck(award.deck)}
                  >
                    ${thumb(state, award.deck)}
                    <span class="pod-award-text"
                      ><b>${award.title}</b><span>${award.deck.label}</span
                      ><small>${`${award.deck.ownerName} · ${award.detail}`}</small></span
                    >
                  </button>`,
              )}
            </div>`,
          )
        : nothing
    }
    ${section(
      "What we play",
      renderProfileBreakdowns(
        computeProfileColorBreakdown(sources),
        computeProfileTypeBreakdown(sources),
      ),
    )}
    <div class="pod-share">
      <button type="button" @click=${() => actions.share()}>Share pod card</button>
    </div>
  `;
}

function playerChips(state: PodState, actions: PodActions) {
  if (state.players.length < 2) return nothing;
  return html`<div class="pod-chips" role="group" aria-label="Highlight a player">
    <span class="pod-chips-label">Highlight</span>
    ${state.players.map((player) => {
      const on = state.highlighted === player.key;
      return html`<button
        type="button"
        class=${`pod-chip${on ? " pod-chip-on" : ""}`}
        aria-pressed=${on ? "true" : "false"}
        @click=${() => actions.update({ highlighted: on ? null : player.key })}
      >
        ${ownerDot(state, player.key)}${`${player.name} ${player.decks}`}
      </button>`;
    })}
  </div>`;
}

function ladder(state: PodState, decks: PodDeck[], actions: PodActions) {
  const all = sparkLadder(decks);
  const rows = state.wholeLadder ? all : all.slice(0, LADDER_START);
  const mean = averageSpark(decks);
  return section(
    "Spark ladder",
    html`<ol class="pod-ladder">
        ${rows.map(({ deck, outlier }) => {
          const dim = state.highlighted !== null && deck.owner !== state.highlighted;
          return html`<li class=${dim ? "pod-dim" : ""}>
            <button type="button" class="pod-rung" @click=${() => actions.openDeck(deck)}>
              ${thumb(state, deck)}
              <span class="pod-rung-main"
                ><span class="pod-rung-name">${deck.label}</span>
                <span class="pod-bar-track" aria-hidden="true"
                  ><i
                    style=${styleMap({
                      width: `${deck.spark * 10}%`,
                      background: playerColor(state, deck.owner),
                    })}
                  ></i
                  ><u style=${styleMap({ left: `${mean * 10}%` })}></u
                ></span>
                <small
                  >${`${deck.ownerName}${outlier ? ` · well ${outlier} the pod's usual` : ""}`}</small
                ></span
              >
              <strong>${deck.spark.toFixed(1)}</strong>
            </button>
          </li>`;
        })}
      </ol>
      ${
        all.length > LADDER_START
          ? html`<button
              type="button"
              class="ghost pod-more"
              @click=${() => actions.update({ wholeLadder: !state.wholeLadder })}
            >
              ${state.wholeLadder ? "Show the top ten" : `Show all ${all.length} decks`}
            </button>`
          : nothing
      }`,
    `Every deck by Command Spark. The line marks the pod's average, ${mean.toFixed(1)}.`,
  );
}

function brackets(state: PodState, decks: PodDeck[]) {
  const rows = bracketsByPlayer(decks);
  if (!rows.length) return nothing;
  const max = Math.max(...rows.map((row) => row.total));
  return section(
    "Bracket spread",
    html`<ul class="pod-bars pod-brackets">
      ${rows.map(
        (row) =>
          html`<li>
            <span class="pod-bar-label">${bracketName(row.key)}</span>
            <span
              class="pod-stack"
              role="img"
              aria-label=${row.owners.map((o) => `${o.name} ${o.count}`).join(", ")}
              >${row.owners.map(
                (o) =>
                  html`<i
                    title=${`${o.name}: ${o.count}`}
                    class=${state.highlighted && state.highlighted !== o.owner ? "pod-dim" : ""}
                    style=${styleMap({
                      width: `${(o.count / max) * 100}%`,
                      background: playerColor(state, o.owner),
                    })}
                  ></i>`,
              )}</span
            >
            <span class="pod-bar-value">${row.total}</span>
          </li>`,
      )}
    </ul>`,
  );
}

export function decksTab(state: PodState, decks: PodDeck[], actions: PodActions) {
  const chosen = state.players.find((player) => player.key === state.highlighted);
  const series = [{ name: "Pod average", color: "var(--gold)", values: axisAverages(decks) }];
  if (chosen)
    series.push({
      name: chosen.name,
      color: chosen.color,
      values: axisAverages(decks.filter((deck) => deck.owner === chosen.key)),
    });
  return html`
    ${section(
      "Pace and Venom",
      html`${playerChips(state, actions)}
      ${paceChart(
        decks,
        (owner) => playerColor(state, owner),
        (commander) => state.art.get(commander),
        state.highlighted,
        (deck) => actions.openDeck(deck),
      )}`,
      "Tap a deck to see it. Decks that would overlap are moved slightly apart.",
    )}
    ${section(
      "The pod's shape",
      html`${playerChips(state, actions)} ${podRadar(series)}`,
      chosen
        ? `The pod's average, then ${chosen.name}'s.`
        : state.players.length > 1
          ? "The average of every deck. Choose a player to lay theirs over it."
          : "The average of every deck.",
    )}
    ${ladder(state, decks, actions)} ${brackets(state, decks)}
  `;
}

export function styleTab(state: PodState, decks: PodDeck[]) {
  const wins = winStyles(decks);
  const unused = unusedWinStyles(decks);
  const favourites = podFavourites(decks);
  const pets = petCards(decks);
  const pairs = colourPairs(decks);
  const open = pairs.filter((pair) => !pair.count);
  return html`
    ${section(
      "How we win",
      html`${barRows(
        wins.map((win) => ({
          key: win.name,
          label: win.name,
          value: win.count,
          shown: String(win.count),
        })),
      )}
      ${unused.length ? html`<p class="pod-note">${`Nobody has built: ${unused.join(", ")}.`}</p>` : nothing}`,
      "Each deck's main way to win.",
    )}
    ${section(
      "Colour pairs",
      html`<ul class="pod-pairs">
        ${pairs.map(
          (pair) =>
            html`<li class=${pair.count ? "" : "pod-pair-open"}>
              <span class="pod-pair-mana"
                >${[...pair.colors].map((color) => manaSymbol(color, 20))}</span
              >
              <b>${pair.name}</b>
              <small
                >${pair.count ? `${pair.count} deck${pair.count === 1 ? "" : "s"}` : "Open"}</small
              >
            </li>`,
        )}
      </ul>`,
      open.length
        ? "Decks that are exactly these two colours. The dashed ones are free for your next brew."
        : "Decks that are exactly these two colours. Your pod has built all ten.",
    )}
    ${
      favourites.length
        ? section(
            "Pod favourites",
            barRows(
              favourites.map((card) => ({
                key: card.name,
                label: cardNameLink(card.name),
                value: card.count,
                shown: `${card.count} of ${decks.length}`,
              })),
              decks.length,
            ),
            "The nonland cards in most of your decks, leaving out Sol Ring and Arcane Signet.",
          )
        : nothing
    }
    ${
      pets.length
        ? section(
            "Signature cards",
            html`<div class="pod-pets">
              ${pets.map(
                (pet) =>
                  html`<div>
                    <b>${ownerDot(state, pet.owner)}${pet.ownerName}</b>
                    ${pet.cards.map(
                      (card) =>
                        html`<span
                          >${cardNameLink(card.name)}<small>${`×${card.count}`}</small></span
                        >`,
                    )}
                  </div>`,
              )}
            </div>`,
            "In two or more of one player's decks, and in nobody else's.",
          )
        : nothing
    }
  `;
}
