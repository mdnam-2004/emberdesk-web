import { early, validReason } from "./attention.js";
import { setupWeekly } from "./weekly-view.js";
import { importClip } from "./custom-sounds.js";
import { unlockAudio, playCue, cueFor } from "./audio.js";
import { setLanguage, t, bindStatic, dailyQuote } from "./i18n.js";
import { setupRoutines } from "./routines.js";
import { initial, change, remaining, settle } from "./engine.js";
import { paint } from "./landscape.js";
const $ = (id) => document.getElementById(id);
const key = "emberdesk.workspace.v1";
const compact =
  new URLSearchParams(location.search).get("view") === "widget" &&
  !!window.emberdesk;
const read = () => ({
  ...initial(),
  language: navigator.language.startsWith("vi") ? "vi" : "en",
  ...JSON.parse(localStorage.getItem(key) || "null"),
});
let state = read(),
  mode = "",
  toastTimer;
const translateStatic = compact ? () => {} : bindStatic();
let renderRoutines = () => {},
  renderWeekly = () => {},
  renderSounds = () => {};
function notice(text) {
  $("status").textContent = text;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    $("status").textContent = "";
  }, 3500);
}
async function modify(action, value) {
  const apply = () => {
    state = read();
    const before = state.session ? { ...state.session } : null;
    if (action === "tick") {
      if (!settle(state, Date.now())) return;
      window.emberdesk?.remind(state.language);
    } else change(state, action, value);
    localStorage.setItem(key, JSON.stringify(state));
    const cue = cueFor(before, state.session);
    if (cue && state.sound) {
      if (window.emberdesk) window.emberdesk.cue(cue);
      else playCue(cue, state.tones);
    }
    render();
  };
  try {
    if (navigator.locks) await navigator.locks.request(key, apply);
    else apply();
  } catch {
    notice(t("Could not save changes. Check available device storage."));
    state = read();
    render();
  }
}
const element = (tag, text) => {
  const e = document.createElement(tag);
  e.textContent = text;
  return e;
};
const fmt = (ms) => {
  const seconds = Math.ceil(ms / 1000);
  return (
    String(Math.floor(seconds / 60)).padStart(2, "0") +
    ":" +
    String(seconds % 60).padStart(2, "0")
  );
};
function timer() {
  const s = state.session;
  const time = fmt(s ? remaining(s, Date.now()) : state.length * 60000);
  const counter = $(compact ? "tinyTime" : "clock");
  if (counter.textContent !== time) counter.textContent = time;
  if (s && ["focus", "break"].includes(s.mode) && Date.now() >= s.until) {
    modify("tick");
  }
}
function render() {
  schedule();
  const s = state.session;
  window.emberdesk?.model({
    mode: s?.mode ?? "",
    left: s?.left,
    until: s?.until,
    total: s?.plan
      ? s.plan[s.index].minutes * 60000
      : s?.mode === "break"
        ? 300000
        : state.length * 60000,
    language: state.language,
  });
  setLanguage(state.language);
  document.documentElement.lang = state.language;
  document.title = "Emberdesk · " + t("Focus studio");
  const labels = {
    done: "Routine complete",
    focus: "In focus",
    paused: "Paused",
    break: "On a break",
    check: "Time to check in",
  };
  const action = s?.plan
    ? s.mode === "done"
      ? "Save reflection"
      : s.mode === "paused"
        ? "Resume"
        : "Pause"
    : s
      ? s.mode === "focus"
        ? "Pause"
        : "Resume focus"
      : "Set a promise";
  const phase =
    s?.plan && s.mode !== "done"
      ? t(labels[s.mode]) + " · " + (s.index + 1) + "/" + s.plan.length
      : t(labels[s?.mode] || "Focus studio");
  if (compact) {
    $("parkBtn").hidden = s?.mode !== "focus";
    $("parkBtn").title = $("parkBtn").ariaLabel = t("Park a thought");
    $("ghostBtn").title = $("ghostBtn").ariaLabel = t(
      "Ghost timer · Ctrl+Alt+E to unlock",
    );
    $("parkField").placeholder = t("Park a thought");
    $("parkSend").textContent = t("Save");
    $("quote").textContent = dailyQuote();
    $("expand").ariaLabel = t("Open studio");
    $("closeTiny").ariaLabel = t("Hide widget");
    $("tinyPromise").textContent =
      s?.promise || t("Ready for your next promise");
    $("tinyPhase").textContent = phase;
    $("tinyAction").textContent = t(s ? action : "Open studio");
    timer();
    return;
  }
  translateStatic();
  const pending = state.idleQueue?.[0];
  $("idleReview").hidden = !pending;
  if (pending)
    $("awayText").textContent =
      t("Time away") +
      ": " +
      Math.round((pending.to - pending.from) / 60000) +
      " " +
      t("min") +
      " · " +
      t("Focus time to subtract") +
      ": " +
      Math.round(pending.ms / 60000) +
      " " +
      t("min");
  const parked = s?.parked ?? (!s ? state.history[0]?.parked : []) ?? [];
  $("parking").hidden = !s && !parked.length;
  $("studioPark").hidden = s?.mode !== "focus";
  $("parkedList").replaceChildren(
    ...(s?.mode === "focus" || s?.mode === "paused"
      ? []
      : parked.map((x) => element("li", x))),
  );

  if ($("shortcutInfo")?.dataset.available)
    $("shortcutInfo").textContent = t(
      $("shortcutInfo").dataset.available === "true"
        ? "Ctrl+Alt+E recalls the widget and unlocks ghost mode."
        : "Ctrl+Alt+E is in use. Open the widget from the studio.",
    );
  $("soundEnabled").checked = state.sound;
  $("language").value = state.language;
  $("today").textContent = new Date().toLocaleDateString(state.language, {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
  $("takeBreak").textContent = t("Take 5 min");
  document.querySelector(".pin").textContent = t(
    window.emberdesk ? "↗  Float widget" : "Get desktop widget ↗",
  );
  for (const o of $("preset").options) o.textContent = o.value + " " + t("min");
  renderRoutines();
  renderSounds();
  if (window.emberdesk) $("widgetOnly").textContent = t("Widget only");
  $("headline").textContent = s?.promise || t("What will you show up for?");
  $("phase").textContent = (s ? phase : t("Today’s promise")).toLocaleUpperCase(
    state.language,
  );
  $("primary").textContent = t(action);
  $("finish").hidden = !s || s.mode === "done";
  $("takeBreak").hidden =
    !s || !!s.plan || !["paused", "check"].includes(s.mode);
  $("noteText").textContent =
    state.note || t("Leave a few words about where to pick up next time.");
  $("editNote").textContent = state.note
    ? t("Edit note ↗")
    : t("Write a note ↗");
  $("presetLabel").hidden = !!s;
  $("preset").value = state.length;
  $("timerInfo").textContent = s
    ? s.mode === "done"
      ? t("Routine finished. Save a reflection when you are ready.")
      : s.mode === "check"
        ? t("Continue, take a break, or finish this session.")
        : phase
    : t("Ready when you are.");
  timer();
  route();
}
function route() {
  const page = ["journal", "activity"].includes(location.hash.slice(1))
    ? location.hash.slice(1)
    : "studio";
  for (const id of ["studio", "journal", "activity"])
    $(id).hidden = id !== page;
  document.querySelectorAll("nav a").forEach((a) => {
    if (a.hash === "#" + page) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  $("location").textContent = t(
    {
      studio: "Focus studio",
      journal: "Session journal",
      activity: "Activity",
    }[page],
  );
  if (page === "journal") journal();
  if (page === "activity") activity();
  if (page === "studio") paint($("landscape"));
}
function journal() {
  const list = $("entries"),
    q = $("search").value.trim().toLowerCase();
  list.replaceChildren();
  const matches = state.history.filter((e) =>
    (e.promise + " " + e.note).toLowerCase().includes(q),
  );
  if (!matches.length) {
    const card = element("article", "");
    card.append(
      element(
        "h2",
        q ? t("No matching sessions") : t("Your first page is waiting."),
      ),
      element(
        "p",
        q
          ? t("Try another word from your promise or note.")
          : t(
              "Finish a focus session to see your promise, time and reflection here.",
            ),
      ),
    );
    list.append(card);
  }
  for (const e of matches) {
    const card = element("article", "");
    card.append(
      element(
        "small",
        new Date(e.end).toLocaleDateString(state.language, {
          month: "short",
          day: "numeric",
          year: "numeric",
        }) +
          " · " +
          Math.round(e.spent / 60000) +
          " " +
          t("min"),
      ),
      element("h2", e.promise),
    );
    if (state.routines.length || e.subjectId) {
      const label = element("label", t("Subject"));
      const selector = document.createElement("select");
      selector.add(new Option(t("Unassigned"), ""));
      for (const r of state.routines) selector.add(new Option(r.name, r.id));
      if (e.subjectId && !state.routines.some((r) => r.id === e.subjectId))
        selector.add(new Option(e.subjectName, e.subjectId));
      selector.value = e.subjectId ?? "";
      selector.onchange = () =>
        modify("assignSubject", {
          start: e.start,
          end: e.end,
          promise: e.promise,
          id: selector.value,
        });
      label.append(selector);
      card.append(label);
    }
    if (e.tags?.length) card.append(element("p", e.tags.join(" ")));
    if (e.reason) card.append(element("p", t(e.reason)));
    if (e.parked?.length) {
      const details = element("details", "");
      details.append(element("summary", t("Parked thoughts")));
      for (const item of e.parked) details.append(element("p", item));
      card.append(details);
    }
    if (e.note) card.append(element("p", e.note));
    list.append(card);
  }
}
function activity() {
  renderWeekly();
  const bars = $("bars");
  bars.replaceChildren();
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - 6 + i);
    return { date, minutes: 0, count: 0 };
  });
  for (const e of state.history) {
    const day = days.find(
      (d) => d.date.toDateString() === new Date(e.end).toDateString(),
    );
    if (day) {
      day.minutes += e.spent / 60000;
      day.count++;
    }
  }
  $("count").textContent = days.reduce((a, d) => a + d.count, 0);
  $("minutes").textContent =
    Math.round(days.reduce((a, d) => a + d.minutes, 0)) + " " + t("min");
  const max = Math.max(1, ...days.map((d) => d.minutes));
  for (const d of days) {
    const bar = element("div", "");
    bar.className = "bar";
    const line = element("i", "");
    line.style.height = (d.minutes / max) * 110 + "px";
    bar.append(
      element("span", Math.round(d.minutes) + " " + t("min")),
      line,
      element(
        "span",
        d.date.toLocaleDateString(state.language, { weekday: "short" }),
      ),
    );
    bars.append(bar);
  }
}
function setupSoundSettings() {
  const updates = [];
  for (const slot of ["start", "end"]) {
    const label = element("label", ""),
      title = element("span", ""),
      select = element("select", "");
    select.id = slot + "Tone";
    label.append(title, select);
    const listen = element("button", ""),
      upload = element("button", ""),
      input = element("input", "");
    input.type = "file";
    input.accept = "audio/*";
    input.hidden = true;
    input.id = slot + "File";
    const box = element("div", "");
    box.className = "toneRow";
    box.append(label, listen, upload, input);
    $("toneChoices").append(box);
    listen.onclick = () => playCue(slot, state.tones);
    upload.onclick = () => input.click();
    select.onchange = () => modify("tone", { slot, tone: select.value });
    input.onchange = async () => {
      const file = input.files[0];
      if (!file) return;
      try {
        await importClip(slot, file);
        await modify("tone", { slot, tone: "custom", file: file.name });
      } catch {
        notice(t("Use a playable audio file up to 5 MB."));
      } finally {
        input.value = "";
      }
    };
    updates.push(() => {
      title.textContent = t(slot === "start" ? "Start sound" : "Finish sound");
      select.replaceChildren();
      for (const [v, k] of [
        ["classic", "Classic"],
        ["bell", "Bell"],
        ["wood", "Wood"],
        ["soft", "Soft"],
      ])
        select.add(new Option(t(k), v));
      if (state.clipNames?.[slot])
        select.add(new Option(state.clipNames[slot], "custom"));
      select.value = state.tones?.[slot] ?? "classic";
      listen.textContent = t("Listen");
      upload.textContent = t("Choose audio file");
    });
  }
  return () => updates.forEach((update) => update());
}
function promptFor(type) {
  mode = type;
  const settings = {
    start: [
      "Set a promise",
      "What is one thing you want to do?",
      "Start focusing",
    ],
    finish: [
      "Close this session",
      "Where should your next session begin? (optional)",
      "Save session",
    ],
    note: [
      "Note to my next self",
      "What would you like to remember?",
      "Save note",
    ],
  }[type];
  $("modalTitle").textContent = t(settings[0]);
  $("fieldLabel").textContent = t(settings[1]);
  $("submit").textContent = t(settings[2]);
  $("field").maxLength = type === "start" ? 160 : 500;
  $("field").required = type === "start";
  $("field").value = type === "note" ? state.note : "";
  $("earlyFinish").hidden = type !== "finish" || !early(state.session);
  $("tagHint").hidden = type !== "start";
  $("reason").value = "";
  $("customReason").value = "";
  $("customReason").hidden = true;
  $("reasonWarning").textContent = "";
  $("dialog").showModal();
  $("field").focus();
}
function mainAction() {
  if (!state.session) {
    if (compact) window.emberdesk.open();
    else promptFor("start");
    return;
  }
  if (state.session.mode === "done") {
    if (compact) window.emberdesk.open();
    else promptFor("finish");
    return;
  }
  modify(
    state.session.mode === "focus" ||
      (state.session.plan && state.session.mode === "break")
      ? "pause"
      : "resume",
  );
}
if (window.emberdesk)
  window.addEventListener("online", window.emberdesk.online);
window.emberdesk?.onIdle(async (range) => {
  await modify("idleRange", range);
  if (state.idleQueue?.length) {
    window.emberdesk.open();
    if (!compact) {
      location.hash = "studio";
      $("idleReview").scrollIntoView({ block: "center" });
    }
  }
});
window.emberdesk?.onCue((kind) => playCue(kind, read().tones));
if (compact) {
  document.body.classList.add("compact");
  const panel = document.createElement("section");
  panel.id = "tiny";
  panel.innerHTML =
    '<div class="tinyTop"><img src="icon.svg" alt="" width="19"><small id="tinyPhase"></small><button id="parkBtn">＋</button><button id="ghostBtn">◇</button><button id="expand" aria-label="Open studio">↗</button><button id="closeTiny" aria-label="Hide widget">×</button></div><strong id="tinyPromise"></strong><div id="quote"></div><div class="tinyBottom"><span id="tinyTime"></span><button id="tinyAction"></button></div>';
  document.body.replaceChildren(panel, $("status"));
  const park = element("form", "");
  park.id = "tinyPark";
  park.hidden = true;
  park.innerHTML =
    '<input id="parkField" maxlength="240" required><button id="parkSend"></button><button type="button" id="parkCancel">×</button>';
  panel.append(park);
  let parkedSession;
  $("parkBtn").onclick = () => {
    parkedSession = state.session?.start;
    park.hidden = false;
    $("parkField").focus();
  };
  $("parkCancel").onclick = () => (park.hidden = true);
  park.onsubmit = async (e) => {
    e.preventDefault();
    await modify("park", { start: parkedSession, text: $("parkField").value });
    park.reset();
    park.hidden = true;
  };
  $("ghostBtn").onclick = window.emberdesk.ghost;
  window.emberdesk
    .status()
    .then((s) => ($("ghostBtn").disabled = !s?.registered));
  window.emberdesk.onRecall(() => {
    panel.animate(
      [
        { boxShadow: "inset 0 0 0 4px #ffce7b" },
        { boxShadow: "inset 0 0 0 0 transparent" },
      ],
      { duration: 900, iterations: 2 },
    );
  });
  $("expand").onclick = window.emberdesk.open;
  $("closeTiny").onclick = window.emberdesk.hide;
  $("tinyAction").onclick = mainAction;
} else {
  $("today").textContent = new Date().toLocaleDateString(state.language, {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
  const rest = element("button", "Take 5 min");
  rest.id = "takeBreak";
  rest.onclick = () => modify("break");
  $("finish").after(rest);
  const pin = element(
    window.emberdesk ? "button" : "a",
    window.emberdesk ? "↗  Float widget" : "Get desktop widget ↗",
  );
  pin.className = "pin";
  if (window.emberdesk) pin.onclick = window.emberdesk.pin;
  else pin.href = "https://github.com/mdnam-2004/emberdesk-web/releases/latest";
  $("presetLabel").after(pin);
  window.addEventListener("pointerdown", unlockAudio, { once: true });
  window.addEventListener("keydown", unlockAudio, { once: true });
  renderWeekly = setupWeekly(() => state);
  if (window.emberdesk) {
    const only = element("button", "Widget only");
    only.id = "widgetOnly";
    only.className = "pin";
    only.onclick = window.emberdesk.only;
    pin.after(only);
  }
  if (window.emberdesk) {
    const shortcutInfo = element("p", "");
    shortcutInfo.id = "shortcutInfo";
    $("widgetOnly").after(shortcutInfo);
    window.emberdesk.status().then((info) => {
      shortcutInfo.dataset.available = String(!!info?.registered);
      shortcutInfo.textContent = t(
        info?.registered
          ? "Ctrl+Alt+E recalls the widget and unlocks ghost mode."
          : "Ctrl+Alt+E is in use. Open the widget from the studio.",
      );
      if (info?.update) $("releaseDot").hidden = false;
    });
    window.emberdesk.onRelease(() => ($("releaseDot").hidden = false));
    $("releaseDot").onclick = window.emberdesk.release;
  }
  $("reason").onchange = () => {
    $("customReason").hidden = $("reason").value !== "other";
  };
  $("studioPark").onsubmit = async (e) => {
    e.preventDefault();
    const input = e.target.querySelector("input");
    await modify("park", { start: state.session?.start, text: input.value });
    input.value = "";
  };
  for (const [id, deduct] of [
    ["keep", false],
    ["subtract", true],
  ])
    $(id).onclick = () =>
      modify("idleChoice", { from: state.idleQueue?.[0]?.from, deduct });
  renderSounds = setupSoundSettings();

  $("previewSound").onclick = () => playCue("transition", state.tones);
  $("soundEnabled").onchange = (e) => modify("sound", e.target.checked);
  renderRoutines = setupRoutines(() => state, modify);
  $("language").onchange = (e) => modify("language", e.target.value);
  $("primary").onclick = mainAction;
  $("finish").onclick = () => promptFor("finish");
  $("editNote").onclick = () => promptFor("note");
  $("cancel").onclick = () => $("dialog").close();
  $("preset").onchange = (e) => modify("length", Number(e.target.value));
  $("form").onsubmit = async (e) => {
    e.preventDefault();
    if (mode === "start" && !$("field").value.trim()) {
      $("field").focus();
      return;
    }
    let value = $("field").value;
    if (mode === "finish") {
      const reason =
        $("reason").value === "other"
          ? $("customReason").value.trim()
          : $("reason").value;
      if (early(state.session) && !validReason(reason)) {
        $("reasonWarning").textContent = t(
          "Choose a reason or write at least five words.",
        );
        return;
      }
      value = { reason, note: value };
    }
    await modify(mode, value);
    $("dialog").close();
    if (mode === "start" && state.session && window.emberdesk)
      window.emberdesk.pin();
  };
  $("search").oninput = journal;
  $("export").onclick = () => {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(state.history, null, 2)], {
        type: "application/json",
      }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "emberdesk-journal.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };
  window.addEventListener("hashchange", route);
  new ResizeObserver(() => {
    if (!$("studio").hidden) paint($("landscape"));
  }).observe($("landscape").parentElement);
  if (location.protocol !== "file:" && "serviceWorker" in navigator)
    navigator.serviceWorker
      .register("./sw.js")
      .catch(() => notice(t("Offline mode is unavailable in this browser.")));
}
window.addEventListener("storage", (e) => {
  if (e.key === key) {
    state = read();
    render();
  }
});
let tickHandle;
render();
function schedule() {
  clearTimeout(tickHandle);
  if (!["focus", "break"].includes(state.session?.mode)) return;
  const left = state.session.until - Date.now();
  tickHandle = setTimeout(
    () => {
      timer();
      schedule();
    },
    left <= 0 ? 250 : Math.min(1000, left),
  );
}
schedule();
