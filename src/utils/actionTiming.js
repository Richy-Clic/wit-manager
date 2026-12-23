export const ACTION_MIN_DURATION_MS = 1000;
export const LIST_MOTION_MS = 420;

export function wait(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export function prefersReducedMotion() {
  return Boolean(
    typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches
  );
}

export async function withMinimumDuration(
  task,
  minMs = ACTION_MIN_DURATION_MS
) {
  const startedAt = Date.now();

  try {
    return await task();
  } finally {
    if (!prefersReducedMotion()) {
      const remaining = minMs - (Date.now() - startedAt);
      if (remaining > 0) {
        await wait(remaining);
      }
    }
  }
}
