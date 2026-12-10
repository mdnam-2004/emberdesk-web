import { early, validReason, tagsOf, idleAction } from "./attention.js";
import { credit } from "./weekly.js";
export const initial = () => ({
  length: 25,
  routines: [],
  sound: true,
  note: "",
  session: null,
  history: [],
});
export const remaining = (s, now) =>
  s.mode === "focus" || s.mode === "break"
    ? Math.max(0, s.until - now)
    : s.left;
export function settle(state, now) {
  const s = state.session;
  if (!s || !["focus", "break"].includes(s.mode) || now < s.until) return false;
  if (s.plan) {
    while (s.until <= now) {
      if (s.mode === "focus") credit(s, s.until);
      if (s.index + 1 === s.plan.length) {
        s.mode = "done";
        s.left = 0;
        s.finishedAt = s.until;
        break;
      }
      s.index++;
      s.since = s.until;
      const step = s.plan[s.index];
      s.left = step.minutes * 60000;
      s.mode = step.type;
      s.until = s.since + s.left;
    }
    return true;
  }
  if (s.mode === "focus") {
    credit(s, s.until);
    s.left = 0;
    s.mode = "check";
  } else s.mode = s.left ? "paused" : "check";
  return true;
}
export function change(state, action, value, now = Date.now()) {
  settle(state, now);
  const s = state.session;
  if (action === "idleRange" || action === "idleChoice") {
    idleAction(state, action, value, now, credit);
    return;
  }
  if (
    action === "park" &&
    s &&
    value.start === s.start &&
    value.text.trim()
  ) {
    (s.parked ??= []).push(value.text.trim().slice(0, 240));
    return;
  }
  if (action === "assignSubject") {
    const e = state.history.find(
      (e) =>
        e.start === value.start &&
        e.end === value.end &&
        e.promise === value.promise,
    );
    const r = state.routines.find((r) => r.id === value.id);
    if (e && (r || value.id === "")) {
      e.subjectId = r?.id ?? null;
      e.subjectName = r?.name ?? null;
    }
  }
  if (
    action === "tone" &&
    ["start", "end"].includes(value.slot) &&
    ["classic", "bell", "wood", "soft", "custom"].includes(value.tone)
  ) {
    state.tones = { ...state.tones, [value.slot]: value.tone };
    if (value.file)
      state.clipNames = { ...state.clipNames, [value.slot]: value.file };
  }
  if (action === "sound") state.sound = value === true;
  if (action === "language" && ["vi", "en"].includes(value))
    state.language = value;
  if (
    action === "saveRoutine" &&
    value.name.trim() &&
    value.steps.some((step) => step.type === "focus") &&
    value.steps.every(
      (step) =>
        ["focus", "break"].includes(step.type) &&
        Number.isInteger(step.minutes) &&
        step.minutes >= 1 &&
        step.minutes <= 240,
    )
  ) {
    state.routines = state.routines
      .filter((r) => r.id !== value.id)
      .concat(value);
  }
  if (action === "deleteRoutine")
    state.routines = state.routines.filter((r) => r.id !== value);
  if (action === "startRoutine" && !s) {
    const r = state.routines.find((r) => r.id === value);
    if (!r) return;
    const plan = r.steps.map((step) => ({ ...step })),
      left = plan[0].minutes * 60000;
    state.session = {
      promise: r.name,
      tags: tagsOf(r.name + " " + (r.tags || "")),
      subjectId: r.id,
      subjectName: r.name,
      plan,
      index: 0,
      spent: 0,
      start: now,
      since: now,
      until: now + left,
      left,
      mode: plan[0].type,
    };
  }
  if (s?.plan && ["pause", "resume", "break"].includes(action)) {
    if (action === "pause" && ["focus", "break"].includes(s.mode)) {
      s.left = remaining(s, now);
      if (s.mode === "focus") credit(s, now);
      s.mode = "paused";
    } else if (action === "resume" && s.mode === "paused") {
      s.mode = s.plan[s.index].type;
      s.since = now;
      s.until = now + s.left;
    }
    return;
  }
  if (action === "length" && !s && [10, 25, 45, 60].includes(value))
    state.length = value;
  if (action === "note") state.note = value.trim().slice(0, 500);
  if (action === "start" && !s && value.trim()) {
    const left = state.length * 60000;
    state.session = {
      promise: value.trim().slice(0, 160),
      start: now,
      since: now,
      until: now + left,
      left,
      spent: 0,
      mode: "focus",
    };
  }
  if (!s) return;
  if (action === "pause" && s.mode === "focus") {
    s.left = remaining(s, now);
    credit(s, now);
    s.mode = "paused";
  }
  if (action === "break" && ["paused", "check"].includes(s.mode)) {
    s.mode = "break";
    s.until = now + 300000;
  }
  if (action === "resume" && ["paused", "break", "check"].includes(s.mode)) {
    s.left = s.left || state.length * 60000;
    s.since = now;
    s.until = now + s.left;
    s.mode = "focus";
  }
  if (action === "finish") {
    const reason = typeof value === "object" ? (value.reason ?? "") : "";
    if (early(s) && !validReason(reason)) return;
    credit(s, now);
    const spent = s.spent;
    const note = (typeof value === "object" ? value.note : value)
      .trim()
      .slice(0, 500);
    state.history.unshift({
      promise: s.promise,
      subjectId: s.subjectId ?? null,
      subjectName: s.subjectName ?? null,
      spans: s.spans ?? [],
      parked: s.parked ?? [],
      tags: s.tags ?? tagsOf(s.promise),
      reason,
      completed: !early(s) || reason === "Finished early",
      byDay: s.byDay ?? {},
      start: s.start,
      end: s.finishedAt ?? now,
      spent,
      note,
    });
    if (note) state.note = note;
    state.session = null;
  }
}
