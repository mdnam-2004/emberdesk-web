import { dayKey } from "./weekly.js";

export const tagsOf = (text) => [
  ...new Set(
    (text.normalize("NFC").match(/#[\p{L}\p{M}\p{N}_-]+/gu) || []).map((v) =>
      v.toLowerCase(),
    ),
  ),
];
export const early = (s) =>
  !!s &&
  !["check", "done"].includes(s.mode) &&
  !(s.mode === "paused" && !s.left);
export const reasons = ["Finished early", "Interrupted", "Lost focus"];
export function validReason(text) {
  return (
    reasons.includes(text) ||
    text.trim().split(/\s+/u).filter(Boolean).length >= 5
  );
}

function overlap(entry, from, to) {
  return (entry.spans || []).reduce(
    (sum, [a, b]) => sum + Math.max(0, Math.min(to, b) - Math.max(from, a)),
    0,
  );
}
function items(state, from) {
  return [
    ...(state.session ? [state.session] : []),
    ...state.history.filter((e) => e.end >= from),
  ];
}
export function idleAction(state, action, value, now, credit) {
  if (action !== "idleRange" && action !== "idleChoice") return;
  const current = state.session;
  if (current?.mode === "focus") {
    credit(current, now);
    current.since = now;
  }
  const queue = (state.idleQueue ??= []);
  if (action === "idleRange") {
    const { from, to } = value;
    if (
      !(Number.isFinite(from) && Number.isFinite(to) && to > from) ||
      queue.some((q) => q.from === from)
    )
      return;
    const ms = items(state, from).reduce((n, e) => n + overlap(e, from, to), 0);
    if (ms > 0) queue.push({ from, to, ms });
    return;
  }
  const index = queue.findIndex((q) => q.from === value.from);
  if (index < 0) return;
  const [{ from, to }] = queue.splice(index, 1);
  if (!value.deduct) return;
  for (const e of items(state, from)) {
    const kept = [];
    for (const [a, b] of e.spans || []) {
      let lo = Math.max(from, a);
      const hi = Math.min(to, b);
      if (lo >= hi) {
        kept.push([a, b]);
        continue;
      }
      if (a < lo) kept.push([a, lo]);
      if (hi < b) kept.push([hi, b]);
      e.spent -= hi - lo;
      while (lo < hi) {
        const date = new Date(lo),
          key = dayKey(date);
        date.setHours(24, 0, 0, 0);
        const next = Math.min(hi, date.getTime());
        e.byDay[key] -= next - lo;
        lo = next;
      }
    }
    e.spans = kept;
  }
}
export function weeklyProjects(history, first, last) {
  const low = dayKey(first),
    high = dayKey(last);
  const projects = new Map(),
    streaks = new Map();
  for (const e of history) {
    const tags = e.tags ?? tagsOf(e.promise),
      end = dayKey(new Date(e.end));
    const byDay = e.byDay ?? {};
    let recorded = 0,
      ms = 0;
    for (const [day, n] of Object.entries(byDay)) {
      recorded += n;
      if (day >= low && day <= high) ms += n;
    }
    if (end >= low && end <= high) ms += Math.max(0, e.spent - recorded);
    const groups = tags.length ? tags : [""];
    for (const tag of groups)
      if (ms) projects.set(tag, (projects.get(tag) || 0) + ms / groups.length);
    if (e.completed === true && end >= low && end <= high) {
      for (const group of new Set([
        ...(e.subjectId ? ["subject:" + e.subjectId] : []),
        ...tags,
      ])) {
        const days = streaks.get(group) ?? new Set();
        days.add(end);
        streaks.set(group, days);
      }
    }
  }
  const longest = (days) => {
    let best = 0,
      run = 0;
    for (
      const date = new Date(first);
      date <= last;
      date.setDate(date.getDate() + 1)
    ) {
      run = days.has(dayKey(date)) ? run + 1 : 0;
      best = Math.max(best, run);
    }
    return best;
  };
  return {
    projects: [...projects].sort((a, b) => b[1] - a[1]),
    streaks: [...streaks]
      .map(([name, days]) => [name, longest(days)])
      .sort((a, b) => b[1] - a[1]),
  };
}
export function csvCell(v) {
  let s = String(v ?? "");
  if (/^[\s]*[=+@-]|^[\t\r\n]/.test(s)) s = "'" + s;
  return '"' + s.replaceAll('"', '""') + '"';
}
