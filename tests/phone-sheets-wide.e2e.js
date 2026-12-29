// node tests/phone-sheets-wide.e2e.js: on a phone, no window opens squeezed to the left. Windows come up from the bottom across the whole
// screen; one that sets its own width for a computer also overrode that, and sat at the left with a strip of the page showing beside it
// (Scan to PDF, PDF tools). Every window the app's styles name is opened empty and measured, so a new one is checked too
const http = require("http"), path = require("path"), fs = require("fs"), assert = require("assert"), {chromium, executablePath} = require("./pw");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const js = fs.readdirSync(path.join(__dirname, "..", "src", "js")).filter(f => /\.js$/.test(f)).map(f => fs.readFileSync(path.join(__dirname, "..", "src", "js", f), "utf8")).join("\n");
// windows made in code: createElement("dialog") and the id and class given to it on the same line
const MADE = js.split("\n").filter(l => l.includes('createElement("dialog")')).map(l => ({id: (l.match(/\.id = "([^"]+)"/) || [])[1] || "", cls: (l.match(/\.className = "([^"]+)"/) || [])[1] || "", inner: ""}));
const ROOT = path.join(__dirname, ".."), MIME = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".png": "image/png"};
// (served, not opened as a file: a page opened as a file can't read its own stylesheet's rules)
const server = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p === "/") p = "/index.html"; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); r.end(fs.readFileSync(f)); });
(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const browser = await chromium.launch({executablePath});
  try {
    for (const width of [320, 390, 620]) {
      const page = await (await browser.newContext({viewport: {width, height: 844}, isMobile: true, hasTouch: true, serviceWorkers: "block"})).newPage();
      await page.addInitScript(() => { window.__SB_TEST = true; for (const [k, v] of [["studioso:sb", '"local"'], ["sb:onboarded", "1"], ["studyboard:tour", "done"], ["studioso:welcomed", "1"]]) localStorage.setItem(k, v); });
      await page.goto(`http://127.0.0.1:${server.address().port}/index.html`); await page.waitForFunction(() => window.__sbSync && window.SBPRESENT); await page.waitForTimeout(500);
      const r = await page.evaluate(MADE => {
        const list = MADE.slice(), seen = new Set(list.map(x => JSON.stringify(x))), add = x => { const k = JSON.stringify(x); if (!seen.has(k)) { seen.add(k); list.push(x); } };
        const walk = rules => { for (const u of rules) { if (u.cssRules && u.cssRules.length) walk(u.cssRules); if (!u.selectorText || !/dialog/.test(u.selectorText)) continue;
          for (const m of u.selectorText.matchAll(/dialog((?:[.#][\w-]+)*)/g)) if (m[1]) add({id: (m[1].match(/#([\w-]+)/) || [])[1] || "", cls: [...m[1].matchAll(/\.([\w-]+)/g)].map(x => x[1]).join(" "), inner: ""});
          for (const m of u.selectorText.matchAll(/:has\(\s*>?\s*((?:\.[\w-]+)+)\s*\)/g)) add({id: "", cls: "", inner: [...m[1].matchAll(/\.([\w-]+)/g)].map(x => x[1]).join(" ")}); } };
        for (const s of document.styleSheets) { try { walk(s.cssRules); } catch (e) {} }
        const bad = [], names = [];
        for (const x of list) {
          const d = document.createElement("dialog"); if (x.id) d.id = x.id; d.className = x.cls; d.innerHTML = `<div class="sheet ${x.inner}"><div class="sheet-body">Text</div></div>`; document.body.append(d);
          d.style.animation = "none"; d.style.transition = "none"; d.showModal(); const b = d.getBoundingClientRect(), nm = [x.id && "#" + x.id, x.cls, x.inner && "has " + x.inner].filter(Boolean).join(" "); d.close(); d.remove();
          names.push(nm); if (b.width && (Math.abs(b.left - (innerWidth - b.right)) > 1.5 || b.left < -1)) bad.push(`${nm} (${Math.round(b.left)} to ${Math.round(b.right)})`); }
        return {bad, names};
      }, MADE);
      if (width === 320) console.log(r.names.length + " windows: " + r.names.join(", "));
      if (process.env.SHOW) console.log(r.bad.join("; "));
      ok(r.names.length > 38 && !r.bad.length, `${width}px: all ${r.names.length} windows sit even on both sides ` + r.bad.join("; "));
    }
    console.log("phone-sheets-wide.e2e: " + n + " checks passed");
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e.message || e); process.exit(1); });
