import { html, render, styleMap } from "../../ui/html.ts";
import { playerAvatar } from "../../ui/avatar.ts";
import { artCredits, artReel, deckThumb, deckVars, emptyNote } from "../../ui/deck-art.ts";
import { meetPodmates } from "../../services/avatars.ts";
import { closeModal } from "../../ui/modal.ts";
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
import { renderPlayerBadges } from "./badges.ts";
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
        ${emptyNote("book", "No saved decks yet to build a profile from.")}`,
      container,
    );
    return;
  }
  const colors = computeProfileColorBreakdown(analyzed);
  const types = computeProfileTypeBreakdown(analyzed);
  const vibe = computeProfileVibeTrait(analyzed);
  const archetypes = computeProfileArchetypeTable(analyzed);
  const topCommander = await computeMostUsedCommander(displayName, colors, uid);
  // No battles yet: their newest deck.
  const newest = analyzed.reduce((a, b) => ((b._savedAt || 0) > (a._savedAt || 0) ? b : a));
  const headerCommander = topCommander || newest.commanderLabel;
  const reel = [...new Set([headerCommander, ...archetypes.map((entry) => entry.commander)])];
  render(
    html`
      <div class="art-banner pp-banner" style=${styleMap(deckVars(headerCommander))}>
        ${artReel(reel)} ${playerAvatar(uid, displayName, "l")}
        <div class="pp-player-name">${displayName}</div>
        <div class="pp-commander-name">${cardNameLink(headerCommander)}</div>
        <div class="pp-player-count">
          <strong class="pp-count">${chartedCount}</strong
          >${` deck${chartedCount === 1 ? "" : "s"} charted${chartedNote}`}
        </div>
      </div>
      ${renderProfileType(vibe, "Player type")} ${renderProfileBreakdowns(colors, types)}
      <details>
        <summary class="pp-label pp-archetype-summary">
          Show archetypes <span class="pp-archetype-count">${`(${archetypes.length})`}</span>
        </summary>
        <table class="pp-archetype-table">
          <tbody>
            ${archetypes.map(
              (entry) =>
                html`<tr>
                  <td class="pp-archetype-art">${deckThumb(entry.commander)}</td>
                  <td>${entry.archetype}</td>
                  <td>${cardNameLink(entry.commander)}</td>
                </tr>`,
            )}
          </tbody>
        </table>
      </details>
      ${artCredits()}
    `,
    container,
  );
}

const PLAYER_OVERLAY = "playerProfileOverlay";

export function openPlayerProfileOverlay(
  uid: string,
  displayName: string,
  podId?: string | null,
): void {
  const runtime = publicProfileRuntime();
  if (podId) void meetPodmates(podId);
  // On top of an open pod or pod profile, so Close goes back to it.
  const stacked = Boolean(document.getElementById("tadOverlay"));
  const { modal } = runtime.openTadOverlay(stacked ? { stacked, id: PLAYER_OVERLAY } : {});
  const close = () =>
    stacked ? closeModal(document.getElementById(PLAYER_OVERLAY)) : runtime.closeTryADeckModal();
  render(
    html`<button
        class="tad-close"
        id=${stacked ? "playerProfileClose" : "tadCloseBtn"}
        @click=${close}
      >
        Close ×
      </button>
      <div id="playerProfileContent"></div>
      <div id="playerProfileBadges"></div>`,
    modal,
  );
  void renderPlayerProfileContent(modal.querySelector("#playerProfileContent"), uid, displayName);
  if (podId)
    void renderPlayerBadges(modal.querySelector("#playerProfileBadges")!, uid, displayName, podId);
}
