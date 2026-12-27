// The charting moment: for about a second and a half the commander's art comes forward and mana
// flies to the radar's five points. Decoration only: the results are already drawn underneath, a
// tap or key skips it, and it plays once per commander and never under "reduce motion".

import { fetchCardImageUrl } from "../../../services/card-art.ts";
import { prefersReducedMotion } from "../../../ui/count-up.ts";
import { applyDeckColors } from "../../../ui/deck-colors.ts";
import { html, nothing, render, styleMap } from "../../../ui/html.ts";
import { manaSymbol } from "../../../ui/mana-symbol.ts";

const REVEAL_MS = 1500;
const FADE_MS = 250;
const PIPS = 15;

let lastPlayed = "";
let stop: (() => void) | null = null;

/** Whether this deck gets the moment; the caller then holds back the radar's own entrance. */
export function shouldPlayReveal(commanders: readonly string[]): boolean {
  return commanders.length > 0 && commanders.join("|") !== lastPlayed && !prefersReducedMotion();
}

function pentagon(i: number, radius: number): { x: number; y: number } {
  const angle = (Math.PI * 2 * i) / 5 - Math.PI / 2;
  return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
}

function pip(i: number, color: string) {
  const to = pentagon(i % 5, 118);
  const from = pentagon((i * 2 + 1) % 5, 330 + (i % 3) * 60);
  const place = styleMap({
    "--from-x": `${from.x.toFixed(0)}px`,
    "--from-y": `${from.y.toFixed(0)}px`,
    "--to-x": `${to.x.toFixed(0)}px`,
    "--to-y": `${to.y.toFixed(0)}px`,
    "animation-delay": `${i * 45}ms`,
  });
  return html`<span class="rv-pip" style=${place}>${manaSymbol(color, 26)}</span>`;
}

const POINTS = [0, 1, 2, 3, 4]
  .map((i) => pentagon(i, 118))
  .map(({ x, y }) => `${(x + 130).toFixed(1)},${(y + 130).toFixed(1)}`)
  .join(" ");

/** Plays the moment, then calls `done` once, when it ends or is skipped. */
export function playReveal(
  commanders: readonly string[],
  colors: readonly string[],
  done: () => void,
): void {
  stop?.();
  lastPlayed = commanders.join("|");
  const overlay = document.createElement("div");
  overlay.className = "rv";
  overlay.setAttribute("aria-hidden", "true");
  applyDeckColors(overlay, colors);
  const draw = (art: string | null) =>
    render(
      html`<div class="rv-stage">
        <div class="rv-art">${art ? html`<img src=${art} alt="" />` : nothing}</div>
        <svg class="rv-ring" viewBox="0 0 260 260">
          <polygon points=${POINTS} pathLength="1" />
        </svg>
        ${Array.from({ length: PIPS }, (_, i) => pip(i, colors[i % colors.length] ?? "C"))}
      </div>`,
      overlay,
    );
  draw(null);
  document.body.append(overlay);
  void fetchCardImageUrl(commanders[0] ?? "", "art_crop").then((url) => {
    if (url && overlay.isConnected) draw(url);
  });

  const finish = (): void => {
    if (stop !== finish) return;
    stop = null;
    clearTimeout(timer);
    window.removeEventListener("keydown", finish);
    overlay.classList.add("rv-out");
    setTimeout(() => overlay.remove(), FADE_MS);
    done();
  };
  stop = finish;
  const timer = setTimeout(finish, REVEAL_MS);
  overlay.addEventListener("pointerdown", finish);
  window.addEventListener("keydown", finish);
}
