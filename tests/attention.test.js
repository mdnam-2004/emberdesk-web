import test from "node:test";
import assert from "node:assert/strict";
import { initial, change } from "../engine.js";
import { tagsOf, weeklyProjects } from "../attention.js";
import { weekRange } from "../weekly.js";
import { weekExports } from "../reports.js";
const min = 60000;
test("idle review subtracts only credited focus across pauses, once", () => {
  const s = initial();
  change(s, "start", "Read", 0);
  change(s, "pause", null, 3 * min);
  change(s, "resume", null, 8 * min);
  change(s, "idleRange", { from: min, to: 10 * min }, 11 * min);
  assert.equal(s.idleQueue[0].ms, 4 * min);
  const choice = { from: min, deduct: true };
  change(s, "idleChoice", choice, 11 * min);
  change(s, "idleChoice", choice, 11 * min);
  change(s, "finish", { note: "", reason: "Interrupted" }, 12 * min);
  assert.equal(s.history[0].spent, 3 * min);
  assert.equal(
    Object.values(s.history[0].byDay).reduce((s, n) => s + n, 0),
    3 * min,
  );
});
test("review can keep a saved session unchanged", () => {
  const s = initial();
  change(s, "start", "Read", 0);
  change(s, "finish", { note: "", reason: "Finished early" }, 9 * min);
  change(s, "idleRange", { from: min, to: 8 * min }, 10 * min);
  change(s, "idleChoice", { from: min, deduct: false }, 11 * min);
  assert.equal(s.history[0].spent, 9 * min);
});
test("parking, early finish guard and Unicode tags", () => {
  const s = initial();
  change(s, "start", "Write #Đồ_Án #thesis", 100);
  change(s, "park", { start: 100, text: "look up the reference" }, 101);
  change(s, "finish", { note: "", reason: "short" }, 102);
  assert.ok(s.session);
  change(s, "pause", null, 103);
  change(s, "park", { start: 100, text: "find the next chapter" }, 104);
  change(s, "park", { start: 99, text: "from another session" }, 104);
  change(s, "finish", { note: "p. 2", reason: "Finished early" }, 105);
  assert.equal(s.history[0].completed, true);
  assert.deepEqual(s.history[0].parked, [
    "look up the reference",
    "find the next chapter",
  ]);
  assert.deepEqual(tagsOf(s.history[0].promise), ["#đồ_án", "#thesis"]);
});
test("weekly tag shares, completion streak, safe CSV and Markdown", () => {
  const date = new Date(2026, 11, 7, 12),
    { first, last } = weekRange(date);
  const history = [0, 1].map((i) => {
    const d = new Date(date);
    d.setDate(d.getDate() + i);
    return {
      end: +d,
      start: +d - min,
      promise: '=ABC, "notes"',
      tags: ["#a", "#b"],
      subjectName: "Art",
      subjectId: "r",
      note: "Next page",
      spent: min,
      completed: true,
    };
  });
  const { projects, streaks } = weeklyProjects(history, first, last);
  assert.equal(projects[0][1], min);
  assert.deepEqual(
    streaks.find((s) => s[0] === "#a"),
    ["#a", 2],
  );
  const { csv, markdown } = weekExports(
    { history, routines: [], language: "en" },
    first,
    last,
    "Dec 7–13",
    (s) => s,
  );
  assert.match(csv, /'=ABC, ""notes""/);
  assert.match(markdown, /Next page/);
});
