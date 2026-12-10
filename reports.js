import { dayKey, summarize, duration } from "./weekly.js";
import { csvCell } from "./attention.js";
function markdown(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/[\\*_`[\]#|]/g, "\\$&")
    .replace(/\s*\n\s*/g, " ");
}
export function weekExports(state, first, last, dates, t) {
  const low = dayKey(first),
    high = dayKey(last);
  const csv = [
    [
      "subject",
      "promise",
      "tags",
      "focus_minutes_in_week",
      "finish_date",
      "outcome",
      "reason",
      "reflection",
    ],
  ];
  const md = ["# " + t("Weekly study report") + " · " + dates, ""];
  const groups = summarize(state.history, state.routines, first, last);
  for (const g of groups)
    md.push(
      "- " +
        markdown(g.id ? g.name : t("Unassigned")) +
        " — " +
        duration(g.ms, state.language),
    );
  md.push("", "## " + t("Promises and reflections"), "");
  for (const e of state.history) {
    const day = dayKey(new Date(e.end)),
      ended = day >= low && day <= high;
    const group = summarize([e], state.routines, first, last)[0];
    if (!group && !ended) continue;
    const outcome =
      e.completed === true
        ? "Completed"
        : e.completed === false
          ? "Stopped early"
          : "Recorded";
    const tags = e.tags || [];
    csv.push([
      group?.name || e.subjectName || "",
      e.promise,
      tags.join(" "),
      ((group?.ms || 0) / 60000).toFixed(2),
      day,
      outcome,
      e.reason || "",
      e.note || "",
    ]);
    if (ended) {
      md.push("- **" + markdown(e.promise) + "** · " + t(outcome));
      if (e.note) md.push("  - " + markdown(e.note));
    }
  }
  return {
    markdown: md.join("\n"),
    csv: "\ufeff" + csv.map((row) => row.map(csvCell).join(",")).join("\r\n"),
  };
}
