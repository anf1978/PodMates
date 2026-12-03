// Counts numbers up from zero the first time they come into view. Elements opt in with
// `data-count` (the final value) and `data-decimals`. The rendered text is never touched: while
// counting, the element gets `countingClass` and its CSS draws `data-shown` over a transparent
// copy of the real number, so lit's text nodes and the accessible text stay as they are.

const COUNT_MS = 900;

export function prefersReducedMotion(): boolean {
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function countUp(el: HTMLElement, countingClass: string): void {
  const target = Number(el.dataset.count);
  const decimals = Number(el.dataset.decimals || 0);
  if (!Number.isFinite(target)) return;
  const start = performance.now();
  el.dataset.shown = (0).toFixed(decimals);
  el.classList.add(countingClass);
  const step = (now: number): void => {
    const t = Math.min(1, (now - start) / COUNT_MS);
    el.dataset.shown = (target * (1 - (1 - t) ** 3)).toFixed(decimals);
    if (t < 1) requestAnimationFrame(step);
    else el.classList.remove(countingClass);
  };
  requestAnimationFrame(step);
}

/** Starts the count-ups under `host`. Returns a cleanup that stops watching. */
export function countUpsIn(host: HTMLElement, countingClass: string): () => void {
  if (
    prefersReducedMotion() ||
    typeof IntersectionObserver !== "function" ||
    typeof requestAnimationFrame !== "function"
  )
    return () => {};
  // Panels start collapsed: count when a number first scrolls or opens into view.
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries)
      if (entry.isIntersecting) {
        observer.unobserve(entry.target);
        countUp(entry.target as HTMLElement, countingClass);
      }
  });
  host.querySelectorAll<HTMLElement>("[data-count]").forEach((el) => {
    el.classList.remove(countingClass);
    observer.observe(el);
  });
  return () => observer.disconnect();
}

/** Restarts the CSS entrances under `host` by toggling `className` across a reflow. */
export function replayClass(host: HTMLElement, className: string): void {
  host.classList.remove(className);
  void host.offsetWidth;
  host.classList.add(className);
}
