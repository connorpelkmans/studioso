/* ===== module: 01-files-io.js: the app's core, calendar export, zip archives, automatic backups, the desktop app's folder ===== */
/* Calendar export (.ics inside a .zip) */
function icsEscape(s){ return String(s || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n"); }
function fold(line){ const out = []; while (line.length > 74) { out.push(line.slice(0, 74)); line = " " + line.slice(74); } out.push(line); return out.join("\r\n"); }
function buildIcs(){
  const now = new Date(), stamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Studyboard//Student planner//EN", "CALSCALE:GREGORIAN", "X-WR-CALNAME:Studyboard deadlines"];
  const from = addDays(todayISO(), -1);
  const ts = tasksArr().filter(t => t.due && t.status !== "done" && t.due >= from);
  ts.forEach(t => {
    const c = courseOf(t.courseId);
    lines.push("BEGIN:VEVENT", "UID:" + t.id + "@coursework", "DTSTAMP:" + stamp);
    lines.push(fold("SUMMARY:" + icsEscape((c ? courseLabel(c) + ": " : "") + t.title)));
    const d = t.due.replace(/-/g, "");
    if (t.time) {
      const e = parse(t.due); const [h, m] = t.time.split(":").map(Number); e.setHours(h, m + 30);
      lines.push("DTSTART:" + d + "T" + t.time.replace(":", "") + "00", "DTEND:" + iso(e).replace(/-/g, "") + "T" + pad(e.getHours()) + pad(e.getMinutes()) + "00");
    } else {
      lines.push("DTSTART;VALUE=DATE:" + d, "DTEND;VALUE=DATE:" + addDays(t.due, 1).replace(/-/g, ""));
    }
    lines.push(fold("DESCRIPTION:" + icsEscape([t.type, "Priority: " + PRIO[t.priority], t.notes].filter(Boolean).join("\n"))));
    lines.push("BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + icsEscape(t.title + " is due"), t.time ? "TRIGGER:-P1D" : "TRIGGER:-PT15H", "END:VALARM", "END:VEVENT");
  });
  lines.push("END:VCALENDAR");
  return {text: lines.join("\r\n") + "\r\n", count: ts.length};
}
function crc32(bytes){
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < bytes.length; i++) { let c = (crc ^ bytes[i]) & 0xFF; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; crc = (crc >>> 8) ^ c; }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}
function zipOne(name, text){
  const enc = new TextEncoder(), data = enc.encode(text), nm = enc.encode(name), crc = crc32(data);
  const lh = new DataView(new ArrayBuffer(30)), ch = new DataView(new ArrayBuffer(46)), ed = new DataView(new ArrayBuffer(22));
  lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true); lh.setUint16(10, 0, true); lh.setUint16(12, 33, true);
  lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true); lh.setUint16(26, nm.length, true); lh.setUint16(28, 0, true);
  ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true); ch.setUint16(12, 0, true); ch.setUint16(14, 33, true);
  ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true); ch.setUint16(28, nm.length, true);
  ch.setUint16(30, 0, true); ch.setUint16(32, 0, true); ch.setUint16(34, 0, true); ch.setUint16(36, 0, true); ch.setUint32(38, 0, true); ch.setUint32(42, 0, true);
  const cdOff = 30 + nm.length + data.length, cdSize = 46 + nm.length;
  ed.setUint32(0, 0x06054b50, true); ed.setUint16(4, 0, true); ed.setUint16(6, 0, true); ed.setUint16(8, 1, true); ed.setUint16(10, 1, true); ed.setUint32(12, cdSize, true); ed.setUint32(16, cdOff, true); ed.setUint16(20, 0, true);
  const out = new Uint8Array(cdOff + cdSize + 22);
  let p = 0;
  for (const part of [new Uint8Array(lh.buffer), nm, data, new Uint8Array(ch.buffer), nm, new Uint8Array(ed.buffer)]) { out.set(part, p); p += part.length; }
  return out;
}
function calExportSheet(){
  const {count} = buildIcs();
  openSheet(`<div class="sheet">${head("Add Deadlines to Your Calendar")}<div class="sheet-body">
    <p style="margin:0">This downloads a calendar file with your ${count} upcoming deadline${count === 1 ? "" : "s"}, each with a reminder the day before.</p>
    <p class="status-msg" style="margin:0">${inPreview() ? "Unzip the download, then open the .ics file inside." : "Open the downloaded .ics file."} Apple Calendar and Outlook import it when you open it. For Google Calendar, go to Settings, then Import & export. Importing again after changes can create duplicates in some calendars. To add a single task, open it here and choose Add to Google Calendar.</p>
    </div><div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" id="calDl" ${count ? "" : "disabled"}>Download Calendar File</button></div></div>`);
  $("#calDl").addEventListener("click", async () => {
    const {text} = buildIcs();
    const dl = caps.downloads || await useCap("downloads");
    if (!dl) {
      if (!inPreview()) { saveBlob("studyboard-deadlines.ics", text, "text/calendar"); dlg.close(); toast("Calendar file saved"); return; }
      toast("Downloads aren't available here"); return;
    }
    try { await dl.save({filename: "studyboard-deadlines.zip", data: zipOne("studyboard-deadlines.ics", text)}); dlg.close(); toast("Calendar file saved"); }
    catch(e) {
      if (e && e.code === "declined") return;
      toast(e && e.code === "extension_not_enabled" ? "Calendar files can't be downloaded here" : "Couldn't save the file. Try again.");
    }
  });
}

/* Zip archives (backups that include your uploaded files) */
function zipMany(entries){
  const enc = new TextEncoder(), parts = [], central = [];
  let off = 0;
  entries.forEach(({name, data}) => {
    const nm = enc.encode(name), d = data instanceof Uint8Array ? data : enc.encode(String(data)), crc = crc32(d);
    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(12, 33, true);
    lh.setUint32(14, crc, true); lh.setUint32(18, d.length, true); lh.setUint32(22, d.length, true); lh.setUint16(26, nm.length, true);
    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(14, 33, true);
    ch.setUint32(16, crc, true); ch.setUint32(20, d.length, true); ch.setUint32(24, d.length, true); ch.setUint16(28, nm.length, true); ch.setUint32(42, off, true);
    parts.push(new Uint8Array(lh.buffer), nm, d); central.push(new Uint8Array(ch.buffer), nm);
    off += 30 + nm.length + d.length;
  });
  const cdSize = central.reduce((s, x) => s + x.length, 0);
  const ed = new DataView(new ArrayBuffer(22));
  ed.setUint32(0, 0x06054b50, true); ed.setUint16(8, entries.length, true); ed.setUint16(10, entries.length, true); ed.setUint32(12, cdSize, true); ed.setUint32(16, off, true);
  const all = [...parts, ...central, new Uint8Array(ed.buffer)];
  const out = new Uint8Array(all.reduce((s, x) => s + x.length, 0));
  let p = 0; all.forEach(x => { out.set(x, p); p += x.length; });
  return out;
}
function unzipStored(buf){
  const u = new Uint8Array(buf), dv = new DataView(u.buffer, u.byteOffset, u.byteLength), dec = new TextDecoder(), out = [];
  let p = 0;
  while (p + 30 <= u.length && dv.getUint32(p, true) === 0x04034b50) {
    const method = dv.getUint16(p + 8, true), size = dv.getUint32(p + 18, true), nl = dv.getUint16(p + 26, true), xl = dv.getUint16(p + 28, true);
    if (method !== 0) throw new Error("compressed");
    if (out.length >= 20000 || p + 30 + nl + xl + size > u.length) throw new Error("damaged");
    const name = dec.decode(u.subarray(p + 30, p + 30 + nl)), start = p + 30 + nl + xl;
    out.push({name, data: u.slice(start, start + size)});
    p = start + size;
  }
  return out;
}
async function assetBytes(id){
  if (DESK) { const hit = deskRevOf(id), rel = hit ? await deskFind(hit.f, hit.i) : "", b = rel ? await DESK.read(rel) : null; if (b) return b; }
  if (/^local:/.test(id)) throw new Error("This file is only on the computer it was added from");
  if (!inPreview() && FCACHE.ok(id)) { const hit = await FCACHE.get(id); if (hit) { FCACHE.hits++; return new Uint8Array(await hit.arrayBuffer()); } }
  if (inPreview()) { const r = await fetch("/_blob/" + id); if (!r.ok) throw new Error("fetch " + r.status); return new Uint8Array(await r.arrayBuffer()); }
  if (!sbActive()) throw new Error("not signed in");
  // missing: the account has no such file (storage answers 400 "Object not found"), so asking again won't help
  const data = await sbDownload(id).catch(e => { throw Object.assign(new Error((e && e.message) || "download failed"), {missing: !!e && (String(e.statusCode) === "404" || e.status === 404 || /object not found|not_found/i.test(String(e.message || "")))}); });
  return new Uint8Array(await data.arrayBuffer());
}
const hasStoredFiles = () => Object.values(state.files).some(f => f.kind === "file" && (f.revs || []).some(r => r && r.assetId));
// Everything in one file
async function exportFullBackup(){
  const entries = [{name: "studyboard-backup.json", data: JSON.stringify(Object.assign({app: "studyboard"}, exportArrays()), null, 2)}];
  const revs = Object.values(state.files).filter(f => f.kind === "file").flatMap(f => f.revs.map(r => r.assetId)).filter(Boolean);
  let missing = 0;
  for (let i = 0; i < revs.length; i++) {
    toast(`Packing files: ${i + 1} of ${revs.length}…`);
    try { entries.push({name: "files/" + revs[i], data: await assetBytes(revs[i])}); } catch(e) { missing++; }
  }
  const zip = zipMany(entries), name = `studyboard-backup-with-files-${todayISO()}.zip`;
  if (inPreview()) {
    const dl = caps.downloads || await useCap("downloads");
    if (!dl) { toast("Downloads aren't available here"); return; }
    try { await dl.save({filename: name, data: zip}); } catch(e) { if (!(e && e.code === "declined")) toast("Couldn't save the file. Try again."); return; }
  } else { if (!(await saveBlob(name, zip, "application/zip"))) return; try { localStorage.setItem("studioso:lastExport", String(Date.now())); } catch(e) {} }
  toast(missing ? `Backup saved, but ${missing} file${missing === 1 ? "" : "s"} couldn't be included` : `Backup saved with ${revs.length} file${revs.length === 1 ? "" : "s"}`);
}
async function importBackupFiles(files, zipEntries){
  const byName = new Map(zipEntries.map(e => [e.name, e.data]));
  const assets = await getAssets();
  let moved = 0, skipped = 0;
  const out = [];
  for (const f of files) {
    const g = clone(f);
    if (g.kind === "file") {
      for (const r of g.revs) {
        const bytes = byName.get("files/" + r.assetId);
        if (!bytes || !assets) { skipped++; continue; }
        try {
          toast(`Restoring files: ${moved + skipped + 1}…`);
          const up = await assets.upload(new File([bytes], r.name || g.name, {type: r.type || "application/octet-stream"}), {type: r.type || "application/octet-stream", untrusted: true});
          r.assetId = up.id; moved++;
        } catch(e) { skipped++; }
      }
    }
    out.push(g);
  }
  return {files: out, moved, skipped};
}

/* Automatic backups to a folder on your computer (Chrome and Edge) */
const FSB = {supported: () => !inPreview() && (!!DESK || typeof window.showDirectoryPicker === "function"), dir: null, status: "off", last: 0, where: "", busy: false, timer: null};
function idb(){ return new Promise((res, rej) => { const r = indexedDB.open("studioso-fs", 1); r.onupgradeneeded = () => r.result.createObjectStore("h"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function idbGet(k){ const db = await idb(); return new Promise(res => { const t = db.transaction("h").objectStore("h").get(k); t.onsuccess = () => res(t.result); t.onerror = () => res(null); }); }
async function idbSet(k, v){ const db = await idb(); return new Promise(res => { const t = db.transaction("h", "readwrite"); t.objectStore("h").put(v, k); t.oncomplete = () => res(true); t.onerror = () => res(false); }); }
async function idbDel(k){ const db = await idb(); return new Promise(res => { const t = db.transaction("h", "readwrite"); t.objectStore("h").delete(k); t.oncomplete = () => res(true); t.onerror = () => res(false); }); }
async function initFolderBackup(){
  if (DESK) {
    FSB.dir = deskDir(""); FSB.where = await DESK.dataDir(); FSB.status = "on";
    FSB.last = Number(localStorage.getItem("studioso:fsLast") || 0);
    scheduleRender(); scheduleFolderBackup(3000); return;
  }
  if (!FSB.supported()) return;
  try {
    const h = await idbGet("dir");
    if (!h) return;
    FSB.dir = h; FSB.where = (() => { try { return localStorage.getItem("studioso:fsWhere") || h.name; } catch(e) { return h.name; } })();
    FSB.last = Number(localStorage.getItem("studioso:fsLast") || 0);
    const p = await h.queryPermission({mode: "readwrite"});
    FSB.status = p === "granted" ? "on" : "paused";
    scheduleRender();
    if (FSB.status === "on") scheduleFolderBackup(4000);
  } catch(e) { console.warn(e); }
}
const CLOUD_NAME = {gdrive: "Google Drive", onedrive: "OneDrive", other: ""};
const cloudBk = () => window.SBCLOUD && SBCLOUD.backup;
const BK_PROV = {gdrive: "google", onedrive: "microsoft"};
function cloudBackupTo(kind){
  const B = cloudBk(), p = BK_PROV[kind]; if (!B || !p || !B.possible(p)) return false;
  if (!B.connected(p)) {
    const url = B.connectUrl(p);
    if (url) { window.open(url, "_blank", "noopener"); toast(`Allow Studyboard in the page that opened. Backups to ${B.name(p)} start as soon as it's connected.`); }
    else if (dlg.open && dlg.querySelector(".sheet.ob")) toast(`Connect ${B.name(p)} from Files, Cloud after the tour, and backups start right away.`);
    else { if (dlg.open) dlg.close(); setTimeout(() => SBCLOUD.open(), 60); toast(`Connect ${B.name(p)} here. Backups start as soon as it's connected.`); }
  }
  B.want(p);
  return true;
}
async function chooseBackupFolder(kind){
  if (cloudBackupTo(kind)) return;
  if (!FSB.supported()) { toast("Automatic folder backups need Chrome or Edge on a computer"); return; }
  try {
    const picked = await window.showDirectoryPicker({id: "studioso-backups", mode: "readwrite", startIn: kind === "gdrive" ? "desktop" : "documents"});
    const h = /^(studioso|studyboard) backups$/i.test(picked.name) ? picked : await picked.getDirectoryHandle("Studyboard Backups", {create: true});
    // a different folder: its Files/ gets every file again, and its own backup is checked before it's replaced
    let same = false; try { same = !!FSB.dir && await FSB.dir.isSameEntry(h); } catch(e) {}
    if (!same) { try { localStorage.removeItem("studioso:fsFiles"); } catch(e) {} FSB.size = null; FSB.hold = false; }
    await idbSet("dir", h);
    const label = CLOUD_NAME[kind] ? `${CLOUD_NAME[kind]} › ${picked.name === h.name ? h.name : picked.name + " › Studyboard Backups"}` : (picked.name === h.name ? h.name : picked.name + " › Studyboard Backups");
    try { localStorage.setItem("studioso:fsWhere", label); } catch(e) {}
    FSB.dir = h; FSB.where = label; FSB.status = "on";
    await runFolderBackup();
    toast(`Automatic backups are on, saving to ${label}`);
  } catch(e) { if (e && e.name !== "AbortError") toast("Couldn't use that folder. Try another one."); }
  scheduleRender();
}
// Google Drive or OneDrive backups on the website. They're linked to an account, so without one this asks for a free account first
async function cloudBackupGo(kind){
  const B = cloudBk(), p = BK_PROV[kind];
  if (DESK || !B || !p) return chooseBackupFolder(kind);
  if (!B.ready()) {
    if (dlg.open) dlg.close();
    toast(`Make a free account to back up to ${B.name(p)}. Everything you've made comes with you.`);
    setTimeout(() => { if (window.SBGUEST) SBGUEST.signUp("signup"); else if (typeof sbAsk === "function") sbAsk(); }, 150);
    return;
  }
  if (!B.possible(p)) { try { await B.refresh(); } catch(e) {} }
  if (!cloudBackupTo(kind)) toast(`Backups to ${B.name(p)} aren't available right now. Try again in a little while.`);
  scheduleRender();
}
function backupWhereSheet(){
  const B = cloudBk(), via = k => !!(B && B.possible(BK_PROV[k]));
  if (B) ["gdrive", "onedrive"].forEach(k => { if (via(k) && !B.connected(BK_PROV[k])) B.connectUrl(BK_PROV[k]); });
  const cloudCard = (kind, title) => card(kind, title, [B.connected(BK_PROV[kind]) ? `Your ${title} is connected.` : `Click the button below and allow Studyboard in the page that opens.`, `Every hour, a backup of everything goes to <b>Studyboard › Backups</b> in your ${title}. The latest also shows in Files, and you can restore any day from Restore a Device Copy.`], `Back Up to ${title}`);
  if (!FSB.supported() && !via("gdrive") && !via("onedrive")) { toast("Automatic backups need Chrome or Edge on a computer, or Google Drive or OneDrive connected"); return; }
  const card = (kind, title, steps, btn) => `<div class="bk-opt"><div class="bk-head"><span class="bk-ico bk-${kind}" aria-hidden="true">${BRAND_LOGO[kind] || ""}</span><strong>${title}</strong></div><ol>${steps.map(x => `<li>${x}</li>`).join("")}</ol><button type="button" class="btn small ${kind === "other" ? "" : "primary"}" data-fsb="${kind}">${btn}</button></div>`;
  openSheet(`<div class="sheet">${head("Automatic Backups")}<div class="sheet-body">
    <p style="margin:0">${via("gdrive") || via("onedrive") ? "Studyboard backs up everything every hour while it's open, straight to your Google Drive or OneDrive, or to a folder on this computer." : "Backs up everything to a folder on this computer every hour. Pick a Google Drive or OneDrive folder to keep a cloud copy too."}</p>
    ${via("gdrive") ? cloudCard("gdrive", "Google Drive") : !FSB.supported() ? "" : card("gdrive", "Google Drive", [`Install <a href="https://www.google.com/drive/download/" target="_blank" rel="noopener noreferrer">Google Drive for desktop</a> and sign in, if you haven't.`, "Click the button below. In the window that opens, choose <b>Google Drive</b> (on Windows it's the <b>G:</b> drive), then <b>My Drive</b>.", "Click <b>Select Folder</b>, then <b>Allow</b>/<b>Edit files</b>."], "Choose My Drive")}
    ${via("onedrive") ? cloudCard("onedrive", "OneDrive") : !FSB.supported() ? "" : card("onedrive", "OneDrive", ["OneDrive comes with Windows. Make sure you're signed in (cloud icon in the taskbar).", "Click the button below and choose the <b>OneDrive</b> folder, usually in your user folder, or its <b>Documents</b> folder.", "Click <b>Select Folder</b>, then <b>Allow</b>/<b>Edit files</b>."], "Choose OneDrive Folder")}
    ${!FSB.supported() ? "" : card("other", "Another Folder", ["Any folder on this computer or a USB drive works too, but it's only as safe as that disk."], "Choose a Folder")}
    ${FSB.supported() ? `<p class="mini" style="margin:0">For a folder, one named “Studyboard Backups” is created inside the one you pick.</p>` : ""}
  </div></div>`);
  $$("[data-fsb]", dlg).forEach(b => b.addEventListener("click", () => { const k = b.dataset.fsb; dlg.close(); chooseBackupFolder(k); }));
}
async function resumeFolderBackup(){
  if (!FSB.dir) return backupWhereSheet();
  try {
    const p = await FSB.dir.requestPermission({mode: "readwrite"});
    if (p === "granted") { FSB.status = "on"; await runFolderBackup(); toast("Automatic backups resumed"); }
  } catch(e) {}
  scheduleRender();
}
async function stopFolderBackup(){ await idbDel("dir"); FSB.dir = null; FSB.status = "off"; scheduleRender(); toast("Automatic folder backups turned off. Files already saved stay in the folder."); }
function scheduleFolderBackup(ms){ if (FSB.status !== "on") return; clearTimeout(FSB.timer); FSB.timer = setTimeout(() => fxDefer(runFolderBackup), Math.max(ms, fxBusyMs() + 400)); }
async function writeText(dir, name, text){ const fh = await dir.getFileHandle(name, {create: true}); const w = await fh.createWritable(); await w.write(text); await w.close(); }
const safeName = s => String(s || "").replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "_").replace(/\s+/g, " ").trim().slice(0, 100) || "Untitled";
/* A much smaller copy never replaces the folder's latest backup without asking: after a fresh install or a copy that couldn't
   be loaded, the app can start nearly empty, and its first backup would otherwise overwrite the real one */
const BK_KINDS = ["tasks", "courses", "notes", "decks", "files", "events"];
const bkCount = o => BK_KINDS.reduce((n, k) => n + (Array.isArray(o && o[k]) ? o[k].length : Object.keys((o && o[k]) || {}).length), 0);
const bkShrinks = (was, now) => was >= 5 && now < was / 2;
async function folderLatestCount(){
  try {
    let text = "";
    if (DESK && FSB.dir && FSB.dir.rel != null) { const b = await DESK.read((FSB.dir.rel ? FSB.dir.rel + "/" : "") + "studyboard-latest.json"); if (!b) return 0; text = new TextDecoder().decode(b); }
    else text = await (await (await FSB.dir.getFileHandle("studyboard-latest.json")).getFile()).text();
    return bkCount(JSON.parse(text));
  } catch(e) { return e && e.name === "NotFoundError" ? 0 : -1; }
}
async function folderShrinkOk(now, quiet){
  if (FSB.size == null) FSB.size = await folderLatestCount();
  if (FSB.size < 0) { FSB.size = null; return !quiet; }
  if (!bkShrinks(FSB.size, now)) return true;
  if (quiet || FSB.hold) return false;
  const yes = await askBox({title: "Replace Your Folder Backup?", text: `The latest backup in ${FSB.where || "your backup folder"} has ${plural0(FSB.size, "item")}, but Studyboard has only ${plural0(now, "item")} right now. Replacing it could lose work.`, yes: "Replace Backup", no: "Keep the Folder's Copy"});
  if (yes !== true) { FSB.hold = true; toast("Backups to the folder are paused until Studyboard restarts, so its bigger copy is kept. To use it, choose Import from a Backup File in Settings and pick studyboard-latest.json in that folder."); }
  return yes === true;
}
async function runFolderBackup(quiet){
  if (FSB.status !== "on" || !FSB.dir || FSB.busy) return;
  FSB.busy = true;
  try {
    const now = bkCount(state);
    if (!now || !(await folderShrinkOk(now, quiet === true))) { FSB.busy = false; return; }
    let owner = ""; try { owner = localStorage.getItem(OWNER) || NO_OWNER; } catch(e) {}
    const json = JSON.stringify(Object.assign({app: "studyboard", savedAt: new Date().toISOString(), owner}, exportArrays()), null, 1);
    await writeText(FSB.dir, "studyboard-latest.json", json);
    FSB.size = now;
    const daily = await FSB.dir.getDirectoryHandle("Daily backups", {create: true});
    await writeText(daily, `studyboard-${todayISO()}.json`, json);
    const names = []; for await (const [n, h] of daily.entries()) if (h.kind === "file" && /^(studioso|studyboard)-\d{4}-\d{2}-\d{2}\.json$/.test(n)) names.push(n);
    names.sort(); for (const n of names.slice(0, Math.max(0, names.length - 90))) { try { await daily.removeEntry(n); } catch(e) {} }
    const done = deskDone(), put = {};
    const filesDir = await FSB.dir.getDirectoryHandle("Files", {create: true});
    let copied = 0;
    for (const f of Object.values(state.files)) {
      if (f.kind !== "file") continue;
      for (let i = 0; i < f.revs.length; i++) {
        const r = f.revs[i];
        if (!r.assetId || done[r.assetId] || copied >= 25) continue;
        try {
          const c = courseOf(f.courseId), fo = foldersOf(f.courseId).find(x => x.id === f.folderId);
          const d1 = await filesDir.getDirectoryHandle(safeName(c ? courseLabel(c) : "General"), {create: true});
          let d2 = await d1.getDirectoryHandle(safeName(fo ? fo.name : "Other"), {create: true});
          const cd = clsDirOf(f.courseId, f.folderId, f.cls); if (cd) d2 = await d2.getDirectoryHandle(cd, {create: true});
          const base = safeName(r.name || f.name), fname = f.revs.length > 1 ? base.replace(/(\.[^.]+)?$/, ` (Rev ${revLetter(i)})$1`) : base;
          const bytes = await assetBytes(r.assetId);
          // another file with this name is already there: this one gets a number, and neither replaces the other
          let to = fname;
          for (let k = 2; k < 50; k++) {
            let had = null; try { had = await (await d2.getFileHandle(to)).getFile(); } catch(e) { break; }
            if (!had.size) break;
            if (had.size === bytes.byteLength) { const a = new Uint8Array(await had.arrayBuffer()), b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes); if (a.every((x, i) => x === b[i])) break; }
            to = fname.replace(/(\.[^.]+)?$/, ` (${k})$1`);
          }
          const fh = await d2.getFileHandle(to, {create: true}); const w = await fh.createWritable(); await w.write(bytes); await w.close();
          done[r.assetId] = put[r.assetId] = d2.rel ? d2.rel + "/" + to : 1; copied++;
        } catch(e) { }
      }
    }
    try { localStorage.setItem("studioso:fsFiles", JSON.stringify(Object.assign(deskDone(), put))); } catch(e) {}
    FSB.last = Date.now();
    try { localStorage.setItem("studioso:fsLast", String(FSB.last)); localStorage.setItem("studioso:lastExport", String(FSB.last)); } catch(e) {}
    if (copied >= 25) scheduleFolderBackup(15000);
  } catch(e) {
    console.warn("Folder backup failed", e);
    if (e && (e.name === "NotAllowedError" || e.name === "SecurityError")) FSB.status = "paused";
    else if (e && e.name === "NotFoundError") { FSB.status = "paused"; toast("The backup folder was moved or deleted. Choose it again in Settings."); }
  }
  FSB.busy = false;
  scheduleRender();
}
setInterval(() => scheduleFolderBackup(0), 60 * 60000);
function cloudBackupRow(){
  const B = cloudBk(); if (!B) return "";
  const p = B.provider(), st = B.state();
  if (B.on()) {
    const ago = st.last ? (() => { const m = Math.round((Date.now() - st.last) / 60000); return m < 1 ? "just now" : m < 60 ? m + " min ago" : m < 1440 ? Math.round(m / 60) + " h ago" : Math.round(m / 1440) + " days ago"; })() : "not yet";
    return `<div class="cap-row cbk-row"><span class="cbk-t">Automatic Backups<span class="sub">${st.busy ? "Backing up now…" : st.err ? esc(st.err) : `Saving to ${esc(B.name(p))} › Studyboard › Backups every hour, last saved ${ago}. The latest is in Files and in Restore a Backup.`}</span></span><span class="cbk-btns"><button class="btn small" data-act="cbk-now"${st.busy ? " disabled" : ""}>Back Up Now</button><button class="btn small" data-act="cbk-stop">Stop</button></span></div>`;
  }
  if (B.pending()) return `<div class="cap-row cbk-row"><span class="cbk-t">Automatic Backups<span class="sub">Waiting for ${esc(B.name(B.pending()))} to connect. Finish in the page that opened.</span></span><button class="btn small" data-act="cbk-stop">Cancel</button></div>`;
  return "";
}
function folderBackupRow(){
  if (inPreview()) return "";
  { const c = !DESK && cloudBackupRow(); if (c) return c; }
  // On the website, backups go to Google Drive or OneDrive. A folder backup someone already set up keeps its own row below
  if (!DESK && cloudBk() && FSB.status !== "on" && FSB.status !== "paused") {
    const B = cloudBk(); if (B.ready() && !B.loaded()) B.refresh();
    return `<div class="cap-row cbk-row"><span class="cbk-t">Automatic Backups<span class="sub">${B.ready() ? "Back up everything to your Google Drive or OneDrive every hour." : "Make a free account to back up everything to your Google Drive or OneDrive every hour."}</span></span><span class="cbk-btns"><button class="btn small" data-act="cbk-go" data-id="gdrive">Google Drive</button><button class="btn small" data-act="cbk-go" data-id="onedrive">OneDrive</button></span></div>`;
  }
  if (DESK) {
    const ago = FSB.last ? (() => { const m = Math.round((Date.now() - FSB.last) / 60000); return m < 1 ? "just now" : m < 60 ? m + " min ago" : m < 1440 ? Math.round(m / 60) + " h ago" : Math.round(m / 1440) + " days ago"; })() : "not yet";
    return `<div class="cap-row" style="flex-wrap:wrap"><span style="flex:1;min-width:220px;font-weight:600">Studyboard Folder on This Computer<span class="sub">Your data, daily backups and every uploaded file are kept in ${esc(FSB.where)} (last saved ${ago}). Pick a folder inside OneDrive or Google Drive for an extra cloud copy.</span></span><button class="btn small primary" data-act="desk-open">Open Folder</button><button class="btn small" data-act="desk-choose">Change</button></div>
      <div class="cap-row"><span style="flex:1;font-weight:600">Studyboard for ${DESK.platform === "darwin" ? "Mac" : "Windows"}<span class="sub">Version ${esc(DESK.version)}. Works offline and syncs with your account when you're online.</span></span></div>`;
  }
  if (!FSB.supported()) return `<div class="cap-row"><span style="flex:1;font-weight:600">Automatic Backups<span class="sub">Folder backups need Chrome or Edge on a computer. On this device, use Export a Backup File.</span></span></div>`;
  const ago = FSB.last ? (() => { const m = Math.round((Date.now() - FSB.last) / 60000); return m < 1 ? "just now" : m < 60 ? m + " min ago" : m < 1440 ? Math.round(m / 60) + " h ago" : Math.round(m / 1440) + " days ago"; })() : "not yet";
  const sub = FSB.status === "on" ? `Saving to “${esc(FSB.where)}”, last saved ${ago}` : FSB.status === "paused" ? `Paused. Your browser needs permission again for “${esc(FSB.where)}”.` : "Back up automatically to Google Drive, OneDrive or a folder on this computer";
  const btns = FSB.status === "on" ? `<button class="btn small" data-act="fsb-choose">Change</button><button class="btn small" data-act="fsb-stop">Stop</button>`
    : FSB.status === "paused" ? `<button class="btn small primary" data-act="fsb-resume">Resume</button><button class="btn small" data-act="fsb-choose">Change</button>`
    : `<button class="btn small primary" data-act="fsb-choose">Set Up</button>`;
  return `<div class="cap-row cbk-row"><span class="cbk-t">Automatic Backups<span class="sub">${sub}</span></span>${btns}</div>`;
}


/* Desktop app: local folder, offline files, clean shutdown */
function deskDir(rel, name){
  const join = n => (rel ? rel + "/" : "") + n;
  const bytesOf = async parts => {
    if (parts.every(x => typeof x === "string")) return parts.join("");
    const arr = await Promise.all(parts.map(async x => typeof x === "string" ? new TextEncoder().encode(x) : x instanceof Blob ? new Uint8Array(await x.arrayBuffer()) : x instanceof ArrayBuffer ? new Uint8Array(x) : x));
    const out = new Uint8Array(arr.reduce((n, a) => n + a.length, 0)); let o = 0; arr.forEach(a => { out.set(a, o); o += a.length; }); return out;
  };
  return {kind: "directory", name: name || "Studyboard", rel,
    getDirectoryHandle: async (n, o) => { const r = join(n); if (o && o.create) await DESK.mkdir(r); else if (!(await DESK.exists(r))) throw Object.assign(new Error("Not found"), {name: "NotFoundError"}); return deskDir(r, n); },
    getFileHandle: async n => ({name: n, kind: "file", createWritable: async () => { const parts = []; return {write: async d => { parts.push(d); }, close: async () => { await DESK.write(join(n), await bytesOf(parts), /^Files(\/|$)/.test(join(n)) ? {untrusted: true} : undefined); }}; },
      getFile: async () => { const b = await DESK.read(join(n)); if (!b) throw Object.assign(new Error("Not found"), {name: "NotFoundError"}); return new Blob([b]); }}),
    entries: async function* () { for (const e of await DESK.list(rel)) yield [e.name, {kind: e.dir ? "directory" : "file", name: e.name}]; },
    removeEntry: async n => DESK.remove(join(n)),
    queryPermission: async () => "granted", requestPermission: async () => "granted"};
}
const deskDone = () => { try { return JSON.parse(localStorage.getItem("studioso:fsFiles") || "{}"); } catch(e) { return {}; } };
// (rel: where its copy was put, so a file is found by that and not only by its name)
function deskMarkDone(id, rel){ const d = deskDone(); d[id] = rel || 1; try { localStorage.setItem("studioso:fsFiles", JSON.stringify(d)); } catch(e) {} }
// A class's own folder inside Lecture Notes ("2026-10-05 Lecture 7"), for a file linked to a class (from 99-class-sessions.js)
const clsDirOf = (cid, fid, key) => { if (fid !== "notes" || !key || !window.SBCLS || !SBCLS.dirOf) return ""; try { return safeName(SBCLS.dirOf(cid, key)); } catch(e) { return ""; } };
function deskMirrorRel(f, i, courseId, folderId){
  const cid = courseId != null ? courseId : f.courseId, fid = folderId != null ? folderId : f.folderId;
  const c = courseOf(cid) || state.courses[cid], fo = foldersOf(cid).find(x => x.id === fid);
  const r = f.revs ? f.revs[i] : null, nm = safeName((r && r.name) || f.name);
  const fname = f.revs && f.revs.length > 1 ? nm.replace(/(\.[^.]+)?$/, ` (Rev ${revLetter(i)})$1`) : nm;
  const cd = clsDirOf(cid, fid, f.cls);
  return `Files/${safeName(c ? courseLabel(c) : "General")}/${safeName(fo ? fo.name : "Other")}/${cd ? cd + "/" : ""}${fname}`;
}
function deskRevOf(id){
  for (const f of Object.values(state.files)) { const i = (f.revs || []).findIndex(r => r.assetId === id); if (i >= 0) return {f, i}; }
  return null;
}
// Where this version of a file is in the Studyboard folder, or "". The place noted when it was saved here comes first; then the one it
// was added at (maybe on another computer) and the one its name gives. Two files can share a name in one folder ("Syllabus.pdf"
// twice), so those two can hold the other file: then the one there is this one only if its size fits
async function deskFind(f, i){
  const r = f.revs[i], noted = deskDone()[r.assetId];
  if (typeof noted === "string" && await DESK.exists(noted)) return noted;
  for (const rel of [r.localRel, deskMirrorRel(f, i)]) {
    if (!rel || !(await DESK.exists(rel))) continue;
    const low = rel.toLowerCase(), same = Object.values(state.files).flatMap(o => (o.revs || []).filter((x, j) => x.assetId !== r.assetId && (String(x.localRel || "").toLowerCase() === low || deskMirrorRel(o, j).toLowerCase() === low)));
    if (!same.length) return rel;
    const n = ((await DESK.read(rel)) || "").length;
    // (a file edited in place has a size of its own: it stays with the one that was added there)
    if (n === r.size || ((rel === r.localRel || !r.size) && !same.some(x => x.size === n))) return rel;
  }
  return "";
}
async function deskUniqueRel(rel){
  if (!(await DESK.exists(rel))) return rel;
  for (let k = 2; k < 500; k++) { const r = rel.replace(/(\.[^./]+)?$/, ` (${k})$1`); if (!(await DESK.exists(r))) return r; }
  return rel.replace(/(\.[^./]+)?$/, ` (${uid()})$1`);
}
const deskAssets = {
  upload: async (file, o = {}) => {
    const type = o.type || file.type || "application/octet-stream";
    const bytes = new Uint8Array(await file.arrayBuffer());
    const rel = await deskUniqueRel(deskMirrorRel({name: file.name, courseId: o.courseId || "", folderId: o.folderId || "other", cls: o.cls || ""}, 0, o.courseId || "", o.folderId || "other"));
    await DESK.write(rel, bytes, o.untrusted || o.origin ? {untrusted: true, origin: o.origin || ""} : undefined);
    let id = "local:" + uid();
    if (sbActive() && cloud.on && navigator.onLine !== false) { try { id = (await sbAssets.upload(file, {type})).id; } catch(e) {} }
    deskMarkDone(id, rel);
    return {id, url: "#", sizeBytes: file.size, contentType: type, localRel: rel};
  },
  // Local copies are never removed, only the online copy
  delete: async id => { if (!/^local:/.test(id) && sbActive()) { try { await sbAssets.delete(id); } catch(e) {} } return {deleted: true}; }
};
let deskPromoting = false;
let deskUpWarnAt = 0;
async function deskPromote(){
  if (!DESK || deskPromoting || !sbActive() || !cloud.on || navigator.onLine === false) return;
  deskPromoting = true;
  // Each file on its own: one that can't upload (too big, storage full, a type that can't be stored) no longer stops the others,
  // and the student is told, since until it uploads it can't be opened on their phone or another computer
  let n = 0;
  const failed = [];
  try {
    for (const f of Object.values(state.files)) {
      if (f.kind !== "file" || !(f.revs || []).some(r => /^local:/.test(r.assetId) && r.localRel)) continue;
      const nf = clone(f); let changed = false;
      for (const r of nf.revs) {
        if (!/^local:/.test(r.assetId) || !r.localRel) continue;
        if (navigator.onLine === false) break;
        const bytes = await DESK.read(r.localRel); if (!bytes) continue;
        try {
          const up = await sbAssets.upload(new File([bytes], r.name || f.name, {type: r.type || "application/octet-stream"}), {type: r.type || "application/octet-stream"});
          deskMarkDone(up.id, r.localRel); r.assetId = up.id; changed = true; n++;
        } catch (e) { failed.push({name: f.name, why: String((e && e.message) || e || "")}); }
      }
      if (changed) applyChanges([{kind: "file", id: f.id, after: nf}], "");
    }
  } catch (e) { console.warn("upload local files", e); }
  if (n) toast(`Uploaded ${n} file${n === 1 ? "" : "s"}, so ${n === 1 ? "it opens" : "they open"} on your other devices too`);
  if (failed.length && Date.now() - deskUpWarnAt > 6 * 3600e3) {
    deskUpWarnAt = Date.now();
    const why = failed[0].why, full = /quota|storage|exceed|limit|too large|payload|413/i.test(why);
    toast(`${failed.length === 1 ? `“${failed[0].name}” couldn't` : `${failed.length} files couldn't`} upload to your account${full ? " (a storage or size limit)" : ""}, so ${failed.length === 1 ? "it only opens" : "they only open"} on this computer.`, null, null, {error: true});
  }
  deskPromoting = false;
}
async function deskOpenAsset(id){
  const hit = deskRevOf(id);
  if (hit) {
    const at = await deskFind(hit.f, hit.i);
    if (at) { const err = await DESK.openFile(at); if (err) toast("Couldn't open the file: " + err); return; }
    if (/^local:/.test(id)) { toast("That file isn't in the Studyboard folder any more"); return; }
    try {
      toast("Downloading…");
      // (never over a file that's already there: with that name taken, this one gets a number)
      const bytes = await assetBytes(id), rel = await deskUniqueRel(deskMirrorRel(hit.f, hit.i));
      await DESK.write(rel, bytes, {untrusted: true}); deskMarkDone(id, rel);
      const err = await DESK.openFile(rel); if (err) toast("Couldn't open the file: " + err);
    } catch(e) { toast(navigator.onLine === false ? "You're offline and this file hasn't been saved to this computer yet" : "Couldn't download the file. Try again."); }
  }
}
async function deskChooseFolder(){
  const p = await DESK.chooseDir();
  if (!p) return;
  FSB.where = p; FSB.dir = deskDir(""); FSB.size = null; FSB.hold = false;
  toast(`Studyboard now saves to ${p}`);
  await runFolderBackup(); scheduleRender();
}
async function deskBoot(){
  caps.assets = deskAssets;
  document.body.classList.add("desk"); document.documentElement.classList.add("desk");
  if (DESK.platform === "darwin") { document.body.classList.add("mac"); document.documentElement.classList.add("mac"); }
  if (DESK.onFullscreen) DESK.onFullscreen(on => { document.body.classList.toggle("fs", on); deskTint(); const b = dlg.open && dlg.querySelector('[data-act="sbw-fs"]'); if (b) b.textContent = on ? "Exit Full Screen" : "Full Screen"; });
  window.addEventListener("focus", async () => { try { const w = await DESK.dataDir(); if (w && FSB.where && w !== FSB.where) { FSB.where = w; scheduleRender(); } } catch(e) {} });
  // (out: someone signed out here, which clears this device. The copy in the folder is theirs, so it isn't loaded back in)
  let has = false, out = false; try { has = !!localStorage.getItem(LS2) || spillMarked(); out = localStorage.getItem(OWNER) === NO_OWNER; } catch(e) {}
  if (has) { try { const b = await DESK.read("studyboard-latest.json"); if (b) { const f = JSON.parse(new TextDecoder().decode(b)); if (f && f.app === "studyboard" && Array.isArray(f.tasks)) deskFolderCopy = f; } } catch(e) {} }
  if (!has && !out) { try { const b = (await DESK.read("studyboard-latest.json")) || (await DESK.read("studioso-latest.json")); if (b) { const t = new TextDecoder().decode(b), f = JSON.parse(t);
    // a big planner doesn't fit in localStorage: it goes to IndexedDB, where saveLocal keeps big copies
    let put = false;
    if (t.length <= SPILL_AT) { try { localStorage.setItem(LS2, t); put = true; } catch(e) {} }
    if (!put && spillOk()) { await spillWrite(t); spilled = true; put = true; }
    if (put) localStorage.setItem(FOLDER_FROM, f && typeof f.owner === "string" && f.owner ? f.owner.slice(0, 80) : "?"); } } catch(e) { console.warn("No local copy to restore", e); } }
  DESK.onFlush(async () => {
    clearTimeout(FSB.timer);
    for (let k = 0; k < 40 && FSB.busy; k++) await sleep(100);
    try { await runFolderBackup(true); } catch(e) {}
    DESK.flushed();
  });
  deskTint();
}

