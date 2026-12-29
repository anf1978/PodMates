// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it } from "vitest";
import { installBackClose } from "./back-close";
import { closeAllModals, openModal, openModals } from "./modal";

const settle = () => new Promise((resolve) => setTimeout(resolve, 60));
const depth = () => (history.state as { pmDepth?: number } | null)?.pmDepth ?? 0;
let uninstall: () => void;

beforeEach(() => {
  history.replaceState(null, "", "/");
  uninstall = installBackClose();
});
afterEach(async () => {
  closeAllModals();
  await settle();
  uninstall();
});

it("closes the top dialog on Back, one at a time", async () => {
  openModal();
  await settle();
  openModal();
  await settle();
  expect(depth()).toBe(2);
  history.back();
  await settle();
  expect(openModals()).toHaveLength(1);
  history.back();
  await settle();
  expect(openModals()).toHaveLength(0);
  expect(depth()).toBe(0);
});

it("takes the entry off when a dialog is closed by its button, keeping a changed address", async () => {
  history.replaceState(null, "", "/?join=abc");
  const modal = openModal();
  await settle();
  history.replaceState({}, "", "/");
  modal.close();
  await settle();
  expect(depth()).toBe(0);
  expect(location.search).toBe("");
});

it("keeps one entry when one dialog replaces another", async () => {
  const first = openModal();
  await settle();
  first.close();
  openModal();
  await settle();
  expect(depth()).toBe(1);
  expect(openModals()).toHaveLength(1);
});

it("gives a dialog opened by a dismissal its own entry", async () => {
  openModal({
    onDismiss: (_reason, layer) => {
      layer.close();
      openModal();
    },
  });
  await settle();
  history.back();
  await settle();
  expect(openModals()).toHaveLength(1);
  expect(depth()).toBe(1);
});
