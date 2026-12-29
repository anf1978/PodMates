// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from "vitest";
import { keepAwake } from "./wake-lock";

afterEach(() => Reflect.deleteProperty(navigator, "wakeLock"));

it("holds the screen on, asks again after the lock was dropped, and lets go", async () => {
  const locks: { released: boolean; release: () => Promise<void> }[] = [];
  const request = vi.fn(async () => {
    const lock = { released: false, release: vi.fn(async () => {}) };
    locks.push(lock);
    return lock;
  });
  Object.defineProperty(navigator, "wakeLock", { value: { request }, configurable: true });
  const letSleep = keepAwake();
  await Promise.resolve();
  locks[0]!.released = true;
  document.dispatchEvent(new Event("visibilitychange"));
  await Promise.resolve();
  expect(request).toHaveBeenCalledTimes(2);
  letSleep();
  expect(locks[1]!.release).toHaveBeenCalled();
  document.dispatchEvent(new Event("visibilitychange"));
  expect(request).toHaveBeenCalledTimes(2);
});

it("does nothing where the browser has no wake lock", () => {
  expect(() => keepAwake()()).not.toThrow();
});
