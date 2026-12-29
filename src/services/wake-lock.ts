// Keeps the phone's screen on while a game companion is open. Browsers drop the lock whenever the page is hidden,
// so it is asked for again on return. Best effort: older browsers and battery savers may refuse.

/** Holds the screen on until the returned function is called. */
export function keepAwake(): () => void {
  if (!("wakeLock" in navigator)) return () => {};
  let held: WakeLockSentinel | null = null;
  let done = false;
  const ask = async (): Promise<void> => {
    if (done || document.visibilityState !== "visible" || (held && !held.released)) return;
    try {
      const lock = await navigator.wakeLock.request("screen");
      if (done) void lock.release();
      else held = lock;
    } catch {
      // Refused (low battery, not allowed): the screen sleeps as usual.
    }
  };
  const back = (): void => void ask();
  document.addEventListener("visibilitychange", back);
  void ask();
  return () => {
    done = true;
    document.removeEventListener("visibilitychange", back);
    void held?.release();
    held = null;
  };
}
