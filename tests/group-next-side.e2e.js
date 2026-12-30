// A group's next session (and next exam) in its header: on a computer they fill the right side, centred
// between the band and the foot; under the members' faces on a phone. A long title stays on one line and never stretches the header.
const path = require("path"), fs = require("fs"), assert = require("assert");
const file = path.resolve(__dirname, "..", "index.html");
const {chromium, executablePath} = require("./pw");
const {stubInit} = require("./group-stub");
let checks = 0; const ok = (c, m) => { checks++; assert(c, m); };
const day = n => new Date(Date.now() + n * 864e5).toISOString();
const LONG = "Midterm review with everyone from the Tuesday lab section and the tutorial";
async function run(browser, width, many){
  const label = width + (many ? " two, long" : ""), ctx = await browser.newContext({viewport: {width, height: 860}}), page = await ctx.newPage(), errs = [];
  page.on("pageerror", e => errs.push(e.message));
  const items = [{id: "e1", user_id: "u1", kind: "event", title: many ? LONG : "Midterm review", data: {start: day(6), end: day(6.05)}}];
  if (many) items.push({id: "t1", user_id: "u1", kind: "task", title: LONG, data: {title: LONG, type: "Exam", due: day(9).slice(0, 10), course: {code: "BIOL 201", name: "BIOL 201"}}});
  await page.addInitScript(stubInit, {me: "u1", kind: "study", seed: true, items});
  await page.goto("file://" + file); await page.waitForTimeout(1500);
  await page.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "grp-page"; document.body.appendChild(b); b.click(); b.remove(); });
  await page.waitForSelector('[data-act="grp-open"]'); await page.click('[data-act="grp-open"]');
  await page.waitForSelector("#grpHead .grp-chip", {state: "attached"}); await page.waitForTimeout(800);
  if (process.env.SHOTS) { fs.mkdirSync(process.env.SHOTS, {recursive: true}); await page.locator("#grpHead").screenshot({path: path.join(process.env.SHOTS, `next-${width}${many ? "-two" : ""}.png`)}); }
  const m = await page.evaluate(() => { const r = q => { const b = document.querySelector("#grpHead " + q).getBoundingClientRect(); return {l: b.left, r: b.right, t: b.top, b: b.bottom}; };
    return {n: document.querySelectorAll("#grpHead .grp-chip").length, chips: r(".grp-chips"), meta: r(".g2-meta"), name: r("h2"), head: document.getElementById("grpHead").getBoundingClientRect().right, headL: document.getElementById("grpHead").getBoundingClientRect().left, foot: document.getElementById("grpHead").getBoundingClientRect().bottom, headH: document.getElementById("grpHead").offsetHeight, lines: [...document.querySelectorAll("#grpHead .grp-chip > *")].map(e => e.offsetHeight), band: r(".g2-band"), tabs: r(".grp-tabs")}; });
  ok(!/\d (Member|Deck|Quiz|Question|Deadline)/.test(await page.textContent("#grpHead .g2-txt")), `${label}: no counts in the header`);
  ok(m.lines.every(h => h < 40), `${label}: every line of a box is one line, however long (${m.lines})`);
  ok(m.headH < (width >= 900 ? 250 : 310), `${label}: a long title doesn't stretch the header (${m.headH})`);
  ok(m.n === (many ? 2 : 1), `${label}: ${m.n} shown`);
  if (width >= 900) {
    const above = m.chips.t - m.band.b, below = m.foot - m.chips.b;
    ok(m.meta.t - m.name.b < 14, `${label}: the faces stay just under the name (${m.meta.t - m.name.b})`);
    ok(m.chips.l >= m.meta.r && m.chips.l >= m.name.r && m.chips.l >= m.tabs.r, `${label}: at the right of the name, the faces and the tabs (${JSON.stringify(m)})`);
    ok(Math.abs(above - below) <= 2 && above >= 8 && above <= 20, `${label}: fills the right side, centred between the band and the foot (${above}, ${below})`);
    ok(m.head - m.chips.r >= 12 && m.head - m.chips.r <= 30 && m.chips.r - m.chips.l >= 280, `${label}: wide, up to the right edge (${m.chips.r - m.chips.l})`);
  } else {
    ok(m.chips.t >= m.meta.b && m.chips.r <= m.head, `${label}: under the members' faces (${JSON.stringify(m)})`);
    if (width < 720) {
      ok(m.head - m.chips.r <= 16 && m.chips.l - m.headL <= 16, `${label}: a row right across the header`);
      if (!many) ok(m.chips.b - m.chips.t < 64, `${label}: a slim one, the time at its right (${m.chips.b - m.chips.t})`);
      ok(await page.evaluate(() => { const k = document.querySelector("#grpHead .g2-kick"); return k.scrollWidth <= k.clientWidth; }), `${label}: "Study Group" isn't cut off`);
    }
  }
  ok(!errs.length, `${label}: no page errors (${errs})`);
  await ctx.close();
}
(async () => {
  const browser = await chromium.launch({executablePath});
  try { await Promise.all([[1280], [1280, true], [920], [920, true], [390], [390, true], [1900], [760], [360]].map(a => run(browser, ...a))); console.log(`group-next-side.e2e.js: ${checks} checks passed`); }
  catch (e) { console.error("FAILED:", e.message); process.exitCode = 1; }
  await browser.close();
})();
