// Badge notices, built on the device from the badges already read: the rules allow no "badge" activity. Badges
// found at the same moment make one notice, so a player's first check is one line and not thirty.
import type { PodMember } from "../../services/cloud/types";
import { findBadge, parseAwards, parseBadges } from "../../ui/badge-model";
import type { NotificationItem, Pod } from "./state";

const nameOf = (id: string): string => findBadge(id)!.name;

/** "a badge: Mise!", or "5 badges: Mise!, Regular, Veteran and 2 more". */
function listed(ids: readonly string[]): string {
  const names = ids.map(nameOf);
  if (names.length === 1) return `a badge: ${names[0]!}`;
  const more = names.length - 3;
  const shown = names.slice(0, 3);
  return `${names.length} badges: ${more > 0 ? `${shown.join(", ")} and ${more} more` : shown.join(", ")}`;
}

export function badgeItems(
  uid: string,
  pods: readonly { pod: Pod; members: readonly PodMember[] }[],
): NotificationItem[] {
  const items: NotificationItem[] = [];
  const met = new Set<string>();
  for (const { pod, members } of pods)
    for (const member of members) {
      const mine = member.uid === uid;
      const who = member.displayLabel || member.displayName || "A podmate";
      const add = (id: string, subject: string, ref: string, createdAt: number) =>
        items.push({
          id: `badge-${pod.id}-${member.uid}-${id}`,
          podId: pod.id,
          type: mine ? "myBadge" : "podBadge",
          by: member.uid,
          byName: who,
          subject,
          ref,
          createdAt,
        });
      for (const [id, award] of Object.entries(parseAwards(member.awards))) {
        if (award.by === uid) continue;
        const why = award.note ? ` — “${award.note}”` : "";
        add(
          id,
          `${award.byName} gave ${mine ? "you" : who} a badge: ${nameOf(id)}${why}`,
          id,
          award.at,
        );
      }
      // Earned badges are the same in every pod, so somebody met twice is announced once.
      if (met.has(member.uid)) continue;
      met.add(member.uid);
      const together = new Map<number, string[]>();
      for (const [id, { found }] of Object.entries(parseBadges(member.badges)))
        together.set(found, [...(together.get(found) || []), id]);
      for (const [found, ids] of together)
        add(String(found), `${mine ? "You" : who} earned ${listed(ids)}`, ids[0]!, found);
    }
  return items;
}
