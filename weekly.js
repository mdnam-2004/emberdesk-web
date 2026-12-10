export function dayKey(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
  ].join("-");
}
export function weekRange(anchor, offset = 0) {
  const first = new Date(anchor);
  first.setHours(0, 0, 0, 0);
  first.setDate(first.getDate() - ((first.getDay() + 6) % 7) + offset * 7);
  const last = new Date(first);
  last.setDate(last.getDate() + 6);
  return { first, last };
}
// Store only one total per local study day, even after repeated pauses.
export function credit(session, until) {
  if (session.mode !== "focus" || until <= session.since) return;
  session.spans ??= [];
  const last = session.spans.at(-1);
  if (last?.[1] === session.since) last[1] = until;
  else session.spans.push([session.since, until]);
  session.spent += until - session.since;
  session.byDay ??= {};
  for (let from = session.since; from < until;) {
    const date = new Date(from),
      key = dayKey(date);
    date.setHours(24, 0, 0, 0);
    const next = Math.min(until, date.getTime());
    session.byDay[key] = (session.byDay[key] || 0) + next - from;
    from = next;
  }
}
export function summarize(history, routines, first, last) {
  const groups = new Map(),
    names = new Map(routines.map((r) => [r.id, r.name]));
  const low = dayKey(first),
    high = dayKey(last);
  for (const e of history) {
    const days = e.byDay || {};
    let recorded = 0,
      spent = 0;
    for (const [day, ms] of Object.entries(days)) {
      recorded += ms;
      if (day >= low && day <= high) spent += ms;
    }
    const endDay = dayKey(new Date(e.end));
    if (endDay >= low && endDay <= high)
      spent += Math.max(0, e.spent - recorded);
    if (!spent) continue;
    const id = e.subjectId ?? null;
    const row = groups.get(id) ?? {
      id,
      name: names.get(id) ?? e.subjectName ?? "",
      ms: 0,
      count: 0,
    };
    row.ms += spent;
    row.count++;
    groups.set(id, row);
  }
  return [...groups.values()].sort((a, b) => b.ms - a.ms);
}
export function duration(ms, lang) {
  const minutes = Math.round(ms / 60000),
    hours = Math.floor(minutes / 60);
  if (!minutes && ms > 0) return lang === "vi" ? "<1 phút" : "<1 min";
  return [
    hours ? hours + (lang === "vi" ? " giờ" : " h") : "",
    minutes % 60 || !hours
      ? (minutes % 60) + (lang === "vi" ? " phút" : " min")
      : "",
  ]
    .filter(Boolean)
    .join(" ");
}
