// The front page's shelf: the signed-in person's newest decks as art, one tap from the form, with the same
// art behind the logo. Without decks it offers two ways to begin. Reads only the decks already loaded.
import { loadSavedDecks } from "../../services/saved-decks";
import { artCredits, artReel, deckFace, deckVars } from "../../ui/deck-art";
import { html, nothing, render, styleMap, type TemplateResult } from "../../ui/html";

const SHOWN = 4;

const press = (id: string) => () => document.getElementById(id)?.click();

const starters = (): TemplateResult =>
  html`<div class="deck-shelf-starters">
    <button type="button" class="ghost" @click=${press("sampleBtn")}>
      <b>Browse ready-made decks</b><span>Precons and showcase lists to chart at once</span>
    </button>
    <button type="button" class="ghost" @click=${press("openDeckBuilderBtn")}>
      <b>Build from scratch</b><span>Search for cards and add them one by one</span>
    </button>
  </div>`;

export function shelfView(load: (key: string) => void): TemplateResult {
  const decks = Object.entries(loadSavedDecks())
    .sort(([, a], [, b]) => (b.savedAt || 0) - (a.savedAt || 0))
    .slice(0, SHOWN);
  if (!decks.length) return starters();
  return html`<h3 class="deck-shelf-title">Your latest decks</h3>
    <div class="deck-tiles deck-shelf-tiles">
      ${decks.map(
        ([key, deck]) =>
          html`<button
            type="button"
            class="deck-tile"
            data-shelf-deck=${key}
            style=${styleMap(deckVars(deck.commander || ""))}
            @click=${() => load(key)}
          >
            ${deckFace(
              deck.commander || "",
              html`<b>${deck.deckName || key}</b
                >${(deck.deckName || key).startsWith(deck.commander) ? nothing : html`<span class="deck-soft">${deck.commander}</span>`}`,
            )}
          </button>`,
      )}
    </div>
    ${artCredits()}`;
}

export function renderShelf(load: (key: string) => void): void {
  const shelf = document.getElementById("deckShelf");
  if (shelf) render(shelfView(load), shelf);
  const front = document.getElementById("frontArt");
  if (!front) return;
  const commanders = Object.values(loadSavedDecks())
    .sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0))
    .map((deck) => deck.commander)
    .filter(Boolean);
  render(commanders.length ? artReel([...new Set(commanders)]) : nothing, front);
}
