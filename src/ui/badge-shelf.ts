// Badges on screen: the twelve earned last, a drop-down with all of them (grey until earned), and the sheet a tapped
// badge opens. In a pod, the avatars of everyone who has a badge stand under it.
import { playerAvatar } from "./avatar.ts";
import {
  BADGE_GROUPS,
  BADGES,
  findBadge,
  latestBadges,
  type Badge,
  type Held,
  type Holder,
} from "./badge-model.ts";
import { emptyNote } from "./deck-art.ts";
import { html, nothing, render, styleMap, type TemplateResult } from "./html.ts";
import { ladderOf, TIER_NAMES, tierOf, TIERS } from "./badge-tiers.ts";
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

/** The art in the frame of the badge's tier. */
export const badgeSquare = (badge: Badge, large = false): TemplateResult =>
  html`<span class=${`badge-square badge-${tierOf(badge.id)}${large ? " badge-large" : ""}`}
    >${badgePicture(badge)}</span
  >`;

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
    aria-label=${`${badge.name}, ${TIER_NAMES[tierOf(badge.id)].toLowerCase()}, ${who}`}
    @click=${() => open(badge)}
  >
    ${badgeSquare(badge)} ${badgeName(badge)}
    ${faces && holders.length ? faceRow(holders) : nothing}
  </button>`;
}

const tierKey = (): TemplateResult =>
  html`<p class="badge-key-title">The frame shows how hard a badge is to earn.</p>
    <ul class="badge-key">
      ${TIERS.map(
        (tier) =>
          html`<li><span class=${`badge-square badge-${tier}`}></span>${TIER_NAMES[tier]}</li>`,
      )}
    </ul>`;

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
      ${tierKey()}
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
  /** Everything this player, or this pod, has. */
  held: Held;
  /** Name each holder (in a pod). Otherwise the sheet is about one player. */
  faces?: boolean;
  /** How far the signed-in player is towards a badge, when known. */
  have?(badge: Badge): number | undefined;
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

/** The badges that count the same thing, from easy to hard, with the ones not earned yet in grey. */
function ladder(badge: Badge, held: Held): TemplateResult | typeof nothing {
  const steps = ladderOf(badge.id).map((id) => findBadge(id)!);
  if (!steps.length) return nothing;
  return html`<ol class="badge-ladder" aria-label="Badges in this series">
    ${steps.map(
      (step) =>
        html`<li
          class=${held.has(step.id) ? nothing : "badge-locked"}
          aria-current=${step === badge ? "step" : nothing}
          aria-label=${`${step.name}, ${step.need}, ${held.has(step.id) ? "earned" : "not earned yet"}`}
        >
          ${badgeSquare(step)} <span>${step.name}</span>
          <span class="badge-need">${step.need}</span>
        </li>`,
    )}
  </ol>`;
}

/** This badge, or the next one in its series once this one is earned. */
function nextGoal(badge: Badge, held: Held): Badge | undefined {
  if (!held.has(badge.id)) return badge;
  const steps = ladderOf(badge.id);
  return findBadge(steps.slice(steps.indexOf(badge.id) + 1).find((id) => !held.has(id)));
}

function progressLine(badge: Badge, have: number, next: boolean): TemplateResult {
  return html`<div class="badge-progress">
    <span class="badge-bar" aria-hidden="true"
      ><i style=${styleMap({ width: `${Math.min(100, (have / badge.need) * 100)}%` })}></i
    ></span>
    <span>${`You: ${tidy(have)} of ${badge.need}${next ? ` for ${badge.name}` : ""}`}</span>
  </div>`;
}

export function badgeSheet(badge: Badge, options: SheetOptions, close: () => void): TemplateResult {
  const { held, faces = false, useAsAvatar } = options;
  const holders = held.get(badge.id) || [];
  const goal = nextGoal(badge, held);
  const have = goal?.need ? options.have?.(goal) : undefined;
  return html`<button type="button" class="tad-close" @click=${close}>Close ×</button>
    <div class=${`badge-sheet${holders.length ? "" : " badge-locked"}`}>
      ${badgeSquare(badge, true)}
      <h2 class="badge-sheet-name">${badge.name}</h2>
      <p class=${`badge-tier badge-tier-${tierOf(badge.id)}`}>${TIER_NAMES[tierOf(badge.id)]}</p>
      <p class="badge-how">
        <b>${badge.need ? "How to earn it" : "Given by a Steward"}</b>
        ${badge.how}.${
          !holders.length && (badge.group === "Decks" || badge.group === "Crafting")
            ? " Secret decks don't count."
            : ""
        }
      </p>
      ${ladder(badge, held)}
      ${goal && have !== undefined && have < goal.need ? progressLine(goal, have, goal !== badge) : nothing}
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
