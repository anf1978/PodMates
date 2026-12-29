// Pod templates only: user/network values are text bindings, never trusted markup.
import { playerAvatar, symbolIcon } from "../../ui/avatar";
import { emptyNote, artCredits, artReel, deckArt, deckVars } from "../../ui/deck-art";
import { html, nothing, styleMap, type TemplateResult } from "../../ui/html";
import type { PodMember } from "../../services/cloud/types";
import type { PodCrowd } from "../../services/pod-crowd";
import { inviteLink, permissions, roleDisplayLabel, type Pod } from "./state";

export function shellTemplate(): TemplateResult {
  return html`
    <h2>MyPods</h2>
    <p class="pods-intro">
      A pod is your regular group of people, not a specific set of decks — who's bringing what gets
      chosen fresh each time you chart a game night.
    </p>
    <div id="ourPodPanelArea"></div>
  `;
}

/** Behind the sample card, before there is a table of your own to show. */
const SAMPLE_ART = "Atraxa, Praetors' Voice";

/** Signed out: try a game night first, then sign in for a pod of your own. */
export function signedOutTemplate(onSignIn: () => void, sample: () => void): TemplateResult {
  return html`
    <div class="art-banner pods-try" style=${styleMap(deckVars(SAMPLE_ART))}>
      ${artReel([SAMPLE_ART])}
      <p class="pods-eyebrow">No account needed</p>
      <h3 class="pods-try-title">See a game night</h3>
      <p class="pods-signed-out">
        Sample decks at one table: who's fastest, who's strongest, and what to talk about first.
      </p>
      <button id="myPodsSampleBtn" class="pods-main" @click=${sample}>Try a sample table</button>
    </div>
    <div class="pods-own">
      <h3 class="pods-try-title">Play with your group</h3>
      <p class="pods-signed-out">
        Sign in to start a pod, invite friends and keep the story of every battle.
      </p>
      <button id="ourPodSignUpBtn" class="ghost pods-wide" @click=${onSignIn}>Sign in</button>
    </div>
    ${artCredits()}
  `;
}

/** Several pods: whose game night is it? */
export function hostChoiceTemplate(pods: Pod[], choose: (pod: Pod) => void): TemplateResult {
  return html`<h2>Host a gathering</h2>
    <p class="pods-form-intro">Which pod is playing?</p>
    ${pods.map(
      (pod) =>
        html`<button
          type="button"
          class="ghost pods-wide pods-gap-10"
          data-host-pod=${pod.id}
          @click=${() => choose(pod)}
        >
          ${pod.name}
        </button>`,
    )}`;
}

export function loadingTemplate(message: string): TemplateResult {
  return html`<p class="pods-loading">${message}</p>`;
}

const memberCount = (count: number): string => `${count} member${count === 1 ? "" : "s"}`;

/** Everyone in the pod, overlapping; a long pod ends in a count. */
function crowdRow(members: PodCrowd["members"], most = 8): TemplateResult | typeof nothing {
  if (!members.length) return nothing;
  return html`<span class="pods-crowd"
    >${members.slice(0, most).map((member) => playerAvatar(member.uid, member.name, "m"))}${
      members.length > most ? html`<small>${`+${members.length - most}`}</small>` : nothing
    }</span
  >`;
}

function podCard(pod: Pod, crowd: PodCrowd | undefined, open: (pod: Pod) => void) {
  const commanders = crowd?.commanders ?? [];
  return html`<button
    type="button"
    data-pod-id=${pod.id}
    class="pods-card art-banner"
    style=${styleMap(deckVars(...commanders))}
    @click=${() => open(pod)}
  >
    ${artReel(commanders)}
    <strong class="pods-card-name">${pod.name}</strong>
    <span class="pods-card-foot"
      >${crowdRow(crowd?.members ?? [])}
      <span class="deck-soft"
        >${memberCount(crowd?.members.length || (pod.memberIds || []).length)}</span
      ></span
    >
  </button>`;
}

export interface LandingActions {
  open(pod: Pod): void;
  host(): void;
  create(): void;
  join(): void;
  sample(): void;
  rate(): void;
}

export function landingTemplate(
  pods: Pod[],
  { open, host, create, join, sample, rate }: LandingActions,
  crowds: ReadonlyMap<string, PodCrowd> = new Map(),
  toRate = 0,
): TemplateResult {
  return html`
    <div id="myPodsLiveGatheringArea"></div>
    ${
      toRate
        ? html`<button type="button" id="myPodsRateBtn" class="ghost next-row" @click=${rate}>
            <b>${`${toRate} battle${toRate === 1 ? "" : "s"} to rate`}</b> <span>Rate now</span>
          </button>`
        : nothing
    }
    <div id="myPodsList" class="pods-list">
      ${
        pods.length
          ? pods.map((pod) => podCard(pod, crowds.get(pod.id), open))
          : emptyNote(
              "tankard",
              "You're not in a pod yet. Create one, or join with an invite link.",
            )
      }
    </div>
    ${
      pods.length
        ? html`<button id="myPodsHostBtn" class="pods-main" @click=${host}>
            Host a gathering
          </button>`
        : nothing
    }
    <div class="pods-start">
      <button id="myPodsCreateBtn" class=${pods.length ? "ghost" : ""} @click=${create}>
        Create a pod
      </button>
      <button id="myPodsJoinBtn" class="ghost" @click=${join}>Join a pod</button>
    </div>
    <button id="myPodsSampleBtn" class="ghost pods-wide" @click=${sample}>
      Sample a gathering
    </button>
    ${pods.length ? artCredits() : nothing}
  `;
}

export function overlayTemplate(close: () => void): TemplateResult {
  return html`
    <button class="tad-close" id="tadCloseBtn" @click=${close}>Close ×</button>
    <div id="podOverlayContent"></div>
  `;
}

export function formTemplate(create: () => void, join: () => void): TemplateResult {
  return html`
    <p class="pods-form-intro">
      You're not in a pod yet. Start one, or join one with an invite link.
    </p>
    <div class="pods-create-section">
      <div class="pods-label">Create a pod</div>
      <div class="row pods-row">
        <input
          id="podCreateNameInput"
          type="text"
          placeholder="Pod name (e.g. Thursday Night Crew)"
          class="pods-input pods-form-input"
        />
        <button id="podCreateBtn" class="pods-nowrap" @click=${create}>Create</button>
      </div>
    </div>
    <div class="pods-divider">
      <div class="pods-divider-line"></div>
      <span class="pods-or">or</span>
      <div class="pods-divider-line"></div>
    </div>
    <div>
      <div class="pods-label">Join a pod</div>
      <div class="row pods-row">
        <input
          id="podJoinCodeInput"
          type="text"
          placeholder="Paste an invite link or code"
          class="pods-input pods-form-input"
        />
        <button id="podJoinBtn" class="ghost pods-nowrap" @click=${join}>Join</button>
      </div>
    </div>
    <div id="podModalStatus" class="pods-form-status"></div>
  `;
}

/** One of the pod's main actions, as a picture with a symbol. */
function door(
  id: string,
  symbol: string,
  title: string,
  text: string,
  commander = "",
  first = false,
): TemplateResult {
  return html`<button
    type="button"
    id=${id}
    class=${`pods-door deck-tile${first ? " pods-door-first" : ""}`}
    style=${styleMap(deckVars(commander))}
  >
    <span class="pods-door-face">
      ${deckArt(commander)}
      <span class="pods-door-crest" aria-hidden="true">${symbolIcon(symbol)}</span>
      <span class="pods-door-text"><b>${title}</b> <span>${text}</span></span>
    </span>
  </button>`;
}

export function detailTemplate(
  pod: Pod,
  pods: Pod[],
  members: PodMember[],
  uid: string | null,
  commanders: readonly string[] = [],
): TemplateResult {
  const { isLeader, isCoLeader, canManage } = permissions(members, uid);
  return html`
    ${
      pods.length > 1
        ? html`
            <select id="podSwitcher" class="pods-switcher">
              ${pods.map((p) => html`<option value=${p.id} ?selected=${p.id === pod.id}>${p.name}</option>`)}
            </select>
          `
        : nothing
    }
    <div class="art-banner pods-banner" style=${styleMap(deckVars(...commanders))}>
      ${artReel(commanders)}
      <h2 class="pods-title">${pod.name}</h2>
      <p class="pods-member-count">
        ${`${memberCount(members.length)} · you're ${isLeader ? "the Steward" : isCoLeader ? "a Co-Steward" : "a member"}`}
      </p>
      ${crowdRow(members.map((m) => ({ uid: m.uid, name: m.displayLabel || m.displayName })))}
    </div>

    <div class="pods-doors">
      ${door("hostGatheringBtn", "die", "Host a gathering", "Seat your podmates and pick decks", commanders[0], true)}
      ${door("viewPodProfileBtn", "crown", "View pod profile", "Stats, battles and rivalries", commanders[1])}
      ${door("spoilerBaitBtn", "eye", "Spoiler Bait", "Swipe on this week’s new cards", commanders[2])}
    </div>

    <div id="podBadges"></div>

    <div class="pods-gap-18">
      <div class="pods-label">Invite link</div>
      <div class="row pods-row">
        <input
          id="podInviteLinkField"
          type="text"
          readonly
          .value=${inviteLink(pod.inviteCode, location)}
          class="pods-input pods-invite-input"
        />
        <button id="podCopyInviteBtn" class="ghost pods-nowrap pods-small">Copy</button>
      </div>
    </div>

    <div class="pods-gap-14">
      <div class="pods-label">Members</div>
      <div id="podMembersList"></div>
    </div>

    ${
      canManage
        ? html`
            <details class="pods-settings">
              <summary class="pods-settings-summary">Pod settings</summary>
              <div class="pods-settings-body">
                <div class="row pods-row pods-gap-10">
                  <input
                    id="podRenameInput"
                    type="text"
                    placeholder="Rename pod"
                    .value=${pod.name}
                    class="pods-input pods-rename-input"
                  />
                  <button id="podRenameBtn" class="ghost pods-small">Rename</button>
                </div>
                <button
                  id="podRegenerateBtn"
                  class="ghost pods-wide pods-gap-10 pods-setting-button"
                >
                  Regenerate invite link
                </button>
                ${isLeader ? html`<button id="podDeleteBtn" class="ghost pods-wide pods-danger pods-setting-button">Delete pod</button>` : nothing}
              </div>
            </details>
          `
        : nothing
    }

    <p class="pods-leave">
      <a href="#" id="podLeaveLink" class="pods-leave-link">Leave this pod</a>
    </p>
    ${artCredits()}
  `;
}

export function membersTemplate(
  members: PodMember[],
  uid: string | null,
  canManage: boolean,
  isLeader: boolean,
): TemplateResult {
  const clashNames = [...new Set(members.filter((m) => m.nameClash).map((m) => m.displayName))];
  return html`
    ${
      clashNames.length
        ? html`
            <div class="pods-name-clash">
              ${`Some members share a display name (${clashNames.join(", ")}), so they are numbered here. Ask one of them to change theirs in their Profile.`}
            </div>
          `
        : nothing
    }
    ${members.map(
      (m) => html`
        <div class="pods-member">
          ${playerAvatar(m.uid, m.displayName || "Player", "m")}
          <div class="pods-member-name">
            <span class="pods-display-name">${m.displayLabel || m.displayName || "Player"}</span>
            ${m.uid === uid ? html`<span class="pods-you"> (you)</span>` : nothing}
            <div class="pods-role">${roleDisplayLabel(m.role)}</div>
          </div>
          <div class="pods-member-actions">
            <button
              type="button"
              class="ghost icon-btn pods-profile-button"
              data-view-profile=${m.uid}
              data-tooltip="View profile"
              aria-label=${`View ${m.displayName || "Player"}'s Profile`}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21c0-4 3.5-7 8-7s8 3 8 7" />
              </svg>
            </button>
            ${canManage && m.uid !== uid ? html`<button class="ghost pods-member-action" data-action="award" data-uid=${m.uid}>Give badge</button>` : nothing}
            ${
              canManage && m.uid !== uid && m.role !== "leader"
                ? html`
                    ${m.role !== "co-leader" ? html`<button class="ghost pods-member-action" data-action="promote" data-uid=${m.uid}>Make Co-Steward</button>` : nothing}
                    ${isLeader ? html`<button class="ghost pods-member-action" data-action="transfer" data-uid=${m.uid}>Make Steward</button>` : nothing}
                    <button
                      class="ghost pods-member-action pods-danger"
                      data-action="remove"
                      data-uid=${m.uid}
                    >
                      Remove
                    </button>
                  `
                : nothing
            }
          </div>
        </div>
      `,
    )}
  `;
}
