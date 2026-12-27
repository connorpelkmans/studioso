#!/usr/bin/env node
// Spends API credits on the flashcard library and a bug hunt. One command, safe to stop and run again: see README.md.
"use strict";
const fs = require("fs"), path = require("path"), cp = require("child_process"), readline = require("readline");
const HERE = __dirname, ROOT = path.join(HERE, "..", ".."), STATE = path.join(HERE, "state"), WIN = process.platform === "win32";

const args = process.argv.slice(2), opt = (n, d) => { const a = args.find(x => x.startsWith(`--${n}=`)); return a ? a.slice(n.length + 3) : d; }, flag = n => args.includes(`--${n}`);
if (flag("help")) { console.log("node scripts/credit-run/run.js [--budget=95] [--hunt=25] [--second=uw.edu|uwaterloo.ca] [--finish]\n--hunt=0 skips the bug hunt. --finish stops spending and saves the sets made so far."); process.exit(0); }
for (const a of args) if (!/^--(budget|hunt|second)=.+$|^--finish$/.test(a)) { console.error(`Unknown option ${a}. Try --help.`); process.exit(2); }

const sh = (cmd, a, o = {}) => cp.spawnSync(cmd, a, {cwd: ROOT, encoding: "utf8", shell: WIN && cmd !== "git" && cmd !== process.execPath, maxBuffer: 1 << 28, ...o});
const git = (...a) => { const r = sh("git", a); if (r.status) throw new Error(`git ${a.join(" ")}: ${(r.stderr || r.stdout || "").trim()}`); return r.stdout.trim(); };
const say = (...m) => console.log(`[${new Date().toTimeString().slice(0, 5)}]`, ...m), usd = n => "$" + n.toFixed(2), sleep = ms => new Promise(r => setTimeout(r, ms));
const die = m => { console.error("\n" + m); process.exit(1); };

const [maj, min] = process.versions.node.split(".").map(Number);
if (maj < 22 || (maj === 22 && min < 12)) die(`This needs Node 22.12 or newer (you have ${process.versions.node}): https://nodejs.org`);
if (!fs.existsSync(path.join(HERE, "node_modules", "@anthropic-ai", "sdk"))) {
  say("Installing what this needs (once)...");
  if (sh("npm", ["install", "--no-audit", "--no-fund"], {cwd: HERE, stdio: "inherit"}).status) die("npm install failed. Fix the error above and run this again.");
}
const Anthropic = require("@anthropic-ai/sdk"), L = require("./lib.js"), P = require("./plan.js"), seeds = require("../gen-seed-sets.js");

/* ---- state: everything paid for is on disk, so a stopped run picks up where it was ---- */
fs.mkdirSync(STATE, {recursive: true});
const file = n => path.join(STATE, n), readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch (e) { return d; } };
const writeJson = (f, v) => { fs.writeFileSync(f + ".tmp", JSON.stringify(v)); fs.renameSync(f + ".tmp", f); };
const st = readJson(file("state.json"), {spend: {}, avg: {}, steps: {}, hunts: {}});
const save = () => writeJson(file("state.json"), st);
if (!st.settings) st.settings = {budget: Number(opt("budget", 95)), hunt: Number(opt("hunt", 25)), second: opt("second", "uw.edu")};
else for (const k of ["budget", "hunt"]) if (opt(k)) st.settings[k] = Number(opt(k));
const {budget: BUDGET, hunt: HUNT, second: SECOND} = st.settings;
if (!(BUDGET >= 10) || !(HUNT >= 0) || HUNT > BUDGET - 10) die("--budget needs to be at least 10, and --hunt at most the budget less 10.");
if (SECOND === "ubc.ca" || !P.AREAS[SECOND]) die("--second is uw.edu (University of Washington) or uwaterloo.ca (Waterloo).");
const spent = () => Object.values(st.spend).reduce((a, b) => a + b, 0), charge = (what, n, hold) => { st.spend[what] = (st.spend[what] || 0) + n; if (!hold) save(); };

/* ---- talking to the API ---- */
let client; const KINDS = {find: 0.22, write: 0.09, check: 0.08, fix: 0.08}; // batch-price guesses, replaced by what the test measures
const est = kind => { const a = st.avg[kind]; return a && a.n >= 2 ? a.sum / a.n : KINDS[kind]; };
function bill(kind, m, batch) {
  if (!m || !m.usage) return;
  const its = !batch && Array.isArray(m.usage.iterations) && m.usage.iterations.some(i => i.type === "fallback_message") ? m.usage.iterations : null;
  const paid = its ? its.reduce((a, i) => a + L.costOf(i, i.model || m.model, false), 0) + L.costOf({server_tool_use: m.usage.server_tool_use}, m.model, false) : L.costOf(m.usage, m.model, batch);
  charge(kind, paid, batch); // a batch is saved once, with its answers
  if (!its) { const a = st.avg[kind] = st.avg[kind] || {sum: 0, n: 0}; a.sum += L.costOf(m.usage, m.model, true); a.n++; if (!batch) save(); }
}
const broke = e => e instanceof Anthropic.APIError && (e.status === 401 || e.status === 402 || e.status === 403 || /credit balance|spend(ing)? limit|usage limit/i.test(e.message || ""));
// One request right now, at full price: the test, and anything a batch left unfinished. A declined request is answered by a second model.
async function live(kind, params, first) {
  let messages = params.messages, m = first, content = [];
  for (let i = 0; i < 4; i++) {
    if (!m) {
      m = await client.beta.messages.stream({...params, messages, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default"}).finalMessage();
      bill(kind, m, false);
    }
    content = content.concat(m.content);
    if (m.stop_reason !== "pause_turn") break;
    messages = [...messages, {role: "assistant", content: m.content}]; m = null;
  }
  return {...(m || {stop_reason: "pause_turn"}), content};
}
async function pool(items, n, fn) { let i = 0; await Promise.all(Array.from({length: Math.min(n, items.length)}, async () => { while (i < items.length) await fn(items[i++]); })); }

/* One stage: items are {id, params, good(message) -> value or null}. Returns {id: value}. */
async function stage(name, kind, items, {now} = {}) {
  const f = file(`${name}.json`), step = st.steps[name] = st.steps[name] || {}, got = readJson(f, {}), values = {};
  if (!items.length) return values;
  const by = new Map(items.map(x => [x.id, x]));
  if (!step.done) {
    if (now) {
      await pool(items.filter(x => !got[x.id]), 6, async x => { try { got[x.id] = await live(kind, x.params); writeJson(f, got); } catch (e) { if (broke(e)) throw e; say(`  ${x.id}: ${e.message}`); } });
    } else {
      if (!step.batch) {
        const b = await client.messages.batches.create({requests: items.map(x => ({custom_id: x.id, params: x.params}))});
        step.batch = b.id; save(); say(`${name}: ${items.length} requests sent (${b.id})`);
      } else say(`${name}: waiting for ${step.batch}`);
      let b, last = Date.now(), down = 0;
      for (;;) {
        try { b = await client.messages.batches.retrieve(step.batch); down = 0; } catch (e) { if (e.status && e.status < 500 && e.status !== 429 && e.status !== 408 || ++down > 60) throw e; await sleep(POLL); continue; }
        if (b.processing_status === "ended") break;
        const c = b.request_counts;
        if (Date.now() - last > 5 * 60e3) { last = Date.now(); say(`${name}: ${c.succeeded + c.errored} of ${items.length} done`); }
        await sleep(POLL);
      }
      const res = {}, why = {};
      for await (const r of await client.messages.batches.results(step.batch)) { if (r.result.type === "succeeded") res[r.custom_id] = r.result.message; else { const k = r.result.type === "errored" ? JSON.stringify(r.result.error.error || r.result.error).slice(0, 200) : r.result.type; why[k] = (why[k] || 0) + 1; } }
      for (const k in why) say(`  ${why[k]} request(s) didn't run: ${k}`);
      for (const [id, m] of Object.entries(res)) bill(kind, m, true);
      Object.assign(got, res);
    }
    writeJson(f, got); step.done = true; save();
  }
  const fail = () => items.filter(x => { const v = got[x.id] ? x.good(got[x.id]) : null; if (v) values[x.id] = v; return !v; });
  let bad = fail();
  if (bad.length && !step.retried && !st.stop) {
    // full price here, so only a handful, and only with money to spare
    const again = bad.slice(0, Math.min(25, Math.floor((BUDGET - spent()) * 0.1 / (est(kind) * 2))));
    if (again.length) say(`${name}: trying ${again.length} of ${bad.length} incomplete answers again`);
    await pool(again, 6, async x => { const old = got[x.id]; try { got[x.id] = await live(kind, x.params, old && old.stop_reason === "pause_turn" ? old : null); writeJson(f, got); } catch (e) { if (broke(e)) throw e; say(`  ${x.id}: ${e.message}`); } });
    step.retried = true; save(); bad = fail();
  }
  say(`${name}: ${items.length - bad.length} of ${items.length} usable. Spent so far: ${usd(spent())}`);
  return values;
}
const POLL = Number(process.env.CREDIT_RUN_POLL_MS) || 30e3;

/* ---- the library ---- */
const existing = () => fs.readdirSync(path.join(ROOT, "seed-sets")).filter(f => /\.json$/.test(f) && !/^credit-run-/.test(f)).sort().flatMap(f => readJson(path.join(ROOT, "seed-sets", f), []).map((s, i) => ({...s, file: f, i})));
async function find(name, list, taken, o) {
  const got = await stage(name, "find", list.map(q => ({id: q.id, params: L.discoverReq(q.key, q.focus, q.n, q.have), good: m => { const out = L.parseOut(m); return out && {out, urls: [...L.searchedUrls(m)]}; }})), o);
  return list.flatMap(q => got[q.id] ? L.keepCourses(q.key, got[q.id].out, new Set(got[q.id].urls), taken).filter(c => !/okanagan/i.test(c.source_url)).map(c => ({...c, from: q.id})) : []);
}
const cid = c => L.courseId(c).replace(/[^a-z0-9_-]/g, "-").slice(0, 60);
async function make(name, courses, o) {
  const w = await stage(`${name}-write`, "write", courses.map(c => ({id: cid(c), params: L.writeReq(c), good: m => { const out = L.parseOut(m), cards = out && L.cleanCards(out.cards); return cards && cards.length >= L.MIN_CARDS ? {...out, cards} : null; }})), o);
  const ready = courses.filter(c => w[cid(c)]);
  const k = await stage(`${name}-check`, "check", ready.map(c => { const cards = w[cid(c)].cards; return {id: cid(c), params: L.checkReq(c, cards), good: m => { const out = L.parseOut(m); return L.checkedAll(out, cards.length) ? out : null; }}; }), o);
  const made = []; let cut = 0;
  for (const c of ready) if (k[cid(c)]) { const s = L.finishSet(c, w[cid(c)], k[cid(c)]); cut += k[cid(c)].problems.length; if (s) made.push(s); }
  st.made = (st.made || []).filter(x => x.name !== name).concat({name, sets: made, cut, asked: courses.length}); save();
  return made;
}
async function checkExisting() {
  if (st.existingChecked) return;
  const sets = existing(), id = s => cid(s);
  const r = await stage("existing", "fix", sets.map(s => ({id: id(s), params: L.fixReq(s, s.cards), good: m => { const out = L.parseOut(m); return L.checkedAll(out, s.cards.length) ? out : null; }})));
  const todo = sets.map(s => ({s, fixes: ((r[id(s)] || {}).problems || []).filter((p, i, a) => a.findIndex(q => q.card === p.card) === i).map(p => ({...p, front: L.tidy(p.new_front), back: L.tidy(p.new_back)}))})).filter(x => x.fixes.length);
  // the corrections are checked too, by a fresh reader; one that doesn't pass isn't used, and is listed for you instead
  const c = await stage("existing-confirm", "check", todo.map(({s, fixes}) => ({id: id(s), params: L.checkReq(s, fixes), good: m => { const out = L.parseOut(m); return L.checkedAll(out, fixes.length) ? out : null; }})));
  st.fixes = todo.flatMap(({s, fixes}) => fixes.map((p, i) => { const k = c[id(s)], old = s.cards[p.card - 1]; return {file: s.file, i: s.i, n: p.card, course: `${s.course_code} (${s.school_key})`, kind: p.kind, why: p.why, old: {front: old.front, back: old.back}, now: {front: p.front, back: p.back}, ok: !!k && L.cardOk(p) && !k.problems.some(q => q.card === i + 1)}; }));
  st.existingChecked = Object.keys(r).length; save();
}
const huntLeft = () => st.huntsDone ? 0 : Math.max(0, HUNT - (st.spend.hunt || 0)), SPARE = Math.max(1, BUDGET * 0.03);
const room = () => Math.floor((BUDGET - SPARE - spent() - huntLeft()) / ((est("write") + est("check")) * 1.12));
async function library(hunting) {
  const have = existing(), taken = new Set(have.map(L.courseId).concat(st.test.map(L.courseId)));
  await Promise.all([checkExisting(), (async () => {
    if (st.pool) return;
    if (!st.searches) {
      const finds = L.searches(1, SECOND, []).length * est("find"), n = Math.max(20, Math.floor((BUDGET - SPARE - spent() - huntLeft() - 101 * est("fix") - 3 - finds) / ((est("write") + est("check")) * 1.12)));
      st.searches = L.searches(n, SECOND, have.concat(st.test)); save(); say(`Aiming for about ${n} new sets.`);
    }
    st.pool = await find("find-courses", st.searches, taken); save();
    say(`Found ${st.pool.length} real courses on the universities' own sites.`);
  })()]);
  const done = [...st.test];
  for (let w = 1; w <= 8; w++) {
    let courses = st.steps[`wave${w}-plan`];
    if (!courses) {
      let n = room();
      if (n < 8 && !st.huntsDone) { await hunting; n = room(); } // what the bug hunt didn't use goes to more sets
      if (w === 1) n = Math.max(1, Math.floor(n * 0.7));           // the first wave measures the real batch price
      if (n < (w === 1 ? 1 : 8)) break;
      courses = L.pickCourses(st.pool, done, n, SECOND);
      if (!courses.length) break;
      st.steps[`wave${w}-plan`] = courses; save();
    }
    done.push(...courses);
    await make(`wave${w}`, courses);
  }
}

/* ---- the bug hunt: Claude Code with your key, one session an area ---- */
const huntPrompt = ([id, what, where]) => `You are looking for real bugs in one area of Studyboard, a student planner (this repository): ${what}. A quality review in December 2026 (PRO-QUALITY-REVIEW-2026-12.md) listed it as not tested. Start with: ${where}.

Find what would hurt a student: lost or corrupted work, wrong results, crashes, dead ends, a feature that says it did something it didn't, and layouts that break on a phone. Read the code closely, then prove each suspicion by running it. The browser tests (tests/*.e2e.js, run with node) show how to drive the real app with made-up data; AI replies are stubbed there.

For each bug you can reproduce: fix it at its cause in src/, add a check to the area's existing test file that fails before the fix and passes after, and match the style of the code around it. Run node scripts/app-files.js if the app needs rebuilding, the area's tests, and npm run lint. Then commit that fix on its own with a message saying what a student saw and what changed.

Limits: don't loosen, skip or delete tests. Don't change prices, plan limits, sign-in, SQL files, seed-sets/ or scripts/credit-run/. Don't add dependencies. Don't push. Leave design and wording preferences alone. A fix you aren't sure of is better described than made. You have a fixed budget for this session, so commit each fix as soon as it is verified.

Finish with a report for the owner, in Markdown without a top heading: each bug fixed (what a student saw, the cause, the file, how it was verified), then anything found but not fixed and why, then what you tried that worked correctly. If you found no bugs, say so.`;
function claudeRun(prompt, usdCap) {
  const pkg = path.join(HERE, "node_modules", "@anthropic-ai", "claude-code"), bin = path.join(pkg, Object.values(readJson(path.join(pkg, "package.json")).bin)[0]);
  const env = {...process.env, ANTHROPIC_API_KEY: client.apiKey}; for (const k of Object.keys(env)) if (/^CLAUDE/.test(k) || k === "ANTHROPIC_AUTH_TOKEN") delete env[k];
  const a = ["--bare", "-p", "--output-format", "json", "--model", st.huntModel, "--fallback-model", L.MODEL, "--max-budget-usd", String(usdCap), "--settings", path.join(HERE, "hunt-settings.json")];
  const js = /\.(c|m)?js$/.test(bin);
  return new Promise(res => {
    const p = cp.spawn(js ? process.execPath : bin, js ? [bin, ...a] : a, {cwd: ROOT, env, stdio: ["pipe", "pipe", "pipe"]}); let out = "", err = "";
    kids.add(p); p.stdout.on("data", d => { out += d; }); p.stderr.on("data", d => { err += d; });
    p.on("error", e => { err += e.message; }); p.on("close", () => { kids.delete(p); let j = null; try { j = JSON.parse(out); if (Array.isArray(j)) j = j.find(x => x.type === "result"); } catch (e) { /* not JSON: handled as a failure */ } res({j, err: err.slice(-500)}); });
    p.stdin.on("error", () => {}); p.stdin.end(prompt);
  });
}
const kids = new Set();
async function hunts() {
  if (!HUNT || st.huntsDone) { st.huntsDone = true; return; }
  if (!st.huntReady) {
    say("Bug hunt: installing the app's own test tools (a few minutes, in the background)");
    const bg = (c, a) => new Promise(r => { const p = cp.spawn(c, a, {cwd: ROOT, shell: WIN, stdio: ["ignore", fs.openSync(file("install.log"), "a"), fs.openSync(file("install.log"), "a")]}); kids.add(p); p.on("error", () => r(1)); p.on("close", x => { kids.delete(p); r(x); }); });
    if (!fs.existsSync(path.join(ROOT, "node_modules", "playwright")) && await bg("npm", ["ci", "--ignore-scripts", "--no-audit", "--no-fund"])) { say("Bug hunt skipped: npm ci failed (scripts/credit-run/state/install.log). Its money goes to flashcards."); st.huntsDone = true; save(); return; }
    if (!process.env.PW_CHROMIUM && !fs.existsSync("/opt/pw-browsers/chromium")) await bg("npx", ["playwright", "install", "chromium"]);
    try { await client.models.retrieve(L.HUNT_MODEL); st.huntModel = L.HUNT_MODEL; } catch (e) { st.huntModel = L.MODEL; }
    st.huntReady = true; save();
  }
  for (const h of P.HUNTS) {
    if (st.hunts[h[0]]) continue;
    const left = P.HUNTS.filter(x => !st.hunts[x[0]]).length, cap = Math.floor((HUNT - (st.spend.hunt || 0)) / left * 100) / 100;
    if (cap < 1) break;
    // anything a stopped session left half done
    setAside(h[0]);
    const from = git("rev-parse", "HEAD"); say(`Bug hunt: ${h[1]} (up to ${usd(cap)})`);
    const {j, err} = await claudeRun(huntPrompt(h), cap);
    charge("hunt", j && typeof j.total_cost_usd === "number" ? j.total_cost_usd : cap); // no figure: count all of it
    const patch = setAside(h[0]), commits = git("log", "--format=%h %s", `${from}..HEAD`);
    st.hunts[h[0]] = {what: h[1], report: j && !j.is_error && j.result || "", note: j && !j.is_error ? "" : `The session ended early (${j ? j.subtype || "error" : err || "no answer"}).`, commits, patch}; save();
    say(`Bug hunt: ${h[1]}: ${commits ? commits.split("\n").length : 0} fix(es)`);
    if (!j) break;
  }
  st.huntsDone = true; save();
}
// Unfinished edits are kept as a patch, not in the branch. Only ever on the run's own branch, which started clean.
function setAside(id) {
  if (git("branch", "--show-current") !== st.branch || !git("status", "--porcelain")) return "";
  git("add", "-A"); const d = sh("git", ["diff", "--cached", "--binary"]).stdout, f = file(`unfinished-${id}-${Date.now()}.patch`); fs.writeFileSync(f, d); git("reset", "--hard", "-q"); return path.basename(f);
}

/* ---- saving it all ---- */
function finish() {
  if (git("branch", "--show-current") !== st.branch) die(`Switch back to the run's branch first: git switch ${st.branch}`);
  const dir = path.join(ROOT, "seed-sets"), sets = (st.made || []).flatMap(m => m.sets), fixes = st.fixes || [];
  for (const f of fs.readdirSync(dir)) if (/^credit-run-\d+\.json$/.test(f)) fs.unlinkSync(path.join(dir, f));
  for (let i = 0; i * 40 < sets.length; i++) fs.writeFileSync(path.join(dir, `credit-run-${i + 1}.json`), JSON.stringify(sets.slice(i * 40, i * 40 + 40), null, 1) + "\n");
  for (const f of new Set(fixes.filter(x => x.ok).map(x => x.file))) {
    const p = path.join(dir, f), text = fs.readFileSync(p, "utf8"), j = JSON.parse(text);
    // replaced in place, never removed: a card's id is its position in the set
    for (const x of fixes) if (x.ok && x.file === f) { const c = j[x.i].cards[x.n - 1]; c.front = x.now.front; c.back = x.now.back; }
    fs.writeFileSync(p, JSON.stringify(j, null, 1) + (text.endsWith("\n") ? "\n" : ""));
  }
  const gen = sh(process.execPath, ["scripts/gen-seed-sets.js"]); if (gen.status) die("gen-seed-sets.js failed:\n" + gen.stderr);
  const t = sh(process.execPath, ["tests/seed-sets.test.js"]), pass = !t.status;
  let unit = ""; const code = Object.values(st.hunts).some(h => h.commits);
  if (code) { say("Running the unit tests over the bug fixes"); const r = sh("npm", ["test"]); unit = r.status ? "**Some unit tests fail.** Compare with main before merging:\n\n```\n" + (r.stdout + r.stderr).trim().split("\n").slice(-25).join("\n") + "\n```" : "All unit tests pass."; }
  const by = {}; sets.forEach(s => { by[s.school_key] = (by[s.school_key] || 0) + 1; });
  const q = s => String(s).replace(/\n/g, " "), used = fixes.filter(x => x.ok), look = fixes.filter(x => !x.ok);
  const md = ["# Credit run", "", `Spent ${usd(spent())} of ${usd(BUDGET)}, from the usage the API reported: ${Object.entries(st.spend).map(([k, v]) => `${k} ${usd(v)}`).join(", ")}. The Claude Console has the exact figure.`, "",
    "## New flashcard sets", "", `${sets.length} sets, ${sets.reduce((a, s) => a + s.cards.length, 0)} cards. Written by one request and checked by another; ${(st.made || []).reduce((a, m) => a + m.cut, 0)} doubtful cards were removed. AI-checked, not checked by a person: look over a few before publishing. ${pass ? "The seed-sets test passes." : "**The seed-sets test fails:** " + q((t.stderr || t.stdout).slice(0, 600))}`, "",
    ...Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, n]) => `- ${k} (${n}): ${sets.filter(s => s.school_key === k).map(s => `[${s.course_code}](${s.source_url})`).join(", ")}`), "",
    "## Corrections to the published sets", "", `${st.existingChecked || 0} sets read. ${used.length} cards corrected, each correction checked again. ${look.length} listed for you, not changed.`, "",
    ...used.map(x => `- **${x.course}, card ${x.n}** (${x.kind}): ${q(x.why)}\n  - Was: ${q(x.old.front)} / ${q(x.old.back)}\n  - Now: ${q(x.now.front)} / ${q(x.now.back)}`), "",
    ...(look.length ? ["### Look at these yourself", "", "The suggested correction didn't pass its own check, so the card is as it was.", "", ...look.map(x => `- **${x.course}, card ${x.n}** (${x.kind}): ${q(x.why)}\n  - Card: ${q(x.old.front)} / ${q(x.old.back)}`), ""] : []),
    "## Bug hunt", "", ...(Object.keys(st.hunts).length ? [unit, "", ...Object.values(st.hunts).flatMap(h => [`### ${h.what[0].toUpperCase() + h.what.slice(1)}`, "", h.note + (h.patch ? ` Unfinished edits: scripts/credit-run/state/${h.patch}` : ""), "", h.commits ? "Commits:\n\n" + h.commits.split("\n").map(c => "- " + c).join("\n") : "No commits.", "", h.report, ""])] : ["Not run."]), ""].join("\n").replace(/\n{3,}/g, "\n\n");
  fs.writeFileSync(path.join(ROOT, "CREDIT-RUN-REPORT.md"), md);
  git("add", "-A", "seed-sets", "CREDIT-RUN-REPORT.md", ...fs.readdirSync(ROOT).filter(f => /^supabase-seed-sets(-\d+)?\.sql$/.test(f)));
  if (sh("git", ["diff", "--cached", "--quiet"]).status) git("commit", "-q", "-m", `Flashcard library: ${sets.length} new sets, ${used.length} corrected cards`);
  return {sets, used, pass};
}

/* ---- asking ---- */
const ask = q => new Promise(r => { const i = readline.createInterface({input: process.stdin, output: process.stdout}); let a = ""; i.question(q, x => { a = x; i.close(); }); i.on("close", () => r(a.trim())); });
const yes = async q => /^y(es)?$/i.test(await ask(q + " (y/n) "));
function askHidden(q) {
  if (!process.stdin.isTTY) return ask(q);
  return new Promise(r => { process.stdout.write(q); let s = ""; const i = process.stdin; i.setRawMode(true); i.resume(); i.setEncoding("utf8");
    const on = d => { for (const ch of d) { if (ch === "\r" || ch === "\n") { i.setRawMode(false); i.pause(); i.off("data", on); process.stdout.write("\n"); return r(s.trim()); } if (ch === "\u0003") { i.setRawMode(false); process.stdout.write("\n"); process.exit(130); } if (ch === "\u007f" || ch === "\b") s = s.slice(0, -1); else if (ch >= " ") s += ch; } }; i.on("data", on); });
}
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => { kids.forEach(k => k.kill()); console.log("\nStopped. Batches already sent keep going. Run the same command again to carry on, or add --finish to save what's done."); process.exit(130); });

async function main() {
  delete st.stop;
  if (!st.branch) {
    if (git("status", "--porcelain", "--untracked-files=no")) die("This folder has uncommitted changes. Commit or stash them first, or use the fresh-copy command in scripts/credit-run/README.md.");
    const base = `credit-run-${new Date().toISOString().slice(0, 10)}`; let b = base, i = 2; while (!sh("git", ["rev-parse", "-q", "--verify", `refs/heads/${b}`]).status) b = `${base}-${i++}`;
    git("switch", "-q", "-c", b); st.branch = b; save();
  } else if (git("branch", "--show-current") !== st.branch) die(`This run is on the branch ${st.branch}. Switch to it first: git switch ${st.branch}`);
  if (!flag("finish")) {
    const schools = fs.readdirSync(ROOT).filter(f => /^supabase-schools.*\.sql$/.test(f)).map(f => fs.readFileSync(path.join(ROOT, f), "utf8")).join("\n");
    for (let i = P.SCHOOLS.length - 1; i >= 0; i--) if (!schools.includes(`'${P.SCHOOLS[i][0]}'`)) { say(`${P.SCHOOLS[i][0]} isn't in the school list, left out`); P.SCHOOLS.splice(i, 1); }
    const key = process.env.ANTHROPIC_API_KEY || await askHidden("Paste your Anthropic API key (it stays hidden and isn't saved): ");
    if (!key) die("No key given.");
    client = new Anthropic({apiKey: key, authToken: null, maxRetries: 5});
    try { await client.messages.countTokens({model: L.MODEL, messages: [{role: "user", content: "hi"}]}); } catch (e) { die(`The API didn't accept that key: ${e.message}`); }
    if (process.platform === "darwin") cp.spawn("caffeinate", ["-i", "-w", String(process.pid)], {stdio: "ignore"}).on("error", () => {});
    if (!st.approved) {
      say("Test: 10 real sets, a few minutes, about $3 to $5");
      const have = existing(), all = L.searches(1, SECOND, have), t = [["ubc.ca", 5], [SECOND, 3], ["utoronto.ca", 2]].map(([k, n]) => ({...all.find(x => x.key === k), id: `test-${k.replace(/\W/g, "-")}`, n, take: n}));
      if (!st.test) { const found = await find("test-find", t, new Set(have.map(L.courseId)), {now: true}); st.test = t.flatMap(q => found.filter(c => c.from === q.id).slice(0, q.take)); if (!st.test.length) die("The test found no courses, so nothing else was started. Send the lines above to Claude."); save(); }
      const made = await make("test", st.test, {now: true});
      if (!made.length) die("The test made no usable sets, so nothing else was started. Send the lines above to Claude.");
      const f = file("SAMPLE.md"); fs.writeFileSync(f, made.map(s => `# ${s.name}\n\n${s.course_name}, ${s.school_key}: ${s.source_url}\n\n${s.cards.map(c => `- **${c.front}**\n  ${c.back}`).join("\n")}`).join("\n\n"));
      for (const s of made) console.log(`\n${s.name} (${s.cards.length} cards)\n  Q: ${s.cards[0].front}\n  A: ${s.cards[0].back}`);
      const per = (est("write") + est("check")) * 1.12, n = Math.max(0, Math.floor((BUDGET - SPARE - spent() - HUNT - 101 * est("fix") - 3 - L.searches(1, SECOND, []).length * est("find")) / per));
      console.log(`\nTest: ${made.length} sets, ${usd(spent())} spent. Every card: ${f}\n\nThe full run, up to ${usd(BUDGET)} in all:\n  - checks the 101 published sets\n  - makes about ${n} more sets: 45% UBC, 20% ${SECOND === "uw.edu" ? "University of Washington" : "Waterloo"}, 35% other universities\n  - ${HUNT ? `hunts for bugs in 5 areas (${usd(HUNT)}), running code and tests on this computer` : "no bug hunt"}\nIt asks nothing else until it's done. Keep this computer awake and this window open.\n`);
      if (!await yes("Start the full run?")) { console.log("Nothing more will be spent. Run the same command to be asked again, or add --finish to save the test sets."); return; }
      st.approved = true; save();
    }
    const hunting = hunts().catch(e => { say(`Bug hunt stopped: ${e.message}`); st.huntsDone = true; save(); });
    try { await library(hunting); } catch (e) {
      if (!broke(e)) { kids.forEach(k => k.kill()); die(`Stopped: ${e.message}\nNothing paid for is lost. Run the same command to carry on, or add --finish to save what's done.`); }
      say(`The API won't take more work (${e.message}). Saving what's done.`); st.stop = true;
    }
    await hunting;
  }
  const r = finish();
  console.log(`\nDone. ${r.sets.length} new sets, ${r.used.length} corrected cards, ${usd(spent())} spent.\nRead CREDIT-RUN-REPORT.md. Nothing is published or merged.${r.pass ? "" : "\nThe seed-sets test fails: see the report."}\n`);
  if (await yes(`Push the branch ${st.branch} to GitHub (no pull request, nothing goes live)?`)) { const p = sh("git", ["push", "-u", "origin", st.branch], {stdio: "inherit"}); console.log(p.status ? `The push failed. Try: git push -u origin ${st.branch}` : "Pushed."); }
}
main().then(() => process.exit(0), e => { kids.forEach(k => k.kill()); die(`Stopped: ${e.message}\nRun the same command again to carry on.`); });
