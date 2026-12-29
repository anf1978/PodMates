// One of the pod's decks at a glance, opened on top of the profile so closing it returns there.
import { bracketName } from "../../../engine/brackets.ts";
import { artCredit } from "../../../services/card-art.ts";
import { playerAvatar } from "../../../ui/avatar.ts";
import { deckColors, applyDeckColors } from "../../../ui/deck-colors.ts";
import { html, nothing, render } from "../../../ui/html.ts";
import { openTadOverlay } from "../../../ui/tad-modal.ts";
import { publicProfileRuntime } from "../public-runtime.ts";
import { barRows } from "./charts.ts";
import { POD_AXES, type PodDeck } from "./stats.ts";

/** `highlight` shows this player's decks on the Decks tab; left out when the pod has one player. */
export function openDeckCard(
  deck: PodDeck,
  art: string | undefined,
  highlight?: () => void,
  color = "",
): void {
  const { modal, handle } = openTadOverlay({
    stacked: true,
    id: "podDeckOverlay",
    modalClass: "tad-modal pod-deck",
    modalStyle: "max-width:420px",
  });
  if (deck.identity !== null) applyDeckColors(modal, deckColors([deck.identity]));
  const credit = artCredit([deck.commander]);
  render(
    html`<button class="tad-close" @click=${() => handle.close()}>Close ×</button>
      ${art ? html`<img class="pod-deck-art" src=${art} alt="" />` : nothing}
      <h2>${deck.label}</h2>
      <p class="tad-sub">
        ${playerAvatar(deck.owner, deck.ownerName, "s", color)}${deck.ownerName}
      </p>
      <dl class="pod-facts">
        <div>
          <dt>Command Spark</dt>
          <dd>${deck.spark.toFixed(1)}</dd>
        </div>
        ${
          deck.bracketKey
            ? html`<div>
                <dt>Bracket</dt>
                <dd>${bracketName(deck.bracketKey)}</dd>
              </div>`
            : nothing
        }
        <div>
          <dt>Pace</dt>
          <dd>${deck.pace.toFixed(1)}</dd>
        </div>
        <div>
          <dt>Wins with</dt>
          <dd>${deck.winsWith}</dd>
        </div>
      </dl>
      ${barRows(
        POD_AXES.map((axis) => ({
          key: axis.key,
          label: axis.label,
          value: deck.scores[axis.key],
          shown: deck.scores[axis.key].toFixed(1),
        })),
        10,
      )}
      <button
        type="button"
        id="podDeckChartBtn"
        class="pod-deck-chart"
        @click=${() => {
          const runtime = publicProfileRuntime();
          runtime.closeTryADeckModal();
          runtime.chartDeck(deck.source);
        }}
      >
        Chart this deck
      </button>
      ${
        highlight
          ? html`<button
              type="button"
              id="podDeckHighlightBtn"
              class="ghost pod-deck-highlight"
              @click=${() => {
                handle.close();
                highlight();
              }}
            >
              ${`Highlight ${deck.ownerName}'s decks`}
            </button>`
          : nothing
      }
      ${art && credit ? html`<p class="pod-credit">${credit}</p>` : nothing}`,
    modal,
  );
}
