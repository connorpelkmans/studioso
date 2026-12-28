// node tests/desktop-folder.e2e.js (Playwright + Chromium; no network)
// The desktop app's Studyboard folder, with a stand-in for the desktop bridge and a disk in memory: two files with the same name in one
// folder each open as themselves, files already on the disk keep opening from where they are and are never written over, and signing
// out isn't undone by the copy in the folder.
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const INDEX = path.resolve(process.env.INDEX || path.join(__dirname, "..", "index.html")), ROOT = path.dirname(INDEX);
const TYPES = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css"};
const web = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0]).replace(/^\/+$/, "/index.html")); fs.readFile(f.startsWith(ROOT) ? f : "/nonexistent", (e, b) => { r.writeHead(e ? 404 : 200, {"content-type": TYPES[path.extname(f)] || "application/octet-stream"}); r.end(e ? "" : b); }); });
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) bad++; console.log((c ? "ok - " : "NOT OK - ") + m); };

const D = "Files/General/Other/";
const file = (id, name, asset, body, extra) => ({id, kind: "file", name, courseId: "", folderId: "other", created: 1, revs: [Object.assign({assetId: asset, size: body.length, type: "text/plain", at: 1, name}, extra)]});

async function desktop(browser, base, disk, seed) {
  const ctx = await browser.newContext({viewport: {width: 1200, height: 900}, serviceWorkers: "block"}), wrote = [];
  await ctx.routeWebSocket(/supabase\.co/, ws => ws.close());
  await ctx.route(u => !/127\.0\.0\.1/.test(u.host) && !/^(blob|data):/.test(u.href), r => r.abort());
  await ctx.exposeFunction("__read", p => disk.has(p) ? disk.get(p) : null);
  await ctx.exposeFunction("__write", (p, t) => { wrote.push(p); disk.set(p, t); return true; });
  await ctx.addInitScript(({v2, owner, done}) => {
    window.__SB_TEST = true; window.__opened = [];
    if (!localStorage.getItem("seeded")) {
      ["seeded", "sb:onboarded", "studioso:welcomed"].forEach(k => localStorage.setItem(k, "1")); ["studioso:tour", "studyboard:tour"].forEach(k => localStorage.setItem(k, "done"));
      localStorage.setItem("studioso:sb", '"local"');
      if (v2) localStorage.setItem("coursework:v2", JSON.stringify(Object.assign({v: 2, updated: Date.now(), courses: [], tasks: [], files: [], notes: [], decks: [], events: [], settings: {capacity: 15}}, v2)));
      if (owner) localStorage.setItem("studioso:owner", owner);
      if (done) localStorage.setItem("studioso:fsFiles", JSON.stringify(done));
    }
    const enc = new TextEncoder(), text = d => typeof d === "string" ? d : new TextDecoder().decode(d);
    const own = {version: "1.0.0", platform: "win32", dataDir: async () => "C:\\Studyboard", mkdir: async () => true, list: async () => [],
      read: async p => { const t = await window.__read(p); return t == null ? null : enc.encode(t); }, write: async (p, d) => window.__write(p, text(d)), exists: async p => (await window.__read(p)) != null,
      openFile: async p => { __opened.push(p); return ""; }, onFlush: f => { window.__flush = f; }, flushed: () => { window.__flushed = true; }, getDesktopSettings: async () => ({}), getPower: async () => ({})};
    window.studiosoDesktop = new Proxy(own, {get: (t, k) => k in t ? t[k] : k === "then" ? undefined : () => Promise.resolve(null)});
  }, seed || {});
  const page = await ctx.newPage(); page.on("pageerror", e => console.log("page error:", e.message));
  const up = () => page.waitForFunction(() => window.__sbSync && window.__flush, null, {timeout: 40000});
  await page.goto(base); await up();
  return {ctx, page, wrote, up,
    // what's in the account, as this computer keeps it to open files without the network
    online: files => page.evaluate(async list => { for (const [id, t] of list) await __sbSync.FCACHE.put(id, new Blob([t])); }, files),
    // opens a file the way its link does; the place on the disk that was opened
    open: async id => { await page.evaluate(i => { __opened.length = 0; const a = document.createElement("a"); a.href = "#"; a.dataset.asset = i; document.body.appendChild(a); a.click(); a.remove(); }, id);
      await page.waitForFunction(() => __opened.length, null, {timeout: 6000}).catch(() => {}); return page.evaluate(() => __opened[0] || ""); },
    backup: async () => { await page.evaluate(() => { window.__flushed = false; __flush(); }); await page.waitForFunction(() => window.__flushed, null, {timeout: 20000}); }};
}

(async () => {
  await new Promise(r => web.listen(0, "127.0.0.1", r));
  const base = "http://127.0.0.1:" + web.address().port + "/", browser = await chromium.launch({executablePath});
  try {
    /* two photos called image.jpg, neither on this computer yet */
    let disk = new Map();
    let d = await desktop(browser, base, disk, {v2: {files: [file("fa", "image.jpg", "u1/a", "PHOTO-ONE"), file("fb", "image.jpg", "u1/b", "PHOTO-NUMBER-TWO")]}});
    await d.online([["u1/a", "PHOTO-ONE"], ["u1/b", "PHOTO-NUMBER-TWO"]]);
    const a = await d.open("u1/a"), b = await d.open("u1/b");
    ok(disk.get(a) === "PHOTO-ONE" && disk.get(b) === "PHOTO-NUMBER-TWO", `two files with one name each open as themselves: ${a}, ${b}`);
    ok(await d.open("u1/a") === a && await d.open("u1/b") === b, "and again from the same places");
    await d.backup(); await d.backup();
    ok(disk.get(a) === "PHOTO-ONE" && disk.get(b) === "PHOTO-NUMBER-TWO" && [...disk.keys()].filter(k => k.startsWith("Files/")).length === 2, "the folder backup keeps both, with no more copies");
    await d.ctx.close();

    /* the folder backup copies them first */
    disk = new Map();
    d = await desktop(browser, base, disk, {v2: {files: [file("fa", "image.jpg", "u1/a", "PHOTO-ONE"), file("fb", "image.jpg", "u1/b", "PHOTO-NUMBER-TWO")]}});
    await d.online([["u1/a", "PHOTO-ONE"], ["u1/b", "PHOTO-NUMBER-TWO"]]); await d.backup();
    const vals = [...disk].filter(([k]) => k.startsWith("Files/")).map(x => x[1]).sort();
    ok(JSON.stringify(vals) === '["PHOTO-NUMBER-TWO","PHOTO-ONE"]', "the folder backup keeps both files of one name: " + JSON.stringify(vals));
    ok(disk.get(await d.open("u1/a")) === "PHOTO-ONE" && disk.get(await d.open("u1/b")) === "PHOTO-NUMBER-TWO", "and each opens as itself");
    await d.ctx.close();

    /* a folder an earlier version wrote: files are marked as copied, with no note of where */
    disk = new Map([[D + "notes.txt", "MY NOTES"], [D + "essay.txt", "ESSAY, EDITED IN WORD"], [D + "lab.txt", "LAB AS ADDED, THEN EDITED"], [D + "lab (2).txt", "OTHER LAB"], [D + "quiz.txt", "THE SECOND QUIZ"]]);
    const before = JSON.stringify([...disk]);
    d = await desktop(browser, base, disk, {done: {"u1/n": 1, "u1/e": 1, "u1/l1": 1, "u1/l2": 1, "u1/q1": 1, "u1/q2": 1}, v2: {files: [file("n", "notes.txt", "u1/n", "MY NOTES"), file("e", "essay.txt", "u1/e", "ESSAY"),
      file("l1", "lab.txt", "u1/l1", "LAB AS ADDED", {localRel: D + "lab.txt"}), file("l2", "lab.txt", "u1/l2", "OTHER LAB", {localRel: D + "lab (2).txt"}), file("q1", "quiz.txt", "u1/q1", "QUIZ ONE"), file("q2", "quiz.txt", "u1/q2", "THE SECOND QUIZ")]}});
    await d.online([["u1/q1", "QUIZ ONE"]]); d.wrote.length = 0;
    ok(await d.open("u1/n") === D + "notes.txt", "a file already on the disk opens from where it is");
    ok(await d.open("u1/e") === D + "essay.txt", "so does one edited there since");
    ok(await d.open("u1/l1") === D + "lab.txt" && await d.open("u1/l2") === D + "lab (2).txt", "and two of one name added on this computer, the first edited since");
    ok(await d.open("u1/q2") === D + "quiz.txt", "the file that had been written over another one opens");
    ok(!d.wrote.some(k => k.startsWith("Files/")), "none of that writes in the folder: " + d.wrote.filter(k => k.startsWith("Files/")));
    const q1 = await d.open("u1/q1");
    ok(q1 !== D + "quiz.txt" && disk.get(q1) === "QUIZ ONE", "the one that was lost from the disk comes back beside it: " + q1);
    ok(JSON.parse(before).every(([k, v]) => disk.get(k) === v), "every file that was there is as it was");
    await d.ctx.close();

    /* signing out */
    disk = new Map();
    const task = {id: "t1", title: "Private essay", courseId: "", type: "Assignment", due: "2027-01-10", status: "todo", order: 1, checklist: [], history: []};
    const titles = p => p.evaluate(() => Object.values(__sbSync.state.tasks).map(t => t.title).join());
    d = await desktop(browser, base, disk, {owner: "u1", v2: {tasks: [task]}});
    await d.backup();
    ok(/Private essay/.test(disk.get("studyboard-latest.json") || ""), "the folder has a copy of the planner");
    await d.page.evaluate(() => __sbSync.wipeDeviceData2()); await d.page.reload(); await d.up(); await d.page.waitForTimeout(1500);
    ok(await titles(d.page) === "", "after signing out, the next start doesn't load it back: " + await titles(d.page));
    ok(/Private essay/.test(disk.get("studyboard-latest.json") || ""), "the copy in the folder is left alone");
    await d.ctx.close();
    d = await desktop(browser, base, disk, {}); await d.page.waitForTimeout(1500);
    ok(await titles(d.page) === "Private essay", "a new install still starts from the copy in the folder");
    await d.ctx.close();
  } finally { await browser.close(); web.close(); }
  console.log(`desktop-folder.e2e.js: ${n - bad} of ${n} checks passed`);
  assert(!bad, bad + " checks failed");
})().catch(e => { console.error(e.message || e); process.exit(1); });
