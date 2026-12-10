const {
  app,
  BrowserWindow,
  ipcMain,
  screen,
  Notification,
} = require("electron");
const path = require("node:path");
let main, widget;
const entry = path.join(__dirname, "..", "index.html");
function openStudio() {
  main.show();
  main.focus();
}
function makeWindow(options) {
  const win = new BrowserWindow({
    ...options,
    backgroundColor: "#f7f5ed",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      backgroundThrottling: false,
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  win.removeMenu();
  win.webContents.on("will-navigate", (event) => event.preventDefault());
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  return win;
}
function openWidget() {
  if (widget) {
    widget.showInactive();
    return;
  }
  const area = screen.getDisplayMatching(main.getBounds()).workArea;
  widget = makeWindow({
    title: "Emberdesk · Floating focus",
    width: 328,
    minWidth: 100,
    minHeight: 48,
    height: 158,
    x: area.x + area.width - 344,
    y: area.y + area.height - 174,
    frame: false,
    resizable: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    show: false,
  });
  widget.once("ready-to-show", () => widget.showInactive());
  widget.on("closed", () => {
    widget = null;
  });
  widget.loadFile(entry, { query: { view: "widget" } });
}
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", () => {
    if (main) openStudio();
  });
  app.whenReady().then(() => {
    main = makeWindow({
      title: "Emberdesk",
      width: 1200,
      height: 820,
      minWidth: 600,
      minHeight: 500,
    });
    ipcMain.on("cue", (e, kind) => {
      if (
        (e.sender === main.webContents || e.sender === widget?.webContents) &&
        ["start", "end", "transition"].includes(kind)
      )
        main.webContents.send("play-cue", kind);
    });
    ipcMain.on("widget", (e) => {
      if (e.sender === main.webContents) openWidget();
    });
    ipcMain.on("hide-widget", (e) => {
      if (widget && e.sender === widget.webContents) widget.close();
    });
    ipcMain.on("studio", (e) => {
      if (widget && e.sender === widget.webContents) openStudio();
    });
    ipcMain.on("remind", (e, lang) => {
      if (
        (e.sender === main.webContents || e.sender === widget?.webContents) &&
        Notification.isSupported()
      ) {
        const n = new Notification({
          title: "Emberdesk",
          body:
            lang === "vi"
              ? "Đồng hồ đã hết giờ. Hãy xem lại phiên của bạn."
              : "Your timer reached a transition. Check your session.",
        });
        n.on("click", openStudio);
        n.show();
      }
    });
    main.on("closed", () => app.quit());
    main.loadFile(entry);
  });
}
