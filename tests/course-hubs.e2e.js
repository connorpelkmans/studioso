// Ready-made Course Hubs (97-course-hubs.js): the offer after a Canvas sync, the card on a course's page, and invite links.
//   node tests/course-hubs.e2e.js [one of the names below] [--shots=folder]
const path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw"), {boot, st, txt} = require("./course-setup.e2e.js");
let checks = 0; const ok = (c, m) => { checks++; assert(c, m); console.log("ok -", m); };
const dir = (process.argv.find(a => /^--shots=/.test(a)) || "").slice(8);
const shot = async (page, name, el) => { if (dir) { await page.waitForTimeout(400); await (el ? page.locator(el).first() : page).screenshot({path: path.join(dir, name + ".png")}); } };

// On top of the course setup stand-ins: the hubs, with their sets
function hubs(o){
  const H = window.__HUBS = [["BIOL", "121"], ["CHEM", "123"], ["PSYC", "101"]].map(([a, b], i) => ({hub: `ubc.ca/${a}${b}`, school_key: "ubc.ca", school: "UBC", course: a + b, label: `${a} ${b}`, title: "", origins: ["https://canvas.ubc.ca"], sets: 7, group_id: null, members: i ? null : o.members || null}));
  const names = ["Ecology: Populations, Communities and Ecosystems", "Meiosis, Linkage and Recombination", "Mendelian Genetics and Pedigrees", "Midterm Review: Inheritance and Population Genetics Problems", "Natural Selection, Speciation and Phylogenies", "Population Genetics and Hardy-Weinberg", "Review: Inheritance, Population Genetics, Evolution and Ecology"];
  const base = window.__sbShareStub; window.__sbShareStub = async (fn, a) => fn === "official_hubs_list" ? H : fn === "search_schools" ? [{key: "ubc.ca", name: "University of British Columbia", city: "Vancouver", country: "Canada", kind: "university"}] : base(fn, a);
  const g = window.__sbGroupsStub; if (!g) return;
  const T = __SV.T, rpc = g.client.rpc;
  g.client.rpc = async (fn, a) => {
    if (fn === "official_hubs_list") return {data: H.map(h => Object.assign({}, h))};
    if (fn !== "official_hub_join") return rpc(fn, a);
    __SV.calls.push([fn, a]); if (o.refuse) return {data: null, error: {message: o.refuse}};
    const h = H.find(x => x.hub === a.p_hub), id = "hub-" + h.course; h.group_id = id;
    if (!T.study_groups.some(x => x.id === id)) {
      T.study_groups.push({id, name: `${h.label} at UBC`, course: h.label, owner_id: "sb", invite_code: "HUBS-0001", kind: "course", course_key: "official:" + h.hub, course_band: "adult", hidden_features: [], weekly_goal: 0, created_at: "2027-01-01T00:00:00Z"});
      const by = {group_id: id, user_id: "sb", author_name: "Studyboard", created_at: "2027-01-01T00:00:00Z", updated_at: "2027-01-01T00:00:00Z"};
      names.forEach((n, i) => T.group_items.push(Object.assign({id: id + "-d" + i, kind: "deck", ref_id: "seed:" + i, title: `${h.label} ${n}`, data: {v: 1, name: n, cards: Array.from({length: 18}, (_, k) => ({id: "c" + k, front: "Term " + k, back: "Meaning " + k})), quizzes: []}}, by)));
      T.group_items.push(Object.assign({id: id + "-q", kind: "qa", ref_id: "", title: `Which topics are on your next ${h.label} exam?`, data: {v: 1, body: "Share the topics your instructor listed.", solved: false, best: ""}}, by));
    }
    T.group_members.push({group_id: id, user_id: g.user.id, role: "member", display_name: "Connor", joined_at: "2027-01-08T00:00:00Z"});
    return {data: id};
  };
}
async function open(browser, w, query, o){
  const b = await browser.newContext({}); await b.close();
  const real = browser.newContext.bind(browser), wrap = {newContext: async x => { const ctx = await real(Object.assign({deviceScaleFactor: dir ? 2 : 1}, x)), np = ctx.newPage.bind(ctx); ctx.newPage = async () => { const p = await np(), ais = p.addInitScript.bind(p); p.addInitScript = async (f, a) => { await ais(f, a); if (f.name === "server") await ais(hubs, o || {}); }; return p; }; return ctx; }};
  const r = await boot(wrap, w, query, o); await r.page.waitForFunction(() => window.SBHUBS && window.__sbSync); await r.page.waitForTimeout(600); return r;
}
const course = (page, c) => st(page, (S, ui, c) => { S.courses[c.id] = Object.assign({created: 1, name: c.code, color: "#0D9488", links: [], meetings: [], notes: ""}, c); if (S.settings) Object.assign(S.settings, c.set || {}); delete S.courses[c.id].set; ui.tab = "courses"; ui.courseId = c.id; __sbSync.render(); }, c);
const sync = (page, list, origin) => page.evaluate(([list, origin]) => { const L = SBLMS.canvas, d = L.fromApi({ok: true, origin, me: {name: "Ana"}, all: [], errors: [], items: [], completions: [],
  // (a course with nothing in it yet isn't brought in, so each has an assignment)
  courses: list.map((name, i) => ({ou: String(100 + i), code: "", name, items: [{kind: "assignment", id: "90" + i, name: "Problem Set 1", due: "2027-01-22T23:59:00Z", done: false}], grades: [], news: [], events: [], syl: []}))}); L.applyPlan(d, L.plan(d), "grab", false); }, [list, origin || "https://canvas.ubc.ca"]);
const joined = page => page.evaluate(() => __SV.calls.filter(c => c[0] === "official_hub_join").map(c => c[1].p_hub));
const closeAny = page => page.evaluate(() => { const d = document.querySelector("dialog[open]"); if (d) d.close(); });

async function synced(browser){
  const {ctx, page, errs} = await open(browser, 1280, "", {me: "u1"});
  await closeAny(page);
  await sync(page, ["BIOL_V 121 101 2026W2 Genetics, Evolution and Ecology", "PSYC_V 101 002 2026W2 Introduction to Biological and Cognitive Psychology", "HIST_V 102 101 2026W2 World History"]);
  await page.waitForSelector(".hub-sheet", {timeout: 8000});
  const t = await txt(page, "dialog[open]");
  ok(/Your Course Hubs/.test(t) && /BIOL 121/.test(t) && /PSYC 101/.test(t) && !/HIST|CHEM/.test(t), "after a Canvas sync, the hubs for their courses are offered: " + t);
  ok(/Members see your name/.test(t) && await txt(page, "#hubGo") === "Join 2 Course Hubs", "it says what members see, and both are ticked");
  await shot(page, "hub-offer-two");
  await page.click(".hub-sheet .cs-set:nth-of-type(2)"); ok(await txt(page, "#hubGo") === "Join 1 Course Hub", "one can be left out");
  await page.click("#hubGo"); await page.waitForSelector("#grpHead", {timeout: 8000}); await page.waitForTimeout(600);
  ok((await joined(page)).join() === "ubc.ca/BIOL121", "it joins the one they kept");
  const h = await txt(page, "#grpHead"), b = await txt(page, "main") || await txt(page, "body");
  ok(/BIOL 121 at UBC/.test(h) && /Course Hub/i.test(h) && /Invite/.test(h) && !/Edit/.test(h), "the hub opens, with an Invite button and no Edit: " + h);
  await page.evaluate(() => { const x = [...document.querySelectorAll(".grp-tabs button")].find(b => /Study/.test(b.textContent)); if (x) x.click(); }); await page.waitForTimeout(400);
  ok(await page.evaluate(() => document.querySelectorAll("#grpDecks .grp-item").length) === 7, "the 7 sets are in it");
  ok(/Which topics are on your next BIOL 121 exam/.test(await txt(page, "#grpQA")), "and a first question");
  await shot(page, "hub-inside");
  await page.click('#grpHead [data-act="grp-invite"]'); await page.waitForSelector("#hubLink");
  ok(/\?hub=ubc\.ca\/BIOL121/.test(await page.inputValue("#hubLink")), "Invite gives a link: " + await page.inputValue("#hubLink"));
  ok(/don't have to connect their school site/.test(await txt(page, "dialog[open]")), "which works without Canvas");
  await shot(page, "hub-invite"); await closeAny(page);
  await st(page, (S, ui) => { ui.tab = "groups"; ui.grp = null; __sbSync.render(); }); await page.waitForTimeout(300);
  ok(!/1 Member/.test(await txt(page, ".grp-card")), "the group list doesn't say it has 1 member");
  await sync(page, ["BIOL_V 121 101 2026W2 Genetics, Evolution and Ecology", "PSYC_V 101 002 2026W2 Introduction to Biological and Cognitive Psychology"]); await page.waitForTimeout(2500);
  ok(!(await page.$("dialog[open] .hub-sheet")), "the next sync doesn't ask again");
  await st(page, (S, ui) => { ui.tab = "courses"; ui.courseId = Object.values(S.courses).find(c => /PSYC/.test(c.code)).id; __sbSync.render(); }); await page.waitForTimeout(400);
  ok(/Join Course Hub/.test(await txt(page, ".hub-card")), "the one they left out is still on its course's page");
  ok(!errs.length, "no page errors: " + errs.join("; "));
  await ctx.close();
}
async function others(browser){
  let {ctx, page} = await open(browser, 1280, "", {me: "u1"}); await closeAny(page);
  await sync(page, ["BIOL 121 Intro Biology"], "https://canvas.sfu.ca"); await page.waitForTimeout(2500);
  ok(await st(page, S => Object.keys(S.courses).length) === 1, "another school's course comes in");
  ok(!(await page.$("dialog[open] .hub-sheet")), "the same code at another school's Canvas isn't offered it");
  await st(page, (S, ui) => { ui.tab = "courses"; ui.courseId = Object.keys(S.courses)[0]; __sbSync.render(); }); await page.waitForTimeout(400);
  ok(!(await page.$(".hub-card")), "nor on its course page");
  await ctx.close();
  ({ctx, page} = await open(browser, 1280, "", {me: "u1"})); await closeAny(page);
  await sync(page, ["CHEM_O 123 101 2026W2 Chemistry"]); await page.waitForTimeout(2500);
  ok(await st(page, S => Object.keys(S.courses).length) === 1, "UBC Okanagan's course comes in");
  ok(!(await page.$("dialog[open] .hub-sheet")), "nor UBC Okanagan's CHEM 123");
  await ctx.close();
}
async function hand(browser){
  const {ctx, page, errs} = await open(browser, 390, "", {me: "u1", members: 34}); await closeAny(page);
  await course(page, {id: "c1", code: "BIOL 121"}); await page.waitForSelector(".hub-card", {timeout: 6000});
  ok(/Pick your school/.test(await txt(page, ".hub-card")) && !/UBC/.test(await txt(page, ".hub-card")), "added by hand with no school picked: it asks for the school");
  await page.click('[data-act="hub-school"]'); await page.fill("#schQ", "british"); await page.click(".sch-item"); await page.waitForTimeout(600);
  ok(/everyone taking BIOL 121 at UBC/.test(await txt(page, ".hub-card")) && /34 members/.test(await txt(page, ".hub-card")), "UBC picked: the hub is offered: " + await txt(page, ".hub-card"));
  await page.evaluate(() => document.querySelector(".hub-card").scrollIntoView({block: "center"})); await shot(page, "hub-card-phone");
  await page.click('.hub-card [data-act="hub-join"]'); await page.waitForSelector(".hub-sheet");
  ok(await page.evaluate(() => document.querySelector("dialog[open]").scrollWidth <= innerWidth && document.documentElement.scrollWidth <= innerWidth + 1), "it fits a phone");
  await shot(page, "hub-join-phone");
  await page.click("#hubGo"); await page.waitForSelector("#grpHead", {timeout: 8000});
  ok((await joined(page)).join() === "ubc.ca/BIOL121", "and joins, with no Canvas");
  await page.waitForTimeout(500); await shot(page, "hub-inside-phone");
  await st(page, (S, ui) => { S.settings.school = {key: "sfu.ca", name: "SFU", v: 1}; ui.tab = "courses"; ui.courseId = "c1"; __sbSync.render(); }); await page.waitForTimeout(400);
  ok(!(await page.$(".hub-card")), "at another school there's no card");
  ok(!errs.length, "no page errors: " + errs.join("; "));
  await ctx.close();
}
async function invite(browser){
  let {ctx, page, errs} = await open(browser, 390, "?hub=ubc.ca/CHEM123&from=Maya", {me: "u1"});
  await page.waitForSelector(".hub-sheet", {timeout: 12000});
  ok(/CHEM 123 Course Hub/.test(await txt(page, "dialog[open]")) && /Maya invited you/.test(await txt(page, "dialog[open]")) && !/hub=|from=/.test(page.url()), "an invite link opens the hub, says who sent it, and tidies the address");
  await shot(page, "hub-invited-phone");
  await page.click("#hubGo"); await page.waitForSelector("#grpHead", {timeout: 8000});
  ok((await joined(page)).join() === "ubc.ca/CHEM123" && await st(page, S => Object.keys(S.courses).length) === 0, "with no course and no Canvas, they're in");
  await page.waitForTimeout(3500);
  await page.waitForTimeout(3500); ok(!(await page.$("dialog[open] .hub-sheet")), "and it doesn't come back");
  ok(!errs.length, "no page errors: " + errs.join("; "));
  await ctx.close();
  ({ctx, page} = await open(browser, 390, "?hub=ubc.ca/CHEM123", {me: "u1", refuse: "This Course Hub is full (300 members)."}));
  await page.waitForSelector(".hub-sheet", {timeout: 12000}); await page.click("#hubGo"); await page.waitForTimeout(500);
  ok(/full \(300 members\)/.test(await txt(page, "#toast")) && !!(await page.$("dialog[open] .hub-sheet")), "a refusal is said in words, with the sheet still there");
  await page.click('.hub-sheet [data-act="close"]'); await page.waitForTimeout(1500);
  ok(!(await page.$("dialog[open] .hub-sheet")) && !(await page.evaluate(() => localStorage.getItem("sb:hubPending"))), "Not Now is a no");
  await ctx.close();
  ({ctx, page} = await open(browser, 390, "?hub=ubc.ca/NOPE999", {me: "u1"})); await page.waitForTimeout(2500);
  ok(/isn't open any more/.test(await txt(page, "#toast")) && !(await page.$("dialog[open] .hub-sheet")), "a hub that isn't there says so");
  await ctx.close();
}
async function guest(browser){
  const {ctx, page, errs} = await open(browser, 390, "?hub=ubc.ca/BIOL121&from=Maya");
  await page.waitForSelector(".hub-sheet", {timeout: 12000});
  ok(await txt(page, "#hubGo") === "Create a Free Account" && !!(await page.$("#hubSignIn")), "signed out: the invite says it needs a free account");
  await shot(page, "hub-guest-phone");
  await page.click("#hubGo"); await page.waitForTimeout(700);
  const p = await page.evaluate(() => JSON.parse(localStorage.getItem("sb:hubPending")));
  ok(p && p.join && p.hubs.join() === "ubc.ca/BIOL121", "and the hub is kept for when they have one");
  // the same browser, now signed in
  await page.addInitScript(() => { const T = {study_groups: [], group_members: [], group_items: []}; window.__SV.T = T;
    const q = t => { const f = [], a = new Proxy({}, {get: (_, k) => k === "then" ? (r, j) => Promise.resolve({data: (T[t] || []).filter(x => f.every(g => g(x)))}).then(r, j) : k === "eq" ? (c, v) => { f.push(x => x[c] === v); return a; } : k === "in" ? (c, v) => { f.push(x => v.includes(x[c])); return a; } : k === "single" || k === "maybeSingle" ? () => ({then: (r, j) => Promise.resolve({data: (T[t] || []).filter(x => f.every(g => g(x)))[0] || null}).then(r, j)}) : () => a}); return a; };
    const ch = new Proxy({}, {get: (_, k) => k === "then" ? undefined : () => ch});
    window.__sbGroupsStub = {user: {id: "u9", email: "m@x.com"}, client: {from: q, channel: () => ch, removeChannel() {}, rpc: async fn => fn === "my_age" ? {data: 20} : {data: null, error: {code: "PGRST202", message: "x"}}}}; });
  await page.addInitScript(hubs, {});
  await page.goto(page.url()); await page.waitForSelector("#grpHead", {timeout: 15000});
  ok((await joined(page)).join() === "ubc.ca/BIOL121", "once they do, they're taken straight into it");
  ok(!errs.length, "no page errors: " + errs.join("; "));
  await ctx.close();
}
const ALL = {synced, others, hand, invite, guest};
module.exports = {open, sync};
if (require.main === module) (async () => {
  const only = process.argv[2] && ALL[process.argv[2]], browser = await chromium.launch({executablePath});
  try { await Promise.all((only ? [only] : Object.values(ALL)).map(f => f(browser))); console.log(`course-hubs: ${checks} checks passed`); }
  catch (e) { console.error(e.stack || e); process.exitCode = 1; }
  await browser.close();
})();
