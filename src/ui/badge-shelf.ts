// Badges on screen: the twelve earned last, a drop-down with all of them (grey until earned), and the sheet a tapped
// badge opens. In a pod, the avatars of everyone who has a badge stand under it.
import { playerAvatar } from "./avatar.ts";
import {
  BADGE_GROUPS,
  BADGES,
  latestBadges,
  type Badge,
  type Held,
  type Holder,
} from "./badge-model.ts";
import { emptyNote } from "./deck-art.ts";
import { html, nothing, render, styleMap, type TemplateResult } from "./html.ts";
import { openTadOverlay } from "./tad-modal.ts";

/** Fills whole rows of two, three, four or six. */
const SHOWN = 12;
const FACES = 3;

export interface ShelfOptions {
  held: Held;
  /** Stand the holders' avatars under each badge. */
  faces?: boolean;
  /** Said when nobody has a badge yet. */
  empty: string;
  open(badge: Badge): void;
}

export const badgePicture = (badge: Badge): TemplateResult =>
  html`<img class="badge-art" src=${badge.art} alt="" loading="lazy" draggable="false" />`;

/** The name on one line: badges.css sizes it by its length and the width of the badge. */
export const badgeName = (badge: Badge): TemplateResult =>
  html`<span class="badge-name" style=${styleMap({ "--letters": String(badge.name.length) })}
    >${badge.name}</span
  >`;

function faceRow(holders: readonly Holder[]) {
  // One face makes room for the count.
  const shown = holders.length > FACES ? FACES - 1 : FACES;
  return html`<span class="badge-faces"
    >${holders.slice(0, shown).map((holder) => playerAvatar(holder.uid, holder.name, "s"))}${
      holders.length > FACES ? html`<small>${`+${holders.length - shown}`}</small>` : nothing
    }</span
  >`;
}

function tile(badge: Badge, { held, faces, open }: ShelfOptions): TemplateResult {
  const holders = held.get(badge.id) || [];
  const who = !holders.length
    ? "not earned yet"
    : faces
      ? `earned by ${holders.map((holder) => holder.name).join(", ")}`
      : "earned";
  return html`<button
    type="button"
    class=${`badge-tile${holders.length ? "" : " badge-locked"}`}
    data-badge=${badge.id}
    aria-label=${`${badge.name}, ${who}`}
    @click=${() => open(badge)}
  >
    <span class="badge-square">${badgePicture(badge)}</span>
    ${badgeName(badge)} ${faces && holders.length ? faceRow(holders) : nothing}
  </button>`;
}

export function badgeShelf(options: ShelfOptions): TemplateResult {
  const { held } = options;
  const latest = latestBadges(held).slice(0, SHOWN);
  return html`<div class="badge-shelf">
    <h3 class="badge-title">
      Badges <span class="badge-count">${`${held.size} of ${BADGES.length}`}</span>
    </h3>
    ${
      latest.length
        ? html`<div class="badge-grid">${latest.map((badge) => tile(badge, options))}</div>`
        : emptyNote("star", options.empty)
    }
    <details class="badge-all">
      <summary>${`Show all ${BADGES.length} badges`}</summary>
      ${BADGE_GROUPS.map(
        (group) =>
          html`<h4 class="badge-group">${group}</h4>
            <div class="badge-grid">
              ${BADGES.filter((badge) => badge.group === group).map((badge) => tile(badge, options))}
            </div>`,
      )}
    </details>
  </div>`;
}

export const badgeDate = (at: number): string =>
  at
    ? new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
    : "";

export interface SheetOptions {
  holders: readonly Holder[];
  /** Name each holder (in a pod). Otherwise the sheet is about one player. */
  faces?: boolean;
  /** How far the signed-in player is, when known. */
  have?: number;
  /** Offered when the signed-in player has this badge. */
  useAsAvatar?(): void;
}

function holderLine(holder: Holder, faces: boolean): TemplateResult {
  const given = holder.byName
    ? `Given by ${holder.byName}${holder.pod ? ` in ${holder.pod}` : ""}`
    : "Earned";
  return html`<li>
    ${faces ? playerAvatar(holder.uid, holder.name, "m") : nothing}
    <span
      >${faces ? html`<b>${holder.name}</b>` : nothing}
      <span class="badge-when">${[given, badgeDate(holder.at)].filter(Boolean).join(" · ")}</span>
      ${holder.note ? html`<q class="badge-note">${holder.note}</q>` : nothing}</span
    >
  </li>`;
}

const tidy = (value: number): string => String(Math.floor(value * 10) / 10);

function progressLine(badge: Badge, have: number): TemplateResult {
  return html`<div class="badge-progress">
    <span class="badge-bar" aria-hidden="true"
      ><i style=${styleMap({ width: `${Math.min(100, (have / badge.need) * 100)}%` })}></i
    ></span>
    <span>${`You: ${tidy(have)} of ${badge.need}`}</span>
  </div>`;
}

export function badgeSheet(badge: Badge, options: SheetOptions, close: () => void): TemplateResult {
  const { holders, faces = false, have, useAsAvatar } = options;
  return html`<button type="button" class="tad-close" @click=${close}>Close ×</button>
    <div class=${`badge-sheet${holders.length ? "" : " badge-locked"}`}>
      <span class="badge-square badge-large">${badgePicture(badge)}</span>
      <h2 class="badge-sheet-name">${badge.name}</h2>
      <p class="badge-how">
        <b>${badge.need ? "How to earn it" : "Given by a Steward"}</b>
        ${badge.how}.
      </p>
      ${have !== undefined && badge.need && have < badge.need ? progressLine(badge, have) : nothing}
      ${
        holders.length
          ? html`<ul class="badge-holders">
              ${holders.map((holder) => holderLine(holder, faces))}
            </ul>`
          : html`<p class="badge-when">${faces ? "Nobody here has it yet." : "Not earned yet."}</p>`
      }
      ${
        useAsAvatar
          ? html`<button
              type="button"
              class="badge-use"
              @click=${() => {
                close();
                useAsAvatar();
              }}
            >
              Use as my avatar
            </button>`
          : nothing
      }
      <p class="badge-credit">
        ${`${badge.card}, art by ${badge.artist} · © Wizards of the Coast`}
      </p>
    </div>`;
}

export function openBadgeSheet(badge: Badge, options: SheetOptions): void {
  const { modal, handle } = openTadOverlay({
    stacked: true,
    id: "badgeOverlay",
    modalStyle: "max-width:380px",
  });
  render(
    badgeSheet(badge, options, () => handle.close()),
    modal,
  );
}
