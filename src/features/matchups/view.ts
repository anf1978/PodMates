// Matchup Lab: the panel's markup. Two deck pickers, a Run button, and the result of the simulated games
// with a plain explanation of what the model does and leaves out.
import { html, nothing, type TemplateResult } from "../../ui/html";
import {
  GROUP_LABELS,
  detailRows,
  headline,
  unresolvedNote,
  type DeckGroup,
  type DeckOption,
  type MatchupState,
} from "./state";

export interface MatchupActions {
  pickMine(id: string): void;
  pickOpponent(id: string): void;
  run(): void;
}

const ABOUT =
  "PodMates plays your deck against the opponent 400 times, one on one at 40 life, each deck going first in half the games. Both decks mulligan by the same rule as the opening-hand simulation, play lands and ramp, cast their commander, and cast creatures, removal (on the biggest threat), board wipes (only when behind), counterspells (held for the biggest threat or a combo piece), burn, card draw and token makers. Creatures attack and block by simple fixed rules. A deck wins by combat, by direct damage, or by assembling a combo PodMates recognises (tutors find missing pieces). A game still undecided at turn 15 goes to the deck clearly ahead on life and board, shown as \"on points\". It is a model, not a game of Magic: it does not know what most cards' text does beyond these roles, does not play politics, and only knows the combos in PodMates' combo list and Commander Spellbook snapshot. Competitive decks that win through lines it does not recognise are understated. Use it to compare decks and changes, not as a forecast.";

function picker(
  id: string,
  label: string,
  options: readonly DeckOption[],
  selected: string | null,
  onPick: (id: string) => void,
  disabled: boolean,
): TemplateResult {
  const groups = [...new Set(options.map((o) => o.group))] as DeckGroup[];
  return html`<label class="mu-pick" for=${id}
    ><span class="mu-pick-label">${label}</span
    ><select
      id=${id}
      .value=${selected || ""}
      ?disabled=${disabled}
      @change=${(e: Event) => onPick((e.currentTarget as HTMLSelectElement).value)}
    >
      ${groups.map(
        (g) =>
          html`<optgroup label=${GROUP_LABELS[g]}>
            ${options
              .filter((o) => o.group === g)
              .map(
                (o) =>
                  html`<option value=${o.id} ?selected=${o.id === selected}>${o.label}</option>`,
              )}
          </optgroup>`,
      )}
    </select></label
  >`;
}

function results(state: MatchupState): TemplateResult | typeof nothing {
  if (!state.result || !state.resultFor) return nothing;
  const note = unresolvedNote(state.result);
  return html`<div class="mu-result" aria-live="polite">
    <p class="mu-headline">${headline(state.result)}</p>
    <table class="mu-table">
      <thead>
        <tr>
          <th scope="col"></th>
          <th scope="col">${state.resultFor[0]}</th>
          <th scope="col">${state.resultFor[1]}</th>
        </tr>
      </thead>
      <tbody>
        ${detailRows(state.result).map(
          ([label, a, b]) =>
            html`<tr>
              <th scope="row">${label}</th>
              <td>${a}</td>
              <td>${b}</td>
            </tr>`,
        )}
      </tbody>
    </table>
    ${note ? html`<p class="mu-note">${note}</p>` : nothing}
  </div>`;
}

export function panelView(state: MatchupState, actions: MatchupActions): TemplateResult {
  if (state.phase === "signedOut")
    return html`<p class="mu-intro">
      ${"Sign in to test your saved decks against precons and your podmates' decks."}
    </p>`;
  if (state.phase === "loading" || state.phase === "closed")
    return html`<p class="mu-status">${"Gathering decks…"}</p>`;
  const busy = state.phase === "running";
  const canRun = !busy && !!state.mineId && !!state.opponentId;
  return html`<p class="mu-intro">
      ${"Test one of your saved decks against a precon or a podmate's shared deck, over hundreds of simulated games."}
    </p>
    ${
      state.mine.length
        ? html`<div class="mu-pickers">
              ${picker("muMine", "Your deck", state.mine, state.mineId, actions.pickMine, busy)}
              ${picker("muOpponent", "Opponent", state.opponents, state.opponentId, actions.pickOpponent, busy)}
            </div>
            <div class="row">
              <button id="muRunBtn" ?disabled=${!canRun} @click=${actions.run}>
                ${busy ? "Simulating…" : "Run 400 games"}
              </button>
            </div>`
        : nothing
    }
    ${state.message ? html`<p class="mu-status" role="status">${state.message}</p>` : nothing}
    ${busy ? nothing : results(state)}
    <details class="mu-about">
      <summary>${"How does this work?"}</summary>
      <p>${ABOUT}</p>
    </details>`;
}
