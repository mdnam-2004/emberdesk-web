import test from "node:test";
import assert from "node:assert/strict";
import { initial, change } from "../engine.js";
import { weekRange, summarize, duration } from "../weekly.js";
const monday = new Date(2026, 11, 7),
  time = monday.getTime(),
  minute = 60000;
const subject = {
  id: "stable",
  name: "Math",
  steps: [
    { type: "focus", minutes: 30 },
    { type: "break", minutes: 5 },
  ],
};
const report = (s, week) => {
  const { first, last } = weekRange(time, week);
  return summarize(s.history, s.routines, first, last);
};
test("a Sunday/Monday session splits at local midnight and excludes breaks", () => {
  const s = initial();
  change(s, "saveRoutine", subject, time - 20 * minute);
  change(s, "startRoutine", "stable", time - 10 * minute);
  change(s, "finish", "", time + 40 * minute);
  assert.equal(report(s, -1)[0].ms, 10 * minute);
  assert.equal(report(s, 0)[0].ms, 20 * minute);
  change(s, "saveRoutine", { ...subject, name: "Algebra" }, time);
  assert.equal(report(s, 0)[0].name, "Algebra");
  change(s, "deleteRoutine", "stable", time);
  assert.equal(report(s, 0)[0].name, "Math");
});
test("old and independent promises can be assigned without guessing their subject", () => {
  const s = initial();
  const e = {
    start: time,
    end: time + minute,
    spent: minute,
    promise: "Math",
    note: "",
  };
  s.history = [e];
  change(s, "saveRoutine", subject, time);
  assert.equal(report(s, 0)[0].id, null);
  change(s, "assignSubject", { ...e, id: "stable" }, time);
  assert.equal(report(s, 0)[0].name, "Math");
  change(s, "assignSubject", { ...e, id: "" }, time);
  assert.equal(report(s, 0)[0].id, null);
});
test("partial upgrades preserve previously accumulated minutes without double counting", () => {
  const s = initial();
  s.history = [
    {
      start: time,
      end: time,
      spent: 5 * minute,
      byDay: { "2026-12-07": 2 * minute },
    },
  ];
  assert.equal(report(s, 0)[0].ms, 5 * minute);
  assert.equal(duration(75 * minute, "vi"), "1 giờ 15 phút");
});
