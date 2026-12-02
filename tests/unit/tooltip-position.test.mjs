import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../../extension/app/popup/tooltip.js', import.meta.url), 'utf8');

function setup({ x = 145, y = 100, menu = false, rtl = false, width = 120, height = 40 } = {}) {
  const listeners = {};
  const classes = new Set(menu ? ['popup-menu-btn'] : []);
  const observed = new Set();
  let onResize;
  class Element {
    constructor() {
      this.dataset = {};
      this.style = { setProperty(key, value) { this[key] = value; } };
      this.classList = {
        contains: name => classes.has(name),
        toggle(name, enabled) { this[name] = enabled; },
        add() {}
      };
    }
    matches() { return false; }
    closest() { return this; }
    contains(other) { return this === other; }
    setAttribute() {}
    append(child) { this.child = child; }
    getBoundingClientRect() {
      return this === trigger
        ? { left: x, top: y, right: x + 28, bottom: y + 28, width: 28, height: 28 }
        : { width, height };
    }
  }
  const trigger = new Element();
  trigger.dataset.tooltip = 'Delete';
  const body = new Element();
  const document = {
    body, documentElement: { clientWidth: 320, clientHeight: 240, dir: rtl ? 'rtl' : 'ltr' },
    createElement: () => new Element(),
    addEventListener: (name, handler) => { listeners[name] = handler; }
  };
  runInNewContext(source, {
    Element, document,
    window: { addEventListener: (name, handler) => { listeners[name] = handler; } },
    ResizeObserver: class {
      constructor(callback) { onResize = callback; }
      observe(element) { observed.add(element); }
      unobserve(element) { observed.delete(element); }
    }
  });
  listeners.pointerover({ target: trigger });
  return { tooltip: body.child, trigger, document, listeners, observed,
    resize(nextWidth, nextHeight) { width = nextWidth; height = nextHeight; onResize(); } };
}

for (const rtl of [false, true]) {
  for (const [x, y, menu, side] of [
    [145, 130, false, 'bottom'], [145, 0, false, 'top'],
    [0, 100, false, 'bottom'], [292, 100, false, 'bottom'],
    [0, 100, true, 'left'], [292, 100, true, 'right'],
    [145, 100, true, rtl ? 'right' : 'left']
  ]) {
    test(`arrow ${side}, x=${x}, y=${y}, menu=${menu}, rtl=${rtl}`, () => {
      const { tooltip } = setup({ x, y, menu, rtl });
      assert.equal(tooltip.dataset.arrowSide, side);
      assert.equal(tooltip.classList['viewport-tooltip--no-arrow'], false);
      assert.ok(parseFloat(tooltip.style.left) >= 8);
      assert.ok(parseFloat(tooltip.style.left) + 120 <= 312);
      const offset = parseFloat(tooltip.style['--tooltip-arrow-offset']);
      assert.ok(offset >= 7 && offset <= (menu ? 40 : 120) - 9);
    });
  }
}

test('resizing text flips the tooltip below the trigger', () => {
  const state = setup({ y: 70 });
  assert.equal(state.tooltip.dataset.arrowSide, 'bottom');
  state.resize(140, 100);
  assert.equal(state.tooltip.dataset.arrowSide, 'top');
});

test('viewport resize and scroll recalculate placement', () => {
  const state = setup({ x: 250 });
  state.document.documentElement.clientWidth = 240;
  state.listeners.resize();
  assert.equal(parseFloat(state.tooltip.style.left), 112);
  state.document.documentElement.clientWidth = 200;
  state.listeners.scroll();
  assert.equal(parseFloat(state.tooltip.style.left), 72);
});

test('overlapping placement hides the arrow and dismissal stops observing the trigger', () => {
  const state = setup({ height: 224 });
  assert.equal(state.tooltip.classList['viewport-tooltip--no-arrow'], true);
  assert.equal(state.observed.has(state.trigger), true);
  state.listeners.focusout({ target: state.trigger, relatedTarget: null });
  assert.equal(state.tooltip.hidden, true);
  assert.equal(state.observed.has(state.trigger), false);
});
