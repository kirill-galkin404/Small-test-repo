const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const html = fs.readFileSync(path.join(__dirname, "..", "counter.html"), "utf8");
const js = fs.readFileSync(path.join(__dirname, "..", "counter.js"), "utf8");

const counterDiv = html.match(/<div id="counter">([\s\S]*?)<\/div>/);
const inner = counterDiv ? counterDiv[1] : "";
const buttons = [...inner.matchAll(/<button\s+data-action="([A-Z_]+)">([^<]*)<\/button>/g)].map((m) => [m[1], m[2]]);
const actionLiteral = js.match(/const ACTION = Object\.freeze\(\{([^}]*)\}\)/);
const actionKeys = actionLiteral ? [...actionLiteral[1].matchAll(/([A-Z_]+)\s*:/g)].map((m) => m[1]) : [];

test("#counter holds exactly one +5 ADD_FIVE button, after x2", () => {
  const five = buttons.filter(([, label]) => label === "+5");
  assert.deepStrictEqual(five, [["ADD_FIVE", "+5"]]);
  assert.strictEqual(buttons.filter(([a]) => a === "ADD_FIVE").length, 1);
  const labels = buttons.map(([, l]) => l);
  assert.strictEqual(labels.indexOf("+5"), labels.indexOf("x2") + 1);
});

test("every data-action in counter.html is a key of ACTION", () => {
  const all = [...html.matchAll(/data-action="([^"]*)"/g)].map((m) => m[1]);
  assert.ok(all.length > 0);
  assert.ok(actionKeys.length > 0);
  for (const a of all) assert.ok(actionKeys.includes(a), a + " is not an ACTION key");
});

test("existing buttons keep data-action and labels", () => {
  const expected = [["INCREMENT", "+"], ["DECREMENT", "-"], ["RESET", "reset"], ["ADD_FOUR", "+4"], ["DOUBLE", "x2"]];
  assert.deepStrictEqual(buttons.slice(0, 5), expected);
});

test("no inline onclick handlers", () => {
  assert.ok(!/onclick/i.test(html));
});
