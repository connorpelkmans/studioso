// node tests/writing-studio-flow.e2e.js
// Writing Studio's workflow: the tabs follow the stages; the line under the stages says when the paper is due and has the one button that
// goes on with it; a citation with no source (and too few sources) has a way on from the check and back; a quote can be edited and
// carry a note; a source carries your notes (an annotated bibliography, in Copy List and the export); search finds sources and quotes.
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const csp = require("../scripts/csp");
const root = path.join(__dirname, "..");
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  const ext = path.extname(f), mime = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".xml": "application/xml", ".csl": "application/xml", ".webmanifest": "application/manifest+json"};
  res.writeHead(200, {"content-type": mime[ext] || "application/octet-stream"});
  if (p === "/index.html" || /^\/bundle\/[^/]+\.js$/.test(p)) { res.end((/\.html$/.test(p) ? csp.apply : String)(fs.readFileSync(f, "utf8").replace("const PRO_ENFORCED = true;", "const PRO_ENFORCED = false;"))); return; }
  fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const pad = x => String(x).padStart(2, "0"), day = off => { const d = new Date(); d.setDate(d.getDate() + off); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const DRAFT = `Urban Heat and Green Infrastructure

Cities are warmer than the countryside around them. This paper argues that green infrastructure is the most cost-effective response to urban heat.

Research shows that parks cool their surroundings. "Parks in Phoenix were on average four degrees cooler than the surrounding blocks" (Smith & Lee, 2021, p. 104). Others agree that planning matters (Ng, 2019). A third study found that mortality rises with heat (Garcia, 2020).

References

Ng, M. (2019). Cities and climate change. Routledge.

Smith, J. A., & Lee, K. (2021). The urban heat island effect and green infrastructure. Urban Climate, 38(2), 100–118. https://doi.org/10.1016/j.uclim.2021.100118
`;
const SEED = () => ({v: 2, updated: 1, settings: {}, courses: [{id: "c2", name: "Writing and Rhetoric", code: "ENG 102", color: "#E0563B"}],
  tasks: [
    {id: "t1", title: "Research paper: urban heat", courseId: "c2", type: "Assignment", due: day(1), status: "todo", priority: "high", notes: "Write a 1500 word research paper. Use APA format. Cite at least 3 sources.", created: 5,
      ws: {style: "apa", src: [
        {id: "s1", type: "article-journal", title: "The urban heat island effect and green infrastructure", author: [{family: "Smith", given: "Jordan A."}, {family: "Lee", given: "Kim"}], "container-title": "Urban Climate", volume: "38", issue: "2", page: "100–118", issued: {"date-parts": [[2021, 5]]}, DOI: "10.1016/j.uclim.2021.100118"},
        {id: "s2", type: "book", title: "Cities and climate change", author: [{family: "Ng", given: "Mo"}], publisher: "Routledge", issued: {"date-parts": [[2019]]}}],
        q: [{id: "q1", sid: "s1", t: "Parks in Phoenix were on average four degrees cooler than the surrounding blocks.", p: "104", sec: "", at: 1}], out: []}},
    {id: "t2", title: "Essay: climate policy", courseId: "c2", type: "Assignment", due: day(20), status: "todo", priority: "med", notes: "", created: 6,
      ws: {style: "apa", src: [{id: "a1", type: "book", title: "Policy for a warming world", author: [{family: "Okafor", given: "Ada"}], publisher: "MIT Press", issued: {"date-parts": [[2022]]}}], q: [], out: []}}],
  notes: [], decks: [], files: [], events: []});
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  const mk = async viewport => {
    const ctx = await browser.newContext({viewport, serviceWorkers: "block", permissions: ["clipboard-read", "clipboard-write"]});
    await ctx.route(/\/v1\/ai$/, route => route.fulfill({status: 500, body: "{}"}));
    await ctx.addInitScript(seed => { try { if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studyboard:tour", "done"); } window.__SB_TEST = true; window.__SB_ADULT = true; } catch (e) {} }, SEED());
    const page = await ctx.newPage(); page.errs = [];
    page.on("pageerror", e => page.errs.push(e.message));
    page.on("console", m => { if (m.type() === "error" && !/Failed to load resource|ERR_FAILED/.test(m.text())) page.errs.push(m.text()); });
    await page.goto(base); await page.waitForSelector("#view", {state: "attached"}); await page.waitForFunction(() => window.__sbProStudy && window.SBWRITE); await page.waitForTimeout(700);
    return page;
  };
  const D = "#dlg[open] ";
  const act = (page, a, id, extra) => page.evaluate(([a, id, extra]) => { const b = document.createElement("button"); b.dataset.act = a; if (id) b.dataset.id = id; Object.assign(b.dataset, extra || {}); b.style.display = "none"; document.body.appendChild(b); b.click(); b.remove(); }, [a, id || "", extra || {}]);
  const task = (page, id) => page.evaluate(id => window.__sbProStudy.state().tasks[id], id);
  const line = async page => (await page.textContent(D + ".ws-stg-line")).replace(/\s+/g, " ").trim();
  const tab = async (page, k) => { await page.click(D + `[data-ws-tab="${k}"]`); await page.waitForTimeout(250); };
  const page = await mk({width: 1280, height: 900});

  /* The tabs follow the stages; the line under them says when it's due and goes on with the paper */
  await act(page, "ws-open", "t1"); await page.waitForSelector(D + ".ws-tabs");
  await page.waitForFunction(() => !/formatting/.test((document.querySelector(".ws-bibh") || {}).textContent || "formatting"), null, {timeout: 20000});
  ok((await page.$$eval(D + ".ws-tab", x => x.map(e => e.dataset.wsTab))).join() === "sources,quotes,outline,doc,check,rubric,submit", "the tabs are in the order of the stages, Submit last");
  ok(await page.getAttribute(D + '.ws-tab[aria-selected="true"]', "data-ws-tab") === "sources" && await page.locator(D + ".ws-stg-next").count() === 0, "on the stage's own tab there's no button to go on: you're there");
  ok(/Due tomorrow/.test(await line(page)) && await page.locator(D + ".ws-stg-due.soon").count() === 1, "the line says when the paper is due, marked when it's soon: " + await line(page));
  await tab(page, "quotes"); ok(await page.locator(D + ".ws-stg-next").count() === 0, "Quotes is Research too: still no button");
  await tab(page, "outline");
  ok(/Continue Research/.test(await page.textContent(D + ".ws-stg-next")) && await page.getAttribute(D + ".ws-stg-next", "data-ws-go") === "sources", "from another stage's tab, one button goes on with the paper where it is");
  await page.click(D + ".ws-stg-next"); await page.waitForTimeout(250);
  ok(await page.getAttribute(D + '.ws-tab[aria-selected="true"]', "data-ws-tab") === "sources", "and it opens that tab");
  await page.focus(D + '[data-ws-tab="sources"]'); await page.keyboard.press("ArrowRight"); await page.keyboard.press("ArrowRight"); await page.keyboard.press("ArrowRight"); await page.waitForTimeout(200);
  ok(await page.getAttribute(D + '.ws-tab[aria-selected="true"]', "data-ws-tab") === "doc", "the arrow keys walk the tabs in that order");

  /* A quote can be edited, and carries a note */
  await tab(page, "quotes"); await page.click(D + '[data-ws-qedit="q1"]');
  ok(await page.inputValue(D + "[data-wq-t]") === "Parks in Phoenix were on average four degrees cooler than the surrounding blocks." && await page.inputValue(D + "[data-wq-p]") === "104" && await page.inputValue(D + "[data-wq-s]") === "s1", "Edit opens the quote in place: its words, source and page");
  await page.click(D + "[data-wq-cancel]"); ok(await page.locator(D + "[data-wq-t]").count() === 0 && (await task(page, "t1")).ws.q[0].p === "104", "Cancel leaves it as it was");
  await page.click(D + '[data-ws-qedit="q1"]'); await page.fill(D + "[data-wq-p]", "105"); await page.fill(D + "[data-wq-n]", "Evidence for the cooling claim"); await page.click(D + "[data-wq-save]"); await page.waitForTimeout(250);
  let t1 = await task(page, "t1");
  ok(t1.ws.q.length === 1 && t1.ws.q[0].id === "q1" && t1.ws.q[0].p === "105" && t1.ws.q[0].n === "Evidence for the cooling claim" && t1.ws.q[0].at === 1, "the page and the note are saved on the same quote");
  ok(/Your note: Evidence for the cooling claim/.test(await page.textContent(D + ".ws-q")) && /p\. 105/.test(await page.textContent(D + ".ws-q .ws-info")), "the quote shows its note, and its citation has the new page");
  await page.click(D + "[data-ws-qnew]"); await page.fill(D + "[data-wq-t]", "Shade is infrastructure."); await page.selectOption(D + "[data-wq-s]", "s2"); await page.click(D + "[data-wq-save]"); await page.waitForTimeout(250);
  t1 = await task(page, "t1"); ok(t1.ws.q.length === 2 && t1.ws.q[1].sid === "s2" && !("n" in t1.ws.q[1]), "a new quote without a note has none");

  /* Your notes on a source: an annotated bibliography */
  await tab(page, "sources"); await page.click(D + '[data-ws-edit="s2"]'); await page.waitForSelector(D + "[data-wf-ann]");
  await page.fill(D + "[data-wf-ann]", "Surveys how cities adapt to heat. Useful for the policy section."); await page.click(D + "[data-ws-esave]"); await page.waitForTimeout(400);
  t1 = await task(page, "t1"); ok(t1.ws.src.find(s => s.id === "s2").ann === "Surveys how cities adapt to heat. Useful for the policy section." && !t1.ws.src.find(s => s.id === "s1").ann, "a source keeps your notes on it");
  ok(/Your notes: Surveys how cities adapt/.test(await page.textContent(D + ".ws-refs")) && await page.locator(D + ".ws-ann").count() === 1, "they show under its entry");
  await page.click(D + "[data-ws-bibcopy]"); await page.waitForTimeout(300);
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  ok(/^References\n\nNg, M\. \(2019\)\. Cities and climate change\. Routledge\.\n {4}Surveys how cities adapt to heat\. Useful for the policy section\.\n\nSmith, J\. A\./.test(clip), "Copy List is an annotated bibliography: each note under its entry: " + JSON.stringify(clip.slice(0, 160)));
  await page.click(D + "[data-ws-export]"); await page.click(D + '[data-ws-x="text"]'); await page.waitForTimeout(400);
  const clip2 = await page.evaluate(() => navigator.clipboard.readText());
  ok(/REFERENCES\nNg, M\. \(2019\)[^\n]*\n {4}Surveys how cities adapt[^\n]*\nSmith, J\. A\./.test(clip2) && !/Parks in Phoenix/.test(clip2), "and so is the export from Sources (the list only): " + JSON.stringify(clip2.slice(0, 140)));
  await page.click(D + "[data-ws-xback]"); await tab(page, "outline"); await page.click(D + '[data-ws-seed="basic"]'); await page.click(D + "[data-ws-export]"); await page.click(D + '[data-ws-x="text"]'); await page.waitForTimeout(400);
  const clip3 = await page.evaluate(() => navigator.clipboard.readText());
  ok(/“Parks in Phoenix[^\n]*\(Smith & Lee, 2021, p\. 105\)\nEvidence for the cooling claim/.test(clip3) && /Surveys how cities adapt/.test(clip3), "the outline's export has each quote's note after it, and the annotations");
  await page.click(D + "[data-ws-xback]");

  /* The citation check: a citation with no source, and too few sources, each have a way on */
  await tab(page, "doc"); await page.fill(D + "[data-ws-draft]", DRAFT); await page.click(D + "[data-ws-check]"); await page.waitForSelector(D + ".ws-issues");
  ok(await page.getAttribute(D + '.ws-tab[aria-selected="true"]', "data-ws-tab") === "check" && /Not in your sources: \(Garcia, 2020\)/.test(await page.textContent(D + ".ws-issues")), "the check finds a citation with no source");
  ok(await page.locator(D + ".ws-is [data-ws-addnew]").count() === 1 && /Add This Source/.test(await page.textContent(D + "[data-ws-addnew]")), "it has Add This Source");
  ok(await page.locator(D + '.ws-is [data-ws-go="sources"]', {hasText: "Add a Source"}).count() === 1, "and too few sources has Add a Source");
  await page.click(D + "[data-ws-addnew]"); await page.waitForSelector(D + ".ws-want");
  ok(await page.getAttribute(D + '.ws-tab[aria-selected="true"]', "data-ws-tab") === "sources" && /Your draft cites \(Garcia, 2020\)/.test(await page.textContent(D + ".ws-want")) && await page.evaluate(() => document.activeElement && document.activeElement.hasAttribute("data-ws-in")), "it opens Sources saying which citation it's for, ready for a DOI");
  await page.click(D + ".ws-want [data-ws-manual]"); await page.waitForSelector(D + '[data-wf="author"]');
  ok(await page.inputValue(D + '[data-wf="author"]') === "Garcia," && await page.inputValue(D + '[data-wf="y"]') === "2020" && /From your draft's \(Garcia, 2020\)/.test(await page.textContent(D + ".ws-note")), "Add by Hand has the citation's author and year filled in");
  await page.click(D + "[data-ws-cancel]"); await page.waitForTimeout(200);
  ok((await task(page, "t1")).ws.src.length === 2 && await page.locator(D + ".ws-want").count() === 1, "Cancel adds nothing, and the note is still there");
  await page.click(D + ".ws-want [data-ws-manual]"); await page.fill(D + '[data-wf="title"]', "Heat and mortality in cities"); await page.click(D + "[data-ws-esave]"); await page.waitForTimeout(400);
  t1 = await task(page, "t1");
  ok(t1.ws.src.length === 3 && t1.ws.src[2].author[0].family === "Garcia" && t1.ws.src[2].issued["date-parts"][0][0] === 2020, "saved as a source by that author, that year: " + JSON.stringify(t1.ws.src.map(x => [x.title, x.author, x.issued])));
  ok(/Added: your draft's \(Garcia, 2020\) now has its source/.test(await page.textContent(D + ".ws-want.ok")), "the note says it's there now");
  await page.click(D + "[data-ws-wantback]"); await page.waitForSelector(D + ".ws-issues");
  const iss = await page.textContent(D + ".ws-issues");
  ok(await page.getAttribute(D + '.ws-tab[aria-selected="true"]', "data-ws-tab") === "check" && !/Not in your sources/.test(iss) && /asks for at least 3 sources: you cite 3/.test(iss) && await page.locator(D + "[data-ws-addnew]").count() === 0, "Back to Citations: that citation is no longer a problem, and there are enough sources");
  await tab(page, "sources"); ok(await page.locator(D + ".ws-want").count() === 0, "the note is gone once you've been back");
  ok(page.errs.length === 0, "no errors on the page: " + page.errs.join(" | "));
  await page.keyboard.press("Escape"); await page.waitForTimeout(300);

  /* Search finds a paper's sources and quotes, and opens the paper there */
  const find = async q => { if (!await page.locator("#sxQ").isVisible().catch(() => false)) { await page.keyboard.press("Control+k"); await page.waitForSelector("#sxQ"); } await page.fill("#sxQ", q); await page.waitForTimeout(700); return page.$$eval("#sxList .sx-row", x => x.map(e => e.textContent.replace(/\s+/g, " ").trim())); };
  let rows = await find("Okafor warming");
  ok(rows.length && /Policy for a warming world/.test(rows[0]) && /Source/.test(rows[0]) && /Essay: climate policy/.test(rows[0]), "a source is found by its author and title, with its paper: " + rows[0]);
  await page.keyboard.press("Enter"); await page.waitForSelector(D + ".ws-tabs");
  ok(/Essay: climate policy/.test(await page.textContent(D + ".ws-sheet")) && await page.getAttribute(D + '.ws-tab[aria-selected="true"]', "data-ws-tab") === "sources", "opening it opens that paper's Sources");
  await page.keyboard.press("Escape"); await page.waitForTimeout(300);
  rows = await find("four degrees cooler");
  ok(rows.some(r => /Parks in Phoenix/.test(r) && /Quote/.test(r) && /Research paper: urban heat/.test(r)), "a quote is found by its words: " + rows[0]);
  await page.click('#sxList .sx-row:has-text("Parks in Phoenix")'); await page.waitForSelector(D + ".ws-tabs");
  ok(await page.getAttribute(D + '.ws-tab[aria-selected="true"]', "data-ws-tab") === "quotes", "opening it opens that paper's Quotes");
  await page.keyboard.press("Escape"); await page.waitForTimeout(300);
  rows = await find("cooling claim"); ok(rows.some(r => /Parks in Phoenix/.test(r)), "and by your note on it");
  rows = await find("policy section"); ok(rows.some(r => /Cities and climate change/.test(r)), "a source is found by your notes on it");
  rows = await find("citations"); ok(rows.some(r => /^Writing Studio/.test(r)), "Writing Studio is one of search's actions: " + rows.filter(r => /Writing/.test(r)).join(" | "));
  await page.keyboard.press("Escape");

  /* Phone width */
  const ph = await mk({width: 390, height: 844});
  await act(ph, "ws-open", "t1"); await ph.waitForSelector(D + ".ws-tabs"); await ph.click(D + '[data-ws-tab="outline"]'); await ph.waitForTimeout(300);
  const fits = () => ph.evaluate(() => { const w = document.documentElement, d = document.querySelector("#dlg[open]"); return w.scrollWidth <= w.clientWidth + 1 && [...d.querySelectorAll(".ws-stages, .ws-stg-line, .sheet-body, .ws-want, .ws-qform")].every(x => x.scrollWidth <= x.clientWidth + 1); });
  ok(await ph.locator(D + ".ws-stg-next").isVisible() && await ph.locator(D + ".ws-stg-due").isVisible() && await fits(), "on a phone the line fits, with its button and the due date");
  await ph.click(D + '[data-ws-tab="quotes"]'); await ph.click(D + '[data-ws-qedit="q1"]'); ok(await fits(), "and so does a quote being edited");
  await ph.click(D + '[data-ws-tab="doc"]'); await ph.fill(D + "[data-ws-draft]", DRAFT); await ph.click(D + "[data-ws-check]"); await ph.waitForSelector(D + "[data-ws-addnew]"); await ph.click(D + "[data-ws-addnew]"); await ph.waitForSelector(D + ".ws-want");
  ok(await fits(), "and the note about the source to add");
  ok(ph.errs.length === 0, "no errors on the phone page: " + ph.errs.join(" | "));

  await browser.close(); server.close();
  console.log(`writing-studio-flow.e2e: ${n} passed`);
})().catch(e => { console.error(e); process.exit(1); });
