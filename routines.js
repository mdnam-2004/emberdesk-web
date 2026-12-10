import { t } from "./i18n.js";
const el = (id) => document.getElementById(id);
export function setupRoutines(getState, modify) {
  const editor = el("routineDialog"),
    rows = el("steps"),
    select = el("subjectSelect");
  let editing = null;
  const choose = () => getState().routines.find((r) => r.id === select.value);
  function row(step = { type: "focus", minutes: 25 }) {
    const item = document.createElement("div");
    item.className = "stepRow";
    const kind = document.createElement("select");
    kind.setAttribute("aria-label", t("Step type"));
    for (const [value, label] of [
      ["focus", "Focus"],
      ["break", "Break"],
    ])
      kind.add(new Option(t(label), value));
    kind.value = step.type;
    const duration = document.createElement("input");
    Object.assign(duration, {
      type: "number",
      min: "1",
      max: "240",
      required: true,
      value: step.minutes,
    });
    duration.setAttribute("aria-label", t("Minutes"));
    item.append(kind, duration);
    for (const [label, glyph, act] of [
      [
        "Move up",
        "↑",
        () => {
          if (item.previousElementSibling)
            rows.insertBefore(item, item.previousElementSibling);
        },
      ],
      [
        "Move down",
        "↓",
        () => {
          if (item.nextElementSibling)
            rows.insertBefore(item.nextElementSibling, item);
        },
      ],
      ["Remove", "×", () => item.remove()],
    ]) {
      const b = document.createElement("button");
      b.type = "button";
      b.title = b.ariaLabel = t(label);
      b.textContent = glyph;
      b.onclick = act;
      item.append(b);
    }
    rows.append(item);
  }
  function edit(r) {
    editing = r?.id ?? null;
    el("subjectName").value = r?.name ?? "";
    el("routineTags").value = r?.tags || "";
    rows.replaceChildren();
    for (const step of r?.steps ?? [
      { type: "focus", minutes: 25 },
      { type: "break", minutes: 5 },
      { type: "focus", minutes: 25 },
    ])
      row(step);
    el("routineWarning").textContent = "";
    el("deleteRoutine").hidden = !r;
    editor.showModal();
    el("subjectName").focus();
  }
  function render() {
    const current = select.value;
    select.replaceChildren(new Option(t("Choose a subject"), ""));
    for (const r of getState().routines) select.add(new Option(r.name, r.id));
    select.value = current;
    if (select.selectedIndex < 0) select.selectedIndex = 0;
    const r = choose();
    el("sequence").textContent = r
      ? r.steps
          .map(
            (s) =>
              t(s.type === "focus" ? "Focus" : "Break") +
              " " +
              s.minutes +
              " " +
              t("min"),
          )
          .join(" → ")
      : t("Choose a subject to preview its timers.");
    el("editRoutine").hidden = !r;
    el("startRoutine").disabled = !r || !!getState().session;
  }
  select.onchange = render;
  el("newRoutine").onclick = () => edit(null);
  el("editRoutine").onclick = () => edit(choose());
  el("addStep").onclick = () => row();
  el("dismissRoutine").onclick = () => editor.close();
  el("routineForm").onsubmit = async (event) => {
    event.preventDefault();
    const name = el("subjectName").value.trim();
    const steps = Array.from(rows.children, (item) => ({
      type: item.querySelector("select").value,
      minutes: Number(item.querySelector("input").value),
    }));
    if (!name) {
      el("subjectName").focus();
      return;
    }
    if (!steps.some((s) => s.type === "focus")) {
      el("routineWarning").textContent = t("Save at least one focus step.");
      return;
    }
    const id = editing ?? crypto.randomUUID();
    await modify("saveRoutine", {
      id,
      name,
      steps,
      tags: el("routineTags").value.trim(),
    });
    select.value = id;
    render();
    editor.close();
  };
  el("deleteRoutine").onclick = async () => {
    if (confirm(t("Delete this routine?"))) {
      await modify("deleteRoutine", editing);
      editor.close();
    }
  };
  el("startRoutine").onclick = async () => {
    if (!choose()) return;
    await modify("startRoutine", select.value);
    if (getState().session) window.emberdesk?.pin();
  };
  return render;
}
