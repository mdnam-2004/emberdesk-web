const {
  app,
  BrowserWindow,
  ipcMain,
  screen,
  Notification,
} = require("electron");
const path = require("node:path");
// Keep the workspace directory used by releases before the portable packager.
if (!app.commandLine.hasSwitch("user-data-dir"))
  app.setPath("userData", path.join(app.getPath("appData"), "emberdesk-web"));
app.setAppUserModelId("io.github.mdnam2004.emberdesk");
let main, widget, native;
const entry = path.join(__dirname, "..", "index.html");
function createStudio() {
  main = makeWindow({
    title: "Emberdesk",
    width: 1200,
    height: 820,
    minWidth: 600,
    minHeight: 500,
  });

  widget?.setSkipTaskbar(true);
  const win = main;
  win.on("closed", () => {
    if (main === win) {
      main = null;
      app.quit();
    }
  });
  win.loadFile(entry);
}
function openStudio() {
  if (!main) createStudio();

  if (main.isMinimized()) main.restore();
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
      autoplayPolicy: "no-user-gesture-required",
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
  native?.widgetReady(widget);
  widget.once("ready-to-show", () => widget.showInactive());
  widget.on("closed", () => {
    widget = null;
  });
  widget.loadFile(entry, { query: { view: "widget" } });
}
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", () => {
    openStudio();
  });
  app.whenReady().then(() => {
    createStudio();
    native = require("./native.cjs").installNative({
      studio: () => main,
      widget: () => widget,
      openWidget,
    });
    ipcMain.on("cue", (e, kind) => {
      if (
        (e.sender === main?.webContents || e.sender === widget?.webContents) &&
        ["start", "end", "transition"].includes(kind)
      )
        (main ?? widget)?.webContents.send("play-cue", kind);
    });
    ipcMain.on("only-widget", (e) => {
      if (!main || e.sender !== main.webContents) return;
      const studio = main;
      openWidget();
      const releaseStudio = () => {
        if (main !== studio || !widget || widget.isDestroyed()) return;
        main = null;
        widget.setSkipTaskbar(false);
        native.progress();
        studio.destroy();
      };
      if (widget.webContents.isLoadingMainFrame())
        widget.webContents.once("did-finish-load", releaseStudio);
      else releaseStudio();
    });
    ipcMain.on("widget", (e) => {
      if (e.sender === main?.webContents) openWidget();
    });
    ipcMain.on("hide-widget", (e) => {
      if (widget && e.sender === widget.webContents) {
        if (!main) openStudio();
        widget.close();
      }
    });
    ipcMain.on("studio", (e) => {
      if (e.sender === main?.webContents || e.sender === widget?.webContents)
        openStudio();
    });
    ipcMain.on("remind", (e, lang) => {
      if (
        (e.sender === main?.webContents || e.sender === widget?.webContents) &&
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
  });
}
