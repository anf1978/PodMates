// The bar at the bottom of the results: back to the top of the page, jumps to the three chapters (marking the one on screen), and Share. Save is
// bound by Saved Decks. CSS keeps it in view only while the results are.
import { shareDeckCard } from "./finale.ts";

export function mountResultsBar(): void {
  const jumps = [...document.querySelectorAll<HTMLElement>(".results-bar [data-jump]")];
  const chapter = (button: HTMLElement) => document.getElementById(button.dataset.jump!);
  for (const button of jumps)
    button.addEventListener("click", () =>
      chapter(button)?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  document
    .getElementById("backToTopBtn")
    ?.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
  document.getElementById("shareDeckBtn")?.addEventListener("click", shareDeckCard);

  let waiting = false;
  const mark = (): void => {
    waiting = false;
    const line = window.innerHeight * 0.4;
    // The last chapter whose heading has passed the upper part of the screen; none above the first.
    const here = jumps.filter((b) => {
      const box = chapter(b)?.getBoundingClientRect();
      return !!box?.height && box.top < line;
    });
    for (const button of jumps)
      if (button === here.at(-1)) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
  };
  window.addEventListener(
    "scroll",
    () => {
      if (waiting) return;
      waiting = true;
      requestAnimationFrame(mark);
    },
    { passive: true },
  );
}
