// node tests/badge-cut-hold.e2e.js (Playwright + Chromium). Red counts cut into their tab's icon with no painted ring; counts in buttons sit in
// the middle; the background pause button is on every page with an animated theme (on a phone, only in a flashcard or quiz session); the July 4 flag's shade glides
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2"};
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };

(async () => {
  // the flag: how evenly its dark band moves (it hopped between 15 places, up to 10 px in a frame)
  {
    const src = fs.readFileSync(path.join(root, "src/js/20-scenes-lib.js"), "utf8"), a = src.indexOf("function july4_flag("), b = src.indexOf("function july4_flagCols(");
    const flag = new Function(src.slice(a, b) + ";function july4_star() { return []; } return july4_flag;")(), P = {x: 0, y: 0, w: 430, h: 226}, mv = [];
    let c = null, prev = null;
    for (let t = 5; t < 65; t += 1 / 30) {
      const F = flag(P, t, 0), s = F.sh, val = x => { const o = x / F.x1; for (let i = 1; i < s.length; i++) if (o <= s[i][0]) { const p = s[i - 1], q = s[i]; return p[1] + (q[1] - p[1]) * (o - p[0]) / (q[0] - p[0] || 1); } return 0; };
      if (c === null) { let m = 0; for (let x = 90; x < 200; x++) if (val(x) > m) { m = val(x); c = x; } if (m < 0.5) { c = null; continue; } prev = null; }
      let l = c + 4.6, r = l; if (val(l) < 0.35) { c = null; continue; }
      while (l > 5 && val(l) > 0.35) l -= 0.25; while (r < 425 && val(r) > 0.35) r += 0.25;
      if (r >= 400 || l <= 30) { c = null; continue; }
      const m = (l + r) / 2; if (prev !== null) mv.push(m - prev); prev = c = m;
    }
    const av = mv.reduce((x, y) => x + y, 0) / mv.length, worst = Math.max(...mv.map(v => Math.abs(v - av)));
    ok(mv.length > 500 && worst < 1.5, `the flag's shade moves evenly (${av.toFixed(1)} px a frame, never more than ${worst.toFixed(1)} off)`);
  }
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  const seed = () => {
    localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "1");
    localStorage.setItem("coursework:v2", JSON.stringify({v: 2, courses: [{id: "c", name: "Biology", code: "BIO 101", color: "#2563eb"}], tasks: [], decks: [{id: "d1", name: "Cells", courseId: "c", created: 1, cards: [1, 2, 3, 4, 5].map(i => ({id: "k" + i, q: "Question " + i, a: "Answer " + i}))}], notes: [], files: [], events: [], settings: {}, updated: 1}));
  };
  const run = async w => {
    const page = await browser.newPage({viewport: {width: w, height: 860}}), errs = []; page.on("pageerror", e => errs.push(e.message));
    await page.addInitScript(seed); await page.goto(base); await page.waitForFunction(() => window.SBCOMP && document.querySelector(".mo-hold")); await page.waitForTimeout(900);
    const at = m => `${w} wide: ${m}`;
    // 1. a count on a tab
    const put = () => page.evaluate(() => { const t = document.querySelector('nav.tabs [data-tab="flashcards"]'); let d = t.querySelector(".fc-navdue"); if (!d) { d = document.createElement("span"); d.className = "fc-navdue"; t.appendChild(d); } d.textContent = "28"; });
    const read = () => page.evaluate(() => {
      const t = document.querySelector('nav.tabs [data-tab="flashcards"]'), d = t.querySelector(".fc-navdue"), g = t.querySelector("svg"); if (!d) return null;
      const a = d.getBoundingClientRect(), s = g.getBoundingClientRect(), k = parseFloat(getComputedStyle(g).width) / s.width, m = /M([\d.-]+) ([\d.-]+)H([\d.-]+)a([\d.]+)/.exec((g.style.clipPath.match(/Z ?(M.*)$/) || ["", ""])[1].replace(/ ?([A-Za-z]) ?/g, "$1").replace(/,/g, " "));
      return {ring: getComputedStyle(d).boxShadow, clip: g.style.clipPath, left: m && (+m[1] - +m[4]) / k + s.left, want: a.left, over: a.left < s.right && a.top < s.bottom};
    });
    await put(); await page.waitForTimeout(500); let r = await read();
    ok(r.ring === "none", at("the Review count has no ring painted round it"));
    ok(r.over && r.clip.startsWith("path("), at("the icon is cut away under the count"));
    if (r.left !== null) ok(Math.abs(r.want - r.left - (w < 640 ? 1.5 : 2)) < 0.4, at("the gap round the count is even and thin (" + (r.want - r.left).toFixed(2) + " px)"));
    await page.evaluate(() => document.querySelector('nav.tabs [data-tab="flashcards"] .fc-navdue').remove()); await page.waitForTimeout(300);
    ok(await page.evaluate(() => !document.querySelector('nav.tabs [data-tab="flashcards"] svg').style.clipPath), at("the count gone, the icon is whole again"));
    // 2. counts inside buttons
    const off = await page.evaluate(() => {
      const h = document.createElement("div"); h.style.cssText = "position:fixed;left:0;top:0;z-index:9999";
      h.innerHTML = [["sch-ntc-n", "btn small sch-ntc-btn"], ["n-badge", "btn small"], ["prv-dot", "btn small"], ["pdr-badge", "btn"], ["frd-badge", "btn small frd-head-btn"], ["bn-n", "bn-more"]].map(([c, b]) => `<div><button class="${b}">Notices <span class="${c}">8</span></button></div>`).join("");
      document.body.appendChild(h);
      const o = [...h.querySelectorAll("button")].map(b => { const c = b.querySelector("span"), q = b.getBoundingClientRect(), s = c.getBoundingClientRect(); return [c.className, +(s.top + s.height / 2 - q.top - q.height / 2).toFixed(2)]; }); h.remove(); return o;
    });
    ok(off.every(x => Math.abs(x[1]) < 0.3), at("every count sits in the middle of its button (" + off.map(x => x.join(" ")).join(", ") + ")"));
    // 3. the pause button
    const hold = () => page.evaluate(() => { const b = document.querySelector(".mo-hold"), q = b.getBoundingClientRect(); return {on: q.width > 0, held: SBMotion.held(), over: q.width ? [...document.querySelectorAll("#view button,#view a,#view select,#view input,header button,header h1,header img,header svg")].filter(e => { if (e === b || b.contains(e) || e.contains(b)) return false; const z = e.getBoundingClientRect(); return z.width && z.left < q.right && z.right > q.left && z.top < q.bottom && z.bottom > q.top; }).map(e => (e.className + " " + e.textContent).slice(0, 50)) : [], wide: document.documentElement.scrollWidth > innerWidth}; });
    ok(!(await hold()).on, at("a plain color theme has no pause button"));
    await page.evaluate(() => { const d = document.createElement("div"); d.id = "sceneArt"; document.body.prepend(d); }); await page.waitForTimeout(200);
    for (const t of ["plan", "flashcards", "notes", "courses", "board"]) {
      await page.evaluate(x => document.querySelector(`nav.tabs [data-tab="${x}"]`).click(), t); await page.waitForTimeout(450);
      const h = await hold(); if (w < 640) ok(!h.on, at(`${t}: no pause button on a phone's pages`));
      else ok(h.on && !h.over.length && !h.wide, at(`${t}: the pause button is there, over nothing ${JSON.stringify(h.over)}`));
    }
    if (w < 640) {
      const act = (a, id) => page.evaluate(([a, id]) => { const b = document.createElement("button"); b.dataset.act = a; b.dataset.id = id; b.hidden = true; document.body.appendChild(b); b.click(); b.remove(); }, [a, id]);
      await act("fc-study", "d1"); await page.waitForSelector("#view .sess-head"); await page.waitForTimeout(450);
      const h = await hold(); ok(h.on && !h.over.length && !h.wide, at(`a flashcard session: the pause button is there, over nothing ${JSON.stringify(h.over)}`));
      await page.click(".mo-hold"); ok((await hold()).held, at("pressed, it holds the background still"));
      await page.evaluate(() => document.querySelector('nav.tabs [data-tab="plan"]').click()); await page.waitForTimeout(450);
      const q = await hold(); ok(!q.on && !q.held, at("the session left: the button goes and everything plays again"));
      ok(!errs.length, at("no page errors (" + errs.join("; ") + ")")); await page.close(); return;
    }
    await page.click(".mo-hold"); ok((await hold()).held, at("pressed, it holds the background still"));
    await page.evaluate(() => document.querySelector('nav.tabs [data-tab="plan"]').click()); await page.waitForTimeout(450);
    ok((await hold()).held, at("another page: still held"));
    await page.evaluate(() => { document.getElementById("sceneArt").remove(); document.querySelector('nav.tabs [data-tab="board"]').click(); }); await page.waitForTimeout(450);
    { const h = await hold(); ok(!h.on && !h.held, at("back to a color theme: the button leaves and nothing stays held")); }
    ok(!errs.length, at("no page errors (" + errs.join("; ") + ")")); await page.close();
  };
  try { for (const g of [[1300, 390], [1000, 820], [360]]) await Promise.all(g.map(run)); console.log(`\n${n} checks passed`); }
  finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
