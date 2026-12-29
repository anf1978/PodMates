// The badge shelf in My profile (with progress, after looking for new ones) and on a podmate's profile.
import { checkMyBadges, loadMyBadges } from "../../services/badges";
import { loadPodMembers } from "../../services/cloud/members";
import { getCurrentUser } from "../../services/cloud/session";
import type { Progress } from "../../services/badge-rules";
import { emit } from "../../services/events";
import { reportError } from "../../services/report-error";
import { heldBadges, type Held } from "../../ui/badge-model";
import { badgeShelf, openBadgeSheet } from "../../ui/badge-shelf";
import { html, render } from "../../ui/html";

const EMPTY = "No badges yet. Open the list below and tap one to see how it is earned.";

function drawMine(area: HTMLElement, held: Held, progress: Progress = {}): void {
  if (!area.isConnected) return;
  render(
    badgeShelf({
      held,
      empty: EMPTY,
      open: (badge) =>
        openBadgeSheet(badge, {
          holders: held.get(badge.id) || [],
          have: progress[badge.id]?.have,
          ...(held.has(badge.id)
            ? { useAsAvatar: () => emit("profile:avatar", { badge: badge.id }) }
            : {}),
        }),
    }),
    area,
  );
}

/** What is saved shows at once; new badges and progress follow when they are worked out. */
export async function renderMyBadges(area: HTMLElement): Promise<void> {
  let checked = false;
  const saved = loadMyBadges().then((held) => {
    if (!checked) drawMine(area, held);
  });
  const found = checkMyBadges().then((mine) => {
    checked = true;
    if (mine) drawMine(area, mine.held, mine.progress);
  });
  const results = await Promise.allSettled([saved, found]);
  const failed = results.flatMap((result) => (result.status === "rejected" ? [result] : []));
  for (const { reason } of failed) reportError(reason, { operation: "cloud" });
  if (failed.length === results.length && area.isConnected)
    render(
      html`<p class="badge-when">Couldn't load your badges. Open My profile again to retry.</p>`,
      area,
    );
}

export async function renderPlayerBadges(
  area: HTMLElement,
  uid: string,
  name: string,
  podId: string,
): Promise<void> {
  try {
    const member = (await loadPodMembers(podId)).find((each) => each.uid === uid);
    if (!member || !area.isConnected) return;
    const held = heldBadges([{ ...member, name }]);
    const mine = uid === getCurrentUser()?.uid;
    render(
      badgeShelf({
        held,
        empty: `${name} has no badges yet.`,
        open: (badge) =>
          openBadgeSheet(badge, {
            holders: held.get(badge.id) || [],
            ...(mine && held.has(badge.id)
              ? { useAsAvatar: () => emit("profile:avatar", { badge: badge.id }) }
              : {}),
          }),
      }),
      area,
    );
  } catch (error) {
    reportError(error, { operation: "cloud" });
  }
}
