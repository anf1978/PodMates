// The end of the results: the deck as a shareable card, with what people do next beside it.

import { fetchCardImageUrl } from "../../../services/card-art.ts";
import { emit } from "../../../services/events.ts";
import { html, render } from "../../../ui/html.ts";
import { showToast } from "../../../ui/toast.ts";
import { drawShareCard, loadArt, shareAltText, toPng, type ShareCard } from "./share-image.ts";
import { artCredit } from "./title-card.ts";

export interface FinalePorts {
  /** Opens Matchup Lab with the charted deck chosen. */
  compare(deck: { deckName: string; commanders: string[] }): void;
}

function fileName(card: ShareCard): string {
  const name = card.story.deckName || card.story.commanders.join(" ") || "deck";
  return `${name.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "deck"}-podmates.png`;
}

function download(blob: Blob, name: string): void {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}

async function share(canvas: HTMLCanvasElement, card: ShareCard, save: boolean): Promise<void> {
  const blob = await toPng(canvas);
  if (!blob) return showToast("This browser couldn't make the picture.");
  const name = fileName(card);
  const files = [new File([blob], name, { type: "image/png" })];
  if (save || !navigator.canShare?.({ files })) {
    download(blob, name);
    return showToast("Deck card saved as a picture.");
  }
  try {
    await navigator.share({ files });
  } catch (error) {
    // Closing the share sheet is not a problem; anything else falls back to saving.
    if ((error as Error).name !== "AbortError") download(blob, name);
  }
}

let latest = 0;

export function renderFinale(ports: FinalePorts, story: Omit<ShareCard, "credit" | "date">): void {
  const run = ++latest;
  const area = document.getElementById("finaleArea");
  if (!area) return;
  const commander = story.story.commanders[0];
  const card: ShareCard = { ...story, credit: "", date: new Date() };
  const canvas = () => area.querySelector("canvas") as HTMLCanvasElement;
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
            Test it in Matchup Lab
          </button>
        </div>
      </div>
    </div>`,
    area,
  );
  drawShareCard(canvas(), card, null);
  if (!commander) return;
  void fetchCardImageUrl(commander, "art_crop")
    .then(loadArt)
    .then((art) => {
      if (!art || run !== latest) return;
      card.credit = artCredit([commander]);
      drawShareCard(canvas(), card, art);
    });
}
