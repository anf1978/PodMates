// Unified saved/linked deck rows and their refresh/remove/summary actions.
import { deleteDeck } from "../../services/cloud/decks";
import { refreshLinkedDeck, removeLinkedDeck } from "../../services/cloud/linked-decks";
import { reportError } from "../../services/report-error";
import { getCurrentUser } from "../../services/cloud/session";
import { emptyNote, artCredits, deckFace, deckVars } from "../../ui/deck-art";
import { html, nothing, render, styleMap } from "../../ui/html";
import { showToast } from "../../ui/toast";
import { loadAndMergeMyDecks } from "./decks";
import { refreshSavedDecks } from "../../services/saved-decks";
import { errorMessage } from "./account";
import { profileRuntime } from "./runtime";
import { myDecksSummaryCache, openDeckSummaryPopup } from "./summary";
import type { ProfileDeck } from "./state";

export function renderMyDecksList(modal: HTMLElement, decks: ProfileDeck[]): void {
  const container = modal.querySelector<HTMLElement>("#profileLinkedDecks");
  if (!container) return;
  const count = modal.querySelector("#profileDeckCount");
  if (count) count.textContent = `(${decks.length})`;
  if (!decks.length) {
    render(
      emptyNote(
        "book",
        'No decks saved yet. Use "Save deck" on the Deck chart page, or add a link above.',
      ),
      container,
    );
    return;
  }
  const uid = getCurrentUser()?.uid;
  render(
    html`<div class="deck-tiles">
        ${decks.map((deck) => {
          const source = sourceName(deck);
          const { commander } = deck;
          const bits = [`${deck.cardCount} cards`];
          if (deck.isLinked) bits.unshift(source);
          return html`<div
            class="deck-tile deck-tile-with-actions"
            style=${styleMap(deckVars(commander || ""))}
          >
            <button
              type="button"
              class="deck-pick"
              data-action="view-summary"
              data-id=${deck.id}
              @click=${() => openDeckSummaryPopup(deck)}
            >
              ${deckFace(
                commander || "",
                html`<b class="pm-deck-name-link">${deck.name}</b>
                  ${
                    commander && !deck.name.startsWith(commander)
                      ? html`<span translate="no">${commander}</span>`
                      : nothing
                  }
                  <span class="deck-soft">${bits.join(" · ")}</span>`,
                deck.player ? { uid, name: deck.player } : null,
              )}
            </button>
            <div class="deck-actions">
              ${deck.url ? html`<button class="ghost" data-action="refresh" data-id=${deck.id} @click=${(event: Event) => refresh(event, modal, deck)}>Refresh</button>` : nothing}
              <button
                class="ghost profile-deck-remove"
                data-action="remove"
                data-id=${deck.id}
                @click=${(event: Event) => remove(event, modal, deck)}
              >
                Remove
              </button>
            </div>
          </div>`;
        })}
      </div>
      ${
        decks.some((deck) => deck.isLinked)
          ? html`<p class="profile-linked-hint">
              Refresh brings in what a linked deck looks like on its own site right now.
            </p>`
          : nothing
      }
      ${artCredits()}`,
    container,
  );
}

const sourceName = (deck: ProfileDeck): string =>
  deck.source === "archidekt" ? "Archidekt" : deck.source === "moxfield" ? "Moxfield" : "Saved";

async function refresh(event: Event, modal: HTMLElement, deck: ProfileDeck): Promise<void> {
  event.stopPropagation();
  const button = event.currentTarget as HTMLButtonElement;
  button.disabled = true;
  button.textContent = "…";
  try {
    const result = await refreshLinkedDeck(deck.rawId!, deck.url!);
    if (result.ok) {
      myDecksSummaryCache.delete(deck.id);
      void refreshSavedDecks(); // the latest decks on the front page follow
      const refreshed = await loadAndMergeMyDecks();
      if (modal.isConnected) renderMyDecksList(modal, refreshed);
      showToast(`“${deck.name}” refreshed.`);
    } else {
      showToast(`Could not refresh: ${result.error}`);
    }
  } catch (error) {
    reportError(error, { operation: "cloud", userTriggered: true });
    showToast(`Could not refresh: ${errorMessage(error)}`);
  } finally {
    button.disabled = false;
    button.textContent = "Refresh";
  }
}

function remove(event: Event, modal: HTMLElement, deck: ProfileDeck): void {
  event.stopPropagation();
  profileRuntime().confirm(`Remove "${deck.name}" from your profile?`, async () => {
    try {
      if (deck.source === "saved") await deleteDeck(deck.rawKey);
      else await removeLinkedDeck(deck.rawId!);
      myDecksSummaryCache.delete(deck.id);
      void refreshSavedDecks(); // the latest decks on the front page follow
      const refreshed = await loadAndMergeMyDecks();
      if (modal.isConnected) renderMyDecksList(modal, refreshed);
    } catch (error) {
      reportError(error, { operation: "cloud", userTriggered: true });
      showToast(`Could not remove this deck: ${errorMessage(error)}`);
    }
  });
}
