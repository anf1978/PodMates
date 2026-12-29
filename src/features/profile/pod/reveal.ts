// Holds each section's entrance (pod-graphics.css) until it scrolls into view. Without an
// observer, or with reduced motion, sections simply appear.
import { prefersReducedMotion } from "../../../ui/count-up.ts";

const known = new WeakSet<Element>();

/** Call after a render: sections already on the page are left alone, so redraws don't replay. */
export function revealSections(host: HTMLElement): void {
  if (prefersReducedMotion() || typeof IntersectionObserver !== "function") return;
  const fresh = [...host.querySelectorAll(".pod-section")].filter((el) => !known.has(el));
  if (!fresh.length) return;
  let waiting = fresh.length;
  const observer = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      target.classList.remove("pod-wait");
      observer.unobserve(target);
      if (--waiting === 0) observer.disconnect();
    }
  });
  for (const el of fresh) {
    known.add(el);
    el.classList.add("pod-wait");
    observer.observe(el);
  }
}
