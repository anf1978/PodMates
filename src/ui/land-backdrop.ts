// Lands behind the page or behind a full-screen dialog (<pm-lands>): one picture, or a deck's colours taking
// turns, each fading into the next (side by side for players who ask for reduced motion). New lands fade in over the old ones once every picture has arrived, and a picture that can't be
// loaded leaves the background as it was. Decoration only, so it is hidden from screen readers. Empty until the player
// has chosen lands. Styles: src/features/home-lands/home-lands.css.
import { html, type TemplateResult } from "./html.ts";

/** The pictures for these colour letters ("" for the player's own land); none while backgrounds are off. */
type LandSource = (colors: string) => readonly string[];
/** How long each of several lands shows before the next fades in. */
export const LAND_MS = 7000;

let source: LandSource = () => [];
const shown = new Set<{ update(): void }>();

/** Set by src/app/home-lands.ts; call it again whenever the answers change. */
export function setLandSource(value: LandSource): void {
  source = value;
  for (const backdrop of shown) backdrop.update();
}

function defineLands(): void {
  if (typeof customElements === "undefined" || customElements.get("pm-lands")) return;
  class Lands extends HTMLElement {
    static observedAttributes = ["colors"];
    private showing = "";
    private turns: ReturnType<typeof setInterval> | undefined;
    connectedCallback(): void {
      this.setAttribute("aria-hidden", "true");
      shown.add(this);
      this.update();
      this.takeTurns();
    }
    disconnectedCallback(): void {
      shown.delete(this);
      clearInterval(this.turns);
    }
    /** Moves the newest scene to its next land every few seconds. The land before stays under the fade. */
    private takeTurns(): void {
      clearInterval(this.turns);
      const pictures = [...(this.lastElementChild?.children ?? [])];
      if (pictures.length < 2) return;
      this.turns = setInterval(() => {
        const now = pictures.findIndex((picture) => picture.classList.contains("lands-now"));
        pictures.forEach((picture, i) => {
          picture.classList.toggle("lands-was", i === now);
          picture.classList.toggle("lands-now", i === (now + 1) % pictures.length);
        });
      }, LAND_MS);
    }
    attributeChangedCallback(): void {
      if (this.isConnected) this.update();
    }
    update(): void {
      const urls = source(this.getAttribute("colors") || "");
      const wanted = urls.join(" ");
      if (wanted === this.showing) return;
      this.showing = wanted;
      if (!urls.length) {
        clearInterval(this.turns);
        return this.replaceChildren();
      }
      const scene = document.createElement("div");
      scene.className = "lands-scene";
      const pictures = urls.map((url) => {
        const picture = document.createElement("img");
        picture.alt = "";
        picture.src = url;
        return picture;
      });
      pictures[0]!.className = "lands-now";
      scene.append(...pictures);
      void Promise.all(pictures.map((picture) => picture.decode())).then(
        () => {
          if (this.showing !== wanted) return;
          const before = [...this.children];
          this.append(scene);
          this.takeTurns();
          const settle = (): void => before.forEach((old) => old.remove());
          scene.addEventListener("animationend", settle, { once: true });
          // Reduced motion has no animation to wait for.
          if (!scene.getAnimations?.().length) settle();
        },
        () => {
          if (this.showing === wanted) this.showing = ""; // offline: the next change tries again
        },
      );
    }
  }
  customElements.define("pm-lands", Lands);
}
defineLands();

/** Lands for these commanders' colours; without any, the ones the page shows when no deck is open. */
export const landBackdrop = (colors: readonly string[] | null): TemplateResult =>
  html`<pm-lands colors=${(colors ?? []).join("")}></pm-lands>`;
