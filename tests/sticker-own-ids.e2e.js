// node tests/sticker-own-ids.e2e.js
// Every copy of a sticker or pin has its own gradient, clip and filter ids. They were shared, so a copy in a hidden tab of the Style Shop
// (its first one on the page) took the colours of the ones on show: the BE MINE heart lost its pink and its words became solid blocks.
const path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
(async () => {
  const browser = await chromium.launch({executablePath}), errs = [];
  try {
    const page = await browser.newPage({viewport: {width: 900, height: 500}}); page.on("pageerror", e => errs.push(e.message));
    await page.addInitScript(() => { window.__SB_TEST = true; localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studyboard:tour", "1"); });
    await page.goto("file://" + path.join(__dirname, "..", "index.html")); await page.waitForFunction(() => window.SBUI && SBUI.stkCell && SBUI.stkOriginal, null, {timeout: 20000}); await page.waitForTimeout(1500);
    const bad = await page.evaluate(() => {
      const out = [], ids = h => [...h.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
      for (const k of SBUI.stkKeys()) for (const f of [SBUI.stkOriginal, SBUI.stkCell]) {
        const a = f(k), b = f(k), A = ids(a), B = new Set(ids(b));
        if (A.some(x => B.has(x))) out.push(k + ": shared ids");
        for (const m of a.matchAll(/url\(#([^)]+)\)|href="#([^"]+)"/g)) if (!A.includes(m[1] || m[2])) out.push(k + ": points at a missing " + (m[1] || m[2]));
      }
      return out;
    });
    ok(!bad.length, "no two copies of a sticker share an id, and each finds its own parts " + bad.slice(0, 5).join(", "));
    const show = hide => page.evaluate(hide => { let h = document.getElementById("H"); if (h) h.remove(); document.querySelectorAll("dialog[open]").forEach(d => d.close());
      h = document.createElement("div"); h.id = "H"; h.style.cssText = "position:fixed;inset:0;z-index:99999;background:#F4F5F6";
      const c = '<div style="position:absolute;left:20px;top:20px;width:190px">' + SBUI.stkCell("valentines_candy") + "</div>";
      h.innerHTML = (hide ? '<div style="display:none">' + SBUI.stkCell("valentines_candy") + "</div>" : "") + c; document.body.appendChild(h); }, hide);
    const pic = async hide => { await show(hide); await page.waitForTimeout(300); return page.screenshot({clip: {x: 0, y: 0, width: 240, height: 240}}); };
    const alone = await pic(false), behind = await pic(true);
    ok(alone.equals(behind), "the BE MINE heart looks the same with a hidden copy of it earlier on the page");
    ok(!errs.length, "no page errors " + errs.join(" | "));
    console.log(`sticker-own-ids.e2e: ${n} checks passed`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
