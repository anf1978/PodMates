// Looks for newly earned badges now and then, and says so when there are some.
import { checkMyBadgesAfter } from "../services/badges";
import { onAuthChange } from "../services/cloud/session";
import { on } from "../services/events";
import { showToast } from "../ui/toast";

/** Long enough for the page to finish loading first. */
const SETTLE_MS = 8000;
let cardsReady = false;
let timer: ReturnType<typeof setTimeout> | undefined;

/** Asked for in quick succession, only the last one runs. */
function checkSoon(minutes: number, wait = SETTLE_MS): void {
  if (!cardsReady) return; // deck badges need the cards, and "cards:ready" asks again
  clearTimeout(timer);
  timer = setTimeout(() => void checkMyBadgesAfter(minutes), wait);
}

on("cards:ready", () => {
  cardsReady = true;
  checkSoon(60);
});
onAuthChange((user) => {
  if (user) checkSoon(60);
});
// Opening a pod is what usually follows a battle; saving a deck can earn a badge on its own.
on("pods:active", (podId) => {
  if (podId) checkSoon(10, 2000);
});
on("decks:saved", () => checkSoon(1, 3000));

on("badges:earned", ({ names }) =>
  showToast(
    names.length === 1
      ? `You earned a badge: ${names[0]!}. See it in My profile.`
      : `You earned ${names.length} badges. See them in My profile.`,
  ),
);
