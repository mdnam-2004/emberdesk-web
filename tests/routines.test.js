import test from "node:test";
import assert from "node:assert/strict";
import { change, initial, remaining, settle } from "../engine.js";
const recipe = {
  id: "math",
  name: "Toán",
  steps: [
    { type: "focus", minutes: 2 },
    { type: "break", minutes: 1 },
    { type: "focus", minutes: 3 },
  ],
};
function start() {
  const s = initial();
  change(s, "saveRoutine", recipe, 0);
  change(s, "startRoutine", "math", 0);
  return s;
}
test("a routine crosses several exact deadlines after waking, counting only focus", () => {
  const s = start();
  settle(s, 120000);
  assert.equal(s.session.mode, "break");
  settle(s, 200000);
  assert.equal(remaining(s.session, 200000), 160000);
  settle(s, 800000);
  assert.equal(s.session.mode, "done");
  change(s, "finish", "", 900000);
  assert.equal(s.history[0].spent, 300000);
  assert.equal(s.history[0].end, 360000);
});
test("pause and resume preserve a scheduled break, including after reload", () => {
  const s = start();
  change(s, "pause", null, 150000);
  assert.equal(s.session.left, 30000);
  const restored = JSON.parse(JSON.stringify(s));
  change(restored, "resume", null, 600000);
  assert.equal(restored.session.mode, "break");
  settle(restored, 630000);
  assert.equal(restored.session.index, 2);
});
test("editing or removing a subject does not change its running session", () => {
  const s = start();
  change(
    s,
    "saveRoutine",
    { ...recipe, steps: [{ type: "focus", minutes: 10 }] },
    100,
  );
  change(s, "deleteRoutine", "math", 200);
  assert.equal(s.routines.length, 0);
  change(s, "pause", null, 30000);
  change(s, "resume", null, 60000);
  settle(s, 150000);
  assert.equal(s.session.mode, "break");
  assert.equal(s.session.spent, 120000);
});
test("invalid durations and break-only routines cannot be saved", () => {
  const s = initial();
  for (const step of [
    { type: "focus", minutes: 0 },
    { type: "focus", minutes: 2.1 },
    { type: "break", minutes: 1 },
  ])
    change(s, "saveRoutine", { ...recipe, steps: [step] });
  assert.equal(s.routines.length, 0);
});
