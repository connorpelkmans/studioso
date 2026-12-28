// node tests/rv-title-fit.e2e.js: a long deck name on a Review cover shrinks to fit inside its front card (down to a floor) before it gets a "…".
// On a phone a deck is a compact row instead, with its name beside a small cover and Share and Archive in its "…" menu
const {chromium, executablePath} = require("./pw");
const path = require("path"), fs = require("fs"), http = require("http");
const ROOT = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2"};
const server = http.createServer((req, res) => {
  let f; try { f = path.join(ROOT, decodeURIComponent(new URL(req.url, "http://x").pathname)); } catch (e) { res.writeHead(400); res.end(); return; }
  if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
let checks = 0; const ok = (c, m) => { checks++; if (!c) { console.log("FAIL:", m); process.exitCode = 1; } };
const card = id => ({id, front: "Front " + id, back: "Back " + id, box: 0, due: "", seen: 0, right: 0, wrong: 0});
const NAMES = {dA: "Theories and Therapies in Psychiatric Nursing", dB: "Short", dC: "Pharmacology of the Autonomic Nervous System and Cardiovascular Drugs Review",
  dD: "Supercalifragilisticexpialidocious Antidisestablishmentarianism Pneumonoultramicroscopicsilicovolcanoconiosis Floccinaucinihilipilification and so on and so forth forever"};
const SEED = {v: 2, updated: 1, tasks: [], files: [], notes: [], events: [], settings: {},
  courses: [{id: "c1", name: "General", code: "GEN", color: "#7A5AE0"}],
  decks: Object.entries(NAMES).map(([id, name], i) => ({id, name, courseId: "c1", created: i + 1, cards: [card(id + "1")]}))};
const seed = s => {
  window.__SB_TEST = true;
  localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:welcomed", "1");
  if (!localStorage.getItem("coursework:v2")) localStorage.setItem("coursework:v2", JSON.stringify(s));
};
// For each deck: is the whole title inside its front card and clear of the chips, is it cut short, and its size against the full size
const measure = p => p.evaluate(() => [...document.querySelectorAll(".rv-deck")].map(card => {
  const t = card.querySelector(".rv-f1 .rv-title"), face = card.querySelector(".rv-f1"), r = t.getBoundingClientRect(), f = face.getBoundingClientRect();
  const clear = [...card.querySelectorAll(".rv-chip, .rv-count")].every(c => { const b = c.getBoundingClientRect(); return !(b.right > r.left && b.left < r.right) || r.top >= b.bottom; });
  return {id: card.dataset.rv, inside: r.top >= f.top - 1 && r.bottom <= f.bottom + 1, clear, cut: t.scrollHeight > t.clientHeight + 1, size: parseFloat(getComputedStyle(t).fontSize)};
}));
(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const browser = await chromium.launch({executablePath});
  for (const width of [1280, 900, 600]) {
    const ctx = await browser.newContext({viewport: {width, height: 900}, serviceWorkers: "block", locale: "en-US"});
    await ctx.addInitScript(seed, SEED);
    const p = await ctx.newPage(); const errs = []; p.on("pageerror", e => errs.push(e.message));
    await p.goto("http://127.0.0.1:" + server.address().port + "/index.html");
    await p.waitForFunction(() => window.__sbSync && document.readyState === "complete", null, {timeout: 20000});
    await p.evaluate(() => { const S = window.__sbSync; document.querySelectorAll("dialog[open]").forEach(d => d.close()); S.ui.tab = "flashcards"; S.ui.fc = null; S.ui.deckId = null; S.ui.rvView = "cards"; S.ui.filter = "all"; S.ui.q = ""; S.render(); });
    await p.waitForTimeout(700);
    if (process.env.SHOT) await p.screenshot({path: `${process.env.SHOT}-${width}.png`});
    const m = await measure(p), by = Object.fromEntries(m.map(x => [x.id, x]));
    console.log(width, JSON.stringify(m));
    for (const x of m) ok(x.inside && x.clear, `${width}px: ${x.id}'s title stays inside its card, clear of the chips`);
    ok(!by.dA.cut && !by.dC.cut, `${width}px: long names (up to about 80 letters) show whole by getting smaller`);
    ok(!by.dB.cut && by.dB.size >= by.dA.size, `${width}px: a short name keeps its size`);
    ok(by.dD.size >= 8.5, `${width}px: a name far too long stops shrinking at a readable size (8.5px), then ends with "…"`);
    // a redraw (another render) keeps the fitted size
    await p.evaluate(() => window.__sbSync.render()); await p.waitForTimeout(400);
    const again = await measure(p);
    ok(JSON.stringify(again) === JSON.stringify(m), `${width}px: a redraw keeps the same fit`);
    ok(!errs.length, "no page errors: " + errs.join(" | "));
    await ctx.close();
  }
  {
    const ctx = await browser.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, serviceWorkers: "block", locale: "en-US"});
    await ctx.addInitScript(seed, SEED);
    const p = await ctx.newPage(); const errs = []; p.on("pageerror", e => errs.push(e.message));
    await p.goto("http://127.0.0.1:" + server.address().port + "/index.html");
    await p.waitForFunction(() => window.__sbSync && document.readyState === "complete", null, {timeout: 20000});
    await p.evaluate(() => { const S = window.__sbSync; document.querySelectorAll("dialog[open]").forEach(d => d.close()); S.ui.tab = "flashcards"; S.ui.fc = null; S.ui.deckId = null; S.ui.rvView = "cards"; S.ui.filter = "all"; S.ui.q = ""; S.render(); });
    await p.waitForTimeout(700);
    const m = await p.evaluate(() => [...document.querySelectorAll(".rv-deck")].map(card => {
      const c = card.getBoundingClientRect(), b = card.querySelector(".rv-nm b"), r = b.getBoundingClientRect(), dots = card.querySelector(".rv-dots").getBoundingClientRect(), vis = s => { const e = card.querySelector(s); return !!(e && e.offsetParent); };
      return {id: card.dataset.rv, h: c.height, name: b.textContent, inside: r.left >= c.left && r.right <= dots.left + 1 && r.bottom <= c.bottom, lines: Math.round(r.height / parseFloat(getComputedStyle(b).lineHeight)), study: vis('[data-act="fc-study"]'), share: vis('[data-act="fc-share"]'), arch: vis(".rv-arch")};
    }));
    for (const x of m) ok(x.h <= 134 && x.inside && x.lines <= 2 && x.name === NAMES[x.id] && x.study && !x.share && !x.arch, `390px: ${x.id} is a compact row with its name on up to two lines and a Study button: ` + JSON.stringify(x));
    await p.click('.rv-deck[data-rv="dB"] .rv-dots'); await p.waitForTimeout(200);
    ok((await p.locator(".feel-menu [role=menuitem]").allInnerTexts()).join() === "Open,Share,Archive", "390px: … offers Open, Share and Archive");
    await p.locator(".feel-menu [role=menuitem]", {hasText: "Archive"}).click(); await p.waitForTimeout(300);
    ok(await p.locator('.rv-deck[data-rv="dB"]').count() === 0 && await p.evaluate(() => !!window.__sbSync.state.decks.dB.archived), "390px: Archive in the menu puts the deck away");
    await p.click('.rv-deck[data-rv="dA"] .rv-nm b'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => window.__sbSync.ui.deckId) === "dA", "390px: a tap on the name opens the deck");
    ok(!errs.length, "no page errors: " + errs.join(" | "));
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(process.exitCode ? "rv-title-fit: FAILED" : `rv-title-fit: ${checks} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
