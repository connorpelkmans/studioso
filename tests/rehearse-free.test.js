// Unit tests for the free plan's Rehearse rule (between REHEARSE-FREE-START and REHEARSE-FREE-END in src/js/99-present.js):
// the free talk's window (its due date at the claim plus REHEARSE_GRACE_DAYS, following a later due date by at most
// REHEARSE_EXTEND_MAX_DAYS, shrinking with an earlier one) and the same-talk check on a file swap (the same title, a 3-word
// Jaccard of slide text and notes of REHEARSE_SAME_OVERLAP or more, or REHEARSE_SAME_TITLES of the slide titles). It also checks
// the owner's numbers in src/js/10-plan.js.
// Run: node tests/rehearse-free.test.js
const fs = require("fs"), path = require("path"), assert = require("assert");
const src = fs.readFileSync(path.join(__dirname, "..", "src", "js", "99-present.js"), "utf8");
const plan = fs.readFileSync(path.join(__dirname, "..", "src", "js", "10-plan.js"), "utf8");
const addDays = (iso, n) => { const d = new Date(iso + "T12:00:00"); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const X = new Function("addDays", src.slice(src.indexOf("/*REHEARSE-FREE-START*/"), src.indexOf("/*REHEARSE-FREE-END*/")) + ";return {windowEndOf, sameTalkScore, claimSync, CLAIM_RETRY};")(addDays);
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); }, eq = (a, b, m) => { n++; assert.deepStrictEqual(a, b, m); console.log("ok -", m); };

// the owner's numbers
const num = k => { const m = plan.match(new RegExp(`\\b${k} = ([\\d.]+|true|false)\\b`)); return m ? m[1] : null; };
eq([num("FREE_PRESENTATIONS"), num("REHEARSE_FREE_BASICS"), num("REHEARSE_GRACE_DAYS"), num("REHEARSE_EXTEND_MAX_DAYS"), num("REHEARSE_SAME_TALK_YES"), num("REHEARSE_SAME_OVERLAP"), num("REHEARSE_SAME_TITLES")],
  ["1", "true", "1", "14", "2", "0.2", "0.3"], "10-plan.js: 1 free presentation a term, the free basics on, grace 1 day, extend at most 14 days, 2 same-talk answers, 0.2 overlap, 30% of titles");
ok(!/AI_ITEM_CAP|aiFree|aiItem\(/.test(plan), "10-plan.js: no Studyboard AI Pro for free students (no per-item AI cap)");

// the window
const G = 1, E = 14;
eq(X.windowEndOf("2026-10-09", "2026-10-09", G, E), "2026-10-10", "the window ends the day after the due date at the claim");
eq(X.windowEndOf("2026-10-16", "2026-10-09", G, E), "2026-10-17", "a due date moved a week later is followed");
eq(X.windowEndOf("2026-12-01", "2026-10-09", G, E), "2026-10-24", "but no more than 14 days past the due date at the claim");
eq(X.windowEndOf("2026-10-05", "2026-10-09", G, E), "2026-10-06", "a due date moved earlier shrinks the window");
eq(X.windowEndOf("", "2026-10-09", G, E), "2026-10-10", "the due date taken off: the one at the claim stands");
eq(X.windowEndOf("2026-10-20", "", G, E), "2026-10-21", "no due date at the claim: the one set later counts");
eq(X.windowEndOf("", "", G, E), "", "no due date at all: no window (a talk with no due date can't be the free one)");
ok(/const canClaim = p => canClaimAny\(p\) && !!dueFor\(p\)/.test(src) && /return !!end && presToday\(\) <= end/.test(src) && /if \(!dueFor\(p\) && !\(await askDue\(p\)\)\)/.test(src), "99-present.js: no due date, no free talk (asked for the date first; no window is never free)");

// the same talk?
const deck = (titles, body, notes) => ({texts: titles.map((t, i) => `${t}  ${(body[i] || "")}`), notes: notes || []});
const A = deck(["Social Media and Teen Sleep", "Teens sleep less than ever", "Screens at night", "What the research says", "Why night-time matters"],
  ["ENGL 102 Essay 2", "Most teens get about 7 hours  Doctors recommend 8 to 10", "Phones are the last thing we look at  Notifications keep coming", "More screen time, less sleep", "Blue light delays sleep  Scrolling pushes bedtime later"]);
let r = X.sameTalkScore(A, deck(["Social Media and Teen Sleep", "Coral reefs"], ["Totally new", "Bleaching"]));
ok(r.title && !r.same, "the same first title over another talk's slides: not the same talk on the title alone " + JSON.stringify(r));
r = X.sameTalkScore(A, deck(["Social Media and Teen Sleep", "Teens sleep less than ever", "Coral reefs"], ["ENGL 102 Essay 2", "Most teens get about 7 hours  Doctors recommend 8 to 10", "Bleaching"]));
ok(r.title && r.content >= 0.1 && r.same, "the same title with some of the same content: the same talk " + JSON.stringify(r));
r = X.sameTalkScore(A, deck(["Sleep and Phones: Version 2", "Teens sleep less than ever", "Screens at night", "What the research says", "Why night-time matters"],
  ["ENGL 102 Essay 2", "Most teens get about 7 hours  Doctors recommend 8 to 10", "Phones are the last thing we look at  Notifications keep coming", "More screen time, less sleep", "Blue light delays sleep  Scrolling pushes bedtime later"]));
ok(!r.title && r.overlap >= 0.2 && r.same, "a new title over the same slides: the same talk by its words " + JSON.stringify(r));
r = X.sameTalkScore(A, deck(["The Coral Reef Crisis", "Teens sleep less than ever", "Screens at night", "Ocean warming", "Bleaching"], ["", "x", "y", "Warmer seas stress the coral", "It turns white"]));
ok(!r.title && r.overlap < 0.2 && r.titles >= 0.3 && r.same, "half the slide titles (past the first) match: the same talk " + JSON.stringify(r));
r = X.sameTalkScore(A, deck(["The Coral Reef Crisis", "Ocean warming", "Bleaching", "What we can do"], ["BIO 110 talk", "Warmer seas stress the coral", "It turns white and can die", "Cut emissions and protect reefs"]));
ok(!r.title && r.overlap < 0.2 && r.titles < 0.3 && !r.same, "another talk entirely: not the same " + JSON.stringify(r));
r = X.sameTalkScore({texts: ["Intro"], notes: ["the quick brown fox jumps over the lazy dog every day"]}, {texts: ["Opening"], notes: ["the quick brown fox jumps over the lazy dog every night"]});
ok(r.overlap >= 0.2 && r.same, "speaker notes count toward the overlap " + JSON.stringify(r));
r = X.sameTalkScore(A, deck(["The Coral Reef Crisis", "Teens sleep less than ever", "Ocean warming"], ["", "", ""]), {overlap: 0.2, titles: 0.6});
ok(!r.same && r.titles === 0.5, "the thresholds come from the caller (REHEARSE_SAME_TITLES) " + JSON.stringify(r));

// the claim held on the server (claimSync): a stand-in for the app (o) and the server (srv)
const SRV_NOW = Date.parse("2026-10-05T12:00:00Z");
function rig(opt){
  opt = opt || {};
  const T = "t:2026-09-01", srv = Object.assign({calls: [], mode: "ok", claims: [], used: [], left: 1, bound: null, rows: {}}, opt.srv || {});
  const env = {list: (opt.claims || []).map(c => Object.assign({term: T}, c)), now: 1000, on: opt.on !== false, user: opt.user === undefined ? {id: "u1"} : opt.user, saves: 0, reloads: 0, redraws: 0, dues: opt.dues || {}};
  const add1 = d => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + 1); return x.toISOString().slice(0, 10); };
  const rpc = async (fn, a) => {
    srv.calls.push([fn, a]);
    if (srv.mode === "down") throw new Error("Failed to fetch");
    if (srv.mode === "missing") return {data: null, error: {code: "PGRST202", message: `Could not find the function public.${fn} without parameters in the schema cache`}};
    if (fn === "studyboard_present_claims_mine") return {data: {term: "t:2026-3", now: SRV_NOW, claims: srv.claims}, error: null};
    if (fn === "studyboard_take_run") { if (srv.left < 1) return {data: {ok: false, why: "none"}, error: null}; srv.left--; srv.used.push(a.p_item); return {data: {ok: true, left: srv.left}, error: null}; }
    if (fn === "studyboard_record_present_claim") {
      if (srv.bound && a.p_presentation !== srv.bound) return {data: {ok: false, why: "bound", presentationId: srv.bound}, error: null};
      let row = srv.rows[a.p_presentation];
      if (!row) { if (!a.p_due || a.p_due > "2026-12-31") return {data: {ok: false, why: "due"}, error: null}; row = srv.rows[a.p_presentation] = {claimedAt: 1759000000000, dueAtClaim: a.p_due, dueNow: a.p_due}; }
      else if (a.p_due) row.dueNow = a.p_due;
      return {data: {ok: true, now: SRV_NOW, claimedAt: row.claimedAt, dueAtClaim: row.dueAtClaim, dueNow: row.dueNow, windowEnd: add1(row.dueNow), swaps: a.p_swaps}, error: null};
    }
    return {data: null, error: {message: "?"}};
  };
  const S = X.claimSync({on: () => env.on, user: () => env.user, known: () => true, rpc, term: () => T, all: () => env.list.slice(), save: l => { env.saves++; env.list = l; },
    due: c => env.dues[c.taskId] || c.dueAtClaim || "",
    used: it => srv.used.includes(it), left: () => srv.left, reload: async () => { env.reloads++; }, redraw: () => { env.redraws++; }, now: () => env.now});
  return {S, srv, env, T, names: () => srv.calls.map(c => c[0].replace("studyboard_", ""))};
}
(async () => {
  // a signed-in free student's claim: read back first, then sent with its fields
  let R = rig({claims: [{taskId: "pr1", presentationId: "p1", claimedAt: 5, dueAtClaim: "2026-10-09", swaps: [], counted: true}], dues: {pr1: "2026-10-09"}});
  await R.S.tick();
  eq(R.names(), ["present_claims_mine", "record_present_claim"], "claim: the server's claims read back, then this one sent");
  eq(R.srv.calls[1][1], {p_task: "pr1", p_presentation: "p1", p_due: "2026-10-09", p_swaps: []}, "claim: sent with its task, presentation, due date and swaps");
  let c = R.env.list[0];
  ok(!R.S.pending(c) && !c.local && c.claimedAt === 1759000000000 && c.srvEnd === "2026-10-10", "claim: marked sent, with the server's claimedAt and window end " + JSON.stringify(c));
  ok(Math.abs(R.S.state.skew - (SRV_NOW - Date.now())) < 5000, "claim: the server's clock learned from its answer (today is the server's, not the device's)");
  await R.S.tick(); ok(R.srv.calls.length === 2, "claim: nothing more to send");
  // a "Yes, Same Talk" swap: sent again with the swap
  R.env.list = [Object.assign({}, R.env.list[0], {swaps: [{swapAt: 9, overlap: 0.05, titles: 0, answeredSame: true}]})];
  await R.S.tick();
  ok(R.names()[2] === "record_present_claim" && R.srv.calls[2][1].p_swaps.length === 1 && R.srv.calls[2][1].p_swaps[0].answeredSame === true && !R.S.pending(R.env.list[0]), "swap: sent again with the swap");
  // the synced settings edited (a later dueAtClaim, a newer claimedAt): the server's own fields win on its next answer
  R.env.list = [Object.assign({}, R.env.list[0], {dueAtClaim: "2026-12-20", claimedAt: Date.now()})]; R.env.dues.pr1 = "2026-10-30";
  await R.S.tick();
  c = R.env.list[0];
  ok(R.srv.calls[3][1].p_due === "2026-10-30" && c.dueAtClaim === "2026-10-09" && c.claimedAt === 1759000000000 && c.srvEnd === "2026-10-31", "settings edited: a due date moved is sent, and the server's dueAtClaim, claimedAt and window end come back " + JSON.stringify(c));
  // a talk with no due date (or one outside the term) the server won't take: not a free talk
  R = rig({claims: [{taskId: "", presentationId: "p9", dueAtClaim: "", swaps: []}]}); await R.S.tick();
  ok(R.srv.calls[1][1].p_due === null && R.srv.calls[1][1].p_task === "" && R.env.list[0].srvRefused === true && !R.S.pending(R.env.list[0]), "claim: no due date: refused by the server, marked so (not free), not asked again");

  // the function missing (supabase-free-plan.sql not applied yet): the claim here stands, nothing thrown, tried again later
  R = rig({claims: [{taskId: "pr1", presentationId: "p1", dueAtClaim: "2026-10-09", swaps: []}], srv: {mode: "missing"}});
  const before = JSON.stringify(R.env.list);
  await R.S.tick();
  ok(JSON.stringify(R.env.list) === before && R.S.state.wait === R.env.now + X.CLAIM_RETRY, "missing function: the claim here is kept as it was, and it waits to try again");
  const nCalls = R.srv.calls.length; await R.S.tick(); ok(R.srv.calls.length === nCalls, "missing function: not asked again straight away");
  R.srv.mode = "ok"; R.env.now += X.CLAIM_RETRY + 1; await R.S.tick();
  ok(R.names().slice(-2).join() === "present_claims_mine,record_present_claim" && !R.S.pending(R.env.list[0]), "missing function: tried again later, quietly, and sent once it's there");
  // the network down: the same
  R = rig({claims: [{taskId: "pr1", presentationId: "p1", dueAtClaim: "2026-10-09", swaps: []}], srv: {mode: "down"}});
  await R.S.tick();
  ok(R.env.list.length === 1 && R.env.list[0].sent === undefined && R.S.state.wait > R.env.now && !R.env.saves, "no connection: the claim here stands, it waits to try again");

  // a second device signing in: the server's claim is read back, so this device can't claim a second free talk
  const srvClaim = {taskId: "pr1", presentationId: "pA", claimedAt: 1760000000000, dueAtClaim: "2026-10-09", dueNow: "2026-10-09", windowEnd: "2026-10-10", swaps: [{swapAt: 1, answeredSame: true}]};
  R = rig({srv: {claims: [srvClaim], used: ["pr1"], left: 0}, dues: {pr1: "2026-10-09"}});
  await R.S.tick();
  c = R.env.list[0];
  ok(R.env.list.length === 1 && c.term === R.T && c.presentationId === "pA" && c.taskId === "pr1" && c.dueAtClaim === "2026-10-09" && c.srvEnd === "2026-10-10" && c.claimedAt === 1760000000000 && !R.S.pending(c) && c.counted, "second device: the server's claim read back into this term's claims " + JSON.stringify(R.env.list));
  ok(R.names().join() === "present_claims_mine" && R.env.redraws === 1, "second device: nothing sent back, and the screen redrawn");
  // ... over another presentation claimed here on the same task, which the server doesn't have
  R = rig({claims: [{taskId: "pr1", presentationId: "pB", swaps: []}, {taskId: "pr7", presentationId: "p7", dueAtClaim: "2026-10-20", swaps: [], local: true}], srv: {claims: [srvClaim], used: ["pr1"], left: 0}, dues: {pr1: "2026-10-09"}});
  await R.S.tick();
  ok(R.env.list.filter(c => c.taskId === "pr1").map(c => c.presentationId).join() === "pA", "second device: the server's claim wins over another presentation on the same task here");
  ok(R.env.list.find(c => c.presentationId === "p7").local === true && !R.names().includes("take_run"), "a guest's claim when the account's free talk is used elsewhere: not carried, the server's claim wins (it stays a guest's, not held)");
  // the same claim here with settings edited: the server's fields win
  R = rig({claims: [{taskId: "pr1", presentationId: "pA", claimedAt: Date.now(), dueAtClaim: "2026-12-30", swaps: []}], srv: {claims: [srvClaim], used: ["pr1"], left: 0}, dues: {pr1: "2026-10-09"}});
  await R.S.tick();
  c = R.env.list[0];
  ok(c.dueAtClaim === "2026-10-09" && c.claimedAt === 1760000000000 && c.swaps.length === 1, "read back: the server's dueAtClaim and claimedAt win over edited settings " + JSON.stringify(c));

  // the server binds the task to its presentation: "bound" moves the claim to the one that holds it
  R = rig({claims: [{taskId: "pr1", presentationId: "pB", dueAtClaim: "2026-10-09", swaps: []}], srv: {bound: "pA"}});
  await R.S.tick();
  ok(R.env.list.length === 1 && R.env.list[0].presentationId === "pA" && R.S.pending(R.env.list[0]), "bound: the claim moves to the server's presentation");
  await R.S.tick();
  ok(R.srv.calls.slice(-1)[0][1].p_presentation === "pA" && !R.S.pending(R.env.list[0]), "bound: then sent under it");

  // a guest's claim carried to the account on sign-in: the count taken on the server, then the claim sent
  R = rig({claims: [{taskId: "pr1", presentationId: "p1", claimedAt: 5, dueAtClaim: "2026-10-09", swaps: [], counted: true, local: true}]});
  await R.S.tick();
  eq(R.names(), ["present_claims_mine", "take_run", "record_present_claim"], "guest carried: read back, the account's free talk taken, the claim sent");
  eq(R.srv.calls[1][1], {p_kind: "present", p_item: "pr1"}, "guest carried: taken on its task");
  ok(!R.env.list[0].local && !R.S.pending(R.env.list[0]) && R.env.reloads === 1 && R.srv.left === 0, "guest carried: the claim is the account's now");
  // a guest's claim the account already holds: not taken twice
  R = rig({claims: [{taskId: "pr1", presentationId: "p1", dueAtClaim: "2026-10-09", swaps: [], local: true}], srv: {used: ["pr1"], left: 0}});
  await R.S.tick();
  ok(!R.names().includes("take_run") && !R.env.list[0].local, "guest carried: already the account's on the server, not taken again");

  // not for Pro, a guest, or nobody signed in
  for (const [o, m] of [[{on: false}, "Pro or a guest"], [{user: null}, "signed out"]]) { R = rig(Object.assign({claims: [{taskId: "pr1", presentationId: "p1", swaps: []}]}, o)); await R.S.tick(); ok(!R.srv.calls.length, `not asked: ${m}`); }
  // the window here is capped by the server's end, and today is the server's
  ok(/c\.srvEnd && \/\^\\d\{4\}-\\d\{2\}-\\d\{2\}\$\/\.test\(c\.srvEnd\) \? \(here && here < c\.srvEnd \? here : c\.srvEnd\)/.test(src), "99-present.js: the window's end is the earlier of the one here and the server's");
  // the unlock line on a talk says when its free window ends (10-plan.js asks SBPRESENT.free.windowEnd)
  ok(/function talkUntil\(id\)[\s\S]{0,400}F\.windowEnd\(c\)/.test(plan) && /slotOf\(id\) === "present" \? talkUntil\(id\)/.test(plan), "10-plan.js: a talk's unlock line uses the free window's end");
  ok(/runsRpc: \(fn, args\) => U\(\) && C\(\) \? C\(\)\.rpc\(fn, args\)/.test(plan), "10-plan.js: the claim goes through the app's Supabase client");
  console.log(`\nrehearse-free: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
