// Comparison entrance effects: restarts the CSS entrances (comparison-vfx.css) each time results
// show, and counts the Table Alignment numbers up once they come into view. The rendered text is
// never touched: while counting, the number is drawn from `data-shown` over a transparent copy.

const COUNT_MS = 900;

function reducedMotion(): boolean {
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function countUp(el: HTMLElement): void {
  const target = Number(el.dataset.count);
  const decimals = Number(el.dataset.decimals || 0);
  if (!Number.isFinite(target)) return;
  const start = performance.now();
  el.dataset.shown = (0).toFixed(decimals);
  el.classList.add("cmp-counting");
  const step = (now: number): void => {
    const t = Math.min(1, (now - start) / COUNT_MS);
    el.dataset.shown = (target * (1 - (1 - t) ** 3)).toFixed(decimals);
    if (t < 1) requestAnimationFrame(step);
    else el.classList.remove("cmp-counting");
  };
  requestAnimationFrame(step);
}

/** Replays the entrances under `host` and starts the count-ups. Returns a cleanup. */
export function reveal(host: HTMLElement): () => void {
  host.classList.remove("cmp-reveal");
  void host.offsetWidth; // restart the CSS entrances on a repeat battle
  host.classList.add("cmp-reveal");
  if (
    reducedMotion() ||
    typeof IntersectionObserver !== "function" ||
    typeof requestAnimationFrame !== "function"
  )
    return () => {};
  // Panels start collapsed: count when a number first scrolls or opens into view.
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries)
      if (entry.isIntersecting) {
        observer.unobserve(entry.target);
        countUp(entry.target as HTMLElement);
      }
  });
  host.querySelectorAll<HTMLElement>("[data-count]").forEach((el) => {
    el.classList.remove("cmp-counting");
    observer.observe(el);
  });
  return () => observer.disconnect();
}
