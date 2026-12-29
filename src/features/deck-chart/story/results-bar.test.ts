// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from "vitest";
import { mountResultsBar } from "./results-bar.ts";

afterEach(() => document.body.replaceChildren());

it("jumps to a chapter and marks the one on screen", async () => {
  const ids = ["chapterWins", "chapterRuns", "chapterWeak"];
  document.body.innerHTML = '<nav class="results-bar"></nav>';
  for (const id of ids) {
    document.body.append(Object.assign(document.createElement("div"), { id }));
    const button = document.createElement("button");
    button.dataset.jump = id;
    document.querySelector("nav")!.append(button);
  }
  const tops = [-900, 50, 2000];
  const jumped = vi.fn();
  ids.forEach((id, i) => {
    const el = document.getElementById(id)!;
    el.getBoundingClientRect = () => ({ top: tops[i], height: 40 }) as DOMRect;
    el.scrollIntoView = () => jumped(id);
  });
  mountResultsBar();
  const buttons = [...document.querySelectorAll<HTMLButtonElement>("button")];
  buttons[2]!.click();
  expect(jumped).toHaveBeenCalledWith("chapterWeak");

  const top = document.createElement("button");
  top.id = "backToTopBtn";
  document.body.append(top);
  mountResultsBar();
  const scrolled = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  top.click();
  expect(scrolled).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });

  const current = () => buttons.map((b) => b.getAttribute("aria-current"));
  window.dispatchEvent(new Event("scroll"));
  await vi.waitFor(() => expect(current()).toEqual([null, "true", null]));
  tops.fill(3000);
  window.dispatchEvent(new Event("scroll"));
  await vi.waitFor(() => expect(current()).toEqual([null, null, null]));
});
