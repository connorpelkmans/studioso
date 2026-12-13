// node tests/dtn-sim/replay.js <run dir> <snapshot dir> <out dir> [student[:day,day...],...]
// Replays the opens of a simulation run (made with DTN_SNAP=<snapshot dir>) on the app as it is now: each open's saved state is
// loaded at its time, and Do This Next's pick and plan replace the ones in the run. The copy written to <out dir> can be judged
// (judge.js) to see how a change to the app would have chosen at the same moments, without rerunning a semester. (The run's later
// days still follow the old picks: a full run is what shows a change's effect on the semester.)
"use strict";
const http = require("http"), fs = require("fs"), path = require("path");
const {chromium, executablePath} = require("../pw");
const [runDir, snapDir, outDir, which] = process.argv.slice(2);
const root = path.join(__dirname, "..", "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".wasm": "application/wasm"};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
const want = {}; (which || "").split(",").filter(Boolean).forEach(w => { const [id, days] = w.split(":"); want[id] = days ? new Set(days.split(".").map(Number)) : null; });
const ids = Object.keys(want).length ? Object.keys(want) : fs.readdirSync(runDir).filter(f => f.endsWith(".json")).map(f => f.replace(/\.json$/, ""));

(async () => {
  await new Promise(r => server.listen(0, r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({executablePath});
  fs.mkdirSync(outDir, {recursive: true});
  let n = 0;
  try {
  // (DTN_PAR pages at a time; each open is its own browser context)
  const jobs = [], runs = {};
  for (const id of ids) {
    const L = JSON.parse(fs.readFileSync(path.join(runDir, id + ".json"), "utf8")); runs[id] = L;
    for (const day of L.opens) {
      if (want[id] && !want[id].has(day.d)) continue;
      day.opens.forEach((o, k) => { const f = path.join(snapDir, `${id}-d${day.d}-${k}.json`); if (fs.existsSync(f)) jobs.push({o, f}); });
    }
  }
  const one = async ({o, f}) => {
    const snap = JSON.parse(fs.readFileSync(f, "utf8"));
    const ctx = await browser.newContext({viewport: {width: 1366, height: 900}, timezoneId: "UTC", locale: "en-US", serviceWorkers: "block"});
    try {
      await ctx.route(url => !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(url.toString()), route => route.fulfill({status: 503, body: ""}));
      await ctx.addInitScript(ls => { window.__SB_TEST = true; try { localStorage.clear(); Object.entries(ls).forEach(([k, v]) => localStorage.setItem(k, v)); } catch (e) {} }, snap.ls);
      await ctx.clock.install({time: snap.at});
      const page = await ctx.newPage(); page.setDefaultTimeout(20000);
      await page.goto(base);
      await page.waitForFunction(() => window.__sbPlan && window.__sbProStudy && document.querySelector(".focus, #view"), null, {timeout: 60000});
      if (snap.pro) await page.evaluate(() => { const P = window.__sbPlanObj && window.__sbPlanObj(); if (P) { P.isPro = () => true; P.takeRun = async () => true; P.runsLeft = () => Infinity; P.freeLabel = () => ""; } });
      await page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(x => { try { x.close(); } catch (e) {} }); try { window.__sbProStudy.render(); } catch (e) {} });
      await page.waitForTimeout(250);
      const S = await page.evaluate(() => {
        const txt = el => el ? el.innerText.replace(/\s+/g, " ").trim() : "";
        const nu = document.querySelector(".focus .next-up");
        let P = null; try { P = window.__sbPlan(); } catch (e) { P = null; }
        const r = x => Math.round(x * 100) / 100;
        return {nu: nu ? {title: txt(nu.querySelector(".nu-tt")), alloc: txt(nu.querySelector(".nu-alloc")), why: txt(nu.querySelector(".nu-why")).slice(0, 300), study: nu.classList.contains("nu-nochk")} : null,
          plan: P ? {th: P.th, next: P.next, ranked: P.ranked.slice(0, 30).map(x => ({id: x.id, t: x.title.slice(0, 60), due: x.due, a: x.alloc, R: r(x.R), W: r(x.W), s: x.score, tier: x.tier, past: x.past, dead: x.dead, drop: x.drop, why: (x.reasons || []).slice(0, 3)}))} : null};
      });
      // (DTN_EVAL=<expression>: also evaluated in the page, printed and kept as o.probe, to look inside the app at that moment)
      if (process.env.DTN_EVAL) { o.probe = await page.evaluate(e => { try { return JSON.stringify((0, eval)(e)); } catch (err) { return "ERR " + err.message; } }, process.env.DTN_EVAL); console.log(path.basename(f), o.probe); }
      o.oldPick = o.app && o.app.nu ? o.app.nu.title : ""; o.app = Object.assign({}, o.app, {nu: S.nu, plan: S.plan}); o.replayed = true; n++;
    } finally { await ctx.close(); }
  };
  const PAR = Math.max(1, Number(process.env.DTN_PAR) || 4);
  let next = 0;
  await Promise.all(Array.from({length: PAR}, async () => { while (next < jobs.length) { const j = jobs[next++]; try { await one(j); } catch (e) { console.error("replay", j.f, e.message); } } }));
  for (const id of Object.keys(runs)) fs.writeFileSync(path.join(outDir, id + ".json"), JSON.stringify(runs[id]));
  } finally { await browser.close(); server.close(); }
  console.log(`replayed ${n} opens into ${outDir}`);
})().catch(e => { console.error(e); process.exit(1); });
