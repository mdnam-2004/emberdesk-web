import { initial, change, remaining, settle } from "./engine.js";
import { paint } from "./landscape.js";
const $ = (id) => document.getElementById(id);
const key = "emberdesk.workspace.v1";
const compact =
  new URLSearchParams(location.search).get("view") === "widget" &&
  !!window.emberdesk;
const read = () => JSON.parse(localStorage.getItem(key) || "null") || initial();
let state = read(),
  mode = "",
  toastTimer;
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
    if (action === "tick") {
      if (!settle(state, Date.now())) return;
    } else change(state, action, value);
    localStorage.setItem(key, JSON.stringify(state));
    render();
  };
  try {
    if (navigator.locks) await navigator.locks.request(key, apply);
    else apply();
  } catch {
    notice("Could not save changes. Check available device storage.");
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
  $("clock").textContent = time;
  if (compact) $("tinyTime").textContent = time;
  if (s && ["focus", "break"].includes(s.mode) && Date.now() >= s.until) {
    if (!compact && window.emberdesk) window.emberdesk.remind();
    modify("tick");
  }
}
function render() {
  const s = state.session;
  const labels = {
    focus: "In focus",
    paused: "Paused",
    break: "On a break",
    check: "Time to check in",
  };
  const action = s
    ? s.mode === "focus"
      ? "Pause"
      : "Resume focus"
    : "Set a promise";
  if (compact) {
    $("tinyPromise").textContent = s?.promise || "Ready for your next promise";
    $("tinyPhase").textContent = labels[s?.mode] || "Focus studio";
    $("tinyAction").textContent = s ? action : "Open studio";
    timer();
    return;
  }
  $("headline").textContent = s?.promise || "What will you show up for?";
  $("phase").textContent = (labels[s?.mode] || "Today’s promise").toUpperCase();
  $("primary").textContent = action;
  $("finish").hidden = !s;
  $("takeBreak").hidden = !s || !["paused", "check"].includes(s.mode);
  $("noteText").textContent =
    state.note || "Leave a few words about where to pick up next time.";
  $("editNote").textContent = state.note ? "Edit note ↗" : "Write a note ↗";
  $("presetLabel").hidden = !!s;
  $("preset").value = state.length;
  $("timerInfo").textContent = s
    ? s.mode === "check"
      ? "Continue, take a break, or finish this session."
      : labels[s.mode]
    : "Ready when you are.";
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
  $("location").textContent = {
    studio: "Focus studio",
    journal: "Session journal",
    activity: "Activity",
  }[page];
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
      element("h2", q ? "No matching sessions" : "Your first page is waiting."),
      element(
        "p",
        q
          ? "Try another word from your promise or note."
          : "Finish a focus session to see your promise, time and reflection here.",
      ),
    );
    list.append(card);
  }
  for (const e of matches) {
    const card = element("article", "");
    card.append(
      element(
        "small",
        new Date(e.end).toLocaleDateString("en", {
          month: "short",
          day: "numeric",
          year: "numeric",
        }) +
          " · " +
          Math.round(e.spent / 60000) +
          " min",
      ),
      element("h2", e.promise),
    );
    if (e.note) card.append(element("p", e.note));
    list.append(card);
  }
}
function activity() {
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
    Math.round(days.reduce((a, d) => a + d.minutes, 0)) + " min";
  const max = Math.max(1, ...days.map((d) => d.minutes));
  for (const d of days) {
    const bar = element("div", "");
    bar.className = "bar";
    const line = element("i", "");
    line.style.height = (d.minutes / max) * 110 + "px";
    bar.append(
      element("span", Math.round(d.minutes) + "m"),
      line,
      element("span", d.date.toLocaleDateString("en", { weekday: "short" })),
    );
    bars.append(bar);
  }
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
  $("modalTitle").textContent = settings[0];
  $("fieldLabel").textContent = settings[1];
  $("submit").textContent = settings[2];
  $("field").maxLength = type === "start" ? 160 : 500;
  $("field").required = type === "start";
  $("field").value = type === "note" ? state.note : "";
  $("dialog").showModal();
  $("field").focus();
}
function mainAction() {
  if (!state.session) {
    if (compact) window.emberdesk.open();
    else promptFor("start");
    return;
  }
  modify(state.session.mode === "focus" ? "pause" : "resume");
}
if (compact) {
  document.body.classList.add("compact");
  const panel = document.createElement("section");
  panel.id = "tiny";
  panel.innerHTML =
    '<div class="tinyTop"><img src="icon.svg" alt="" width="19"><small id="tinyPhase"></small><button id="expand" aria-label="Open studio">↗</button><button id="closeTiny" aria-label="Hide widget">×</button></div><strong id="tinyPromise"></strong><div class="tinyBottom"><span id="tinyTime"></span><button id="tinyAction"></button></div>';
  document.body.prepend(panel);
  $("expand").onclick = window.emberdesk.open;
  $("closeTiny").onclick = window.emberdesk.hide;
  $("tinyAction").onclick = mainAction;
} else {
  $("today").textContent = new Date().toLocaleDateString("en", {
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
    await modify(mode, $("field").value);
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
      .catch(() => notice("Offline mode is unavailable in this browser."));
}
window.addEventListener("storage", (e) => {
  if (e.key === key) {
    state = read();
    render();
  }
});
render();
setInterval(timer, 500);
