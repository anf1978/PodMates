// Seat rendering and actions shared by the waiting and live trays.
import { deckFace, deckVars } from "../../ui/deck-art";
import { html, nothing, styleMap, type TemplateResult } from "../../ui/html";
import { showToast } from "../../ui/toast";
import { meetPodmates } from "../../services/avatars";
import { loadPodMembers } from "../../services/cloud/members";
import { setGatheringSeat, type Gathering } from "../../services/cloud/gatherings";
import { notify } from "../../services/cloud/activity";
import { reportError } from "../../services/report-error";
import { addSelect, errorMessage } from "./controls";
import { GATHERING_KEYS, occupied, gatheringRsvpOf, type Member } from "./state";
import { gatheringRuntime } from "./runtime";
import { seatCommander } from "./table-view";

export interface TrayActions {
  open(): Promise<void>;
  refresh(): Promise<void>;
  stop(): void;
  pick(k: string, g: Gathering): void;
}

export async function availableMembers(
  podId: string,
  g: Gathering,
  isHost: boolean,
): Promise<Member[]> {
  if (!isHost) {
    void meetPodmates(podId);
    return [];
  }
  try {
    const members = await loadPodMembers(podId);
    const seated = new Set(occupied(g).map((r) => r.s.uid));
    return members.filter((m) => !seated.has(m.uid));
  } catch (error) {
    reportError(error, { operation: "gatherings" });
    return [];
  }
}

export function seatViews(
  podId: string,
  g: Gathering,
  members: Member[],
  isHost: boolean,
  actions: TrayActions,
  waiting = false,
): TemplateResult {
  const add = (k: string, label?: string): TemplateResult =>
    addSelect(
      k,
      members,
      async (k, seat) => {
        try {
          await setGatheringSeat(podId, g.id, k, {
            ...seat,
            rsvp: waiting && !seat.guest ? "invited" : "accepted",
          });
          if (waiting && !seat.guest && seat.uid)
            await notify("invite", g.title || "Gathering", podId, g.id, [seat.uid]);
          await actions.refresh();
        } catch (error) {
          showToast("Could not seat that player: " + errorMessage(error));
        }
      },
      label,
    );
  return html`<div class="deck-tiles g-seats">
    ${GATHERING_KEYS.map((k) => {
      const s = g.seats?.[k],
        n = Number(k) + 1;
      if (!s?.uid)
        return html`<div class="g-empty-seat">
          ${`Seat ${n} — empty`}${isHost ? add(k) : nothing}
        </div>`;
      const declined = waiting && gatheringRsvpOf(s) === "declined";
      const badge =
        s.uid === g.hostUid
          ? html`<span class="g-gold">Host</span>`
          : s.guest
            ? html`<span class="g-soft">Guest</span>`
            : gatheringRsvpOf(s) === "accepted"
              ? html`<span class="g-leaf">✓ Accepted</span>`
              : declined
                ? html`<span class="g-danger">✗ Can't make it</span>`
                : html`<span class="g-gold">… Waiting for a reply</span>`;
      const remove = (): void => {
        const name = s.displayName || "this player";
        gatheringRuntime().confirm(
          waiting
            ? `Remove ${name} from the gathering? Their seat will be cleared.`
            : `Remove ${name} from the Gathering? Their seat will be cleared, including any deck they'd already picked.`,
          "Remove",
          async () => {
            try {
              await setGatheringSeat(podId, g.id, k, { uid: null, displayName: null, deck: null });
            } catch (error) {
              showToast("Could not remove that player: " + errorMessage(error));
            }
            await actions.open();
          },
          () => {
            void actions.open();
          },
        );
      };
      const deckLabel = declined
        ? "Seat is free to fill"
        : s.deck
          ? String(s.deck.commander || "Deck loaded")
          : waiting
            ? "No deck chosen yet"
            : "No deck selected yet";
      const name = s.displayName || "Podmate";
      const commander = declined ? "" : seatCommander(s);
      return html`<div
        class=${`g-seat deck-tile deck-tile-with-actions${declined ? " g-seat-declined" : ""}${s.deck ? "" : " g-seat-open"}`}
        style=${styleMap(deckVars(commander))}
      >
        ${deckFace(
          commander,
          html`<b>${name}</b>
            <span class="g-badge"
              >${`Seat ${n}`}${waiting || s.guest || s.uid === g.hostUid ? html` · ${badge}` : nothing}</span
            >
            <span class="deck-soft">${deckLabel}</span>`,
          { uid: s.guest ? null : s.uid, name },
        )}
        <div class="deck-actions">
          ${
            declined
              ? nothing
              : html`<button
                  type="button"
                  class=${s.deck ? "ghost" : ""}
                  data-gathering-seat=${k}
                  @click=${() => actions.pick(k, g)}
                >
                  ${s.deck ? "Change deck" : "Load a Deck"}
                </button>`
          }
          ${
            isHost && s.uid !== g.hostUid
              ? html`<button
                  type="button"
                  class="ghost g-danger-button"
                  data-remove-seat=${k}
                  @click=${remove}
                >
                  ${declined ? "Clear seat" : "Remove"}
                </button>`
              : nothing
          }
        </div>
        ${isHost && declined ? add(k, "+ Replace with…") : nothing}
      </div>`;
    })}
  </div>`;
}
