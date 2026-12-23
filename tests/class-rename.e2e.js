// node tests/class-rename.e2e.js [shots dir]: naming a class from its page. A class from the school calendar shows the calendar's name
// ("NK1 Module 8, Class 3") with a pencil; Rename lets the student type their own, which shows on the page, in the course's class
// list and on its Files folder, syncs with the course (course.clsNames) and survives a reload; Cancel and Escape leave it as it was;
// "Use the Calendar's Name" goes back; a class with no name gets "Add a Name"; clearing a name leaves the class without one.
const path = require("path"), assert = require("assert"), http = require("http"), fs = require("fs");
const {chromium, executablePath} = require("./pw");
const SHOTS = process.argv[2] || "";
// Served over http, not opened as a file: Chromium doesn't always keep a file:// page's localStorage and sessionStorage across a reload
// (seen here in several of a few dozen runs: the reloaded page started with both empty, so the seed below went in again, without the name)
const ROOT = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".css": "text/css", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2"};
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html";
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const NOW = new Date(2026, 9, 5, 10, 30, 0);
const at = (d, h, m) => new Date(d + "T" + String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0") + ":00").getTime();
const SEED = {v: 2,
  courses: [{id: "c2", name: "Nursing Knowledge 1", code: "BSNC 1000", color: "#C9971C", created: at("2026-09-01", 9, 0), classDates: {from: "2026-09-07", until: "2026-12-11"}},
    {id: "c1", name: "Biology", code: "BIO 101", color: "#3B6FE0", created: at("2026-09-01", 9, 0), classDates: {from: "2026-09-07", until: "2026-12-11"},
      meetings: [{id: "m1", kind: "Lecture", days: [1, 3], start: "10:00", end: "11:20", where: "Hall B 120"}]}],
  tasks: [], decks: [], notes: [], files: [],
  events: [{id: "e1", title: "NK1 Module 8, Class 3", courseId: "c2", label: "Lecture", date: "2026-10-06", start: "08:30", end: "10:30", where: "SE12 403"},
    {id: "e3", title: "NK 1 Module 9, Class 1", courseId: "c2", label: "Lecture", date: "2026-10-09", start: "12:00", end: "14:00", where: "SW3 4675/95"}],
  settings: {}, updated: 1};
const act = (page, a, id, extra) => page.evaluate(([a, i, x]) => { const b = document.createElement("button"); b.dataset.act = a; if (i) b.dataset.id = i; x && Object.entries(x).forEach(([k, v]) => { b.dataset[k] = v; }); b.style.display = "none"; document.body.appendChild(b); b.click(); b.remove(); }, [a, id, extra]);
const store = page => page.evaluate(() => JSON.parse(localStorage.getItem("coursework:v2")));
const shot = async (page, name, sel) => { if (!SHOTS) return; await page.waitForTimeout(250); await (sel ? page.locator(sel).first() : page).screenshot({path: path.join(SHOTS, name + ".png")}); };

(async () => {
  await new Promise(r => server.listen(0, r)); const BASE = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  const ctx = await browser.newContext({viewport: {width: 1180, height: 820}, deviceScaleFactor: SHOTS ? 2 : 1, serviceWorkers: "block"});
  await ctx.clock.install({time: NOW});
  await ctx.addInitScript(seed => { window.__SB_TEST = true; try { if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "1"); localStorage.setItem("coursework:v2", JSON.stringify(seed)); } } catch (e) {} }, SEED);
  const page = await ctx.newPage(), errs = [];
  page.on("pageerror", e => errs.push(e.message));
  await page.goto(BASE); await page.waitForTimeout(1500);
  const KEY = await page.evaluate(() => { const x = window.SBCLS.classesOf(window.__sbSync.state.courses.c2).find(y => y.date === "2026-10-06"); return x && x.key; });
  ok(!!KEY, "the calendar's class is a class of the course: " + KEY);
  // the name box is focused on a short timer after Rename (99-class-sessions.js): wait for it rather than a fixed 150ms
  const editing = () => page.waitForFunction(() => document.activeElement && document.activeElement.id === "clsNameIn", null, {timeout: 5000}).catch(() => {});
  const open = async (cid, key) => { await page.evaluate(([c, k]) => window.SBCLS.open(c, k), [cid, key]); await page.waitForSelector(".cls-sheet"); await page.waitForTimeout(200); };
  await open("c2", KEY);
  ok((await page.textContent(".cls-sheet .cls-name")).trim() === "NK1 Module 8, Class 3" && await page.locator('.cls-sheet [data-act="cls-name"].cls-name-ed').count() === 1, "the calendar's name shows, with a Rename pencil");
  // Rename, then Cancel: nothing changes
  await page.click('.cls-sheet [data-act="cls-name"]'); await editing();
  ok(await page.evaluate(() => document.activeElement && document.activeElement.id === "clsNameIn") && await page.inputValue("#clsNameIn") === "NK1 Module 8, Class 3", "Rename opens a name box, focused, with the name in it");
  await page.fill("#clsNameIn", "Something else"); await page.click('[data-act="cls-name-x"]'); await page.waitForTimeout(150);
  ok((await page.textContent(".cls-sheet .cls-name")).trim() === "NK1 Module 8, Class 3" && !(await store(page)).courses.find(c => c.id === "c2").clsNames, "Cancel leaves the name as it was");
  // Escape in the box cancels too, and the page stays open
  await page.click('.cls-sheet [data-act="cls-name"]'); await editing(); await page.fill("#clsNameIn", "Nope"); await page.keyboard.press("Escape"); await page.waitForTimeout(200);
  ok(await page.locator(".cls-sheet").count() === 1 && await page.locator("#clsNameIn").count() === 0 && (await page.textContent(".cls-sheet .cls-name")).trim() === "NK1 Module 8, Class 3", "Escape cancels the rename and leaves the class page open");
  // a new name, saved with Enter
  await page.click('.cls-sheet [data-act="cls-name"]'); await editing();
  await shot(page, "rename-box", ".cls-sheet");
  await page.fill("#clsNameIn", "  Heart failure   and fluids "); await page.keyboard.press("Enter"); await page.waitForTimeout(300);
  ok((await page.textContent(".cls-sheet .cls-name")).trim() === "Heart failure and fluids", "the new name shows on the page, tidied");
  ok((await page.textContent(".cls-sheet .cls-kick")).includes("Lecture 1"), "the class keeps its number");
  const c2 = (await store(page)).courses.find(c => c.id === "c2");
  ok(c2.clsNames && c2.clsNames[KEY] === "Heart failure and fluids", "it's saved on the course, by the class");
  await shot(page, "renamed", ".cls-sheet");
  // the calendar's name can come back
  await page.click('.cls-sheet [data-act="cls-name"]'); await editing();
  ok(await page.locator('[data-act="cls-name-auto"]').count() === 1, "the name box offers the calendar's name back");
  await page.click('[data-act="cls-name-x"]'); await page.waitForTimeout(150);
  // the course's class list and its Files folder show it
  await page.keyboard.press("Escape"); await page.waitForTimeout(300);
  await page.evaluate(() => { const d = document.querySelector("dialog[open]"); if (d) d.close(); const b = document.querySelector('[data-tab="courses"]'); if (b) b.click(); }); await page.waitForTimeout(200);
  await act(page, "open-course", "c2"); await page.waitForTimeout(300); await act(page, "course-tab", "lectures"); await page.waitForSelector(".cls-tab");
  ok(await page.locator('.cls-row:has-text("Heart failure and fluids")').count() === 1 && await page.locator('.cls-row:has-text("NK1 Module 8, Class 3")').count() === 0, "the course's class list shows the new name");
  await page.evaluate(() => { const S = window.__sbSync; S.ui.tab = "files"; S.ui.fCourse = "c2"; S.ui.fFolder = "notes"; S.ui.fCls = ""; S.render(); }); await page.waitForTimeout(400);
  ok(await page.locator('.lf-tile:has-text("Heart failure and fluids")').count() === 1, "its Files folder shows it too");
  // after a reload it's still there
  await page.reload(); await page.waitForFunction(() => window.SBCLS && window.__sbSync && window.__sbSync.state.courses.c2, null, {timeout: 15000}); await page.waitForTimeout(300);
  // where it's kept, step by step: the saved copy, the app's data once it has started, the class page
  const kept = await page.evaluate(k => { const s = JSON.parse(localStorage.getItem("coursework:v2")), c = s.courses.find(x => x.id === "c2"), m = window.__sbSync.state.courses.c2;
    return {saved: (c.clsNames || {})[k] || "", savedAt: s.updated, loaded: (m.clsNames || {})[k] || ""}; }, KEY);
  ok(kept.saved === "Heart failure and fluids" && kept.loaded === "Heart failure and fluids", "after a reload the saved copy and the app's data still have the name: " + JSON.stringify(kept));
  await open("c2", KEY);
  const shownName = (await page.textContent(".cls-sheet .cls-name")).trim();
  ok(shownName === "Heart failure and fluids", "the name is kept after a reload: " + shownName);
  await page.click('.cls-sheet [data-act="cls-name"]'); await editing(); await page.click('[data-act="cls-name-auto"]'); await page.waitForTimeout(300);
  ok((await page.textContent(".cls-sheet .cls-name")).trim() === "NK1 Module 8, Class 3" && !(await store(page)).courses.find(c => c.id === "c2").clsNames, "Use the Calendar's Name goes back to it, and nothing is left on the course");
  await page.keyboard.press("Escape"); await page.waitForTimeout(300);
  // a class of the course's own times has no name: Add a Name
  const BKEY = await page.evaluate(() => window.SBCLS.classesOf(window.__sbSync.state.courses.c1)[0].key);
  await open("c1", BKEY);
  ok(await page.locator(".cls-sheet .cls-name").count() === 0 && await page.locator('.cls-sheet .cls-name-add').count() === 1, "a class with no name offers Add a Name");
  await page.click('.cls-sheet .cls-name-add'); await page.fill("#clsNameIn", "Cell respiration"); await page.click('.cls-rename button[type="submit"]'); await page.waitForTimeout(300);
  ok((await page.textContent(".cls-sheet .cls-name")).trim() === "Cell respiration", "Add a Name names it");
  // the arrows to the next class don't carry the name box over
  await page.click('.cls-sheet [data-act="cls-name"]'); await editing(); await page.click(".cls-nav.is-next"); await page.waitForTimeout(250);
  ok(await page.locator("#clsNameIn").count() === 0 && await page.locator(".cls-sheet .cls-name").count() === 0, "moving to the next class closes the name box; that class has its own (no) name");
  await page.click(".cls-nav.is-prev"); await page.waitForTimeout(250);
  // clearing a name leaves the class with none
  await page.click('.cls-sheet [data-act="cls-name"]'); await editing(); await page.fill("#clsNameIn", ""); await page.keyboard.press("Enter"); await page.waitForTimeout(300);
  ok(await page.locator(".cls-sheet .cls-name").count() === 0 && await page.locator('.cls-sheet .cls-name-add').count() === 1, "clearing the name leaves it with none");
  // undo puts it back
  await page.keyboard.press("Escape"); await page.waitForTimeout(300);
  await page.keyboard.press("Control+z"); await page.waitForTimeout(400);
  ok(await page.evaluate(k => (window.__sbSync.state.courses.c1.clsNames || {})[k], BKEY) === "Cell respiration", "Undo brings the name back");
  ok(errs.length === 0, "no page errors " + errs.join(" | "));
  await browser.close(); server.close();
  console.log(`class-rename.e2e.js: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
