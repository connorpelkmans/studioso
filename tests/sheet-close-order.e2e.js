// A dialog's close event comes a moment after it closes. When one sheet closes and the next opens in the same moment, the first one's event
// arrives with the second already showing, and must not let go of what the second one is working on (sheetGone, 01-render): its buttons
// would do nothing. Prep Plan, Teach It Back and Quick Check have the same check in exam-forecast and exam-coach.
const {chromium, executablePath} = require("./pw"), F = require("./exam-study-fixture"), assert = require("assert");
let n = 0; const ok = (c, m) => { n++; assert.ok(c, m); console.log("ok - " + m); };
// opens a sheet in the same moment another one closes
const asItCloses = (page, act, data) => page.evaluate(([a, d]) => {
  const dl = document.querySelector("#dlg"); if (!dl.open) dl.showModal(); dl.close();
  const b = document.createElement("button"); b.dataset.act = a; Object.assign(b.dataset, d); b.style.display = "none"; document.body.appendChild(b); b.click(); b.remove();
}, [act, data || {}]);
(async () => {
  const browser = await chromium.launch({executablePath});
  try {
    const s = F.SEED(); s.tasks.push({id: "big", title: "History research paper", courseId: "c1", type: "Paper", due: F.plus(20), start: F.plus(0), hours: 10, status: "todo", priority: "med", notes: "Write a 6 page paper."});
    const {ctx, page} = await F.mk(browser, 1280, 860, {seed: s});
    await asItCloses(page, "bd-open", {id: "big"}); await page.waitForSelector("#dlg[open] .bd-sheet #bdAdd"); await page.waitForTimeout(200);
    const rows = () => page.evaluate(() => document.querySelectorAll("#dlg .bd-sheet input[type=text], #dlg .bd-sheet input:not([type])").length), r0 = await rows();
    await page.click("#bdAdd"); await page.waitForTimeout(200); ok(await rows() > r0, "Break It Down: Add a Milestone still adds one: " + r0 + " to " + await rows());
    await page.evaluate(() => document.querySelector("#dlg").close()); await page.waitForTimeout(200);
    await asItCloses(page, "notecards-open", {id: "n1"}); await page.waitForSelector("#dlg[open] .nc-sheet [data-nc=add]"); await page.waitForTimeout(200);
    const cards = () => page.locator("#dlg .nc-list .nc-card").count(), c0 = await cards();
    await page.click("#dlg [data-nc=add]"); await page.waitForTimeout(200); ok(await cards() === c0 + 1, "Make Cards: Add a Card still adds one: " + c0 + " to " + await cards());
    await page.evaluate(() => document.querySelector("#dlg").close()); await page.waitForTimeout(200);
    ok(!page.errs.length, "no page errors: " + page.errs.join(" | ")); await ctx.close();
  } finally { await browser.close(); }
  console.log("sheet-close-order.e2e: " + n + " checks passed"); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
