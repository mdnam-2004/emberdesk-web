const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld(
  "emberdesk",
  Object.freeze({
    pin: () => ipcRenderer.send("widget"),
    hide: () => ipcRenderer.send("hide-widget"),
    open: () => ipcRenderer.send("studio"),
    remind: () => ipcRenderer.send("remind"),
  }),
);
