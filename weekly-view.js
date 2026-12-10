import { weekRange, summarize, duration, dayKey } from "./weekly.js";
import { weeklyProjects } from "./attention.js";
import { weekExports } from "./reports.js";
import { t } from "./i18n.js";
export function setupWeekly(get) {
  const el = (id) => document.getElementById(id);
  let offset = 0,
    report = "",
    filename = "";
  const row = (tag, text) => {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
  };
  let exportData;
  function download(content, type, name) {
    const url = URL.createObjectURL(new Blob([content], { type })),
      a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  el("copyMd").onclick = async () => {
    const { markdown } = exportData();
    try {
      if (window.emberdesk) {
        if (!(await window.emberdesk.copyReport(markdown)))
          throw new Error("Clipboard unavailable");
      } else await navigator.clipboard.writeText(markdown);
      el("exportMessage").textContent = t("Copied.");
    } catch {
      download(markdown, "text/markdown", filename.replace(".txt", ".md"));
      el("exportMessage").textContent = t("Markdown downloaded.");
    }
  };
  el("saveCsv").onclick = () =>
    download(
      exportData().csv,
      "text/csv;charset=utf-8",
      filename.replace(".txt", ".csv"),
    );
  function render() {
    const state = get(),
      { first, last } = weekRange(Date.now(), offset);
    const rows = summarize(state.history, state.routines, first, last);
    const total = rows.reduce((sum, r) => sum + r.ms, 0),
      fmt = (ms) => duration(ms, state.language);
    const dates = new Intl.DateTimeFormat(state.language, {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).formatRange(first, last);
    exportData = () => weekExports(state, first, last, dates, t);
    el("exportMessage").textContent = "";
    const { projects, streaks } = weeklyProjects(state.history, first, last);
    const chart = el("tagChart");
    chart.replaceChildren();
    for (const [tag, ms] of projects) {
      const group = row("div", "");
      group.className = "subjectStat";
      group.append(row("span", (tag || t("Untagged")) + " · " + fmt(ms)));
      const bar = row("progress", "");
      bar.max = total;
      bar.value = ms;
      bar.ariaLabel = tag || t("Untagged");
      group.append(bar);
      chart.append(group);
    }
    if (!projects.length)
      chart.textContent = t("No saved focus time this week.");
    el("streaks").replaceChildren(
      ...streaks.map(([key, len]) => {
        const id = key.slice(8),
          name = key.startsWith("subject:")
            ? (state.routines.find((r) => r.id === id)?.name ??
              state.history.find((e) => e.subjectId === id)?.subjectName)
            : key;
        return row("p", name + " · " + len + " " + t("day(s)"));
      }),
    );
    if (!streaks.length)
      el("streaks").textContent = t("Complete a promise to start a streak.");
    el("weekLabel").textContent = dates;
    el("weekNext").disabled = offset >= 0;
    el("weekNow").disabled = offset === 0;
    el("weekTotal").textContent = fmt(total);
    el("weekRows").replaceChildren();
    report =
      t("Weekly study report") +
      " · " +
      dates +
      "\n" +
      t("Total focus") +
      ": " +
      fmt(total) +
      "\n";
    filename = "emberdesk-" + dayKey(first) + ".txt";
    for (const r of rows) {
      const name = r.id ? r.name : t("Unassigned"),
        box = row("div", "");
      box.className = "subjectStat";
      const caption = row("div", "");
      caption.append(row("strong", name), row("span", fmt(r.ms)));
      const track = row("progress", "");
      track.max = total;
      track.value = r.ms;
      track.ariaLabel = name;
      box.append(caption, track);
      el("weekRows").append(box);
      report += "\n" + name + " — " + fmt(r.ms);
    }
    if (!rows.length)
      el("weekRows").append(row("p", t("No saved focus time this week.")));
    el("shareWeek").disabled = !rows.length;
  }
  el("weekPrev").onclick = () => {
    offset--;
    render();
  };
  el("weekNext").onclick = () => {
    if (offset < 0) offset++;
    render();
  };
  el("weekNow").onclick = () => {
    offset = 0;
    render();
  };
  el("shareWeek").onclick = () => {
    const url = URL.createObjectURL(
        new Blob([report + "\n"], { type: "text/plain;charset=utf-8" }),
      ),
      a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return render;
}
