// A pod's profile: opens at once, then fills in as battles, decks and card art arrive.
import { normalizeName } from "../../../cards/lookup.ts";
import { artCredit, fetchCardImagesBatch } from "../../../services/card-art.ts";
import { loadAllChronicles } from "../../../services/cloud/chronicles.ts";
import { loadPodMembers } from "../../../services/cloud/members.ts";
import { emit } from "../../../services/events.ts";
import { reportError } from "../../../services/report-error.ts";
import { avatarArt } from "../../../ui/avatar.ts";
import { avatarFor, avatarPicture } from "../../../ui/avatar-model.ts";
import { countUpsIn } from "../../../ui/count-up.ts";
import { applyDeckColors } from "../../../ui/deck-colors.ts";
import { html, nothing, render } from "../../../ui/html.ts";
import { assignPlayerColors, computeProfileColorBreakdown } from "../public-analytics.ts";
import { analyzeDecksInSlices, getPodRawDecksForProfile } from "../public-data.ts";
import { publicProfileRuntime } from "../public-runtime.ts";
import type { PublicProfilePod } from "../public-types.ts";
import { battlesTab } from "./battle-sections.ts";
import { battleStats, usualCommanders } from "./battles.ts";
import { openDeckCard } from "./deck-card.ts";
import { revealSections } from "./reveal.ts";
import { decksTab, overviewTab, styleTab } from "./sections.ts";
import { openPodCard } from "./share-card.ts";
import { playerColor, POD_TABS, type PodActions, type PodState } from "./state.ts";
import { averageSpark, petCards, podFavourites, toPodDeck, type PodDeck } from "./stats.ts";
import { versusTab } from "./versus.ts";

function tabBody(state: PodState, actions: PodActions) {
  if (state.tab === "battles") return battlesTab(state);
  const { decks, raw, read } = state;
  if (!decks)
    return html`<div class="pod-reading" role="status">
      <p class="pp-loading">
        ${raw.length ? `Reading decks: ${read} of ${raw.length}` : "Loading decks…"}
      </p>
      <progress max=${raw.length || 1} value=${read}></progress>
    </div>`;
  if (!decks.length)
    return html`<p class="pp-empty">
      No saved decks across this pod yet to build a profile from.
    </p>`;
  if (state.tab === "decks") return decksTab(state, decks, actions);
  if (state.tab === "style") return styleTab(state, decks);
  if (state.tab === "versus") return versusTab(state, decks, actions);
  return overviewTab(state, decks, actions);
}

const figure = (label: string, value: number | null, decimals = 0) =>
  html`<div>
    ${
      value === null
        ? html`<strong>–</strong>`
        : html`<strong data-count=${value} data-decimals=${decimals}
            >${value.toFixed(decimals)}</strong
          >`
    }<span>${label}</span>
  </div>`;

/** The cards whose art podmates use as their avatar; their artists are credited too. */
const avatarCards = (state: PodState): string[] =>
  state.members.flatMap(({ uid }) => {
    const picture = avatarPicture(avatarFor(uid));
    return picture ? [picture] : [];
  });

function podTemplate(state: PodState, actions: PodActions) {
  const { decks, battles, art } = state;
  const banner = state.headliners
    .map((name) => art.get(name))
    .filter((url): url is string => Boolean(url));
  const shown = [
    ...new Set([
      ...state.headliners,
      ...state.faces.values(),
      ...(decks || []).map((deck) => deck.commander),
    ]),
  ].filter((name) => art.get(name));
  const credit = artCredit([...shown, ...avatarCards(state)]);
  return html`<div class="pp-header pod-banner">
      <div class=${`art-reel art-reel-${banner.length}`} aria-hidden="true">
        ${banner.map((url) => html`<img src=${url} alt="" />`)}
      </div>
      <h2 class="pp-pod-name">${state.pod.name}</h2>
      <div class="pod-figures">
        ${figure("Decks", state.raw.length)} ${figure("Players", state.members.length)}
        ${figure("Battles", battles ? battles.total : null)}
        ${figure("Average Spark", decks?.length ? averageSpark(decks) : null, 1)}
      </div>
    </div>
    <div class="pod-tabs" role="group" aria-label="Pod profile sections">
      ${POD_TABS.map(
        (tab) =>
          html`<button
            type="button"
            class=${`pod-tab${tab.key === state.tab ? " pod-tab-on" : ""}`}
            data-pod-tab=${tab.key}
            aria-pressed=${tab.key === state.tab ? "true" : "false"}
            @click=${() => actions.update({ tab: tab.key })}
          >
            ${tab.label}
          </button>`,
      )}
    </div>
    <div class="pod-body">${tabBody(state, actions)}</div>
    ${
      credit
        ? html`<details class="pod-credit">
            <summary>Art credits</summary>
            ${credit}
          </details>`
        : nothing
    }`;
}

/** The three most-played commanders, topped up from the pod's highest-Spark decks. */
function chooseHeadliners(state: PodState): string[] {
  const played = (state.battles?.commanders || []).map((row) => row.name.split(" / ")[0]!.trim());
  const saved = [...(state.decks || [])]
    .sort((a, b) => b.spark - a.spark)
    .map((deck) => deck.commander);
  return [...new Set([...played, ...saved])].filter(Boolean).slice(0, 3);
}

/** Every player's standing commander: the one they play most, or their highest-Spark deck's. */
function chooseFaces(state: PodState): Map<string, string> {
  const faces = usualCommanders(state.entries || [], state.members);
  for (const deck of [...(state.decks || [])].sort((a, b) => b.spark - a.spark))
    if (!faces.has(deck.owner)) faces.set(deck.owner, deck.commander);
  return faces;
}

function newState(pod: PublicProfilePod): PodState {
  return {
    pod,
    tab: "overview",
    members: [],
    raw: [],
    decks: null,
    read: 0,
    players: [],
    entries: null,
    battles: null,
    battlesFailed: false,
    art: { get: () => undefined },
    cards: null,
    faces: new Map(),
    headliners: [],
    highlighted: null,
    monthsBack: 0,
    wholeLadder: false,
    versus: null,
  };
}

export async function renderPodProfileContent(
  container: HTMLElement,
  pod: PublicProfilePod,
): Promise<void> {
  const runtime = publicProfileRuntime();
  container.classList.add("public-profile", "pod-profile");
  if (!runtime.isDbReady()) {
    render(
      html`<p class="pp-loading-error">Card database still loading. Try again in a moment.</p>`,
      container,
    );
    return;
  }
  const state = newState(pod);
  const update = (change: Partial<PodState>): void => {
    if (!container.isConnected) return;
    Object.assign(state, change);
    render(podTemplate(state, actions), container);
    revealSections(container);
    if (state.tab === "style" && state.decks?.length && !state.cards) void loadCards(state.decks);
  };
  // The Style tab's card images are only worth fetching once somebody looks at it.
  const loadCards = async (decks: PodDeck[]): Promise<void> => {
    state.cards = { get: () => undefined };
    const names = [...podFavourites(decks, 5), ...petCards(decks).flatMap((pet) => pet.cards)];
    if (!names.length) return;
    const { urlMap } = await fetchCardImagesBatch([...new Set(names.map((card) => card.name))]);
    update({ cards: urlMap });
  };
  const actions: PodActions = {
    update,
    openDeck: (deck) =>
      openDeckCard(
        deck,
        state.art.get(deck.commander),
        state.players.length > 1
          ? () => update({ tab: "decks", highlighted: deck.owner })
          : undefined,
        playerColor(state, deck.owner),
      ),
    openPlayer: (uid, name) => emit("profile:player", { uid, name, podId: pod.id }),
    share: () =>
      openPodCard({
        name: pod.name,
        decks: state.decks || [],
        players: state.members.length,
        battles: state.battles ? state.battles.total : null,
        headliners: state.headliners,
        art: state.headliners.map((name) => state.art.get(name) || "").filter(Boolean),
        date: new Date(),
        colorOf: (key) => playerColor(state, key),
      }),
  };
  update({});

  let members: Awaited<ReturnType<typeof loadPodMembers>> = [];
  try {
    members = await loadPodMembers(pod.id);
  } catch (error) {
    reportError(error, { operation: "cloud" });
  }
  update({ members });
  await Promise.all([loadBattles(pod.id, state, update), loadDecks(container, state, update)]);
  if (!container.isConnected) return;

  update({ headliners: chooseHeadliners(state), faces: chooseFaces(state) });
  const colors = computeProfileColorBreakdown((state.decks || []).map((deck) => deck.source));
  const banner = container.querySelector<HTMLElement>(".pod-banner");
  if (banner && colors.length)
    applyDeckColors(
      banner,
      colors.slice(0, 3).map((entry) => entry.color),
    );
  countUpsIn(container, "pod-counting");

  await Promise.all(avatarCards(state).map(avatarArt));
  const names = [
    ...new Set([
      ...state.headliners,
      ...state.faces.values(),
      ...(state.decks || []).map((deck) => deck.commander),
    ]),
  ];
  if (!names.length) return;
  const { urlMap } = await fetchCardImagesBatch(names, "art_crop");
  update({ art: urlMap });
}

async function loadBattles(
  podId: string,
  state: PodState,
  update: (change: Partial<PodState>) => void,
): Promise<void> {
  try {
    const entries = await loadAllChronicles(podId);
    update({ entries, battles: battleStats(entries, state.members, Date.now()) });
  } catch (error) {
    reportError(error, { operation: "cloud" });
    update({ battlesFailed: true });
  }
}

async function loadDecks(
  container: HTMLElement,
  state: PodState,
  update: (change: Partial<PodState>) => void,
): Promise<void> {
  const runtime = publicProfileRuntime();
  const raw = await getPodRawDecksForProfile(state.pod.id, state.members);
  update({ raw });
  const analyzed = await analyzeDecksInSlices(
    raw,
    (read) => update({ read }),
    () => container.isConnected,
  );
  const { colorMap, owners } = assignPlayerColors(analyzed);
  const indexes = runtime.getIndexes();
  const identityOf = (name: string): string | undefined => {
    const key = normalizeName(name.trim());
    const card = indexes?.byExactName.get(key) || indexes?.byFrontFaceName.get(key);
    return card ? card.ci || "" : undefined;
  };
  const decks: PodDeck[] = analyzed.map((deck, i) => toPodDeck(deck, i, identityOf));
  const players = owners
    .map((owner) => ({
      key: owner.key,
      name: owner.name,
      color: colorMap[owner.key]!,
      decks: decks.filter((deck) => deck.owner === owner.key).length,
    }))
    .sort((a, b) => b.decks - a.decks || a.name.localeCompare(b.name));
  update({ decks, players });
}

export function openPodProfileOverlay(pod: PublicProfilePod): void {
  const runtime = publicProfileRuntime();
  const { modal } = runtime.openTadOverlay();
  render(
    html`<button class="tad-close" id="tadCloseBtn" @click=${() => runtime.closeTryADeckModal()}>
        Close ×
      </button>
      <div id="podProfileContent"></div>`,
    modal,
  );
  void renderPodProfileContent(modal.querySelector<HTMLElement>("#podProfileContent")!, pod).catch(
    (error: unknown) => reportError(error, { operation: "cloud", userTriggered: true }),
  );
}
