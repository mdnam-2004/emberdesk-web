export const initial = () => ({
  length: 25,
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
  if (s.mode === "focus") {
    s.spent += s.until - s.since;
    s.left = 0;
    s.mode = "check";
  } else s.mode = s.left ? "paused" : "check";
  return true;
}
export function change(state, action, value, now = Date.now()) {
  settle(state, now);
  const s = state.session;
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
    s.spent += Math.max(0, now - s.since);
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
    const spent =
      s.spent + (s.mode === "focus" ? Math.max(0, now - s.since) : 0);
    const note = value.trim().slice(0, 500);
    state.history.unshift({
      promise: s.promise,
      start: s.start,
      end: now,
      spent,
      note,
    });
    if (note) state.note = note;
    state.session = null;
  }
}
