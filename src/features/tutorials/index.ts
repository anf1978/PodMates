// Tutorials: a welcome card on a first visit, the first-chart tour, and a Help & tips button to replay
// it. The tour never opens or closes dialogs for the visitor: each step points at the next control and
// waits (closing Try a Deck, or wandering off, just leaves the step in place). Remembered on this
// device only.
import { on } from "../../services/events";
import { reportError } from "../../services/report-error";
import { render } from "../../ui/html";
import { closeTryADeckModal, openTadOverlay } from "../../ui/tad-modal";
import {
  LATER_KEY,
  markSeen,
  parseTips,
  shouldWelcome,
  STORAGE_KEY,
  TOUR,
  TOUR_STEPS,
  WELCOME,
  type TipsState,
} from "./state";
import { bringIntoView, fillIcons, makeRoom, placeCard } from "./place";
import { findTip, tipGone, type TipEvent, type TipMatch } from "./tips";
import { cardView, helpButtonView, helpMenuView, type CardContent } from "./view";

export interface TutorialsFeature {
  /** Starts the first-chart tour from the beginning. */
  startTour(): void;
  destroy(): void;
}

function readTips(): TipsState {
  try {
    return parseTips(localStorage.getItem(STORAGE_KEY));
  } catch (error) {
    reportError(error, { operation: "tutorials" });
    return parseTips(null);
  }
}

function writeTips(tips: TipsState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tips));
  } catch (error) {
    reportError(error, { operation: "tutorials" });
  }
}

function laterThisVisit(set?: boolean): boolean {
  try {
    if (set) sessionStorage.setItem(LATER_KEY, "1");
    return sessionStorage.getItem(LATER_KEY) === "1";
  } catch {
    return Boolean(set);
  }
}

const visible = (el: Element | null): el is HTMLElement =>
  !!el && (el as HTMLElement).getClientRects().length > 0;

export function mount(bar: HTMLElement): TutorialsFeature {
  let tips = readTips();
  let step: number | null = null;
  let welcoming = false;
  let tipShown: TipMatch | null = null;
  let target: HTMLElement | null = null;
  /** What the card must not cover (the outlined control, or a focused field). */
  let avoid: Element | null = null;
  let cancelScroll: () => void = () => {};

  const host = document.createElement("div");
  host.id = "pmTutorial";
  host.className = "tut-host";
  document.body.append(host);

  const helpSlot = document.createElement("span");
  render(helpButtonView(openHelp), helpSlot);
  bar.prepend(...helpSlot.childNodes);

  // The welcome and tour stay out of the way of any open dialog and come back when it closes. A tip about
  // the open dialog itself shows on top of it, and the dialog shrinks to the space beside the card so the
  // card never covers its buttons.
  let roomFor: HTMLElement | null = null;
  const syncOverlay = () => {
    // The dialog on top: a stacked one (a podmate's profile, a badge) covers the one under it.
    const overlay = [
      ...document.querySelectorAll<HTMLElement>("#tadOverlay, .tad-stacked-overlay"),
    ].at(-1);
    const aboutDialog = Boolean(overlay && tipShown?.el && overlay.contains(tipShown.el));
    host.hidden = Boolean(overlay) && !aboutDialog;
    host.classList.toggle("tut-over", aboutDialog);
    roomFor = makeRoom(host, roomFor, aboutDialog && overlay ? overlay : null);
  };
  let pending: ReturnType<typeof setTimeout> | undefined;
  const observer = new MutationObserver(() => {
    clearTimeout(pending);
    pending = setTimeout(() => {
      if (tipShown && tipGone(tipShown)) closeTip();
      syncOverlay();
      maybeTip();
    }, 50);
  });
  observer.observe(document.body, { childList: true, subtree: true });

  const save = (next: TipsState) => {
    tips = next;
    writeTips(tips);
  };

  function clearTarget(): void {
    cancelScroll();
    target?.classList.remove("tut-target");
    target = null;
    avoid = null;
  }

  /** Outlines `el`, scrolls it into view (again once the page's own scrolling settles) and keeps the card
   * off it. */
  function highlight(el: HTMLElement, scroll = true): void {
    target = el;
    avoid = el;
    target.classList.add("tut-target");
    cancelScroll = scroll ? bringIntoView(host, el) : () => {};
    placeCard(host, el);
  }

  function show(content: CardContent | null): void {
    render(content ? cardView(content) : null, host);
    if (content) fillIcons(host);
    placeCard(host, avoid);
    syncOverlay();
  }

  function stop(): void {
    step = null;
    welcoming = false;
    clearTarget();
    show(null);
  }

  /** Shows the first unseen tip that applies, unless tips are off or the welcome, tour or a tip is up. */
  function maybeTip(context: { focus?: EventTarget | null; event?: TipEvent } = {}): void {
    if (tips.off || welcoming || step !== null || tipShown) return;
    const match = findTip(tips.seen, context);
    if (!match) return;
    tipShown = match;
    clearTarget();
    const anchor = match.tip.target ? document.querySelector<HTMLElement>(match.tip.target) : null;
    if (anchor) highlight(anchor);
    // A focus tip: keep the card off the field being typed in (no scrolling: the keyboard handles that).
    else if (context.focus instanceof Element) avoid = context.focus;
    show({
      title: match.tip.title,
      text: match.tip.text,
      icons: match.tip.icons,
      progress: null,
      buttons: [
        {
          label: "No more tips",
          run: () => {
            save({ ...tips, off: true });
            closeTip();
          },
        },
        { label: "Got it", primary: true, run: closeTip },
      ],
    });
  }

  /** Closes the tip on screen; it counts as seen. */
  function closeTip(): void {
    if (!tipShown) return;
    save(markSeen(tips, tipShown.tip.id));
    tipShown = null;
    clearTarget();
    show(null);
  }

  function later(): void {
    laterThisVisit(true);
    stop();
  }

  function finish(): void {
    save(markSeen(markSeen(tips, WELCOME), TOUR));
    stop();
  }

  function showStep(index: number): void {
    clearTarget();
    let i = index;
    // Skip "Next" steps whose target is not on the page (a panel this deck doesn't have).
    while (i < TOUR_STEPS.length) {
      const s = TOUR_STEPS[i]!;
      const el = s.target ? document.querySelector<HTMLElement>(s.target) : null;
      // Buttons are outlined themselves (or their row); anything else, its whole results panel.
      const panel = !el
        ? null
        : s.outlineParent
          ? el.parentElement
          : el.matches("button, input, label, a")
            ? el
            : el.closest<HTMLElement>(".panel") || el;
      if (s.target && s.advance === "next" && !visible(panel)) {
        i++;
        continue;
      }
      step = i;
      if (s.target && panel) highlight(panel);
      const last = i === TOUR_STEPS.length - 1;
      show({
        title: s.title,
        text: s.text,
        icons: s.icons,
        progress: last ? null : `Step ${i + 1} of ${TOUR_STEPS.length - 1}`,
        buttons: last
          ? [{ label: "Done", primary: true, run: finish }]
          : s.advance === "next"
            ? [
                { label: "Skip tour", run: finish },
                { label: "Next", primary: true, run: () => showStep(i + 1) },
              ]
            : [
                { label: "Later", run: later },
                { label: "Skip tour", run: finish },
              ],
      });
      return;
    }
    finish();
  }

  function startTour(): void {
    closeTip();
    showStep(0);
  }

  function welcome(): void {
    welcoming = true;
    show({
      title: "Welcome to PodMates",
      text: "PodMates reads your Commander decks, helps your pod find fair games and keeps the story of your battles. Start by charting a real precon.",
      progress: null,
      buttons: [
        {
          label: "No thanks",
          run: () => {
            save(markSeen(tips, WELCOME));
            stop();
          },
        },
        { label: "Later", run: later },
        { label: "Show me", primary: true, run: startTour },
      ],
    });
  }

  function advance(event: "samples:chosen" | "chart:done"): void {
    if (step === null) return;
    const current = TOUR_STEPS[step]!;
    if (current.advance === event) showStep(step + 1);
    // Charted a pasted or loaded deck instead of a sample: go straight to the results.
    else if (event === "chart:done" && current.advance !== "next")
      showStep(TOUR_STEPS.findIndex((s) => s.id === "radar"));
  }

  function openHelp(): void {
    const { modal } = openTadOverlay();
    const draw = () =>
      render(
        helpMenuView(tips.off, {
          close: closeTryADeckModal,
          tour() {
            closeTryADeckModal();
            save({ ...tips, off: false });
            startTour();
          },
          toggle() {
            save({ ...tips, off: !tips.off });
            if (tips.off) stop();
            draw();
          },
          reset() {
            save({ ...tips, seen: [] });
            draw();
          },
        }),
        modal,
      );
    draw();
  }

  const onKey = (event: KeyboardEvent) => {
    if (event.key !== "Escape" || !host.childElementCount || host.hidden) return;
    if (tipShown) closeTip();
    else later();
  };
  const onFocus = (event: FocusEvent) => maybeTip({ focus: event.target });
  let placing = 0;
  const onScroll = () => {
    if (placing || !avoid) return;
    placing = requestAnimationFrame(() => {
      placing = 0;
      placeCard(host, avoid);
    });
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  document.addEventListener("keydown", onKey);
  document.addEventListener("focusin", onFocus);
  const offs = [
    on("samples:chosen", () => advance("samples:chosen")),
    on("chart:done", () => {
      // The form's tip would cover the bar at the bottom of the results.
      closeTip();
      advance("chart:done");
    }),
    on("decks:saved", () => maybeTip({ event: "decks:saved" })),
  ];

  if (shouldWelcome(tips, laterThisVisit())) welcome();

  return {
    startTour,
    destroy() {
      offs.forEach((off) => off());
      observer.disconnect();
      clearTimeout(pending);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("focusin", onFocus);
      window.removeEventListener("scroll", onScroll);
      roomFor = makeRoom(host, roomFor, null);
      clearTarget();
      host.remove();
      document.getElementById("pmHelpBtn")?.remove();
    },
  };
}
