// @vitest-environment happy-dom
import { expect, it, vi } from "vitest";
import { closeTryADeckModal } from "../../../ui/tad-modal";
import { renderTitleNotes } from "./title-notes";

it("offers other commanders after a guess, and opens broken rules only when asked", () => {
  document.body.innerHTML = `<div id="titleCardNotes"></div>`;
  const area = document.getElementById("titleCardNotes")!;
  const choose = vi.fn();
  renderTitleNotes({
    commanders: ["Kinnan, Bonder Prodigy"],
    others: ["Thrasios, Triton Hero"],
    violations: ["Banned: Mana Crypt"],
    choose,
  });
  const [other, see] = area.querySelectorAll("button");
  other!.click();
  expect(choose).toHaveBeenCalledWith("Thrasios, Triton Hero");
  expect(area.textContent).toContain("1 thing breaks the official deck rules");
  expect(document.querySelector("#tadOverlay")).toBeNull();
  see!.click();
  expect(document.querySelector("#tadOverlay")?.textContent).toContain("Banned: Mana Crypt");
  closeTryADeckModal();

  renderTitleNotes({ commanders: ["Kinnan"], others: [], violations: [], choose });
  expect(area.textContent?.trim()).toBe("");
});
