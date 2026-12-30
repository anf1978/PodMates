// A battle as a picture to share (1080 × 1350): the winner's art, who played, how fun it was and a quote.
// Drawn on the device like the deck card and the pod card; nothing is uploaded.
import { artCredit } from "../../services/card-art";
import { avatarArt } from "../../ui/avatar";
import { commanderNames } from "../../ui/deck-art";
import { html, render } from "../../ui/html";
import {
  drawCover,
  fitText,
  loadArt,
  PICTURE_SERIF,
  pictureFonts,
  pictureName,
  sharePicture,
} from "../../ui/share-picture";
import { openTadOverlay } from "../../ui/tad-modal";
import { chronicleDeck, feedbackSummary, playedLabel, winnerLabel, type Chronicle } from "./state";
import { deckTitle } from "./story-view";

const [W, H, ART_H, EDGE] = [1080, 1350, 560, 72];
// Fixed colours: the picture is seen outside the app, so it doesn't follow the page's theme.
const [INK, SOFT, GOLD, GROUND] = ["#f0e6d2", "#b8a88a", "#ffe07a", "#14100c"];
type Art = ReadonlyMap<string, HTMLImageElement>;
const cardOf = (commander: string | undefined) => commanderNames(commander || "")[0] ?? "";

/** What the picture says, in reading order; also its text for screen readers. */
export function pictureText(entry: Chronicle) {
  const decks = (entry.decks || []).map(chronicleDeck);
  const champion = decks[entry.winnerDeck ?? -1] ?? null;
  const { fun, moments } = feedbackSummary(entry.feedbackResponses || []);
  return {
    champion,
    decks,
    result: champion ? "Won by" : (winnerLabel(entry) ?? "The battle"),
    title: champion ? deckTitle(champion) : entry.gatheringTitle || "A night at the table",
    byline: champion
      ? [champion.player, entry.gatheringTitle].filter(Boolean).join(" · ")
      : (entry.date ?? ""),
    fun: [fun ? `Fun: ${fun} out of 5` : "", playedLabel(entry)].filter(Boolean).join(" · "),
    quote: moments[0] ? `“${moments[0]}”` : "",
    date: entry.date || "",
  };
}

/** Splits text into at most `max` lines that fit; the last one is cut short. */
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number, max: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  lines.push(line);
  return lines.length > max ? [...lines.slice(0, max - 1), `${lines[max - 1]}…`] : lines;
}

export function drawBattle(canvas: HTMLCanvasElement, entry: Chronicle, art: Art): void {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const text = pictureText(entry);
  ctx.fillStyle = GROUND;
  ctx.fillRect(0, 0, W, H);
  const heroes = (text.champion ? [text.champion] : text.decks.slice(0, 6))
    .map((deck) => art.get(cardOf(deck.commander)))
    .filter((image) => image !== undefined);
  heroes.forEach((image, i) => {
    const width = W / heroes.length;
    drawCover(ctx, image, [i * width, 0, width, ART_H]);
  });
  const fade = ctx.createLinearGradient(0, 180, 0, ART_H);
  fade.addColorStop(0, "rgba(20,16,12,0)");
  fade.addColorStop(1, GROUND);
  ctx.fillStyle = fade;
  ctx.fillRect(0, 180, W, ART_H - 179);

  const write = (words: string, y: number, size: number, color: string, weight = "normal") => {
    ctx.fillStyle = color;
    ctx.fillText(fitText(ctx, words, size, W - EDGE * 2, weight), EDGE, y);
  };
  write(text.result, ART_H - 100, 38, SOFT);
  write(text.title, ART_H - 26, 72, GOLD, "bold");
  write(text.byline, ART_H + 32, 38, INK);
  ctx.fillStyle = GOLD;
  ctx.fillRect(EDGE, ART_H + 56, W - EDGE * 2, 4);

  // The other decks, two to a row.
  const others = text.decks.filter((deck) => deck !== text.champion).slice(0, 6);
  others.forEach((deck, i) => {
    const x = EDGE + (i % 2) * 478;
    const y = ART_H + 90 + Math.floor(i / 2) * 134;
    const image = art.get(cardOf(deck.commander));
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 3;
    if (image) drawCover(ctx, image, [x, y, 112, 112]);
    ctx.strokeRect(x, y, 112, 112);
    ctx.fillStyle = INK;
    ctx.fillText(fitText(ctx, deckTitle(deck), 38, 318), x + 130, y + 50);
    ctx.fillStyle = SOFT;
    ctx.fillText(fitText(ctx, deck.player || "", 32, 318, "normal"), x + 130, y + 92);
  });

  let y = ART_H + 150 + Math.ceil(others.length / 2) * 134;
  if (text.fun) {
    write(text.fun, y, 42, GOLD, "bold");
    y += 56;
  }
  ctx.font = `italic 40px ${PICTURE_SERIF}`;
  ctx.fillStyle = INK;
  const room = Math.floor((H - 110 - y) / 52);
  if (text.quote && room > 0)
    wrap(ctx, text.quote, W - EDGE * 2, Math.min(room, 4)).forEach((line, i) =>
      ctx.fillText(line, EDGE, y + i * 52),
    );

  ctx.fillStyle = SOFT;
  ctx.font = `bold 27px ${PICTURE_SERIF}`;
  ctx.fillText(`PodMates · ${text.date.split(",")[0]}`, EDGE, H - 58);
  if (art.size) {
    ctx.textAlign = "right";
    ctx.fillText(fitText(ctx, artCredit([...art.keys()]), 21, 540, "normal"), W - EDGE, H - 58);
    ctx.textAlign = "left";
  }
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 12;
  ctx.strokeRect(20, 20, W - 40, H - 40);
}

export function openBattlePicture(entry: Chronicle): void {
  const { modal, handle } = openTadOverlay({ stacked: true, id: "battlePictureOverlay" });
  const text = pictureText(entry);
  const send = (save: boolean) =>
    void sharePicture(
      modal.querySelector("canvas")!,
      pictureName(text.title, "battle"),
      save,
      "Battle saved as a picture.",
    );
  const spoken = [
    `${text.result} ${text.title}`,
    `Decks: ${text.decks.map(deckTitle).join(", ")}`,
    text.fun,
    text.quote,
  ];
  render(
    html`<button class="tad-close" @click=${() => handle.close()}>Close ×</button>
      <h2>Battle picture</h2>
      <canvas
        class="share-canvas"
        role="img"
        aria-label=${spoken.filter(Boolean).join(". ")}
      ></canvas>
      <div class="row share-actions">
        <button type="button" @click=${() => send(false)}>Share picture</button>
        <button type="button" class="ghost" @click=${() => send(true)}>Save picture</button>
      </div>`,
    modal,
  );
  const canvas = modal.querySelector("canvas")!;
  drawBattle(canvas, entry, new Map());
  const art = new Map<string, HTMLImageElement>();
  const cards = new Set(text.decks.map((deck) => cardOf(deck.commander)).filter(Boolean));
  void Promise.all([
    pictureFonts(),
    ...[...cards].map(async (card) => {
      const image = await loadArt(await avatarArt(card));
      if (image) art.set(card, image);
    }),
  ]).then(() => {
    if (handle.isOpen) drawBattle(canvas, entry, art);
  });
}
