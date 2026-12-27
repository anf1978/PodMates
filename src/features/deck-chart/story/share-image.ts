// The shareable deck card: a trading-card style picture (1080 × 1350) drawn on a canvas from the
// chart on screen. Nothing is uploaded; the picture only leaves the device if the person shares it.

import type { AxisScores } from "../../../services/current-chart.ts";
import { deckAccents } from "../../../ui/deck-colors.ts";
import { AXES } from "../results/radar.ts";
import { bracketParts, type DeckStory } from "./title-card.ts";

export const CARD_W = 1080;
export const CARD_H = 1350;
const ART_H = 560;
const SERIF = "Georgia, 'Times New Roman', serif";
// Fixed colours: the picture is seen outside the app, so it doesn't follow the page's theme.
const INK = "#f0e6d2";
const SOFT = "#b8a88a";
const GOLD = "#ffe07a";
const GROUND = "#14100c";

export interface ShareCard {
  story: DeckStory;
  scores: AxisScores;
  /** Artist line, when art is shown. */
  credit: string;
  /** When the deck was charted, so a kept card shows how the deck looked back then. */
  date: Date;
}

/** "27 Dec 2026": the same in every country, unlike 27/12 or 12/27. */
export const cardDate = (date: Date): string =>
  date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

type Ctx = CanvasRenderingContext2D;

/** Art the canvas may export. The extra query keeps it apart from copies cached without CORS. */
export function loadArt(url: string | null): Promise<HTMLImageElement | null> {
  if (!url) return Promise.resolve(null);
  return new Promise((resolve) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = url + (url.includes("?") ? "&" : "?") + "share=1";
  });
}

/** Sets the largest font up to `size` at which `text` fits `width`; cuts it short at 60%. */
function fitText(ctx: Ctx, text: string, size: number, width: number, weight = "bold"): string {
  let px = size;
  const font = () => (ctx.font = `${weight} ${px}px ${SERIF}`);
  font();
  while (ctx.measureText(text).width > width && px > size * 0.6) {
    px -= 2;
    font();
  }
  let shown = text;
  while (ctx.measureText(shown).width > width && shown.length > 4)
    shown = shown.replace(/…$/, "").slice(0, -1).trimEnd() + "…";
  return shown;
}

function drawArt(ctx: Ctx, art: HTMLImageElement | null, accents: readonly string[]): void {
  if (art) {
    const scale = Math.max(CARD_W / art.width, ART_H / art.height);
    const [w, h] = [art.width * scale, art.height * scale];
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, CARD_W, ART_H);
    ctx.clip();
    ctx.drawImage(art, (CARD_W - w) / 2, (ART_H - h) * 0.3, w, h);
    ctx.restore();
  } else {
    const wash = ctx.createLinearGradient(0, 0, CARD_W, ART_H);
    accents.forEach((c, i) => wash.addColorStop(i / Math.max(1, accents.length - 1), c));
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, CARD_W, ART_H);
    ctx.globalAlpha = 1;
  }
  const fade = ctx.createLinearGradient(0, ART_H - 330, 0, ART_H);
  fade.addColorStop(0, "rgba(20,16,12,0)");
  fade.addColorStop(1, GROUND);
  ctx.fillStyle = fade;
  ctx.fillRect(0, ART_H - 330, CARD_W, 331);
}

function drawRadar(ctx: Ctx, scores: AxisScores, accent: string, cx: number, cy: number): void {
  const radius = 185;
  const at = (i: number, frac: number): [number, number] => {
    const angle = (Math.PI * 2 * i) / 5 - Math.PI / 2;
    return [cx + Math.cos(angle) * radius * frac, cy + Math.sin(angle) * radius * frac];
  };
  const shape = (frac: (i: number) => number) => {
    ctx.beginPath();
    AXES.forEach((_, i) => ctx.lineTo(...at(i, frac(i))));
    ctx.closePath();
  };
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(232,193,74,0.5)";
  for (const level of [0.25, 0.5, 0.75, 1]) {
    shape(() => level);
    ctx.stroke();
  }
  shape((i) => Math.max(0.04, scores[AXES[i]!.key] / 10));
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = accent;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.lineWidth = 5;
  ctx.strokeStyle = accent;
  ctx.stroke();
  AXES.forEach((axis, i) => {
    const [x, y] = at(i, 1.17);
    ctx.textAlign = i === 0 ? "center" : i < 3 ? "left" : "right";
    ctx.font = `bold 40px ${SERIF}`;
    ctx.fillStyle = GOLD;
    ctx.fillText(scores[axis.key].toFixed(1), x, y);
    ctx.font = `27px ${SERIF}`;
    ctx.fillStyle = INK;
    ctx.fillText(axis.short === "Consist." ? "Consistency" : axis.label, x, y + 31);
  });
}

function drawFact(ctx: Ctx, label: string, value: string, y: number, width = 260, size = 54): void {
  ctx.textAlign = "left";
  ctx.font = `26px ${SERIF}`;
  ctx.fillStyle = SOFT;
  ctx.fillText(label.toUpperCase(), 72, y);
  ctx.fillStyle = INK;
  ctx.fillText(fitText(ctx, value, size, width), 72, y + size + 4);
}

/** What the picture says, for screen readers. */
export function shareAltText({ story, scores, date }: ShareCard): string {
  const axes = AXES.map((a) => `${a.label} ${scores[a.key].toFixed(1)}`).join(", ");
  const win = story.winCon ? ` Wins with ${story.winCon.label}.` : "";
  return `Deck card for ${story.deckName || story.commanders.join(" / ") || "this deck"}: Bracket ${story.bracket.bracket}, Spark ${story.spark.toFixed(1)}.${win} ${axes}. Charted ${cardDate(date)}.`;
}

export function drawShareCard(
  canvas: HTMLCanvasElement,
  card: ShareCard,
  art: HTMLImageElement | null,
): boolean {
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;
  const { story, scores } = card;
  const accents = deckAccents(story.colors);
  ctx.fillStyle = GROUND;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  drawArt(ctx, art, accents);

  const commanders = story.commanders.join(" / ");
  const title = story.deckName || commanders || "Commander deck";
  ctx.textAlign = "left";
  ctx.shadowColor = "rgba(0,0,0,0.9)";
  ctx.shadowBlur = 14;
  ctx.fillStyle = GOLD;
  ctx.fillText(fitText(ctx, title, 68, CARD_W - 144), 72, ART_H - 40);
  ctx.fillStyle = INK;
  if (commanders && commanders !== title)
    ctx.fillText(fitText(ctx, commanders, 34, CARD_W - 144, "italic"), 72, ART_H + 12);
  ctx.shadowBlur = 0;

  const band = ctx.createLinearGradient(72, 0, CARD_W - 72, 0);
  const stops = accents.length > 1 ? accents : [...accents, ...accents];
  stops.forEach((c, i) => band.addColorStop(i / (stops.length - 1), c));
  ctx.fillStyle = band;
  ctx.fillRect(72, ART_H + 40, CARD_W - 144, 6);

  const { number, name } = bracketParts(story.bracket.bracket);
  if (story.winCon) drawFact(ctx, "Wins with", story.winCon.label, 662, CARD_W - 144);
  drawFact(ctx, "Bracket", number, 840);
  if (name) ctx.fillText(fitText(ctx, name, 30, 240, "normal"), 72, 936);
  drawFact(ctx, "Spark", story.spark.toFixed(1), 1000, 260, 84);
  drawRadar(ctx, scores, accents[0] ?? GOLD, 690, 1010);

  ctx.fillStyle = SOFT;
  ctx.textAlign = "left";
  ctx.font = `bold 28px ${SERIF}`;
  ctx.fillText(`PodMates · ${cardDate(card.date)}`, 72, CARD_H - 62);
  ctx.textAlign = "right";
  if (art && card.credit)
    ctx.fillText(fitText(ctx, card.credit, 22, 520, "normal"), CARD_W - 72, CARD_H - 62);

  ctx.strokeStyle = band;
  ctx.lineWidth = 14;
  ctx.strokeRect(20, 20, CARD_W - 40, CARD_H - 40);
  return true;
}

export const toPng = (canvas: HTMLCanvasElement): Promise<Blob | null> =>
  new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
