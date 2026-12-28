// node tests/desktop-open-task.e2e.js: a reminder clicked while the desktop app is closed starts the app and opens that task. The app
// (main.js "desk:listen", preload.js onOpenTask) hands the waiting click over once, to the first listener that asks, so the page must
// ask only when its tasks are loaded. A stand-in for the desktop bridge does the same here.
const path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const F = "file://" + path.resolve(__dirname, "..", "index.html");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
(async () => {
  const b = await chromium.launch({executablePath});
  try {
    const p = await b.newPage({viewport: {width: 1200, height: 900}}), errs = []; p.on("pageerror", e => errs.push(e.message));
    await p.addInitScript(() => {
      window.__SB_TEST = true;
      localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local"));
      localStorage.setItem("coursework:v2", JSON.stringify({v: 2, courses: [], tasks: [{id: "t1", title: "Lab report", type: "Assignment", due: "", status: "todo", priority: "med", created: 1}, {id: "t2", title: "Essay", type: "Assignment", due: "", status: "todo", priority: "med", created: 1}], files: [], notes: [], decks: [], events: [], settings: {capacity: 15}, updated: 1}));
      let waiting = ["t1"]; const fns = window.__open = [];
      const own = {platform: "win32", version: "test", store: "direct", getDesktopSettings: async () => ({}), setWidgetData: () => {},
        onOpenTask: fn => { fns.push(fn); const now = waiting; waiting = []; now.forEach(id => setTimeout(() => fns.forEach(f => f(id)), 2)); }};
      window.studiosoDesktop = new Proxy(own, {get: (t, k) => k in t ? t[k] : k === "then" ? undefined : () => new Promise(r => setTimeout(() => r(null), 5))});
    });
    await p.goto(F);
    const shown = t => p.waitForFunction(t => [...document.querySelectorAll("dialog[open] input")].some(i => i.value === t), t, {timeout: 12000}).then(() => true, () => false);
    ok(await shown("Lab report"), "the app starts with the reminder's task open");
    await p.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); window.__open.forEach(f => f("t2")); });
    ok(await shown("Essay"), "a reminder clicked while it's open opens its task too");
    ok(await p.evaluate(() => window.__open.length) === 1, "one listener, so it opens once");
    ok(!errs.length, "no page errors: " + errs.join(" | "));
    console.log("desktop-open-task.e2e: " + n + " checks passed");
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exit(1); });
