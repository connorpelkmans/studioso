// node tests/stats-names.e2e.js: website/stats/names.js (the stats page's names for themes and companions) matches the app.
// UPDATE=1 writes the file again after a theme or companion is added or renamed
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert"), vm = require("vm");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, ".."), FILE = path.join(root, "website/stats/names.js");
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css"}[path.extname(f)] || "application/octet-stream"});
  // every theme, before the app sets aside the ones that aren't out yet or belong to Founders
  res.end(/^\/bundle\/[^/]+\.js$/.test(p) ? fs.readFileSync(f, "utf8").replace("const HIDDEN_THEMES = [", "window.__allSkins = SKINS.map(s => [s.id, s.name]); const HIDDEN_THEMES = [") : fs.readFileSync(f));
});
(async () => {
  await new Promise(r => server.listen(0, r)); const browser = await chromium.launch({executablePath});
  try {
    const ctx = await browser.newContext({serviceWorkers: "block"});
    await ctx.addInitScript(() => { window.__SB_TEST = true; localStorage.setItem("coursework:v2", JSON.stringify({v: 2, updated: 1, settings: {}, courses: [], tasks: []})); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); });
    const page = await ctx.newPage(); await page.goto("http://localhost:" + server.address().port + "/"); await page.waitForFunction(() => window.__sbComp && window.SBCOMP && window.__allSkins, null, {timeout: 30000});
    const now = await page.evaluate(() => { const nm = Object.fromEntries(SBCOMP.all().map(c => [c.id, c.name])); return {themes: Object.fromEntries(window.__allSkins), companions: Object.fromEntries(__sbComp.themes().map(t => [t.theme, t.ids.map(i => nm[i])]))}; });
    assert(Object.keys(now.themes).length > 80 && Object.keys(now.companions).length > 80 && Object.values(now.companions).flat().every(Boolean), "the app's themes and companions all have names");
    const line = o => Object.entries(o).map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n");
    if (process.env.UPDATE) fs.writeFileSync(FILE, `// The stats page's names for themes and companions (each theme's companions in order; themes without a set use "plain").\n// Made from the app by UPDATE=1 node tests/stats-names.e2e.js\nwindow.STYLE_NAMES = {\n  themes: {\n${line(now.themes)}\n  },\n  companions: {\n${line(now.companions)}\n  }\n};\n`);
    const box = {window: {}}; vm.runInNewContext(fs.readFileSync(FILE, "utf8"), box);
    assert.deepStrictEqual(JSON.parse(JSON.stringify(box.window.STYLE_NAMES)), now, "website/stats/names.js is out of date: run UPDATE=1 node tests/stats-names.e2e.js");
    console.log(`ok - names.js has the app's ${Object.keys(now.themes).length} themes and ${Object.values(now.companions).flat().length} companions`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e.message || e); process.exit(1); });
