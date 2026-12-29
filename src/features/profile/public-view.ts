import { html, render } from "../../ui/html.ts";
import { avatarArt, playerAvatar } from "../../ui/avatar.ts";
import { avatarFor } from "../../ui/avatar-model.ts";
import { artCredit } from "../../services/card-art.ts";
import { meetPodmates } from "../../services/avatars.ts";
import { cardNameLink } from "../../ui/card-name.ts";
import { getCurrentUser } from "../../services/cloud/session.ts";
import {
  computeProfileArchetypeTable,
  computeProfileColorBreakdown,
  computeProfileTypeBreakdown,
  computeProfileVibeTrait,
} from "./public-analytics.ts";
import {
  analyzeDecksForProfile,
  computeMostUsedCommander,
  getPlayerRawDecksForProfile,
} from "./public-data.ts";
import { renderProfileBreakdowns, renderProfileType } from "./public-sections.ts";
import { publicProfileRuntime } from "./public-runtime.ts";

function beginProfile(container: HTMLElement, message: string): boolean {
  container.classList.add("public-profile");
  if (!publicProfileRuntime().isDbReady()) {
    render(
      html`<p class="pp-loading-error">Card database still loading — try again in a moment.</p>`,
      container,
    );
    return false;
  }
  render(html`<p class="pp-loading">${message}</p>`, container);
  return true;
}

export async function renderPlayerProfileContent(
  container: HTMLElement | null,
  uid: string,
  displayName: string,
  podId?: string | null,
): Promise<void> {
  if (!container || !beginProfile(container, "Loading profile…")) return;
  const runtime = publicProfileRuntime();
  const rawDecks = await getPlayerRawDecksForProfile(uid);
  const analyzed = analyzeDecksForProfile(rawDecks);
  let chartedCount = rawDecks.length,
    chartedNote = "";
  if (uid === getCurrentUser()?.uid) {
    const all = runtime.dropLinkedDuplicates(
      Object.values(runtime.loadSavedDecks()).filter((deck) => typeof deck === "object"),
    );
    chartedCount = all.length;
    const hidden = all.filter((deck) => deck.secret === true).length;
    if (hidden) chartedNote = ` (${hidden} secret)`;
  }
  if (!analyzed.length) {
    render(
      html`<div class="pp-empty-avatar">${playerAvatar(uid, displayName, "l")}</div>
        <h2 class="pp-empty-title">${displayName}</h2>
        <p class="pp-empty">No saved decks yet to build a profile from.</p>`,
      container,
    );
    return;
  }
  const colors = computeProfileColorBreakdown(analyzed);
  const types = computeProfileTypeBreakdown(analyzed);
  const vibe = computeProfileVibeTrait(analyzed);
  const archetypes = computeProfileArchetypeTable(analyzed);
  const topCommander = await computeMostUsedCommander(podId, displayName, colors, vibe, uid);
  const headerCommander = topCommander || archetypes[0]?.commander || analyzed[0].commanderLabel;
  const artUrl = await runtime.fetchCardImageUrl(headerCommander, "normal");
  const avatar = avatarFor(uid);
  const card = avatar?.kind === "art" ? avatar.card : "";
  const credit = card && (await avatarArt(card)) ? artCredit([card]) : "";
  render(
    html`
      <div class="pp-header">
        ${artUrl ? html`<img src=${artUrl} alt=${headerCommander} class="pp-commander-art" />` : null}
        <div class=${artUrl ? "pp-avatar pp-avatar-over" : "pp-avatar"}>
          ${playerAvatar(uid, displayName, "l")}
        </div>
        <div class="pp-player-name">${displayName}</div>
        <div class="pp-commander-name">
          ${artUrl ? headerCommander : cardNameLink(headerCommander)}
        </div>
        <div class="pp-player-count">
          <strong class="pp-count">${chartedCount}</strong
          >${` deck${chartedCount === 1 ? "" : "s"} charted${chartedNote}`}
        </div>
        ${credit ? html`<div class="pp-avatar-credit">${`Avatar: ${credit}`}</div>` : null}
      </div>
      ${renderProfileType(vibe, "Player Type")} ${renderProfileBreakdowns(colors, types)}
      <details>
        <summary class="pp-label pp-archetype-summary">
          Show archetypes <span class="pp-archetype-count">${`(${archetypes.length})`}</span>
        </summary>
        <table class="pp-archetype-table">
          <tbody>
            ${archetypes.map(
              (entry) =>
                html`<tr>
                  <td>${entry.archetype}</td>
                  <td>${cardNameLink(entry.commander)}</td>
                </tr>`,
            )}
          </tbody>
        </table>
      </details>
    `,
    container,
  );
}

export function openPlayerProfileOverlay(
  uid: string,
  displayName: string,
  podId?: string | null,
): void {
  const runtime = publicProfileRuntime();
  if (podId) void meetPodmates(podId);
  const { modal } = runtime.openTadOverlay();
  render(
    html`<button class="tad-close" id="tadCloseBtn" @click=${() => runtime.closeTryADeckModal()}>
        Close ×
      </button>
      <div id="playerProfileContent"></div>`,
    modal,
  );
  void renderPlayerProfileContent(
    modal.querySelector("#playerProfileContent"),
    uid,
    displayName,
    podId,
  );
}
