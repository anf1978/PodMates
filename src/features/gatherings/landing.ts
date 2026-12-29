// Gathering cards on My Pods; consumes pod data without importing the pods feature.
import { playerAvatar } from "../../ui/avatar";
import { artReel, deckVars } from "../../ui/deck-art";
import { html, render, nothing, styleMap, type TemplateResult } from "../../ui/html";
import { showToast } from "../../ui/toast";
import { gatheringRsvp, errorMessage } from "./controls";
import { seatCommander } from "./table-view";
import {
  gatheringRsvpOf,
  gatheringWhenText,
  gatheringIsStale,
  occupied,
  type LandingGathering,
} from "./state";

/** A game night as a banner: the decks picked so far, who is coming, and what to do about it. */
function nightCard(
  g: LandingGathering,
  kind: "live" | "wait" | "invited" | "accepted",
  [status, title, details]: [string, string, string],
  buttons: TemplateResult,
): TemplateResult {
  const coming = occupied(g).filter(({ s }) => gatheringRsvpOf(s) !== "declined");
  const commanders = [...new Set(coming.map(({ s }) => seatCommander(s)).filter(Boolean))];
  return html`<section
    class=${`art-banner g-night g-night-${kind}`}
    style=${styleMap(deckVars(...commanders.slice(0, 3)))}
  >
    ${artReel(commanders)}
    <p class="g-night-status">${status}</p>
    <h3 class="g-night-title">${title}</h3>
    ${details ? html`<p class="g-night-details">${details}</p>` : nothing}
    <div class="g-night-crowd">
      ${coming.map(({ s }) => {
        const waiting = gatheringRsvpOf(s) === "invited";
        return html`<span class=${waiting ? "g-night-waiting" : ""}
          >${playerAvatar(s.guest ? null : s.uid, s.displayName || "Podmate", "m")}</span
        >`;
      })}
    </div>
    <div class="row g-gap8">${buttons}</div>
  </section>`;
}

const WAITING = ["Live now", "You're invited", "Waiting for replies", "You're in"];

/** What needs the player soonest: a live table, an invitation, their own invites, then nights they said yes to.
 * Null when it isn't theirs to see. */
function nightRank(g: LandingGathering, uid: string): number | null {
  const mine = occupied(g).find((r) => r.s.uid === uid)?.s;
  if (!mine) return null;
  if (g.status === "live") return 0;
  if (g.status !== "proposed" || gatheringIsStale(g)) return null;
  if (g.hostUid === uid) return 2;
  const rsvp = gatheringRsvpOf(mine);
  return rsvp === "invited" ? 1 : rsvp === "accepted" ? 3 : null;
}

const nextFirst = (all: LandingGathering[], uid: string): LandingGathering[] =>
  all
    .filter((g) => nightRank(g, uid) !== null)
    .sort((a, b) => nightRank(a, uid)! - nightRank(b, uid)!);

export function paintOpenGatherings(
  area: HTMLElement | null,
  all: LandingGathering[],
  uid: string,
  open: (podId: string, id: string) => Promise<void>,
): void {
  if (!area) return;
  render(
    html`${nextFirst(all, uid).map((g, position) => {
      const mine = occupied(g).find((r) => r.s.uid === uid)!.s;
      const title = g.title || "Gathering",
        when = gatheringWhenText(g);
      const tag = `${g.podId}|${g.id}`;
      const join = (): Promise<void> => open(g.podId, g.id);
      const pod = g.podName || "";
      const line = (...parts: string[]) => parts.filter(Boolean).join(" · ");
      const openButton = (label: string, ghost = true) =>
        html`<button
          type="button"
          class=${ghost ? "ghost g-flex g-f125" : "g-flex"}
          data-open-gathering=${tag}
          @click=${join}
        >
          ${label}
        </button>`;
      // Only the first is a banner: one next thing to do. The rest wait below it, a line each.
      if (position)
        return html`<button
          type="button"
          class="ghost next-row"
          data-open-gathering=${tag}
          @click=${join}
        >
          <b>${title}</b> <span>${line(WAITING[nightRank(g, uid)!], when)}</span>
        </button>`;
      if (g.status === "live")
        return nightCard(g, "live", ["Live now", title, pod], openButton("Join gathering", false));
      const seats = occupied(g).filter((r) => gatheringRsvpOf(r.s) !== "declined");
      const accepted = seats.filter((r) => gatheringRsvpOf(r.s) !== "invited").length;
      if (g.hostUid === uid)
        return nightCard(
          g,
          "wait",
          [
            "Waiting for replies",
            title,
            line(`${accepted} of ${seats.length} confirmed`, when, pod),
          ],
          openButton("Open"),
        );
      const answer =
        (value: "accepted" | "declined") =>
        async (e: Event): Promise<void> => {
          const button = e.currentTarget as HTMLButtonElement;
          button.disabled = true;
          try {
            await gatheringRsvp(g.podId, g, value);
            showToast(value === "accepted" ? "You're in." : "Reply sent: can't make it.");
          } catch (error) {
            button.disabled = false;
            showToast("Could not send your reply: " + errorMessage(error));
          }
        };
      if (gatheringRsvpOf(mine) === "invited")
        return nightCard(
          g,
          "invited",
          ["You're invited", title, line(pod, when)],
          html`<button
              type="button"
              data-rsvp=${`accepted|${tag}`}
              class="g-flex g-f125"
              @click=${answer("accepted")}
            >
              Accept
            </button>
            <button
              type="button"
              class="ghost g-flex g-f125"
              data-rsvp=${`declined|${tag}`}
              @click=${answer("declined")}
            >
              Can't make it
            </button>
            ${openButton("Details")}`,
        );
      if (gatheringRsvpOf(mine) === "accepted")
        return nightCard(
          g,
          "accepted",
          ["✓ You're in", title, line(when, pod, "waiting for the host to start")],
          openButton("Open"),
        );
      return nothing;
    })}`,
    area,
  );
}
