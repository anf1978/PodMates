// @vitest-environment happy-dom
import { beforeEach, expect, it } from "vitest";
import { chartedDeck, sampleInForm, setChartedDeck } from "../../services/deck-form";
import { forgetForm, keepForm, restoreForm } from "./draft";

const el = (id: string) => document.getElementById(id) as HTMLInputElement;
const type = (id: string, value: string) => {
  el(id).value = value;
  el(id).dispatchEvent(new Event("input"));
};
const page = () => {
  document.body.innerHTML = `<textarea id="decklistInput"></textarea><input id="commanderInput"><input id="playerInput"><input id="deckNameInput"><input type="checkbox" id="deckSecretCheckbox">`;
};
const putAway = () => window.dispatchEvent(new Event("pagehide"));

beforeEach(() => {
  localStorage.clear();
  setChartedDeck(null);
  page();
});

it("brings the form back after a reload, with its saved deck and secret mark", () => {
  keepForm();
  type("decklistInput", "1 Sol Ring");
  type("commanderInput", "Kinnan");
  el("deckSecretCheckbox").checked = true;
  setChartedDeck({ uid: "u", id: "d", name: "Mine" });
  putAway();
  page();
  setChartedDeck(null);
  expect(restoreForm()).toBe(true);
  expect(el("decklistInput").value).toBe("1 Sol Ring");
  expect(el("commanderInput").value).toBe("Kinnan");
  expect(el("deckSecretCheckbox").checked).toBe(true);
  expect(chartedDeck()?.id).toBe("d");
  expect(sampleInForm()).toBe(false);
});

it("never overwrites a form that already holds something, and forgets an emptied one", () => {
  keepForm();
  type("decklistInput", "1 Sol Ring");
  putAway();
  expect(restoreForm()).toBe(false);
  type("decklistInput", "");
  putAway();
  expect(localStorage.getItem("pm-deck-form")).toBeNull();
});

it("keeps nothing after signing out until the form is used again", () => {
  keepForm();
  type("decklistInput", "1 Sol Ring");
  forgetForm();
  putAway();
  expect(localStorage.getItem("pm-deck-form")).toBeNull();
  type("decklistInput", "1 Island");
  putAway();
  expect(localStorage.getItem("pm-deck-form")).toContain("Island");
});
