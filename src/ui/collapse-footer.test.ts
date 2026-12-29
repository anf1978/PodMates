// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";
import { installCollapseFooters } from "./collapse-footer";

let stop = (): void => {};
afterEach(() => {
  stop();
  document.body.replaceChildren();
});

function panel(height: number): HTMLDetailsElement {
  const details = document.createElement("details");
  details.className = "panel-collapsible";
  const summary = document.createElement("summary");
  summary.className = "panel-toggle";
  summary.textContent = "Key pieces and combos";
  const body = document.createElement("div");
  body.textContent = "A long list";
  details.append(summary, body);
  details.getBoundingClientRect = () => ({ height, top: -500 }) as DOMRect;
  document.body.append(details);
  return details;
}

const open = (details: HTMLDetailsElement): void => {
  details.open = true;
  details.dispatchEvent(new Event("toggle"));
};

describe("installCollapseFooters", () => {
  it("adds a Collapse button at the bottom of a panel taller than the screen", () => {
    stop = installCollapseFooters();
    const long = panel(window.innerHeight + 400);
    open(long);
    const foot = long.lastElementChild as HTMLButtonElement;
    expect(foot.className).toBe("panel-collapse-foot");
    expect(foot.hidden).toBe(false);
    expect(foot.textContent).toBe("Collapse");
    expect(foot.getAttribute("aria-label")).toBe("Collapse Key pieces and combos");
    // Reopening doesn't add a second one.
    long.open = false;
    open(long);
    expect(long.querySelectorAll(".panel-collapse-foot")).toHaveLength(1);
  });

  it("keeps it hidden on a panel that fits on screen", () => {
    stop = installCollapseFooters();
    const short = panel(200);
    open(short);
    expect(short.querySelector<HTMLButtonElement>(".panel-collapse-foot")?.hidden).toBe(true);
  });

  it("closes the panel and returns to its heading", () => {
    stop = installCollapseFooters();
    const long = panel(window.innerHeight + 400);
    open(long);
    const summary = long.querySelector("summary")!;
    summary.getBoundingClientRect = () => ({ top: -900 }) as DOMRect;
    const scrolled = vi.fn();
    summary.scrollIntoView = scrolled;
    long.querySelector<HTMLButtonElement>(".panel-collapse-foot")!.click();
    expect(long.open).toBe(false);
    expect(scrolled).toHaveBeenCalledWith({ block: "start" });
  });

  it("leaves other details alone", () => {
    stop = installCollapseFooters();
    const plain = document.createElement("details");
    document.body.append(plain);
    plain.open = true;
    plain.dispatchEvent(new Event("toggle"));
    expect(plain.querySelector(".panel-collapse-foot")).toBeNull();
  });
});
