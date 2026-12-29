// A player's avatar inside the pod profile, ringed in the colour the charts give them.
import { playerAvatar, type AvatarSize } from "../../../ui/avatar.ts";
import type { TemplateResult } from "../../../ui/html.ts";
import type { PodState } from "./state.ts";

export const ownerBadge = (
  state: PodState,
  key: string,
  name: string,
  size: AvatarSize = "s",
): TemplateResult =>
  playerAvatar(key, name, size, state.players.find((player) => player.key === key)?.color);
