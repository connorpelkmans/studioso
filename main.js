// Studyboard desktop app (formerly Studioso)
const { app, BrowserWindow, ipcMain, dialog, shell, protocol, net, Menu, nativeTheme, Tray, Notification, nativeImage, powerMonitor, screen, session, safeStorage, clipboard, desktopCapturer, globalShortcut, systemPreferences, powerSaveBlocker } = require("electron");
const path = require("path");
const fs = require("fs");
const fsp = fs.promises;
const { pathToFileURL } = require("url");

const APP_DIR = path.join(__dirname, "app");
const WIDGET_DIR = path.join(__dirname, "widget");
const ICON = path.join(__dirname, "build", process.platform === "win32" ? "icon.ico" : "icon.png");
const LOGIN_ARGS = ["--background"];
// codeCache: the app's code is kept compiled between launches instead of being compiled again each time it opens
protocol.registerSchemesAsPrivileged([{ scheme: "app", privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true, codeCache: true } }]);

// Security baseline (Apple App Store / notarization review, see APP-STORE-CHECKLIST.md)
const IS_MAS = !!process.mas;
// Microsoft Store build (MSIX package, electron-builder's appx target)
const IS_MSSTORE = !!process.windowsStore;
const STORE = IS_MAS ? "mas" : IS_MSSTORE ? "msstore" : "direct";
const IS_DEV = !app.isPackaged;
const MAIN_ORIGIN = "app://studioso", WIDGET_ORIGIN = "app://widget";
const ALLOWED_PERMISSIONS = new Set(["notifications", "clipboard-sanitized-write", "fullscreen", "media"]);
// "media" is the microphone for Record a Lecture (Pro), and only the microphone
const audioOnly = (permission, details) => permission !== "media" || (details && ((Array.isArray(details.mediaTypes) && details.mediaTypes.length && details.mediaTypes.every(t => t === "audio")) || details.mediaType === "audio"));
// Sandbox every renderer, even ones created without webPreferences.sandbox
if (app.isPackaged || !process.argv.includes("--no-sandbox")) app.enableSandbox();
function safeExternal(raw) {
  try {
    const s = String(raw || "");
    if (!s || s.length > 4096) return null;
    const u = new URL(s);
    // http:// too (plenty of school pages still use it): it opens in the system browser, never inside the app
    if (u.protocol === "https:" || u.protocol === "http:") {
      if (u.username || u.password) return null;
      if (IS_MAS && /(^|\.)(stripe\.com|paypal\.com|paypal\.me|paddle\.com|lemonsqueezy\.com|gumroad\.com|ko-fi\.com|buymeacoffee\.com|patreon\.com)$/i.test(u.hostname)) return null;
      return u.href;
    }
    if (u.protocol === "mailto:") return /^mailto:[^\s<>"']{1,1000}$/i.test(u.href) ? u.href : null;
  } catch (e) {}
  return null;
}
function openExternalSafe(raw) { const u = safeExternal(raw); if (u) shell.openExternal(u).catch(() => {}); return !!u; }
// webSecurity and the other safe defaults are never switched off
const SAFE_PREFS = { contextIsolation: true, nodeIntegration: false, nodeIntegrationInWorker: false, nodeIntegrationInSubFrames: false, sandbox: true, webSecurity: true,
  allowRunningInsecureContent: false, experimentalFeatures: false, webviewTag: false, navigateOnDragDrop: false, safeDialogs: true, devTools: IS_DEV };
const isAppUrl = (raw, origin) => { try { const u = new URL(String(raw)); return u.protocol === "app:" && (origin ? u.origin === origin || ("app://" + u.host) === origin : u.host === "studioso" || u.host === "widget"); } catch (e) { return false; } };

// Moving over from the Studioso name
(function migrateAppData() {
  try {
    const appData = app.getPath("appData");
    const oldUD = path.join(appData, "Studioso"), newUD = path.join(appData, "Studyboard");
    if (fs.existsSync(path.join(oldUD, "Local Storage")) && !fs.existsSync(path.join(newUD, "Local Storage"))) {
      fs.mkdirSync(newUD, { recursive: true });
      for (const name of fs.readdirSync(oldUD)) {
        if (/^(Singleton|lockfile)/i.test(name)) continue;
        try { fs.cpSync(path.join(oldUD, name), path.join(newUD, name), { recursive: true, force: false, errorOnExist: false }); } catch (e) {}
      }
    }
  } catch (e) {}
})();

// One copy at a time
const GOT_LOCK = app.requestSingleInstanceLock();
if (!GOT_LOCK) { app.quit(); }
// A packaged (MSIX) app already has an app ID from its package
if (!IS_MSSTORE) app.setAppUserModelId("com.studioso.app");

// Deep links: studyboard://open?task=ID and studyboard://action/NAME
const DEEP_SCHEME = "studyboard";
function parseDeepLink(raw) {
  try {
    const s = String(raw || "");
    if (s.length > 2400) return null;
    const u = new URL(s);
    if (u.protocol !== DEEP_SCHEME + ":" || u.username || u.password || u.port) return null;
    if (u.host === "add" || u.host === "capture") return { type: "capture", url: s };
    if (s.length > 600) return null;
    if (u.host === "open") {
      const id = u.searchParams.get("task");
      return id && /^[\w.:-]{1,200}$/.test(id) ? { type: "task", id } : { type: "main" };
    }
    if (u.host === "action") {
      const name = u.pathname.replace(/^\/+|\/+$/g, "");
      return ["quickadd", "today", "focus", "search", "flashcards", "settings"].includes(name) ? { type: "action", name } : null;
    }
  } catch (e) {}
  return null;
}
let pendingDeepLink = null;
function handleDeepLink(raw) {
  const d = parseDeepLink(raw);
  if (!d) return false;
  if (!app.isReady()) { pendingDeepLink = raw; return true; }
  if (d.type === "capture") { showMain(); toPage("desk:capture", d.url); } else if (d.type === "task") openTask(d.id); else if (d.type === "action") sendAction(d.name); else showMain();
  return true;
}
try {
  // Not in the store builds
  if (app.isPackaged && !IS_MAS && !IS_MSSTORE) {
    if (process.defaultApp && process.argv.length >= 2) app.setAsDefaultProtocolClient(DEEP_SCHEME, process.execPath, [path.resolve(process.argv[1])]);
    else app.setAsDefaultProtocolClient(DEEP_SCHEME);
  }
} catch (e) {}
app.on("open-url", (e, url) => { e.preventDefault(); handleDeepLink(url); });

// Settings kept next to the app's own data
const cfgPath = () => path.join(app.getPath("userData"), "studyboard-desktop.json");
function readCfg() {
  for (const f of [cfgPath(), path.join(app.getPath("userData"), "studioso-desktop.json")]) { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch (e) {} }
  return {};
}
// Written whole, then renamed into place
function writeCfg(c) { try { const p = cfgPath(), tmp = p + ".partial"; fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(tmp, JSON.stringify(c, null, 2)); fs.renameSync(tmp, p); } catch (e) {} }
let cfgTimer = null;
function writeCfgSoon() { clearTimeout(cfgTimer); cfgTimer = setTimeout(() => writeCfg(cfg), 400); }
// Small JSON files next to the settings (reminders, the widget's last data)
function readJson(name, fallback) { try { return JSON.parse(fs.readFileSync(path.join(app.getPath("userData"), name), "utf8")); } catch (e) { return fallback; } }
function writeJson(name, obj) {
  try {
    const p = path.join(app.getPath("userData"), name), tmp = p + ".partial";
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(tmp, JSON.stringify(obj)); fs.renameSync(tmp, p);
  } catch (e) {}
}
let cfg = {};

// ---------- Crash and error reports for the main process (ERROR-REPORTING.md) ----------
// Sends anonymous error events
const https = require("https");
let ERRC = null, errConf = null, errLim = null, procId = "";
function errInit() {
  if (errConf !== null) return !!ERRC;
  errConf = {};
  try { errConf = JSON.parse(fs.readFileSync(path.join(APP_DIR, "error-config.json"), "utf8")) || {}; ERRC = require(path.join(APP_DIR, "errreport-core.js")); errLim = ERRC.makeLimiter({ maxSession: 10 }); } catch (e) { ERRC = null; }
  return !!ERRC;
}
const crashOn = () => { try { return (cfg.crashReports !== undefined ? cfg.crashReports : readCfg().crashReports) === true; } catch (e) { return false; } };
function mainReport(kind, err, extra) {
  try {
    if (!errInit() || !errConf.dsn || !crashOn()) return;
    const dsn = ERRC.parseDsn(errConf.dsn); if (!dsn || errLim.blocked()) return;
    const e = err && typeof err === "object" ? err : { message: String(err) };
    const info = { kind, type: (extra && extra.type) || e.name || "Error", message: e.message, stack: e.stack, tags: Object.assign({ process: "main", pro: "n-a" }, extra && extra.tags) };
    if (!procId) procId = ERRC.newId().slice(0, 16);
    let home = ""; try { home = require("os").homedir(); } catch (x) {}
    const ev = ERRC.finish(ERRC.buildEvent(info, { release: errConf.release || app.getVersion(), environment: errConf.environment, build: errConf.build, platform: "electron", theme: process.platform, anon: cfg.crashId || procId, own: [], redact: [home] }));
    if (!errLim.allow(ev.fingerprint[0], kind)) return;
    const body = ERRC.envelope(ev, dsn), u = new URL(dsn.url);
    const req = https.request({ method: "POST", hostname: u.hostname, port: u.port || 443, path: u.pathname + u.search, timeout: 8000,
      headers: { "Content-Type": "text/plain;charset=UTF-8", "Content-Length": Buffer.byteLength(body) } }, res => { res.resume(); if (res.statusCode >= 500 || res.statusCode === 429) errLim.fail(); else errLim.ok(); });
    req.on("error", () => { try { errLim.fail(); } catch (x) {} });
    req.on("timeout", () => req.destroy());
    req.end(body);
  } catch (x) { }
}
// Electron's own behaviour for an uncaught main-process error is its error box
process.on("uncaughtException", err => {
  mainReport("main-uncaught", err);
  console.error(err);
  try { if (app.isReady()) dialog.showErrorBox("Studyboard Ran Into a Problem", "Something went wrong inside Studyboard. Your work is saved on this computer.\n\nIf Studyboard stops responding, close it and open it again. If this keeps happening, write to support@studyboardapp.com."); } catch (x) {}
});
process.on("unhandledRejection", reason => { mainReport("main-promise", reason, { type: "UnhandledRejection" }); console.error("Unhandled rejection in the main process:", reason); });
app.on("render-process-gone", (e, wc, d) => { if (d && d.reason !== "clean-exit") mainReport("renderer-gone", new Error("render-process-gone: " + d.reason), { type: "RenderProcessGone", tags: { process: "renderer", reason: d.reason, exit: d.exitCode } }); });
app.on("child-process-gone", (e, d) => { if (d && d.reason !== "clean-exit") mainReport("child-gone", new Error("child-process-gone: " + d.type + " " + d.reason), { type: "ChildProcessGone", tags: { process: d.type, reason: d.reason, exit: d.exitCode } }); });
app.on("gpu-process-crashed", (e, killed) => { mainReport("gpu-crashed", new Error("gpu-process-crashed" + (killed ? " (killed)" : "")), { type: "GpuProcessCrashed", tags: { process: "gpu" } }); });
// Native minidumps are off unless a minidump address is configured
try { if (!IS_MAS && errInit() && /^https:\/\//.test(errConf.minidump || "") && crashOn()) require("electron").crashReporter.start({ submitURL: errConf.minidump, uploadToServer: true, compress: true, extra: { build: String(errConf.build || "") } }); } catch (e) {}
ipcMain.on("crash:set", (e, on) => {
  if (!fromMain(e)) return;
  const v = on === true;
  if (cfg.crashReports !== v) { cfg.crashReports = v; if (v) cfg.crashId = cfg.crashId || (errInit() ? ERRC.newId().slice(0, 16) : ""); else delete cfg.crashId; writeCfgSoon(); }
});
// "Keep Running in the Background" is on unless it was turned off. It needs the tray icon, so there's a way back in.
const bgOn = () => cfg.background !== false && !!tray;
// dataDirLost: the chosen folder couldn't be reached at start. docsLost: Documents\Studyboard couldn't be made or written (Windows'
// controlled folder access, an offline OneDrive Documents), so a folder in the app's own data is used instead of leaving no window
let dataDirLost = false, docsLost = false;
const docsRoot = () => { try { return path.join(app.getPath("documents"), "Studyboard"); } catch (e) { return ""; } };
const dataRoot = () => (!dataDirLost && cfg.dataDir) || (!docsLost && docsRoot()) || path.join(app.getPath("userData"), "Studyboard folder");
// Documents\Studioso becomes Documents\Studyboard
function migrateDataFolder() {
  if (cfg.dataDir) return;
  let docs; try { docs = app.getPath("documents"); } catch (e) { return; }
  const oldDir = path.join(docs, "Studioso"), newDir = path.join(docs, "Studyboard");
  try {
    if (!fs.existsSync(oldDir) || fs.existsSync(newDir)) return;
    try { fs.renameSync(oldDir, newDir); }
    catch (e) { fs.cpSync(oldDir, newDir, { recursive: true, force: false, errorOnExist: false }); }
  } catch (e) {}
}

// Every path from the page is relative to the Studyboard folder and can't step outside it
function resolveRel(rel) {
  if (typeof rel !== "string" && rel != null) throw new Error("Bad path");
  rel = String(rel || "");
  if (rel.length > 1024 || rel.includes("\0")) throw new Error("Bad path");
  if (process.platform === "win32" && rel.includes(":")) throw new Error("Bad path");
  const root = path.resolve(dataRoot());
  const p = path.resolve(root, rel.replace(/\\/g, "/"));
  if (p !== root && !p.startsWith(root + path.sep)) throw new Error("Path outside the Studyboard folder");
  let realRoot; try { realRoot = fs.realpathSync.native(root); } catch (e) { return p; }
  const there = f => { try { fs.lstatSync(f); return true; } catch (e) { return false; } };
  let q = p; while (q.length > root.length && !there(q)) q = path.dirname(q);
  let realQ; try { realQ = fs.realpathSync.native(q); } catch (e) { throw new Error("Path outside the Studyboard folder (broken shortcut)"); }
  if (realQ !== realRoot && !realQ.startsWith(realRoot + path.sep)) throw new Error("Path outside the Studyboard folder");
  return p;
}
const insideRoot = async dir => { const r = await fsp.realpath(dataRoot()), d = await fsp.realpath(dir); return d === r || d.startsWith(r + path.sep); };
// Files Studyboard will open with the computer's default app
const OPENABLE = new Set(["pdf", "txt", "md", "csv", "tsv", "json", "ics", "png", "jpg", "jpeg", "gif", "webp", "heic", "heif", "bmp", "tif", "tiff",
  "docx", "pptx", "xlsx", "odt", "ods", "odp", "pages", "numbers", "key", "mp3", "m4a", "wav", "aac", "flac", "ogg", "mp4", "mov", "m4v", "webm", "mkv", "zip"]);
// The program check comes before the folder check
async function openSafely(p) {
  let lst, real, st;
  try { lst = await fsp.lstat(p); real = await fsp.realpath(p); st = await fsp.stat(real); } catch (e) { return "Not found"; }
  if (MAC_BUNDLE.test(p) || MAC_BUNDLE.test(real)) { shell.showItemInFolder(p); return "blocked: programs and scripts are not opened from here"; }
  if (RISKY_EXT.test(p) || RISKY_EXT.test(real)) return "blocked: programs and scripts are not opened from here";
  if (lst.isSymbolicLink() && !st.isDirectory()) { shell.showItemInFolder(p); return "blocked: shortcuts are not opened from here"; }
  if (st.isDirectory()) return shell.openPath(real);
  const ext = path.extname(real).slice(1).toLowerCase();
  if (OPENABLE.has(ext)) return shell.openPath(real);
  shell.showItemInFolder(p); return "";
}
async function ensureRoot() {
  await fsp.mkdir(dataRoot(), { recursive: true });
  const readme = path.join(dataRoot(), "README.txt");
  if (!fs.existsSync(readme) || /Studioso app keeps/.test(fs.readFileSync(readme, "utf8"))) await fsp.writeFile(readme, [
    "This folder is where the Studyboard app keeps your things on this computer.",
    "",
    "studyboard-latest.json   Everything in Studyboard, updated a few seconds after each change.",
    "Daily backups\\         One copy per day, the last 90 days.",
    "Files\\                 Every file you've added, sorted by course and folder.",
    "",
    "Studyboard also syncs with your online account when you're signed in and connected.",
    "To restore, open Studyboard, go to Settings, then Import from a Backup File, and pick a file from here."
  ].join("\r\n"));
}

// Window
let win = null, flushed = false, quitting = false, tray = null, widget = null, pendingMax = false;
// The planner's page crashed (out of memory, say): it's loaded again, so the window isn't left blank. Saved work is untouched. At
// most 3 times in 5 minutes; after that the window is closed, and opening Studyboard makes a new one
let goneAt = [];
app.on("render-process-gone", (e, wc, d) => {
  if (!win || win.isDestroyed() || wc !== win.webContents || quitting || !d || d.reason === "clean-exit") return;
  goneAt = goneAt.filter(t => Date.now() - t < 5 * 60000).concat(Date.now());
  const w = win;
  setTimeout(() => { if (w.isDestroyed()) return; try { if (goneAt.length <= 3) w.webContents.reload(); else { goneAt = []; w.destroy(); } } catch (x) {} }, 500);
});
// The saved place is used only while it's still on a screen (a monitor may have been unplugged since)
function windowState() {
  const s = cfg.window || {}, width = s.width || 1320, height = s.height || 860;
  const seen = Number.isFinite(s.x) && Number.isFinite(s.y) && onScreen(s.x, s.y, Math.min(width, 640));
  return { width, height, x: seen ? s.x : undefined, y: seen ? s.y : undefined, maximized: !!s.maximized };
}
// Moving and resizing save a moment later; closing saves at once
function saveWindowState(soon) {
  if (!win || win.isDestroyed()) return;
  const b = win.getNormalBounds();
  cfg.window = { width: b.width, height: b.height, x: b.x, y: b.y, maximized: win.isMaximized() };
  if (soon === true) writeCfgSoon(); else writeCfg(cfg);
}
function spine() { return nativeTheme.shouldUseDarkColors ? "#060F24" : "#0E2A56"; }
function createWindow(hidden) {
  flushed = false;
  listening.clear();
  const st = windowState();
  win = new BrowserWindow({
    width: st.width, height: st.height, x: st.x, y: st.y, minWidth: 420, minHeight: 560,
    title: "Studyboard", icon: ICON,
    backgroundColor: spine(), show: false,
    titleBarStyle: "hidden",
    trafficLightPosition: { x: 14, y: 10 },
    // the window buttons sit on the app itself (no strip of their own): transparent, their symbols set by the page to suit what's under them
    titleBarOverlay: process.platform === "darwin" ? undefined : { color: "#00000000", symbolColor: nativeTheme.shouldUseDarkColors ? "#FFFFFF" : "#1F2937", height: 34 },
    webPreferences: { ...SAFE_PREFS, preload: path.join(__dirname, "preload.js"), additionalArguments: ["--studioso-version=" + app.getVersion(), "--studioso-store=" + STORE], spellcheck: true }
  });
  if (st.maximized) { if (hidden) pendingMax = true; else win.maximize(); }
  win.once("ready-to-show", () => { if (!hidden) win.show(); });
  // The page says again what it listens for after a reload or a new page, so the list starts over then. Only then: "did-start-loading"
  // also fires for a frame inside the page (a sheet loading one), and clearing the list there left Settings… (and the other menu,
  // Dock, tray and reminder actions) queued for a page that never asked again, so they did nothing
  win.webContents.on("did-start-navigation", (e, url, isInPlace, isMainFrame) => {
    const main = e && typeof e.isMainFrame === "boolean" ? e.isMainFrame : isMainFrame, same = e && typeof e.isSameDocument === "boolean" ? e.isSameDocument : isInPlace;
    if (main && !same) listening.clear();
  });
  win.loadURL("app://studioso/index.html");
  win.webContents.setWindowOpenHandler(({ url }) => { openExternalSafe(url); return { action: "deny" }; });
  win.webContents.on("will-navigate", (e, url) => { if (!isAppUrl(url, MAIN_ORIGIN)) { e.preventDefault(); openExternalSafe(url); } });
  win.webContents.on("context-menu", (e, p) => textMenu(win, p));
  const saveSoon = () => saveWindowState(true);
  win.on("resize", saveSoon); win.on("move", saveSoon);
  const fsSay = () => { try { if (!win.isDestroyed()) win.webContents.send("app:fullscreen", win.isFullScreen()); } catch (err) {} };
  win.on("enter-full-screen", fsSay); win.on("leave-full-screen", fsSay);
  win.webContents.on("before-input-event", (e, input) => {
    if (input.type === "keyDown" && input.key === "F11" && process.platform !== "darwin" && !input.control && !input.alt && !input.meta) { e.preventDefault(); win.setFullScreen(!win.isFullScreen()); }
  });
  // the 5-second fallback belongs to this window: on a Mac the app stays open, and a stale timer must not close the next window
  const self = win; let closeT = 0;
  win.on("close", e => {
    saveWindowState();
    if (!quitting && bgOn()) { e.preventDefault(); win.hide(); backgroundTip(); return; }
    if (flushed) return;
    e.preventDefault();
    win.webContents.send("app:flush");
    clearTimeout(closeT); closeT = setTimeout(() => { if (win === self) finishClose(); }, 5000);
  });
  win.on("query-session-end", () => { quitting = true; });
  win.on("session-end", () => { quitting = true; });
  win.on("closed", () => {
    clearTimeout(closeT);
    if (win !== self) return;
    win = null; listening.clear();
    if (!quitting && !bgOn() && process.platform !== "darwin") app.quit();
  });
}
function showMain() {
  if (!win || win.isDestroyed()) { createWindow(false); return; }
  if (win.isMinimized()) win.restore();
  if (!win.isVisible()) win.show();
  if (pendingMax) { pendingMax = false; win.maximize(); }
  win.focus();
}
function backgroundTip() {
  if (cfg.bgTipShown) return;
  cfg.bgTipShown = true; writeCfg(cfg);
  showNote({ title: "Studyboard Is Still Running", body: `Reminders and the Today widget keep working. Open Studyboard from its icon in the ${process.platform === "darwin" ? "menu bar" : "notification area"}, or turn this off in Settings, Widgets and Desktop.` });
}

// Messages to the page
const PAGE_CHANNELS = ["desk:action", "desk:open-task", "desk:capture", "desk:power", "desk:screenshot", "desk:calc-shot"];
const listening = new Set();
let pendingMsgs = [];
function toPage(channel, ...args) {
  if (win && !win.isDestroyed() && listening.has(channel)) { win.webContents.send(channel, ...args); return; }
  pendingMsgs = pendingMsgs.filter(m => Date.now() - m.at < 120000).slice(-19);
  pendingMsgs.push({ channel, args, at: Date.now() });
  if (!win || win.isDestroyed()) createWindow(true);
}
// An IPC message is only believed when it comes from the top frame of our own window
const frameUrl = e => { try { return String((e.senderFrame && e.senderFrame.url) || ""); } catch (err) { return ""; } };
const topFrame = e => { try { return !!e.senderFrame && e.senderFrame === e.sender.mainFrame; } catch (err) { return false; } };
const fromMain = e => !!(win && !win.isDestroyed() && e.sender === win.webContents && topFrame(e) && isAppUrl(frameUrl(e), MAIN_ORIGIN));
const fromWidget = e => !!(widget && !widget.isDestroyed() && e.sender === widget.webContents && topFrame(e) && isAppUrl(frameUrl(e), WIDGET_ORIGIN));
ipcMain.on("desk:listen", (e, channel) => {
  if (!fromMain(e) || !PAGE_CHANNELS.includes(channel)) return;
  listening.add(channel);
  const now = pendingMsgs.filter(m => m.channel === channel && Date.now() - m.at < 120000);
  pendingMsgs = pendingMsgs.filter(m => m.channel !== channel);
  for (const m of now) e.sender.send(m.channel, ...m.args);
});
// Actions the page knows how to do (see the widgets module)
const ACTIONS = ["quickadd", "today", "focus", "search", "flashcards", "toggle", "focus-task", "settings", "new-task", "view", "shortcuts", "update-ready"];
// The pages, in the order of the side menu (Ctrl or Cmd + 1 to 7)
const MENU_VIEWS = [["board", "Board"], ["plan", "Calendar"], ["flashcards", "Review"], ["notes", "Notes"], ["courses", "Courses"], ["companion", "Companion"], ["groups", "Groups"]];
function sendAction(action, arg, stayHidden) {
  if (!ACTIONS.includes(action)) return;
  if (!stayHidden) showMain();
  toPage("desk:action", action, typeof arg === "string" ? arg.slice(0, 200) : "");
}
function openTask(id) { showMain(); toPage("desk:open-task", String(id).slice(0, 200)); }

// Files saved in the Studyboard folder can be opened by the system
const RISKY_EXT = /\.(exe|msi|bat|cmd|com|scr|pif|lnk|url|ps1|psm1|vbs|vbe|js|jse|jar|wsf|wsh|hta|cpl|reg|dll|sh|command|tool|appimage|desktop|scpt|terminal|inf|msc|gadget|chm|docm|xlsm|pptm|webloc|inetloc|fileloc)$/i;
// macOS bundles and installers (folders or files that run or install something when opened)
const MAC_BUNDLE = /\.(app|workflow|action|prefpane|bundle|framework|kext|pkg|mpkg|dmg|scptd|service|saver|qlgenerator|mdimporter|plugin|appex|xpc)[\\/]*$/i;

// Small checks for anything that comes from a page
const str = (v, max) => typeof v === "string" ? v.slice(0, max) : "";
const cssColor = v => typeof v === "string" && v.length <= 80 && /^[#(),.%\w\s-]+$/.test(v) ? v.trim() : "";
const cssFont = v => typeof v === "string" && v.length <= 300 && /^[\w\s"',.-]+$/.test(v) ? v.trim() : "";
const int = (v, max) => Math.max(0, Math.min(max, Math.round(Number(v) || 0)));

// Tray icon (Windows notification area, Mac menu bar)
function trayImage() {
  let img = nativeImage.createFromPath(ICON);
  if (img.isEmpty()) return img;
  if (process.platform === "darwin") img = img.resize({ width: 18, height: 18, quality: "best" });
  else if (process.platform !== "win32") img = img.resize({ width: 24, height: 24, quality: "best" });
  return img;
}
function createTray() {
  try { tray = new Tray(trayImage()); } catch (e) { tray = null; return; }
  tray.setToolTip("Studyboard");
  if (process.platform === "win32") tray.on("click", () => showMain());
  updateTray();
}
const clock = ms => new Date(ms).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
function updateTray() {
  if (!tray) return;
  const paused = remindersPaused();
  tray.setToolTip(paused ? `Studyboard (reminders paused until ${clock(cfg.pauseUntil)})` : "Studyboard");
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: "Open Studyboard", click: () => showMain() },
    { label: "Quick Add Task", click: () => sendAction("quickadd") },
    shotPaused ? null : { label: "Screenshot to Task", click: () => setTimeout(() => startShot(), 250) },
    { label: "Show Today Widget", type: "checkbox", checked: !!(widget && !widget.isDestroyed()), click: m => setWidgetShown(m.checked) },
    { type: "separator" },
    paused ? { label: `Reminders Paused Until ${clock(cfg.pauseUntil)}`, enabled: false } : null,
    paused ? { label: "Resume Reminders", click: () => resumeReminders() } : { label: "Pause Reminders for 1 Hour", click: () => pauseReminders(60) },
    { type: "separator" },
    { label: "Quit Studyboard", click: () => app.quit() }
  ].filter(Boolean)));
}

// Native notifications
const liveNotes = [];
function showNote({ title, body, taskId }) {
  try {
    if (!Notification.isSupported()) return false;
    const n = new Notification({ title: str(title, 200) || "Studyboard", body: str(body, 1000), icon: process.platform === "darwin" ? undefined : ICON });
    const drop = () => { const i = liveNotes.indexOf(n); if (i >= 0) liveNotes.splice(i, 1); };
    n.on("click", () => { drop(); if (taskId) openTask(taskId); else showMain(); });
    n.on("close", drop);
    n.on("failed", drop);
    liveNotes.push(n); if (liveNotes.length > 60) liveNotes.shift();
    n.show();
    return true;
  } catch (e) { return false; }
}

// Reminders
const REM_FILE = "studyboard-reminders.json";
const LATE_OK = 6 * 3600000;
let rem = { list: [], fired: {}, missed: [] }, remTimer = null, pauseTimer = null;
const remKey = r => r.id + "@" + r.at;
function cleanReminders(list) {
  if (!Array.isArray(list)) return [];
  const out = [], seen = new Set();
  for (const r of list.slice(0, 1000)) {
    if (!r || typeof r !== "object") continue;
    const id = str(r.id, 200), at = Number(r.at);
    if (!id || seen.has(id) || !Number.isFinite(at) || at < 1e12 || at > 1e13) continue;
    seen.add(id);
    out.push({ id, at: Math.round(at), title: str(r.title, 200) || "Studyboard", body: str(r.body, 1000), taskId: str(r.taskId, 200) });
  }
  return out;
}
function loadReminders() {
  const r = readJson(REM_FILE, {});
  rem.list = cleanReminders(r.list);
  rem.fired = r.fired && typeof r.fired === "object" && !Array.isArray(r.fired) ? r.fired : {};
  rem.missed = Array.isArray(r.missed) ? r.missed.slice(-50) : [];
}
function saveReminders() {
  const keep = new Set(rem.list.map(remKey)), old = Date.now() - 14 * 864e5;
  for (const k of Object.keys(rem.fired)) if (!keep.has(k) && !(rem.fired[k] > old)) delete rem.fired[k];
  writeJson(REM_FILE, rem);
}
const remindersPaused = () => (Number(cfg.pauseUntil) || 0) > Date.now();
function checkReminders() {
  clearTimeout(remTimer);
  const now = Date.now(), due = [];
  let next = Infinity;
  for (const r of rem.list) {
    if (rem.fired[remKey(r)]) continue;
    if (r.at <= now) due.push(r); else next = Math.min(next, r.at);
  }
  if (due.length) {
    for (const r of due) rem.fired[remKey(r)] = now;
    const fresh = due.filter(r => now - r.at <= LATE_OK).sort((a, b) => a.at - b.at);
    if (remindersPaused()) rem.missed = rem.missed.concat(fresh.map(r => ({ title: r.title, body: r.body, taskId: r.taskId }))).slice(-50);
    saveReminders();
    if (!remindersPaused()) showReminders(fresh);
  }
  remTimer = setTimeout(checkReminders, Math.max(500, Math.min(next - Date.now(), 600000)));
}
function showReminders(list) {
  if (!list.length) return;
  if (list.length <= 3) { list.forEach(r => showNote(r)); return; }
  showNote({ title: `${list.length} Reminders`, body: list.slice(0, 4).map(r => r.title).join(", ") + (list.length > 4 ? ` and ${list.length - 4} more` : "") });
}
function pauseReminders(minutes) {
  cfg.pauseUntil = Date.now() + minutes * 60000; writeCfg(cfg);
  clearTimeout(pauseTimer); pauseTimer = setTimeout(resumeReminders, minutes * 60000);
  updateTray();
}
function resumeReminders() {
  clearTimeout(pauseTimer);
  cfg.pauseUntil = 0; writeCfg(cfg);
  const missed = rem.missed; rem.missed = []; saveReminders();
  if (missed.length === 1) showNote(missed[0]);
  else if (missed.length) showNote({ title: `${missed.length} Reminders While You Were Paused`, body: missed.slice(0, 4).map(r => r.title).join(", ") + (missed.length > 4 ? ` and ${missed.length - 4} more` : "") });
  updateTray();
  checkReminders();
}
ipcMain.handle("rem:set", (e, list) => {
  if (!fromMain(e)) return false;
  rem.list = cleanReminders(list);
  saveReminders(); checkReminders();
  return rem.list.length;
});
ipcMain.handle("rem:notify", (e, o) => {
  if (!fromMain(e) || !o || typeof o !== "object" || remindersPaused()) return false;
  return showNote({ title: o.title, body: o.body, taskId: str(o.taskId, 200) });
});

// Today widget
const WIDGET_FILE = "studyboard-widget.json";
let widgetData = null, widgetSaveTimer = null;
function cleanWidgetData(d) {
  if (!d || typeof d !== "object") return null;
  const task = t => t && typeof t === "object" && str(t.id, 200) ? { id: str(t.id, 200), title: str(t.title, 200), course: str(t.course, 80), color: cssColor(t.color), meta: str(t.meta, 120), done: !!t.done, late: !!t.late } : null;
  const th = d.theme && typeof d.theme === "object" ? d.theme : {};
  const theme = { dark: !!th.dark, font: cssFont(th.font), display: cssFont(th.display) };
  for (const k of ["bg", "surface", "ink", "muted", "line", "soft", "accent", "accentInk", "late", "spine", "spineInk", "tomato"]) theme[k] = cssColor(th[k]);
  const n = d.next && typeof d.next === "object" ? task(d.next) : null;
  if (n) { n.why = str(d.next.why, 160); n.mins = int(d.next.mins, 600); }
  return {
    day: str(d.day, 10), dateLabel: str(d.dateLabel, 60), next: n,
    tasks: (Array.isArray(d.tasks) ? d.tasks.slice(0, 40) : []).map(task).filter(Boolean),
    more: int(d.more, 9999), moreDone: int(d.moreDone, 9999), cards: int(d.cards, 99999), streak: { cur: int(d.streak && d.streak.cur, 99999), today: !!(d.streak && d.streak.today) },
    theme, at: Date.now()
  };
}
// True when a window at x, y, w wide has its title strip on one of the screens now attached
const onScreen = (x, y, w) => { try { return screen.getAllDisplays().some(d => { const a = d.workArea; return x + 60 > a.x && x + w - 60 < a.x + a.width && y >= a.y - 10 && y + 40 < a.y + a.height; }); } catch (e) { return false; } };
function widgetState() { const w = cfg.widget || {}; return { show: !!w.show, pinned: !!w.pinned, x: w.x, y: w.y, width: w.width || 320, height: w.height || 420 }; }
// Put the widget back where it was
function widgetBounds() {
  const s = widgetState(), w = Math.max(260, Math.min(640, s.width)), h = Math.max(300, Math.min(900, s.height));
  if (Number.isFinite(s.x) && Number.isFinite(s.y)) {
    if (onScreen(s.x, s.y, w)) return { x: s.x, y: s.y, width: w, height: h };
  }
  const a = screen.getPrimaryDisplay().workArea;
  return { x: a.x + a.width - w - 24, y: a.y + 24, width: w, height: h };
}
function widgetBg() { const c = widgetData && widgetData.theme && widgetData.theme.surface; return /^#[0-9a-f]{3,8}$/i.test(c || "") ? c : (nativeTheme.shouldUseDarkColors ? "#1A1F28" : "#FFFFFF"); }
function createWidget() {
  if (widget && !widget.isDestroyed()) { widget.showInactive(); return; }
  const s = widgetState();
  widget = new BrowserWindow({
    ...widgetBounds(), minWidth: 260, minHeight: 300, maxWidth: 640, maxHeight: 900,
    frame: false, resizable: true, maximizable: false, minimizable: false, fullscreenable: false, skipTaskbar: true,
    alwaysOnTop: s.pinned, show: false, title: "Studyboard Today", icon: ICON, backgroundColor: widgetBg(), roundedCorners: true,
    webPreferences: { ...SAFE_PREFS, preload: path.join(WIDGET_DIR, "widget-preload.js"), spellcheck: false }
  });
  if (s.pinned) widget.setAlwaysOnTop(true, "floating");
  widget.once("ready-to-show", () => { if (widget && !widget.isDestroyed()) widget.showInactive(); });
  widget.loadURL("app://widget/widget.html");
  widget.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  widget.webContents.on("will-navigate", e => e.preventDefault());
  widget.webContents.on("will-redirect", e => e.preventDefault());
  const keep = () => {
    if (!widget || widget.isDestroyed()) return;
    const b = widget.getBounds();
    cfg.widget = Object.assign({}, cfg.widget, { x: b.x, y: b.y, width: b.width, height: b.height }); writeCfgSoon();
  };
  widget.on("move", keep); widget.on("resize", keep);
  widget.on("closed", () => { widget = null; updateTray(); });
  updateTray();
}
function setWidgetShown(on) {
  cfg.widget = Object.assign({}, cfg.widget, { show: !!on }); writeCfg(cfg);
  if (on) createWidget(); else if (widget && !widget.isDestroyed()) widget.close();
  updateTray();
}
function setWidgetPinned(on) {
  cfg.widget = Object.assign({}, cfg.widget, { pinned: !!on }); writeCfg(cfg);
  if (widget && !widget.isDestroyed()) { widget.setAlwaysOnTop(!!on, "floating"); widget.webContents.send("widget:pinned", !!on); }
}
function sendWidgetData() {
  if (!widget || widget.isDestroyed()) return;
  widget.webContents.send("widget:data", widgetData);
  try { widget.setBackgroundColor(widgetBg()); } catch (e) {}
}
ipcMain.on("widget:set", (e, d) => {
  if (!fromMain(e)) return;
  const clean = cleanWidgetData(d); if (!clean) return;
  widgetData = clean; sendWidgetData();
  clearTimeout(widgetSaveTimer); widgetSaveTimer = setTimeout(() => writeJson(WIDGET_FILE, widgetData), 2000);
});
ipcMain.on("widget:ready", e => { if (fromWidget(e)) { e.sender.send("widget:pinned", widgetState().pinned); e.sender.send("widget:data", widgetData); } });
ipcMain.on("widget:toggle", (e, id) => { if (fromWidget(e) && str(id, 200)) sendAction("toggle", id, true); });
ipcMain.on("widget:open", (e, what, id) => {
  if (!fromWidget(e)) return;
  if (what === "task" && str(id, 200)) openTask(id);
  else if (what === "focus-task" && str(id, 200)) sendAction("focus-task", id);
  else if (["quickadd", "flashcards", "today"].includes(what)) sendAction(what);
  else showMain();
});
ipcMain.on("widget:pin", (e, on) => { if (fromWidget(e)) setWidgetPinned(on === true); });
ipcMain.on("widget:hide", e => { if (fromWidget(e)) setWidgetShown(false); });

// Right-click: spelling corrections and Cut, Copy, Paste in anything you can type in; Copy on selected text; Copy Link on a link.
// (Where the page shows a menu of its own, on a task, it stops this one from being asked for.)
function textMenu(w, p) {
  if (!w || w.isDestroyed() || !p) return;
  const wc = w.webContents, f = p.editFlags || {}, t = [], sep = () => { if (t.length && t[t.length - 1].type !== "separator") t.push({ type: "separator" }); };
  const word = typeof p.misspelledWord === "string" ? p.misspelledWord : "";
  if (p.isEditable) {
    if (word) {
      const fixes = (Array.isArray(p.dictionarySuggestions) ? p.dictionarySuggestions : []).filter(x => typeof x === "string" && x).slice(0, 6);
      for (const fix of fixes) t.push({ label: fix, click: () => { try { wc.replaceMisspelling(fix); } catch (err) {} } });
      if (!fixes.length) t.push({ label: "No Spelling Suggestions", enabled: false });
      t.push({ type: "separator" }, { label: "Add to Dictionary", click: () => { try { wc.session.addWordToSpellCheckerDictionary(word); } catch (err) {} } });
      sep();
    }
    t.push({ role: "undo", enabled: f.canUndo !== false }, { role: "redo", enabled: f.canRedo !== false }, { type: "separator" },
      { role: "cut", enabled: !!f.canCut }, { role: "copy", enabled: !!f.canCopy }, { role: "paste", enabled: !!f.canPaste }, { type: "separator" }, { role: "selectAll", enabled: f.canSelectAll !== false });
  } else if (typeof p.selectionText === "string" && p.selectionText.trim()) t.push({ role: "copy" });
  const link = !p.isEditable && typeof p.linkURL === "string" && /^https?:\/\//i.test(p.linkURL) ? p.linkURL.slice(0, 4000) : "";
  if (link) { sep(); t.push({ label: "Copy Link", click: () => { try { clipboard.writeText(link); } catch (err) {} } }, { label: "Open Link in Browser", click: () => openExternalSafe(link) }); }
  if (!t.length) return;
  try { Menu.buildFromTemplate(t).popup({ window: w }); } catch (err) {}
}

// Desktop settings for the page (Settings, Widgets and Desktop)
const canLogin = () => (process.platform === "win32" && !IS_MSSTORE) || (process.platform === "darwin" && !IS_MAS);
function loginOn() { try { return canLogin() && !!app.getLoginItemSettings(process.platform === "win32" ? { args: LOGIN_ARGS } : undefined).openAtLogin; } catch (e) { return false; } }
function deskSettings() {
  return { background: cfg.background !== false, tray: !!tray, openAtLogin: loginOn(), canLogin: canLogin(), startupSettings: IS_MSSTORE, widget: !!(widget && !widget.isDestroyed()), widgetPinned: widgetState().pinned, pausedUntil: remindersPaused() ? cfg.pauseUntil : 0, notifications: Notification.isSupported(), shot: cfg.shot !== false, shotKey: shotKey(), shotKeys: SHOT_KEYS, shotOn: !!shotRegistered, calcShotKey: calcShotRegistered, update: updateInfo() };
}
// Power state for the page's animation governor
function powerState() {
  const o = { onBattery: false, thermal: "unknown", locked: powerLocked };
  try { o.onBattery = !!powerMonitor.isOnBatteryPower(); } catch (err) {}
  try { const t = String(powerMonitor.getCurrentThermalState()); o.thermal = ["nominal", "fair", "serious", "critical"].includes(t) ? t : "unknown"; } catch (err) {}
  return o;
}
let powerLocked = false;
function pushPower() { try { if (win && !win.isDestroyed() && listening.has("desk:power")) win.webContents.send("desk:power", powerState()); } catch (err) {} }
ipcMain.handle("power:get", e => fromMain(e) ? powerState() : null);
// Microsoft Store build
ipcMain.handle("desk:mic", async (e, what) => {
  if (!fromMain(e)) return "unknown";
  try {
    if (what === "settings") {
      if (process.platform === "win32") await shell.openExternal("ms-settings:privacy-microphone");
      else if (process.platform === "darwin") await shell.openExternal("x-apple.systempreferences:com.apple.preference.security?Privacy_Microphone");
      return "opened";
    }
    if (process.platform === "darwin" && systemPreferences.getMediaAccessStatus("microphone") === "not-determined") return (await systemPreferences.askForMediaAccess("microphone")) ? "granted" : "denied";
    return systemPreferences.getMediaAccessStatus ? systemPreferences.getMediaAccessStatus("microphone") : "unknown";
  } catch (err) { return "unknown"; }
});
ipcMain.handle("desk:startup-settings", e => { if (!fromMain(e) || !IS_MSSTORE) return false; shell.openExternal("ms-settings:startupapps").catch(() => {}); return true; });
ipcMain.handle("desk:settings:get", e => fromMain(e) ? deskSettings() : null);
ipcMain.handle("desk:settings:set", (e, key, value) => {
  if (!fromMain(e)) return null;
  if (!["background", "openAtLogin", "widget", "widgetPinned", "pauseReminders", "shot", "shotKey", "shotPaused", "installUpdate"].includes(key)) return deskSettings();
  const on = value === true;
  if (key === "installUpdate") { if (on) installUpdate(); }
  else if (key === "background") { cfg.background = on; writeCfg(cfg); }
  else if (key === "openAtLogin" && canLogin() && !IS_MAS) { try { app.setLoginItemSettings({ openAtLogin: on, args: LOGIN_ARGS }); } catch (err) {} }
  else if (key === "widget") setWidgetShown(on);
  else if (key === "widgetPinned") setWidgetPinned(on);
  else if (key === "pauseReminders") { const m = int(value, 24 * 60); if (m) pauseReminders(m); else resumeReminders(); }
  else if (key === "shot") { cfg.shot = on; writeCfg(cfg); registerShotKey(); }
  else if (key === "shotKey") { if (SHOT_KEYS.includes(value)) { cfg.shotKey = value; writeCfg(cfg); registerShotKey(); } }
  // The app can pause the shortcut while screenshots have nowhere to go (Quick Capture switched off). Not saved, so the
  // person's own on/off choice is kept for when it comes back.
  else if (key === "shotPaused") { shotPaused = on; registerShotKey(); updateTray(); }
  return deskSettings();
});


// Screenshot to Studyboard
const SHOT_KEYS = process.platform === "darwin"
  ? ["CommandOrControl+Alt+C", "CommandOrControl+Shift+Alt+C", "CommandOrControl+Alt+X", "CommandOrControl+Alt+Q"]
  : ["CommandOrControl+Shift+Alt+C", "CommandOrControl+Shift+Alt+S", "CommandOrControl+Shift+Alt+X", "CommandOrControl+Shift+Alt+Q"];
const shotKey = () => SHOT_KEYS.includes(cfg.shotKey) ? cfg.shotKey : SHOT_KEYS[0];
let shotRegistered = "", shotWin = null, shotImg = null, shotBusy = false, shotPaused = false;
// mode "calc": the calculator's Capture from Screen. Studyboard steps aside first so the screen behind it is in the picture,
// and the boxed part goes to the calculator (desk:calc-shot) instead of Quick Capture. shotHid: Studyboard was hidden for it.
let shotMode = "", shotHid = false;
function registerShotKey() {
  try { if (shotRegistered) globalShortcut.unregister(shotRegistered); } catch (e) {}
  shotRegistered = "";
  if (cfg.shot === false || shotPaused) return;
  try { if (globalShortcut.register(shotKey(), () => startShot())) shotRegistered = shotKey(); } catch (e) {}
}
// The calculator's own shortcut, only when no other app has it
const CALC_SHOT_KEY = "CommandOrControl+Shift+Alt+E";
let calcShotRegistered = "";
function registerCalcShotKey() {
  try { if (calcShotRegistered) globalShortcut.unregister(calcShotRegistered); } catch (e) {}
  calcShotRegistered = "";
  if (cfg.calcShot === false || SHOT_KEYS.includes(CALC_SHOT_KEY)) return;
  try { if (globalShortcut.register(CALC_SHOT_KEY, () => startShot("calc"))) calcShotRegistered = CALC_SHOT_KEY; } catch (e) {}
}
function shotNote(body) { showNote({ title: "Studyboard screenshot", body }); }
// Studyboard comes back after a calculator capture it stepped aside for (done, cancelled or failed)
function shotBack() { const hid = shotHid; shotHid = false; if (hid) { try { showMain(); } catch (e) {} } }
async function startShot(mode) {
  if (shotBusy || (shotWin && !shotWin.isDestroyed())) return;
  shotBusy = true; shotMode = mode === "calc" ? "calc" : ""; shotHid = false;
  const fail = body => { shotBusy = false; shotNote(body); if (shotMode === "calc") shotBack(); shotMode = ""; };
  try {
    if (process.platform === "darwin") {
      let st = "granted"; try { st = systemPreferences.getMediaAccessStatus("screen"); } catch (e) {}
      if (st === "denied" || st === "restricted") { fail("Allow Studyboard under System Settings > Privacy & Security > Screen Recording, then try again."); return; }
    }
    if (shotMode === "calc" && win && !win.isDestroyed() && win.isVisible() && !win.isMinimized()) {
      shotHid = true;
      if (process.platform === "darwin") win.hide(); else win.minimize();
      await new Promise(r => setTimeout(r, 400));   // until the window has gone from the screen
    }
    const d = screen.getDisplayNearestPoint(screen.getCursorScreenPoint()), sf = d.scaleFactor || 1;
    const sources = await desktopCapturer.getSources({ types: ["screen"], thumbnailSize: { width: Math.round(d.size.width * sf), height: Math.round(d.size.height * sf) } });
    const src = sources.find(x => String(x.display_id) === String(d.id)) || sources[0];
    if (!src || src.thumbnail.isEmpty()) { fail("Couldn't take a picture of the screen. Check that Studyboard is allowed to record the screen."); return; }
    shotImg = src.thumbnail;
    shotWin = new BrowserWindow({
      ...d.bounds, frame: false, resizable: false, movable: false, minimizable: false, maximizable: false, fullscreenable: false, skipTaskbar: true,
      alwaysOnTop: true, show: false, hasShadow: false, enableLargerThanScreen: true, backgroundColor: "#000000", title: "Studyboard Screenshot",
      webPreferences: { ...SAFE_PREFS, preload: path.join(WIDGET_DIR, "shot-preload.js"), spellcheck: false }
    });
    shotWin.setAlwaysOnTop(true, "screen-saver");
    shotWin.loadURL("app://widget/shot.html");
    shotWin.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
    shotWin.webContents.on("will-navigate", e => e.preventDefault());
    shotWin.webContents.on("will-redirect", e => e.preventDefault());
    shotWin.webContents.once("did-finish-load", () => {
      if (!shotWin || shotWin.isDestroyed()) return;
      shotWin.webContents.send("shot:init", shotImg.toDataURL(), shotMode);
      shotWin.show(); shotWin.focus();
    });
    shotWin.on("closed", () => { shotWin = null; shotImg = null; shotBusy = false; if (shotMode === "calc") shotBack(); shotMode = ""; });
  } catch (e) { fail("Couldn't take a picture of the screen."); }
}
function closeShot() { try { if (shotWin && !shotWin.isDestroyed()) shotWin.close(); } catch (e) {} }
const fromShot = e => !!(shotWin && !shotWin.isDestroyed() && e.sender === shotWin.webContents && topFrame(e) && isAppUrl(frameUrl(e), WIDGET_ORIGIN));
ipcMain.on("shot:cancel", e => { if (fromShot(e)) closeShot(); });
ipcMain.on("shot:done", (e, r) => {
  if (!fromShot(e)) return;
  const img = shotImg, calc = shotMode === "calc"; closeShot();
  try {
    if (!img || !r || typeof r !== "object") return;
    const f = v => Math.max(0, Math.min(1, Number(v) || 0)), { width, height } = img.getSize();
    const x = Math.round(f(r.x) * width), y = Math.round(f(r.y) * height);
    const w = Math.max(1, Math.min(width - x, Math.round(f(r.w) * width))), h = Math.max(1, Math.min(height - y, Math.round(f(r.h) * height)));
    if (w < 8 || h < 8) return;
    const out = (x === 0 && y === 0 && w === width && h === height ? img : img.crop({ x, y, width: w, height: h })).toJPEG(92);
    if (!out || !out.length || out.length > 40 * 1024 * 1024) return;
    showMain(); toPage(calc ? "desk:calc-shot" : "desk:screenshot", out);
  } catch (err) { shotNote("Couldn't use that part of the screen."); }
});
// The Try it button on the settings page
// ---------- Mac App Store: Studyboard Pro through Apple's in-app purchase ----------
// The page asks (preload iap.*); Apple's own sheet takes the payment; the page then hands Apple's receipt to RevenueCat, whose
// webhook switches Pro on (supabase-functions/billing-webhook), the same as on iPhone. Only in the Mac App Store build.
if (IS_MAS) {
  const { inAppPurchase } = require("electron");
  const waiting = new Map();   // product id -> resolve, for the purchase in progress
  const PID = /^[A-Za-z0-9._-]{1,100}$/;
  inAppPurchase.on("transactions-updated", (event, txs) => {
    for (const t of txs || []) {
      const pid = t && t.payment && t.payment.productIdentifier, w = waiting.get(pid), st = t && t.transactionState;
      if (st === "purchased" || st === "restored") {
        try { inAppPurchase.finishTransactionByDate(t.transactionDate); } catch (e) {}
        if (w) { waiting.delete(pid); w({ status: "success" }); }
      } else if (st === "failed") {
        try { inAppPurchase.finishTransactionByDate(t.transactionDate); } catch (e) {}
        // Apple's code 2 is "the person cancelled"
        if (w) { waiting.delete(pid); w(t.errorCode === 2 ? { status: "cancelled" } : { status: "error", message: "The purchase didn't go through. You weren't charged." }); }
      } else if (st === "deferred" && w) {
        waiting.delete(pid); w({ status: "error", message: "The purchase is waiting for approval (Ask to Buy). Pro turns on when it's approved." });
      }
    }
  });
  // [{id, title, price}] for the ids Apple sells in this person's App Store country (none: not sold there)
  ipcMain.handle("iap:products", async (e, ids) => {
    if (!fromMain(e) || !Array.isArray(ids)) return [];
    try {
      const list = await inAppPurchase.getProducts(ids.filter(x => typeof x === "string" && PID.test(x)).slice(0, 10));
      return (list || []).map(p => ({ id: p.productIdentifier, title: p.localizedTitle, price: p.formattedPrice }));
    } catch (err) { return []; }
  });
  // {status: "success" | "cancelled" | "error" | "timeout", message?}
  ipcMain.handle("iap:buy", (e, id, user) => new Promise(resolve => {
    if (!fromMain(e) || typeof id !== "string" || !PID.test(id)) return resolve({ status: "error", message: "That plan isn't available right now." });
    if (!inAppPurchase.canMakePayments()) return resolve({ status: "error", message: "Purchases are turned off on this Mac (Screen Time > Content & Privacy)." });
    const prev = waiting.get(id); if (prev) prev({ status: "error", message: "Another purchase was started." });
    waiting.set(id, resolve);
    const opts = { quantity: 1 };
    if (typeof user === "string" && /^[0-9a-f-]{36}$/i.test(user)) opts.username = user;
    inAppPurchase.purchaseProduct(id, opts).then(added => { if (!added && waiting.get(id) === resolve) { waiting.delete(id); resolve({ status: "error", message: "That plan isn't available right now." }); } },
      () => { if (waiting.get(id) === resolve) { waiting.delete(id); resolve({ status: "error", message: "The purchase didn't start. Try again." }); } });
    setTimeout(() => { if (waiting.get(id) === resolve) { waiting.delete(id); resolve({ status: "timeout" }); } }, 15 * 60000);
  }));
  // Asks Apple to send back earlier purchases (they arrive as "restored" above and update the receipt)
  ipcMain.handle("iap:restore", async e => {
    if (!fromMain(e)) return false;
    try { inAppPurchase.restoreCompletedTransactions(); } catch (err) { return false; }
    await new Promise(r => setTimeout(r, 6000));
    return true;
  });
  // Apple's receipt for this Mac's purchases, base64 ("" when there isn't one yet)
  ipcMain.handle("iap:receipt", async e => {
    if (!fromMain(e)) return "";
    try { const f = inAppPurchase.getReceiptURL(); return f && fs.existsSync(f) ? fs.readFileSync(f).toString("base64") : ""; } catch (err) { return ""; }
  });
}

// ---------- Sign in with Google or Apple ----------
// The provider's page opens in the computer's own browser (Google refuses sign-in inside apps' own windows) and returns to a
// one-time page served here on 127.0.0.1, which hands the result back to the app. Only one at a time; it closes after
// five minutes, or as soon as it's used. The fixed ports are the ones listed as allowed return addresses in Supabase.
const OAUTH_PORTS = [43821, 43822, 43823];
let oauthSrv = null, oauthDone = null, oauthPort = 0;
function oauthStop(result) {
  const d = oauthDone; oauthDone = null;
  if (oauthSrv) { try { oauthSrv.close(); } catch (e) {} oauthSrv = null; }
  if (d) d(result || null);
}
ipcMain.handle("auth:port", async e => {
  if (!fromMain(e)) return 0;
  oauthStop(null);
  const http = require("http");
  const page = (body, script) => `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Studyboard</title><body style="font:16px -apple-system,system-ui,sans-serif;display:grid;place-items:center;min-height:90vh;margin:0;color:#0F1F3D;background:#F7F9FC"><p>${body}</p>${script || ""}</body>`;
  for (const port of OAUTH_PORTS) {
    const srv = http.createServer((req, res) => {
      const u = new URL(req.url, "http://127.0.0.1");
      res.setHeader("cache-control", "no-store");
      if (u.pathname === "/auth") {
        // the result may be after a # (which browsers never send to a server), so this page passes the whole address on
        res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
        res.end(page("Signing you in…", '<script>location.replace("/done?u=" + encodeURIComponent(location.href))</script>'));
      } else if (u.pathname === "/done") {
        const back = String(u.searchParams.get("u") || "");
        const ok = /^http:\/\/127\.0\.0\.1:\d+\/auth[?#]/.test(back) && !/[?#&]error=/.test(back);
        res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
        res.end(page(ok ? "You're signed in. You can close this tab and go back to Studyboard." : "Sign-in didn't finish. You can close this tab and try again in Studyboard."));
        showMain(); oauthStop(back);
      } else { res.writeHead(404); res.end(); }
    });
    const up = await new Promise(r => { srv.once("error", () => r(false)); srv.listen(port, "127.0.0.1", () => r(true)); });
    if (up) { oauthSrv = srv; oauthPort = port; setTimeout(() => { if (oauthSrv === srv) oauthStop(null); }, 5 * 60000); return port; }
  }
  return 0;
});
// Opens the provider's sign-in page; resolves with the address it came back to, or null (closed, timed out)
ipcMain.handle("auth:open", (e, url) => {
  if (!fromMain(e) || !oauthSrv) return null;
  const u = safeExternal(url);
  if (!u || !u.startsWith("https://")) return null;
  return new Promise(resolve => { oauthDone = resolve; shell.openExternal(u).catch(() => oauthStop(null)); });
});

ipcMain.handle("shot:now", e => { if (!fromMain(e)) return false; setTimeout(() => startShot(), 250); return true; });
// The calculator's Capture from Screen: Studyboard steps aside, the same overlay comes up, the box goes back to the calculator
ipcMain.handle("shot:calc", e => { if (!fromMain(e) || shotBusy || (shotWin && !shotWin.isDestroyed())) return false; setTimeout(() => startShot("calc"), 150); return true; });

// Folder access for the page
/* The stronger on-device AI (Gemma 4 E4B, src/js/01-ai-device.js): downloaded by the app itself, not the page, once the student
   agrees. It carries on with the window closed (the app stays in the tray), resumes after sleep or a lost connection from where it
   stopped, is checked against its SHA-256 when done, and lives in the app's own folder, where nothing clears it. The page reads it
   from app://studioso/__ai-model/e4b.litertlm (served below). Only E4B files from litert-community's repository on Hugging Face (its LiteRT-LM
   build of Google's Gemma) can be asked for; they come from Studyboard's own copy of that file when it has it (checked against the same SHA-256). */
const os = require("os"), crypto = require("crypto");
const AIM_URL = /^https:\/\/huggingface\.co\/litert-community\/gemma-4-E4B-it-litert-lm\/resolve\/main\/[\w.-]+\.litertlm$/;
const aimDir = () => path.join(app.getPath("userData"), "ai-models");
const aimFile = () => path.join(aimDir(), "gemma-4-e4b.litertlm"), aimPart = () => aimFile() + ".partial", aimMeta = () => path.join(aimDir(), "gemma-4-e4b.json");
let aimJob = null, aimRetry = null, aimLastSent = 0;
// aimFull: the last try ran out of disk space (the page says so); aimAgain: Resume was pressed before the paused download had stopped
let aimFull = false, aimAgain = false;
// Studyboard's own copy of the model (cloudflare/ai-model): <AIM_MIRROR><first 8 of its SHA-256>/c0000.bin, c0001.bin, ... 16 MiB each
const AIM_MIRROR = "https://studyboard-ai-model.connor-pelkmans.workers.dev/e4b/", AIM_CHUNK = 16 * 1024 * 1024, AIM_PARALLEL = 4;
const aimInFlight = {};
const aimReadMeta = () => { try { return JSON.parse(fs.readFileSync(aimMeta(), "utf8")); } catch (e) { return null; } };
const aimSize = p => { try { return fs.statSync(p).size; } catch (e) { return 0; } };
function aimInfo(){
  const m = aimReadMeta(), done = !!(m && m.verified && aimSize(aimFile()) === m.size);
  return { ram: os.totalmem(), size: m ? m.size : 0, have: done ? m.size : Math.min(m ? m.size : 0, aimSize(aimPart()) + Object.values(aimInFlight).reduce((t, x) => t + x, 0)), done, running: !!aimJob, paused: !!(m && m.paused), full: aimFull };
}
function aimTell(force){
  if (!force && Date.now() - aimLastSent < 1000) return; aimLastSent = Date.now();
  try { if (win && !win.isDestroyed()) win.webContents.send("ai:model:progress", aimInfo()); } catch (e) {}
}
async function aimSha(p){ return new Promise((ok, no) => { const h = crypto.createHash("sha256"); fs.createReadStream(p).on("data", d => h.update(d)).on("error", no).on("end", () => ok(h.digest("hex"))); }); }
async function aimRun(){
  const m = aimReadMeta(); if (!m || m.paused || aimJob) return;
  if (aimInfo().done) { aimTell(true); return; }
  const ac = new AbortController(); aimJob = ac; aimFull = false;
  // a wait between tries, cut short by Pause
  const rest = ms => new Promise(res => { const end = () => { clearTimeout(t); ac.signal.removeEventListener("abort", end); res(); }, t = setTimeout(end, ms); ac.signal.addEventListener("abort", end, { once: true }); });
  // While it downloads, macOS mustn't put Studyboard to sleep: with its window closed it's an app nobody can see, and App Nap then
  // slows its network and timers to a crawl (why the same download took far longer on a Mac than on Windows). Ends with the download
  let awake = -1; try { awake = powerSaveBlocker.start("prevent-app-suspension"); } catch (e) {}
  try {
    await fsp.mkdir(aimDir(), { recursive: true });
    let have = aimSize(aimPart());
    if (have > m.size) { await fsp.unlink(aimPart()).catch(() => {}); have = 0; }
    if (have < m.size) {
      // From Studyboard's own copy (the same file in 16 MiB pieces on Cloudflare, cloudflare/ai-model), four pieces at a time: one
      // connection to Hugging Face is often far slower than the student's internet, which made this 3.3 GB download take hours.
      // A piece the copy can't give comes from Hugging Face instead. Pieces are added to the file in order, so a download that
      // stops picks up at the last whole piece (and the SHA-256 check below catches anything wrong)
      const C = AIM_CHUNK; if (have % C) { await fsp.truncate(aimPart(), have - (have % C)); have -= have % C; }
      const n = Math.ceil(m.size / C), mirror = m.sha256 ? `${AIM_MIRROR}${m.sha256.slice(0, 8)}/` : "";
      const piece = async k => {
        const a = k * C, want = Math.min(m.size, a + C) - a;
        for (let t = 0; t < 4; t++) {
          if (ac.signal.aborted) throw new Error("paused");
          const fromMirror = mirror && t % 2 === 0, cut = new AbortController(), stop = () => cut.abort();
          let stall = setTimeout(stop, 60000); ac.signal.addEventListener("abort", stop, { once: true });
          try {
            const r = await net.fetch(fromMirror ? `${mirror}c${String(k).padStart(4, "0")}.bin` : m.url, { headers: fromMirror ? {} : { Range: `bytes=${a}-${a + want - 1}` }, signal: cut.signal });
            if (!(r.status === 200 || r.status === 206)) throw new Error("HTTP " + r.status);
            const parts = [], reader = r.body.getReader(); let got = 0;
            for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(Buffer.from(value)); got += value.length; aimInFlight[k] = got; clearTimeout(stall); stall = setTimeout(stop, 60000); aimTell(); }
            if (got !== want) throw new Error("short piece");
            return Buffer.concat(parts, got);
          } catch (e) {
            if (ac.signal.aborted) throw e;
            await rest([1000, 15000, 60000, 60000][t]);
          } finally { clearTimeout(stall); ac.signal.removeEventListener("abort", stop); delete aimInFlight[k]; }
        }
        throw new Error("piece " + k);
      };
      const out = fs.createWriteStream(aimPart(), { flags: "a" }), ahead = new Map();
      // a full disk is told here: with no listener it showed the app's error box, and the download never ended or tried again
      let outErr = null; out.on("error", err => { outErr = err; });
      let next = have / C;
      const ask = k => { if (k < n && !ahead.has(k)) { const p = piece(k); p.catch(() => {}); ahead.set(k, p); } };
      try {
        for (; next < n; next++) {
          for (let k = next; k < next + AIM_PARALLEL; k++) ask(k);
          const buf = await ahead.get(next); ahead.delete(next);
          // (a stream that failed never drains; it closes)
          if (!outErr && !out.write(buf)) await new Promise(res => { const f = () => { out.off("drain", f); out.off("close", f); res(); }; out.on("drain", f); out.on("close", f); });
          if (outErr) throw outErr;
          aimTell();
        }
      } finally { for (const p of ahead.values()) p.catch(() => {}); if (!out.closed) await new Promise(res => { out.once("close", res); if (!out.destroyed) out.end(); }); }
      if (outErr) throw outErr;
    }
    if (aimSize(aimPart()) !== m.size) throw new Error("incomplete");
    // the whole file, checked against the published fingerprint: a damaged download starts over
    if (m.sha256 && (await aimSha(aimPart())) !== m.sha256) { await fsp.unlink(aimPart()).catch(() => {}); throw new Error("checksum"); }
    await fsp.rename(aimPart(), aimFile());
    fs.writeFileSync(aimMeta(), JSON.stringify(Object.assign({}, m, { verified: true })));
    aimTell(true);
  } catch (e) {
    // no room left: it waits for Try Again (or the next start) instead of fetching the same pieces again every minute
    aimFull = !!(e && (e.code === "ENOSPC" || e.code === "EDQUOT"));
    if (aimFull) ac.abort();
    if (!ac.signal.aborted) { clearTimeout(aimRetry); aimRetry = setTimeout(() => aimRun().catch(() => {}), 60000); }
  } finally { aimJob = null; try { if (awake >= 0 && powerSaveBlocker.isStarted(awake)) powerSaveBlocker.stop(awake); } catch (e) {} aimTell(true); if (aimAgain) { aimAgain = false; aimRun().catch(() => {}); } }
}
ipcMain.handle("ai:model:info", e => fromMain(e) ? aimInfo() : null);
ipcMain.handle("ai:model:start", async (e, o) => {
  if (!fromMain(e) || !o || !AIM_URL.test(String(o.url || "")) || !(Number(o.size) > 1e8 && Number(o.size) < 2e10) || (o.sha256 && !/^[0-9a-f]{64}$/.test(o.sha256))) return false;
  await fsp.mkdir(aimDir(), { recursive: true });
  const cur = aimReadMeta();
  // a different file than before: start over
  if (cur && (cur.url !== o.url || cur.size !== Number(o.size))) { await fsp.unlink(aimPart()).catch(() => {}); await fsp.unlink(aimFile()).catch(() => {}); }
  fs.writeFileSync(aimMeta(), JSON.stringify({ url: o.url, size: Number(o.size), sha256: o.sha256 || "", verified: !!(cur && cur.verified && cur.url === o.url), paused: false }));
  // Pause then Resume at once: the paused download is still stopping, so the new one starts when it has
  if (aimJob && aimJob.signal.aborted) aimAgain = true; else aimRun().catch(() => {});
  return true;
});
ipcMain.handle("ai:model:pause", e => { if (!fromMain(e)) return false; aimAgain = false; const m = aimReadMeta(); if (m) fs.writeFileSync(aimMeta(), JSON.stringify(Object.assign(m, { paused: true }))); if (aimJob) aimJob.abort(); clearTimeout(aimRetry); return true; });
ipcMain.handle("ai:model:remove", async e => { if (!fromMain(e)) return false; aimAgain = false; aimFull = false; if (aimJob) aimJob.abort(); clearTimeout(aimRetry); for (const p of [aimFile(), aimPart(), aimMeta()]) await fsp.unlink(p).catch(() => {}); aimTell(true); return true; });
// picked up again after the computer wakes or the app starts
app.whenReady().then(() => { setTimeout(() => aimRun().catch(() => {}), 20000); try { powerMonitor.on("resume", () => setTimeout(() => aimRun().catch(() => {}), 15000)); } catch (e) {} });
// The downloaded model, to the page (with Range, which LiteRT-LM may use)
async function aimServe(req){
  const m = aimReadMeta(); if (!m || !m.verified) return new Response("Not found", { status: 404 });
  const size = aimSize(aimFile()); if (size !== m.size) return new Response("Not found", { status: 404 });
  const { Readable } = require("stream");
  const rg = /bytes=(\d+)-(\d*)/.exec(req.headers.get("Range") || "");
  const a = rg ? Number(rg[1]) : 0, b = rg && rg[2] ? Math.min(size - 1, Number(rg[2])) : size - 1;
  if (a > b || a >= size) return new Response("", { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  const h = { "Content-Type": "application/octet-stream", "Content-Length": String(b - a + 1), "Accept-Ranges": "bytes", "Cache-Control": "no-store" };
  if (rg) h["Content-Range"] = `bytes ${a}-${b}/${size}`;
  return new Response(Readable.toWeb(fs.createReadStream(aimFile(), { start: a, end: b })), { status: rg ? 206 : 200, headers: h });
}

ipcMain.handle("dir:get", e => fromMain(e) ? dataRoot() : null);
ipcMain.handle("dir:open", async (e, rel) => { if (!fromMain(e)) return "denied"; await ensureRoot(); return openSafely(resolveRel(rel || "")); });
ipcMain.handle("dir:choose", async e => fromMain(e) ? chooseDataDir() : null);
// {path, chosen, inContainer, lost}
ipcMain.handle("dir:info", e => fromMain(e) ? { path: dataRoot(), chosen: !!cfg.dataDir && !dataDirLost, inContainer: IS_MAS && (!cfg.dataDir || dataDirLost), lost: dataDirLost || docsLost } : null);
let choosing = null;
function chooseDataDir() {
  if (!choosing) choosing = pickDataDir().finally(() => { choosing = null; });
  return choosing;
}
async function pickDataDir() {
  const r = await dialog.showOpenDialog(win && !win.isDestroyed() ? win : undefined, { title: "Choose where Studyboard keeps your things", defaultPath: dataRoot(), properties: ["openDirectory", "createDirectory"], buttonLabel: "Use This Folder", securityScopedBookmarks: IS_MAS });
  if (r.canceled || !r.filePaths[0]) return null;
  const bookmark = IS_MAS && r.bookmarks && r.bookmarks[0] ? r.bookmarks[0] : null;
  let stopNew = null;
  if (bookmark) { try { stopNew = app.startAccessingSecurityScopedResource(bookmark); } catch (e) { stopNew = null; } }
  const adopt = () => {
    if (!bookmark) return;
    const prev = stopBookmark; stopBookmark = stopNew; cfg.dataDirBookmark = bookmark;
    try { if (prev) prev(); } catch (e) {}
  };
  let target = r.filePaths[0];
  if (!/^(studyboard|studioso)$/i.test(path.basename(target))) target = path.join(target, "Studyboard");
  const old = dataRoot();
  try {
    if (path.resolve(target) !== path.resolve(old)) {
      await fsp.mkdir(target, { recursive: true });
      try { await fsp.cp(old, target, { recursive: true, force: false, errorOnExist: false }); } catch (e) {}
    }
  } catch (e) { try { if (stopNew) stopNew(); } catch (x) {} throw e; }
  adopt();
  cfg.dataDir = target; dataDirLost = false; docsLost = false; writeCfg(cfg); await ensureRoot();
  return target;
}
// Mac App Store build
function masFolderPrompt() {
  if (!IS_MAS || (!dataDirLost && (cfg.dataDir || cfg.masFolderAsked))) return;
  const w = win; if (!w || w.isDestroyed()) return;
  const ask = () => setTimeout(async () => {
    if (!w || w.isDestroyed() || choosing) return;
    const r = await dialog.showMessageBox(w, { type: "info", buttons: ["Choose Folder\u2026", "Keep It Inside the App"], defaultId: 0, cancelId: 1,
      message: dataDirLost ? "Studyboard can't reach its folder" : "Where should Studyboard keep your things?",
      detail: (dataDirLost ? `${cfg.dataDir} couldn't be opened, so Studyboard is saving to its own app folder for now. ` : "Studyboard keeps your data, daily backups and files in a folder on this Mac. Right now that is inside the app's own storage, which Finder doesn't show. ") +
        "Choose a folder (for example in Documents or iCloud Drive) to keep them where you can see them. You can change this any time in Settings." }).catch(() => ({ response: 1 }));
    cfg.masFolderAsked = true; writeCfg(cfg);
    if (r.response === 0) { const p = await chooseDataDir().catch(() => null); if (p) showNote({ title: "Studyboard Folder Changed", body: `Studyboard now keeps your things in ${p}.` }); }
  }, 1200);
  if (w.isVisible()) ask(); else w.once("show", ask);
}
// Microsoft Store build: the website's installer (NSIS, per user) may also be on this computer. Both answer studyboard:// links and share one
// folder for your things, so say once which one to remove
function dupInstallNote() {
  if (!IS_MSSTORE || cfg.dupInstallNoted) return;
  try {
    const exe = path.join(process.env.LOCALAPPDATA || "", "Programs", "Studyboard", "Studyboard.exe");
    if (!process.env.LOCALAPPDATA || !fs.existsSync(exe)) return;
    cfg.dupInstallNoted = true; writeCfg(cfg);
    const say = () => showNote({ title: "Studyboard Is Installed Twice", body: "The version from the Studyboard website is also on this computer. Remove it in Settings, Apps, Installed apps (your things stay); this Microsoft Store version updates itself." });
    if (win && !win.isDestroyed() && win.isVisible()) setTimeout(say, 3000); else if (win) win.once("show", () => setTimeout(say, 3000));
  } catch (e) {}
}
// Website downloads don't update themselves
const UPDATE_API = "https://api.github.com/repos/connorpelkmans/installers/releases/latest";
const DOWNLOAD_PAGE = "https://studyboardapp.com/website/#download";
const verParts = v => String(v || "").replace(/^v/i, "").split(/[.+-]/).slice(0, 3).map(n => parseInt(n, 10) || 0);
const verNewer = (a, b) => { const x = verParts(a), y = verParts(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };
// The installer itself for this computer (the website's Windows button leads to the Microsoft Store, which would install a second copy)
function updateAsset(j) {
  const want = process.platform === "win32" ? /^Studyboard-Setup-\d+\.\d+\.\d+\.exe$/ : process.platform === "darwin" ? (process.arch === "arm64" ? /^Studyboard-\d+\.\d+\.\d+-mac\.dmg$/ : /^Studyboard-\d+\.\d+\.\d+-mac-intel\.dmg$/) : null;
  // the universal Mac DMG (M-series and Intel) comes first when the release has one
  const uni = process.platform === "darwin" ? /^Studyboard-\d+\.\d+\.\d+-mac-universal\.dmg$/ : null;
  const pick = re => re && Array.isArray(j.assets) ? j.assets.find(x => x && re.test(String(x.name))) : null;
  const a = pick(uni) || pick(want);
  const u = a && safeExternal(a.browser_download_url);
  return u && u.startsWith("https://github.com/connorpelkmans/installers/releases/download/") ? u : DOWNLOAD_PAGE;
}
// Shown in Settings, Widgets and Desktop until this version is installed ("ready" once it has been fetched and only a restart is left)
const updateInfo = () => { const u = cfg.update; return u && typeof u.version === "string" && verNewer(u.version, app.getVersion()) ? { version: u.version, url: safeExternal(u.url) || DOWNLOAD_PAGE, current: app.getVersion(), ready: !!updReady && !verNewer(u.version, updReady) } : null; };
// The app updates itself: the new version is fetched in the background (electron-updater checks it against the release's
// checksum and this app's code signature) and "Restart to Update" swaps it in; it also goes in by itself the next time the app
// is quit. Where that can't work (a release without update files, an unsigned build, the module missing) the older way stays:
// a notification that opens the download.
let updater = null, updaterOff = false, updReady = "", updating = false;
function autoUpdater() {
  if (updater || updaterOff) return updater;
  if (IS_DEV || IS_MAS || IS_MSSTORE || (process.platform !== "win32" && process.platform !== "darwin")) { updaterOff = true; return null; }
  try {
    const u = require("electron-updater").autoUpdater;
    u.autoDownload = true; u.autoInstallOnAppQuit = true; u.allowPrerelease = false; u.allowDowngrade = false; u.logger = null;
    u.on("update-downloaded", info => {
      const v = String((info && info.version) || "").replace(/^v/i, "");
      if (!/^\d+\.\d+\.\d+$/.test(v) || !verNewer(v, app.getVersion())) return;
      updReady = v;
      if (!cfg.update || verNewer(v, cfg.update.version)) { cfg.update = { version: v, url: DOWNLOAD_PAGE }; writeCfg(cfg); }
      // the open app says so itself (a notice with Restart to Update); otherwise a notification does
      if (win && !win.isDestroyed() && win.isVisible()) { sendAction("update-ready", v, true); return; }
      if (cfg.updateReadyNotedFor === v || !Notification.isSupported()) return;
      const n = new Notification({ title: "Studyboard " + v + " Is Ready", body: "Click to restart Studyboard and finish updating. Your things stay where they are.", icon: process.platform === "darwin" ? undefined : ICON });
      const drop = () => { const i = liveNotes.indexOf(n); if (i >= 0) liveNotes.splice(i, 1); };
      n.on("click", () => { drop(); installUpdate(); });
      n.on("show", () => { if (cfg.updateReadyNotedFor !== v) { cfg.updateReadyNotedFor = v; writeCfg(cfg); } });
      n.on("close", drop); n.on("failed", drop);
      liveNotes.push(n); n.show();
    });
    // fetching it failed: offer the download instead
    u.on("error", () => { if (!updReady && cfg.update) updateNote(cfg.update.version, cfg.update.url); });
    updater = u;
  } catch (e) { updaterOff = true; }
  return updater;
}
// True when the updater has taken this version on (it is being fetched, or already is)
async function autoUpdate() {
  const u = autoUpdater(); if (!u) return false;
  try { const r = await u.checkForUpdates(); return !!(r && r.updateInfo && verNewer(String(r.updateInfo.version || ""), app.getVersion())); } catch (e) { return false; }
}
function installUpdate() {
  if (!updater || !updReady || updating) return false;
  updating = true; quitting = true;
  // the page saves first, as on any quit (see finishClose)
  if (win && !win.isDestroyed() && !flushed) win.close();
  else { try { updater.quitAndInstall(true, true); } catch (err) { updating = false; app.quit(); } }
  return true;
}
let updNoting = "";
function updateNote(latest, url) {
  if (!latest || updNoting === latest) return;
  updNoting = latest;
  if (!Notification.isSupported()) return;
  const n = new Notification({ title: "A New Studyboard Is Ready", body: `Version ${latest} is out (you have ${app.getVersion()}). Click to download it; your things stay where they are.`, icon: process.platform === "darwin" ? undefined : ICON });
  const drop = () => { const i = liveNotes.indexOf(n); if (i >= 0) liveNotes.splice(i, 1); };
  n.on("click", () => { drop(); openExternalSafe(url); });
  // seen only once it has actually shown, so a notification that failed comes back with the next check
  n.on("show", () => { if (cfg.updateNotedFor !== latest) { cfg.updateNotedFor = latest; writeCfg(cfg); } });
  n.on("close", drop); n.on("failed", drop);
  liveNotes.push(n); n.show();
}
async function updateCheck() {
  if (IS_DEV || IS_MAS || IS_MSSTORE) return;
  if (Date.now() - (cfg.updateCheckedAt || 0) < 20 * 3600e3) {
    // an update found earlier and not put in yet (the app was closed another way): have it ready again
    if (!updReady && updateInfo()) autoUpdate();
    return;
  }
  try {
    const r = await net.fetch(UPDATE_API, { headers: { Accept: "application/vnd.github+json", "User-Agent": "Studyboard/" + app.getVersion() } });
    if (!r.ok) return;
    const j = await r.json(), latest = j && !j.draft && !j.prerelease && /^v?\d+\.\d+\.\d+$/.test(String(j.tag_name || "")) ? String(j.tag_name).replace(/^v/i, "") : "";
    cfg.updateCheckedAt = Date.now();
    if (latest && verNewer(latest, app.getVersion())) cfg.update = { version: latest, url: updateAsset(j) }; else delete cfg.update;
    writeCfg(cfg);
    if (!cfg.update) return;
    if (await autoUpdate()) return;
    updateNote(latest, cfg.update.url);
  } catch (e) {}
}
// One file per call
const MAX_WRITE = 512 * 1024 * 1024;
ipcMain.handle("fs:mkdir", async (e, rel) => { if (!fromMain(e)) return false; await fsp.mkdir(resolveRel(rel), { recursive: true }); return true; });
ipcMain.handle("fs:exists", async (e, rel) => { if (!fromMain(e)) return false; try { await fsp.access(resolveRel(rel)); return true; } catch (err) { return false; } });
// Files that came from the internet
const motwOrigin = opts => {
  if (!opts || typeof opts !== "object") return null;
  if (typeof opts.origin === "string" && opts.origin.length <= 2048) {
    try { const u = new URL(opts.origin); if (u.protocol === "https:" && !u.username && !u.password && /^[a-z0-9.:[\]-]+$/i.test(u.host)) return u.origin; } catch (err) {}
  }
  return opts.untrusted === true || opts.origin !== undefined ? "about:internet" : null;
};
async function markDownloaded(target, origin) {
  try {
    if (process.platform === "win32") await fsp.writeFile(target + ":Zone.Identifier", `[ZoneTransfer]\r\nZoneId=3\r\nHostUrl=${origin}\r\n`);
    else if (process.platform === "darwin") {
      const { execFile } = require("child_process");
      await new Promise(resolve => execFile("/usr/bin/xattr", ["-w", "com.apple.quarantine", `0081;${Math.floor(Date.now() / 1000).toString(16)};Studyboard;`, target], { timeout: 5000 }, () => resolve()));
    }
  } catch (err) {}
}
ipcMain.handle("fs:write", async (e, rel, data, opts) => {
  if (!fromMain(e)) return false;
  const origin = motwOrigin(opts);
  const isBin = data instanceof Uint8Array || data instanceof ArrayBuffer;
  if (typeof data !== "string" && !isBin) throw new Error("Bad data");
  if ((typeof data === "string" ? Buffer.byteLength(data) : data.byteLength) > MAX_WRITE) throw new Error("File too large");
  const p = resolveRel(rel);
  if (p === path.resolve(dataRoot())) throw new Error("Bad path");
  await fsp.mkdir(path.dirname(p), { recursive: true });
  const dir = await fsp.realpath(path.dirname(p));
  if (!(await insideRoot(dir))) throw new Error("Path outside the Studyboard folder");
  const target = path.join(dir, path.basename(p)), tmp = target + ".partial";
  const st = await fsp.lstat(target).catch(() => null);
  if (st && !st.isFile()) throw new Error("Not a plain file");
  const tst = await fsp.lstat(tmp).catch(() => null);
  if (tst) { if (tst.isDirectory()) throw new Error("Not a plain file"); await fsp.unlink(tmp); }
  const fh = await fsp.open(tmp, "wx");
  try {
    try { await fh.writeFile(typeof data === "string" ? data : Buffer.from(data instanceof ArrayBuffer ? new Uint8Array(data) : data)); await fh.sync(); } finally { await fh.close(); }
    await fsp.rename(tmp, target);
  } catch (err) { await fsp.unlink(tmp).catch(() => {}); throw err; }
  if (origin) await markDownloaded(target, origin);
  return true;
});
ipcMain.handle("fs:read", async (e, rel) => { if (!fromMain(e)) return null; try { return new Uint8Array(await fsp.readFile(resolveRel(rel))); } catch (err) { return null; } });
ipcMain.handle("fs:list", async (e, rel) => { if (!fromMain(e)) return []; try { return (await fsp.readdir(resolveRel(rel), { withFileTypes: true })).map(d => ({ name: d.name, dir: d.isDirectory() })); } catch (err) { return []; } });
ipcMain.handle("fs:remove", async (e, rel) => {
  if (!fromMain(e)) return false;
  const p = resolveRel(rel);
  if (!/Daily backups[\\/]+(studioso|studyboard)-\d{4}-\d{2}-\d{2}\.json$/.test(p)) return false;
  try { await fsp.unlink(p); return true; } catch (err) { return false; }
});
ipcMain.handle("fs:open", async (e, rel) => fromMain(e) ? openSafely(resolveRel(rel)) : "denied");
// After the final save
function finishClose() {
  if (flushed) return; flushed = true; if (win && !win.isDestroyed()) win.close();
  // "Restart to Update": the saved app hands over to the updater, which swaps the new version in and opens it again
  if (updating) { setTimeout(() => { try { updater.quitAndInstall(true, true); } catch (err) { app.quit(); } }, 50); return; }
  if (quitting) setTimeout(() => app.quit(), 50);
}
ipcMain.on("app:flushed", e => { if (fromMain(e)) finishClose(); });
app.on("before-quit", () => { quitting = true; });
// The window buttons' strip takes the colour of what is under it
ipcMain.on("app:titlebar", (e, color, symbol) => {
  if (!fromMain(e) || !win || process.platform === "darwin" || !/^#[0-9a-f]{3,8}$/i.test(String(color))) return;
  const sym = /^#[0-9a-f]{3,8}$/i.test(String(symbol)) ? String(symbol) : "#FFFFFF";
  try { win.setTitleBarOverlay({ color, symbolColor: sym }); } catch (err) {}
});
// Full screen: F11 (Windows and Linux) or Ctrl+Cmd+F (Mac), the View menu
ipcMain.handle("app:fullscreen", (e, on) => {
  if (!fromMain(e) || !win || win.isDestroyed()) return false;
  win.setFullScreen(on === undefined || on === null ? !win.isFullScreen() : !!on);
  return win.isFullScreen();
});

// Printing
let lastPdf = "";
ipcMain.handle("app:pdf", async (e, o) => {
  if (!fromMain(e) || !win || win.isDestroyed()) return { ok: false };
  const opts = o && typeof o === "object" ? o : {};
  const name = String(opts.name || "Studyboard").replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80) || "Studyboard";
  let pdf;
  try { pdf = await win.webContents.printToPDF({ pageSize: opts.paper === "a4" ? "A4" : "Letter", printBackground: true, preferCSSPageSize: true }); }
  catch (err) { return { ok: false, error: "pdf" }; }
  try {
    if (opts.mode === "save") {
      const r = await dialog.showSaveDialog(win, { title: "Save as PDF", defaultPath: path.join(app.getPath("documents"), name + ".pdf"), filters: [{ name: "PDF", extensions: ["pdf"] }] });
      if (r.canceled || !r.filePath) return { ok: false, cancelled: true };
      fs.writeFileSync(r.filePath, pdf); lastPdf = r.filePath;
      return { ok: true, saved: true, name: path.basename(r.filePath) };
    }
    const f = path.join(app.getPath("temp"), "Studyboard - " + name + ".pdf");
    fs.writeFileSync(f, pdf);
    const err = await shell.openPath(f);
    return err ? { ok: false, error: String(err).slice(0, 200) } : { ok: true, opened: true };
  } catch (err) { return { ok: false, error: String(err && err.message || err).slice(0, 200) }; }
});
// Opens the PDF that was just saved
ipcMain.handle("app:pdf-open", async e => { if (!fromMain(e) || !lastPdf) return false; return !(await shell.openPath(lastPdf)); });

// Brightspace, Canvas and Blackboard
require("./lms").register(() => win, fromMain);

// Secrets (encrypted with the operating system's keychain via safeStorage)
const SECRET_NAME = /^[a-z0-9:_-]{1,64}$/;
const SECRET_FILE = "studyboard-secrets.json";
const secretsOn = () => { try { return safeStorage.isEncryptionAvailable() && !(process.platform === "linux" && safeStorage.getSelectedStorageBackend && safeStorage.getSelectedStorageBackend() === "basic_text"); } catch (e) { return false; } };
const readSecrets = () => { const o = readJson(SECRET_FILE, {}); return o && typeof o === "object" && !Array.isArray(o) ? o : {}; };
ipcMain.handle("secret:available", e => fromMain(e) && secretsOn());
// The plain value goes back to the page that stored it
const BLOCK_OK = STORE === "direct" && ["darwin", "win32", "linux"].includes(process.platform);
const HOSTS = process.platform === "win32" ? path.join(process.env.SystemRoot || "C:\\Windows", "System32", "drivers", "etc", "hosts") : "/etc/hosts";
const BLK_A = "# >>> Studyboard focus block until ", BLK_B = "# <<< Studyboard focus block";
const DOMAIN_RE = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/;
function blockDomains(list) {
  const out = new Set();
  (Array.isArray(list) ? list : []).slice(0, 40).forEach(x => {
    const d = String(x || "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "").replace(/^www\./, "");
    if (DOMAIN_RE.test(d) && d !== "localhost" && !/(^|\.)(studyboardapp\.com|supabase\.co|apple\.com|microsoft\.com|windowsupdate\.com)$/.test(d)) { out.add(d); out.add("www." + d); }
  });
  return [...out].slice(0, 60);
}
const stripBlock = text => String(text || "").replace(/\r?\n?# >>> Studyboard focus block until \d+[\s\S]*?# <<< Studyboard focus block[^\n]*\r?\n?/g, "\n").replace(/\n{3,}/g, "\n\n");
function readBlock() {
  try { const t = fs.readFileSync(HOSTS, "utf8"), m = /# >>> Studyboard focus block until (\d+)/.exec(t); return m ? { until: Number(m[1]) } : null; } catch (e) { return null; }
}
// The prepared file sits in a folder the person (and so any program they run) can write to
// until: the end written in the block this run puts in. When its time is up it takes out that block only, so a session that was resumed
// or started again meanwhile keeps its own (0 = nothing to take out later)
function runElevated(prepared, seconds, sha256, until) {
  const { execFile } = require("child_process"), end = String(Math.max(0, Math.round(Number(until) || 0)));
  const secs = Math.max(60, Math.min(6 * 3600, Math.round(Number(seconds) || 0)));
  const hash = /^[0-9a-f]{64}$/.test(String(sha256)) ? String(sha256) : "";
  return new Promise(resolve => {
    if (!hash) { resolve("failed"); return; }
    const done = (err, out, errText) => resolve(err ? (err.code === 126 || err.code === 127 || /cancel|denied|dismissed|-128/i.test(String(errText || "")) ? "cancelled" : "failed") : "ok");
    const verify = sum => 't=$(mktemp /etc/.studyboard-hosts.XXXXXX) || exit 3; if ! cat -- "$1" > "$t"; then rm -f "$t"; exit 3; fi; ' +
      'h=$(' + sum + ' "$t" | cut -d " " -f 1); if [ "$h" != "$3" ]; then rm -f "$t"; exit 3; fi; cat "$t" > /etc/hosts; rm -f "$t"; ';
    if (process.platform === "darwin") {
      const sh = verify("/usr/bin/shasum -a 256") + 'dscacheutil -flushcache; killall -HUP mDNSResponder; ( sleep "$2"; /usr/bin/sed -i "" "/# >>> Studyboard focus block until $4\\$/,/# <<< Studyboard focus block/d" /etc/hosts; dscacheutil -flushcache; killall -HUP mDNSResponder ) >/dev/null 2>&1 &';
      execFile("/usr/bin/osascript", ["-e", "on run argv", "-e", `do shell script "/bin/sh -c " & quoted form of (item 1 of argv) & " sh " & quoted form of (item 2 of argv) & " " & (item 3 of argv) & " " & quoted form of (item 4 of argv) & " " & (item 5 of argv) with administrator privileges with prompt "Studyboard needs your password to block distracting sites during this focus session."`, "-e", "end run", sh, prepared, String(secs), hash, end], { timeout: 120000 }, done);
    } else if (process.platform === "linux") {
      const sh = verify("sha256sum") + '( sleep "$2"; sed -i "/# >>> Studyboard focus block until $4\\$/,/# <<< Studyboard focus block/d" /etc/hosts ) >/dev/null 2>&1 &';
      execFile("pkexec", ["/bin/sh", "-c", sh, "sh", prepared, String(secs), hash, end], { timeout: 120000 }, done);
    } else {
      const q = v => "'" + String(v).replace(/'/g, "''") + "'";
      const inner = `$b = [IO.File]::ReadAllBytes(${q(prepared)}); $h = -join ([Security.Cryptography.SHA256]::Create().ComputeHash($b) | ForEach-Object { $_.ToString('x2') }); if ($h -ne ${q(hash)}) { exit 3 }; [IO.File]::WriteAllBytes(${q(HOSTS)}, $b); ipconfig /flushdns | Out-Null; Start-Sleep -Seconds ${secs}; $t = Get-Content -LiteralPath ${q(HOSTS)} -Raw; $t = [regex]::Replace($t, '(?s)\\r?\\n?# >>> Studyboard focus block until ${end}\\r?\\n.*?# <<< Studyboard focus block[^\\n]*\\r?\\n?', [Environment]::NewLine); Set-Content -LiteralPath ${q(HOSTS)} -Value $t -NoNewline; ipconfig /flushdns | Out-Null`;
      const enc = Buffer.from(inner, "utf16le").toString("base64");
      execFile("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", `try { Start-Process -FilePath powershell.exe -Verb RunAs -WindowStyle Hidden -ArgumentList '-NoProfile','-NonInteractive','-EncodedCommand','${enc}' -ErrorAction Stop } catch { exit 5 }`], { timeout: 120000 }, err => resolve(err ? "cancelled" : "ok"));
    }
  });
}
const sha256Hex = text => require("crypto").createHash("sha256").update(text, "utf8").digest("hex");
async function startBlock(list, minutes) {
  if (!BLOCK_OK) return { status: "unavailable" };
  const domains = blockDomains(list); if (!domains.length) return { status: "empty" };
  const secs = Math.max(60, Math.min(6 * 3600, Math.round(Number(minutes) * 60) || 0)), until = Math.floor(Date.now() / 1000) + secs;
  let cur = ""; try { cur = fs.readFileSync(HOSTS, "utf8"); } catch (e) { return { status: "failed" }; }
  const lines = domains.flatMap(d => [`0.0.0.0 ${d}`, `:: ${d}`]);
  const next = stripBlock(cur).replace(/\s*$/, "\n") + [BLK_A + until, ...lines, BLK_B].join(process.platform === "win32" ? "\r\n" : "\n") + (process.platform === "win32" ? "\r\n" : "\n");
  const dir = path.join(app.getPath("userData"), "focus-block"); await fsp.mkdir(dir, { recursive: true });
  const prepared = path.join(dir, "hosts.next"); await fsp.writeFile(prepared, next, { mode: 0o644 });
  const status = await runElevated(prepared, secs, sha256Hex(next), until);
  return { status, until: until * 1000, count: domains.length / 2 };
}
ipcMain.handle("block:status", e => fromMain(e) ? { available: BLOCK_OK, block: BLOCK_OK ? readBlock() : null } : null);
ipcMain.handle("block:start", (e, list, minutes) => fromMain(e) ? startBlock(list, minutes) : { status: "denied" });
// Removing a block early (or one left behind)
ipcMain.handle("block:clear", async e => {
  if (!fromMain(e) || !BLOCK_OK) return { status: "unavailable" };
  let cur = ""; try { cur = fs.readFileSync(HOSTS, "utf8"); } catch (err) { return { status: "failed" }; }
  if (!/# >>> Studyboard focus block until/.test(cur)) return { status: "ok" };
  const dir = path.join(app.getPath("userData"), "focus-block"); await fsp.mkdir(dir, { recursive: true });
  const cleared = stripBlock(cur), prepared = path.join(dir, "hosts.next"); await fsp.writeFile(prepared, cleared, { mode: 0o644 });
  return { status: await runElevated(prepared, 60, sha256Hex(cleared), 0) };
});

ipcMain.handle("clip:aikey", e => {
  if (!fromMain(e)) return "";
  try {
    const t = clipboard.readText().slice(0, 4096), key = t.match(/AIza[0-9A-Za-z_-]{35}(?![0-9A-Za-z_-])/);
    if (key) return key[0];
    const link = t.match(/[#&?]sbkey=([0-9A-Za-z-]{12,16})/), code = t.trim().match(/^[0-9A-Za-z]{4}[\s-]?[0-9A-Za-z]{4}[\s-]?[0-9A-Za-z]{4}$/);
    return link ? link[1] : code ? code[0] : "";
  } catch (err) { return ""; }
});
ipcMain.handle("secret:get", (e, name) => {
  if (!fromMain(e) || typeof name !== "string" || !SECRET_NAME.test(name) || !secretsOn()) return null;
  const b = readSecrets()[name]; if (typeof b !== "string") return null;
  try { return safeStorage.decryptString(Buffer.from(b, "base64")); } catch (err) { return null; }
});
ipcMain.handle("secret:set", (e, name, value) => {
  if (!fromMain(e) || typeof name !== "string" || !SECRET_NAME.test(name) || typeof value !== "string" || value.length > 20000 || !secretsOn()) return false;
  const o = readSecrets();
  try { o[name] = safeStorage.encryptString(value).toString("base64"); } catch (err) { return false; }
  writeJson(SECRET_FILE, o); return true;
});
ipcMain.handle("secret:remove", (e, name) => {
  if (!fromMain(e) || typeof name !== "string" || !SECRET_NAME.test(name)) return false;
  const o = readSecrets(); delete o[name]; writeJson(SECRET_FILE, o); return true;
});

// Mac App Store
let stopBookmark = null;
// Used once at start; choosing a new folder swaps the access itself (pickDataDir)
function startBookmarkAccess() {
  if (!IS_MAS || !cfg.dataDirBookmark) return;
  try { if (stopBookmark) stopBookmark(); } catch (e) {}
  try { stopBookmark = app.startAccessingSecurityScopedResource(cfg.dataDirBookmark); } catch (e) { stopBookmark = null; }
}

// Locking down every window and session
let scriptHashes = null;
function loadScriptHashes() {
  try { const h = JSON.parse(fs.readFileSync(path.join(APP_DIR, "csp-hashes.json"), "utf8")); scriptHashes = Array.isArray(h) && h.every(x => /^sha256-[A-Za-z0-9+/=]+$/.test(x)) ? h : null; } catch (e) { scriptHashes = null; }
  if (!IS_DEV && !(scriptHashes && scriptHashes.length)) mainReport("csp-hashes", new Error("csp-hashes.json missing or invalid in a packaged build"), { type: "CspHashes" });
}
// Concept map embeds (Pro): the only sites the app may show in a frame. Keep in step with EMBED_HOSTS in src/js/99-concept-map.js (tests/embeds.test.js checks).
const EMBED_HOSTS = ["www.youtube-nocookie.com", "player.vimeo.com", "www.loom.com", "docs.google.com", "drive.google.com", "www.desmos.com", "www.geogebra.org", "phet.colorado.edu", "open.spotify.com", "embed.ted.com", "www.canva.com", "onedrive.live.com", "view.officeapps.live.com", "studyboardapp.com"];
const embedHostOk = h => EMBED_HOSTS.includes(h);
// the page an embed says it's on (the app's own app:// address isn't one YouTube accepts)
const EMBED_REFERRER = "https://studyboardapp.com/";
const isEmbedUrl = raw => { try { const u = new URL(String(raw)); return u.protocol === "https:" && embedHostOk(u.hostname); } catch (e) { return false; } };
function appCsp() {
  const scripts = scriptHashes && scriptHashes.length ? scriptHashes.map(h => `'${h}'`).join(" ") : IS_DEV ? "'unsafe-inline'" : "";
  return ["default-src 'self'", `script-src 'self'${scripts ? " " + scripts : ""}`, "worker-src 'self' blob:", "style-src 'self' 'unsafe-inline'", "font-src 'self' data: app://studioso",
    "img-src 'self' data: blob: https:", "media-src 'self' data: blob: https:", "connect-src 'self' https: wss: blob: data:", "object-src 'none'", "base-uri 'none'",
    "form-action 'none'", "frame-src " + EMBED_HOSTS.map(h => "https://" + h).join(" "), "frame-ancestors 'none'"].join("; ");
}
const WIDGET_CSP = "default-src 'none'; script-src 'self'; style-src 'self' app://studioso; font-src app://studioso; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'; frame-ancestors 'none'";
function lockSession(ses) {
  ses.setPermissionRequestHandler((wc, permission, cb, details) => cb(ALLOWED_PERMISSIONS.has(permission) && audioOnly(permission, details) && isAppUrl((details && details.requestingUrl) || (wc && wc.getURL()))));
  ses.setPermissionCheckHandler((wc, permission, origin, details) => ALLOWED_PERMISSIONS.has(permission) && audioOnly(permission, details) && isAppUrl((details && details.requestingUrl) || origin));
  ses.setDevicePermissionHandler(() => false);
  try { ses.setDisplayMediaRequestHandler((req, cb) => cb({})); } catch (e) {}
  ses.webRequest.onBeforeRequest({ urls: ["http://*/*", "ws://*/*", "ftp://*/*"] }, (d, cb) => cb({ cancel: true }));
  // Embeds (concept maps, Writing Studio): YouTube refuses a player whose page it can't name ("Error 153: Video player configuration
  // error"), and the app's own address (app://studioso) isn't one it accepts. So an embed asked for from the app names the Studyboard
  // website instead, as the web version does by itself. Only the embed sites the app may show, and only when the referrer is empty or the app's.
  ses.webRequest.onBeforeSendHeaders({ urls: EMBED_HOSTS.map(h => `https://${h}/*`) }, (d, cb) => {
    const h = Object.assign({}, d.requestHeaders), key = Object.keys(h).find(k => /^referer$/i.test(k)), ref = key ? String(h[key]) : "";
    if (!ref || /^app:/i.test(ref)) { if (key) delete h[key]; h.Referer = EMBED_REFERRER; }
    cb({ requestHeaders: h });
  });
  ses.webRequest.onHeadersReceived({ urls: ["app://*/*", "file://*/*"] }, (d, cb) => {
    const h = Object.assign({}, d.responseHeaders);
    for (const k of Object.keys(h)) if (/^content-security-policy$/i.test(k)) delete h[k];
    let host = ""; try { host = new URL(d.url).host; } catch (e) {}
    h["Content-Security-Policy"] = [host === "widget" ? WIDGET_CSP : appCsp()];
    cb({ responseHeaders: h });
  });
}
// Every window of the default session
app.on("web-contents-created", (e, wc) => {
  wc.on("will-attach-webview", ev => ev.preventDefault());
  if (!IS_DEV) wc.on("devtools-opened", () => { try { wc.closeDevTools(); } catch (err) {} });
  if (wc.session !== session.defaultSession) return;
  const guard = (ev, url) => { if (!isAppUrl(url)) { ev.preventDefault(); openExternalSafe(url); } };
  wc.on("will-navigate", guard);
  wc.on("will-redirect", guard);
  // A frame inside the app: an embed from a listed site may load (and move around inside itself); any other frame the app holds is stopped, never opened in the browser
  wc.on("will-frame-navigate", (ev, legacyUrl) => {
    const url = ev.url || legacyUrl, f = ev.frame;
    if (ev.isMainFrame !== false) return guard(ev, url);
    const top = f && f.parent && !f.parent.parent;
    if (top && !isEmbedUrl(url) && !isAppUrl(url) && url !== "about:blank") ev.preventDefault();
  });
  wc.setWindowOpenHandler(({ url }) => { openExternalSafe(url); return { action: "deny" }; });
});

// Start
app.on("second-instance", (e, argv) => { const link = (argv || []).find(a => typeof a === "string" && a.startsWith(DEEP_SCHEME + "://")); if (!(link && handleDeepLink(link))) showMain(); });
// Opened at sign-in (Windows passes --background; a Mac says so itself)
function openedAtLogin() {
  if (process.argv.includes("--background")) return true;
  try { return process.platform === "darwin" && !!app.getLoginItemSettings().wasOpenedAtLogin; } catch (e) { return false; }
}
if (GOT_LOCK) app.whenReady().then(async () => {
  cfg = readCfg();
  startBookmarkAccess();
  loadScriptHashes();
  lockSession(session.defaultSession);
  migrateDataFolder();
  writeCfg(cfg);
  // never throws: a failure here would leave the app running with no window
  try { await ensureRoot(); }
  catch (e) {
    if (cfg.dataDir) dataDirLost = true; else docsLost = true;
    try { await ensureRoot(); } catch (x) { if (!docsLost) { docsLost = true; try { await ensureRoot(); } catch (y) {} } }
  }
  protocol.handle("app", async req => {
    try {
      if (req.method !== "GET" && req.method !== "HEAD") return new Response("Method not allowed", { status: 405 });
      const u = new URL(req.url);
      if (u.host !== "widget" && u.host !== "studioso") return new Response("Not found", { status: 404 });
      if (u.host === "studioso" && u.pathname === "/__ai-model/e4b.litertlm") return aimServe(req);
      const dir = u.host === "widget" ? WIDGET_DIR : APP_DIR;
      const rel = decodeURIComponent(u.pathname).replace(/^\/+/, "") || (dir === WIDGET_DIR ? "widget.html" : "index.html");
      if (rel.includes("\0")) return new Response("Not found", { status: 404 });
      const p = path.resolve(dir, rel);
      if (!p.startsWith(dir + path.sep)) return new Response("Not found", { status: 404 });
      const served = path.relative(dir, p).split(path.sep).join("/");
      if (served.includes(":")) return new Response("Not found", { status: 404 });
      const key = served.split("/").map(s => s.replace(/[. ]+$/, "")).join("/").toLowerCase();
      if ((dir === WIDGET_DIR && /preload/.test(key)) || (dir === APP_DIR && /^(csp-hashes|error-config)\.json$|^errreport-core\.js$/.test(key))) return new Response("Not found", { status: 404 });
      const r = await net.fetch(pathToFileURL(p).toString());
      const h = new Headers(r.headers);
      h.set("X-Content-Type-Options", "nosniff");
      h.set("Referrer-Policy", "no-referrer");
      if (/\.html?$/.test(key)) h.set("Content-Security-Policy", dir === WIDGET_DIR ? WIDGET_CSP : appCsp());
      if (/\.m?js$/.test(key)) h.set("Content-Type", "text/javascript; charset=utf-8"); else if (/\.css$/.test(key)) h.set("Content-Type", "text/css; charset=utf-8");
      if (dir === APP_DIR && /^vendor\/fonts\//.test(served)) h.set("Access-Control-Allow-Origin", "app://widget");
      return new Response(r.body, { status: r.status, headers: h });
    } catch (e) { return new Response("Not found", { status: 404 }); }
  });
  const settingsItem = { label: process.platform === "darwin" ? "Settings…" : "Settings", accelerator: "CmdOrCtrl+,", click: () => sendAction("settings") };
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(process.platform === "darwin" ? [{ label: app.name, submenu: [{ role: "about" }, { type: "separator" }, settingsItem, { type: "separator" }, { role: "services" }, { type: "separator" }, { role: "hide" }, { role: "hideOthers" }, { role: "unhide" }, { type: "separator" }, { role: "quit" }] }] : []),
    { label: "File", submenu: [{ label: "New Task", accelerator: "CmdOrCtrl+N", click: () => sendAction("new-task") }, { label: "Quick Add", click: () => sendAction("quickadd") }, { label: "Search Everywhere", accelerator: "CmdOrCtrl+K", registerAccelerator: false, click: () => sendAction("search") },
      ...(process.platform === "darwin" ? [] : [{ type: "separator" }, settingsItem, { type: "separator" }, { role: "quit" }])] },
    { label: "Edit", submenu: [{ role: "undo" }, { role: "redo" }, { type: "separator" }, { role: "cut" }, { role: "copy" }, { role: "paste" }, { role: "selectAll" }] },
    { label: "View", submenu: [...MENU_VIEWS.map(([id, label], i) => ({ label, accelerator: "CmdOrCtrl+" + (i + 1), click: () => sendAction("view", id) })), { type: "separator" },
      { role: "reload" }, { role: "resetZoom" }, { role: "zoomIn" }, { role: "zoomOut" }, { type: "separator" }, { role: "togglefullscreen" }, ...(IS_DEV ? [{ role: "toggleDevTools" }] : [])] },
    { role: "windowMenu" },
    { role: "help", submenu: [{ label: "Keyboard Shortcuts", accelerator: "CmdOrCtrl+/", click: () => sendAction("shortcuts") },
      // the Mac has this in the Studyboard menu
      ...(process.platform === "darwin" ? [] : [{ type: "separator" }, { label: "About Studyboard", click: () => { const o = { type: "info", title: "About Studyboard", message: "Studyboard", detail: `Version ${app.getVersion()}${IS_MSSTORE ? " (Microsoft Store)" : ""}`, buttons: ["OK"], noLink: true }; (win && !win.isDestroyed() ? dialog.showMessageBox(win, o) : dialog.showMessageBox(o)).catch(() => {}); } }])] }
  ]));
  createTray();
  registerShotKey();
  registerCalcShotKey();
  loadReminders();
  widgetData = readJson(WIDGET_FILE, null);
  if (remindersPaused()) pauseTimer = setTimeout(resumeReminders, cfg.pauseUntil - Date.now()); else if (cfg.pauseUntil) resumeReminders();
  createWindow(openedAtLogin() && bgOn());
  if ((dataDirLost || docsLost) && !IS_MAS) win.once("show", () => showNote({ title: "Studyboard Folder Not Found", body: `${dataDirLost ? cfg.dataDir : docsRoot() || "Your Documents folder"} couldn't be opened, so Studyboard is saving to ${dataRoot()} for now. ${dataDirLost ? "Reconnect the drive and restart, or choose" : "Choose"} a folder in Settings.` }));
  masFolderPrompt();
  dupInstallNote();
  setTimeout(updateCheck, 15000); setInterval(updateCheck, 6 * 3600e3);
  if (widgetState().show) createWidget();
  checkReminders();
  const startLink = pendingDeepLink || process.argv.find(a => typeof a === "string" && a.startsWith(DEEP_SCHEME + "://"));
  pendingDeepLink = null; if (startLink) handleDeepLink(startLink);
  try { ["on-battery", "on-ac", "thermal-state-change", "resume"].forEach(ev => { try { powerMonitor.on(ev, pushPower); } catch (err) {} }); powerMonitor.on("lock-screen", () => { powerLocked = true; pushPower(); }); powerMonitor.on("unlock-screen", () => { powerLocked = false; pushPower(); }); } catch (e) {}
  try { powerMonitor.on("resume", checkReminders); powerMonitor.on("unlock-screen", checkReminders); powerMonitor.on("shutdown", () => { quitting = true; }); } catch (e) {}
  app.on("activate", () => showMain());
});
app.on("will-quit", () => { try { globalShortcut.unregisterAll(); } catch (e) {} if (cfgTimer) { clearTimeout(cfgTimer); cfgTimer = null; writeCfg(cfg); } });
app.on("window-all-closed", () => { if (process.platform !== "darwin" && !bgOn()) app.quit(); });
