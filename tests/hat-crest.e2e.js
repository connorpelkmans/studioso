// node tests/hat-crest.e2e.js
// Ruby (City of Gold's macaw) wears hats on her head, not above it, and her head feathers go under a hat that covers them (they stuck out
// round it) while an open crown or a tiara still shows them
const fs = require("fs"), path = require("path"), http = require("http"), assert = require("assert");
const {chromium, executablePath} = require("./pw"), PS = require("./pack-server"), ENT = require("./ent-token-fixture");
const root = path.join(__dirname, ".."); let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
(async () => {
  const server = http.createServer((q, r) => {
    let p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") p = "/index.html";
    const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, {"content-type": {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml"}[path.extname(f)] || "application/octet-stream"});
    if (p === "/bundle/app.js") return r.end(ENT.patchApp(fs.readFileSync(f, "utf8")));
    if (p === "/index.html") return r.end(require("../scripts/csp").apply(require("../scripts/app-files").stamp(fs.readFileSync(f, "utf8"))));
    r.end(fs.readFileSync(f));
  });
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const browser = await chromium.launch({executablePath});
  try {
    const ctx = await browser.newContext(); await ctx.addInitScript(() => { window.__SB_TEST = true; [["studioso:sb", '"local"'], ["sb:onboarded", "1"], ["studioso:welcomed", "1"]].forEach(k => localStorage.setItem(k[0], k[1])); });
    await ctx.route(/supabase\.co\/(?!functions\/v1\/theme-pack|storage)/, r => r.abort()); await PS.route(ctx, () => ({kind: "session", ttl: 3600}));
    const page = await ctx.newPage(); await page.goto(`http://localhost:${server.address().port}/`);
    await page.waitForFunction(() => window.SBPACKS && window.__sbComp, null, {timeout: 30000});
    const r = await page.evaluate(async () => {
      if (!(await SBPACKS.want("cityofgold"))) return null; await new Promise(q => setTimeout(q, 200));
      const box = document.createElement("div"); box.style.cssText = "position:fixed;left:0;top:0;width:120px;height:120px"; document.body.appendChild(box);
      const look = (id, wear) => { box.innerHTML = SBCOMP.rigSvg(id, {wear}); const h = wear[0] && box.querySelector(".cp-acc-" + wear[0]); return {crest: !!box.querySelector(".cp-crest"), bottom: h ? h.getBoundingClientRect().bottom - box.getBoundingClientRect().top : 0}; };
      const m = "cityofgold-macaw", out = {none: look(m, []), specs: look(m, ["glasses"])};
      for (const h of ["set-nursecap", "tophat", "beanie", "cap", "hat", "wizard", "crown", "tiara", "halo"]) out[h] = look(m, [h]);
      out.oro = look("cityofgold-jaguar", ["set-nursecap"]); box.remove(); return out;
    });
    ok(r, "her theme's pack opens");
    ok(r.none.crest && r.specs.crest, "she has her head feathers with no hat on");
    ok(["set-nursecap", "tophat", "beanie", "cap", "hat", "wizard"].every(h => !r[h].crest), "a hat that covers her head covers the feathers");
    ok(["crown", "tiara", "halo"].every(h => r[h].crest), "an open crown, a tiara or a halo leaves them showing");
    ok(r["set-nursecap"].bottom >= r.oro.bottom, `a hat sits down on her head: ${r["set-nursecap"].bottom.toFixed(1)}, ${r.oro.bottom.toFixed(1)} on Oro`);
    console.log("hat-crest.e2e: " + n + " checks passed");
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
