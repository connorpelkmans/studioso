/* ===== module: 01-pwa.js: the app's core, installable website, persistent storage, light and dark mode, backup files ===== */
/* Installable website */
let installEvt = null;
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEvt = e; });
function pwaBoot(){
  const links = document.querySelectorAll('link[rel="manifest"]');
  if (inPreview() || DESK || !(location.protocol === "https:" || (location.protocol === "http:" && location.hostname === "localhost"))) { if (inPreview() || DESK) links.forEach(x => x.remove()); return; }
  if (!links.length) { const l = document.createElement("link"); l.rel = "manifest"; l.href = "manifest.webmanifest"; document.head.appendChild(l); }
  else for (let i = 1; i < links.length; i++) links[i].remove();
  if (!("serviceWorker" in navigator)) return;
  navigator.serviceWorker.register("sw.js").catch(e => { if (window.SBERR) SBERR.flow("sw-register", e); });
  navigator.serviceWorker.addEventListener("message", e => { const m = e.data; if (m && m.type === "sb-new-version" && Array.isArray(m.parts)) pwaNewVersion(m.parts); });
  // An app left open checks for a new release now and then (the service worker saves it and says so)
  let checkedAt = Date.now();
  document.addEventListener("visibilitychange", () => {
    if (document.hidden || Date.now() - checkedAt < 6 * 36e5 || !navigator.serviceWorker.controller) return;
    checkedAt = Date.now(); fetch("./index.html", {cache: "no-cache"}).catch(() => {});
  });
}
// A newer release is saved: offer to reload. Never reloads by itself, so nothing being typed is lost
let pwaNewShown = false;
function pwaNewVersion(parts){
  const mine = new Set([...document.querySelectorAll('script[src*="bundle/"], link[href*="bundle/"]')].map(x => x.src || x.href));
  if (pwaNewShown || !mine.size || parts.every(u => mine.has(u))) return;
  pwaNewShown = true;
  let tries = 0;
  const go = () => {
    const t = $("#toast");
    if (t && t.classList.contains("show") && ++tries < 40) { setTimeout(go, 5000); return; }
    toast("A new version of Studyboard is ready.", null, {label: "Reload", fn: () => location.reload()});
  };
  setTimeout(go, 1500);
}
/* Keeping this browser's copy */
const PST = {state: "unknown"};
const nativeShell = () => { try { const C = window.Capacitor; return !!(C && typeof C.isNativePlatform === "function" && C.isNativePlatform()); } catch (e) { return false; } };
async function storageProtect(ask){
  if (DESK || nativeShell()) return (PST.state = "app");
  if (inPreview() || !navigator.storage || typeof navigator.storage.persist !== "function") return (PST.state = "unsupported");
  try {
    if (await navigator.storage.persisted()) PST.state = "granted";
    else PST.state = ask && (await navigator.storage.persist()) ? "granted" : "denied";
  } catch (e) { PST.state = "unknown"; }
  return PST.state;
}
window.addEventListener("appinstalled", () => { storageProtect(true).then(scheduleRender).catch(() => {}); });
function storageRow(){
  const st = PST.state;
  // the iPhone, iPad, Android and desktop apps keep their data themselves: nothing to ask (checked here too, since the
  // first ask happens a few seconds after start-up)
  if (st === "app" || DESK || nativeShell() || inPreview()) return "";
  const safari = /^((?!chrome|android|crios|fxios|edg).)*safari/i.test(navigator.userAgent || ""), standalone = !!(window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
  // "Persistent" only means the browser won't clear it to free up space. In a Safari tab, Safari can still clear it after
  // 7 days without a visit, so the promise is only made where it holds.
  if (st === "granted" && !(safari && !standalone)) return `<div class="cap-row"><span style="flex:1;font-weight:600">Data Kept Safe on This Device<span class="sub">This browser won't clear Studyboard's data on its own.</span></span></div>`;
  const how = st === "unsupported" ? "This browser can't promise to keep website data." : safari && !standalone ? "Safari can clear a website's data after 7 days without a visit. Add Studyboard to your Home Screen (Share, then Add to Home Screen) to stop that." : "Your browser hasn't agreed yet. Installing Studyboard as an app or bookmarking it usually lets it say yes.";
  return `<button data-act="storage-protect"><span>Protect My Data on This Device<span class="sub">${esc(how)} ${typeof sbUser !== "undefined" && sbUser ? "Your account also keeps a copy." : "Signing in or exporting a backup keeps a second copy."}</span></span></button>`;
}
// Test handle (only when a test page sets window.__SB_TEST)
if (window.__SB_TEST) setTimeout(() => { window.__sbPrivacy = {DEVSECRET, syncSettings, keepLocalFeeds, exportArrays, storageProtect, storageRow, wipeDeviceData,
  get settings(){ return state.settings; }, setSettings: o => { state.settings = Object.assign({}, state.settings, o); }, addTask: t => { state.tasks = Object.assign({}, state.tasks, {[t.id]: t}); },
  sbUrlSessionOk, claimDevice, setState: x => { state = x; }, get aiKeys(){ return aiLocalKeys; }, set aiKeys(k){ aiLocalKeys = k; }}; }, 0);
function installRow(){
  if (inPreview() || DESK || location.protocol !== "https:") return "";
  try { const C = window.Capacitor; if (C && typeof C.isNativePlatform === "function" && C.isNativePlatform()) return ""; } catch (e) {}
  const standalone = window.matchMedia && window.matchMedia("(display-mode: standalone)").matches;
  if (standalone) return "";
  return installEvt ? `<button data-act="pwa-install"><span>Install Studyboard as an App<span class="sub">Its own icon and window, and it opens without internet</span></span></button>`
    : `<div class="cap-row"><span style="flex:1;font-weight:600">Install as an App<span class="sub">iPhone: Share, then Add to Home Screen. Android or Chrome: menu, then Install app (or Add to Home screen).</span></span></div>`;
}


/* Light and dark mode */
const THEME_KEY = "studioso:theme";
let themeSetByUs = false;
function themePref(){ try { const t = localStorage.getItem(THEME_KEY); return t === "dark" || t === "light" ? t : "system"; } catch(e) { return "system"; } }
const systemDark = () => !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
function isDark(){ const p = themePref(), d = document.documentElement.dataset.theme; return p === "dark" || (p === "system" && (d ? d === "dark" : systemDark())); }
function applyTheme(){
  const p = themePref(), root = document.documentElement;
  if (p === "system") { if (themeSetByUs || root.dataset.theme === "dark" || root.dataset.theme === "light") { if (themeSetByUs || !inPreview()) delete root.dataset.theme; } themeSetByUs = false; }
  else { root.dataset.theme = p; themeSetByUs = true; }
  const dark = isDark();
  $$(".theme-btn").forEach(b => { b.classList.toggle("is-dark", dark); b.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode"); const l = b.querySelector(".tl-l"); if (l) l.textContent = dark ? "Light" : "Dark"; });
  const tc = document.querySelector('meta[name="theme-color"]'); if (window.SBBARTINT && innerWidth < 640) setTimeout(SBBARTINT, 0); else if (tc) tc.setAttribute("content", getComputedStyle(root).getPropertyValue("--spine").trim() || (dark ? "#060F24" : "#0E2A56"));
  if (DESK) setTimeout(deskTint, 30);
}
function setTheme(p){ try { if (p === "system") localStorage.removeItem(THEME_KEY); else localStorage.setItem(THEME_KEY, p); } catch(e) {} applyTheme(); }
// The window buttons' strip matches what's under it
// The window buttons sit on the app (no strip of their own, nothing white across the top): their background is see-through, and their
// symbols are dark on a light theme and light on a dark one (what's at the top of the page: its paper colour)
function deskTint(){
  try {
    const cs = getComputedStyle(document.documentElement), m = String(getComputedStyle(document.body).backgroundColor).match(/\d+(\.\d+)?/g);
    let rgb = m && m.length >= 3 && !(m.length > 3 && +m[3] === 0) ? m.slice(0, 3).map(Number) : null;
    if (!rgb) { const pc = (cs.getPropertyValue("--paper") || cs.getPropertyValue("--bg")).trim(), h = /^#([0-9a-f]{6})/i.exec(pc); rgb = h ? [0, 2, 4].map(i => parseInt(h[1].slice(i, i + 2), 16)) : (isDark() ? [20, 24, 36] : [240, 242, 248]); }
    const lum = (rgb[0] * .299 + rgb[1] * .587 + rgb[2] * .114) / 255;
    DESK.setTitleBar("#00000000", lum > .55 ? "#1F2937" : "#FFFFFF");
  } catch(e) {}
}
// at the top the strip is see-through; once the page scrolls under the window buttons, a light frosted strip comes in behind them
if (DESK) { let sc = false; const onSc = () => { const y = (document.scrollingElement || document.documentElement).scrollTop || 0, v = y > 4; if (v !== sc) { sc = v; document.body.classList.toggle("desk-sc", v); } }; window.addEventListener("scroll", onSc, {passive: true}); }
let deskTintT = 0;
if (DESK) window.addEventListener("resize", () => { clearTimeout(deskTintT); deskTintT = setTimeout(deskTint, 150); });
if (window.matchMedia) window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { if (themePref() === "system") applyTheme(); });
function themeRow(){
  const p = themePref();
  return `<div class="cap-row"><span style="flex:1;font-weight:600">Light or Dark<span class="sub">System follows your device's setting</span></span><div class="segb" role="group" aria-label="Light or dark">${[["system","System"],["light","Light"],["dark","Dark"]].map(([k, l]) => `<button data-act="theme-set" data-id="${k}" aria-pressed="${p === k}">${l}</button>`).join("")}</div></div>`;
}

/* Backup files */
// Resolves true once the file is saved (or handed to the share sheet). In the phone apps an <a download> click does nothing, so the file is
// written to the app's cache with @capacitor/filesystem and offered with @capacitor/share, where the person picks "Save to Files" or similar.
function saveBlob(filename, data, type){
  const blob = data instanceof Blob ? data : new Blob([data], {type: type || "application/octet-stream"});
  if (nativeShell()) return saveBlobNative(filename, blob);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.style.display = "none";
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return Promise.resolve(true);
}
async function saveBlobNative(filename, blob){
  const P = (window.Capacitor && window.Capacitor.Plugins) || {}, FS = P.Filesystem, SH = P.Share, bad = m => { toast(m, null, null, {error: true}); return false; };
  if (!FS || !SH || typeof FS.writeFile !== "function" || typeof SH.share !== "function") return bad("Saving files isn't available in this version of the app. Update the app and try again.");
  const name = String(filename || "").replace(/[\\/:*?"<>|]+/g, "-").slice(0, 120) || "file";
  let uri;
  // Written in pieces: a backup with uploaded files can be hundreds of MB, and handing the app all of it at once as one base64 string
  // ran the phone out of memory (the app closed and nothing was saved)
  const CHUNK = 3 * 1024 * 1024, b64of = part => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).replace(/^data:[^,]*,/, "")); r.onerror = () => no(r.error); r.readAsDataURL(part); });
  try {
    const pieces = blob.size > CHUNK && typeof FS.appendFile === "function" ? Math.ceil(blob.size / CHUNK) : 1;
    const first = pieces === 1 ? blob : blob.slice(0, CHUNK);
    uri = (await FS.writeFile({path: name, data: await b64of(first), directory: "CACHE"})).uri;
    for (let i = 1; i < pieces; i++) {
      if (pieces > 4) toast(`Saving the backup: ${Math.round(i / pieces * 100)}%…`);
      await FS.appendFile({path: name, data: await b64of(blob.slice(i * CHUNK, (i + 1) * CHUNK)), directory: "CACHE"});
    }
    // the whole file is there (a full disk can cut it short without an error)
    if (pieces > 1 && typeof FS.stat === "function") { const st = await FS.stat({path: name, directory: "CACHE"}); if (st && Number(st.size) > 0 && Number(st.size) !== blob.size) throw new Error("short"); }
  } catch (e) { try { await FS.deleteFile({path: name, directory: "CACHE"}); } catch (x) {} return bad("Couldn't save the file. Check there's free space on your phone and try again."); }
  try { await SH.share({title: name, files: [uri]}); return true; }
  catch (e) { return /cancel/i.test(String(e && (e.message || e))) ? false : bad("Couldn't open the share sheet to save the file. Try again."); }
}
const inPreview = () => !!(window.claude && typeof window.claude.use === "function");
// The main backup includes your uploaded files whenever there are any (a ZIP); "data only" skips them
async function exportBackup(opts){
  if (!(opts && opts.dataOnly) && hasStoredFiles()) return exportFullBackup();
  const data = JSON.stringify(Object.assign({app:"studyboard"}, exportArrays()), null, 2);
  try {
    const dl = caps.downloads || await useCap("downloads");
    if (dl) { await dl.save({filename: `studyboard-backup-${todayISO()}.json`, data}); toast("Backup file saved"); return; }
  } catch(e) { if (e && e.code === "declined") return; }
  if (!inPreview()) { if (!(await saveBlob(`studyboard-backup-${todayISO()}.json`, data, "application/json"))) return; try { localStorage.setItem("studioso:lastExport", String(Date.now())); } catch(e) {} toast("Backup file saved"); scheduleRender(); return; }
  try { await navigator.clipboard.writeText(data); toast("Backup copied to clipboard"); }
  catch(e) { toast("Export isn't available here"); }
}
$("#importFile").addEventListener("change", async e => {
  const f = e.target.files && e.target.files[0]; e.target.value = "";
  if (!f) return;
  const isZip = /\.zip$/i.test(f.name) || f.type === "application/zip";
  if (f.size > (isZip ? 3 * 1024 ** 3 : 200e6)) { toast("That file is too big to be a Studyboard backup"); return; }
  try {
    let entries = null, text;
    if (isZip) {
      entries = unzipStored(await f.arrayBuffer());
      const j = entries.find(x => /(^|\/)(studioso|studyboard)-(backup|export)\.json$/.test(x.name));
      if (!j) throw new Error("no backup in zip");
      if (j.data.length > 200e6) throw new Error("too big");
      text = new TextDecoder().decode(j.data);
    } else text = await f.text();
    const raw = JSON.parse(text), d = fromArrays(raw), has = k => !!raw && Array.isArray(raw[k]);
    const cs = has("courses") ? Object.values(d.courses) : Object.values(state.courses), ts = has("tasks") ? Object.values(d.tasks) : Object.values(state.tasks), ns = has("notes") ? Object.values(d.notes) : Object.values(state.notes), ds = has("decks") ? Object.values(d.decks) : Object.values(state.decks || {}), es = has("events") ? Object.values(d.events || {}) : Object.values(state.events || {});
    let fs = has("files") ? Object.values(d.files) : Object.values(state.files);
    if (!cs.length && !ts.length && !ns.length && !fs.length && !ds.length && !es.length) throw new Error("empty");
    const nFiles = entries ? entries.filter(x => x.name.startsWith("files/")).length : 0;
    const sIn = isObj(raw.settings) ? raw.settings : {}, sHere = state.settings || {}, some = v => !!v && typeof v === "object" && Object.keys(v).length > 0;
    const left = [["chats", "Assistant chats"], ["scrap", "scrapbook pages"], ["garden", "the focus garden"], ["sc", "Studyboard Credits"]].filter(([k]) => some(sIn[k]) && !some(sHere[k])).map(x => x[1]);
    confirmSheet("Replace Your Data?", `This backup has ${plural0(cs.length, "course")}, ${plural0(ts.length, "task")}, ${plural0(ns.length, "note")}, ${plural0(ds.length, "flashcard deck")} and ${plural0(es.length, "event")}${nFiles ? `, plus ${nFiles} stored file${nFiles === 1 ? "" : "s"}` : ""}. It will replace everything currently here. You can undo right after.${left.length ? ` Not brought back from a file: ${left.join(", ")}.` : ""}`, "Replace", async () => {
      ui.courseId = null; ui.filter = "all";
      backupBefore("Before importing a backup");
      let msg = "Backup imported";
      if (entries && nFiles) {
        const r = await importBackupFiles(fs, entries);
        fs = r.files;
        msg = `Backup imported with ${r.moved} file${r.moved === 1 ? "" : "s"}${r.skipped ? `, ${r.skipped} couldn't be restored${sbActive() || inPreview() ? "" : " (sign in first)"}` : ""}`;
      }
      // Undo puts the settings back too (folders, days off, grade settings), not only the items
      const was = clone(state.settings || {});
      applyChanges(replaceAllChanges(cs, ts, fs, ns, ds, es), msg, null, {onUndo: () => { state.settings = was; saveSettings(); try { applySkin(); } catch(e) {} scheduleRender(); }});
      if (d.settings && d.settings.avail !== undefined) { try { availRestore(d.settings.avail); } catch(e) {} }
      if (raw.settings && typeof raw.settings === "object" && !Array.isArray(raw.settings)) restoreSettingsFrom(d.settings, "file");
      if (has("trash")) trashMerge(Object.values(d.trash));
    });
  } catch(err) { toast(/compressed/.test(String(err && err.message)) ? "That zip wasn't made by Studyboard" : "That file isn't a Studyboard backup"); }
});
