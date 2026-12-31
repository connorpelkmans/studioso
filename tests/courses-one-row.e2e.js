// node tests/courses-one-row.e2e.js: on a phone the Courses page's buttons (Coach, Term Recap, the school site, Archive, Recently
// Deleted) stay on one line, inside the screen, whatever its width: names shorten, then become icons (Archive fell to a second line)
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, "..");
const server = http.createServer((req, res) => { const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html"; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } const mime = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json"}; res.writeHead(200, {"content-type": mime[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res); });
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
(async () => {
  await new Promise(r => server.listen(0, r));
  const b = await chromium.launch({executablePath});
  try {
    const ctx = await b.newContext({viewport: {width: 402, height: 874}, isMobile: true, hasTouch: true, deviceScaleFactor: process.env.SHOT ? 2 : 1});
    const seed = {v: 2, updated: 1, settings: {recapLast: {key: "2026-fall", from: "2026-09-01", to: "2026-12-20", name: "Fall 2026"}}, tasks: [], notes: [],
      courses: [{id: "c1", name: "OCHEM", code: "CHEM 211", color: "#5A9632"}, {id: "c2", name: "Old Course", code: "OLD 100", color: "#884422", archived: true}]};
    await ctx.addInitScript(s => { window.__SB_TEST = true; try { if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("coursework:v2", JSON.stringify(s)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studyboard:tour", "done"); } } catch (e) {} }, seed);
    const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
    await page.goto("http://localhost:" + server.address().port + "/"); await page.waitForFunction(() => window.__sbSync && window.SBLMS && SBLMS.brightspace, null, {timeout: 30000}); await page.waitForTimeout(500);
    const draw = (sites, bin) => page.evaluate(([sites, bin]) => { for (const k of ["brightspace", "canvas"]) if (SBLMS[k]) SBLMS[k].connected = () => sites.includes(k); if (bin) __sbSync.state.trash = {t1: {id: "t1", kind: "course", label: "Gone", detail: "", deletedAt: Date.now() - 1000, items: [{kind: "course", id: "c9", data: {id: "c9", name: "Gone"}}]}};
      window.__sbSync.ui.tab = "courses"; window.__sbSync.render(); }, [sites, bin]);
    const look = () => page.evaluate(() => { const v = document.querySelector("#view > .view-head"), q = [...v.children].filter(c => c.matches(".btn")).map(c => ({act: c.dataset.act, name: c.getAttribute("aria-label") || c.innerText.trim(), shows: c.innerText.trim(), r: c.getBoundingClientRect()})).filter(x => x.r.width);
      return {n: q.length, row: Math.max(...q.map(x => x.r.top)) < Math.min(...q.map(x => x.r.bottom)), inside: q.every(x => x.r.left >= 0 && x.r.right <= innerWidth), apart: q.every((x, i) => !i || x.r.left >= q[i - 1].r.right), tap: Math.min(...q.map(x => x.r.height)), names: q.map(x => x.name), shows: q.map(x => x.shows), acts: q.map(x => x.act)}; });
    for (const [sites, bin] of [[["brightspace"], false], [["brightspace", "canvas"], false], [["brightspace"], true]]) for (const w of [430, 402, 390, 375, 360, 320]) {
      await page.setViewportSize({width: w, height: 874}); await draw(sites, bin); await page.waitForTimeout(200);
      const s = await look();
      ok(s.n === (bin ? 5 : 4) && s.acts.includes("pro-recap-open") && s.acts.includes("archive-open") && s.names.includes(sites.length > 1 ? "School Sites" : "Brightspace"), `${w}px: all the buttons are there: ` + s.names.join(", "));
      ok(s.row && s.inside && s.apart, `${w}px: on one line inside the screen: ` + s.shows.map(x => x || "(icon)").join(" | "));
      ok(s.tap >= 36 && s.names.every(Boolean), `${w}px: still easy to tap (${s.tap}) and named`);
      if (process.env.SHOT && !bin && sites.length === 1) await page.screenshot({path: process.env.SHOT + w + ".png", clip: {x: 0, y: 0, width: w, height: 330}});
    }
    ok(!errs.length, "no page errors " + errs.join(" | "));
    console.log("\ncourses-one-row.e2e: " + n + " checks passed");
  } finally { await b.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
