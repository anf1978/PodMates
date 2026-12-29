// A player's avatar as <pm-avatar uid name>, which any screen can place beside a name. It draws itself from the
// register in avatar-model.ts and redraws when the player's choice or its card art arrives, so callers never
// wait for either. The name always stands next to it, so it is hidden from screen readers. The initials are
// drawn by CSS (avatar.css), which keeps them out of the page's text.
import { html, nothing, render, styleMap, svg, type TemplateResult } from "./html.ts";
import {
  avatarCrop,
  avatarFor,
  avatarHex,
  avatarPicture,
  AVATAR_FRAMES,
  defaultColor,
  initialsOf,
  onAvatars,
  type Avatar,
} from "./avatar-model.ts";
import { AVATAR_SYMBOLS } from "./avatar-symbols.ts";
import { badgeOfArt } from "./badge-model.ts";

type ArtSource = (card: string) => Promise<string | null>;
let artSource: ArtSource = () => Promise.resolve(null);
const artUrls = new Map<string, string>();

/** Where card art comes from (src/services/avatars.ts); src/ui itself never fetches. */
export function setAvatarArtSource(source: ArtSource): void {
  artSource = source;
}

export const symbolIcon = (id: string): TemplateResult | typeof nothing => {
  const symbol = AVATAR_SYMBOLS.find((each) => each.id === id);
  return symbol
    ? html`${svg`<svg viewBox="0 0 24 24"><path fill-rule="evenodd" d=${symbol.path}/></svg>`}`
    : nothing;
};

export const frameShape = (frame: Avatar["frame"] | undefined): string => {
  const points = AVATAR_FRAMES.find((each) => each.id === frame)?.points ?? [];
  return points.length
    ? `polygon(${points.map(([x, y]) => `${x}% ${y}%`).join(",")})`
    : "circle(50%)";
};

/** The badge itself. `art` is the card art's address once known; until then such an avatar shows initials. */
export function avatarFace(
  avatar: Avatar | undefined,
  name: string,
  color: string,
  art?: string,
): TemplateResult {
  const picture = Boolean(avatarPicture(avatar));
  const kind = picture && !art ? "initials" : (avatar?.kind ?? "initials");
  const crop = picture ? avatarCrop(avatar!) : null;
  return html`<span
    class=${`pm-av pm-av-${kind}`}
    style=${styleMap({ "--av-color": color, "--av-shape": frameShape(avatar?.frame) })}
    ><span class="pm-av-in" data-initials=${kind === "initials" ? initialsOf(name) : ""}
      >${
        kind === "symbol"
          ? symbolIcon(avatar!.symbol)
          : crop && art
            ? html`<img
                src=${art}
                alt=""
                draggable="false"
                style=${styleMap({
                  objectPosition: `${crop.x}% ${crop.y}%`,
                  transformOrigin: `${crop.x}% ${crop.y}%`,
                  transform: `scale(${crop.zoom})`,
                })}
              />`
            : nothing
      }</span
    ></span
  >`;
}

const artNow = (card: string): string | undefined => badgeOfArt(card)?.art ?? artUrls.get(card);

/** The address of a card's (or "badge:" picture's) art, asked for once; null when it can't be had right now. */
export async function avatarArt(card: string): Promise<string | null> {
  const ready = artNow(card);
  if (ready) return ready;
  const url = await artSource(card);
  if (url) artUrls.set(card, url);
  return url;
}

function defineAvatar(): void {
  if (typeof customElements === "undefined" || customElements.get("pm-avatar")) return;
  class PlayerAvatar extends HTMLElement {
    static observedAttributes = ["uid", "name", "color"];
    private stop: (() => void) | undefined;
    connectedCallback(): void {
      this.setAttribute("aria-hidden", "true");
      this.stop ??= onAvatars(() => this.draw());
      this.draw();
    }
    disconnectedCallback(): void {
      this.stop?.();
      this.stop = undefined;
    }
    attributeChangedCallback(): void {
      if (this.stop) this.draw();
    }
    private draw(): void {
      const [uid, name] = [this.getAttribute("uid") || "", this.getAttribute("name") || ""];
      const avatar = avatarFor(uid);
      const color =
        this.getAttribute("color") || avatarHex(avatar?.color ?? defaultColor(uid || name));
      const card = avatarPicture(avatar);
      const art = artNow(card);
      render(avatarFace(avatar, name, color, art), this);
      if (card && !art)
        void avatarArt(card).then((url) => {
          if (url && this.stop) this.draw();
        });
    }
  }
  customElements.define("pm-avatar", PlayerAvatar);
}
defineAvatar();

/** Avatar sizes: `s` beside a line of text, `m` in lists, `l` in headers. */
export type AvatarSize = "s" | "m" | "l";

/** `color` overrides the player's own, for charts that must tell two players apart. */
export const playerAvatar = (
  uid: string | null | undefined,
  name: string,
  size: AvatarSize = "s",
  color = "",
): TemplateResult =>
  html`<pm-avatar
    class=${`pm-av-${size}`}
    uid=${uid || ""}
    name=${name}
    color=${color}
  ></pm-avatar>`;

/** The avatar and the name after it, for headings. */
export const avatarAndName = (
  uid: string | null | undefined,
  name: string,
  size: AvatarSize = "s",
): TemplateResult => html`${playerAvatar(uid, name, size)}${name}`;
