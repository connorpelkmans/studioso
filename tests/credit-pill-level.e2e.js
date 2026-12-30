// The credits pills (the shop's "500 Credits", a session's "+12 credits"): the number and the word are the same size, on the same line, and that
// line is centred on the coin and in the pill. Measured from the drawn pixels, since a font's figures don't sit where its boxes say.
const path = require("path"), assert = require("assert");
const file = path.resolve(__dirname, "..", "index.html");
const {chromium, executablePath} = require("./pw");
let checks = 0; const ok = (c, m) => { checks++; assert(c, m); };
(async () => {
  const browser = await chromium.launch({executablePath});
  try {
    const SCALE = 6, page = await (await browser.newContext({viewport: {width: 700, height: 500}, deviceScaleFactor: SCALE})).newPage();
    await page.goto("file://" + file); await page.waitForTimeout(1200);
    const img = await page.evaluate(() => { const x = document.createElement("div"); x.id = "pl"; x.style.cssText = "position:fixed;inset:0;z-index:2147483647;background:#fff;display:grid;gap:14px;align-content:start;justify-items:start;padding:20px";
      const coin = n => `<img class="scr-coin" width="${n}" height="${n}" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E" alt="">`;
      x.innerHTML = `<span class="scr-pill">${coin(20)}<b>500</b><span>Credits</span></span><span class="cp-acc-h"><span class="scr-pill">${coin(20)}<b>500</b><span>Credits</span></span></span>
        <span class="scr-live">${coin(18)}<b>500</b><span class="scr-live-t">Credits</span></span><span class="pomo-cr"><span class="scr-live">${coin(18)}<b>500</b><span class="scr-live-t">Credits</span></span></span>`;
      document.body.appendChild(x); return document.fonts.ready.then(() => [...x.querySelectorAll(".scr-pill,.scr-live")].map(p => { const r = e => { const b = e.getBoundingClientRect(); return {x: b.x, y: b.y, w: b.width, h: b.height}; };
        return {size: [1, 2].map(i => getComputedStyle(p.children[i]).fontSize), name: (p.parentNode.id ? "" : "." + p.parentNode.className + " ") + "." + p.className, pill: r(p), coin: r(p.children[0]), num: r(p.children[1]), word: r(p.children[2])}; })); });
    await page.waitForTimeout(400);
    // the "C" alone for the word: a capital's top and foot, as the figures'
    await page.addStyleTag({content: "#pl *{color:#000!important;opacity:1!important}#pl .scr-pill,#pl .scr-live{background:#fff!important;border-color:transparent!important}"});
    if (process.env.SHOT) await page.screenshot({path: process.env.SHOT});
    const png = (await page.screenshot()).toString("base64");
    const ink = await page.evaluate(async ({png, img, SCALE}) => {
      const im = new Image(); im.src = "data:image/png;base64," + png; await im.decode();
      const c = document.createElement("canvas"); c.width = im.width; c.height = im.height; const g = c.getContext("2d"); g.drawImage(im, 0, 0);
      const span = (b, w, pill) => { const x = Math.round(b.x * SCALE), y = Math.round(pill.y * SCALE), W = Math.round(w * SCALE), H = Math.round(pill.h * SCALE), d = g.getImageData(x, y, W, H).data; let t = -1, f = -1;
        for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (d[(j * W + i) * 4] < 128) { if (t < 0) t = j; f = j + 1; break; }
        return {top: t / SCALE, foot: f / SCALE}; };
      return img.map(p => ({num: span(p.num, p.num.w, p.pill), word: span(p.word, p.word.w * .2, p.pill)}));
    }, {png, img, SCALE});
    img.forEach((p, i) => {
      const {num, word} = ink[i], mid = (Math.min(num.top, word.top) + Math.max(num.foot, word.foot)) / 2, coin = p.coin.y + p.coin.h / 2 - p.pill.y, s = JSON.stringify({num, word, coin, pill: p.pill.h / 2});
      if (process.env.SHOT) console.log(p.name, s);
      ok(p.size[0] === p.size[1], `${p.name}: the number and the word are the same size (${p.size})`);
      ok(Math.abs(num.foot - word.foot) <= .35, `${p.name}: the number and the word stand on one line ${s}`);
      ok(Math.abs(mid - coin) <= .5 && Math.abs(mid - p.pill.h / 2) <= .5, `${p.name}: centred on the coin and in the pill ${s}`);
    });
    console.log(`credit-pill-level.e2e.js: ${checks} checks passed`);
  } catch (e) { console.error("FAILED:", e.message); process.exitCode = 1; }
  await browser.close();
})();
