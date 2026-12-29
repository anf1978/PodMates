// The shareable pod card (1080 × 1350), drawn on a canvas like the Deck Card.
import { artCredit } from "../../../services/card-art.ts";
import { avatarArt } from "../../../ui/avatar.ts";
import { drawAvatar } from "../../../ui/avatar-canvas.ts";
import { avatarFor } from "../../../ui/avatar-model.ts";
import { html, render } from "../../../ui/html.ts";
import {
  fitText,
  loadArt,
  PICTURE_SERIF,
  pictureName,
  sharePicture,
} from "../../../ui/share-picture.ts";
import { openTadOverlay } from "../../../ui/tad-modal.ts";
import { averageSpark, axisAverages, POD_AXES, superlatives, type PodDeck } from "./stats.ts";

const [W, H, ART_H] = [1080, 1350, 470];
// Fixed colours: the picture is seen outside the app, so it doesn't follow the page's theme.
const [INK, SOFT, GOLD, GROUND] = ["#f0e6d2", "#b8a88a", "#ffe07a", "#14100c"];

export interface PodCard {
  name: string;
  decks: readonly PodDeck[];
  players: number;
  battles: number | null;
  headliners: readonly string[];
  art: readonly string[];
  date: Date;
  /** The colour the charts give a player. */
  colorOf(key: string): string;
}

const cardDate = (date: Date) =>
  date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

const facts = (card: PodCard): [string, string][] => [
  ["Decks", String(card.decks.length)],
  ["Players", String(card.players)],
  ...(card.battles === null ? [] : [["Battles", String(card.battles)] as [string, string]]),
  ["Avg Spark", averageSpark(card.decks).toFixed(1)],
];

export function podCardAltText(card: PodCard): string {
  const awards = superlatives(card.decks).map((a) => `${a.title}: ${a.deck.label}`);
  return `Pod card for ${card.name}. ${facts(card)
    .map(([label, value]) => `${label} ${value}`)
    .join(", ")}. ${awards.join(", ")}.`;
}

export function drawPodCard(
  canvas: HTMLCanvasElement,
  card: PodCard,
  images: readonly HTMLImageElement[],
  avatarArts: ReadonlyMap<string, HTMLImageElement> = new Map(),
): void {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = GROUND;
  ctx.fillRect(0, 0, W, H);
  images.forEach((image, i) => {
    const width = W / images.length;
    const scale = Math.max(width / image.width, ART_H / image.height);
    ctx.save();
    ctx.beginPath();
    ctx.rect(i * width, 0, width, ART_H);
    ctx.clip();
    ctx.drawImage(
      image,
      i * width + (width - image.width * scale) / 2,
      (ART_H - image.height * scale) * 0.3,
      image.width * scale,
      image.height * scale,
    );
    ctx.restore();
  });
  const fade = ctx.createLinearGradient(0, 120, 0, ART_H);
  fade.addColorStop(0, "rgba(20,16,12,0)");
  fade.addColorStop(1, GROUND);
  ctx.fillStyle = fade;
  ctx.fillRect(0, 120, W, ART_H - 119);

  ctx.textAlign = "left";
  ctx.fillStyle = GOLD;
  ctx.fillText(fitText(ctx, card.name, 76, W - 144), 72, ART_H - 24);
  ctx.fillRect(72, ART_H + 12, W - 144, 5);

  const shown = facts(card);
  shown.forEach(([label, value], i) => {
    const x = 72 + (i * (W - 144)) / shown.length;
    ctx.fillStyle = SOFT;
    ctx.font = `25px ${PICTURE_SERIF}`;
    ctx.fillText(label.toUpperCase(), x, ART_H + 72);
    ctx.fillStyle = INK;
    ctx.font = `bold 62px ${PICTURE_SERIF}`;
    ctx.fillText(value, x, ART_H + 134);
  });

  drawRadar(ctx, card.decks);
  superlatives(card.decks).forEach((award, i) => {
    const y = 722 + i * 106;
    const { owner, ownerName } = award.deck;
    const avatar = avatarFor(owner);
    const art = avatarArts.get(avatar?.card || "") || null;
    drawAvatar(ctx, avatar, ownerName, card.colorOf(owner), [72, y - 16, 78], art);
    ctx.textAlign = "left";
    ctx.fillStyle = SOFT;
    ctx.font = `24px ${PICTURE_SERIF}`;
    ctx.fillText(award.title.toUpperCase(), 168, y);
    ctx.fillStyle = INK;
    ctx.fillText(fitText(ctx, award.deck.label, 34, 350), 168, y + 39);
    ctx.fillStyle = SOFT;
    ctx.fillText(fitText(ctx, ownerName, 25, 350, "italic"), 168, y + 69);
  });

  ctx.fillStyle = SOFT;
  ctx.font = `bold 27px ${PICTURE_SERIF}`;
  ctx.fillText(`PodMates · ${cardDate(card.date)}`, 72, H - 58);
  const credit =
    images.length || avatarArts.size ? artCredit([...card.headliners, ...avatarArts.keys()]) : "";
  ctx.textAlign = "right";
  if (credit) ctx.fillText(fitText(ctx, credit, 21, 560, "normal"), W - 72, H - 58);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 12;
  ctx.strokeRect(20, 20, W - 40, H - 40);
}

function drawRadar(ctx: CanvasRenderingContext2D, decks: readonly PodDeck[]): void {
  const [cx, cy, radius] = [786, 940, 150];
  const values = axisAverages(decks);
  const at = (i: number, frac: number): [number, number] => {
    const angle = (Math.PI * 2 * i) / 5 - Math.PI / 2;
    return [cx + Math.cos(angle) * radius * frac, cy + Math.sin(angle) * radius * frac];
  };
  const shape = (frac: (i: number) => number) => {
    ctx.beginPath();
    POD_AXES.forEach((_, i) => ctx.lineTo(...at(i, frac(i))));
    ctx.closePath();
  };
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(232,193,74,0.45)";
  for (const level of [0.25, 0.5, 0.75, 1]) {
    shape(() => level);
    ctx.stroke();
  }
  shape((i) => Math.max(0.04, values[POD_AXES[i]!.key] / 10));
  ctx.fillStyle = "rgba(255,224,122,0.3)";
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = GOLD;
  ctx.stroke();
  POD_AXES.forEach((axis, i) => {
    // The lower labels sit further out, clear of the shape's corners.
    const [x, y] = at(i, i === 0 ? 1.3 : i === 2 || i === 3 ? 1.24 : 1.1);
    ctx.textAlign = i === 0 ? "center" : i < 3 ? "left" : "right";
    if (i === 2 || i === 3) ctx.textAlign = "center";
    ctx.font = `bold 32px ${PICTURE_SERIF}`;
    ctx.fillStyle = GOLD;
    ctx.fillText(values[axis.key].toFixed(1), x, y);
    ctx.font = `22px ${PICTURE_SERIF}`;
    ctx.fillStyle = INK;
    ctx.fillText(axis.short, x, y + 26);
  });
}

export function openPodCard(card: PodCard): void {
  const { modal, handle } = openTadOverlay({ stacked: true, id: "podCardOverlay" });
  const canvas = () => modal.querySelector("canvas")!;
  const send = (save: boolean) =>
    void sharePicture(
      canvas(),
      pictureName(card.name, "pod"),
      save,
      "Pod card saved as a picture.",
    );
  render(
    html`<button class="tad-close" @click=${() => handle.close()}>Close ×</button>
      <h2>Pod card</h2>
      <canvas class="pod-card-canvas" role="img" aria-label=${podCardAltText(card)}></canvas>
      <div class="row pod-card-actions">
        <button type="button" @click=${() => send(false)}>Share card</button>
        <button type="button" class="ghost" @click=${() => send(true)}>Save picture</button>
      </div>`,
    modal,
  );
  drawPodCard(canvas(), card, []);
  // Only the award winners appear on the card, so only their avatars' art is fetched.
  const avatarCards = superlatives(card.decks).flatMap(({ deck }) => {
    const avatar = avatarFor(deck.owner);
    return avatar?.kind === "art" ? [avatar.card] : [];
  });
  const avatarArts = new Map<string, HTMLImageElement>();
  void Promise.all([
    Promise.all(card.art.map(loadArt)),
    ...[...new Set(avatarCards)].map(async (name) => {
      const image = await loadArt(await avatarArt(name));
      if (image) avatarArts.set(name, image);
    }),
  ]).then(([loaded]) => {
    const images = loaded.filter((image): image is HTMLImageElement => image !== null);
    if ((images.length || avatarArts.size) && handle.isOpen)
      drawPodCard(canvas(), card, images, avatarArts);
  });
}
