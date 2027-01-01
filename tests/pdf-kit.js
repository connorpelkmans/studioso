// What the newer PDF browser tests share: the app served with Pro on, a page with PDFs in it, and reading what was saved
/* global state */
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const csp = require("../scripts/csp");
const root = path.join(__dirname, "..");
const SHOTS = process.env.PDE_SHOTS || "";
let count = 0;
const ok = (c, m) => { count++; assert(c, m); console.log("ok -", m); };
function serve(pro){
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html";
    const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
    const mime = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".woff2": "font/woff2", ".wasm": "application/wasm"};
    res.writeHead(200, {"content-type": mime[path.extname(f)] || "application/octet-stream"});
    if (p === "/index.html" || /^\/bundle\/[^/]+\.js$/.test(p)) { const t = fs.readFileSync(f, "utf8"); res.end((/\.html$/.test(p) ? csp.apply : String)(pro === false ? t : t.replace("const PRO_ENFORCED = true;", "const PRO_ENFORCED = false;"))); return; }
    fs.createReadStream(f).pipe(res);
  });
  return new Promise(r => server.listen(0, () => r({server, base: "http://localhost:" + server.address().port + "/"})));
}
// files: [[fileId, name, bytes], …]. Runs fn on a desktop and a phone side by side (sizes: which)
async function run(files, fn, o){
  o = o || {}; const {server, base} = await serve(o.pro), browser = await chromium.launch({executablePath}), errs = [];
  const seed = Object.assign({v: 2, updated: 1, decks: [], notes: [], settings: {}, courses: [{id: "c1", name: "Biology", code: "BIO101", color: "#3B6FE0"}], tasks: [],
    files: files.map(([id, name, b]) => ({id, name, courseId: "c1", folderId: "other", kind: "file", taskIds: [], desc: "", url: "", revs: [{assetId: "a-" + id, name, size: b.length, type: /\.pdf$/i.test(name) ? "application/pdf" : "application/octet-stream", at: 1}]}))}, o.seed || {});
  const walk = async (w, h) => {
    const phone = w < 600, tag = phone ? "phone: " : "desktop: ";
    const ctx = await browser.newContext(Object.assign({viewport: {width: w, height: h}, hasTouch: phone, isMobile: phone, deviceScaleFactor: SHOTS ? 2 : 1, serviceWorkers: "block", acceptDownloads: true}, o.ctx || {}));
    await ctx.addInitScript(seed => { try { if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("coursework:v2", JSON.stringify(seed)); for (const [k, v] of [["sb:onboarded", "1"], ["studioso:welcomed", "1"], ["studioso:sb", JSON.stringify("local")], ["studyboard:tour", "1"], ["studyboard:pdrView", "page"]]) localStorage.setItem(k, v); } } catch (e) {} }, seed);
    if (o.init) await ctx.addInitScript(o.init);
    const page = await ctx.newPage(); page.setDefaultTimeout(15000);
    page.on("pageerror", e => errs.push(tag + e.message)); page.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errs.push(tag + m.text()); });
    await page.goto(base); await page.waitForFunction(() => window.__sbProStudy);
    await page.evaluate(() => {
      const T = window.__sbProStudy; Object.defineProperty(window, "state", {get: () => T.state(), configurable: true}); let n = 0;
      T.caps.assets = {upload: async f => { const id = "up" + ++n; await T.idbSet("pdf:" + id, f); return {id, sizeBytes: f.size}; }, getUrl: async id => "blob:" + id, delete: async id => { (window.__gone = window.__gone || []).push(id); }};
    });
    await page.waitForTimeout(300);
    for (const [id, , b] of files) await page.evaluate(([k, b64]) => window.__sbProStudy.idbSet("pdf:" + k, new Blob([Uint8Array.from(atob(b64), c => c.charCodeAt(0))], {type: "application/pdf"})), ["a-" + id, Buffer.from(b).toString("base64")]);
    const K = {page, ctx, phone, base, ok: (c, m) => ok(c, tag + m),
      act: (a, id) => page.evaluate(([a, id]) => { const b = document.createElement("button"); b.dataset.act = a; if (id != null) b.dataset.id = id; document.body.appendChild(b); b.click(); b.remove(); }, [a, id]),
      shot: async name => { if (SHOTS) { fs.mkdirSync(SHOTS, {recursive: true}); await page.screenshot({path: path.join(SHOTS, `${name}-${phone ? "phone" : "desktop"}.png`)}); } },
      // the question on screen: its title, or null
      asked: () => page.evaluate(() => { const d = document.querySelector("#askDlg[open] h2"); return d ? d.textContent : null; }),
      ask: re => page.waitForFunction(s => new RegExp(s).test((document.querySelector("#askDlg[open] h2") || {}).textContent || ""), re.source),
      toast: re => page.waitForFunction(s => [...document.querySelectorAll("#toast,.toast,[role=status]")].some(x => new RegExp(s).test(x.textContent || "")), re.source),
      down: async go => { const [d] = await Promise.all([page.waitForEvent("download"), go()]), s = await d.createReadStream(), parts = []; for await (const c of s) parts.push(c); return {name: d.suggestedFilename(), bytes: new Uint8Array(Buffer.concat(parts))}; },
      open: async id => { await page.evaluate(() => { const d = window.__sbProStudy.dlg(); if (d.open) d.close(); }); await K.act("pdr-open", id); },
      ready: () => page.waitForSelector(".pdr-page .textLayer span"),
      revs: id => page.evaluate(id => state.files[id].revs.length, id),
      // the bytes of a file's newest version
      bytes: id => page.evaluate(async id => { const f = state.files[id], b = await window.__sbProStudy.idbGet("pdf:" + f.revs[f.revs.length - 1].assetId), u = new Uint8Array(await (b instanceof Blob ? b.arrayBuffer() : b)); let s = ""; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); }, id).then(s => new Uint8Array(Buffer.from(s, "base64"))),
      waitRev: async (id, n) => { await page.waitForFunction(([id, n]) => state.files[id].revs.length === n, [id, n], {timeout: 30000}); }
    };
    await fn(K); await ctx.close();
  };
  try { await Promise.all((o.sizes || [[1280, 900], [390, 844]]).map(([w, h]) => walk(w, h))); ok(!errs.length, "no errors in the page: " + errs.join(" | ")); console.log(`\n${count} checks passed`); }
  finally { await browser.close(); server.close(); }
}
let pdfjs = null;
// a saved PDF as PDF.js (a different program from the one that wrote it) reads it: {pages: [{text, items}], n}; password: to open it
async function read(bytes, password){
  if (!pdfjs) pdfjs = await import(path.join(root, "node_modules", "pdfjs-dist", "legacy", "build", "pdf.mjs"));
  const doc = await pdfjs.getDocument(Object.assign({data: Uint8Array.from(bytes), disableFontFace: true, isEvalSupported: false, verbosity: 0}, password != null ? {password} : {})).promise, pages = [];
  for (let n = 1; n <= doc.numPages; n++) { const tc = await (await doc.getPage(n)).getTextContent(), items = tc.items.filter(i => i.str.trim()).map(i => ({s: i.str, x: i.transform[4], y: i.transform[5], w: i.width, fs: Math.hypot(i.transform[2], i.transform[3])})); pages.push({items, text: items.map(i => i.s).join(" ")}); }
  return {pages, n: doc.numPages, doc};
}
module.exports = {run, read, ok, serve, root, main: p => p.catch(e => { console.error("FAIL:", (e && e.stack) || e); process.exit(1); })};
