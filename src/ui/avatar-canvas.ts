// The same badge as avatar.ts, drawn on a canvas for pictures people share.
import {
  avatarCrop,
  avatarPicture,
  AVATAR_FRAMES,
  initialsOf,
  type Avatar,
} from "./avatar-model.ts";
import { AVATAR_SYMBOLS } from "./avatar-symbols.ts";
import { PICTURE_HEADING } from "./share-picture.ts";

const GROUND = "#12100c";

function traceFrame(ctx: CanvasRenderingContext2D, frame: Avatar["frame"], size: number): void {
  const points = AVATAR_FRAMES.find((each) => each.id === frame)!.points;
  ctx.beginPath();
  if (!points.length) ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
  for (const [x, y] of points) ctx.lineTo((x * size) / 100, (y * size) / 100);
  ctx.closePath();
}

/** Which part of an image fills a square, matching the CSS in avatar.ts (cover, then enlarged). */
export function artWindow(
  avatar: Pick<Avatar, "x" | "y" | "zoom">,
  width: number,
  height: number,
): { x: number; y: number; side: number } {
  const side = Math.min(width, height) / avatar.zoom;
  return { x: ((width - side) * avatar.x) / 100, y: ((height - side) * avatar.y) / 100, side };
}

export function drawAvatar(
  ctx: CanvasRenderingContext2D,
  avatar: Avatar | undefined,
  name: string,
  color: string,
  [left, top, size]: readonly [number, number, number],
  art: HTMLImageElement | null = null,
): void {
  const frame = avatar?.frame ?? "round";
  const symbol = AVATAR_SYMBOLS.find((each) => each.id === avatar?.symbol);
  const inner = size * 0.86;
  ctx.save();
  ctx.translate(left, top);
  traceFrame(ctx, frame, size);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.translate(size * 0.07, size * 0.07);
  traceFrame(ctx, frame, inner);
  ctx.fillStyle = GROUND;
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = color;
  if (avatar && art && avatarPicture(avatar)) {
    const { x, y, side } = artWindow(avatarCrop(avatar), art.width, art.height);
    ctx.drawImage(art, x, y, side, side, 0, 0, inner, inner);
  } else if (avatar?.kind === "symbol" && symbol) {
    const scale = (inner * 0.68) / 24;
    ctx.translate(inner * 0.16, inner * 0.16);
    ctx.scale(scale, scale);
    ctx.fill(new Path2D(symbol.path), "evenodd");
  } else {
    ctx.font = `bold ${inner * 0.46}px ${PICTURE_HEADING}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(initialsOf(name), inner / 2, inner * 0.53);
  }
  ctx.restore();
}
