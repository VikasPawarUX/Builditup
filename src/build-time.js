// Count short gaps between gameplay inputs, leaving longer idle stretches out of the total.
const IDLE_AFTER = 8000;

export function createBuildTimer(initial, persist) {
  let total = Number.isFinite(initial) && initial >= 0 ? initial : 0;
  let saved = total;
  let lastSample = 0;
  let activeUntil = 0;

  function sample(now) {
    total += Math.max(0, Math.min(now, activeUntil) - lastSample);
    lastSample = now;
  }

  function flush(now) {
    sample(now);
    if (total !== saved) {
      persist(total);
      saved = total;
    }
  }

  return {
    interact(now) {
      sample(now);
      activeUntil = now + IDLE_AFTER;
    },
    flush,
    pause(now) {
      flush(now);
      activeUntil = 0;
    },
    elapsed(now) {
      sample(now);
      return total;
    },
  };
}
