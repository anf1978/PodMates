// The end of the results: the deck as a shareable card, with what people do next beside it.

import { artCredit, fetchCardImageUrl } from "../../../services/card-art.ts";
import { emit } from "../../../services/events.ts";
import { html, render } from "../../../ui/html.ts";
import { loadArt, pictureName, sharePicture } from "../../../ui/share-picture.ts";
import { drawShareCard, shareAltText, type ShareCard } from "./share-image.ts";

export interface FinalePorts {
  /** Opens Matchup Lab with the charted deck chosen. */
  compare(deck: { deckName: string; commanders: string[] }): void;
}

const fileName = (card: ShareCard): string =>
  pictureName(card.story.deckName || card.story.commanders.join(" ") || "deck", "deck");

const share = (canvas: HTMLCanvasElement, card: ShareCard, save: boolean): Promise<void> =>
  sharePicture(canvas, fileName(card), save, "Deck card saved as a picture.");

let latest = 0;
let shareLatest: (() => void) | null = null;

/** Shares the charted deck's card (the results bar's Share). */
export const shareDeckCard = (): void => shareLatest?.();

export function renderFinale(ports: FinalePorts, story: Omit<ShareCard, "credit" | "date">): void {
  const run = ++latest;
  const area = document.getElementById("finaleArea");
  if (!area) return;
  const commander = story.story.commanders[0];
  const card: ShareCard = { ...story, credit: "", date: new Date() };
  const canvas = () => area.querySelector("canvas") as HTMLCanvasElement;
  shareLatest = () => void share(canvas(), card, false);
  render(
    html`<div class="fn">
      <canvas class="fn-card" role="img" aria-label=${shareAltText(card)}></canvas>
      <div class="fn-side">
        <p class="fn-lead">
          Your deck, ready for the table. Send it to your pod before game night.
        </p>
        <div class="fn-actions">
          <button type="button" @click=${() => void share(canvas(), card, false)}>
            Share card
          </button>
          <button type="button" class="ghost" @click=${() => void share(canvas(), card, true)}>
            Save picture
          </button>
          <button type="button" class="ghost" @click=${() => emit("decks:save", undefined)}>
            Save to my decks
          </button>
          <button type="button" class="ghost" @click=${() => ports.compare(story.story)}>
            Test it in Matchup lab
          </button>
        </div>
      </div>
    </div>`,
    area,
  );
  drawShareCard(canvas(), card, null);
  // Again once the fonts are here, and the art if there is any.
  void (commander ? fetchCardImageUrl(commander, "art_crop") : Promise.resolve(null))
    .then(loadArt)
    .then((art) => {
      if (run !== latest) return;
      if (art && commander) card.credit = artCredit([commander]);
      drawShareCard(canvas(), card, art);
    });
}
