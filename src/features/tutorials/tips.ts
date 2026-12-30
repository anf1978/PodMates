// First-use tips: each shows once per device, the first time its feature appears. A tip triggers when its
// `when` element is on screen (usually a dialog's heading), when its `focus` field gets focus, or on an
// app event. Keep the text short and plain: browser translation reads it too.

import type { IconRef } from "./state";

export type TipEvent = "decks:saved";

export interface Tip {
  id: string;
  title: string;
  text: string;
  /** Shown while this element is on screen; closes (as seen) when it goes away. */
  when?: string;
  /** Shown when this field gets focus. */
  focus?: string;
  /** Shown on this app event. */
  event?: TipEvent;
  /** Outlined (and scrolled into view) while the tip shows. */
  target?: string;
  /** Icons shown in the card, so phone users can match them to the buttons. */
  icons?: IconRef[];
}

export const TIPS: readonly Tip[] = [
  {
    id: "tip-paste",
    focus: "#decklistInput",
    title: "Paste a decklist",
    text: "One card per line, like 1 Sol Ring, or a public Moxfield or Archidekt link. PodMates finds the commander, and you can change it.",
  },
  {
    id: "tip-shelf",
    when: ".deck-shelf-title",
    title: "Your latest decks",
    text: "Tap a deck to put it in the form, ready to chart. Decks shows them all.",
  },
  {
    id: "tip-showcase",
    when: ".tad-category-card-showcase",
    title: "Showcase decks",
    text: "Lists worth studying, like tournament winners and combo references. Pick one and Chart deck to see how PodMates reads it.",
  },
  {
    id: "tip-fill-in",
    when: ".kp-fill-in",
    title: "Any card of a kind",
    text: "Some combos need a kind of card, not a named one, like any persist creature. PodMates lists the cards in your deck that fit, or suggests some.",
  },
  {
    id: "tip-stress-test",
    when: ".dc-st-cards",
    title: "Stress test",
    text: "These are your deck's answers to one kind of problem. The percentage is your chance of having drawn one by turn 8. Few or None marks a blind spot.",
  },
  {
    id: "tip-setup-need",
    when: ".kp-need",
    title: "What else a combo needs",
    text: "Some combos also need your deck to do something, like gain life. PodMates lists your cards that do it; with none, the combo counts for half.",
  },
  {
    id: "tip-crafter",
    when: ".db-heading",
    title: "Deck crafter",
    text: "Search for cards and add them. Pick your commander first and searches stay in its colours. Your draft is kept on this device.",
  },
  {
    id: "tip-scan",
    when: ".scan-title",
    title: "Scan cards",
    text: "Choose the colour of the card names, then add a photo. PodMates reads the names. Untick any it got wrong, then add the rest.",
  },
  {
    id: "tip-export",
    icons: [{ from: "#exportDeckBtn", label: "Export" }],
    when: ".export-title",
    title: "Export",
    text: "Copy the list in the format Moxfield or Archidekt expects, then paste it into their import box.",
  },
  {
    id: "tip-view-deck",
    icons: [{ from: "#viewDeckBtn", label: "View deck" }],
    when: ".cv-title",
    title: "View deck",
    text: "Every card in the deck with its art. Tap a card to see it larger.",
  },
  {
    id: "tip-deck-notes",
    when: ".dn-owner-hint",
    title: "Deck notes",
    text: "Write a primer for the whole deck, and tap the note button on any card to say why it's in. Podmates can read them.",
  },
  {
    id: "tip-card",
    when: "#singleCardArtArea",
    title: "Card view",
    text: "Tap any card name in PodMates to see the card like this.",
  },
  {
    id: "tip-load",
    icons: [{ from: "#loadDeckBtn", label: "Decks" }],
    when: "#loadDeckListArea",
    title: "Your decks",
    text: "Your saved decks and your podmates' shared ones. Tap a deck to load it, then Chart deck.",
  },
  {
    id: "tip-account",
    when: ".auth-title",
    title: "Why an account?",
    text: "An account keeps your saved decks, pods and Deck logs on any device. Charting stays free without one.",
  },
  {
    id: "tip-saved",
    icons: [
      { from: "#loadDeckBtn", label: "Decks" },
      { from: ".icon-checkbox-label .icon-locked", label: "Keep secret" },
    ],
    event: "decks:saved",
    target: "#loadDeckBtn",
    title: "Saved",
    text: "Decks brings it back on any device, and the Deck log under the chart keeps its history. Tick the lock under the deck name before saving to hide a deck from your pod.",
  },
  {
    id: "tip-profile",
    when: ".profile-title",
    title: "My profile",
    text: "Choose a display name and avatar, see your badges, and link Moxfield or Archidekt decks to keep them in sync. Background lands and Display settings change how PodMates looks. Podmates can see your profile, but not your secret decks.",
  },
  {
    id: "tip-mypods",
    when: "#podMode",
    title: "MyPods",
    text: "Your playgroups. Create a pod or join one with an invite link. The next thing to do is at the top.",
  },
  {
    id: "tip-podmates",
    when: "#myPodsPeople",
    title: "Your podmates",
    text: "Tap anyone to see their profile: favourite colours, player type, most played commander and badges.",
  },
  {
    id: "tip-pod",
    when: ".pods-title",
    title: "Your pod",
    text: "Host a gathering, open the pod profile for stats and battles, or copy the invite link. Tap a member to see their profile.",
  },
  {
    id: "tip-host",
    when: "#hostSeatsArea",
    title: "Host a gathering",
    text: "Pick a time, invite podmates and add guests. Everyone chooses a deck for their seat.",
  },
  {
    id: "tip-home-lands",
    when: "#profileLandsDetails",
    title: "Background lands",
    text: "Put full-art lands behind the whole app. They can change to the colours of the deck you open.",
  },
  {
    id: "tip-table-mode",
    when: ".tm-order",
    title: "Table mode",
    text: "Leave this phone in the middle and tap End turn after each turn. The clocks and game turns count themselves, and the screen stays on.",
  },
  {
    id: "tip-gathering",
    when: "#gatheringSeatsArea",
    title: "Gathering",
    text: "Each seat gets a player and a deck. Chart the table to see how even it is. Then start table mode, or tap Battle over when the game ends.",
  },
  {
    id: "tip-maelstrom-launch",
    when: "#maelstromLaunchBtn",
    title: "Unleash the Storm",
    text: "For a gathering's host, or any sample table. Mana Maelstrom gives each player a Boon at their upkeep. Decks that trail the table have better odds of bigger Boons.",
  },
  {
    id: "tip-guilds-launch",
    when: "#guildsLaunchBtn",
    title: "War of the Guilds",
    text: "For a gathering's host, or any sample table. Each deck pledges to a guild and gets secret tasks. Complete them for Boons and promotions; a fifth-rank task wins the game.",
  },
  {
    id: "tip-guilds-rumour",
    when: "#wgReadAloud",
    title: "The final Rumour",
    text: "Read this out before you open the task that could win the game. It's a true hint, so the table has a chance to stop you.",
  },
  {
    id: "tip-guilds-seal",
    when: ".wg-seal",
    title: "Your secret task",
    text: "Hold the seal to read it and let go to hide it. The icons are the same for every guild: the hourglass keeps it, the arrows swap it and the cross fails it.",
  },
  {
    id: "tip-guilds-boon",
    when: "#wgBoonRules",
    title: "Your Boon",
    text: "Play it like a triggered ability: it goes on the stack and others may respond. Use a secret one now, or save it for later.",
  },
  {
    id: "tip-maelstrom",
    when: ".mm-title",
    title: "Mana Maelstrom",
    text: "Enter the first player's mana and tap Summon the Boon. Play the Boon like a triggered ability. At the end of each turn, enter the next player's mana and their Boon appears.",
  },
  {
    id: "tip-maelstrom-lasting",
    when: "#mmLasting",
    title: "Still in effect",
    text: "Boons that last until a player's next turn stay listed here until they wear off.",
  },
  {
    id: "tip-maelstrom-log",
    when: ".mm-log-btn",
    title: "Storm log",
    text: "Tap any entry to read that Boon again.",
  },
  {
    id: "tip-maelstrom-clocks",
    when: ".mm-turn-time",
    title: "Turn clocks",
    text: "Each player's clock adds up the time spent on their turns. Game time is everyone's turns together.",
  },
  {
    id: "tip-comparison",
    when: "#podRankArea",
    title: "Pod comparison",
    text: "Decks ranked by Command Spark. Close Sparks make a fairer game. Tap a deck here, or its card in Rule Zero, for its details.",
  },
  {
    id: "tip-chronicles",
    when: ".chronicles-dialog-heading",
    title: "Chronicles",
    text: "Rate the battle and add notes. Your pod's history and each deck's battle count build from these.",
  },
  {
    id: "tip-story",
    when: ".chronicles-heading",
    title: "Your pod's story",
    text: "Each battle is a page: the winner's art, who played and the best moment. Tap Share picture to send it to friends.",
  },
  {
    id: "tip-surveys",
    when: ".chronicles-surveys-heading",
    title: "Battles to rate",
    text: "Battles you played wait here, so nobody stops mid-game. Rate them when the night is over, or skip.",
  },
  {
    id: "tip-impact",
    when: ".impact-title",
    title: "Impact cards",
    text: "High-impact cards your pod watches. Pod changes only affect the separate Pod view line, never the main scores.",
  },
  {
    id: "tip-spoilers",
    when: ".sb-heading",
    title: "Spoiler Bait",
    text: "Vote on new cards: Bang or Bin. Your pod's board shows everyone's votes.",
  },
  {
    id: "tip-bell",
    icons: [{ from: "#pmBellBtn", label: "Notifications" }],
    when: ".pm-notif-title",
    title: "Notifications",
    text: "What's new in your pods. Choose what to hear about under What to tell me about.",
  },
  {
    id: "tip-avatar",
    when: ".avatar-title",
    title: "Your avatar",
    text: "Pick a symbol or search for a card and use its art. Your podmates see it beside your name everywhere. Nothing changes until you tap Save avatar.",
  },
  {
    id: "tip-badges",
    when: ".badge-shelf",
    title: "Badges",
    text: "Earned by playing, winning, building decks and taking part. The frame shows how hard it is: iron, silver, gold, then fiery mythic. Tap one to see how to earn it. Once it is yours, you can use its art as your avatar.",
  },
  {
    id: "tip-player",
    when: "#playerProfileContent .pp-banner",
    title: "Player profile",
    text: "A player's style at a glance: colours, card types, player type and badges, from the decks they share.",
  },
  {
    id: "tip-pod-profile",
    when: "#podProfileContent .pp-header",
    title: "Pod profile",
    text: "Your whole pod: its decks, battles and records. Under Decks, tap a deck on the pace chart to see it, or a player to highlight their decks and open their profile.",
  },
  {
    id: "tip-deck-preview",
    when: ".pp-deck-preview .pp-deck-stats",
    title: "Deck preview",
    text: "A deck at a glance. Chart this deck for the full analysis.",
  },
  {
    id: "tip-matchups",
    when: "#muRunBtn",
    title: "Matchup lab",
    text: "Pick one of your decks and an opponent, then run 400 simulated games. It is a model, so use it to compare decks and changes rather than to predict one game.",
  },
];

export interface TipMatch {
  tip: Tip;
  /** The on-screen element that triggered a `when` tip (null for focus and event tips). */
  el: HTMLElement | null;
}

const onScreen = (el: Element | null): el is HTMLElement =>
  !!el && el.isConnected && (el as HTMLElement).getClientRects().length > 0;

/** The first unseen tip that applies now: a focused field, an app event, or an element on screen. */
export function findTip(
  seen: readonly string[],
  context: { focus?: EventTarget | null; event?: TipEvent } = {},
  tips: readonly Tip[] = TIPS,
): TipMatch | null {
  for (const tip of tips) {
    if (seen.includes(tip.id)) continue;
    if (tip.focus && context.focus instanceof Element && context.focus.matches(tip.focus))
      return { tip, el: null };
    if (tip.event && tip.event === context.event) return { tip, el: null };
    if (tip.when) {
      const el = document.querySelector(tip.when);
      if (onScreen(el)) return { tip, el };
    }
  }
  return null;
}

/** A `when` tip's element has gone (its dialog closed). */
export const tipGone = (match: TipMatch): boolean => !!match.tip.when && !onScreen(match.el);
