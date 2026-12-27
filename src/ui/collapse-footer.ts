// A second "−" at the bottom of a long open panel. Every `details.panel-collapsible` (static ones in
// index.html and the ones features render, such as the Pod Comparison's) gets a "Collapse" button
// after its content while it is open and taller than the screen, so a long list (Key Pieces &
// Combos, Synergy) can be closed without scrolling back up. Closing it returns to the panel's
// heading. Styles: collapse-footer.css.

const FOOT_CLASS = "panel-collapse-foot";
/** The footer's top margin in collapse-footer.css. */
const FOOT_MARGIN = 18;

function footerOf(details: HTMLDetailsElement): HTMLButtonElement {
  const last = details.lastElementChild;
  if (last instanceof HTMLButtonElement && last.classList.contains(FOOT_CLASS)) return last;
  const button = document.createElement("button");
  button.type = "button";
  button.className = FOOT_CLASS;
  button.textContent = "Collapse";
  const summary = details.querySelector(":scope > summary");
  // A heading may carry a preview of the panel's answer beside its name; only the name counts.
  const title = (summary?.querySelector(".panel-title") ?? summary)?.textContent?.trim();
  if (title) button.setAttribute("aria-label", `Collapse ${title}`);
  button.addEventListener("click", () => {
    details.open = false;
    const summary = details.querySelector<HTMLElement>(":scope > summary");
    // Back to the heading: the page just got shorter and the reader would be lost below it.
    if (summary && summary.getBoundingClientRect().top < 0)
      summary.scrollIntoView({ block: "start" });
    summary?.focus({ preventScroll: true });
  });
  details.append(button);
  return button;
}

/** Shows the footer only when the open panel needs scrolling to read through. */
function update(details: HTMLDetailsElement): void {
  if (!details.open) return;
  const footer = footerOf(details);
  // Measure without the footer, so showing it can't change the answer (and flip it back).
  const own = footer.hidden ? 0 : footer.getBoundingClientRect().height + FOOT_MARGIN;
  const hidden = details.getBoundingClientRect().height - own <= window.innerHeight;
  if (footer.hidden !== hidden) footer.hidden = hidden;
}

const isPanel = (node: unknown): node is HTMLDetailsElement =>
  node instanceof HTMLDetailsElement && node.classList.contains("panel-collapsible");

/** Watches every collapsible panel on the page, now and later. Returns a cleanup. */
export function installCollapseFooters(root: Document = document): () => void {
  const resize =
    typeof ResizeObserver === "function"
      ? new ResizeObserver((entries) => {
          // Next frame: showing the footer resizes the panel being observed, and doing that inside
          // the callback raises "ResizeObserver loop completed with undelivered notifications".
          const panels = entries.map((entry) => entry.target).filter(isPanel);
          requestAnimationFrame(() => panels.forEach(update));
        })
      : null;
  const watch = (details: HTMLDetailsElement): void => {
    if (details.open) {
      update(details);
      resize?.observe(details);
    } else resize?.unobserve(details);
  };
  // `toggle` doesn't bubble, so listen in the capture phase.
  const onToggle = (event: Event): void => {
    if (isPanel(event.target)) watch(event.target);
  };
  const onResize = (): void => {
    root.querySelectorAll<HTMLDetailsElement>("details.panel-collapsible[open]").forEach(update);
  };
  root.addEventListener("toggle", onToggle, true);
  window.addEventListener("resize", onResize);
  root.querySelectorAll<HTMLDetailsElement>("details.panel-collapsible[open]").forEach(watch);
  return () => {
    root.removeEventListener("toggle", onToggle, true);
    window.removeEventListener("resize", onResize);
    resize?.disconnect();
  };
}
