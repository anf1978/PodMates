// The phone's Back button (or swipe) closes the top dialog instead of leaving the app. Each open layer gets one
// history entry on the same address; closing a layer any other way takes its entry off again, so Back never
// needs an extra press. Installed once by main.ts; modal.ts knows nothing about history.
import { dismissTopModal, onModalsChange, openModals } from "./modal";

const depthOf = (state: unknown): number => {
  const depth = (state as { pmDepth?: unknown } | null)?.pmDepth;
  return typeof depth === "number" && depth > 0 ? depth : 0;
};

export function installBackClose(): () => void {
  // After a reload with a dialog open its entry is still there; the first sync() steps back off it.
  let entries = depthOf(history.state);
  /** Our own history.go() is under way: the address to keep, since an entry may carry an older one. */
  let leaving: string | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const sync = (): void => {
    if (leaving !== null) return;
    const open = openModals().length;
    if (open > entries) {
      // The page behind stays where it is when an entry is taken off.
      if (entries === 0) history.scrollRestoration = "manual";
      while (entries < open) history.pushState({ pmDepth: ++entries }, "");
    } else if (open < entries) {
      leaving = location.href;
      history.go(open - entries);
    }
  };
  // Dialogs often replace one another (close, then open), so look only once things have settled.
  const later = (): void => {
    clearTimeout(timer);
    timer = setTimeout(sync, 0);
  };
  const onPop = (event: PopStateEvent): void => {
    entries = depthOf(event.state);
    if (entries === 0) history.scrollRestoration = "auto";
    if (leaving !== null) {
      if (location.href !== leaving) history.replaceState(history.state, "", leaving);
      leaving = null;
    } else {
      // A layer may refuse, or open another in its place; sync() gives whatever is open its entry back.
      for (let extra = openModals().length - entries; extra > 0; extra--) dismissTopModal();
    }
    later();
  };

  window.addEventListener("popstate", onPop);
  const off = onModalsChange(later);
  later();
  return () => {
    clearTimeout(timer);
    window.removeEventListener("popstate", onPop);
    off();
  };
}
