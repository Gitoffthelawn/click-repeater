import { writeExecutionState, clearExecutionState, readExecutionState, writeExecutionLastEvent, getOriginFromUrl } from "./storage.js";
import { BADGE_BACKGROUND_COLOR, BADGE_TEXT_COLOR, normalizeExecutionSpeed } from "./state.js";
import { canOperateOnTab } from "../page-operability/can-operate.js";
import { showRestrictedNotice } from "../page-operability/notice.js";
import { estimateStepMs } from "../execution-timing.js";
import { ext } from "../api.js";
import { ensureContentScripts, applyRecordingListenersAllFrames } from "./inject.js";
// Circular with badge.js (badge.js also imports from this file); safe because
// syncActionBadge is only referenced inside function bodies below, never at
// module-evaluation time.
import { syncActionBadge } from "./badge.js";
import { compositeProgress, resumeCompositeItem, completeCompositeItem } from "./composite-execution.js";

async function resolveTabOrigin(tabId) {
  try {
    const tab = await ext.tabs.get(tabId);
    return getOriginFromUrl(tab?.url);
  } catch {
    return null;
  }
}

export async function sendExecutionRunMessage(tabId, payload) {
  const targetFrameId = getExecutionFrameId(payload.steps);
  const executionMessage = {
    type: "execution-run",
    clickId: payload.clickId,
    runToken: payload.runToken,
    clickName: payload.clickName,
    repeats: payload.repeats,
    steps: payload.steps,
    trackMoves: payload.trackMoves,
    executionSpeed: payload.executionSpeed ?? 1,
    soundVolume: payload.soundVolume,
    clickSound: payload.clickSound,
    startAtCompletedSteps: payload.startAtCompletedSteps ?? 0,
  };
  return Number.isInteger(targetFrameId)
    ? ext.tabs.sendMessage(tabId, executionMessage, { frameId: targetFrameId })
    : ext.tabs.sendMessage(tabId, executionMessage);
}

export async function startExecutionOnTab({ tabId, clickId, clickName, repeats, trackMoves, executionSpeed, soundVolume = "volume-1", clickSound = true, steps }) {
  const currentState = await getRuntimeExecutionState();
  if (currentState?.isRunning) {
    return { ok: false, error: "already_running", state: currentState };
  }

  if (!Number.isInteger(tabId)) {
    return { ok: false, error: "tab_id_required" };
  }

  // Recheck immediately before execution because the tab may have navigated.
  if (!(await canOperateOnTab(tabId))) {
    await showRestrictedNotice(tabId);
    return { ok: false, error: "page_blocked" };
  }

  if (!Array.isArray(steps) || !steps.length) {
    return { ok: false, error: "empty_steps" };
  }

  if (!await ensureContentScripts(tabId)) {
    return { ok: false, error: "tab_unreachable" };
  }

  const stepsPerCycle = steps.length;
  const totalSteps = stepsPerCycle * repeats;
  const origin = await resolveTabOrigin(tabId);
  const state = {
    isRunning: true,
    clickId,
    clickName,
    tabId,
    origin,
    repeats,
    stepsPerCycle,
    steps,
    trackMoves: Boolean(trackMoves),
    executionSpeed: executionSpeed ?? 1,
    soundVolume,
    clickSound,
    startedAt: Date.now(),
    completedSteps: 0,
    totalSteps,
    remainingMs: totalSteps * estimateStepMs(normalizeExecutionSpeed(executionSpeed))
  };
  await writeExecutionState(state);
  await syncActionBadge();

  try {
    const tabResponse = await sendExecutionRunMessage(tabId, {
      ...state,
      startAtCompletedSteps: 0,
    });
    if (!tabResponse?.ok) {
      await clearExecutionState();
      await syncActionBadge();
      return { ok: false, error: tabResponse?.error ?? "execution_run_failed" };
    }
  } catch {
    await clearExecutionState();
    await syncActionBadge();
    return { ok: false, error: "tab_unreachable" };
  }

  return {
    ok: true,
    state: {
      isRunning: true,
      clickId: state.clickId,
      clickName: state.clickName,
      tabId: state.tabId,
      repeats: state.repeats,
      startedAt: state.startedAt,
      completedSteps: state.completedSteps,
      totalSteps: state.totalSteps,
      remainingMs: state.remainingMs
    }
  };
}

export async function resumeExecutionAfterNavigation(tabId) {
  const state = await readExecutionState();
  if (!state?.isRunning || state.tabId !== tabId) {
    return { ok: false, error: "inactive" };
  }

  if (state.composite) {
    if (!state.pauseUntil && state.completedSteps >= state.totalSteps) {
      return completeCompositeItem(state);
    }
    return resumeCompositeItem(state);
  }

  const steps = Array.isArray(state.steps) ? state.steps : [];
  if (!steps.length) {
    await stopExecutionWithEvent({ kind: "failed", clickName: state.clickName });
    return { ok: false, error: "empty_steps" };
  }

  if (!await ensureContentScripts(tabId)) {
    await stopExecutionWithEvent({ kind: "stopped", clickName: state.clickName });
    return { ok: false, error: "inject_failed" };
  }

  const completedSteps = Number.isFinite(Number(state.completedSteps))
    ? Math.max(0, Math.floor(Number(state.completedSteps)))
    : 0;
  const totalSteps = Number.isFinite(Number(state.totalSteps))
    ? Math.max(0, Math.floor(Number(state.totalSteps)))
    : steps.length * (Number(state.repeats) || 1);

  if (completedSteps >= totalSteps && totalSteps > 0) {
    return { ok: true, resumed: false };
  }

  try {
    const tabResponse = await sendExecutionRunMessage(tabId, {
      clickId: state.clickId,
      clickName: state.clickName,
      repeats: Number.isFinite(Number(state.repeats)) && Number(state.repeats) > 0
        ? Math.floor(Number(state.repeats))
        : 1,
      steps,
      trackMoves: Boolean(state.trackMoves),
      executionSpeed: state.executionSpeed ?? 1,
      soundVolume: state.soundVolume ?? "volume-1",
      clickSound: state.clickSound !== false,
      startAtCompletedSteps: completedSteps,
    });
    if (!tabResponse?.ok) {
      await stopExecutionWithEvent({ kind: "failed", clickName: state.clickName });
      return { ok: false, error: tabResponse?.error ?? "execution_run_failed" };
    }
  } catch {
    await stopExecutionWithEvent({ kind: "stopped", clickName: state.clickName });
    return { ok: false, error: "tab_unreachable" };
  }

  return { ok: true, resumed: true };
}

export function getExecutionFrameId(steps) {
  if (!Array.isArray(steps)) {
    return null;
  }

  const frameIds = steps
    .map((step) => Number.isInteger(step?.frameId) ? step.frameId : null)
    .filter((frameId) => Number.isInteger(frameId));
  if (!frameIds.length) {
    return null;
  }

  const firstFrameId = frameIds[0];
  return frameIds.every((frameId) => frameId === firstFrameId) ? firstFrameId : null;
}

export async function setActionBadgeText(text) {
  await ext.action.setBadgeText({ text });
  if (text) {
    await ext.action.setBadgeBackgroundColor({ color: BADGE_BACKGROUND_COLOR });
    if (typeof ext.action.setBadgeTextColor === "function") {
      try {
        await ext.action.setBadgeTextColor({ color: BADGE_TEXT_COLOR });
      } catch {
        // Badge text color is cosmetic and is not supported by every browser.
      }
    }
  }
}

export async function getRuntimeExecutionState() {
  const state = await readExecutionState();
  if (!state?.isRunning) {
    return null;
  }

  return {
    isRunning: true,
    clickId: state.clickId ?? null,
    clickName: typeof state.clickName === "string" ? state.clickName : "clicks",
    tabId: Number.isInteger(state.tabId) ? state.tabId : null,
    repeats: Number.isFinite(Number(state.repeats)) ? Number(state.repeats) : 1,
    startedAt: Number(state.startedAt) || Date.now(),
    stepsPerCycle: Number.isFinite(Number(state.stepsPerCycle)) && Number(state.stepsPerCycle) > 0 ? Number(state.stepsPerCycle) : 1,
    completedSteps: Number.isFinite(Number(state.completedSteps)) ? Number(state.completedSteps) : 0,
    totalSteps: Number.isFinite(Number(state.totalSteps)) ? Number(state.totalSteps) : 0,
    remainingMs: Number.isFinite(Number(state.remainingMs)) ? Number(state.remainingMs) : 0,
    ...(state.composite ? {
      isComposite: true,
      runToken: state.runToken,
      ...compositeProgress(state),
    } : {})
  };
}

export function resolveStopEventKind(message) {
  if (message?.type === "execution-user-click-interrupt") {
    return "user-click";
  }
  switch (message?.reason) {
    case "element_target_not_found":
      return "element-not-found";
    case "position_target_not_found":
      return "position-not-found";
    case "target_not_found":
      return "target-not-found";
    case "user_stop":
      return "stopped";
    default:
      return "failed";
  }
}

export async function stopExecutionWithEvent(event) {
  await clearExecutionState();
  await writeExecutionLastEvent(event);
  await syncActionBadge();
}

export async function sendRecordingListenerMessage(tabId, message) {
  if (!Number.isInteger(tabId)) {
    return { ok: false, error: "tab_id_required" };
  }

  const shouldStart = message?.type === "recording-listener-start";
  const shouldStop = message?.type === "recording-listener-stop";
  if (shouldStart || shouldStop) {
    return applyRecordingListenersAllFrames(tabId, shouldStart);
  }

  if (!await ensureContentScripts(tabId)) {
    return { ok: false, error: "tab_unreachable" };
  }

  try {
    const response = await ext.tabs.sendMessage(tabId, message);
    return response?.ok ? { ok: true } : { ok: false, error: response?.error ?? "listener_message_failed" };
  } catch {
    return { ok: false, error: "tab_unreachable" };
  }
}

// Scope the temporary popup override to this tab and clear it after opening.
export async function openMainPopup(tabId, windowId, page) {
  if (!ext.action || typeof ext.action.openPopup !== "function") {
    return false;
  }

  if (Number.isInteger(tabId)) {
    void ensureContentScripts(tabId);
  }

  let winId = windowId;
  if (winId === void 0 && Number.isInteger(tabId)) {
    try {
      const tab = await ext.tabs.get(tabId);
      winId = tab.windowId;
    } catch {}
  }

  const popupUrl = page ? `popup.html?page=${encodeURIComponent(page)}` : "popup.html";

  try {
    let setPopupPromise;
    if (Number.isInteger(tabId)) {
      // Preserve the context-menu user activation on Firefox 121–148. The
      // popup update is queued before openPopup and completed in cleanup.
      setPopupPromise = ext.action.setPopup({ tabId, popup: popupUrl });
    }
    await ext.action.openPopup(winId !== void 0 ? { windowId: winId } : undefined);
    await setPopupPromise;
    return true;
  } catch {
    return false;
  } finally {
    if (Number.isInteger(tabId)) {
      await ext.action.setPopup({ tabId, popup: "popup.html" });
    }
  }
}

export async function handleActionClick(tab) {
  const tabId = Number.isInteger(tab?.id) ? tab.id : null;
  if (tabId === null) {
    return;
  }

  if (await canOperateOnTab(tabId)) {
    await openMainPopup(tabId, tab.windowId);
    return;
  }

  await showRestrictedNotice(tabId, tab.windowId);
}
