// In-app inbox lifecycle; repositories supply feeds, typed events supply navigation.
import { watchActivity } from "../../services/cloud/activity";
import { loadPodMembers } from "../../services/cloud/members";
import { loadMyPods } from "../../services/cloud/pods";
import { getCurrentUser, onAuthChange } from "../../services/cloud/session";
import { emit, on } from "../../services/events";
import { reportError } from "../../services/report-error";
import { render } from "../../ui/html";
import { closeTryADeckModal, openTadOverlay } from "../../ui/tad-modal";
import { meetPodmates } from "../../services/avatars";
import { loadNewSampleDecks } from "../../services/card-data";
import { badgeItems } from "./badges";
import {
  initialState,
  opensGathering,
  sampleItem,
  toRateItem,
  unreadCount,
  type NotificationItem,
} from "./state";
import { load, save } from "./storage";
import { bellView, bodyView, modalView } from "./view";

export interface NotificationsFeature {
  open(): void;
  restart(): Promise<void>;
  unread(): number;
  destroy(): void;
}

export function mount(bar: HTMLElement): NotificationsFeature {
  let state = initialState();
  let disposed = false,
    version = 0,
    openSince = 0;
  let modal: HTMLElement | null = null;
  const unsubs: (() => void)[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  // Kept outside `state` (which restarts reset): Chronicles reports these whenever it renders.
  const toRate = new Map<string, { uid: string; item: NotificationItem }>();
  const fragment = document.createDocumentFragment();
  render(bellView(open), fragment);
  const bell = fragment.querySelector<HTMLButtonElement>("#pmBellBtn")!;
  const badge = fragment.querySelector<HTMLElement>("#pmBellBadge")!;
  bar.prepend(fragment);

  function updateBadge(): void {
    state.toRate = [...toRate.values()]
      .filter((entry) => entry.uid === state.uid)
      .map((entry) => entry.item);
    const n = unreadCount(state, Date.now());
    badge.textContent = n > 9 ? "9+" : String(n);
    badge.classList.toggle("pm-notif-unread", n > 0);
    bell.classList.toggle("pm-notif-signed-in", Boolean(state.uid));
    bell.setAttribute("aria-label", n ? "Notifications, " + n + " new" : "Notifications");
  }
  function redraw(): void {
    if (!modal?.isConnected) return;
    const body = modal.querySelector<HTMLElement>("#pmNotifBody")!;
    const expanded = body.querySelector("details")?.open;
    render(
      bodyView(
        state,
        openSince,
        {
          openItem,
          preference: (group, key, checked) => {
            state.prefs[group][key] = checked;
            if (state.uid) save("pm_notif_prefs_" + state.uid, JSON.stringify(state.prefs));
            updateBadge();
            redraw();
          },
        },
        Date.now(),
      ),
      body,
    );
    const details = body.querySelector("details");
    if (details && expanded) details.open = true;
  }
  // Like the legacy inbox, a restart never discards preferences while the account is unchanged:
  // a guest's choices exist only in memory, so resetting them would undo an unsaved toggle.
  function reset(uid: string | null): void {
    const prefs = state.uid === uid ? state.prefs : null;
    state = initialState();
    if (prefs) state.prefs = prefs;
  }
  const accountId = (user: ReturnType<typeof getCurrentUser>): string | null =>
    user && !user.isAnonymous ? user.uid : null;
  function stop(): void {
    version++;
    unsubs.splice(0).forEach((off) => {
      try {
        off();
      } catch (error) {
        reportError(error, { operation: "cloud" });
      }
    });
    state.feeds.clear();
  }
  async function restart(): Promise<void> {
    if (disposed) return;
    stop();
    const request = version,
      user = getCurrentUser();
    reset(accountId(user));
    if (!user || user.isAnonymous) {
      updateBadge();
      redraw();
      return;
    }
    state.uid = user.uid;
    Object.assign(state, load(user.uid, Date.now()));
    updateBadge();
    loadNewSampleDecks(Date.now())
      .then((decks) => {
        if (disposed || version !== request || getCurrentUser()?.uid !== user.uid) return;
        state.library = decks.map(sampleItem);
        updateBadge();
        redraw();
      })
      .catch((error: unknown) => reportError(error, { operation: "notifications" }));
    try {
      const pods = await loadMyPods();
      if (disposed || version !== request || getCurrentUser()?.uid !== user.uid) return;
      state.pods = pods;
      for (const pod of pods) {
        try {
          unsubs.push(
            watchActivity(pod.id, (items) => {
              if (disposed || version !== request || getCurrentUser()?.uid !== user.uid) return;
              state.feeds.set(pod.id, items);
              updateBadge();
              redraw();
            }),
          );
        } catch (error) {
          reportError(error, { operation: "cloud" });
        }
      }
    } catch (error) {
      reportError(error, { operation: "cloud" });
    }
    if (version === request) {
      updateBadge();
      redraw();
      void readBadges();
    }
  }
  /** Members' badges, for the notices about them; a failure only means no such notices this time. */
  async function readBadges(): Promise<void> {
    const request = version;
    const { uid, pods } = state;
    if (!uid || !pods.length) return;
    try {
      const lists = await Promise.all(
        pods.map(async (pod) => ({ pod, members: await loadPodMembers(pod.id) })),
      );
      if (disposed || version !== request) return;
      state.badges = badgeItems(uid, lists);
      updateBadge();
      redraw();
    } catch (error) {
      reportError(error, { operation: "cloud" });
    }
  }
  function restartSoon(): void {
    clearTimeout(timer);
    timer = setTimeout(() => {
      void restart();
    }, 600);
  }
  function openItem(item: NotificationItem): void {
    closeTryADeckModal();
    if (opensGathering(item)) {
      emit("gatherings:open", { podId: item.podId, id: item.ref! });
      return;
    }
    if (item.type === "survey" || item.type === "toRate") {
      const pod = state.pods.find((p) => p.id === item.podId);
      emit("chronicles:surveys", { podId: item.podId, heading: pod?.name || "Pod" });
      return;
    }
    if (item.type === "myBadge") {
      emit("profile:open", {});
      return;
    }
    if (item.type === "podBadge") {
      emit("profile:player", { uid: item.by, name: item.byName, podId: item.podId });
      return;
    }
    if (item.type === "tryADeck") {
      emit("samples:preview", { key: item.ref || "" });
      return;
    }
    if (item.type === "deck" || item.type === "deckUpdated") {
      emit("decks:preview", {
        uid: item.by,
        name: item.byName,
        podId: item.podId,
        deckName: item.subject,
      });
      return;
    }
    const pod = state.pods.find((p) => p.id === item.podId);
    if (pod) emit("pods:open", { pod, pods: state.pods });
  }
  function open(): void {
    if (disposed) return;
    modal = openTadOverlay({ modalClass: "tad-modal pm-notif-modal" }).modal;
    openSince = state.seenAt;
    render(modalView(closeTryADeckModal), modal);
    redraw();
    // Podmates' avatars: asked for only when the inbox is opened, once per pod.
    for (const pod of state.pods) void meetPodmates(pod.id);
    state.seenAt = Date.now();
    if (state.uid) save("pm_notif_seen_" + state.uid, String(state.seenAt));
    updateBadge();
    void restart();
  }
  const offMembership = on("pods:membership", restartSoon);
  const offEarned = on("badges:earned", () => void readBadges());
  const offPending = on("chronicles:pending", ({ uid, podId, count, latestAt }) => {
    if (count > 0) toRate.set(podId, { uid, item: toRateItem(podId, count, latestAt) });
    else toRate.delete(podId);
    updateBadge();
    redraw();
  });
  onAuthChange(() => {
    if (disposed) return;
    stop();
    reset(accountId(getCurrentUser()));
    updateBadge();
    redraw();
    restartSoon();
  });
  const visibility = (): void => {
    if (!document.hidden) updateBadge();
  };
  document.addEventListener("visibilitychange", visibility);

  return {
    open,
    restart,
    unread: () => unreadCount(state, Date.now()),
    destroy: () => {
      disposed = true;
      clearTimeout(timer);
      stop();
      offMembership();
      offPending();
      offEarned();
      document.removeEventListener("visibilitychange", visibility);
      if (modal?.isConnected) closeTryADeckModal();
      bell.remove();
    },
  };
}
