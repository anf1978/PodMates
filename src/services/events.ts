// Typed messages between otherwise independent feature boundaries.
import type { PodDoc, PodMember, WithId } from "./cloud/types";
import type { Gathering } from "./cloud/gatherings";
import type { Lot, TradeDraft } from "./trade-ledger";
import type { DeckPickTarget } from "./saved-decks";

type AppEvents = {
  "trades:purchase": TradeDraft;
  "trades:mark": string;
  "trades:sell": { id: string; index?: number };
  "trades:remove-sale": { id: string; index: number };
  "trades:remove-lot": string;
  "trades:export": readonly Lot[];
  "profile:open": { welcome?: boolean };
  /** Open the avatar dialog with one of my badges chosen as the picture. */
  "profile:avatar": { badge: string };
  /** The signed-in player just earned these badges; they are saved. */
  "badges:earned": { names: string[] };
  "auth:open": undefined;
  "gatherings:sample": undefined;
  "gatherings:open": { podId: string; id: string };
  "gatherings:host": { pod: WithId<PodDoc>; members: PodMember[] };
  "gatherings:paint": {
    area: HTMLElement;
    gatherings: (Gathering & { podId: string; podName: string })[];
    uid: string | null;
  };
  "profile:pod": WithId<PodDoc>;
  "profile:player": { uid: string; name: string; podId: string };
  /** Preview a podmate's shared deck (from a deck notice); `deckName` is the notice's subject. */
  "decks:preview": { uid: string; name: string; podId: string; deckName: string };
  /** Preview a Try-a-Deck deck by its key (from a "new in Try a Deck" notice). */
  "samples:preview": { key: string };
  /** Code (not typing) put another deck in the Deck Chart form, or emptied it. */
  "form:filled": undefined;
  /** A game companion was saved or ended on this device (services/saved-games.ts). */
  "games:changed": undefined;
  /** Open this form field for typing (its Change button, or something that needs it filled in). */
  "form:edit": "commanderInput" | "deckNameInput";
  /** A Try-a-Deck deck was chosen and loaded into the deck form. */
  "samples:chosen": { key: string };
  /** The card database is loaded and searchable. */
  "cards:ready": undefined;
  /** This account's saved decks were read again, or one was deleted: anything listing them should redraw. */
  "decks:changed": undefined;
  /** A deck was saved to the signed-in account from the deck form. */
  "decks:saved": { name: string };
  /**
   * Open the battles the signed-in player still has to rate in this pod (from the bell, or after
   * End Gathering with `onlyIfPending`); `heading` is shown under the dialog title.
   */
  "chronicles:surveys": { podId: string; heading: string; onlyIfPending?: boolean };
  /** How many battles the signed-in player still has to rate in the active pod (for the bell). */
  "chronicles:pending": { uid: string; podId: string; count: number; latestAt: number };
  "spoilers:open": WithId<PodDoc>;
  "pods:active": string | null;
  /** The signed-in player's pods, whenever MyPods has read them. */
  "pods:listed": { id: string; name: string }[];
  /** Make this pod the active one without opening it. */
  "pods:choose": string;
  "pods:navigate": undefined;
  "pods:refresh": undefined;
  "pods:membership": undefined;
  "pods:open": { pod: WithId<PodDoc>; pods: WithId<PodDoc>[] };
  "pricescry:open": undefined;
  /** My profile opened its Background lands section: draw the choices here. */
  "profile:lands": HTMLElement;
  /** The Deck chart or MyPods tab was opened. */
  "mode:shown": "single" | "pod";
  /** Save the Deck Chart form's deck (Deck Crafter's Save). */
  "decks:save": undefined;
  /** Open Matchup Lab with this deck chosen as the player's own; it need not be saved. */
  "matchups:test": { name: string; commander: string; list: string };
  /** Open Load a Deck for a Gathering seat. */
  "decks:pick": DeckPickTarget;
  "pricescry:tab": "search" | "movers" | "signals" | "bait" | "radar" | "ledger";
  /** Deck Chart is charting these commanders (the portraits above the radar). */
  "chart:commanders": readonly string[];
  /** A single-deck chart finished and its results are showing. */
  "chart:done": undefined;
  /** The radar was drawn; its #impactChart mount point is in the page. */
  "chart:radar": { readonly deckCardNames: string[] };
};

const events = new EventTarget();

export function emit<K extends keyof AppEvents>(name: K, detail: AppEvents[K]): void {
  events.dispatchEvent(new CustomEvent(name, { detail }));
}

export function on<K extends keyof AppEvents>(
  name: K,
  listener: (detail: AppEvents[K]) => void,
): () => void {
  const receive = (event: Event): void => listener((event as CustomEvent<AppEvents[K]>).detail);
  events.addEventListener(name, receive);
  return () => events.removeEventListener(name, receive);
}
