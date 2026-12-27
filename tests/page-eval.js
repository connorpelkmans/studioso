// Opens the app on its own copy of a planner, with a way to run a line of code inside the app's script (nothing in the app
// changes: the hook is added to the bundle as it's served). For browser tests that check what the app works out, not how it looks.
//   open({at, tz, data, settings, ls, vp}, async ({p, ev, errs}) => {...})   ev("code") runs in the app and gives back its value
const {chromium, executablePath} = require("./pw");
const path = require("path"), fs = require("fs"), http = require("http");
const ROOT = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2"};
const app = f => { const s = fs.readFileSync(f, "utf8"), i = s.lastIndexOf("})();"); return s.slice(0, i) + "\n;window.__ev = c => eval(c);\n" + s.slice(i); };
const task = (id, title, due, o) => Object.assign({id, title, courseId: "c1", type: "Assignment", start: "2026-09-01", due, time: "", priority: "med", status: "todo", notes: "", hours: 2, checklist: [], pct: 0, dependsOn: [], history: [], created: 1, order: 0}, o || {});
const COURSES = [{id: "c1", name: "Biology 101", code: "BIO101", color: "#4F8A5B"}, {id: "c2", name: "History 200", code: "HIS200", color: "#8A4F5B"}];
async function open(o, fn){
  const server = http.createServer((req, res) => {
    let f; try { f = path.join(ROOT, decodeURIComponent(new URL(req.url, "http://x").pathname)); } catch (e) { res.writeHead(400); res.end(); return; }
    if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"});
    if (f.endsWith(path.join("bundle", "app.js"))) return res.end(app(f));
    fs.createReadStream(f).pipe(res);
  });
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const browser = await chromium.launch({executablePath});
  try {
    const ctx = await browser.newContext({viewport: o.vp || {width: 1280, height: 900}, timezoneId: o.tz || "America/New_York", locale: "en-US", serviceWorkers: "block", bypassCSP: true});
    const p = await ctx.newPage(), errs = []; p.on("pageerror", e => errs.push(e.message));
    await p.route(u => !/127\.0\.0\.1/.test(u.hostname), r => r.abort());
    await p.clock.install({time: new Date(o.at || "2026-10-06T15:00:00-04:00")});
    await p.addInitScript(([d, ls]) => {
      window.__SB_TEST = 1;
      const set = (k, v) => { if (localStorage.getItem(k) == null) localStorage.setItem(k, v); };
      set("studioso:welcomed", "1"); set("studioso:sb", JSON.stringify("local")); set("studioso:tour", "done"); set("sb:onboarded", "1");
      Object.entries(ls).forEach(([k, v]) => set(k, v)); set("coursework:v2", JSON.stringify(d));
    }, [Object.assign({v: 2, courses: COURSES, tasks: [], files: [], notes: [], decks: [], events: [], settings: Object.assign({capacity: 15, dailyHours: 4}, o.settings || {}), updated: 1}, o.data || {}), o.ls || {}]);
    await p.goto("http://127.0.0.1:" + server.address().port + "/index.html");
    await p.waitForFunction(() => window.__sbAvail && window.__ev && document.readyState === "complete", null, {timeout: 30000});
    await p.waitForTimeout(300);
    const ev = c => p.evaluate(c => window.__ev(c), c);
    await fn({p, ev, ctx, errs});
    if (errs.length) throw new Error("page errors: " + errs.join(" | "));
  } finally { await browser.close(); server.close(); }
}
module.exports = {open, task, COURSES};
