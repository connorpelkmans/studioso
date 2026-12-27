// A group's header on a computer holds still: a full redraw and a live update leave the same buttons in the same places. A full
// redraw used to fold Edit (and Study Together Now) into More and the next live update put them back, so Invite jumped sideways.
// The buttons fold only where they don't fit beside the label, and the white Invite button has no gap inside its edge.
const path = require("path"), assert = require("assert");
const file = path.resolve(__dirname, "..", "index.html");
const {chromium, executablePath} = require("./pw");
const {stubInit} = require("./group-stub");
let checks = 0; const ok = (c, m) => { checks++; assert(c, m); };

async function run(browser, kind, width, ts){
  const label = `${kind} ${width}${ts ? " " + ts : ""}`;
  const ctx = await browser.newContext({viewport: {width, height: 860}});
  const page = await ctx.newPage(), errs = [];
  page.on("pageerror", e => errs.push(e.message));
  await page.addInitScript(stubInit, {me: "u1", kind, seed: true});
  await page.goto("file://" + file); await page.waitForTimeout(1500);
  if (ts) await page.evaluate(ts => { document.documentElement.dataset.ts = ts; }, ts);
  await page.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "grp-page"; document.body.appendChild(b); b.click(); b.remove(); });
  await page.waitForSelector('[data-act="grp-open"]'); await page.click('[data-act="grp-open"]');
  await page.waitForSelector("#grpDetail"); await page.waitForTimeout(1200);
  // every different look of the button row, frame by frame
  await page.evaluate(() => {
    window.__looks = []; window.__swaps = 0; let last = "", node = document.getElementById("grpHead");
    const f = () => {
      const h = document.getElementById("grpHead"), r = h && h.querySelector(".g2-band > .row-actions"); if (h && h !== node) { node = h; window.__swaps++; }
      const s = r ? [...r.children].map(b => { const q = b.getBoundingClientRect(); return b.innerText.trim() + "@" + Math.round(q.x) + "," + Math.round(q.y); }).join(" | ") : "none";
      if (s !== last) { window.__looks.push(s); last = s; }
      requestAnimationFrame(f);
    }; f();
  });
  const redraw = () => page.evaluate(() => window.dispatchEvent(new StorageEvent("storage", {key: "coursework:v2", newValue: localStorage.getItem("coursework:v2")})));
  await redraw(); await page.waitForTimeout(600);
  const full = await page.evaluate(() => window.__swaps); ok(full >= 1, `${label}: the page was redrawn`);
  await page.evaluate(() => window.__fire("group_items")); await page.waitForTimeout(900);
  await redraw(); await page.waitForTimeout(600);
  const looks = await page.evaluate(() => window.__looks);
  ok(looks.length === 1, `${label}: the header's buttons hold still through redraws and live updates (${looks.join("  ->  ")})`);
  const m = await page.evaluate(() => {
    const r = document.querySelector("#grpHead .g2-band > .row-actions"), k = r.previousElementSibling.getBoundingClientRect(), i = r.querySelector('[data-act="grp-invite"]');
    const ring = document.querySelector("#grpHead .g2-ring").getBoundingClientRect(), bs = [...r.children].map(b => b.getBoundingClientRect());
    return {level: bs.every(b => Math.abs(b.top - bs[0].top) < 1), beside: bs[0].top < k.bottom && bs[0].left >= k.right, clear: bs.every(b => b.left >= ring.right || b.bottom <= ring.top), names: [...r.children].map(b => b.innerText.trim()),
      gap: parseFloat(getComputedStyle(i, "::before").top) + parseFloat(getComputedStyle(i).borderTopWidth)};
  });
  ok(m.level && m.beside && m.clear, `${label}: the buttons stand in one row beside the label, clear of the round icon (${JSON.stringify(m)})`);
  ok(m.gap <= 0, `${label}: the white fill reaches under the button's border (${m.gap}px short)`);
  ok(m.names.includes("More") === !!ts, `${label}: the buttons ${ts ? "fold into More where they don't fit" : "all stay out where they fit"} (${m.names})`);
  // the window made narrow and wide again: folds and unfolds at once
  if (kind === "study" && !ts && width === 1280) {
    await page.evaluate(() => { document.documentElement.dataset.ts = "xl"; }); await page.setViewportSize({width: 1000, height: 860}); await page.waitForTimeout(300);
    ok(await page.evaluate(() => !!document.querySelector("#grpHead .row-actions > .ra-more")), `${label}: a narrower window folds the buttons`);
    await page.setViewportSize({width, height: 860}); await page.waitForTimeout(300);
    ok(await page.evaluate(() => [...document.querySelectorAll("#grpHead .row-actions > *")].map(b => b.innerText.trim()).join()) === m.names.join(), `${label}: a wider one brings them back in the same order`);
  }
  ok(!errs.length, `${label}: no page errors (${errs})`);
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch({executablePath});
  try {
    await Promise.all([["study", 1280], ["project", 1280], ["study", 1000], ["study", 1000, "xl"], ["study", 640]].map(a => run(browser, ...a)));
    console.log(`group-head-still.e2e.js: ${checks} checks passed`);
  } catch(e) { console.error("FAILED:", e.message); process.exitCode = 1; }
  await browser.close();
})();
