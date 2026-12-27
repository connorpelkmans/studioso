// node tests/ai-e4b.e2e.js: the stronger on-device AI (Gemma 4 E4B, src/js/01-ai-device.js). The model and its engine are stood in
// for (this machine has no graphics chip): a small file served with Range requests in its place, and a stand-in worker. Checks
// Studyboard's side: who's offered it, the download in parts (picked up again after a stop), switching to it when it's all there,
// what it's sent and how answers come back, and Remove.
const {chromium, executablePath} = require("./pw");
const path = require("path"), fs = require("fs"), http = require("http"), crypto = require("crypto");
const ROOT = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".wasm": "application/wasm"};
const SIZE = 5 * 1024 * 1024 + 12345, PART = 1024 * 1024, FILE = Buffer.alloc(SIZE, 7);
// the stand-in file's SHA-256, whole and per part, as E4B.sha256 and E4B.parts hold the real one's
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const SUMS = {sha256: sha(FILE), parts: Array.from({length: Math.ceil(SIZE / PART)}, (_, i) => sha(FILE.subarray(i * PART, Math.min(SIZE, (i + 1) * PART)))).join("")};
let ranges = 0, mirrorHits = 0, refused = false, tampered = false;
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x");
  const mm = /^\/mirror\/c(\d{4})\.bin$/.exec(u.pathname);
  if (mm) { mirrorHits++; const k = +mm[1], C = PART / 4, a = k * C, b = Math.min(SIZE, a + C);
    if (k === 5 && !refused) { refused = true; res.writeHead(503); res.end(); return; }
    // (once, a piece with the wrong bytes: a server that was tampered with, or a broken copy)
    if (k === 2 && !tampered) { tampered = true; res.writeHead(200, {"content-length": b - a, "access-control-allow-origin": "*"}); res.end(Buffer.alloc(b - a, 9)); return; }
    if (a >= SIZE) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, {"content-length": b - a, "access-control-allow-origin": "*"}); res.end(FILE.subarray(a, b)); return; }
  if (u.pathname === "/model.litertlm") {
    const m = /bytes=(\d+)-(\d+)/.exec(req.headers.range || ""); ranges++;
    if (!m) { res.writeHead(200, {"content-length": SIZE}); res.end(FILE); return; }
    const a = +m[1], b = Math.min(SIZE - 1, +m[2]); setTimeout(() => { res.writeHead(206, {"content-range": `bytes ${a}-${b}/${SIZE}`, "content-length": b - a + 1}); res.end(FILE.subarray(a, b + 1)); }, 400); return;
  }
  let f; try { f = path.join(ROOT, decodeURIComponent(u.pathname)); } catch (e) { res.writeHead(400); res.end(); return; }
  if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
let fails = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}`, b = await chromium.launch({executablePath});
  const open = async (stub, keep) => {
    const ctx = keep || await b.newContext({viewport: {width: 1100, height: 850}, serviceWorkers: "block"});
    await ctx.addInitScript(([s, base, size, part, sums]) => {
      window.__SB_TEST = true; window.__SB_DEVICE_AI_TEST = true; window.__asked = [];
      // the browser's storage estimate stood in too: a test browser's quota depends on the machine it runs on (CI's Chromium
      // reported less than the 1 GB to spare that the download asks for, so it stopped at "Not enough free space"). A computer
      // with room unless the test says how much is free (s.free, in bytes)
      { const free = s.free == null ? 64 * 1073741824 : s.free; StorageManager.prototype.estimate = async () => ({quota: free, usage: 0}); }
      // a stand-in worker: answers every request with the shape it was asked for
      const worker = () => { const w = {onmessage: null, postMessage(m){ setTimeout(() => {
        if (m.t === "load") { window.__loaded = {size: m.model && m.model.size, wasm: m.wasm}; w.onmessage({data: {t: "loaded", id: m.id}}); }
        if (m.t === "ask") { window.__asked.push({system: m.system, text: m.text, schema: m.schema}); w.onmessage({data: {t: "partial", id: m.id, n: 40}}); w.onmessage({data: {t: "done", id: m.id, text: JSON.stringify({answer: "E4B ANSWER", found: true, followUps: [], actions: []})}}); }
      }, 20); }, terminate(){} }; return w; };
      window.__SB_E4B_STUB = Object.assign({worker, noBg: true, file: Object.assign({url: base + "/model.litertlm", size, part, sha256: sums.sha256, parts: sums.parts, mirror: "", chunk: part / 4}, s.file || {})}, (() => { const c = Object.assign({}, s); delete c.file; return c; })());
      if (s.returning && !localStorage.getItem("coursework:v2")) localStorage.setItem("coursework:v2", JSON.stringify({v: 2, updated: 1, tasks: [], files: [], notes: [], events: [], decks: [], settings: {}, courses: [{id: "c1", name: "Biology", code: "BIO 110", color: "#3B6FE0"}]}));
      localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studyboard:whatsNew", JSON.stringify({v: "9.9.9"}));
    }, [stub, base, SIZE, PART, SUMS]);
    const p = await ctx.newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(e.message));
    await p.goto(base + "/index.html"); await p.waitForFunction(() => window.SBCOMPTAB && window.__sbDevAI, null, {timeout: 30000}); await p.waitForTimeout(1500);
    return {ctx, p};
  };
  const state = p => p.evaluate(() => { const D = window.__sbDevAI.state; return {e4b: D.e4b, kind: D.kind, status: D.status, pct: D.e4bPct, on: localStorage.getItem("studyboard:e4bOn")}; });
  const aiRow = async p => { await p.evaluate(() => { const x = document.createElement("button"); x.dataset.act = "ai-settings"; document.body.appendChild(x); x.click(); x.remove(); }); await p.waitForTimeout(400); return p.evaluate(() => (document.querySelector("dialog[open]") || {}).innerText || ""); };

  // 1. A computer that can't run it: never offered
  { const R = await open({fits: false});
    ok(!(await state(R.p)).e4b, "a computer without 16 GB or a capable graphics chip isn't offered it");
    ok(!/stronger free AI/.test(await aiRow(R.p)), "and AI Features doesn't mention it");
    await R.ctx.close(); }

  // 2. A computer that can: offered once (a note, never a blocking question), and in AI Features
  const ctx = await b.newContext({viewport: {width: 1100, height: 850}, serviceWorkers: "block"});
  // (someone already using Studyboard: a new student is asked on Get Your Free AI Ready instead, below)
  let R = await open({fits: true, returning: true}, ctx);
  let s = await state(R.p);
  ok(s.e4b === "eligible", "a 16 GB computer with a capable graphics chip can have it: " + JSON.stringify(s));
  await R.p.waitForTimeout(4500);
  ok(!(await R.p.$("dialog[open]")) && !/stronger free AI/.test(await R.p.evaluate(() => (document.querySelector("#toast.show") || {}).innerText || "")), "nothing pops up by itself: it's offered when an AI button is tapped, or in AI Features");
  const row = await aiRow(R.p);
  ok(/This computer can run a stronger free AI/.test(row) && /Download in the Background/.test(row), "AI Features offers it too");
  // 2b. Not enough free space: it says so, and downloads nothing
  { const F = await open({fits: true, returning: true, free: 512 * 1048576}), r0 = ranges;
    await aiRow(F.p); await F.p.click('[data-e4b="get"]');
    await F.p.waitForFunction(() => window.__sbDevAI.state.e4b === "full", null, {timeout: 10000}).catch(() => {});
    const t = await F.p.evaluate(() => (document.getElementById("e4bLive") || {}).innerText || "");
    ok(/Not enough free space for the stronger free AI/.test(t) && ranges === r0, "without enough free space it says so and downloads nothing: " + t.slice(0, 60));
    await F.ctx.close(); }
  // 3. Download: in parts; stopped part-way, it picks up where it stopped (no part fetched twice)
  await R.p.click('[data-e4b="get"]');
  await R.p.waitForFunction(() => window.__sbDevAI.state.e4bPct > 0.3, null, {timeout: 20000}).catch(() => {});
  { const t = await R.p.evaluate(() => (document.getElementById("e4bLive") || {}).innerText || ""); ok(/Downloading the stronger free AI: [1-9]\d?%/.test(t), "the open AI Features sheet shows the download and its percentage as it goes: " + t.slice(0, 60)); }
  await R.p.evaluate(() => localStorage.setItem("studyboard:e4bOn", "0")); await R.p.waitForTimeout(800);
  const mid = await state(R.p), r1 = ranges;
  ok(mid.pct > 0 && mid.pct < 1, "it downloads in parts: " + Math.round(mid.pct * 100) + "% before the stop");
  await R.p.close();
  R = await open({fits: true, returning: true}, ctx);
  await R.p.evaluate(() => { localStorage.setItem("studyboard:e4bOn", "1"); }); await R.p.reload(); await R.p.waitForFunction(() => window.SBCOMPTAB, null, {timeout: 30000});
  // (ready first, then it switches over: waited for together, as a slow machine takes a moment between them)
  await R.p.waitForFunction(() => { const st = window.__sbDevAI.state; return st.e4b === "ready" && st.kind === "litert" && st.status === "available"; }, null, {timeout: 30000}).catch(() => {});
  s = await state(R.p);
  const parts = Math.ceil(SIZE / PART);
  ok(s.e4b === "ready" && s.kind === "litert" && s.status === "available", "next time, it finishes and switches over by itself: " + JSON.stringify(s));
  ok(ranges <= parts + 2, `no part was downloaded twice: ${ranges} requests for ${parts} parts`);
  // 4. Using it: the whole file goes to the engine, and answers come back in the shape asked for
  const ans = await R.p.evaluate(async () => { const r = await window.__sbDevAI.call({system: "Answer.", parts: [{text: "What is osmosis?"}], schema: {type: "OBJECT", properties: {answer: {type: "STRING"}}, required: ["answer"]}}); return {data: r.data, model: r.model}; });
  const L = await R.p.evaluate(() => ({loaded: window.__loaded, asked: window.__asked[0]}));
  ok(ans.data && ans.data.answer === "E4B ANSWER" && ans.model === "gemma-4-e4b", "requests go to E4B and its answer is read: " + JSON.stringify(ans));
  ok(L.loaded && L.loaded.size === SIZE, "the engine gets the whole downloaded file: " + JSON.stringify(L.loaded && L.loaded.size));
  ok(L.loaded && L.loaded.wasm.length === 1 && L.loaded.wasm[0] === base + "/vendor/litertlm-0.19.0/wasm", "its engine comes only from Studyboard's own copy, no other site: " + JSON.stringify(L.loaded && L.loaded.wasm));
  // (the copy: LiteRT-LM 0.19.0's JSPI builds, unmodified, each under the website's 25 MiB file limit; see its README.txt)
  for (const [f, h] of Object.entries({"litertlm_wasm_internal.js": "8321869658bc057ea60efe5ec8434f04a7fc73f8c4a8bc5227b10e0b6cf01b60", "litertlm_wasm_internal.wasm": "1ee8e196c237bf75713df477da6701ab8c55028577ce017eb13cbbae92cc10dd",
    "litertlm_wasm_compat_internal.js": "39319049578f30d0e6abaff32734e7c938179a6840a8dd4b0c2fc984ca70e433", "litertlm_wasm_compat_internal.wasm": "4e70ba9621c0e8b7096bc2866703d2206eaa799b9ace7a8fa787807653c13a4b"})) {
    const p = path.join(ROOT, "vendor/litertlm-0.19.0/wasm", f), buf = fs.existsSync(p) ? fs.readFileSync(p) : Buffer.alloc(0);
    ok(buf.length > 0 && buf.length < 25 * 1024 * 1024 && sha(buf) === h, `${f} is the unmodified LiteRT-LM 0.19.0 file and fits the website's file limit (${(buf.length / 1048576).toFixed(1)} MiB)`);
  }
  ok(L.asked && /check every fact you use against what you were given/.test(L.asked.system) && /Answer with JSON only/.test(L.asked.system), "and it's told to check itself against what it was given");
  ok(/Stronger free AI is on/.test(await aiRow(R.p)), "AI Features says it's on, with Remove");
  // 5. Remove: the files go, and the computer goes back to what it had
  await R.p.click('[data-e4b="remove"]'); await R.p.waitForTimeout(800);
  s = await state(R.p);
  const left = await R.p.evaluate(async () => (await caches.keys()).includes("studyboard-ai-e4b"));
  ok(s.e4b === "eligible" && s.kind !== "litert" && !left, "Remove deletes it and goes back to the AI it had: " + JSON.stringify(s));
  // 5b. Pause really pauses (the parts mid-download used to finish and put the row back to Downloading); Resume carries on;
  //     Stop ends it and removes what this download saved
  await aiRow(R.p); await R.p.click('[data-e4b="get"]');
  await R.p.waitForFunction(() => window.__sbDevAI.state.e4bPct > 0.15, null, {timeout: 20000}).catch(() => {});
  await R.p.click('#e4bLive [data-e4b="stop"]'); await R.p.waitForTimeout(300);
  const p0 = (await state(R.p)).pct, rq0 = ranges; await R.p.waitForTimeout(2500);
  const ps = await state(R.p), prow = await R.p.evaluate(() => document.getElementById("e4bLive").innerText);
  ok(ps.e4b === "paused" && ps.pct === p0 && ps.pct > 0 && ps.pct < 1 && ranges === rq0, `Pause stops the download where it is (${Math.round(p0 * 100)}%, no more parts asked for): ` + JSON.stringify(ps));
  ok(/paused at \d+%/i.test(prow) && /Resume/.test(prow) && /Stop/.test(prow), "and says so, with Resume and Stop: " + prow.replace(/\s+/g, " ").slice(0, 90));
  await R.p.click('#e4bLive [data-e4b="get"]');
  await R.p.waitForFunction(p => window.__sbDevAI.state.e4bPct > p, p0, {timeout: 20000}).catch(() => {});
  ok((await state(R.p)).pct > p0, "Resume carries on from there");
  await R.p.waitForSelector('#e4bLive [data-e4b="cancel"]', {timeout: 5000}).catch(() => {});
  await R.p.click('#e4bLive [data-e4b="cancel"]'); await R.p.waitForFunction(() => window.__sbDevAI.state.e4b === "eligible", null, {timeout: 8000}).catch(() => {});
  const cs = await state(R.p), cleft = await R.p.evaluate(async () => (await caches.keys()).includes("studyboard-ai-e4b"));
  ok(cs.e4b === "eligible" && !cs.pct && !cleft && cs.on === "0", "Stop ends the download and removes what it saved: " + JSON.stringify(cs));
  ok(!R.p.errs.length, "no page errors: " + R.p.errs.join(" | "));
  await ctx.close();
  // 6. Get Your Free AI Ready: before Set Up Your Semester (and the first Create with AI), once; Get It Ready starts the download
  //    and the setup carries on right after
  { const c2 = await b.newContext({viewport: {width: 1100, height: 850}, serviceWorkers: "block"});
    await c2.addInitScript(() => { window.__SB_AI_READY_TEST = true; });
    const P = await open({fits: true}, c2), p = P.p;
    await p.evaluate(() => window.SBSEM.open());
    await p.waitForSelector("dialog[open] .ai-ready-sheet", {timeout: 5000}).catch(() => {});
    const page = await p.evaluate(() => (document.querySelector("dialog[open]") || {}).innerText || "");
    ok(/Get Your Free AI Ready/.test(page) && /free AI helper that runs right on this computer/.test(page) && /in the background/.test(page) && /3\.3 GB/.test(page) && /Get It Ready/.test(page), "the setup starts with a friendly page about getting the free AI ready: " + page.replace(/\n/g, " ").slice(0, 200));
    ok(!/warning|risk|danger|large file/i.test(page), "nothing scary in it");
    await p.click('[data-ready="yes"]'); await p.waitForTimeout(800);
    const after = await p.evaluate(() => ({setup: /Set Up Your Semester/.test((document.querySelector("dialog[open]") || {}).innerText || ""), on: localStorage.getItem("studyboard:e4bOn"), st: window.__sbDevAI.state.e4b}));
    ok(after.setup && after.on === "1" && /downloading|ready/.test(after.st), "Get It Ready starts the download and goes straight on to the setup: " + JSON.stringify(after));
    await p.evaluate(() => { const d = document.querySelector("dialog[open]"); if (d) d.close(); window.SBSEM.open({restart: true}); }); await p.waitForTimeout(500);
    ok(!(await p.$("dialog[open] .ai-ready-sheet")), "it's asked once: the next time, the setup opens straight away");
    ok(!p.errs.length, "no page errors: " + p.errs.join(" | "));
    await c2.close(); }
  // 6b. Someone already using Studyboard with no AI working: the first AI button they tap shows the page, then does its job
  { const c4 = await b.newContext({viewport: {width: 1100, height: 850}, serviceWorkers: "block"});
    await c4.addInitScript(() => { window.__SB_AI_READY_TEST = true; });
    const P = await open({fits: true, returning: true}, c4), p = P.p;
    await p.evaluate(() => { const x = document.createElement("button"); x.id = "tapAI"; x.textContent = "Create with AI"; x.dataset.act = "fc-ai-cards"; x.style.cssText = "position:fixed;top:10px;left:300px;z-index:99999"; document.body.appendChild(x); });
    await p.click("#tapAI"); await p.waitForTimeout(500);
    ok(!!(await p.$("dialog[open] .ai-ready-sheet")), "an existing user's first AI tap shows Get Your Free AI Ready");
    await p.click('[data-ready="yes"]'); await p.waitForTimeout(800);
    const t1 = await p.evaluate(() => ({go: !!document.querySelector("dialog[open] #aiGo"), toast: (document.querySelector("#toast.show") || {}).innerText || "", on: localStorage.getItem("studyboard:e4bOn")}));
    ok(t1.on === "1" && (t1.go || /still getting ready/.test(t1.toast)), "Get It Ready starts the download, then the button carries on (or says the AI is still getting ready): " + JSON.stringify(t1));
    await p.evaluate(() => { const d = document.querySelector("dialog[open]"); if (d) d.close(); });
    await p.waitForFunction(() => window.__sbDevAI.state.e4b === "ready", null, {timeout: 30000}).catch(() => {});
    await p.click("#tapAI"); await p.waitForTimeout(500);
    ok(!(await p.$("dialog[open] .ai-ready-sheet")) && !!(await p.$("dialog[open] #aiGo")), "only once: the next tap goes straight to it");
    ok(!p.errs.length, "no page errors: " + p.errs.join(" | "));
    await c4.close(); }
  // 7. Not Now: offered once more, as one line on the setup's last step, and never again
  { const c3 = await b.newContext({viewport: {width: 1100, height: 850}, serviceWorkers: "block"});
    await c3.addInitScript(() => { window.__SB_AI_READY_TEST = true; });
    const P = await open({fits: true}, c3), p = P.p;
    await p.evaluate(() => window.SBSEM.open()); await p.waitForSelector("dialog[open] .ai-ready-sheet", {timeout: 5000}).catch(() => {});
    await p.click('[data-ready="no"]'); await p.waitForTimeout(600);
    ok(await p.evaluate(() => localStorage.getItem("studyboard:e4bOn") !== "1"), "Not Now downloads nothing");
    const week = () => p.evaluate(() => { const d = document.querySelector("dialog[open]"); if (d) d.close(); window.SBSEM.open(); });
    await p.evaluate(() => { const st = JSON.parse(localStorage.getItem("studyboard:semSetup") || "null"); });
    // straight to the last step
    await p.evaluate(() => { const d = document.querySelector("dialog[open]"); for (let i = 0; i < 6 && d; i++) { const n = [...d.querySelectorAll("button")].find(x => /^(Next|Skip This Step)$/.test(x.textContent.trim())); if (!n) break; n.click(); } });
    await p.waitForTimeout(800);
    let line = await p.evaluate(() => (document.querySelector(".ai-ready-line") || {}).innerText || "");
    ok(/Want the free AI helper ready/.test(line) && /Get It Ready/.test(line), "the last step offers it once more, in one line: " + line.replace(/\n/g, " "));
    await p.evaluate(() => { const d = document.querySelector("dialog[open]"); if (d) d.close(); }); await p.reload(); await p.waitForFunction(() => window.SBSEM && window.__sbDevAI, null, {timeout: 30000}); await p.waitForTimeout(1200);
    await p.evaluate(() => window.SBSEM.open({restart: true})); await p.waitForTimeout(500);
    ok(!(await p.$("dialog[open] .ai-ready-sheet")), "and after that the page isn't shown again");
    ok(!p.errs.length, "no page errors: " + p.errs.join(" | "));
    await c3.close(); }
  // 8. Studyboard's own copy first, Hugging Face when a piece of it doesn't come through; the result is the same file
  { const before = ranges; const M = await open({fits: true, returning: true, file: {mirror: base + "/mirror/"}});
    await M.p.evaluate(() => { localStorage.setItem("studyboard:e4bOn", "1"); }); await M.p.reload(); await M.p.waitForFunction(() => window.__sbDevAI, null, {timeout: 30000});
    // AI Features open while it finishes: both boxes end up saying the same AI
    await M.p.evaluate(() => { const x = document.createElement("button"); x.dataset.act = "ai-settings"; document.body.appendChild(x); x.click(); x.remove(); });
    await M.p.waitForFunction(() => window.__sbDevAI.state.e4b === "ready", null, {timeout: 60000}).catch(() => {});
    const st = await state(M.p);
    const same = await M.p.evaluate(async () => { const c = await caches.open("studyboard-ai-e4b"), ks = (await c.keys()).sort((a, b) => +new URL(a.url).searchParams.get("studyboard-part") - +new URL(b.url).searchParams.get("studyboard-part"));
      const parts = await Promise.all(ks.map(async k => new Uint8Array(await (await c.match(k)).arrayBuffer()))); return {n: parts.length, bytes: parts.reduce((a, p) => a + p.length, 0), all7: parts.every(p => p.every(x => x === 7))}; });
    ok(st.e4b === "ready" && mirrorHits > 0 && same.bytes === SIZE && same.all7, `downloads from Studyboard's own copy (${mirrorHits} files), whole and correct: ${JSON.stringify(same)}`);
    await M.p.waitForTimeout(1500);
    await M.p.evaluate(() => { const d = document.querySelector("dialog[open]"); if (d) d.close(); const x = document.createElement("button"); x.dataset.act = "ai-settings"; document.body.appendChild(x); x.click(); x.remove(); }); await M.p.waitForTimeout(500);
    { const top = await M.p.evaluate(() => (document.getElementById("aiDevName") || {}).innerText || ""), low = await M.p.evaluate(() => (document.getElementById("e4bLive") || {}).innerText || "");
      ok(/Gemma 4 E4B/.test(top) && /Stronger free AI is on/.test(low), "AI Features names E4B in its top box once it's on, matching the box below: " + top + " | " + low.slice(0, 30)); }
    ok(refused && ranges - before >= 1, `a piece the copy refused came from Hugging Face instead (${ranges - before} range requests)`);
    ok(tampered && same.all7, "a piece with the wrong bytes isn't kept: its part didn't match the expected file, so it was fetched again and the result is the right file");
    await M.p.close(); }
  // 9. A copy from before parts were checked as they arrived, with one wrong part: checked once before it's used, the wrong part is
  //    removed and downloaded again, and only then is E4B used
  { const c9 = await b.newContext({viewport: {width: 1100, height: 850}, serviceWorkers: "block"});
    let P = await open({fits: true, returning: true}, c9);
    await P.p.evaluate(async ([url, size, part]) => { const c = await caches.open("studyboard-ai-e4b");
      for (let i = 0; i * part < size; i++) { const n = Math.min(size, (i + 1) * part) - i * part; await c.put(new Request(`${url}?studyboard-part=${i}`), new Response(new Uint8Array(n).fill(i === 3 ? 9 : 7))); }
      localStorage.setItem("studyboard:e4bOn", "1"); localStorage.removeItem("studyboard:e4bChecked"); }, [base + "/model.litertlm", SIZE, PART]);
    const r9 = ranges; await P.p.reload(); await P.p.waitForFunction(() => window.__sbDevAI, null, {timeout: 30000});
    // (ready first, then it switches over: waited for together, as in 3.)
    await P.p.waitForFunction(() => { const st = window.__sbDevAI.state; return st.e4b === "ready" && st.kind === "litert"; }, null, {timeout: 30000}).catch(() => {});
    const st = await state(P.p), got = await P.p.evaluate(async () => { const c = await caches.open("studyboard-ai-e4b"); const ks = await c.keys(); let all7 = true; for (const k of ks) { const u = new Uint8Array(await (await c.match(k)).arrayBuffer()); if (!u.every(x => x === 7)) all7 = false; } return {n: ks.length, all7, mark: localStorage.getItem("studyboard:e4bChecked")}; });
    ok(st.e4b === "ready" && st.kind === "litert" && got.all7 && ranges - r9 === 1 && /^1:/.test(got.mark || ""), `the wrong part was found, removed and downloaded again (${ranges - r9} part), then it was used: ` + JSON.stringify({st, got}));
    ok(!P.p.errs.length, "no page errors: " + P.p.errs.join(" | "));
    await c9.close(); }
  // 10. A start that fails: for this visit when it's anything but graphics memory (offline after an update, say), and its files can
  //     always be removed; a worker that never loads, or Stop, doesn't leave the question waiting
  { const c10 = await b.newContext({viewport: {width: 1100, height: 850}, serviceWorkers: "block"});
    const P = await open({fits: true, returning: true, ready: true}, c10), p = P.p;
    const ask = (how, stopAt) => p.evaluate(async ([how, stopAt]) => {
      window.__SB_E4B_STUB.model = new Blob(["model"]);   // (all its files are here)
      window.__SB_E4B_STUB.worker = () => { const w = {onmessage: null, onerror: null, terminate(){}, postMessage(m){ if (m.t !== "load") return; setTimeout(() => { if (how === "script") w.onerror({message: "failed to load worker.js"}); else if (how !== "silent") w.onmessage({data: {t: "error", id: 0, message: how}}); }, 20); }}; return w; };
      const ac = new AbortController(); if (stopAt) setTimeout(() => ac.abort(), stopAt);
      const r = await Promise.race([window.__sbDevAI.call({system: "", parts: [{text: "hi"}], schema: {type: "OBJECT", properties: {answer: {type: "STRING"}}}, signal: ac.signal}).then(() => "answered", e => e.code), new Promise(r => setTimeout(() => r("still waiting"), 6000))]);
      return {r, flag: localStorage.getItem("studyboard:e4bFail") || ""}; }, [how, stopAt]);
    const fresh = async () => { await p.reload(); await p.waitForFunction(() => window.SBCOMPTAB && window.__sbDevAI, null, {timeout: 30000}); await p.waitForFunction(() => window.__sbDevAI.state.e4b, null, {timeout: 8000}).catch(() => {}); await p.waitForTimeout(500); };
    let x = await ask("silent", 300); ok(x.r === "aborted" && (await state(p)).kind === "litert", "Stop works while it's still starting: " + JSON.stringify(x));
    await fresh();
    for (const how of ["TypeError: Failed to fetch", "script"]) {
      x = await ask(how); let st = await state(p); const row = await aiRow(p);
      ok(x.r === "device-failed" && !x.flag && st.kind !== "litert", `a failed start (${how}) says so and isn't remembered: ` + JSON.stringify([x, st]));
      ok(/didn't start this time/.test(row) && /Try Again/.test(row) && /Remove It/.test(row), "AI Features says it's tried again next time, with Remove");
      await fresh(); st = await state(p); ok(st.kind === "litert" && st.e4b === "ready", "and it is, the next time Studyboard opens: " + JSON.stringify(st)); }
    // "1" was written for any failed start before: it no longer keeps the AI off
    await p.evaluate(() => localStorage.setItem("studyboard:e4bFail", "1")); await fresh(); ok((await state(p)).kind === "litert", "one that was turned off for good by an earlier version comes back");
    x = await ask("Failed to allocate memory for buffer"); ok(x.r === "device-failed" && x.flag === "big", "one that doesn't fit is remembered: " + JSON.stringify(x));
    await p.evaluate(async u => { const c = await caches.open("studyboard-ai-e4b"); await c.put(new Request(u + "?studyboard-part=0"), new Response("x")); }, base + "/model.litertlm");
    await fresh(); { const st = await state(p), row = await aiRow(p); ok(st.kind !== "litert" && st.e4b === "big" && /didn't fit/.test(row) && /Remove It/.test(row), "it isn't used the next time, and its files can still be removed: " + JSON.stringify(st)); }
    await p.click('#e4bLive [data-e4b="again"]'); await p.waitForTimeout(500); ok((await state(p)).kind === "litert", "Try Again uses it again");
    await p.click('#e4bLive [data-e4b="remove"]'); await p.waitForTimeout(800); ok(!(await p.evaluate(async () => (await caches.keys()).includes("studyboard-ai-e4b"))), "Remove It removes its files");
    ok(!p.errs.length, "no page errors: " + p.errs.join(" | "));
    await c10.close(); }
  // 6. The service worker keeps the downloaded models on an update (it used to delete every cache but its own)
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  ok(/caches\.delete\(k\)/.test(sw) && /\^\(studyboard\|studioso\)-v\\d\+\$/.test(sw), "an app update clears only the app's own old caches, never a downloaded model");
  await b.close(); server.close();
  console.log(`\n${n - fails}/${n} passed`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
