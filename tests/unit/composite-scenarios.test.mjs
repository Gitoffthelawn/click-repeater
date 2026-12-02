import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import { randomUUID } from "node:crypto";

// Isolate background orchestration from browser services; keep production module logic intact.
async function fixture(repeats = 2) {
  const store = { composite_scenarios: [{ id: "parent", name: "Parent", repeats, items: [
    { id: "a", name: "A", repeats: 2, speed: 2, steps: ["1,1", "2,2"] },
    { id: "pause", kind: "pause", seconds: 3 },
    { id: "b", name: "B", repeats: 1, speed: 1, steps: ["3,3"] },
  ] }] };
  let state; const runs = []; const stops = [];
  const dependencies = {
    ext: { storage: { local: { get: async () => structuredClone(store), set: async (data) => Object.assign(store, structuredClone(data)) } }, tabs: { get: async () => ({ url: "https://example.org" }), sendMessage: async (_id, message) => { runs.push(message); return { ok: true }; } } },
    canOperateOnTab: async () => true, showRestrictedNotice: async () => {}, ensureContentScripts: async () => true,
    normalizeExecutionSpeed: (value) => [0.1, 0.25, 0.5, 0.75, 1, 1.5, 2, 4, 8].includes(Number(value)) ? Number(value) : 1,
    getOriginFromUrl: (url) => new URL(url).origin, readExecutionState: async () => state,
    normalizeStepForExecution: (step) => step,
    writeExecutionState: async (value) => { state = structuredClone(value); },
    openMainPopup: async () => {}, sendExecutionRunMessage: async (_id, message) => { runs.push(message); return { ok: true }; },
    stopExecutionWithEvent: async (event) => stops.push(event), syncActionBadge: async () => {}, recordSuccessfulScenario: async () => {},
  };
  const context = vm.createContext({ ...dependencies, crypto: { randomUUID }, structuredClone, Date });
  const timing = await readFile(new URL("../../extension/app/execution-timing.classic.js", import.meta.url), "utf8");
  vm.runInContext(timing + "\nvar estimateStepMs = globalThis.clickRepeaterTiming.estimateStepMs;", context);
  for (const file of ["composite-execution.js", "composite-storage.js"]) {
    const source = await readFile(new URL(`../../extension/app/background/${file}`, import.meta.url), "utf8");
    vm.runInContext(source.replace(/^import .*;$/gm, "").replace(/^export /gm, ""), context);
  }
  return { context, store, runs, stops, state: () => state };
}

test("full repeats preserve child repeats and trailing pauses in order", async () => {
  const f = await fixture();
  await f.context.startCompositeExecution({ compositeId: "parent", tabId: 1 });
  const tokens = []; const order = [];
  for (let i = 0; i < 6; i++) {
    const state = f.state(); tokens.push(state.runToken);
    order.push(state.composite.items[state.composite.index].id ?? "pause");
    await f.context.completeCompositeItem(state);
  }
  assert.deepEqual(order, ["a", "pause", "b", "a", "pause", "b"]);
  assert.equal(new Set(tokens).size, 6);
  assert.equal(f.stops.length, 1); assert.equal(f.stops[0].kind, "completed");
});

test("progress includes every future full run and preserves nested cycle counter semantics", async () => {
  const f = await fixture(); await f.context.startCompositeExecution({ compositeId: "parent", tabId: 1 });
  const state = f.state(); const progress = f.context.compositeProgress(state);
  assert.equal(progress.totalRepeats, 6); assert.equal(progress.remainingCycles, 6);
  const duration = state.composite.items.reduce((sum, item) => sum + item.estimatedMs, 0);
  assert.equal(progress.remainingMs, duration * 2);
  state.completedSteps = 2;
  assert.equal(f.context.compositeProgress(state).remainingCycles, 5);
  await f.context.completeCompositeItem(state); await f.context.completeCompositeItem(f.state());
  await f.context.completeCompositeItem(f.state());
  assert.equal(f.context.compositeProgress(f.state()).remainingCycles, 3);
});

test("old composites default to one full run and configured repeats are capped at 999", async () => {
  for (const [value, expected] of [[undefined, 1], [0, 1], [1, 1], [999, 999], [1000, 999]]) {
    const f = await fixture(value); if (value === undefined) delete f.store.composite_scenarios[0].repeats;
    await f.context.startCompositeExecution({ compositeId: "parent", tabId: 1 });
    assert.equal(f.state().composite.repeats, expected);
    assert.equal(f.context.compositeProgress(f.state()).totalRepeats, expected * 3);
  }
});

test("saved second-run position resumes with the same unique token", async () => {
  const f = await fixture(); await f.context.startCompositeExecution({ compositeId: "parent", tabId: 1 });
  for (let i = 0; i < 3; i++) await f.context.completeCompositeItem(f.state());
  const saved = structuredClone(f.state()); saved.completedSteps = 2;
  await f.context.resumeCompositeItem(saved);
  assert.equal(f.runs.at(-1).startAtCompletedSteps, 2);
  assert.equal(f.runs.at(-1).runToken, saved.runToken);
});

test("duplicating composites copies all settings and gives every item an independent identity", async () => {
  const f = await fixture();
  const result = await f.context.updateComposites([{ type: "duplicate", compositeId: "parent", copyId: "copy" }]);
  const [source, copy] = f.store.composite_scenarios;
  assert.equal(result.duplicatedComposite.id, "copy"); assert.equal(copy.name, "↳ Parent"); assert.equal(copy.repeats, 2);
  assert.equal(copy.items.length, 3);
  for (let i = 0; i < 3; i++) { assert.notEqual(copy.items[i].id, source.items[i].id); assert.deepEqual({ ...copy.items[i], id: "same" }, { ...source.items[i], id: "same" }); }
  await f.context.updateComposites([{ type: "edit-item", compositeId: "copy", itemId: copy.items[0].id, fields: { name: "Changed", repeats: 999 } }]);
  assert.equal(f.store.composite_scenarios[0].items[0].name, "A");
  await f.context.updateComposites([{ type: "duplicate", compositeId: "copy", copyId: "copy2" }]);
  assert.equal(f.store.composite_scenarios[2].name, "↳ ↳ Parent");
});

async function popupFixture() {
  const noop = { addEventListener() {} };
  const context = vm.createContext({
    SCENARIO_SPEED_VALUES: [0.1,0.25,0.5,0.75,1,1.5,2,4,8],
    refs: new Proxy({}, { get: () => noop }), document: noop,
  });
  for (const file of ["execution-timing.classic.js", "i18n.classic.js", "popup/storage.js", "popup/execution.js", "popup/render.js", "popup/events.js"]) {
    vm.runInContext(await readFile(new URL(`../../extension/app/${file}`, import.meta.url), "utf8"), context);
  }
  return context;
}

test("card totals multiply child repeats and full runs, include pauses and honor speed", async () => {
  const p = await popupFixture();
  const scenario = { repeats: 3, speed: 4, steps: ["1,1", "2,2"] };
  assert.equal(p.scenarioMetrics(scenario).steps, 6);
  const composite = { repeats: 999, items: [scenario, { kind: "pause", seconds: 5 }] };
  const metrics = p.scenarioMetrics(composite, true);
  assert.equal(metrics.count, 1); assert.equal(metrics.steps, 5994);
  assert.equal(metrics.ms, 999 * (6 * p.clickRepeaterTiming.estimateStepMs(4) + 5000));
  assert.equal(p.scenarioMetrics({ items: [] }, true).ms, 0);
  assert.equal(p.formatRemainingMs(100 * 60000 + 1000), "100:01");
});

test("repeat editing saturates excess digits at 999 and preserves valid edits and deletion", async () => {
  const p = await popupFixture(); const input = { value: "999", dataset: {validRepeat:"99"} };
  p.constrainRepeatInput(input); assert.equal(input.value, "999");
  input.value = "100"; p.constrainRepeatInput(input);
  input.value = "1001"; p.constrainRepeatInput(input); assert.equal(input.value, "999");
  input.value = "123456789"; p.constrainRepeatInput(input); assert.equal(input.value, "999");
  for (const invalid of ["0", "-1", "1.5", "1e2"]) {
    input.value = invalid; p.constrainRepeatInput(input); assert.equal(input.value, "999");
  }
  input.value = ""; p.constrainRepeatInput(input); assert.equal(input.value, "");
  p.normalizeRepeatInput(input); assert.equal(input.value, "1");
});

test("summary translations cover all languages and numeric values without unresolved placeholders", async () => {
  const p = await popupFixture();
  for (const locale of ["en", "ru", "de", "fr", "es", "zh_CN", "ar"]) {
    vm.runInContext(`currentLocale = ${JSON.stringify(locale)}`, p);
    for (const repeats of [1,2,5,21,999]) {
      const simple = {name:"<sample>",repeats,steps:["1,1"]};
      const text = p.scenarioSummary({name:"<sample>",repeats,items:[simple]},true);
      assert(!/[{}]/.test(text)); assert(text.includes(String(repeats))); assert(text.includes("<sample>"));
      assert(!/[{}]/.test(p.scenarioSummary(simple)));
      for (const key of ["compositeContains", "addCompositeItem"]) {
        const caption = p.t(key, {name: "Example"});
        assert(caption.includes("Example")); assert(!/[{}]/.test(caption));
      }
    }
  }
});

test("an unreachable tab ends a composite without advancing to another full run", async () => {
  const f = await fixture(); await f.context.startCompositeExecution({ compositeId: "parent", tabId: 1 });
  f.context.ensureContentScripts = async () => false;
  await f.context.resumeCompositeItem(f.state());
  assert.equal(f.stops.at(-1).kind, "failed"); assert.equal(f.state().composite.cycle, 0);
});
