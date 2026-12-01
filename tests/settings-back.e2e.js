// node tests/settings-back.e2e.js
// A sheet opened from Settings (Keyboard Shortcuts, Availability...) has a Back arrow, and leaving it with Esc, its X, Back or a tap outside
// brings Settings back on the same section with the row focused (it used to close everything). A sheet opened from elsewhere doesn't.
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const csp = require("../scripts/csp");
const root = path.join(__dirname, "..");
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  const mime = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css"};
  res.writeHead(200, {"content-type": mime[path.extname(f)] || "application/octet-stream"});
  if (p === "/index.html") { res.end(csp.apply(fs.readFileSync(f, "utf8"))); return; }
  fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const SEED = {v: 2, updated: 1, tasks: [{id: "t1", title: "Lab Report", due: "2099-01-10", status: "todo", created: 1, order: 1}], files: [], notes: [], settings: {}, courses: [], decks: []};
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  try {
    for (const [w, h, mob] of [[390, 844, true], [1280, 820, false]]) {
      const ctx = await browser.newContext({viewport: {width: w, height: h}, isMobile: mob, hasTouch: mob, serviceWorkers: "block"});
      await ctx.addInitScript(seed => { window.__SB_TEST = true; try { localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studyboard:tour", "1"); } catch (e) {} }, SEED);
      const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
      await page.goto(base); await page.waitForFunction(() => window.__sbSync); await page.waitForTimeout(800);
      await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
      const where = () => page.evaluate(() => { const d = document.getElementById("dlg"); return !d.open ? "closed" : d.querySelector(".us") ? "settings:" + d.querySelector(".us").dataset.cat : "sheet"; });
      const settled = () => page.waitForFunction(() => { const d = document.getElementById("dlg"); return d.open && !!d.querySelector(".us"); }, null, {timeout: 3000}).catch(() => {});
      const shut = async () => { await page.evaluate(() => document.getElementById("dlg").close()); await page.waitForTimeout(250); };
      // a row that opens its sheet straight away (Availability), and one that closes Settings first (Keyboard Shortcuts)
      for (const [cat, act] of [["study", "avail-open"], ["app", "kbd-help"]]) {
        const go = async () => { await page.evaluate(() => [...document.querySelectorAll('[data-act="menu"]')].find(x => x.offsetParent).click()); await page.waitForTimeout(500);
          await page.evaluate(([cat, act]) => { document.querySelector(`.us-cat[data-us="${cat}"]`).click(); document.querySelector(`.us-pane[data-us="${cat}"] [data-act="${act}"]`).click(); }, [cat, act]); await page.waitForTimeout(500); };
        await go();
        ok(await where() === "sheet" && await page.evaluate(() => !!document.querySelector("#dlg .sheet-head .us-ret")), `${w}px ${act}: its sheet opens with a Back arrow`);
        await page.keyboard.press("Escape"); await settled();
        ok(await where() === "settings:" + cat, `${w}px ${act}: Esc goes back to Settings on the same section (${await where()})`);
        ok(await page.evaluate(act => document.activeElement && document.activeElement.dataset.act === act, act), `${w}px ${act}: with the row it came from focused`);
        await shut(); await go(); await page.click("#dlg .us-ret"); await settled();
        ok(await where() === "settings:" + cat, `${w}px ${act}: Back does too`);
        await shut(); await go(); await page.click("#dlg .sheet-head [data-act=close]"); await settled();
        ok(await where() === "settings:" + cat, `${w}px ${act}: and so does its X`);
        await shut();
      }
      // a sheet opened from the page: no Back arrow, and Esc closes it
      await page.evaluate(() => { const x = document.createElement("button"); x.dataset.act = "edit-task"; x.dataset.id = "t1"; x.hidden = true; document.body.appendChild(x); x.click(); x.remove(); }); await page.waitForTimeout(600);
      ok(await where() === "sheet" && !(await page.evaluate(() => !!document.querySelector("#dlg .us-ret"))), `${w}px: a sheet opened from the page has no Back arrow`);
      await page.keyboard.press("Escape"); await page.waitForTimeout(400);
      ok(await where() === "closed", `${w}px: and Esc just closes it`);
      ok(!errs.length, "no page errors: " + errs.join(" | "));
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(`\nsettings-back.e2e: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
