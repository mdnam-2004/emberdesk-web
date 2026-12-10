const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld(
  "emberdesk",
  Object.freeze({
    copyReport: (text) => ipcRenderer.invoke("copy-report", text),
    status: () => ipcRenderer.invoke("native-status"),
    ghost: () => ipcRenderer.send("ghost"),
    model: (data) => ipcRenderer.send("focus-model", data),
    online: () => ipcRenderer.send("connectivity"),
    release: () => ipcRenderer.send("open-release"),
    onRelease: (fn) => ipcRenderer.on("new-release", () => fn()),
    onRecall: (fn) => ipcRenderer.on("recall", () => fn()),
    onIdle: (fn) => ipcRenderer.on("idle-range", (_e, range) => fn(range)),
    cue: (kind) => ipcRenderer.send("cue", kind),
    onCue: (fn) => ipcRenderer.on("play-cue", (_event, kind) => fn(kind)),
    only: () => ipcRenderer.send("only-widget"),
    pin: () => ipcRenderer.send("widget"),
    hide: () => ipcRenderer.send("hide-widget"),
    open: () => ipcRenderer.send("studio"),
    remind: (lang) => ipcRenderer.send("remind", lang),
  }),
);
