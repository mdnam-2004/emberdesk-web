import { weekRange, summarize, duration, dayKey } from "./weekly.js";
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
