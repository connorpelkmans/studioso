// node tests/shop-redraw.e2e.js (Playwright + Chromium): picking things in the Style Shop updates the page in place: previews that
// stay the same aren't made again (they'd blank and flicker) and the page doesn't jump; a sticker pack you have opens a look at its stickers
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".css": "text/css", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2"};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/index.html";
  const browser = await chromium.launch({executablePath});
  try {
    const ctx = await browser.newContext({serviceWorkers: "block", viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true});
    await ctx.addInitScript(() => { window.__SB_TEST = true; try { localStorage.setItem("studyboard:paywall-test", "1"); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:welcomed", "1"); } catch (e) {} });
    const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
    await page.goto(base); await page.waitForFunction(() => window.__sbApp, null, {timeout: 40000}); await page.waitForTimeout(800);
    const act = (a, d) => page.evaluate(([a, d]) => { const b = document.createElement("button"); b.dataset.act = a; Object.assign(b.dataset, d || {}); b.hidden = true; document.body.appendChild(b); b.click(); b.hidden = true; }, [a, d]);
    await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
    await act("shop"); await page.waitForSelector("#dlg .sbh-row-h");
    await page.waitForTimeout(600);
    ok(await page.evaluate(() => { const ps = [...document.querySelectorAll(".sbh-tile .sbh-pic > .skin-prev")]; return ps.length > 0 && ps.every(p => { const a = p.getBoundingClientRect(), b = p.parentElement.getBoundingClientRect(); return getComputedStyle(p).position === "absolute" && a.width >= b.width - 1 && a.height >= b.height - 1; }); }),
      "a theme's preview fills its tile by its edges (as a 100%-wide grid item Safari drew it as a thin strip on iPad)");
    // Collections on a phone: what's drawn on a theme's picture stays inside it and leaves most of the scene showing
    await act("sbh-go", {id: "collections"}); await page.waitForSelector(".ui-col-prev .skin-prev"); await page.waitForTimeout(300);
    ok(await page.evaluate(() => [...document.querySelectorAll(".ui-col-prev .skin-prev")].slice(0, 12).every(p => { const a = p.getBoundingClientRect(), on = [...p.querySelectorAll(".sp-card, .sp-btn, .sp-mode, .sp-spine")].map(e => e.getBoundingClientRect()).filter(r => r.width), cover = on.reduce((n, r) => n + r.width * r.height, 0) / (a.width * a.height); return a.height >= 100 && on.every(r => r.bottom <= a.bottom + 1 && r.right <= a.right + 1) && cover < .45; })), "a collection's picture shows its scene, with nothing hanging out of it");
    ok(await page.evaluate(() => { const hd = document.querySelector("#dlg .sheet-head"); hd.insertAdjacentHTML("afterbegin", '<button type="button" class="icon-btn us-ret" aria-label="Back to Settings">&lt;</button>'); const h = hd.querySelector("h2").getBoundingClientRect(), g = hd.querySelector(".sbh-seg").getBoundingClientRect(), r = Math.abs(h.top + h.height / 2 - g.top - g.height / 2) < 6 && g.left >= h.right; hd.querySelector(".us-ret").remove(); return r; }), "Shop and Yours stay beside the title when there's a Back button");
    await act("sbh-go", {id: "home"}); await page.waitForSelector("#dlg .sbh-row-h"); await page.waitForTimeout(500);
    const watch = () => page.evaluate(() => { window.__rm = 0; window.__mo = new MutationObserver(ms => ms.forEach(m => m.removedNodes.forEach(x => { if (x.nodeType === 1 && (x.matches(".skin-prev, img") || x.querySelector(".skin-prev, img"))) window.__rm++; }))); window.__mo.observe(document.querySelector("#dlg"), {childList: true, subtree: true}); });
    const removed = () => page.evaluate(() => { window.__mo.disconnect(); return window.__rm; });
    const body = () => page.evaluate(() => document.querySelector("#dlg .sheet-body").scrollTop);

    // Build Your Look
    await act("sbh-go", {id: "look"}); await page.waitForSelector(".sbh-slot-h"); await page.waitForTimeout(500);
    ok(await page.evaluate(() => { const h = document.querySelector(".sbh-look-h h3"), cs = getComputedStyle(h); return h.getBoundingClientRect().height < parseFloat(cs.fontSize) * 1.8 && h.scrollWidth <= h.clientWidth + 1; }), "Build Your Look's title stays on one line at 390px");
    await watch(); await page.click('[data-act="sbh-slot"][data-id="card"]'); await page.waitForTimeout(250);
    ok(await removed() === 0, "Build Your Look: opening a piece's choices makes no preview again");
    await watch(); await (await page.$$('.sbh-opt[data-slot="card"]'))[3].click(); await page.waitForTimeout(250);
    ok(await removed() === 0, "Build Your Look: picking a flashcard style makes no preview again");
    ok(await page.evaluate(() => document.querySelector("#dlg .sheet-body").classList.contains("sbh-body") && document.querySelector("#dlg .sheet-body").dataset.sbh === "look"), "the page keeps its own settings while it's updated");

    // Yours: using a theme keeps the page where it was
    await act("sbh-go", {id: "yours"}); await page.waitForSelector(".sbh-now", {state: "attached"}); await page.waitForTimeout(500);
    const ys = await page.$$(".sbh-tile.sbh-k-skin"); await ys[2].scrollIntoViewIfNeeded(); await page.waitForTimeout(100);
    const used = (await ys[2].textContent()).trim(), y0 = await body(); await watch(); await ys[2].click(); await page.waitForTimeout(400);
    const rm = await removed(), y1 = await body();
    ok(Math.abs(y1 - y0) < 3, `Yours: using a theme keeps the page where it was (${y0} to ${y1})`);
    ok(rm <= 6, "Yours: only the previews that changed are made again: " + rm);

    // Build Your Look, opened again: it starts from what's on the board now (it kept the theme from the first time it was opened, and
    // Wear This Look put that one back)
    await act("sbh-go", {id: "look"}); await page.waitForSelector(".sbh-slot-h"); await page.waitForTimeout(400);
    const slots = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll(".sbh-slot-h")].map(b => [b.dataset.id, (b.querySelector(".sbh-slot-t b") || {}).textContent])));
    ok(slots.skin && used.includes(slots.skin), "Build Your Look, opened again, shows the theme that's on now: " + JSON.stringify([used, slots.skin]));
    // the shop's search finds companions, the free ones too, by name
    await act("sbh-go", {id: "home"}); await page.waitForSelector("#sbhQ"); await page.fill("#sbhQ", "mochi"); await page.waitForTimeout(400);
    ok(await page.locator('.sbh-res [data-kind="comp"]').count() >= 1, "searching a companion's name finds it"); await page.fill("#sbhQ", "");
    await act("sbh-go", {id: "yours"}); await page.waitForSelector(".sbh-now", {state: "attached"}); await page.waitForTimeout(500);

    // A Signature Set tapped after trying on another theme and leaving it: the set, on the theme and companion the board has now
    const look = () => page.evaluate(() => SBSHOPHOME.look());
    await act("sbh-go", {id: "look"}); await page.waitForSelector(".sbh-slot-h"); const now = await look();
    const other = now.skin === "summer" ? "ocean" : "summer", set = await page.evaluate(o => SBCOMP.setList().map(x => x.id).find(id => !SBCOMP.setsFor(o).includes(id)), other);
    await act("sbh-try", {kind: "skin", id: other}); await page.waitForTimeout(300); ok((await look()).skin === other, "trying on another theme shows it: " + other);
    await act("sbh-go", {id: "home"}); await page.waitForTimeout(200); await act("sbh-go", {id: "look"}); await page.waitForTimeout(200); ok((await look()).skin === other, "going back to that look keeps it");
    await act("sbh-go", {id: "sets"}); await page.waitForSelector(`.sbh-tile[data-id="${set}"]`, {state: "attached"}); await page.evaluate(id => document.querySelector(`.sbh-tile[data-id="${id}"]`).click(), set); await page.waitForTimeout(300);
    const got = await look(); ok(got.aset === set && got.skin === now.skin && got.comp === now.comp, "a Signature Set is tried on the theme and companion in use, not the theme tried before: " + JSON.stringify([now.skin, now.comp, got]));
    const skinWas = await page.evaluate(() => document.documentElement.dataset.skin || ""); await page.evaluate(() => [...document.querySelectorAll('#dlg [data-act="close"]')].find(b => !b.closest(".sheet-head")).click()); await page.waitForTimeout(500);
    ok(await page.evaluate(() => document.documentElement.dataset.skin || "") === skinWas, "and Done leaves the theme alone");
    await act("shop"); await page.waitForSelector("#dlg .sbh-row-h");
    await act("sbh-go", {id: "yours"}); await page.waitForSelector(".sbh-now", {state: "attached"}); await page.waitForTimeout(500);

    // Stickers: a pack you have shows its stickers
    const st = await page.$(".sbh-tile.sbh-k-sticker"); await st.scrollIntoViewIfNeeded();
    await page.evaluate(() => { window.__smIn = 0; new MutationObserver(ms => ms.forEach(m => { if (m.target.classList.contains("sbh-stkpeek") && m.target.classList.contains("sm-in")) window.__smIn++; })).observe(document.querySelector("#dlg"), {attributes: true, attributeFilter: ["class"], subtree: true}); });
    await watch(); await st.click(); await page.waitForSelector(".sbh-stkpeek"); await page.waitForTimeout(600);
    ok(await page.evaluate(() => window.__smIn) === 0, "the sticker look fades in once, with its own entrance only (a second ease-in restarted it: it vanished and came back)");
    ok(await page.locator(".sbh-stkpeek-c").count() >= 4 && await removed() === 0, "a sticker pack you have opens a look at its stickers, without the page flickering");
    await page.keyboard.press("Escape"); await page.waitForTimeout(200);
    ok(await page.locator(".sbh-stkpeek").count() === 0 && await page.evaluate(() => document.querySelector("#dlg").open), "Escape closes the sticker look, not the shop");
    ok(!errs.length, "no page errors " + errs.join(" | "));
  } finally { await browser.close(); server.close(); }
  console.log(`shop-redraw.e2e.js: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
