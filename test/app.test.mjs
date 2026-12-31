import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const element = () => new Proxy({ style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {} } }, {
  get: (t, k) => k in t ? t[k] : (k === "querySelector" ? () => null : () => element()),
  set: (t, k, v) => (t[k] = v, true),
});
const context = vm.createContext({
  document: { getElementById: () => element(), querySelectorAll: () => [], addEventListener() {}, createElement: element },
  window: { location: { origin: "https://x", pathname: "/", search: "" }, history: {} },
  localStorage: { getItem: () => null, setItem() {} },
  URLSearchParams, setTimeout, clearTimeout, btoa, atob,
});
vm.runInContext(readFileSync(new URL("../app.js", import.meta.url), "utf8"), context);
const run = code => vm.runInContext(code, context);

test("filler words are removed from the goal", () => {
  assert.equal(run(`cleanGoalText("please just add a login page.")`), "add a login page");
});

test("costs follow the list price", () => {
  const cost = run(`estimateCosts("a".repeat(400), PLATFORMS.claude_code)`);
  assert.equal(cost.inTok, 100);
  assert.equal(cost.allTiers[2].cost, (100 * 4 + 800 * 20) / 1e6);
});

test("share links round-trip Arabic text", () => {
  assert.equal(run(`decodeSharePayload(encodeSharePayload({ q: "أضف صفحة" })).q`), "أضف صفحة");
});

test("user text is escaped", () => {
  assert.equal(run(`esc("<img onerror=x>")`), "&lt;img onerror=x&gt;");
});
