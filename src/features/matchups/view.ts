// Matchup Lab: the panel. A "versus" card with a tile per deck (colours, name, Spark and bracket, a
// Change button), the Run matchup and Gauntlet buttons with a progress bar, then the result, the gauntlet
// and recent matchups, and a plain explanation of the model.
import { artCredits, deckFace, deckVars } from "../../ui/deck-art";
import { html, nothing, styleMap, type TemplateResult } from "../../ui/html";
import { gauntletView, recentView, resultView, type ResultActions } from "./results-view";
import { GAUNTLET_SIZE, type DeckOption, type DeckSummary, type MatchupState } from "./state";

export interface MatchupActions extends ResultActions {
  chooseMine(): void;
  chooseOpponent(): void;
  /** Empties one tile. */
  clear(side: "mine" | "theirs"): void;
  /** Empties both tiles and removes the results on show. */
  startOver(): void;
  run(): void;
  gauntlet(): void;
  /** Loads the decks again after a failure. */
  retry(): void;
}

const ABOUT =
  "PodMates plays your deck against the opponent 400 times, one on one at 40 life, each deck going first in half the games. Both decks mulligan by the same rule as the opening-hand simulation, play lands and ramp, cast their commander, and cast creatures, removal (on the biggest threat), board wipes (only when behind), counterspells (held for the biggest threat or a combo piece), burn, card draw, token makers, Equipment, Auras, team pumps, extra turns and reanimation. Commanders and other permanents also do what they do every turn, such as making tokens, dealing damage or adding +1/+1 counters. Creatures attack and block by simple fixed rules. A deck wins by combat (including 21 commander damage or 10 poison), by direct damage, by milling, or by assembling a combo PodMates recognises (tutors find missing pieces). A game still undecided at turn 15 goes to the deck clearly ahead on life and board, shown as \"on points\". It is a model, not a game of Magic: it does not know what most cards' text does beyond these roles, does not play politics, and only knows the combos in PodMates' combo list and Commander Spellbook snapshot. Competitive decks that win through lines it does not recognise are understated. Use it to compare decks and changes, not as a forecast.";

function tile(
  side: "mine" | "theirs",
  deck: DeckOption | null,
  summary: DeckSummary | null | undefined,
  choose: () => void,
  clear: () => void,
  busy: boolean,
): TemplateResult {
  const role = side === "mine" ? "Your deck" : "Opponent";
  const label = html`<span class="mu-tile-role">${role}</span>`;
  if (!deck)
    return html`<button
      type="button"
      class="mu-tile deck-tile is-empty is-${side}"
      ?disabled=${busy}
      @click=${choose}
    >
      ${deckFace(
        "",
        html`${label}
          <b class="mu-tile-empty"
            >${side === "mine" ? "Choose your deck" : "Choose an opponent"}</b
          >`,
      )}
    </button>`;
  const facts = summary ? `Spark ${summary.spark.toFixed(1)} · ${summary.bracket}` : "";
  return html`<div
    class="mu-tile deck-tile deck-tile-with-actions is-${side}"
    style=${styleMap(deckVars(deck.commander))}
  >
    ${deckFace(
      deck.commander,
      html`${label}
        <b class="mu-tile-name">${deck.label}</b>
        <span class="mu-tile-meta">${deck.meta}</span>
        ${facts ? html`<span class="mu-tile-facts">${facts}</span>` : nothing}`,
    )}
    <span class="deck-actions">
      <button type="button" class="ghost mu-change" ?disabled=${busy} @click=${choose}>
        ${"Change"}
      </button>
      <button
        type="button"
        class="ghost mu-clear"
        aria-label=${side === "mine" ? "Clear your deck" : "Clear the opponent"}
        ?disabled=${busy}
        @click=${clear}
      >
        ${"Clear"}
      </button>
    </span>
  </div>`;
}

export function panelView(state: MatchupState, actions: MatchupActions): TemplateResult {
  if (state.phase === "signedOut")
    return html`<p class="mu-intro">
      ${"Sign in to test your saved decks against precons and your podmates' decks."}
    </p>`;
  if (state.phase === "loading" || state.phase === "closed")
    return html`<p class="mu-intro">${"Gathering decks…"}</p>`;
  const mine = state.mine.find((d) => d.id === state.mineId) || null;
  const opp = state.opponents.find((d) => d.id === state.opponentId) || null;
  const busy = !!state.progress;
  const canRun = !busy && !!mine && !!opp;
  const runLabel = busy ? "Simulating…" : !opp ? "Choose an opponent to run" : "Run matchup";
  return html`<p class="mu-intro">
      ${"Pit one of your saved decks against a precon or a podmate's deck and see how hundreds of simulated games go."}
    </p>
    ${
      state.mine.length
        ? html`<div class="mu-versus">
              ${tile("mine", mine, mine ? state.summaries[mine.id] : null, actions.chooseMine, () => actions.clear("mine"), busy)}
              <span class="mu-vs" aria-hidden="true">${"VS"}</span>
              ${tile("theirs", opp, opp ? state.summaries[opp.id] : null, actions.chooseOpponent, () => actions.clear("theirs"), busy)}
            </div>
            <div class="mu-actions">
              <button
                type="button"
                id="muRunBtn"
                class="mu-run"
                ?disabled=${!canRun}
                @click=${actions.run}
              >
                ${runLabel}
              </button>
              <button
                type="button"
                id="muGauntletBtn"
                class="ghost mu-gauntlet-btn"
                ?disabled=${busy || !mine}
                @click=${actions.gauntlet}
              >
                ${
                  state.gauntletHistory && mine && state.gauntletHistory.mineId === mine.id
                    ? `Gauntlet: next ${GAUNTLET_SIZE}`
                    : `Gauntlet: ${GAUNTLET_SIZE} opponents`
                }
              </button>
              ${
                (mine || opp || state.current || state.gauntlet) && !busy
                  ? html`<button
                      type="button"
                      id="muStartOverBtn"
                      class="ghost mu-start-over"
                      @click=${actions.startOver}
                    >
                      ${"Start over"}
                    </button>`
                  : nothing
              }
            </div>
            <p class="mu-hint">
              ${"400 games per matchup, about a second each. The Gauntlet runs your deck against six suggested opponents; press it again for six more."}
            </p>`
        : nothing
    }
    ${
      state.progress
        ? html`<div class="mu-progress" role="status">
            <span class="mu-progress-label">${state.progress.label}</span>
            <span class="mu-progress-track"
              ><span
                class="mu-progress-fill"
                style=${styleMap({ width: `${Math.round(state.progress.share * 100)}%` })}
              ></span
            ></span>
          </div>`
        : nothing
    }
    ${state.message ? html`<p class="mu-message" role="status">${state.message}</p>` : nothing}
    ${
      state.phase === "error" && !state.mine.length && state.message?.startsWith("Couldn't")
        ? html`<button type="button" class="ghost" id="muRetryBtn" @click=${actions.retry}>
            ${"Try again"}
          </button>`
        : nothing
    }
    ${!busy && state.current ? resultView(state.current) : nothing}
    ${
      !busy && state.gauntlet
        ? gauntletView(state.gauntlet, state.gauntletHistory?.round ?? 1, actions)
        : nothing
    }
    ${state.recent.length > 1 ? recentView(state.recent, actions) : nothing}
    ${state.mine.length ? artCredits() : nothing}
    <details class="mu-about">
      <summary>${"How does this work?"}</summary>
      <p>${ABOUT}</p>
    </details>`;
}
