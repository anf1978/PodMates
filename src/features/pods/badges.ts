// The pod's badge shelf (everyone's avatars under the badges they hold) and the Stewards' "Give a badge" dialog.
import { giveAward, takeBackAward } from "../../services/cloud/badges";
import type { PodMember } from "../../services/cloud/types";
import { emit } from "../../services/events";
import { reportError } from "../../services/report-error";
import { AWARD_NOTE, AWARDS, heldBadges, parseAwards, type Badge } from "../../ui/badge-model";
import { badgePicture, badgeShelf, openBadgeSheet } from "../../ui/badge-shelf";
import { html, nothing, render } from "../../ui/html";
import { openTadOverlay } from "../../ui/tad-modal";
import { showToast } from "../../ui/toast";
import { errorMessage } from "./integration";
import type { Pod } from "./state";

const nameOf = (member: PodMember): string => member.displayLabel || member.displayName || "Player";

export function renderPodBadges(
  outer: HTMLElement,
  members: readonly PodMember[],
  uid: string | null,
): void {
  const area = outer.querySelector<HTMLElement>("#podBadges");
  if (!area) return;
  const held = heldBadges(
    members.map((member) => ({
      uid: member.uid,
      name: nameOf(member),
      badges: member.badges,
      awards: member.awards,
    })),
  );
  render(
    badgeShelf({
      held,
      faces: true,
      empty: "Nobody here has a badge yet. Open the list below to see how each one is earned.",
      open(badge) {
        const holders = held.get(badge.id) || [];
        openBadgeSheet(badge, {
          holders,
          faces: true,
          ...(holders.some((holder) => holder.uid === uid)
            ? { useAsAvatar: () => emit("profile:avatar", { badge: badge.id }) }
            : {}),
        });
      },
    }),
    area,
  );
}

/** A Steward picks one of the pod's awards for a member, says why, or takes one back. */
export function openGiveBadge(pod: Pod, member: PodMember, changed: () => Promise<void>): void {
  const { modal, handle } = openTadOverlay({
    stacked: true,
    id: "giveBadgeOverlay",
    modalStyle: "max-width:420px",
  });
  const name = nameOf(member);
  const has = parseAwards(member.awards);
  let chosen: Badge | null = null;
  let busy = false;
  let status = "";

  const run = async (work: () => Promise<void>, done: string) => {
    if (busy) return;
    busy = true;
    status = "";
    draw();
    try {
      await work();
      handle.close();
      showToast(done);
    } catch (error) {
      reportError(error, { operation: "cloud", userTriggered: true });
      busy = false;
      status = "Could not save: " + errorMessage(error);
      draw();
      return;
    }
    await changed().catch((error: unknown) => reportError(error, { operation: "cloud" }));
  };
  const give = (badge: Badge) => {
    const note = modal.querySelector<HTMLInputElement>("#badgeNoteInput")!.value;
    return run(
      () => giveAward(pod.id, member.uid, badge.id, note),
      `${name} now has the badge ${badge.name}.`,
    );
  };
  const takeBack = (badge: Badge) =>
    run(() => takeBackAward(pod.id, member.uid, badge.id), `${badge.name} taken back.`);

  const choice = (badge: Badge) => {
    const already = Boolean(has[badge.id]);
    return html`<button
      type="button"
      class=${`badge-tile${already || chosen === badge ? "" : " badge-locked"}`}
      data-badge=${badge.id}
      aria-pressed=${chosen === badge ? "true" : "false"}
      @click=${() => {
        chosen = badge;
        status = "";
        draw();
      }}
    >
      <span class="badge-square">${badgePicture(badge)}</span>
      <span class="badge-name">${badge.name}</span>
      ${already ? html`<span class="badge-given">Has it</span>` : nothing}
    </button>`;
  };
  function draw(): void {
    if (!handle.isOpen) return;
    const badge = chosen;
    const already = badge && has[badge.id];
    render(
      html`<button type="button" class="tad-close" @click=${() => handle.close()}>Close ×</button>
        <h2 class="badge-give-title">${`Give ${name} a badge`}</h2>
        <div class="badge-choice" role="group" aria-label="Badges to give">
          ${AWARDS.map(choice)}
        </div>
        <p class="badge-how">${badge ? `${badge.how}.` : "Tap a badge to see what it is for."}</p>
        <div ?hidden=${!badge || Boolean(already)}>
          <label class="badge-note-label" for="badgeNoteInput">What for? (optional)</label>
          <input
            type="text"
            id="badgeNoteInput"
            class="badge-note-input"
            maxlength=${AWARD_NOTE}
            placeholder="Brought brownies for six"
          />
        </div>
        <div class="badge-give">
          ${
            badge
              ? html`<button
                  type="button"
                  class=${already ? "ghost" : ""}
                  data-give
                  ?disabled=${busy}
                  @click=${() => void (already ? takeBack(badge) : give(badge))}
                >
                  ${busy ? "Saving…" : already ? `Take back ${badge.name}` : `Give ${badge.name}`}
                </button>`
              : nothing
          }
          <p class="status err" role="alert">${status}</p>
        </div>`,
      modal,
    );
  }
  draw();
}
