const {
  app,
  ipcMain,
  globalShortcut,
  powerMonitor,
  nativeImage,
  net,
  shell,
} = require("electron");
const releasePage =
  "https://github.com/mdnam-2004/emberdesk-web/releases/latest";
const shortcut = "Control+Alt+E";
function badge(color) {
  const data = Buffer.alloc(16 * 16 * 4);
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++)
      if ((x - 7.5) ** 2 + (y - 7.5) ** 2 < 52) {
        const i = (y * 16 + x) * 4;
        data[i] = color[2];
        data[i + 1] = color[1];
        data[i + 2] = color[0];
        data[i + 3] = 255;
      }
  return nativeImage.createFromBitmap(data, { width: 16, height: 16 });
}
function installNative({ studio, widget, openWidget }) {
  const owner = () => studio() ?? widget();
  const known = (e) =>
    [studio()?.webContents, widget()?.webContents].includes(e.sender);
  let ghost = false,
    away = null,
    model = {},
    lastBadge = "";
  const icons = {
    focus: badge([80, 174, 110]),
    break: badge([67, 151, 216]),
    paused: badge([166, 164, 151]),
    check: badge([244, 165, 55]),
    done: badge([244, 165, 55]),
  };
  function setGhost(value) {
    ghost = value;
    const w = widget();
    if (w && !w.isDestroyed()) w.setIgnoreMouseEvents(value, { forward: true });
  }
  function recall() {
    openWidget();
    const w = widget();
    setGhost(false);
    if (!w) return;
    const [width, height] = w.getSize();
    if (width < 280 || height < 140) w.setSize(328, 158);
    const bounds = w.getBounds(),
      area = require("electron").screen.getDisplayMatching(bounds).workArea;
    w.setPosition(
      Math.max(area.x, Math.min(bounds.x, area.x + area.width - bounds.width)),
      Math.max(
        area.y,
        Math.min(bounds.y, area.y + area.height - bounds.height),
      ),
    );
    w.show();
    w.moveTop();
    const flash = () => w.webContents.send("recall");
    if (w.webContents.isLoadingMainFrame())
      w.webContents.once("did-finish-load", flash);
    else flash();
  }
  const registered = globalShortcut.register(shortcut, recall);
  function progress() {
    const win = owner();
    if (!win) return;
    const { mode, until, left, total, language } = model;
    const remain = ["focus", "break"].includes(mode)
      ? until - Date.now()
      : left;
    win.setProgressBar(
      !mode ? -1 : Math.max(0.01, Math.min(1, (remain || 0) / (total || 1))),
      { mode: mode === "paused" ? "paused" : "normal" },
    );
    const signature = [win.id, mode, language].join("-");
    if (signature !== lastBadge) {
      lastBadge = signature;
      const vi = {
        focus: "Đang học",
        break: "Đang nghỉ",
        paused: "Tạm dừng",
        check: "Nhìn lại",
        done: "Hoàn thành",
      };
      win.setOverlayIcon(
        icons[mode] ?? null,
        (language === "vi" ? vi[mode] : mode) || "Emberdesk",
      );
    }
  }
  const releases = require("./release-check.cjs").createReleaseCheck(
    app.getVersion(),
    () => net.isOnline(),
    async () => {
      const response = await net.fetch(
        "https://api.github.com/repos/mdnam-2004/emberdesk-web/releases/latest",
        { signal: AbortSignal.timeout(7000) },
      );
      return response.ok ? (await response.json()).tag_name : null;
    },
    () => studio()?.webContents.send("new-release"),
  );
  ipcMain.handle("copy-report", (e, text) => {
    if (e.sender !== studio()?.webContents || typeof text !== "string")
      return false;
    require("electron").clipboard.writeText(text);
    return true;
  });
  ipcMain.handle("native-status", (e) =>
    known(e) ? { registered, update: releases.available } : null,
  );
  ipcMain.on("connectivity", (e) => {
    if (known(e)) releases.check();
  });
  ipcMain.on("open-release", (e) => {
    if (known(e) && releases.available) shell.openExternal(releasePage);
  });
  ipcMain.on("focus-model", (e, m) => {
    if (!known(e) || e.sender !== owner()?.webContents) return;
    model = m;
    progress();
  });
  ipcMain.on("ghost", (e) => {
    if (e.sender !== widget()?.webContents || !registered) return;
    widget().setSize(116, 54);
    setGhost(true);
  });
  const ticker = setInterval(() => {
    if (model.mode) progress();
    const now = Date.now(),
      idle = powerMonitor.getSystemIdleTime();
    if (idle >= 240) {
      away ??= now - idle * 1000;
    } else if (away !== null) {
      const from = away;
      away = null;
      owner()?.webContents.send("idle-range", { from, to: now - idle * 1000 });
    }
  }, 2000);
  app.once("will-quit", () => {
    clearInterval(ticker);
    globalShortcut.unregister(shortcut);
  });
  releases.check();
  return {
    widgetReady(w) {
      ghost = false;
      w.on("resize", () => {
        if (ghost) {
          const [a, b] = w.getSize();
          if (a > 180 && b > 85) setGhost(false);
        }
      });
    },
    progress,
  };
}
module.exports = { installNative };
