(() => {
  const baseProfile = { moveIntervalMs: 15, beforeDownMs: 200, holdMs: 200, afterUpMs: 1, stepMs: 100 };
  function speedProfile(speed = 1) {
    return Object.fromEntries(Object.entries(baseProfile).map(([key, ms]) => [key, Math.max(1, Math.ceil(ms / speed))]));
  }
  function estimateStepMs(speed = 1) {
    const profile = speedProfile(speed);
    return 19 * profile.moveIntervalMs + profile.beforeDownMs + profile.holdMs + profile.afterUpMs + profile.stepMs;
  }
  globalThis.clickRepeaterTiming = { speedProfile, estimateStepMs };
})();
