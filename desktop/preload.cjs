const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld(
  "emberdesk",
  Object.freeze({
    cue: (kind) => ipcRenderer.send("cue", kind),
    onCue: (fn) => ipcRenderer.on("play-cue", (_event, kind) => fn(kind)),
    only: () => ipcRenderer.send("only-widget"),
    pin: () => ipcRenderer.send("widget"),
    hide: () => ipcRenderer.send("hide-widget"),
    open: () => ipcRenderer.send("studio"),
    remind: (lang) => ipcRenderer.send("remind", lang),
  }),
);
