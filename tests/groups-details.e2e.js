// node tests/groups-details.e2e.js (Playwright + Chromium) Small things in study groups that went wrong when something else happened
// at the same time: a refused save, a slow reply, a message older than the ones on screen, a teammate's change, the clocks changing.
"use strict";
const path = require("path"), assert = require("assert");
const file = path.resolve(__dirname, "..", "index.html");
const {chromium, executablePath} = require("./pw");
const {stubInit} = require("./group-stub");
let checks = 0; const ok = (c, m) => { checks++; assert(c, m); console.log("ok -", m); };

async function boot(browser, o, ctxO, before){
  const ctx = await browser.newContext(Object.assign({viewport: {width: 1280, height: 900}}, ctxO || {}));
  const page = await ctx.newPage(); page.errs = [];
  page.on("pageerror", e => page.errs.push(e.message));
  await page.addInitScript(() => { window.__SB_TEST = true; });
  if (before) await before(page);
  await page.addInitScript(stubInit, o);
  await page.goto("file://" + file); await page.waitForTimeout(1500);
  return page;
}
const act = (page, a, id) => page.evaluate(([a, id]) => { const b = document.createElement("button"); b.dataset.act = a; if (id) b.dataset.id = id; document.body.appendChild(b); b.click(); b.remove(); }, [a, id || ""]);
const open = async page => { await act(page, "grp-page"); await page.waitForSelector('[data-act="grp-open"]'); await page.click('[data-act="grp-open"]'); await page.waitForSelector("#grpDetail"); await page.waitForTimeout(900); };
const tab = async (page, t) => { await page.click(`[data-act="grp-tab"][data-t="${t}"]`); await page.waitForTimeout(250); };
const nav = (page, t) => page.evaluate(t => document.querySelector(`nav.tabs [data-tab=${t}]`).click(), t);
const txt = (page, sel) => page.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, " ").trim() : ""; }, sel);
const toastTxt = page => txt(page, "#toast");
const yes = async page => { await page.waitForTimeout(250); await page.evaluate(() => { const d = [...document.querySelectorAll("dialog[open]")].pop(), b = [...d.querySelectorAll(".sheet-foot button, button")].filter(x => /danger|primary/.test(x.className)).pop(); b.click(); }); };
const done = async (page, what) => { ok(!page.errs.length, `no page errors: ${what} ${page.errs.join(" | ")}`); await page.context().close(); };
const old = n => new Date(Date.now() - n * 60000).toISOString();

const T = {
  async leaving(b){
    const page = await boot(b, {me: "u2", kind: "study"}); await open(page);
    await page.evaluate(() => { const at = new Date(Date.now() + 2000).toISOString(); for (let i = 0; i < 3; i++) window.__DB.group_messages.push({id: "n" + i, group_id: "g1", user_id: "u1", author_name: "Connor", body: "hey", created_at: at, pinned: false}); });
    await nav(page, "board"); await page.waitForTimeout(200);
    await page.evaluate(() => { const r = Date.now; Date.now = () => r() + 120000; document.dispatchEvent(new Event("visibilitychange")); }); await page.waitForTimeout(600);
    const badge = () => page.evaluate(() => { const x = document.querySelector("nav.tabs [data-tab=groups]"), d = x.querySelector(".grp-dot"); return [d ? d.textContent : "", x.getAttribute("aria-label")]; });
    assert.deepStrictEqual(await badge(), ["3", "Groups, 3 updates"]);
    await nav(page, "groups"); await page.waitForTimeout(500);
    if (await page.locator('[data-act="grp-open"]').count()) { await page.click('[data-act="grp-open"]'); await page.waitForTimeout(600); }
    await act(page, "grp-leave"); await yes(page); await page.waitForTimeout(600);
    const after = await badge();
    ok(after[0] === "" && after[1] === null, "leaving a group with 3 unread messages clears its number from the Groups tab, for screen readers too: " + JSON.stringify(after));
    await done(page, "leaving");
  },
  async overview(b){
    const page = await boot(b, {me: "u1", kind: "project", seed: true, items: [
      {id: "ev", user_id: "u2", author_name: "Sam", kind: "event", title: "Weekly sync", data: {v: 1, type: "event", start: new Date(Date.now() - 3 * 864e5).toISOString(), mins: 60, repeat: {weekly: true, until: ""}}},
      {id: "ro", user_id: "u2", author_name: "Sam", kind: "role", title: "Scribe", ref_id: "u2", data: {v: 1, role: "custom", label: "Scribe"}}]});
    await open(page);
    ok(/Next meeting Weekly sync/i.test(await txt(page, "#grpDetail .grp-chips")), "the header's next meeting counts a weekly one by its next time: " + await txt(page, "#grpDetail .grp-chips"));
    await tab(page, "members");
    ok(await txt(page, "#grpMembers .gk-role") === "Scribe", "a role typed in by hand shows its name in Members");
    ok(await page.evaluate(() => { const x = document.createElement("div"); x.dataset.act = "grp-member-del"; x.dataset.id = "u2"; document.body.appendChild(x); x.click(); x.remove(); return true; }) && /can't rejoin, even with the invite code/.test(await txt(page, "dialog[open]")), "removing someone says they can't rejoin with the code (the server refuses them)");
    await page.keyboard.press("Escape"); await page.waitForTimeout(250);
    await page.evaluate(() => { window.__fail = "new_group_code"; }); await act(page, "grp-edit"); await page.waitForSelector("#grpNewCode");
    await page.click("#grpNewCode"); await page.waitForTimeout(300);
    ok(await page.isEnabled("#grpNewCode"), "New Code works again after it failed once");
    await done(page, "overview");
  },
  async history(b){
    const msgs = Array.from({length: 320}, (_, i) => ({id: "h" + i, user_id: i % 2 ? "u1" : "u2", author_name: i % 2 ? "Connor" : "Sam", body: "Message " + i, created_at: old(1000 - i), pinned: i === 0}));
    const page = await boot(b, {me: "u1", kind: "study", msgs}); await open(page); await tab(page, "chat");
    const count = () => page.locator("#grpMsgList .grp-msg").count(), more = () => page.locator('#grpMsgMore:not([hidden]) [data-act="grp-msg-older"]').count();
    ok(await count() === 150 && await more() === 1, "Chat opens with the newest 150 messages and Show Older Messages");
    ok(/Message 0/.test(await txt(page, "#grpPins")), "a pinned message from before those still shows at the top");
    await page.fill("#grpMsgIn", "half a thou");
    await page.click('[data-act="grp-msg-older"]'); await page.waitForTimeout(500);
    ok(await count() === 300 && await more() === 1, "Show Older Messages brings 150 more");
    ok(await page.inputValue("#grpMsgIn") === "half a thou" && await page.evaluate(() => document.activeElement.dataset.act) === "grp-msg-older", "what you were typing stays, and the button keeps the keyboard focus");
    await page.click('[data-act="grp-msg-older"]'); await page.waitForTimeout(500);
    ok(await count() === 320 && await more() === 0, "and the button goes once everything is shown");
    ok(await page.locator("#grpPins li").count() === 1, "the pinned one isn't listed twice");
    await page.context().close();
    const p2 = await boot(b, {me: "u1", kind: "study", msgs}); await open(p2); await tab(p2, "chat");
    await p2.click('#grpPins [data-act="grp-pin"]'); await p2.waitForTimeout(200);
    ok(await p2.locator("#grpPins li").count() === 0 && await p2.evaluate(() => window.__calls.some(c => c[1] === "pin_message" && c[2].p_msg === "h0" && c[2].p_pin === false)), "an old pinned message can be unpinned");
    await done(p2, "history");
  },
  async typing(b){
    const page = await boot(b, {me: "u1", kind: "study"}); await open(page); await tab(page, "chat");
    await page.evaluate(() => { window.__slow = 700; });
    await page.fill("#grpMsgIn", "See you at 3"); await page.press("#grpMsgIn", "Control+Enter"); await page.waitForTimeout(100);
    await page.focus("#grpMsgIn"); await page.keyboard.press("End"); await page.keyboard.type(" bring notes"); await page.waitForTimeout(1500);
    ok(await page.evaluate(() => window.__DB.group_messages.map(m => m.body).join()) === "See you at 3" && await page.inputValue("#grpMsgIn") === "bring notes", "words typed while a message is sending stay in the box: " + await page.inputValue("#grpMsgIn"));
    await page.fill("#grpMsgIn", "All sent"); await page.press("#grpMsgIn", "Control+Enter"); await page.waitForTimeout(1500);
    ok(await page.inputValue("#grpMsgIn") === "", "with nothing more typed the box is empty after sending");
    await done(page, "typing");
  },
  async name(b){
    // (no name kept on this device or on the server: the app asks for one before the first post)
    const page = await boot(b, {me: "u1", kind: "study", noName: true}); await open(page); await tab(page, "chat");
    await page.fill("#grpMsgIn", "Hi all"); await page.click("#grpPost button[type=submit]"); await page.waitForTimeout(400);
    ok(/What Should Classmates Call You/.test(await txt(page, "dialog[open]")), "the first post asks for a name");
    await page.keyboard.press("Escape"); await page.waitForTimeout(400);
    if (await page.locator("#askDlg[open]").count()) { await page.click("#askYes"); await page.waitForTimeout(300); }
    ok(await page.isEnabled("#grpPost button[type=submit]") && await page.inputValue("#grpMsgIn") === "Hi all", "closing that without a name leaves Post working, with the message still there");
    await page.evaluate(() => { window.__offline = true; }); await page.click("#grpPost button[type=submit]"); await page.waitForTimeout(400);
    ok(await page.isEnabled("#grpPost button[type=submit]"), "so does a name that couldn't be looked up");
    await page.evaluate(() => { window.__offline = false; });
    await page.click("#grpPost button[type=submit]"); await page.waitForTimeout(400); await page.fill("dialog[open] input[name=name]", "Connor"); await page.click("dialog[open] [data-submit]"); await page.waitForTimeout(500);
    ok(await page.evaluate(() => window.__DB.group_messages.map(m => m.body).join()) === "Hi all", "and with a name it posts, once");
    await done(page, "name");
  },
  async tasks(b){
    let page = await boot(b, {me: "u1", kind: "project", seed: true, pro: true}); await open(page); await tab(page, "tasks");
    const titles = () => page.evaluate(() => [...document.querySelectorAll("#grpPT .kb-card, #grpDetail .kb-card")].map(c => c.dataset.id).filter((x, i, a) => x && a.indexOf(x) === i).sort().join());
    const all = await titles();
    await act(page, "grp-pt-del", "s3"); await page.waitForTimeout(250);
    await page.evaluate(() => { window.__DB.group_tasks = window.__DB.group_tasks.filter(t => t.id !== "s3"); window.__fire("group_tasks", "DELETE"); }); await page.waitForTimeout(700);
    await yes(page); await page.waitForTimeout(500);
    ok(await titles() === all.split(",").filter(x => x !== "s3").join(), "deleting a task a teammate just deleted takes no other one off the list: " + await titles());
    // Split the Work when one can't be assigned
    await page.evaluate(() => { const t = window.__DB.group_tasks[0]; for (let i = 0; i < 3; i++) window.__DB.group_tasks.push(Object.assign({}, t, {id: "o" + i, title: "Open " + i, assignee_id: null, status: "todo", position: 50 + i})); }); await act(page, "grp-pt-retry"); await page.waitForTimeout(500);
    const openN = await page.evaluate(() => window.__DB.group_tasks.filter(t => !t.assignee_id && t.status !== "done").length);
    await act(page, "gx-split", "g1"); await page.waitForSelector('dialog[open] [data-act="gx-split-go"]');
    await page.evaluate(() => { window.__failAt = {update_group_task: 2}; }); await page.click('dialog[open] [data-act="gx-split-go"]'); await page.waitForTimeout(1200);
    const said = await toastTxt(page), post = await page.evaluate(() => (window.__DB.group_messages.slice(-1)[0] || {}).body || "");
    ok(said.includes(`Assigned ${openN - 1} of ${openN} tasks`) && post.includes(`${openN - 1} unassigned tasks`), `Split the Work counts only what was really assigned: "${said}" / "${post}"`);
    await page.evaluate(() => { window.__DB.group_messages = []; window.__failMsg = "Slow down"; window.__fail = "update_group_task"; });
    await act(page, "gx-split", "g1"); await page.waitForSelector('dialog[open] [data-act="gx-split-go"]'); await page.click('dialog[open] [data-act="gx-split-go"]'); await page.waitForTimeout(700);
    ok(/Slow down/.test(await toastTxt(page)) && await page.evaluate(() => window.__DB.group_messages.length) === 0, "when none could be, it says why and the group isn't told anything");
    // The ready-made plan, with a problem on the third task
    await page.context().close();
    page = await boot(b, {me: "u1", kind: "project", emptyList: true, pro: true}); await open(page);
    await act(page, "grp-pt-plan"); await page.waitForSelector("#bpAdd");
    const n = await page.locator("[data-bp]:checked").count();
    await page.evaluate(() => { window.__failAt = {add_group_task: 3}; }); await page.click("#bpAdd"); await page.waitForTimeout(700);
    ok(await page.locator("[data-bp]:checked").count() === n - 2, "a plan that stopped halfway keeps only the tasks not added yet ticked");
    await page.click("#bpAdd"); await page.waitForTimeout(900);
    const made = await page.evaluate(() => window.__DB.group_tasks.map(t => t.title));
    ok(made.length === n && new Set(made).size === n, `pressing Add again adds the rest, none twice (${made.length} of ${n})`);
    // The rubric, the same way
    await act(page, "gx-rubric", "g1"); await page.waitForSelector("dialog[open] [data-rb-text]"); await page.fill("dialog[open] [data-rb-text]", "- Introduction states the problem\n- At least five sources\n- Slides are short enough"); await page.waitForTimeout(200);
    await page.evaluate(() => { window.__failMsg = "Slow down"; window.__failAt = {add_group_task: 2}; }); await page.click("#gxRbGo"); await page.waitForTimeout(600);
    ok(/Slow down/.test(await toastTxt(page)) && await page.isEnabled("#gxRbGo") && await page.locator("[data-rb-i]:checked").count() === 2, "a rubric that stopped halfway says why and keeps the rest ticked");
    await page.click("#gxRbGo"); await page.waitForTimeout(700);
    ok(await page.evaluate(() => window.__DB.group_tasks.filter(t => /^Check: /.test(t.title)).length + "/" + window.__DB.group_task_lists.filter(l => l.title === "Rubric").length) === "3/1", "and pressing Add again finishes it in the same list");
    await done(page, "tasks");
  },
  // Your group tasks on the Task Board: a group you opened earlier is no longer listened to, so it's read again
  async board(b){
    const page = await boot(b, {me: "u1", kind: "project", seed: true}); await open(page); await tab(page, "tasks"); await nav(page, "board"); await page.waitForTimeout(700);
    const has = s => page.evaluate(s => document.querySelector("#view").innerText.includes(s), s);
    assert(await has("Write the methods section"));
    await page.evaluate(() => { const D = window.__DB; D.group_tasks = D.group_tasks.filter(t => t.id !== "s1").concat(Object.assign({}, D.group_tasks.find(t => t.id === "s2"), {id: "new1", title: "Brand new assigned task"})); });
    await page.evaluate(() => { const r = Date.now; Date.now = () => r() + 400000; document.dispatchEvent(new Event("visibilitychange")); window.dispatchEvent(new Event("focus")); });
    await nav(page, "groups"); await page.waitForTimeout(300); await nav(page, "board"); await page.waitForTimeout(1500);
    ok(!(await has("Write the methods section")) && await has("Brand new assigned task"), "the Task Board catches up on a group opened earlier: a deleted task goes, a new one of mine comes");
    await done(page, "board");
  },
  async weekly(b){
    const page = await boot(b, {me: "u1", kind: "study", items: [{id: "ev", user_id: "u1", author_name: "Connor", kind: "event", title: "Review night", data: {v: 1, type: "event", start: new Date(Date.now() + 864e5).toISOString(), mins: 60, where: "", notes: "", repeat: {weekly: true, until: ""}}}]});
    await open(page); await tab(page, "sessions");
    await act(page, "grp-event-edit", "ev"); await page.waitForSelector("#grpEvGo");
    ok(await page.locator("dialog[open] input[name=weekly]").count() === 0, "(without Pro, Every Week isn't offered)");
    await page.fill("dialog[open] input[name=where]", "Library 204"); await page.click("#grpEvGo"); await page.waitForTimeout(500);
    ok(await page.evaluate(() => { const d = window.__DB.group_items.find(i => i.id === "ev").data; return d.where === "Library 204" && !!d.repeat && d.repeat.weekly === true; }), "changing the place of a weekly session keeps it weekly after the group's Pro ended");
    await done(page, "weekly");
  },
  async quiz(b){
    const quiz = {id: "qz", user_id: "u1", author_name: "Connor", kind: "quiz", title: "Cells quiz", ref_id: "d:q", data: {v: 1, type: "quiz", quiz: {id: "q", title: "Cells quiz", questions: [{id: "a", type: "single", stem: "What makes ATP?", options: ["Mitochondria", "Nucleus"], correct: [0]}, {id: "b", type: "single", stem: "Where is DNA?", options: ["Nucleus", "Wall"], correct: [0]}]}}};
    let page = await boot(b, {me: "u2", kind: "study", pro: true, items: [quiz]}); await open(page); await tab(page, "sessions");
    const st = (i, reveal) => page.evaluate(([i, reveal]) => window.__cast("state", {item: "qz", title: "Cells quiz", i, n: 2, stem: "What makes ATP?", options: ["Mitochondria", "Nucleus"], reveal, correct: reveal ? [0] : null, counts: reveal ? [0, 1] : null, answered: 1, host: "Connor"}), [i, reveal]);
    await st(0, false); await page.click('#gxLive [data-act="gx-lq-ans"][data-id="1"]'); await st(0, true); await page.waitForTimeout(100);
    ok(/Not this time\.$/.test((await txt(page, "#gxLive")).trim()), "a wrong answer in a live quiz doesn't promise a review that isn't made: " + await txt(page, "#gxLive"));
    await page.evaluate(() => window.__cast("end", {})); await page.waitForTimeout(100);
    ok(await page.locator('#gxLive [data-act="gx-lq-ans"]').count() === 0, "when the host ends the quiz, everyone's question closes");
    await st(0, false); await page.waitForTimeout(100);
    ok(await page.locator('#gxLive [data-act="gx-lq-ans"].on').count() === 0, "and the next one starts with nothing chosen");
    await done(page, "quiz (answering)");
    page = await boot(b, {me: "u1", kind: "study", pro: true, items: [quiz]}); await open(page); await tab(page, "sessions");
    const ends = () => page.evaluate(() => window.__sent.filter(m => m.event === "end").length);
    await act(page, "gx-lq-go", "qz"); await page.waitForTimeout(200); await page.click('[data-act="gx-lq-stop"]'); ok(await ends() === 1, "End Quiz tells everyone");
    await act(page, "gx-lq-go", "qz"); await page.waitForTimeout(200); for (let i = 0; i < 4; i++) { await page.click('[data-act="gx-lq-next"]'); await page.waitForTimeout(60); }
    ok(await ends() === 2 && await page.locator('[data-act="gx-lq-next"]').count() === 0, "and so does Finish after the last question");
    await done(page, "quiz (hosting)");
  },
  async checkin(b){
    const page = await boot(b, {me: "u1", kind: "study", pro: true}); await open(page); await tab(page, "challenge");
    await page.evaluate(() => { const d = new Date(), z = n => String(n).padStart(2, "0"); window.__DB.group_checkins.push({group_id: "g1", user_id: "u1", day: `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`, plan: "Read", done: false, updated_at: new Date().toISOString()}); window.__fire("group_checkins", "INSERT"); }); await page.waitForTimeout(900);
    await page.evaluate(() => { window.__fail = "group_checkin"; window.__failMsg = "Couldn't save that"; }); await act(page, "grp-check-done"); await page.waitForTimeout(500);
    ok(/Couldn't save that/.test(await toastTxt(page)) && await txt(page, '[data-act="grp-check-done"]') === "Mark Done", "a check-in the server refused says so and isn't shown as done: " + await toastTxt(page));
    await done(page, "check-in");
  },
  // The clocks go back on November 7, 2027 in New York
  async clocks(b){
    const page = await boot(b, {me: "u1", kind: "study"}, {timezoneId: "America/New_York"}, p => p.addInitScript(() => {
      const D = Date, off = new D(2027, 10, 5, 9).getTime() - D.now(); window.Date = class extends D { constructor(...a){ if (a.length) super(...a); else super(D.now() + off); } static now(){ return D.now() + off; } }; }));
    await open(page); await tab(page, "sessions"); await page.click('#gxFind [data-act="gx-ft"]'); await page.waitForTimeout(300); await page.click('dialog[open] [data-act="gx-ft-mine"]'); await page.waitForSelector("#pfGrid");
    await page.click("#pfAuto"); await page.waitForTimeout(150);
    const days = await page.evaluate(() => Array.from({length: 7}, (_, d) => document.querySelectorAll(`#pfGrid [data-pf^="${d}:"][aria-pressed="true"]`).length));
    ok(days.slice(1).every(n => n === 14), "Fill In Automatically finds the free hours of the days after the clocks change: " + days.join());
    await page.click("#pfClear"); await page.click('#pfGrid [data-pf="2:10"]'); await page.click("#pfSave"); await page.waitForTimeout(500);
    const at = await page.evaluate(() => { const v = window.__DB.group_items.find(i => i.kind === "avail").data, out = []; for (let i = 0; i < v.hex.length * 4; i++) if (!((parseInt(v.hex[i >> 2], 16) >> (3 - (i & 3))) & 1)) out.push(new Date(v.from + i * 18e5).toString().slice(0, 21)); return out; });
    ok(at.join() === "Sun Nov 07 2027 10:00,Sun Nov 07 2027 10:30", "10 AM picked on that day is shared as 10 AM: " + at.join());
    await done(page, "clocks");
  }
};

(async () => {
  const browser = await chromium.launch({executablePath}), only = process.argv[2];
  try { for (const k of Object.keys(T)) if (!only || only.split(",").includes(k)) await T[k](browser); console.log(`\ngroups-details.e2e: ${checks} checks passed`); }
  finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
