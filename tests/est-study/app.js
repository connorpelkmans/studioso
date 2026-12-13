// Drives the real app (bundle) in Chromium for the estimate study: seed a student's data, read StudyBoard's estimates.
"use strict";
const http = require("http"), fs = require("fs"), path = require("path");
const {chromium, executablePath} = require("../pw");
const root = path.join(__dirname, "..", "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json"};
const NOW = new Date("2027-03-01T15:00:00Z");
const iso = ms => new Date(ms).toISOString().slice(0, 10);

async function start(){
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html";
    const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
  });
  await new Promise(r => server.listen(0, r));
  const browser = await chromium.launch({executablePath});
  return {base: `http://127.0.0.1:${server.address().port}/`, browser, close: async () => { await browser.close(); server.close(); }};
}
const courseList = codes => [...new Set(codes)].map((c, i) => ({id: "c-" + c.toLowerCase(), name: c, code: c, color: "#3B6FE0"}));
// a task as the app stores it
function task(id, it, o){
  return Object.assign({id, title: it.title, courseId: "c-" + String(it.course || "GEN").toLowerCase(), type: it.type, due: iso(NOW.getTime() + 10 * 864e5), time: "23:59", start: "",
    priority: "med", status: "todo", notes: it.notes || "", hours: null, weight: it.weight != null ? it.weight : null, pages: it.pages || null, checklist: [], pct: 0,
    dependsOn: [], history: [], created: NOW.getTime() - 20 * 864e5, order: 1}, o || {});
}
// Seed the tasks (and any finished history) and read the estimate of each id in `ask`
async function estimates(env, tasks, ask, settings, courses){
  const codes = tasks.map(t => t.courseId.replace(/^c-/, "").toUpperCase());
  const seed = {v: 2, updated: 1, notes: [], decks: [], files: [], events: [], settings: Object.assign({dailyHours: 3}, settings || {}), courses: courses || courseList(codes), tasks};
  const ctx = await env.browser.newContext({timezoneId: "UTC", serviceWorkers: "block"});
  await ctx.route(u => !/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r => r.fulfill({status: 503, body: ""}));
  await ctx.addInitScript(s => { window.__SB_TEST = true; localStorage.setItem("coursework:v2", s); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:sb", '"local"'); }, JSON.stringify(seed));
  const pg = await ctx.newPage(); const errs = []; pg.on("pageerror", e => errs.push(e.message));
  await pg.clock.install({time: NOW}); await pg.goto(env.base);
  await pg.waitForFunction(() => window.__sbEst && window.__sbPlan, null, {timeout: 30000}); await pg.waitForTimeout(300);
  const out = await pg.evaluate(ids => ids.map(id => window.__sbEst(id)), ask);
  await ctx.close();
  if (errs.length) console.error("page errors:", errs.slice(0, 3));
  return out;
}
module.exports = {start, estimates, task, NOW, iso};
