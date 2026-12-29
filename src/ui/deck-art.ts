// Decks shown by their commander's art: the picture itself (<pm-art card>), the framed tile built around it, the
// banner that crossfades a few of them, and the credit line that names the artists. The art is decoration: the
// commander's name always stands beside it, so it is hidden from screen readers. A picture is only asked for
// once it is on screen. Styles: deck-art.css.
import { avatarFor, avatarPicture } from "./avatar-model.ts";
import { avatarArt, playerAvatar, symbolIcon } from "./avatar.ts";
import { deckColors, deckColorVars } from "./deck-colors.ts";
import { html, nothing, render, type TemplateResult, styleMap } from "./html.ts";
import { manaSymbol } from "./mana-symbol.ts";

interface DeckArtSource {
  /** A card's colour identity ("" for colourless), or undefined when the card isn't known (yet). */
  identity(card: string): string | undefined;
  credit(cards: readonly string[]): string;
}
let source: DeckArtSource = { identity: () => undefined, credit: () => "" };

/** Set once by src/services/deck-art.ts; src/ui itself never looks cards up. */
export function setDeckArtSource(value: DeckArtSource): void {
  source = value;
}

/** "Tymna / Thrasios" is two commanders; "Esika // The Prismatic Bridge" is one. */
export const commanderNames = (commander: string): string[] =>
  commander
    .split(/\s+\/\s+/)
    .map((name) => name.trim())
    .filter(Boolean);

/** The colours of these commanders together, or null while none of them is known. */
export function commanderColors(commanders: readonly string[]): string[] | null {
  const known = commanders
    .flatMap(commanderNames)
    .map((name) => source.identity(name))
    .filter((identity) => identity !== undefined);
  return known.length ? deckColors(known) : null;
}

/** The frame's colours for `styleMap`; none (gold, from the CSS) while the commander isn't known. */
export function deckVars(...commanders: string[]): Record<string, string> {
  const colors = commanderColors(commanders);
  return colors ? deckColorVars(colors) : {};
}

let watcher: IntersectionObserver | undefined;
function whenSeen(el: DeckArt): void {
  if (typeof IntersectionObserver !== "function") return el.load();
  watcher ??= new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries)
        if (isIntersecting) {
          watcher!.unobserve(target);
          (target as DeckArt).load();
        }
    },
    { rootMargin: "200px" },
  );
  watcher.observe(el);
}

interface DeckArt extends HTMLElement {
  load(): void;
}

function defineArt(): void {
  if (typeof customElements === "undefined" || customElements.get("pm-art")) return;
  class CardArt extends HTMLElement implements DeckArt {
    static observedAttributes = ["card"];
    connectedCallback(): void {
      this.setAttribute("aria-hidden", "true");
      this.reset();
    }
    disconnectedCallback(): void {
      watcher?.unobserve(this);
    }
    attributeChangedCallback(_: string, before: string | null, after: string | null): void {
      if (this.isConnected && before !== after) this.reset();
    }
    private get card(): string {
      return commanderNames(this.getAttribute("card") || "")[0] ?? "";
    }
    private reset(): void {
      delete this.dataset.shown;
      render(nothing, this);
      if (this.card) whenSeen(this);
    }
    load(): void {
      const card = this.card;
      void avatarArt(card).then((url) => {
        if (!url || !this.isConnected || this.card !== card) return;
        this.dataset.shown = card;
        render(html`<img src=${url} alt="" draggable="false" />`, this);
      });
    }
  }
  customElements.define("pm-art", CardArt);

  class ArtCredits extends HTMLElement {
    connectedCallback(): void {
      const names = () => {
        const scope = this.closest(".tad-modal, .panel, #podResultsSection") ?? document.body;
        const decks = [...scope.querySelectorAll<HTMLElement>("pm-art[data-shown]")].map(
          (el) => el.dataset.shown!,
        );
        const avatars = [...scope.querySelectorAll("pm-avatar")].flatMap((el) => {
          const picture = avatarPicture(avatarFor(el.getAttribute("uid") || ""));
          return picture ? [picture] : [];
        });
        return source.credit([...new Set([...decks, ...avatars])]);
      };
      const draw = (text: string) =>
        render(
          html`<details
            class="art-credits"
            @toggle=${(event: Event) => {
              if ((event.currentTarget as HTMLDetailsElement).open)
                draw(names() || "No art on screen yet.");
            }}
          >
            <summary>Art credits</summary>
            ${text}
          </details>`,
          this,
        );
      draw("");
    }
  }
  customElements.define("pm-art-credits", ArtCredits);
}
defineArt();

export const deckArt = (commander: string): TemplateResult =>
  html`<pm-art card=${commander}></pm-art>`;

/** Names the artists of the art shown in the same dialog or panel, once opened. */
export const artCredits = (): TemplateResult => html`<pm-art-credits></pm-art-credits>`;

/** Commanders' art behind a heading, one at a time (three at most). */
export const artReel = (commanders: readonly string[]): TemplateResult => {
  const shown = commanders.slice(0, 3);
  return html`<div class=${`art-reel art-reel-${shown.length}`} aria-hidden="true">
    ${shown.map(deckArt)}
  </div>`;
};

export const colorPips = (commander: string, size = 15): TemplateResult | typeof nothing => {
  const colors = commanderColors([commander]);
  return colors
    ? html`<span class="deck-pips" aria-hidden="true"
        >${colors.map((color) => manaSymbol(color, size))}</span
      >`
    : nothing;
};

export interface TileOwner {
  uid: string | null | undefined;
  name: string;
  /** Overrides the player's own colour, where a chart gives them another. */
  color?: string;
}

/** The inside of a `.deck-tile`: art under the colours and the owner's avatar, then the given text. */
export const deckFace = (
  commander: string,
  body: TemplateResult,
  owner?: TileOwner | null,
): TemplateResult =>
  html`<span class="deck-face">
    ${deckArt(commander)}${colorPips(commander)}
    ${owner ? playerAvatar(owner.uid, owner.name, "m", owner.color) : nothing}
    <span class="deck-text">${body}</span>
  </span>`;

/** A deck as a small framed square of its art, with its player's avatar on the corner. */
export const deckThumb = (commander: string, owner?: TileOwner | null): TemplateResult =>
  html`<span class="deck-thumb" style=${styleMap(deckVars(commander))}
    >${deckArt(commander)}${owner ? playerAvatar(owner.uid, owner.name, "s", owner.color) : nothing}</span
  >`;

export interface VersusSide {
  art: TemplateResult | typeof nothing;
  name: TemplateResult;
  /** The side's colour in the charts below. */
  color: string;
}

/** Two sides facing off across a slanted split. */
export const versusSplit = (sides: readonly [VersusSide, VersusSide]): TemplateResult =>
  html`<div class="vs-split">
    ${sides.map(
      ({ art, name, color }, side) =>
        html`<div class=${`vs-face vs-face-${side}`} aria-hidden="true">${art}</div>
          <b class=${`vs-name vs-name-${side}`}
            >${name}<i style=${styleMap({ background: color })}></i
          ></b>`,
    )}
    <strong class="vs-stamp">VS</strong>
  </div>`;

/** A place with nothing in it yet: a symbol over a sentence that says how to fill it. */
export const emptyNote = (symbol: string, text: string | TemplateResult): TemplateResult =>
  html`<div class="empty-note">
    <span aria-hidden="true">${symbolIcon(symbol)}</span>
    <p>${text}</p>
  </div>`;
