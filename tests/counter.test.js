const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "..", "counter.js"), "utf8");

function load() {
  const els = {};
  ["counter", "d", "ttl"].forEach((id) => {
    els[id] = { innerHTML: "", style: {}, addEventListener(type, fn) { this.listener = fn; } };
  });
  const warnings = [];
  const ctx = vm.createContext({
    document: { getElementById: (id) => els[id] },
    console: { log() {}, warn: (...a) => warnings.push(a) },
  });
  vm.runInContext(source, ctx);
  return {
    els,
    warnings,
    click: (action) => els.counter.listener({ target: { dataset: { action } } }),
    dispatch: (x) => vm.runInContext("dispatch", ctx)(x),
    value: () => vm.runInContext("c", ctx),
    clicks: () => vm.runInContext("cc", ctx),
    action: () => vm.runInContext("ACTION", ctx),
  };
}

test("ADD_FIVE is registered", () => {
  assert.strictEqual(load().action().ADD_FIVE, 6);
});

test("ADD_FIVE adds 5 from 0 and displays it", () => {
  const p = load();
  p.click("ADD_FIVE");
  assert.strictEqual(p.value(), 5);
  assert.strictEqual(p.els.d.innerHTML, 5);
});

test("ADD_FIVE adds 5 from a negative value", () => {
  const p = load();
  p.click("DECREMENT"); p.click("DECREMENT"); p.click("DECREMENT");
  p.click("ADD_FIVE");
  assert.strictEqual(p.value(), 2);
});

test("ADD_FIVE adds 5 after DOUBLE", () => {
  const p = load();
  p.click("ADD_FOUR"); p.click("DOUBLE");
  p.click("ADD_FIVE");
  assert.strictEqual(p.value(), 13);
});

test("each ADD_FIVE counts one click and updates the title", () => {
  const p = load();
  p.click("ADD_FIVE");
  assert.strictEqual(p.clicks(), 1);
  assert.strictEqual(p.els.ttl.innerHTML, "Counter (1 clicks)");
  p.click("ADD_FIVE");
  assert.strictEqual(p.clicks(), 2);
  assert.strictEqual(p.els.ttl.innerHTML, "Counter (2 clicks)");
});

test("unrecognized action changes nothing and does not render", () => {
  const p = load();
  p.click("ADD_FIVE");
  p.els.d.innerHTML = "sentinel";
  p.els.ttl.innerHTML = "sentinel";
  p.dispatch(999);
  p.click("NOPE");
  assert.strictEqual(p.value(), 5);
  assert.strictEqual(p.clicks(), 1);
  assert.strictEqual(p.els.d.innerHTML, "sentinel");
  assert.strictEqual(p.els.ttl.innerHTML, "sentinel");
  assert.strictEqual(p.warnings.length, 2);
});

test("INCREMENT and DECREMENT change by 1 with no clamping", () => {
  const p = load();
  p.click("INCREMENT");
  assert.strictEqual(p.value(), 1);
  p.click("DECREMENT"); p.click("DECREMENT");
  assert.strictEqual(p.value(), -1);
  assert.strictEqual(p.clicks(), 3);
});

test("RESET sets value to 0, keeps Clicks and counts as a click", () => {
  const p = load();
  p.click("ADD_FIVE"); p.click("ADD_FIVE");
  p.click("RESET");
  assert.strictEqual(p.value(), 0);
  assert.strictEqual(p.clicks(), 3);
});

test("ADD_FOUR adds 4", () => {
  const p = load();
  p.click("ADD_FOUR");
  assert.strictEqual(p.value(), 4);
  assert.strictEqual(p.clicks(), 1);
});

test("DOUBLE multiplies by 2, including negatives and 0", () => {
  const p = load();
  p.click("DOUBLE");
  assert.strictEqual(p.value(), 0);
  p.click("ADD_FOUR"); p.click("DOUBLE");
  assert.strictEqual(p.value(), 8);
  p.click("RESET");
  p.click("DECREMENT"); p.click("DECREMENT"); p.click("DOUBLE");
  assert.strictEqual(p.value(), -4);
});

test("value colour: red above 10, blue below 0, black otherwise, including after +5", () => {
  const p = load();
  p.click("ADD_FIVE");
  assert.strictEqual(p.els.d.style.color, "black");
  p.click("ADD_FIVE"); // 10
  assert.strictEqual(p.els.d.style.color, "black");
  p.click("ADD_FIVE"); // 15
  assert.strictEqual(p.els.d.style.color, "red");
  p.click("RESET");
  p.click("DECREMENT");
  assert.strictEqual(p.els.d.style.color, "blue");
  p.click("ADD_FIVE"); // 4
  assert.strictEqual(p.els.d.style.color, "black");
});
