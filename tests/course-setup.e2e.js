// Setting up a course from its page on the website: ?setup=<school>/<course> (97-course-setup.js)
const path = require("path"), fs = require("fs"), assert = require("assert");
const file = path.resolve(__dirname, "..", "index.html");
const {chromium, executablePath} = require("./pw");
let checks = 0; const ok = (c, m) => { checks++; assert(c, m); console.log("ok -", m); };

function server(opts){
  window.__SB_TEST = true;
  const deck = (code, name, n, cname) => ({code, name, sharer_name: "@studyboard", school_name: "University of British Columbia", school_key: "ubc.ca", course_key: "BIOL121", course_label: "BIOL 121", n, updated_at: "2026-10-01T00:00:00Z",
    data: {v: 1, name, look: {color: "#0D9488", icon: "bio"}, course: {code: "BIOL 121", name: cname || "Genetics, Evolution and Ecology"}, cards: Array.from({length: n}, (_, i) => ({id: code + i, front: `Term ${i}`, back: `Meaning ${i}`})), quizzes: []}});
  const SV = window.__SV = {fail: !!opts.fail, calls: [], decks: [deck("AAAA-1111", "BIOL 121 Mendelian Genetics", 5), deck("BBBB-2222", "BIOL 121 Review: Genetics and Ecology", 8), deck("CCCC-3333", "BIOL 121 Meiosis", 4, "BIOL 121")]};
  window.__sbShareStub = async (fn, a) => {
    SV.calls.push([fn, a]); await new Promise(r => setTimeout(r, 20));
    if (SV.fail) throw new Error("Couldn't reach Studyboard. Check your internet connection and try again.");
    if (fn === "public_search") return SV.decks.filter(d => d.course_key === a.p_course && d.school_key === a.p_school).map(({data, ...r}) => r);
    if (fn === "get_public_share") { const d = SV.decks.find(x => x.code === a.p_code); return d ? [{code: d.code, kind: "deck", name: d.name, sharer_name: d.sharer_name, updated_at: d.updated_at, data: d.data}] : []; }
    if (fn === "library_counts") return [];
    if (fn === "my_age") return 20;
    return null;
  };
  if (opts.me) {
    const T = {study_groups: [], group_members: [], group_items: [], study_profiles: [{user_id: opts.me, display_name: "Connor"}]};
    SV.T = T;
    const mk = t => { let f = [], one = false, ins = null; const run = async () => { await new Promise(r => setTimeout(r, 10));
        if (ins) { const rows = ins.map((x, i) => Object.assign({id: t + (T[t] || []).length + "-" + i, user_id: opts.me, created_at: new Date().toISOString(), updated_at: new Date().toISOString()}, x)); (T[t] = T[t] || []).push(...rows); return {data: one ? rows[0] : rows}; }
        const rows = (T[t] || []).filter(r => f.every(g => g(r))); return {data: one ? rows[0] || null : rows}; };
      const api = new Proxy({}, {get: (_, k) => k === "then" ? (a, b) => run().then(a, b) : k === "eq" ? (c, v) => { f.push(r => r[c] === v); return api; } : k === "in" ? (c, v) => { f.push(r => v.includes(r[c])); return api; }
        : k === "insert" ? r => { ins = Array.isArray(r) ? r : [r]; return api; } : k === "single" || k === "maybeSingle" ? () => { one = true; return api; } : () => api});
      return api; };
    const ch = new Proxy({}, {get: (_, k) => k === "then" ? undefined : () => ch});
    window.__sbGroupsStub = {user: {id: opts.me, email: "a@x.com"}, client: {from: mk, channel: () => ch, removeChannel() {}, rpc: async (fn, a) => { SV.calls.push(["grp:" + fn, a]);
      if (fn === "create_study_group" || fn === "create_group") { const g = {id: "g1", name: a.p_name, course: a.p_course || "", owner_id: opts.me, invite_code: "K7P4-QD9X", kind: "study", hidden_features: [], created_at: new Date().toISOString(), updated_at: new Date().toISOString()};
        T.study_groups.push(g); T.group_members.push({group_id: "g1", user_id: opts.me, display_name: "Connor", role: "owner"}); return {data: "g1"}; }
      if (fn === "my_age") return {data: 20}; if (fn === "my_username") return {data: "connor"};
      return {data: null, error: {code: "PGRST202", message: "Could not find the function " + fn}}; }}};
  }
}
const SYL = `BIOL 121 Genetics, Evolution and Ecology\nInstructor: Dr. A. Rivera\nLectures: MWF 10:00-10:50, Room WESB 100\n\nImportant dates\nQuiz 1: January 22, 2027 (5%)\nMidterm Exam: February 12, 2027 (25%)\nAssignment 1 due March 5, 2027 (10%)\nQuiz 2: March 19, 2027 (5%)\nFinal Exam: April 20, 2027 (55%)\n`;
async function boot(browser, w, query, opts){
  const ctx = await browser.newContext({viewport: {width: w, height: w < 600 ? 844 : 900}}), page = await ctx.newPage(), errs = [];
  page.on("pageerror", e => errs.push(e.message));
  await page.clock.install({time: new Date("2027-01-08T10:00:00")});
  await page.addInitScript(server, opts || {});
  await page.goto("file://" + file + (query || ""));
  return {ctx, page, errs};
}
const st = (page, fn, a) => page.evaluate(([f, a]) => (0, eval)("(" + f + ")")(__sbSync.state, __sbSync.ui, a), [fn.toString(), a]);
const txt = (page, q) => page.evaluate(q => ((document.querySelector(q) || {}).innerText || "").replace(/\s+/g, " "), q);
module.exports = {server, SYL, boot, st, txt};

async function visitor(browser){
  const {ctx, page, errs} = await boot(browser, 390, "?setup=ubc.ca/BIOL121&syllabus=1");
  await page.waitForSelector(".cs-sheet .cs-set", {timeout: 12000});
  const t = await txt(page, "dialog[open]");
  ok(/Set Up BIOL 121/.test(t) && /Genetics, Evolution and Ecology/.test(t) && /University of British Columbia/.test(t), "the link opens a sheet naming the course and school");
  ok(await page.evaluate(() => document.querySelectorAll(".cs-set input:checked").length) === 3 && /^Review: Genetics/.test(await txt(page, ".cs-set .cs-n")), "every set is listed and ticked, the whole-course review first");
  ok(!/setup=|syllabus=/.test(page.url()), "the address is tidied, so a reload doesn't start over");
  ok(await st(page, S => Object.keys(S.courses).length + Object.keys(S.decks).length) === 0, "nothing is added before they say so");
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1 && document.querySelector("dialog[open]").scrollWidth <= innerWidth), "it fits a phone");
  ok(await txt(page, "#csGo") === "Next: Add My Syllabus", "the button says what comes next");
  await page.click("#csGo"); await page.waitForSelector("#impPick", {timeout: 6000});
  const s = await st(page, (S, ui) => { const c = Object.values(S.courses); return {n: c.length, c: c[0], decks: Object.values(S.decks), at: ui.courseId}; });
  ok(s.n === 1 && s.c.code === "BIOL 121" && s.c.name === "Genetics, Evolution and Ecology" && s.c.color === "#0D9488" && s.at === s.c.id, "one course is added, with the sets' colour, and its page is open");
  ok(s.decks.length === 3 && s.decks.every(d => d.courseId === s.c.id && d.sharedFrom.code && d.cards.every(x => x.box === 0)), "all three sets are in it, as fresh copies");
  await page.evaluate(() => { document.querySelector("#impPaste").open = true; });
  await page.fill("#impText", SYL); await page.click("#impRead"); await page.waitForSelector("#impAdd:not([hidden])");
  ok(await page.evaluate(id => document.querySelector("#impTarget").value === id, s.c.id), "the syllabus goes into that course");
  await page.click("#impAdd"); await page.waitForTimeout(500);
  const due = await st(page, S => Object.values(S.tasks).map(t => t.due).sort());
  ok(due.join() === "2027-01-22,2027-02-12,2027-03-05,2027-03-19,2027-04-20", "its due dates are in the planner");
  ok(/Taking BIOL 121 with friends/.test(await txt(page, ".cs-card")), "then the course page offers a class group");
  await page.waitForTimeout(5000);
  ok(!(await page.evaluate(() => !!document.querySelector("dialog[open]"))), "and no welcome or sign-in sheet comes up on top");
  await page.click('.cs-card [data-act="cs-group"]'); await page.waitForTimeout(400);
  ok(/Free Account/.test(await txt(page, "dialog[open]")), "a group is the first thing that asks for an account");
  await page.evaluate(() => document.querySelector("dialog[open]").close()); await page.click('.cs-card [data-act="cs-off"]'); await page.waitForTimeout(300);
  ok(!(await page.$(".cs-card")), "the offer can be closed for good");
  await page.reload(); await page.waitForTimeout(2500);
  ok(!(await page.$(".cs-sheet")) && await st(page, S => Object.keys(S.courses).length) === 1, "a reload starts nothing again");
  // the same link once more: nothing doubles
  await page.evaluate(() => { __SV.decks.push(Object.assign({}, __SV.decks[0], {code: "DDDD-4444", name: "BIOL 121 Ecology"})); });
  await page.addInitScript(() => { const o = window.__SV; o.decks.push(Object.assign({}, o.decks[0], {code: "DDDD-4444", name: "BIOL 121 Ecology"})); });
  await page.goto("file://" + file + "?setup=ubc.ca/biol121"); await page.waitForSelector(".cs-sheet .cs-set", {timeout: 12000});
  ok(/already one of your courses/.test(await txt(page, "dialog[open]")) && await txt(page, "#csGo") === "Add 1 Set", "opened again, it only offers the set they don't have");
  await page.click("#csGo"); await page.waitForTimeout(400);
  ok((await st(page, S => [Object.keys(S.courses).length, Object.keys(S.decks).length].join())) === "1,4", "and adds just that one to the same course");
  await page.evaluate(() => document.activeElement && document.activeElement.blur()); await page.keyboard.press("Control+z"); await page.waitForTimeout(400);
  ok(await st(page, S => Object.keys(S.decks).length) === 3, "one undo takes it back");
  ok(!errs.length, "no page errors: " + errs.join("; "));
  await ctx.close();
}
async function edges(browser){
  let {ctx, page} = await boot(browser, 1280, "?setup=ubc.ca/BIOL121", {fail: true});
  await page.waitForSelector("#csAgain", {timeout: 12000});
  await page.evaluate(() => { __SV.fail = false; }); await page.click("#csAgain"); await page.waitForSelector(".cs-set");
  ok(await txt(page, "#csGo") === "Add Course and 3 Sets", "with no connection it says so, and Try Again carries on");
  await page.click(".cs-set:nth-of-type(1)"); ok(await txt(page, "#csGo") === "Add Course and 2 Sets", "a set can be left out");
  await page.click('dialog[open] .sheet-foot [data-act="close"]'); await page.waitForTimeout(900);
  ok(await st(page, S => Object.keys(S.courses).length) === 0 && !(await page.evaluate(() => localStorage.getItem("sb:courseSetup"))), "Not Now adds nothing and forgets the link");
  await ctx.close();
  ({ctx, page} = await boot(browser, 390, "?setup=<script>/x")); await page.waitForTimeout(2500);
  ok(!(await page.$(".cs-sheet")) && !/setup/.test(page.url()), "anything that isn't a school and course is ignored");
  await ctx.close();
}
// Canvas, the main way in: the course and sets first, then Connect Canvas, and the sync fills the same course
async function canvas(browser){
  let {ctx, page, errs} = await boot(browser, 390, "?setup=ubc.ca/BIOL121&sync=canvas");
  await page.waitForSelector(".cs-sheet .cs-set", {timeout: 12000});
  ok(await txt(page, "#csGo") === "Next: Connect Canvas" && !/sync=/.test(page.url()), "the Canvas link sets the course up, then goes on to Canvas");
  await page.click("#csGo"); await page.waitForSelector(".bs-sheet", {timeout: 6000});
  ok(/Connect Canvas/.test(await txt(page, "dialog[open]")), "Connect Canvas opens next");
  const names = ["BIOL_V 121 101 2026W2 Genetics, Evolution and Ecology", "BIOL_V 121 - Genetics, Evolution and Ecology", "BIOL 121 101 Genetics", "CHEM_V 123 101 2026W2 Physical and Organic Chemistry", "CHEM_O 121"];
  const r = await page.evaluate(ns => { const L = SBLMS.canvas; return ns.map(n => [L.codeOf(n), L.courseName(n, L.codeOf(n)), L.mapping({courses: [{ou: "9", code: "", name: n}]})["9"]]); }, names);
  const cid = await st(page, S => Object.keys(S.courses)[0]);
  ok(r[0][0] === "BIOL 121" && r[0][1] === "Genetics, Evolution and Ecology" && r[1][1] === "Genetics, Evolution and Ecology" && r[3][1] === "Physical and Organic Chemistry" && r[4][0] === "CHEM 121", "UBC's Canvas names (BIOL_V 121 101 2026W2) are read as the code and the name: " + JSON.stringify(r));
  ok(r.slice(0, 3).every(x => x[2] === cid) && r[3][2] === "new" && r[4][2] === "new", "the BIOL 121 from Canvas goes into the course just set up, and other courses don't");
  ok(!errs.length, "no page errors: " + errs.join("; "));
  await ctx.close();
}
async function group(browser){
  const {ctx, page, errs} = await boot(browser, 1280, "?setup=ubc.ca/BIOL121&syllabus=1", {me: "u1"});
  await page.waitForSelector(".cs-sheet .cs-set", {timeout: 12000}); await page.click("#csGo"); await page.waitForSelector("#impPick");
  await page.evaluate(() => { document.querySelector("#impPaste").open = true; }); await page.fill("#impText", SYL); await page.click("#impRead"); await page.click("#impAdd"); await page.waitForTimeout(500);
  await page.click('.cs-card [data-act="cs-group"]'); await page.waitForSelector("#csGrp");
  ok(await page.inputValue('dialog[open] [name="name"]') === "BIOL 121 Study Group", "the group is named for the course");
  await page.click("#csGrp"); await page.waitForSelector("#grpInvSend", {timeout: 8000});
  const it = await page.evaluate(() => __SV.T.group_items.map(x => x.kind));
  ok(it.filter(k => k === "task").length === 5 && it.filter(k => k === "deck").length === 3, "it starts with the due dates and the sets in it");
  ok(/K7P4-QD9X/.test(await txt(page, "dialog[open]")), "and the invite link is right there");
  await page.evaluate(() => { document.querySelector("dialog[open]").close(); const ui = __sbSync.ui; ui.tab = "courses"; ui.courseId = Object.keys(__sbSync.state.courses)[0]; __sbSync.render(); }); await page.waitForTimeout(300);
  ok(!(await page.$(".cs-card")), "with a group for the course, the offer is gone");
  ok(!errs.length, "no page errors: " + errs.join("; "));
  await ctx.close();
}
if (require.main === module) (async () => {
  const browser = await chromium.launch({executablePath, args: ["--no-sandbox"]}), only = process.argv[2];
  const rs = await Promise.allSettled([visitor, edges, canvas, group].filter(f => !only || f.name === only).map(f => f(browser)));
  await browser.close();
  const bad = rs.filter(r => r.status === "rejected"); bad.forEach(r => console.error(r.reason && r.reason.stack || r.reason));
  if (bad.length) process.exit(1);
  console.log(`course-setup: ${checks} checks passed`);
})();
