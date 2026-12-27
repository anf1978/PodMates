// Secrets that show only while something is held down. A task is a scroll with the guild's wax seal; a secret Boon
// is a dark casket with a gold gem, the same for every guild, so the two can't be mistaken for each other. The text is not in the page at
// all while it is closed. A tap from a keyboard or a screen reader, which can't hold, opens and closes it.
import { html, nothing, type TemplateResult } from "../../ui/html";
import type { GuildId } from "../../data/guilds/guilds";
import { boonGem, waxSeal } from "./art";

export interface SealProps {
  guild: GuildId;
  /** Names this scroll among those on the screen. */
  id: string;
  /** Always shown above it, open or closed. */
  title: string;
  /** What the hint calls it: "your Act". */
  what: string;
  open: boolean;
  setOpen(open: boolean): void;
  content(): TemplateResult;
}

export const sealedScroll = (p: SealProps): TemplateResult =>
  secret(p, `wg-scroll wg-scroll-${p.guild}`, "seal", waxSeal(p.guild));

export const casket = (p: SealProps): TemplateResult =>
  secret(p, "wg-scroll wg-casket", "gem", boonGem());

function secret(p: SealProps, look: string, handle: string, mark: TemplateResult): TemplateResult {
  const hold = (event: PointerEvent): void => {
    if (event.button > 0) return;
    const seal = event.currentTarget as HTMLElement;
    // Keep the press ours if the finger drifts off the seal.
    if (event.pointerId !== undefined) seal.setPointerCapture?.(event.pointerId);
    p.setOpen(true);
  };
  const release = (): void => p.setOpen(false);
  const key = (event: KeyboardEvent, open: boolean): void => {
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    if (!event.repeat) p.setOpen(open);
  };
  return html`<div class=${`${look}${p.open ? " wg-scroll-open" : ""}`}>
    <p class="wg-secret-title">${p.title}</p>
    <div class="wg-furl">
      <div class="wg-paper" id=${`wgPaper-${p.id}`} aria-live="polite">
        ${p.open ? html`<div class="wg-writing">${p.content()}</div>` : nothing}
      </div>
    </div>
    <button
      type="button"
      class="wg-seal"
      id=${`wgSeal-${p.id}`}
      aria-label=${`Read ${p.what}`}
      aria-pressed=${String(p.open)}
      @pointerdown=${hold}
      @pointerup=${release}
      @pointercancel=${release}
      @lostpointercapture=${release}
      @blur=${release}
      @keydown=${(e: KeyboardEvent) => key(e, true)}
      @keyup=${(e: KeyboardEvent) => key(e, false)}
      @click=${(e: MouseEvent) => {
        // A real press has already opened and closed it; a click with no press comes from a screen reader.
        if (e.detail === 0) p.setOpen(!p.open);
      }}
      @contextmenu=${(e: Event) => e.preventDefault()}
    >
      ${mark}
    </button>
    <p class="wg-hint">
      ${p.open ? "Let go to hide it again." : `Press and hold the ${handle} to read ${p.what}. Keep it to yourself.`}
    </p>
  </div>`;
}
