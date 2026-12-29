// The people in a pod: podmates on the MyPods page and a pod's member list, each opening a profile.
import type { PodMember } from "../../services/cloud/types";
import type { PodCrowd } from "../../services/pod-crowd";
import { playerAvatar } from "../../ui/avatar";
import { html, nothing, type TemplateResult } from "../../ui/html";
import { roleDisplayLabel, type Pod } from "./state";

export interface Podmate {
  uid: string;
  name: string;
  /** A pod they share with the player, for their badges and avatar. */
  podId: string;
}

/** Everyone else in these pods, once each, by name. */
export function podmatesOf(
  pods: readonly Pod[],
  crowds: ReadonlyMap<string, PodCrowd>,
  me: string | null,
): Podmate[] {
  const found = new Map<string, Podmate>();
  for (const pod of pods)
    for (const { uid, name } of crowds.get(pod.id)?.members ?? [])
      if (uid !== me && !found.has(uid)) found.set(uid, { uid, name, podId: pod.id });
  return [...found.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export function podmatesTemplate(
  podmates: readonly Podmate[],
  open: (podmate: Podmate) => void,
): TemplateResult | typeof nothing {
  if (!podmates.length) return nothing;
  return html`<section id="myPodsPeople" class="pods-people" aria-labelledby="myPodsPeopleTitle">
    <h3 id="myPodsPeopleTitle" class="pods-people-title">Your podmates</h3>
    <p class="pods-people-hint">Tap a podmate to see their profile.</p>
    <div class="pods-people-list">
      ${podmates.map(
        (podmate) =>
          html`<button type="button" class="pods-person" @click=${() => open(podmate)}>
            ${playerAvatar(podmate.uid, podmate.name, "m")}<span>${podmate.name}</span>
          </button>`,
      )}
    </div>
  </section>`;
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
          <button type="button" class="pods-member-open" data-view-profile=${m.uid}>
            ${playerAvatar(m.uid, m.displayName || "Player", "m")}
            <span class="pods-member-name">
              <span class="pods-display-name">${m.displayLabel || m.displayName || "Player"}</span>
              ${m.uid === uid ? html`<span class="pods-you"> (you)</span>` : nothing}
              <span class="pods-role">${roleDisplayLabel(m.role)}</span>
            </span>
            <span class="pods-member-go">View profile</span>
          </button>
          <div class="pods-member-actions">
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
