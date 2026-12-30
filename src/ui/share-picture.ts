// Pictures drawn on a canvas and shared or saved by the person (the deck card, the pod card).
// Nothing is uploaded: the picture only leaves the device through the share sheet or a download.
import { showToast } from "./toast.ts";

type Ctx = CanvasRenderingContext2D;

/** The page's fonts (tokens.css). Numbers use the text font, where they all stand at one height. */
export const PICTURE_SERIF = "'STIX Two Text', Georgia, 'Times New Roman', serif";
export const PICTURE_HEADING = "Alegreya, Georgia, serif";

/** A canvas draws with whatever has arrived, so pictures wait for the fonts. */
export async function pictureFonts(): Promise<void> {
  const faces = [`bold 20px ${PICTURE_HEADING}`].concat(
    ["", "bold ", "italic "].map((style) => `${style}20px ${PICTURE_SERIF}`),
  );
  await Promise.allSettled(faces.map((face) => document.fonts?.load(face)));
}

/** Art the canvas may export, once the fonts to write on it are here too. The extra query keeps it apart from copies cached without CORS. */
export async function loadArt(url: string | null): Promise<HTMLImageElement | null> {
  await pictureFonts();
  if (!url) return null;
  return new Promise((resolve) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = url + (url.includes("?") ? "&" : "?") + "share=1";
  });
}

/** Fills a rectangle with the picture, cropped rather than stretched, keeping its upper middle. */
export function drawCover(
  ctx: Ctx,
  image: HTMLImageElement,
  [x, y, width, height]: readonly [number, number, number, number],
): void {
  const scale = Math.max(width / image.width, height / image.height);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.clip();
  ctx.drawImage(
    image,
    x + (width - image.width * scale) / 2,
    y + (height - image.height * scale) * 0.3,
    image.width * scale,
    image.height * scale,
  );
  ctx.restore();
}

/** Sets the largest font up to `size` at which `text` fits `width`; cuts it short at 60%. */
export function fitText(
  ctx: Ctx,
  text: string,
  size: number,
  width: number,
  weight = "bold",
): string {
  let px = size;
  const family = weight === "bold" && !/^[\d.–-]+$/.test(text) ? PICTURE_HEADING : PICTURE_SERIF;
  const font = () => (ctx.font = `${weight} ${px}px ${family}`);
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

/** "my-deck-podmates.png", from any name; `fallback` when nothing of the name can be used. */
export const pictureName = (name: string, fallback: string): string =>
  `${name.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || fallback}-podmates.png`;

function download(blob: Blob, name: string): void {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}

/** Opens the share sheet, or saves the picture when asked to or when sharing isn't possible. */
export async function sharePicture(
  canvas: HTMLCanvasElement,
  name: string,
  save: boolean,
  savedMessage: string,
): Promise<void> {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) return showToast("This browser couldn't make the picture.");
  const files = [new File([blob], name, { type: "image/png" })];
  if (save || !navigator.canShare?.({ files })) {
    download(blob, name);
    return showToast(savedMessage);
  }
  try {
    await navigator.share({ files });
  } catch (error) {
    // Closing the share sheet is not a problem; anything else falls back to saving.
    if ((error as Error).name !== "AbortError") download(blob, name);
  }
}
