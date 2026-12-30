// Browser checks for the study group and group project pages (1.15)
const path = require("path"), fs = require("fs"), assert = require("assert");
const file = path.resolve(__dirname, "..", "index.html");
const shots = path.resolve(process.argv[2] || path.join(__dirname, "..", "tests-out"));
fs.mkdirSync(shots, {recursive: true});
const {chromium, executablePath} = require("./pw");
let checks = 0; const ok = (c, m) => { checks++; assert(c, m); }; const eq = (a, b, m) => { checks++; assert.deepStrictEqual(a, b, m); };

function stubInit(opts){
  const me = {id: opts.me, email: opts.me + "@x.com"};
  const day = n => { const d = new Date(); d.setDate(d.getDate() + n); const z = x => String(x).padStart(2, "0"); return d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate()); };
  const mem = (g, u, role, name) => ({group_id: g, user_id: u, role, display_name: name, joined_at: "2026-01-0" + (u.slice(1))});
  const NAMES = {u1: "Connor", u2: "Sam", u3: "Jo"};
  const DB = {
    study_groups: [{id: "g1", name: "Bio Squad", course: "BIOL 201", owner_id: "u1", invite_code: "ABCD-EFGH", created_at: "2026-01-01", weekly_goal: 0, kind: "study", project_due: null},
      {id: "g2", name: "Poster Team", course: "BIOL 201", owner_id: "u1", invite_code: "XYZ-123", created_at: "2026-01-02", weekly_goal: 0, kind: "project", project_due: day(opts.due == null ? 10 : opts.due)}],
    group_members: ["g1", "g2"].flatMap(g => [mem(g, "u1", "owner", "Connor"), mem(g, "u2", "member", "Sam"), mem(g, "u3", "member", "Jo")]),
    group_items: [], group_messages: [], study_profiles: [{user_id: opts.me, display_name: NAMES[opts.me]}], shared_decks: [], group_blocks: [],
    group_quiz_scores: [], group_misses: [], group_rsvps: [], group_stats: [], group_checkins: [], group_reactions: [], group_task_lists: [], group_tasks: [], group_peer_ratings: []
  };
  let n = 0; const id = p => p + (++n), nowIso = () => new Date().toISOString();
  window.__DB = DB; window.__calls = []; window.__chans = [];
  const wait = v => new Promise(r => setTimeout(() => r(v), 15));
  const missing = t => (opts.missing || []).includes(t);
  const mk = t => {
    const st = {f: [], op: "select", payload: null, one: false, order: null};
    const run = () => {
      if (missing(t)) return wait({error: {code: "42P01", message: 'relation "public.' + t + '" does not exist'}});
      const rows = DB[t] || [], hit = rows.filter(r => st.f.every(f => f(r)));
      if (st.op === "insert") {
        if (t === "group_items" && !(opts.kinds || ["deck", "task", "quiz", "event", "qa", "answer", "link", "minutes", "role", "weak", "battle"]).includes([].concat(st.payload)[0].kind)) return wait({error: {code: "23514", message: 'new row violates check constraint "group_items_kind_check"'}});
        const add = [].concat(st.payload).map(r => Object.assign({id: id("r"), created_at: nowIso(), updated_at: nowIso(), user_id: me.id, author_name: NAMES[me.id]}, r));
        add.forEach(r => rows.push(r)); window.__calls.push(["insert", t, st.payload]); return wait({data: st.one ? add[0] : add});
      }
      if (st.op === "update") { hit.forEach(r => Object.assign(r, st.payload, {updated_at: nowIso()})); return wait({data: st.one ? hit[0] : hit}); }
      if (st.op === "delete") { DB[t] = rows.filter(r => !hit.includes(r)); return wait({data: null}); }
      const out = hit.slice(); if (st.order) out.sort((a, b) => (String(a[st.order[0]]) > String(b[st.order[0]]) ? 1 : -1) * (st.order[1] ? 1 : -1));
      return wait({data: st.one ? out[0] || null : out});
    };
    const api = {select() { return api; }, eq(c, v) { st.f.push(r => r[c] === v); return api; }, neq(c, v) { st.f.push(r => r[c] !== v); return api; }, in(c, v) { st.f.push(r => v.includes(r[c])); return api; },
      gte(c, v) { st.f.push(r => r[c] >= v); return api; }, order(c, o) { st.order = [c, !(o && o.ascending === false)]; return api; }, limit() { return api; },
      maybeSingle() { st.one = true; return run(); }, single() { st.one = true; return run(); }, insert(rows) { st.op = "insert"; st.payload = rows; return api; },
      update(p) { st.op = "update"; st.payload = p; return api; }, delete() { st.op = "delete"; return api; }, upsert(r) { st.op = "insert"; st.payload = r; return api; }, then(res, rej) { return run().then(res, rej); }};
    return api;
  };
  const E = m => ({error: {message: m}});
  const ownerOf = gid => DB.study_groups.some(g => g.id === gid && g.owner_id === me.id);
  const rpc = {
    group_pro_status(a) { return {data: (a.p_groups || []).map(g => ({group_id: g, active: !opts.free, by_user: "u1", by_owner: true}))}; },
    set_my_face(a) { DB.group_members.filter(m => m.user_id === me.id).forEach(m => { m.face = a.p_face; }); return {data: null}; },
    set_my_face_wear(a) { DB.group_members.filter(m => m.user_id === me.id).forEach(m => { m.face = a.p_face; m.face_wear = a.p_wear; }); return {data: null}; },
    group_quiz_board(a) { return {data: DB.group_quiz_scores.filter(r => r.group_id === a.p_group).map(r => { const see = (r.shown || "name") === "name" || r.user_id === me.id;
      return {item_id: r.item_id, user_id: see ? r.user_id : null, best_correct: r.best_correct, best_total: r.best_total, last_correct: see ? r.last_correct : null, last_total: see ? r.last_total : null, attempts: see ? r.attempts : null, shown: r.shown || "name"}; })}; },
    submit_quiz_score(a) { const it = DB.group_items.find(i => i.id === a.p_item); let r = DB.group_quiz_scores.find(x => x.item_id === a.p_item && x.user_id === me.id);
      if (!r) { r = {item_id: a.p_item, group_id: it.group_id, user_id: me.id, best_correct: a.p_correct, best_total: a.p_total, attempts: 0, shown: a.p_shown || "name"}; DB.group_quiz_scores.push(r); }
      else if (a.p_correct * r.best_total > r.best_correct * a.p_total) Object.assign(r, {best_correct: a.p_correct, best_total: a.p_total});
      Object.assign(r, {last_correct: a.p_correct, last_total: a.p_total, attempts: r.attempts + 1}); if (a.p_shown) r.shown = a.p_shown; return {data: null}; },
    set_quiz_score_shown(a) { if (a.p_shown === "none") DB.group_quiz_scores = DB.group_quiz_scores.filter(x => !(x.item_id === a.p_item && x.user_id === me.id));
      else DB.group_quiz_scores.filter(x => x.item_id === a.p_item && x.user_id === me.id).forEach(x => { x.shown = a.p_shown; }); return {data: null}; },
    group_preview(a) { const g = DB.study_groups.find(x => x.invite_code === a.p_code); return {data: g ? [{id: g.id, name: g.name, course: g.course, member_count: 3, is_member: !sessionStorage.getItem("__guest"), owner_name: "Connor", kind: g.kind}] : []}; },
    create_task_list(a) { const r = {id: id("L"), group_id: a.p_group, title: String(a.p_title).trim(), course_code: a.p_course || "", created_by: me.id, created_at: nowIso(), archived: false}; DB.group_task_lists.push(r); return {data: r}; },
    add_group_task(a) { const l = DB.group_task_lists.find(x => x.id === a.p_list); if (!l) return E("That list isn't in one of your groups");
      const r = {id: id("T"), list_id: l.id, group_id: l.group_id, title: String(a.p_title).trim(), notes: a.p_notes || "", status: "todo", assignee_id: a.p_assignee || null, due_at: a.p_due || null, priority: a.p_priority || null,
        position: Math.max(0, ...DB.group_tasks.filter(x => x.list_id === l.id).map(x => x.position)) + 1, created_by: me.id, created_at: nowIso(), updated_by: me.id, updated_at: nowIso(), completed_at: null, completed_by: null, deleted: false};
      DB.group_tasks.push(r); return {data: r}; },
    update_group_task(a) { const t = DB.group_tasks.find(x => x.id === a.p_task && !x.deleted); if (!t) return E("That task isn't in one of your groups"); Object.assign(t, a.p_patch);
      if (a.p_patch.status === "done") { t.completed_at = nowIso(); t.completed_by = me.id; } else if ("status" in a.p_patch) { t.completed_at = null; t.completed_by = null; } t.updated_by = me.id; t.updated_at = nowIso(); return {data: t}; },
    set_member_color(a) { const m = DB.group_members.find(x => x.group_id === a.p_group && x.user_id === me.id); if (!m) return E("You're not in that group"); m.color = a.p_color ? String(a.p_color).toUpperCase() : null; return {data: m.color}; },
    create_group(a) { const g = {id: "gnew" + (++n), name: a.p_name, course: a.p_course || "", owner_id: me.id, invite_code: "NEW-" + n, created_at: nowIso(), weekly_goal: 0, kind: "study", project_due: null}; DB.study_groups.push(g); DB.group_members.push(mem(g.id, me.id, "owner", NAMES[me.id])); return {data: g.id}; },
    set_group_kind(a) { const g = DB.study_groups.find(x => x.id === a.p_group); if (!g || g.owner_id !== me.id) return E("Only the owner can do that"); g.kind = a.p_kind; g.project_due = a.p_kind === "project" ? a.p_due : null; return {data: null}; },
    report_misses(a) { DB.group_misses = DB.group_misses.filter(r => !(r.group_id === a.p_group && r.user_id === me.id));
      a.p_rows.forEach(r => { if (DB.group_items.some(i => i.id === r.item && i.group_id === a.p_group)) DB.group_misses.push({group_id: a.p_group, item_id: r.item, mkey: r.k, user_id: me.id, misses: r.m, tries: r.t}); }); return {data: null}; },
    forget_misses(a) { DB.group_misses = DB.group_misses.filter(r => !(r.group_id === a.p_group && r.user_id === me.id)); return {data: null}; },
    top_misses(a) { const rows = DB.group_misses.filter(r => r.group_id === a.p_group); if (new Set(rows.map(r => r.user_id)).size < 3) return {data: []};
      const by = {}; rows.forEach(r => { const k = r.item_id + "|" + r.mkey; (by[k] = by[k] || []).push(r); });
      return {data: Object.values(by).map(g => ({item_id: g[0].item_id, mkey: g[0].mkey, members_missed: g.filter(r => r.misses > 0).length, total_misses: g.reduce((x, r) => x + r.misses, 0), members_tried: g.length})).filter(r => r.members_missed >= 2).sort((a, b) => b.members_missed - a.members_missed)}; },
    submit_peer(a) { if (a.p_to === me.id) return E("You can only rate someone else in the group"); if (a.p_score < 1 || a.p_score > 5) return E("Pick a score from 1 to 5");
      const ex = DB.group_peer_ratings.find(r => r.group_id === a.p_group && r.from_user === me.id && r.to_user === a.p_to);
      if (ex) Object.assign(ex, {score: a.p_score, note: a.p_note}); else DB.group_peer_ratings.push({group_id: a.p_group, from_user: me.id, to_user: a.p_to, score: a.p_score, note: a.p_note, updated_at: nowIso()}); return {data: null}; },
    peer_summary(a) { if (!ownerOf(a.p_group)) return E("Only the owner can see the summary"); const by = {};
      DB.group_peer_ratings.filter(r => r.group_id === a.p_group).forEach(r => { (by[r.to_user] = by[r.to_user] || []).push(r.score); });
      return {data: Object.keys(by).map(k => ({to_user: k, raters: by[k].length, avg_score: Math.round(by[k].reduce((x, y) => x + y, 0) / by[k].length * 10) / 10}))}; }
  };
  const client = {
    from: mk,
    rpc: (name, a) => { window.__calls.push(["rpc", name, a]);
      if (missing("group_peer_ratings") && /peer/.test(name)) return wait({error: {code: "PGRST202", message: "Could not find the function public." + name + " in the schema cache"}});
      return wait(rpc[name] ? rpc[name](a) : {data: null}); },
    channel: name => { const c = {name, h: [], on(type, cfg, cb) { c.h.push({cfg, cb}); return c; }, subscribe() { return c; }}; window.__chans.push(c); return c; },
    removeChannel(c) { c.gone = true; }
  };
  window.__sbGroupsStub = {user: me, client};
  window.__fire = table => { window.__chans.filter(c => !c.gone).forEach(c => c.h.forEach(h => { if (h.cfg.table === table) h.cb({eventType: "UPDATE", new: {}, old: {}}); })); };
  window.__day = day;
  try { localStorage.setItem("sb:grpName:" + me.id, NAMES[me.id]); } catch(e) {}
  { const now = nowIso();
    DB.group_items.push({id: "dk1", group_id: "g1", user_id: "u2", author_name: "Sam", kind: "deck", ref_id: "x", title: "Group deck", data: {cards: [{id: "s1", front: "Mitochondria", back: "Powerhouse of the cell"}, {id: "s2", front: "Ribosome", back: "Makes protein"}], quizzes: []}, created_at: now, updated_at: now},
      {id: "qz1", group_id: "g1", user_id: "u2", author_name: "Sam", kind: "quiz", ref_id: "d:q", title: "Cell quiz", data: {quiz: {id: "qid", questions: [{id: "qq1", type: "single", stem: "Which organelle makes ATP?", options: ["Nucleus", "Mitochondria"], correct: [1]}]}}, created_at: now, updated_at: now}); }
  if (opts.seed) { try { localStorage.setItem("coursework:v2", JSON.stringify(opts.seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studyboard:tour", "done"); } catch(e) {} }
}

const SEED = {v: 2, courses: [{id: "c1", name: "Biology", code: "BIOL 201", color: "#3B6FE0"}], settings: {capacity: 15, dailyHours: 3}, updated: 1, tasks: [], notes: [],
  decks: [{id: "d1", name: "Cells", courseId: "c1", created: 1, cards: [
    {id: "k1", front: "Mitochondria", back: "Powerhouse of the cell", box: 1, due: "", seen: 3, right: 0, wrong: 3},
    {id: "k2", front: "Ribosome", back: "Makes protein", box: 1, due: "", seen: 2, right: 0, wrong: 2},
    {id: "k3", front: "Nucleus", back: "Holds DNA", box: 4, due: "", seen: 4, right: 4, wrong: 0}]},
  {id: "cp1", name: "Group deck", courseId: "c1", created: 2, sharedFrom: {g: "g1", i: "dk1", v: "2026-01-01T00:00:00Z", by: "Sam", n: "Bio Squad"}, cards: [
    {id: "l1", sid: "s1", front: "Mitochondria", back: "Powerhouse of the cell", box: 1, due: "", seen: 3, right: 0, wrong: 3},
    {id: "l2", sid: "s2", front: "Ribosome", back: "Makes protein", box: 3, due: "", seen: 2, right: 2, wrong: 0}]},
  {id: "cp2", name: "Group quiz", courseId: "c1", created: 3, sharedFrom: {g: "g1", i: "qz1", v: "2026-01-01T00:00:00Z", by: "Sam", n: "Bio Squad", q: 1}, cards: [], aiQuizzes: [
    {id: "lq", sid: "qid", title: "Cell quiz", questions: [{id: "qq1", type: "single", stem: "Which organelle makes ATP?", options: ["Nucleus", "Mitochondria"], correct: [1], rationale: "x", optionNotes: ["", ""], tries: 2, miss: 2}]}]}]};

async function boot(browser, w, opts){
  const ctx = await browser.newContext({viewport: {width: w, height: w < 600 ? 844 : 900}});
  const page = await ctx.newPage(), errs = [];
  page.on("pageerror", e => errs.push("pageerror: " + e.message));
  page.on("console", c => { if (c.type() === "error" && !/net::ERR|CORS|Failed to load resource|supabase-js/.test(c.text())) errs.push("console: " + c.text().slice(0, 200)); });
  await page.addInitScript(stubInit, Object.assign({seed: SEED}, opts));
  await page.addInitScript(() => { try { window.__SB_TEST = true; window.__SB_ADULT = true; localStorage.setItem("studyboard:aiKeys", JSON.stringify({gemini: "AIzaTESTTESTTESTTESTTESTTEST12345"})); localStorage.setItem("studyboard:aiConsent", JSON.stringify({gemini: {v: 1, at: 1}})); } catch (e) {} });
  await ctx.route(/generativelanguage\.googleapis\.com/, route => route.fulfill({status: 200, contentType: "application/json",
    body: JSON.stringify({candidates: [{content: {parts: [{text: JSON.stringify(ctx.aiReply || {tasks: []})}]}, finishReason: "STOP"}]})}));
  await page.goto("file://" + file); await page.waitForTimeout(1500);
  return {ctx, page, errs};
}
const act = (page, a) => page.evaluate(a => { const b = document.createElement("button"); b.dataset.act = a; document.body.appendChild(b); b.click(); b.remove(); }, a);
async function openGroup(page, gid){
  await act(page, "grp-page"); await page.waitForSelector(`[data-act="grp-open"][data-id="${gid}"]`); await page.click(`[data-act="grp-open"][data-id="${gid}"]`);
  await page.waitForSelector("#grpDetail"); await page.waitForTimeout(700);
}
const tab = async (page, t) => { await page.click(`[data-act="grp-tab"][data-t="${t}"]`); await page.waitForTimeout(80); };
const tabs = page => page.$$eval(".grp-tabs [role=tab]", e => e.map(x => x.innerText.trim()));
const txt = (page, sel) => page.evaluate(sel => { const e = document.querySelector(sel); return e ? e.innerText.replace(/\s+/g, " ") : ""; }, sel);
const noOverflow = async (page, label) => ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), "no horizontal overflow: " + label);
const sheet = (page, sel) => page.waitForSelector("dialog[open] " + sel);

// Sharing a quiz score
async function quizShare(browser){
  let {ctx, page, errs} = await boot(browser, 1280, {me: "u1"});
  await openGroup(page, "g1");
  await page.evaluate(() => window.__DB.group_quiz_scores.push({item_id: "qz1", group_id: "g1", user_id: "u2", best_correct: 9, best_total: 10, last_correct: 9, last_total: 10, attempts: 1, shown: "anon"}, {item_id: "qz1", group_id: "g1", user_id: "u3", best_correct: 6, best_total: 10, last_correct: 6, last_total: 10, attempts: 2, shown: "name"}));
  await page.evaluate(() => window.__fire("group_quiz_scores")); await page.waitForTimeout(400);
  await page.evaluate(() => window.__sbFire("ai-quiz-done", {deckId: "cp2", quizId: "lq", right: 1, total: 2, partial: false}));
  await sheet(page, "[data-gq]");
  ok(/Share Your Score/.test(await txt(page, "dialog[open]")) && await page.locator("dialog[open] [data-gq]").count() === 3, "a finished group quiz asks how to share the score");
  ok(!(await page.evaluate(() => window.__calls.some(c => c[1] === "submit_quiz_score"))), "nothing is posted before choosing");
  await page.click('dialog[open] [data-gq="anon"]'); await page.waitForTimeout(500);
  ok(await page.evaluate(() => window.__DB.group_quiz_scores.some(r => r.user_id === "u1" && r.shown === "anon")), "Share Anonymously posts it as anonymous");
  await page.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "grp-quiz-scores"; b.dataset.id = "qz1"; document.body.appendChild(b); b.click(); b.remove(); });
  await sheet(page, ".grp-lb.scores");
  const t1 = await txt(page, "dialog[open]");
  ok(/Anonymous 9\/10/.test(t1) && /Sam No score shared/.test(t1) && /Jo 2 attempts/.test(t1), "the scoreboard shows another member's anonymous score without their name: " + t1);
  ok(/anonymous to others/.test(t1) && /2 anonymously/.test(t1), "your own anonymous score is marked, and the count says how many are anonymous");
  await page.screenshot({path: shots + "/gk-quiz-scores-anon.png"});
  await page.click('dialog[open] [data-act="grp-score-shown"][data-v="name"]'); await page.waitForTimeout(500);
  ok(await page.evaluate(() => window.__DB.group_quiz_scores.find(r => r.user_id === "u1").shown === "name"), "Show My Name switches it");
  await page.click('dialog[open] [data-act="grp-score-shown"][data-v="none"]'); await sheet(page, "[data-submit]"); await page.click("dialog[open] [data-submit]"); await page.waitForTimeout(600);
  ok(await page.evaluate(() => !window.__DB.group_quiz_scores.some(r => r.user_id === "u1")), "Remove My Score takes it off the server");
  await page.keyboard.press("Escape"); await page.waitForTimeout(300);
  await page.evaluate(() => window.__sbFire("ai-quiz-done", {deckId: "cp2", quizId: "lq", right: 2, total: 2, partial: false})); await page.waitForTimeout(600);
  ok(!(await page.$("dialog[open] [data-gq]")) && await page.evaluate(() => !window.__DB.group_quiz_scores.some(r => r.user_id === "u1")), "after removing, retakes stay private without asking");
  await page.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "grp-quiz-scores"; b.dataset.id = "qz1"; document.body.appendChild(b); b.click(); b.remove(); });
  await sheet(page, '[data-act="grp-score-shown"][data-v="anon"]');
  ok(/Kept private: 2\/2/.test(await txt(page, "dialog[open]")), "Scores shows the private best");
  await page.click('dialog[open] [data-act="grp-score-shown"][data-v="anon"]'); await page.waitForTimeout(500);
  ok(await page.evaluate(() => { const r = window.__DB.group_quiz_scores.find(r => r.user_id === "u1"); return r && r.shown === "anon" && r.best_correct === 2; }), "a private score can be shared later");
  await page.evaluate(() => { window.__DB.group_quiz_scores = window.__DB.group_quiz_scores.filter(r => r.user_id !== "u1"); Object.keys(localStorage).filter(k => k.startsWith("studyboard:gqshare:")).forEach(k => localStorage.removeItem(k)); window.__fire("group_quiz_scores"); });
  await page.keyboard.press("Escape"); await page.waitForTimeout(900);
  await page.evaluate(() => window.__sbFire("ai-quiz-done", {deckId: "cp2", quizId: "lq", right: 1, total: 2, partial: false})); await sheet(page, '[data-gq="private"]');
  await page.click('dialog[open] [data-gq="private"]'); await page.waitForTimeout(400);
  ok(await page.evaluate(() => !window.__DB.group_quiz_scores.some(r => r.user_id === "u1")), "Keep It Private posts nothing");
  ok(errs.length === 0, "quiz share: no page errors " + errs.join(" | ")); await ctx.close();

  ({ctx, page, errs} = await boot(browser, 1280, {me: "u1"}));
  await act(page, "grp-page"); await page.waitForSelector("[data-grp-list]", {state: "attached"});
  for (const [typed, want] of [["ABCD-EFGH", "ABCD-EFGH"], ["abcdefgh", "ABCD-EFGH"], ["Join my study group: ABCD-EFGH !", "ABCD-EFGH"], ["https://studyboardapp.com/?group=ABCD-EFGH", "ABCD-EFGH"], ["k7p4qd9x", "K7P4-QD9X"]]) {
    await act(page, "grp-code"); await sheet(page, ".grp-code-in");
    await page.focus("dialog[open] .grp-code-in");
    await page.keyboard.insertText(typed);
    await page.waitForTimeout(100);
    await page.click("dialog[open] #grpCodeGo"); await page.waitForTimeout(500);
    const asked = await page.evaluate(() => (window.__calls.filter(c => c[1] === "group_preview" || c[1] === "get_shared_deck").pop() || [])[2]);
    ok(asked && (asked.p_code === want), `"${typed}" is looked up as ${want} (got ${JSON.stringify(asked)})`);
    await page.keyboard.press("Escape"); await page.waitForTimeout(250);
  }
  await act(page, "grp-code"); await sheet(page, ".grp-code-in"); await page.focus("dialog[open] .grp-code-in");
  await page.keyboard.type("abcdefghjk"); eq(await page.inputValue("dialog[open] .grp-code-in"), "ABCD-EFGH", "typing formats the code as XXXX-XXXX and stops at 8 characters");
  await page.fill("dialog[open] .grp-code-in", ""); await page.keyboard.type("abcdef");
  const before = await page.evaluate(() => window.__calls.length); await page.click("dialog[open] #grpCodeGo"); await page.waitForTimeout(300);
  ok(/8 letters and numbers/.test(await txt(page, "#grpCodeMsg")) && await page.evaluate(n => !window.__calls.slice(n).some(c => c[1] === "group_preview"), before), "a 6-character code is turned down without a lookup");
  ok(errs.length === 0, "codes: no page errors " + errs.join(" | ")); await ctx.close();

  ({ctx, page, errs} = await boot(browser, 1280, {me: "u1"}));
  await page.evaluate(() => { window.__DB.group_members.forEach(m => { m.face = m.user_id === "u2" ? "sakura-shiba" : null; }); });
  await openGroup(page, "g1"); await tab(page, "members"); await page.waitForTimeout(400);
  const faces = await page.evaluate(() => [...document.querySelectorAll(".grp-members li")].map(li => ({t: li.innerText.replace(/\s+/g, " "), comp: !!li.querySelector(".grp-av.is-comp svg")})));
  ok(faces.some(f => /Sam/.test(f.t) && f.comp) && faces.some(f => /Jo/.test(f.t) && !f.comp), "another member's companion shows as their picture (and initials when they have none): " + JSON.stringify(faces));
  // what a member's companion wears shows on their picture: on a drawn companion, and on one whose art isn't here (shown as its picture)
  const own = await page.evaluate(() => SBCOMP.current());
  for (const face of [own, "sakura-shiba"]) {
    await page.evaluate(f => { window.__DB.group_members.forEach(m => { if (m.user_id === "u2") { m.face = f; m.face_wear = "hat:#E5484D:dots,scarf:#4CB782,constructor,nope:\"><img src=x>"; } }); }, face);
    await act(page, "grp-page"); await openGroup(page, "g1"); await tab(page, "members"); await page.waitForTimeout(400);
    const w = await page.evaluate(() => { const li = [...document.querySelectorAll(".grp-members li")].find(x => /Sam/.test(x.innerText)), h = li.querySelector(".grp-av svg"), st = s => { const e = h.querySelector(s); return e ? e.getAttribute("style") || "" : null; };
      return {still: h.classList.contains("cp-stub"), hat: st(".cp-acc-hat"), scarf: st(".cp-acc-scarf"), dots: !!h.querySelector('pattern[id*="hat-dots"]'), n: new Set([...h.querySelectorAll(".cp-acc")].map(e => e.getAttribute("class"))).size, bad: !!li.querySelector(".grp-av img")}; });
    ok(/#E5484D/.test(w.hat) && /#4CB782/.test(w.scarf) && w.dots && w.n === 2 && !w.bad && w.still === (face !== own), `a member's hat and scarf show on their ${face}, in their colours and pattern, and nothing unknown is drawn: ` + JSON.stringify(w));
    await page.screenshot({path: shots + `/gk-member-wear-${face}.png`});
  }
  // the same companion as yours isn't given your accessories
  await page.evaluate(f => { window.__DB.group_members.forEach(m => { if (m.user_id === "u2") { m.face = f; m.face_wear = null; } }); const st = window.__sbApp.state; st.settings = Object.assign({}, st.settings, {sc: {own: {hat: 0}}, comp: Object.assign({}, st.settings.comp, {wear: {[f]: ["hat"]}})}); }, own);
  await act(page, "grp-page"); await openGroup(page, "g1"); await tab(page, "members"); await page.waitForTimeout(400);
  ok(await page.evaluate(() => { const li = [...document.querySelectorAll(".grp-members li")].find(x => /Sam/.test(x.innerText)); return SBCOMP.wearCode() === "hat" && !!li.querySelector(".grp-av svg") && !li.querySelector(".grp-av .cp-acc"); }), "a member with the same companion as you doesn't show your accessories");
  await page.evaluate(() => window.__DB.group_messages.push({id: "m1", group_id: "g1", user_id: "u2", author_name: "Sam", body: "Hi!", created_at: new Date().toISOString()}, {id: "m2", group_id: "g1", user_id: "u1", author_name: "Connor", body: "Hey Sam", created_at: new Date().toISOString()}));
  await page.evaluate(() => window.__fire("group_messages")); await tab(page, "chat"); await page.waitForTimeout(600);
  ok(await page.evaluate(() => { const m = [...document.querySelectorAll("#grpDetail .grp-msg")]; return m.length >= 1 && m.every(x => x.classList.contains("mc-row") && getComputedStyle(x).borderLeftWidth === "4px"); }), "chat messages have the curved edge in the writer's colour");
  await page.screenshot({path: shots + "/gk-chat-colours.png"});
  const gcol = () => page.evaluate(() => getComputedStyle(document.querySelector("#grpDetail")).getPropertyValue("--c").trim().toUpperCase());
  await page.evaluate(() => { const g = window.__DB.study_groups.find(x => x.id === "g1"); g.course = "biol-201 Intro Biology"; g.color = "#8E4EC6"; });
  await act(page, "grp-page"); await openGroup(page, "g1");
  ok(await gcol() === "#3B6FE0", "a group whose course matches one of yours (biol-201 = BIOL 201) shows in your course's colour: " + await gcol());
  await page.evaluate(() => { const g = window.__DB.study_groups.find(x => x.id === "g1"); g.course = "CHEM 110"; });
  await act(page, "grp-page"); await openGroup(page, "g1");
  ok(await gcol() === "#8E4EC6", "with no matching course, the owner's colour: " + await gcol());
  // the invite says who's inviting, what the group is and why to join, with the code (and the link, when there is one)
  await page.evaluate(() => { window.__shared = null; navigator.share = d => { window.__shared = d; return Promise.resolve(); }; });
  await page.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "grp-invite"; b.dataset.id = "g1"; document.body.appendChild(b); b.click(); b.remove(); });
  await sheet(page, "#grpInvSend"); await page.click("#grpInvSend"); await page.waitForTimeout(200);
  const inv = await page.evaluate(() => window.__shared);
  ok(inv && /^Connor invited you to Bio Squad, a study group for CHEM 110 on Studyboard\. We share flashcards and quizzes and keep each other on track\. Join free/.test(inv.text) && /ABCD-EFGH/.test(inv.text), "the invite says who, what and why, with the code: " + (inv && inv.text));
  await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
  await page.evaluate(() => document.querySelector('[data-act="grp-edit"]').click()); await sheet(page, ".gc-grid");
  ok(await page.getAttribute('dialog .gc-grid [data-gc="#8E4EC6"]', "aria-pressed") === "true", "Edit Group starts on the saved colour");
  ok(await page.isVisible("dialog .gc-free") && !(await page.isVisible("dialog .gc-auto")), "with a course you don't have, the owner picks any colour");
  await page.click('dialog .gc-grid [data-gc="#30A46C"]'); await page.click("dialog #grpSave"); await page.waitForTimeout(600);
  ok(await page.evaluate(() => window.__DB.study_groups.find(x => x.id === "g1").color) === "#30A46C", "the owner's new colour is saved");
  await page.evaluate(() => document.querySelector('[data-act="grp-edit"]').click()); await sheet(page, ".gc-grid");
  await page.fill('dialog input[name="course"]', "BIOL201"); await page.waitForTimeout(100);
  ok(!(await page.isVisible("dialog .gc-free")) && /Matches your BIOL 201/.test(await txt(page, "dialog .gc-auto")) && await page.inputValue('dialog input[name="gcolor"]') === "#3B6FE0", "with one of your courses, the group colour is that course's colour: " + await txt(page, "dialog .gc-auto"));
  await page.click("dialog #grpSave"); await page.waitForTimeout(600);
  ok(await page.evaluate(() => window.__DB.study_groups.find(x => x.id === "g1").color) === "#3B6FE0", "and it's saved, so members without the course see it too");
  ok(await page.evaluate(() => ![...document.querySelectorAll("#grpSessions li")].some(li => li.classList.contains("mc-row"))), "study sessions get no colour edge");
  await page.waitForFunction(() => window.__DB.group_members.some(m => m.user_id === "u1" && m.face), null, {timeout: 8000}).catch(() => {});
  const sent = await page.evaluate(() => ({cur: window.SBCOMP && SBCOMP.current(), faces: window.__DB.group_members.filter(m => m.user_id === "u1").map(m => m.face)}));
  ok(sent.cur && sent.faces.length && sent.faces.every(f => f === sent.cur), "opening a group shares your companion with every group you're in: " + JSON.stringify(sent));
  // and what it wears goes with it, changes included, without opening the group again
  await page.evaluate(() => { SBCOMP.wearCode = () => "hat:#E5484D"; dispatchEvent(new CustomEvent("sb:companion")); });
  await page.waitForFunction(() => window.__DB.group_members.filter(m => m.user_id === "u1").every(m => m.face_wear === "hat:#E5484D"), null, {timeout: 9000}).catch(() => {});
  ok(await page.evaluate(() => { const a = window.__DB.group_members.filter(m => m.user_id === "u1"); return a.length > 0 && a.every(m => m.face_wear === "hat:#E5484D" && m.face === SBCOMP.current()); }), "changing its accessories shares them with every group you're in");
  ok(await page.evaluate(() => [...document.querySelectorAll(".grp-members li")].every(li => !li.classList.contains("mc-row")) && !!document.querySelector(".grp-members .grp-av.is-comp")), "the members list shows the coloured ring only, no stripe");
  ok(!(await page.$('[data-act="grp-nudge"]')) && !/Resource Hero|Nudge/.test(await txt(page, "#grpDetail")), "no Nudge button and no Resource Hero badge");
  await page.screenshot({path: shots + "/gk-member-companions.png"});
  ok(errs.length === 0, "companions: no page errors " + errs.join(" | ")); await ctx.close();
}

async function studyGroup(browser, w){
  const tag = "study " + w + "px", {ctx, page, errs} = await boot(browser, w, {me: "u1"});
  await openGroup(page, "g1");
  eq(await tabs(page), ["Study", "Chat", "Sessions", "Challenge", "Shared", "Members"], tag + " tabs");
  ok(/study group/i.test(await txt(page, "#grpHead")) && await page.$("#grpHead.k-study") !== null, tag + " header says Study Group");
  ok(await page.$("#grpOverview") === null || (await page.$eval("#grpOverview", e => e.children.length)) === 0, tag + " no project overview in a study group");
  ok(await page.isVisible("#grpDecks") && await page.isVisible("#grpQuizzes") && await page.isVisible("#grpWeak") && await page.isVisible("#grpQA"), tag + " Study tab holds decks, quizzes, weak spots and Q&A");
  ok(!(await page.isVisible("#grpChallenge")) && !(await page.isVisible("#grpSessions")), tag + " challenge and sessions are on their own tabs");
  ok(/Stuck on something/.test(await txt(page, "#grpQA")), tag + " Q&A empty state");
  await page.click('[data-act="grp-q-new"]'); await sheet(page, 'input[name="title"]');
  await page.fill('dialog input[name="title"]', "Why does the Krebs cycle need oxygen?"); await page.fill('dialog textarea[name="body"]', "I thought it never touches O2.");
  await page.click("dialog [data-submit]"); await page.waitForTimeout(300);
  ok(/Krebs cycle/.test(await txt(page, "#grpQA")) && /0 answers/.test(await txt(page, "#grpQA")), tag + " question appears");
  ok(await page.evaluate(() => window.__DB.group_items.some(i => i.kind === "qa" && i.data.body && i.data.solved === false)), tag + " question saved with its details");
  await page.evaluate(() => { const q = window.__DB.group_items.find(i => i.kind === "qa"); window.__DB.group_items.push({id: "a-sam", group_id: "g1", user_id: "u2", author_name: "Sam", kind: "answer", ref_id: q.id, title: "NADH needs it", data: {v: 1, body: "NADH is re-oxidised by the electron transport chain, which needs O2."}, created_at: new Date().toISOString(), updated_at: new Date().toISOString()}); window.__fire("group_items"); });
  await page.waitForTimeout(900);
  ok(/1 answer/.test(await txt(page, "#grpQA")), tag + " a teammate's answer arrives live");
  await page.click('#grpQA [data-act="grp-q-open"]'); await sheet(page, "#gkThread");
  ok(/NADH is re-oxidised/.test(await txt(page, "#gkThread")), tag + " thread shows the answer");
  await page.fill("#gkAnswerIn", "Same question here!"); await page.press("#gkAnswerIn", "Control+Enter").catch(() => {}); await page.click('#gkAnswer button[type="submit"]'); await page.waitForTimeout(300);
  ok(/2 Answers/.test(await txt(page, "#gkThread")), tag + " I can answer too");
  await page.click('[data-act="grp-q-best"][data-a="a-sam"]'); await page.waitForTimeout(250);
  ok(/Best answer/.test(await txt(page, "#gkThread")) && /Solved/.test(await txt(page, "#gkThread")), tag + " best answer marks it solved");
  ok(await page.evaluate(() => { const q = window.__DB.group_items.find(i => i.kind === "qa"); return q.data.solved === true && q.data.best === "a-sam"; }), tag + " saved");
  eq(await page.$$eval("#gkThread .grp-item .grp-item-main span:first-child", e => e[0].innerText.slice(0, 19)), "NADH is re-oxidised", tag + " best answer is listed first");
  await page.screenshot({path: path.join(shots, `gk-study-${w}-thread.png`)});
  await page.keyboard.press("Escape"); await page.waitForTimeout(100);
  ok(/Solved/.test(await txt(page, "#grpQA")), tag + " list shows Solved");
  ok(/Share a deck or a quiz|Share your results/.test(await txt(page, "#grpWeak")) && /Anonymous/.test(await txt(page, "#grpWeak")), tag + " Most Missed explains it is anonymous");
  await page.click('[data-act="grp-weak-on"]'); await page.waitForSelector("dialog[open] .btn.primary, dialog[open] button.danger"); await page.screenshot({path: path.join(shots, `gk-study-${w}-misses-consent.png`)});
  await page.locator("dialog[open] button").filter({hasText: "Share Anonymously"}).click(); await page.waitForTimeout(800);
  const sent = await page.evaluate(() => window.__calls.filter(c => c[1] === "report_misses").map(c => c[2]));
  ok(sent.length >= 1 && sent[0].p_rows.length === 3 && sent[0].p_rows.some(r => r.k === "c:s1" && r.m === 3 && r.t === 3) && sent[0].p_rows.some(r => r.k === "q:qq1" && r.m === 2 && r.t === 2), tag + " my totals per shared card and question were sent: " + JSON.stringify(sent[0] && sent[0].p_rows));
  ok(!/Connor|u1|front|back|stem|Mitochondria/.test(JSON.stringify(sent[0].p_rows)), tag + " the report holds no name and no card text");
  ok(/at least 3 members|once 3 members/.test(await txt(page, "#grpWeak")), tag + " nothing is shown until 3 members take part: " + await txt(page, "#grpWeak"));
  await page.evaluate(() => { const D = window.__DB; ["u2", "u3"].forEach((u, i) => D.group_misses.push({group_id: "g1", item_id: "dk1", mkey: "c:s1", user_id: u, misses: 2 + i, tries: 3}, {group_id: "g1", item_id: "qz1", mkey: "q:qq1", user_id: u, misses: 1, tries: 2}, {group_id: "g1", item_id: "dk1", mkey: "c:s2", user_id: u, misses: i, tries: 3})); window.__fire("group_items"); });
  await page.waitForTimeout(1200);
  const mm = await txt(page, "#grpWeak");
  ok(/card\s+Mitochondria/i.test(mm) && /3 of 3 members miss this/.test(mm) && /question\s+Which organelle makes ATP\?/i.test(mm) && /Answer: Powerhouse of the cell/.test(mm) && /Answer: Mitochondria/.test(mm), tag + " the most-missed card and quiz question are listed: " + mm);
  ok(mm.indexOf("Mitochondria") < mm.indexOf("Which organelle") && !/Ribosome/.test(mm), tag + " most missed first, and a card only one member missed is left out");
  ok(!/Sam|Jo\b|Connor/.test(mm.replace(/Powerhouse/g, "")), tag + " no member is named anywhere in it");
  await page.click('[data-act="grp-weak-deck"]'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => Object.values(window.SBPINPICK.state().decks).some(d => /Most Missed: Bio Squad/.test(d.name) && d.cards.length === 1 && d.cards[0].front === "Mitochondria")), tag + " a deck can be made from the missed cards");
  await page.click('[data-act="grp-weak-off"]'); await page.waitForTimeout(500);
  ok(await page.evaluate(() => !window.__DB.group_misses.some(r => r.user_id === "u1")) && await page.evaluate(() => window.__calls.some(c => c[1] === "forget_misses")), tag + " stopping removes my numbers");
  await noOverflow(page, tag + " study tab");
  await page.screenshot({path: path.join(shots, `gk-study-${w}-study.png`), fullPage: true});
  await tab(page, "sessions"); ok(await page.isVisible("#grpSessions") && /Study Sessions/.test(await txt(page, "#grpSessions")), tag + " Sessions tab");
  await tab(page, "challenge");
  ok(await page.isVisible("#grpChallenge") && await page.isVisible("#grpCheckin"), tag + " Challenge tab holds the weekly challenge and check-in");
  ok(/Nobody is on the board until they join/.test(await txt(page, "#grpBattle")) && await page.$('#grpBattle [data-act="grp-battle"][data-on="1"]') !== null, tag + " the battle is opt-in: nobody is on it until they join");
  await page.click('#grpBattle [data-act="grp-battle"][data-on="1"]'); await page.waitForTimeout(400);
  ok(/Hasn't played yet/.test(await txt(page, "#grpBattle")) && /Leave the Battle/.test(await txt(page, "#grpBattle")) && await page.evaluate(() => window.__DB.group_items.some(i => i.kind === "battle" && i.user_id === "u1")), tag + " joining puts me on the board");
  await page.evaluate(() => { const now = new Date().toISOString(), D = window.__DB;
    ["u2", "u3"].forEach(u => D.group_items.push({id: "bt-" + u, group_id: "g1", user_id: u, author_name: u, kind: "battle", ref_id: "", title: "battle", data: {v: 1, on: true}, created_at: now, updated_at: now}));
    D.group_quiz_scores.push({item_id: "qz1", group_id: "g1", user_id: "u2", best_correct: 9, best_total: 10, last_correct: 9, last_total: 10, attempts: 1}, {item_id: "qz1", group_id: "g1", user_id: "u3", best_correct: 6, best_total: 10, last_correct: 6, last_total: 10, attempts: 2});
    window.__fire("group_items"); window.__fire("group_quiz_scores"); });
  await page.waitForTimeout(1200);
  const bt = await txt(page, "#grpBattle"); ok(/Quiz Battle/.test(bt) && bt.indexOf("Sam") < bt.indexOf("Jo") && /90%/.test(bt) && /60%/.test(bt) && /Hasn't played yet/.test(bt), tag + " quiz battle ranks by average best score: " + bt);
  await noOverflow(page, tag + " challenge tab");
  await page.screenshot({path: path.join(shots, `gk-study-${w}-challenge.png`), fullPage: true});
  await act(page, "grp-back"); await page.waitForSelector("[data-grp-list]", {state: "attached"}); await act(page, "grp-new"); await sheet(page, ".gk-kind-note");
  ok(/Add questions and answers/.test(await txt(page, "dialog .gk-kind-note:not([hidden])")) && await page.$$eval("dialog .gk-kind-note:not([hidden]) .gk-kind-tabs span", e => e.map(x => x.innerText).join()) === "Study,Chat,Sessions,Members", tag + " the study preview lists the tabs it starts with");
  await page.click('dialog .grp-kind [data-kind="project"]');
  ok(await page.$$eval("dialog .gk-kind-note:not([hidden]) .gk-kind-tabs span", e => e.map(x => x.innerText).join()) === "Overview,Tasks,Chat,Files,Meetings,Shared,Members" && /Create Project/.test(await txt(page, "#grpSave")), tag + " the project preview lists its tabs");
  await page.screenshot({path: path.join(shots, `gk-create-${w}.png`)});
  ok(errs.length === 0, tag + " no page errors " + errs.join(" | "));
  await ctx.close();
}

async function projectGroup(browser, w){
  const tag = "project " + w + "px", {ctx, page, errs} = await boot(browser, w, {me: "u1"});
  await openGroup(page, "g2");
  eq(await tabs(page), ["Overview", "Tasks", "Chat", "Files", "Meetings", "Shared", "Members"], tag + " tabs");
  ok(await page.$("#grpHead.k-project") !== null && /\bproject\b/i.test(await txt(page, "#grpHead")) && await page.$eval('#grpHead [data-act="grp-invite"]', (b, phone) => b.getAttribute("aria-label") === "Invite Teammates" && b.innerText.replace(/\s+/g, " ").trim() === (phone ? "Invite" : "Invite Teammates"), (page.viewportSize() || {}).width < 720), tag + " header says (Group) Project");
  ok(await page.evaluate(() => getComputedStyle(document.querySelector("#grpDetail")).getPropertyValue("--gk").trim()) === "#C9702B", tag + " the project has its own accent colour");
  ok(/10 days left/.test(await txt(page, "#grpOverview .gk-hero")), tag + " countdown: " + await txt(page, "#grpOverview .gk-hero"));
  ok(await page.isVisible("#grpOverview") && !(await page.isVisible("#grpDecks")) , tag + " Overview is the first tab");
  ok(/No tasks yet/.test(await txt(page, "#grpOverview")), tag + " empty overview offers a plan");
  await page.click('#grpOverview [data-act="grp-role-set"][data-r="lead"]'); await page.waitForTimeout(300);
  ok(/You're the Lead/.test(await txt(page, "#grpOverview")) && await page.evaluate(() => window.__DB.group_items.some(i => i.kind === "role" && i.user_id === "u1" && i.data.role === "lead")), tag + " I picked Lead");
  await page.click('#grpOverview [data-act="grp-role-set"][data-r="editor"]'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => window.__DB.group_items.filter(i => i.kind === "role").length === 1 && window.__DB.group_items.find(i => i.kind === "role").data.role === "editor"), tag + " changing role updates the one role item");
  ok(/Editor/.test(await txt(page, "#grpOverview .gk-team")), tag + " roles list shows it");
  await tab(page, "tasks");
  ok(await page.isVisible("#grpPT") && /Start From a Plan/.test(await txt(page, "#grpPT")), tag + " Tasks tab offers a plan");
  { const due = await page.evaluate(() => window.__DB.study_groups[1].project_due), back = n => { const d = new Date(due + "T12:00:00"); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); };
    ctx.aiReply = {tasks: ["Pick the topic", "Find sources", "Write the outline", "Draft the slides", "Rehearse together", "Present"].map((title, i) => ({title, due: back((5 - i) * 2)}))}; }
  await page.click('#grpPT [data-act="grp-pt-plan"]'); await sheet(page, "#gpIdea");
  await page.fill("#gpIdea", "A ten minute poster talk on how warming water bleaches coral reefs."); await page.screenshot({path: path.join(shots, `gk-project-${w}-plan.png`)});
  await page.click("#gpGo"); await sheet(page, "#gpAdd"); ok(await page.locator("dialog [data-gp]").count() === 6, tag + " the plan suggests six tasks to review");
  await page.click("#gpAdd"); await page.waitForTimeout(1200);
  const planTasks = await page.evaluate(() => window.__DB.group_tasks.map(t => [t.title, t.due_at]));
  eq(planTasks.length, 6, tag + " six milestones created"); eq(planTasks[5][1], await page.evaluate(() => window.__DB.study_groups[1].project_due), tag + " the last milestone is the due date");
  ok(planTasks.every((t, i) => !i || t[1] >= planTasks[i - 1][1]), tag + " milestones are in date order");
  eq(await page.$$eval("#grpPT .kb-col h4", e => e.map(x => x.innerText.replace(/\s+/g, " "))), ["To Do 6", "In Progress 0", "Complete 0"], tag + " board columns");
  const drag = async (card, col) => { const a = await page.locator(card).first().boundingBox(), b = await page.locator(`#grpPT [data-kbcol="${col}"]`).boundingBox();
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await page.mouse.down();
    for (let i = 1; i <= 12; i++) await page.mouse.move(a.x + a.width / 2 + (b.x + b.width / 2 - a.x - a.width / 2) * i / 12, a.y + a.height / 2 + (b.y + Math.min(b.height / 2, 60) - a.y - a.height / 2) * i / 12);
    await page.waitForTimeout(120);
    // like the Task Board: a dashed gap in the column under the card, the card itself out of the list, a tipped and lifted ghost
    const mid = await page.evaluate(col => ({gap: !!document.querySelector(`#grpPT [data-kbcol="${col}"] .kb-ph`), hidden: [...document.querySelectorAll("#grpPT .kb-card.kb-lifted")].every(c => !c.getClientRects().length), ghost: (document.querySelector(".kb-ghost") ? getComputedStyle(document.querySelector(".kb-ghost")).transform : "")}), col);
    ok(mid.gap && mid.hidden && /matrix/.test(mid.ghost), tag + " dragging shows the gap where it lands, like the Task Board: " + JSON.stringify(mid));
    await page.mouse.up(); await page.waitForTimeout(30);
    ok(await page.evaluate(() => [...document.querySelectorAll("#grpPT .kb-card")].some(c => c.getAnimations().length)) && !(await page.$(".kb-ph")), tag + " on a drop the card glides into its slot");
    await page.waitForTimeout(400); };
  const setStatus = async (card, to) => { await page.locator(card + " .pt-title").first().click(); await sheet(page, 'select[name="status"]');
    await page.selectOption('dialog select[name="status"]', to); await page.click("dialog [data-submit]"); await page.waitForTimeout(500); };
  const move = (card, to) => w < 760 ? setStatus(card, to) : drag(card, to);
  await move("#grpPT .k-todo .kb-card", "doing");
  eq(await page.$$eval("#grpPT .kb-col h4", e => e.map(x => x.innerText.replace(/\s+/g, " "))), ["To Do 5", "In Progress 1", "Complete 0"], tag + " a card moved to In Progress");
  await move("#grpPT .k-doing .kb-card", "done");
  eq(await page.$$eval("#grpPT .kb-col h4", e => e.map(x => x.innerText.replace(/\s+/g, " "))), ["To Do 5", "In Progress 0", "Complete 1"], tag + " and then to Complete");
  ok(await page.evaluate(() => window.__DB.group_tasks.filter(t => t.status === "done").length) === 1, tag + " saved to the server");
  await noOverflow(page, tag + " board"); await page.screenshot({path: path.join(shots, `gk-project-${w}-board.png`), fullPage: true});
  await tab(page, "overview");
  ok(/17%/.test(await txt(page, "#grpOverview .gk-hero")) && /1 of 6 tasks done/.test(await txt(page, "#grpOverview .gk-hero")), tag + " overview progress follows the board: " + await txt(page, "#grpOverview .gk-hero"));
  await page.evaluate(() => { const t = window.__DB.group_tasks[2]; t.assignee_id = "u3"; t.due_at = window.__day(-2); window.__fire("group_tasks"); });
  await page.waitForTimeout(1200);
  { const behind = await txt(page, "#grpOverview .gk-behind");
    ok(/Write the outline/.test(behind) && /overdue/.test(behind) && /Jo/.test(behind) && await page.locator("#grpOverview .gk-behind li").count() === 1, tag + " What's Behind lists the late task and Jo: " + behind); }
  await page.screenshot({path: path.join(shots, `gk-project-${w}-overview.png`), fullPage: true});
  await tab(page, "files"); ok(/Keep everything in one place|Keep the shared doc/.test(await txt(page, "#grpFiles")), tag + " files empty state");
  ok(/Upload a file or add a link/.test(await txt(page, "#grpFiles")) && await page.locator('#grpFiles .grp-none [data-act="grp-file-new"]').textContent() === "Add File", tag + " files says a file or a link can be added, with an Add File button right there");
  await page.click('[data-act="grp-file-new"]:visible'); await sheet(page, '[data-act="grp-file-pick"]');
  ok(!!(await page.$('dialog [data-act="grp-file-pick"]')) && !!(await page.$('dialog [data-act="grp-link-new"]')), tag + " Add File offers Upload a File and Add a Link");
  await page.click('dialog [data-act="grp-link-new"]'); await sheet(page, 'input[name="url"]');
  await page.fill('dialog input[name="title"]', "Poster draft"); await page.fill('dialog input[name="url"]', "not a link at all"); await page.click("dialog [data-submit]"); await page.waitForTimeout(150);
  ok(await page.evaluate(() => !window.__DB.group_items.some(i => i.kind === "link")), tag + " a bad link is refused");
  await page.fill('dialog input[name="url"]', "javascript:alert(1)"); await page.click("dialog [data-submit]"); await page.waitForTimeout(150);
  ok(await page.evaluate(() => !window.__DB.group_items.some(i => i.kind === "link")), tag + " a javascript: link is refused");
  await page.fill('dialog input[name="url"]', "https://www.docs.google.com/presentation/d/abc"); await page.fill('dialog input[name="note"]', "Edit access for all"); await page.click("dialog [data-submit]"); await page.waitForTimeout(300);
  ok(/Poster draft/.test(await txt(page, "#grpFiles")) && /docs\.google\.com/.test(await txt(page, "#grpFiles")), tag + " the link is listed with its site");
  eq(await page.$eval('#grpFiles a[href]', a => [a.target, a.rel]), ["_blank", "noopener noreferrer"], tag + " links open safely");
  await page.evaluate(() => window.__DB.group_items.push({id: "evil", group_id: "g2", user_id: "u2", author_name: "Sam", kind: "link", ref_id: "", title: "Sneaky", data: {url: "javascript:alert(1)"}, created_at: new Date().toISOString(), updated_at: new Date().toISOString()}));
  await page.evaluate(() => window.__fire("group_items")); await page.waitForTimeout(900);
  ok(!/Sneaky/.test(await txt(page, "#grpFiles")), tag + " a hostile link from someone else is never shown");
  await noOverflow(page, tag + " files");
  await tab(page, "meetings"); ok(await page.isVisible("#grpSessions") && /Meetings/.test(await txt(page, "#grpSessions")) && await page.isVisible("#grpMinutes"), tag + " Meetings tab holds meetings and notes");
  await page.click('[data-act="grp-min-new"]'); await sheet(page, 'input[name="title"]');
  await page.fill('dialog input[name="title"]', "Kickoff call"); await page.fill('dialog textarea[name="decisions"]', "Poster on cell respiration.");
  await page.fill('dialog textarea[name="actions"]', "Sam: book the printer\n- Jo: collect figures\nBuy markers");
  const before = await page.evaluate(() => window.__DB.group_tasks.length);
  await page.click("dialog [data-submit]"); await page.waitForTimeout(1200);
  const added = await page.evaluate(b => window.__DB.group_tasks.slice(b).map(t => [t.title, t.assignee_id]), before);
  eq(added, [["book the printer", "u2"], ["collect figures", "u3"], ["Buy markers", null]], tag + " action items became assigned tasks");
  ok(/Kickoff call/.test(await txt(page, "#grpMinutes")) && /Actions added to Tasks/.test(await txt(page, "#grpMinutes")), tag + " notes are listed");
  await page.click("#grpMinutes summary"); ok(/Poster on cell respiration/.test(await txt(page, "#grpMinutes")), tag + " notes open to show the decisions");
  await noOverflow(page, tag + " meetings"); await page.screenshot({path: path.join(shots, `gk-project-${w}-meetings.png`), fullPage: true});
  await tab(page, "members");
  ok(/Editor/.test(await txt(page, "#grpMembers")), tag + " the member list shows roles");
  ok(await page.locator("#grpPeer, [data-act=\"grp-peer-open\"]").count() === 0 && !/Contribution Check-in/.test(await txt(page, "#grpDetail")), tag + " no contribution check-in");
  await noOverflow(page, tag + " members");
  ok(errs.length === 0, tag + " no page errors " + errs.join(" | "));
  await ctx.close();
}

async function memberView(browser){
  const {ctx, page, errs} = await boot(browser, 1280, {me: "u2", due: 30});
  await openGroup(page, "g2"); await tab(page, "members");
  ok(!/Contribution Check-in/.test(await txt(page, "#grpDetail")), "member: no contribution check-in");
  ok(/Owner|owner/.test(await txt(page, "#grpMembers")), "member: members list");
  await tab(page, "overview"); ok(/30 days left/.test(await txt(page, "#grpOverview .gk-hero")), "member: countdown");
  ok(!/Set a due date/i.test(await txt(page, "#grpOverview")), "member: no owner prompts");
  ok(errs.length === 0, "member: no page errors " + errs.join(" | "));
  await ctx.close();
}
async function overdueAndSetup(browser){
  let r = await boot(browser, 1280, {me: "u1", due: -3});
  await openGroup(r.page, "g2");
  ok(/3 days overdue/.test(await txt(r.page, "#grpOverview .gk-hero")) && await r.page.$(".gk-hero.k-overdue") !== null, "overdue project shows the overdue state");
  ok(r.errs.length === 0, "overdue: no page errors " + r.errs.join(" | ")); await r.ctx.close();
  r = await boot(browser, 1280, {me: "u1", kinds: ["deck", "task", "quiz", "event"]});
  await openGroup(r.page, "g2");
  await tab(r.page, "files"); await r.page.click('[data-act="grp-file-new"]:visible'); await sheet(r.page, '[data-act="grp-link-new"]'); await r.page.click('dialog [data-act="grp-link-new"]'); await sheet(r.page, 'input[name="url"]');
  await r.page.fill('dialog input[name="title"]', "x"); await r.page.fill('dialog input[name="url"]', "https://example.com"); await r.page.click("dialog [data-submit]"); await r.page.waitForTimeout(500);
  ok(/groups\.sql|setup|available yet/i.test(await r.page.evaluate(() => document.querySelector("#toast, .toast") ? document.querySelector("#toast, .toast").innerText : document.body.innerText)), "adding a link without the new SQL says what's missing");
  ok(await r.page.isVisible("#grpFiles"), "the page still works");
  await r.ctx.close();
}


// The owner turns features off (Edit Group > Features)
async function hideFeatures(browser){
  let {ctx, page, errs} = await boot(browser, 1280, {me: "u1", free: true});
  await openGroup(page, "g1");
  await page.click('[data-act="grp-edit"]'); await sheet(page, ".grp-feats");
  eq(await page.$$eval("dialog .grp-feat:not(.is-pro) span", e => e.map(x => x.innerText)), ["Shared Decks", "Practice Quizzes", "Questions and Answers", "Deadlines", "Chat", "Sessions", "Study Together", "Find a Time", "Shared Whiteboards and Maps"], "the owner sees every feature as a switch");
  ok(await page.$$eval('dialog .grp-feat:not(.is-pro) input', e => e.every(x => x.checked)), "all on to start");
  const pro = await page.$$eval("dialog .grp-feat.is-pro", e => e.map(x => ({t: x.querySelector("span").innerText, badge: !!x.querySelector(".pro-badge"), locked: x.classList.contains("is-locked") && x.querySelector("input").disabled && !x.querySelector("input").checked})));
  ok(pro.length === 4 && pro.every(x => x.badge && x.locked) && pro.map(x => x.t).join() === "Most-Missed Cards,Weekly Challenge,Split Exam Topics,Live Quiz", "Pro features are listed with a PRO badge, greyed out and locked in a free group: " + JSON.stringify(pro));
  await page.evaluate(() => document.querySelector("dialog .grp-feat.is-pro").scrollIntoView({block: "center"})); await page.screenshot({path: shots + "/gk-features-free.png"});
  for (const k of ["sessions", "together", "chat", "qa"]) await page.uncheck(`dialog .grp-feat input[value="${k}"]`);
  await page.click("dialog #grpSave"); await page.waitForTimeout(700);
  eq(await page.evaluate(() => window.__DB.study_groups[0].hidden_features), ["qa", "chat", "sessions", "together"], "saved on the group");
  eq(await tabs(page), ["Study", "Shared", "Members"], "the turned-off tabs are gone (and the Weekly Challenge is Pro): " + (await tabs(page)).join());
  ok(await page.$("#grpQA") === null && await page.isVisible("#grpDecks"), "Q&A left the Study tab, decks stayed");
  ok(await page.$('#grpHead [data-act="room-start"]') === null, "no Study Together Now button with Study Together turned off");
  await page.waitForTimeout(1500); ok(errs.length === 0, "hiding: no page errors while it keeps updating " + errs.join(" | "));
  await page.screenshot({path: path.join(shots, "gk-hidden-owner.png")});
  await page.evaluate(() => { window.__DB.study_groups[0].hidden_features = ["decks", "quizzes", "weak", "qa", "deadlines", "sessions", "chat"]; });
  await ctx.close();
  ({ctx, page, errs} = await boot(browser, 1280, {me: "u1"}));
  await page.evaluate(() => { window.__DB.study_groups[0].hidden_features = ["decks", "quizzes", "weak", "qa", "deadlines"]; });
  await openGroup(page, "g1");
  ok(/Turn them on in Edit Group/.test(await txt(page, '[data-pane="study"]')), "an empty Study tab tells the owner where to turn things on");
  await ctx.close();
  ({ctx, page, errs} = await boot(browser, 1280, {me: "u2"}));
  await page.evaluate(() => { window.__DB.study_groups[0].hidden_features = ["sessions", "chat"]; window.__DB.study_groups[1].hidden_features = ["files"]; });
  await openGroup(page, "g1");
  eq(await tabs(page), ["Study", "Challenge", "Shared", "Members"], "a member sees the owner's choice");
  ok(await page.$('[data-act="grp-edit"]') === null, "and can't change it");
  await openGroup(page, "g2");
  eq(await tabs(page), ["Overview", "Tasks", "Chat", "Meetings", "Shared", "Members"], "a project can turn Files off too");
  await page.waitForTimeout(1200); ok(errs.length === 0, "member: no page errors " + errs.join(" | "));
  await ctx.close();
}

async function createProject(browser){
  const {ctx, page, errs} = await boot(browser, 1280, {me: "u1"});
  await act(page, "grp-page"); await page.waitForSelector("[data-grp-list]", {state: "attached"}); await act(page, "grp-new"); await sheet(page, ".grp-kind");
  await page.click('dialog .grp-kind [data-kind="project"]');
  await page.fill('dialog input[name="name"]', "History Paper"); await page.fill('dialog input[name="due"]', await page.evaluate(() => window.__day(20)));
  await page.click("dialog #grpSave"); await page.waitForSelector("#grpDetail", {timeout: 8000}); await page.waitForTimeout(800);
  eq(await page.evaluate(() => window.__DB.study_groups.find(g => g.name === "History Paper").kind), "project", "creating a group project saves it as a project");
  eq(await tabs(page), ["Overview", "Tasks", "Chat", "Files", "Meetings", "Shared", "Members"], "and opens with every project tab: " + (await tabs(page)).join());
  eq(await page.evaluate(() => window.__DB.study_groups.find(g => g.name === "History Paper").hidden_features || []), [], "every free project feature starts on");
  ok(await page.locator('#grpPane-meetings [data-act="gx-ft"]').count() === 1 && await page.locator('#grpPane-overview [data-act="gx-ft"]').count() === 0, "Find a Time is in Meetings");
  await page.waitForSelector("dialog .mc-grid", {timeout: 8000});
  ok(/Pick Your Color/.test(await page.textContent("dialog .sheet-head")), "making a project asks for your colour");
  await page.click('dialog [data-mc="#8E4EC6"]'); await page.waitForTimeout(500);
  const gid = await page.evaluate(() => window.__DB.study_groups.find(g => g.name === "History Paper").id);
  eq(await page.evaluate(id => window.__DB.group_members.find(m => m.group_id === id && m.user_id === "u1").color, gid), "#8E4EC6", "the colour is saved for me in this group");
  await page.evaluate(() => { const b = document.querySelector('[data-act="grp-tab"][data-t="members"]'); if (b) b.click(); }); await page.waitForTimeout(300);
  ok(/Your Color/.test(await page.textContent("#grpMembers")) && await page.locator('#grpMembers [data-act="grp-color"]').count() === 1, "Members shows your colour, to change it");
    ok(errs.length === 0, "create: no page errors " + errs.join(" | ")); await ctx.close();
}

// A new study group starts lean, and a week after its second member joins the owner is told they can add more
async function leanStart(browser){
  const {ctx, page, errs} = await boot(browser, 1280, {me: "u1", free: true});
  await page.evaluate(() => new MutationObserver(() => document.querySelectorAll(".cpu").forEach(x => { try { x.hidePopover(); } catch (e) {} x.remove(); })).observe(document, {childList: true, subtree: true}));
  const make = async (name, course) => { await act(page, "grp-page"); await page.waitForSelector("[data-grp-list]", {state: "attached"}); await act(page, "grp-new"); await sheet(page, ".grp-kind");
    await page.fill('dialog input[name="name"]', name); await page.fill('dialog input[name="course"]', course);
    await page.click("dialog #grpSave"); await page.waitForSelector("#grpDetail", {timeout: 8000}); await page.waitForTimeout(900);
    await page.evaluate(() => { const d = document.querySelector("dialog[open]"); if (d) d.close(); });
    return page.evaluate(n => window.__DB.study_groups.find(g => g.name === n), name); };
  const a = await make("Chem Crew", "");
  eq(a.hidden_features, ["qa", "deadlines", "findtime", "boards"], "a study group without a course starts with decks, quizzes, sessions and chat");
  eq(await tabs(page), ["Study", "Chat", "Sessions", "Members"], "and only the core tabs (a free group, so no Challenge): " + (await tabs(page)).join());
  ok(await page.locator("#grpDetail .g2-session").count() === 1, "Study Together stays on");
  const b = await make("Bio Crew", "BIOL 201");
  eq(b.hidden_features, ["qa", "findtime", "boards"], "a course's study group keeps Deadlines on");
  const join = (gid, days) => page.evaluate(([gid, days]) => { window.__DB.group_members.push({group_id: gid, user_id: "u2", role: "member", display_name: "Sam", joined_at: new Date(Date.now() - days * 864e5).toISOString()}); window.__fire("group_members"); }, [gid, days]);
  const shut = () => page.evaluate(() => { const d = document.querySelector("dialog[open]"); if (d) d.close(); });
  const reopen = async gid => { await shut(); await act(page, "grp-back"); await page.waitForSelector("[data-grp-list]", {state: "attached"}); await openGroup(page, gid); await page.waitForTimeout(600); };
  const tipShown = async () => { await shut(); await page.click('#grpDetail [data-act="grp-tab"][data-t="sessions"]'); await page.waitForTimeout(800); return page.evaluate(() => !!document.querySelector("dialog[open] .grp-more-tip")); };
  await reopen(b.id); await join(b.id, 2); await page.waitForTimeout(900);
  ok(!await tipShown(), "no tip while the second member joined less than a week ago");
  await reopen(a.id); await join(a.id, 8); await page.waitForTimeout(900);
  ok(await tipShown(), "a week after the second member joins, the owner's next action shows the tip");
  ok(/Questions and Answers/.test(await txt(page, "dialog .grp-more-tip")) && /Shared Whiteboards and Maps/.test(await txt(page, "dialog .grp-more-tip")), "the tip lists the features still off");
  await page.screenshot({path: shots + "/gk-more-tip.png"});
  await page.click('dialog [data-act="grp-more-feats"]'); await sheet(page, ".grp-feats");
  ok(await page.evaluate(() => !document.querySelector('dialog .grp-feat input[value="qa"]').checked), "Choose Features opens Edit at Features");
  await page.evaluate(() => document.querySelector("dialog[open]").close());
  ok(!await tipShown(), "the tip only shows once");
  ok(errs.length === 0, "lean: no page errors " + errs.join(" | ")); await ctx.close();
}

// A saved template shows up in New Group under Start From
async function fromTemplate(browser){
  const {ctx, page, errs} = await boot(browser, 1280, {me: "u1"});
  await page.waitForFunction(() => window.SBPINPICK);
  await page.evaluate(() => { const st = window.SBPINPICK.state(); st.settings = Object.assign({}, st.settings, {grpTemplates: [
    {id: "tp1", name: "Poster Project", kind: "project", course: "BIO 101", icon: "", hidden: ["meetings"], goal: 0, tasks: [{title: "Pick a topic", off: 10}, {title: "Print the poster", off: 1}], at: Date.now()},
    {id: "tp2", name: "Exam Crew", kind: "study", course: "CHEM 110", icon: "", hidden: [], goal: 90, tasks: [], at: Date.now()}]}); });
  await act(page, "grp-page"); await page.waitForSelector("[data-grp-list]", {state: "attached"}); await act(page, "grp-new"); await sheet(page, ".grp-tpls");
  eq(await page.locator("dialog .grp-tpls [data-tpl]").count(), 3, "New Group offers Blank and both saved templates");
  await page.click('dialog .grp-tpls [data-tpl="tp1"]'); await page.screenshot({path: shots + "/gk-new-from-template.png"});
  await page.click('dialog .grp-tpls [data-tpl="tp2"]');
  ok(await page.evaluate(() => document.querySelector('dialog .grp-kind [data-kind="study"]').getAttribute("aria-pressed") === "true" && document.querySelector("dialog input[name=course]").value === "CHEM 110" && document.querySelector("dialog input[name=goal]").value === "90"), "a study group template fills in the course and weekly goal");
  await page.click('dialog .grp-tpls [data-tpl="tp1"]');
  ok(await page.evaluate(() => document.querySelector('dialog .grp-kind [data-kind="project"]').getAttribute("aria-pressed") === "true" && document.querySelector("dialog input[name=course]").value === "BIO 101"), "a project template switches to Group Project");
  await page.fill('dialog input[name="name"]', "Cell Poster"); await page.fill('dialog input[name="due"]', await page.evaluate(() => window.__day(20)));
  await page.click("dialog #grpSave"); await page.waitForSelector("#grpDetail", {timeout: 8000});
  await page.waitForFunction(() => window.__DB.group_tasks.filter(t => !t.deleted).length >= 2, null, {timeout: 10000});
  const made = await page.evaluate(() => { const g = window.__DB.study_groups.find(x => x.name === "Cell Poster"); return {kind: g.kind, hidden: g.hidden_features || [], tasks: window.__DB.group_tasks.filter(t => t.group_id === g.id).map(t => [t.title, t.due_at && String(t.due_at).slice(0, 10)])}; });
  eq(made.kind, "project", "the new group is a project");
  ok(made.hidden.includes("meetings"), "the template's hidden features stay hidden: " + made.hidden.join());
  ok(made.tasks.length === 2 && made.tasks[0][0] === "Pick a topic" && made.tasks[0][1] === await page.evaluate(() => window.__day(10)), "its tasks are added, timed back from the due date: " + JSON.stringify(made.tasks));
  ok(errs.length === 0, "template: no page errors " + errs.join(" | ")); await ctx.close();
}

// The exam countdown in a group's header is only for the group's own course
async function examChipAndMenus(browser){
  let {ctx, page, errs} = await boot(browser, 1280, {me: "u1"});
  await page.evaluate(() => {
    const d = n => window.__day(n), now = new Date().toISOString();
    window.__DB.group_items.push(
      {id: "ex1", group_id: "g1", user_id: "u2", author_name: "Sam", kind: "task", ref_id: "a", title: "Chem midterm", data: {v: 1, title: "Chem midterm", type: "Exam", due: d(2), course: {code: "CHEM 100", name: "Chemistry"}}, created_at: now, updated_at: now},
      {id: "ex2", group_id: "g1", user_id: "u2", author_name: "Sam", kind: "task", ref_id: "b", title: "Bio midterm", data: {v: 1, title: "Bio midterm", type: "Exam", due: d(5), course: {code: "BIOL201", name: "Biology"}}, created_at: now, updated_at: now});
  });
  await openGroup(page, "g1");
  const chip = await txt(page, "#grpDetail .grp-chips");
  ok(/Bio midterm/.test(chip) && !/Chem midterm/.test(chip), "the group's Next Exam is its own course's exam, not a sooner one from another course: " + chip);
  const dl = await txt(page, "#grpTasks");
  ok(/Bio midterm/.test(dl) && !/Chem midterm/.test(dl), "Shared Deadlines only lists the group's course: " + dl.slice(0, 120));
  ok(/2 Deadlines/.test(await txt(page, "#grpHead")) || !/3 Deadlines/.test(await txt(page, "#grpHead")), "the header count leaves out other courses' deadlines: " + (await txt(page, "#grpHead")).slice(0, 160));
  await page.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "grp-share-tasks"; document.body.appendChild(b); b.click(); b.remove(); }); await page.waitForTimeout(300);
  const said = (await txt(page, "dialog[open]")) + " " + (await page.evaluate(() => (document.querySelector("#toastMsg") || {}).textContent || ""));
  ok(await page.evaluate(() => !document.querySelector("dialog[open] #grpTC")) && /Only BIOL 201 deadlines|Add BIOL 201 to your courses|no upcoming BIOL 201 tasks/.test(said), "Share Deadlines offers only the group's course: " + said.slice(0, 140));
  await page.evaluate(() => { const d = document.querySelector("#dlg"); if (d.open) d.close(); });
  await ctx.close();
  ({ctx, page, errs} = await boot(browser, 1280, {me: "u1"}));
  await page.evaluate(() => { const now = new Date().toISOString(); window.__DB.study_groups[0].course = "";
    window.__DB.group_items.push({id: "ex3", group_id: "g1", user_id: "u2", author_name: "Sam", kind: "task", ref_id: "c", title: "Bio final", data: {v: 1, title: "Bio final", type: "Exam", due: window.__day(3), course: {code: "BIOL 201", name: "Biology"}}, created_at: now, updated_at: now}); });
  await openGroup(page, "g1");
  ok(!/Bio final/.test(await txt(page, "#grpDetail .g2-head, #grpDetail .grp-chips")) && !(await page.$("#grpDetail .grp-chip.soon")), "a group with no course shows no exam countdown");
  await tab(page, "members"); await page.waitForTimeout(300);
  const menus = await page.$$("#grpDetail [data-pane=members] details.grp-more");
  if (menus.length >= 2) {
    await page.click("#grpDetail [data-pane=members] details.grp-more >> nth=0 >> summary"); await page.waitForTimeout(80);
    ok(await page.$$eval("#grpDetail [data-pane=members] details.grp-more[open]", e => e.length) === 1, "a member's ... menu opens");
    await page.evaluate(() => { document.querySelectorAll("#grpDetail [data-pane=members] details.grp-more")[1].open = true; }); await page.waitForTimeout(80);
    ok(await page.$$eval("#grpDetail [data-pane=members] details.grp-more[open]", e => e.length) === 1 && await page.evaluate(() => document.querySelectorAll("#grpDetail [data-pane=members] details.grp-more")[1].open), "opening another menu closes the first");
    await page.mouse.click(5, 5); await page.waitForTimeout(80);
    ok(await page.$$eval("details.grp-more[open]", e => e.length) === 0, "clicking elsewhere closes the menu");
    await page.click("#grpDetail [data-pane=members] details.grp-more >> nth=0 >> summary"); await page.keyboard.press("Escape"); await page.waitForTimeout(80);
    ok(await page.$$eval("details.grp-more[open]", e => e.length) === 0, "Escape closes the menu");
  } else ok(false, "expected member menus, found " + menus.length);
  ok(!errs.length, "no errors (exam chip and menus): " + errs.join(" | "));
  await ctx.close();
}

// Opening someone's invite link (?group=CODE&from=Maya): the join screen says who invited you
async function inviteLink(browser){
  const {ctx, page, errs} = await boot(browser, 390, {me: "u2"});
  await page.evaluate(() => sessionStorage.setItem("__guest", "1"));
  await page.goto("file://" + file + "?group=ABCD-EFGH&from=Maya"); await page.waitForTimeout(1800);
  await page.waitForSelector("dialog[open] .grp-inv-from", {timeout: 8000});
  ok(/Maya invited you to join/.test(await txt(page, "dialog[open] .grp-inv-from")), "the invite link's join screen says who invited you");
  ok(!/from=/.test(await page.evaluate(() => location.search)), "and the from= is taken off the address");
  await page.screenshot({path: path.join(shots, "invite-join.png")});
  ok(!errs.length, "no errors (invite link): " + errs.join(" | "));
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch({executablePath});
  try {
    for (const w of [1280, 390]) { await studyGroup(browser, w); await projectGroup(browser, w); }
    await quizShare(browser);
    await examChipAndMenus(browser);
    await memberView(browser); await overdueAndSetup(browser); await createProject(browser); await leanStart(browser); await hideFeatures(browser); await fromTemplate(browser); await inviteLink(browser);
  } finally { await browser.close(); }
  console.log(`groupkinds.e2e.js: ${checks} checks passed. Screenshots in ${shots}`);
})().catch(e => { console.error("FAILED:", e.message.split("\n")[0], (e.stack.match(/groupkinds.e2e.js:\d+/g) || []).join(" ")); process.exit(1); });
