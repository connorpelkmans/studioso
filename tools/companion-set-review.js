// Every companion in the Signature Sets: contact sheets to look at, plus a pixel check of each piece
//   node tools/companion-set-review.js --out <dir> [--sets id,id] [--only <companion ids|themes>] [--rows 14] [--cell 130] [--no-sheets] [--no-check] [--by-set|--by-companion [--cols 20] [--flags <set-flags.txt>]] [--list]
// Loads every theme's pack (as scripts/theme-stills.js does), then draws each companion bare and in each set (the whole set worn
// together), and checks each piece alone the way tools/companion-wear-review.js does: vis (share not hidden), on (share on the
// character), out (share outside the 120x120 drawing), gap (pixels off the character) and face (share of the eyes and mouth covered).
// --by-set draws one sheet per set instead (set-<id>.png: every companion wearing it, --cols across), each cell outlined in red
// where a set-flags.txt (this run's, or --flags) flags one of its pieces on that companion. --by-companion: one sheet per companion
// (comp-<id>.png: bare, then every set on it, --cols across). --no-check skips the pixel check.
// --list prints every theme (id, name, group, hidden) and its companions, then stops.
"use strict";
const http = require("http"), fs = require("fs"), path = require("path");
const {chromium, executablePath} = require("../tests/pw");
const ENT = require("../tests/ent-token-fixture"), PS = require("../tests/pack-server");
const root = path.join(__dirname, "..");
const args = process.argv.slice(2), arg = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const OUT = arg("--out") || "/tmp/set-review", LIST = args.includes("--list");
const CELL = Number(arg("--cell")) || 130;
const CHECK = !args.includes("--no-check"), BYSET = args.includes("--by-set"), BYCOMP = args.includes("--by-companion"), COLS = Number(arg("--cols")) || 20, FLAGS = arg("--flags");
const ONLY = (arg("--only") || "").split(",").filter(Boolean), SETS = (arg("--sets") || "").split(",").filter(Boolean), ROWS = Number(arg("--rows")) || 14, SHEETS = !args.includes("--no-sheets");
fs.mkdirSync(OUT, {recursive: true});
const MIME = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".webmanifest": "application/manifest+json"};
const server = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p === "/") p = "/index.html"; const f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"});
  if (p === "/bundle/app.js") { r.end(ENT.patchApp(fs.readFileSync(f, "utf8"))); return; }
  if (p === "/index.html") { r.end(require("../scripts/csp").apply(require("../scripts/app-files").stamp(fs.readFileSync(f, "utf8")))); return; }
  fs.createReadStream(f).pipe(r); });

(async () => {
  await new Promise(r => server.listen(0, r));
  const browser = await chromium.launch({executablePath});
  const ctx = await browser.newContext({viewport: {width: 2400, height: 2000}, deviceScaleFactor: 1, serviceWorkers: "block"});
  await ctx.addInitScript(() => { window.__SB_TEST = true; try { localStorage.setItem("studyboard:early", JSON.stringify({uid: null, d: {member: true, founder: true}, at: 0})); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studyboard:tips", "off"); localStorage.setItem("studyboard:theme-access", JSON.stringify({uid: "owner", on: true})); } catch (e) {} });
  await ctx.route(/supabase\.co\/(?!functions\/v1\/theme-pack|storage)/, r => r.abort());
  await PS.route(ctx, () => ({kind: "session", ttl: 3600}));
  const errs = [], ids = Object.keys(PS.manifest().packs).filter(id => id !== "sfx");
  // a page with every theme's pack loaded (opened afresh every 25 companions in the pixel check: the page's memory grows as it draws)
  async function openPage(){
    const pg = await ctx.newPage(); pg.on("pageerror", e => errs.push(e.message));
    await pg.goto("http://localhost:" + server.address().port + "/");
    await pg.waitForFunction(() => window.SBPACKS && window.__sbComp && window.SBCOMP && window.SB_COMP_SETS, null, {timeout: 30000});
    const bad = await pg.evaluate(async ids => { const no = []; for (const id of ids) if (!(await SBPACKS.want(id))) no.push(id); await new Promise(r => setTimeout(r, 300)); return no; }, ids);
    if (bad.length) console.log("packs that didn't load: " + bad.join(", "));
    return pg;
  }
  let page = await openPage();
  if (LIST) {
    const t = await page.evaluate(() => ({skins: (typeof SKINS !== "undefined" ? SKINS : []).map(s => [s.id, s.name, s.group, s.tier].join("|")), comps: __sbComp.themes()}));
    console.log(JSON.stringify(t, null, 0)); await browser.close(); server.close(); return;
  }
  const all = await page.evaluate(only => { const out = []; __sbComp.themes().forEach(t => t.ids.forEach(id => out.push({id, theme: t.theme, stub: __sbComp.stub(id)}))); return only.length ? out.filter(c => only.includes(c.id) || only.includes(c.theme)) : out; }, ONLY);
  const sets = await page.evaluate(want => SB_COMP_SETS.filter(s => !want.length || want.includes(s.id)).map(s => ({id: s.id, pieces: s.pieces})), SETS);
  const items = [].concat(...sets.map(s => s.pieces));
  console.log(all.length + " companions, " + sets.length + " sets, " + items.length + " pieces" + (all.some(c => c.stub) ? " (stubs: " + all.filter(c => c.stub).map(c => c.id).join(",") + ")" : ""));
  // one companion per call, so progress shows and the page lets go of each one's pixels before the next
  const setup = () => page.evaluate(() => {
    const S = 2, W = 120 * S, PAD = 40 * S, CW = W + PAD * 2;
    const cv = document.createElement("canvas"); cv.width = cv.height = CW; const cx = cv.getContext("2d", {willReadFrequently: true});
    const HIDE = ".cp-eyes .cp-e-happy,.cp-eyes .cp-e-sleepy,.cp-mouth>g:not(.cp-m-neutral),.cp-zs,.cp-prop{display:none}";
    const prep = (svg, css) => svg.replace(/<svg([^>]*)viewBox="0 0 120 120"/, `<svg$1 xmlns="http://www.w3.org/2000/svg" width="${CW}" height="${CW}" viewBox="-40 -40 200 200"`).replace(/^(<svg[^>]*>)/, `$1<style>${HIDE}${css}</style>`).replace(/ class="cp-svg"/, ' class="cp-svg" style="--cp-wear:#5B7FD6"');
    const draw = svg => new Promise((res, rej) => { const im = new Image(); im.onload = () => { cx.clearRect(0, 0, CW, CW); cx.drawImage(im, 0, 0); res(cx.getImageData(0, 0, CW, CW).data); }; im.onerror = () => rej(new Error("img")); im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); });
    const MAG = ".cp-acc,.cp-acc *{fill:#FF00FF!important;stroke:#FF00FF!important;fill-opacity:1!important;stroke-opacity:1!important;opacity:1!important}.cp-acc [fill=none]{fill:none!important}";
    window.__rvOne = async (c, items) => {
      const bare = await draw(prep(__sbComp.rig(c.id, []), ""));
      const sil = new Uint8Array(CW * CW);
      for (let i = 0; i < CW * CW; i++) if (bare[i * 4 + 3] > 40) sil[i] = 1;
      const fm = await draw(prep(__sbComp.rig(c.id, []), "svg *{visibility:hidden}.cp-eyes *,.cp-mouth *{visibility:visible}"));
      const faceM = new Uint8Array(CW * CW); let faceN = 0; for (let i = 0; i < CW * CW; i++) if (fm[i * 4 + 3] > 100) { faceM[i] = 1; faceN++; }
      const row = {id: c.id, theme: c.theme, items: {}};
      for (const it of items) {
        const svg = __sbComp.rig(c.id, [it]);
        let only, full; try { only = await draw(prep(svg, MAG + "svg *{visibility:hidden}.cp-acc,.cp-acc *{visibility:visible}")); full = await draw(prep(svg, MAG)); } catch (e) { row.items[it] = {err: 1}; continue; }
        let tot = 0, vis = 0, on = 0, outside = 0, face = 0; const pts = [];
        for (let i = 0; i < CW * CW; i++) {
          if (only[i * 4 + 3] < 128) continue;
          tot++; const x = i % CW, y = (i / CW) | 0;
          if (sil[i]) on++;
          if (x < PAD || y < PAD || x >= PAD + W || y >= PAD + W) outside++;
          const r = full[i * 4], g = full[i * 4 + 1], b = full[i * 4 + 2];
          if (r > 200 && g < 60 && b > 200) { vis++; if (faceM[i]) face++; }
          if ((i & 3) === 0) pts.push(i);
        }
        let gap = 0;
        if (tot && !on) { gap = 1e9;
          for (const i of pts) { const x = i % CW, y = (i / CW) | 0; for (let d = 1; d < 60 && d < gap; d++) { let hit = false; for (const [dx, dy] of [[d, 0], [-d, 0], [0, d], [0, -d]]) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < CW && yy < CW && sil[yy * CW + xx]) { hit = true; break; } } if (hit) { gap = Math.min(gap, d); break; } } }
          gap = gap === 1e9 ? 99 : Math.round(gap / S); }
        row.items[it] = {px: Math.round(tot / S / S), vis: tot ? +(vis / tot).toFixed(2) : 0, on: tot ? +(on / tot).toFixed(2) : 0, out: tot ? +(outside / tot).toFixed(2) : 0, gap, face: faceN ? +(face / faceN).toFixed(3) : 0};
      }
      return row;
    };
  });
  const report = [], t0 = Date.now(), flags = [];
  if (CHECK) await setup();
  for (const [i, c] of (CHECK ? all : []).entries()) {
    if (i && i % 25 === 0) { await page.close(); page = await openPage(); await setup(); }
    report.push(await page.evaluate(([c, items]) => window.__rvOne(c, items), [c, items]));
    if ((i + 1) % 10 === 0 || i + 1 === all.length) { console.log(`checked ${i + 1} of ${all.length} (${Math.round((Date.now() - t0) / 1000)}s)`); fs.writeFileSync(path.join(OUT, "set-report.json"), JSON.stringify(report, null, 1)); }
  }
  if (CHECK) fs.writeFileSync(path.join(OUT, "set-report.json"), JSON.stringify(report, null, 1));
  const slotOf = await page.evaluate(() => { const m = {}; SB_COMP_SETS.forEach(s => (s.items || []).forEach(a => { m[a.id] = a.slot; })); return m; });
  report.forEach(r => items.forEach(it => { const m = r.items[it]; if (!m) return; const why = [];
    if (m.err) why.push("didn't draw");
    else {
      if (!m.px) why.push("not drawn");
      if (m.vis < (slotOf[it] === "neck" ? 0.4 : 0.6)) why.push(`only ${Math.round(m.vis * 100)}% visible`);
      if (m.gap > 1) why.push(`floating ${m.gap}px off the body`);
      if (m.face > 0.004 && slotOf[it] !== "face") why.push(`covers ${(m.face * 100).toFixed(1)}% of the eyes/mouth`);
      if (m.out > 0.12) why.push(`${Math.round(m.out * 100)}% outside the drawing`);
    }
    if (why.length) flags.push(`${r.id} ${it}: ${why.join(", ")}`);
  }));
  if (CHECK) { fs.writeFileSync(path.join(OUT, "set-flags.txt"), flags.join("\n") + "\n"); console.log(flags.length + " flagged (set-flags.txt)"); }
  // flagged: companion id -> the flagged pieces and why
  const flagged = {}; if (BYSET || BYCOMP) (FLAGS ? fs.readFileSync(FLAGS, "utf8").split("\n") : flags).forEach(l => { const m = /^(\S+) (\S+): (.*)$/.exec(l); if (m) (flagged[m[1]] = flagged[m[1]] || []).push([m[2], m[3]]); });
  if (SHEETS && BYCOMP) {
    for (const c of all) {
      await page.evaluate(([c, sets, CELL, COLS, bad]) => {
        document.getElementById("rvWear")?.remove();
        const host = document.createElement("div"); host.id = "rvWear";
        host.style.cssText = `position:fixed;left:0;top:0;z-index:99999;background:#F4F1F8;display:grid;grid-template-columns:repeat(${COLS},${CELL}px);gap:3px;padding:6px;font:600 10px system-ui;color:#333`;
        host.insertAdjacentHTML("beforeend", `<div style="grid-column:1/-1;font-size:16px;padding:2px 4px">${c.id}</div>`);
        [{id: "bare", pieces: []}].concat(sets).forEach(st => { const b = bad.filter(([it]) => st.pieces.includes(it));
          host.insertAdjacentHTML("beforeend", `<div class="rv-art" data-id="${c.id}" style="background:#fff;border-radius:8px;${b.length ? "box-shadow:inset 0 0 0 3px #E5484D" : ""}">${__sbComp.rig(c.id, st.pieces)}<span style="position:absolute;left:3px;bottom:2px;font-size:10px;color:${b.length ? "#C21F3A" : "#888"}">${st.id}</span></div>`); });
        if (!document.getElementById("rvWearCss")) { const s = document.createElement("style"); s.id = "rvWearCss"; const k = CELL / 130; s.textContent = `#rvWear .rv-art{width:${CELL}px;height:${CELL}px;position:relative;overflow:hidden}#rvWear .rv-art>svg{position:absolute!important;left:${17 * k}px;top:${12 * k}px;width:${96 * k}px!important;height:${96 * k}px!important;overflow:visible;transform:none!important}#rvWear .cp-zs{display:none}#rvWear *{animation:none!important;transition:none!important}`; document.head.appendChild(s); }
        document.body.appendChild(host);
        host.querySelectorAll(".rv-art").forEach(a => { const s = a.querySelector("svg"); if (!s) return; s.dataset.e = "open"; s.dataset.prop = ""; s.style.setProperty("--cp-wear", SBCOMP.wearColorOf(a.dataset.id) || "#5B7FD6"); });
      }, [c, sets, CELL, COLS, flagged[c.id] || []]);
      await page.waitForTimeout(200);
      const bb = await page.evaluate(() => { const r = document.getElementById("rvWear").getBoundingClientRect(); return {w: Math.ceil(r.width), h: Math.ceil(r.height)}; });
      await page.setViewportSize({width: Math.max(800, bb.w), height: Math.max(600, bb.h)});
      await page.screenshot({path: path.join(OUT, `comp-${c.id}.png`), clip: {x: 0, y: 0, width: bb.w, height: bb.h}, timeout: 120000}); console.log("saved", `comp-${c.id}.png`);
    }
  }
  else if (SHEETS && BYSET) {
    // a page of at most COLS x ROWS companions each (set-<id>-N.png)
    const per = COLS * ROWS;
    for (const st of sets) for (let pg = 0; pg * per < all.length; pg++) {
      await page.evaluate(([chunk, st, CELL, COLS, flagged]) => {
        document.getElementById("rvWear")?.remove();
        const host = document.createElement("div"); host.id = "rvWear";
        host.style.cssText = `position:fixed;left:0;top:0;z-index:99999;background:#F4F1F8;display:grid;grid-template-columns:repeat(${COLS},${CELL}px);gap:3px;padding:6px;font:600 10px system-ui;color:#333`;
        host.insertAdjacentHTML("beforeend", `<div style="grid-column:1/-1;font-size:16px;padding:2px 4px">${st.id}: ${st.pieces.join(", ")} (${chunk[0].id} to ${chunk[chunk.length - 1].id})</div>`);
        chunk.forEach(c => { const bad = (flagged[c.id] || []).filter(([it]) => st.pieces.includes(it));
          host.insertAdjacentHTML("beforeend", `<div class="rv-art" data-id="${c.id}" style="background:#fff;border-radius:8px;${bad.length ? "box-shadow:inset 0 0 0 3px #E5484D" : ""}" title="${bad.map(b => b.join(": ")).join("; ")}">${__sbComp.rig(c.id, st.pieces)}<span style="position:absolute;left:3px;bottom:2px;font-size:9px;color:${bad.length ? "#C21F3A" : "#888"}">${c.id}</span></div>`); });
        if (!document.getElementById("rvWearCss")) { const s = document.createElement("style"); s.id = "rvWearCss"; const k = CELL / 130; s.textContent = `#rvWear .rv-art{width:${CELL}px;height:${CELL}px;position:relative;overflow:hidden}#rvWear .rv-art>svg{position:absolute!important;left:${17 * k}px;top:${12 * k}px;width:${96 * k}px!important;height:${96 * k}px!important;overflow:visible;transform:none!important}#rvWear .cp-zs{display:none}#rvWear *{animation:none!important;transition:none!important}`; document.head.appendChild(s); }
        document.body.appendChild(host);
        host.querySelectorAll(".rv-art").forEach(a => { const s = a.querySelector("svg"); if (!s) return; s.dataset.e = "open"; s.dataset.prop = ""; s.style.setProperty("--cp-wear", SBCOMP.wearColorOf(a.dataset.id) || "#5B7FD6"); });
      }, [all.slice(pg * per, (pg + 1) * per), st, CELL, COLS, flagged]);
      await page.waitForTimeout(200);
      const bb = await page.evaluate(() => { const r = document.getElementById("rvWear").getBoundingClientRect(); return {w: Math.ceil(r.width), h: Math.ceil(r.height)}; });
      await page.setViewportSize({width: Math.max(800, bb.w), height: Math.max(600, bb.h)});
      await page.screenshot({path: path.join(OUT, `set-${st.id}-${pg + 1}.png`), clip: {x: 0, y: 0, width: bb.w, height: bb.h}, timeout: 120000}); console.log("saved", `set-${st.id}-${pg + 1}.png`);
    }
  }
  else if (SHEETS) {
    const cols = ["bare"].concat(sets.map(s => s.id));
    for (let s = 0; s * ROWS < all.length; s++) {
      const chunk = all.slice(s * ROWS, (s + 1) * ROWS);
      await page.evaluate(([chunk, cols, sets, CELL]) => {
        document.getElementById("rvWear")?.remove();
        const host = document.createElement("div"); host.id = "rvWear";
        host.style.cssText = `position:fixed;left:0;top:0;z-index:99999;background:#F4F1F8;display:grid;grid-template-columns:90px repeat(${cols.length},${CELL}px);gap:3px;padding:6px;font:600 11px system-ui;color:#333`;
        host.insertAdjacentHTML("beforeend", `<div></div>` + cols.map(c => `<div style="text-align:center">${c}</div>`).join(""));
        chunk.forEach(c => {
          host.insertAdjacentHTML("beforeend", `<div style="display:flex;align-items:center;font-size:10px;word-break:break-all">${c.id}</div>`);
          cols.forEach(k => { const st = sets.find(x => x.id === k); host.insertAdjacentHTML("beforeend", `<div class="rv-art" data-id="${c.id}" style="background:#fff;border-radius:8px">${__sbComp.rig(c.id, st ? st.pieces : [])}</div>`); });
        });
        if (!document.getElementById("rvWearCss")) { const st = document.createElement("style"); st.id = "rvWearCss"; const k = CELL / 130; st.textContent = `#rvWear .rv-art{width:${CELL}px;height:${CELL}px;position:relative;overflow:hidden}#rvWear .rv-art>svg{position:absolute!important;left:${17 * k}px;top:${20 * k}px;width:${96 * k}px!important;height:${96 * k}px!important;overflow:visible;transform:none!important}#rvWear .cp-zs{display:none}`; document.head.appendChild(st); }
        document.body.appendChild(host);
        host.querySelectorAll(".rv-art").forEach(a => { const s = a.querySelector("svg"); if (!s) return; s.dataset.e = "open"; s.dataset.prop = ""; s.style.setProperty("--cp-wear", SBCOMP.wearColorOf(a.dataset.id) || "#5B7FD6"); });
      }, [chunk, cols, sets, CELL]);
      await page.waitForTimeout(200);
      const name = `sets-${String(s + 1).padStart(2, "0")}.png`;
      const bb = await page.evaluate(() => { const r = document.getElementById("rvWear").getBoundingClientRect(); return {w: Math.ceil(r.width), h: Math.ceil(r.height)}; });
      await page.setViewportSize({width: Math.max(800, bb.w), height: Math.max(600, bb.h)});
      await page.screenshot({path: path.join(OUT, name), clip: {x: 0, y: 0, width: bb.w, height: bb.h}, animations: "disabled"}); console.log("saved", name);
    }
  }
  if (errs.length) console.log("page errors:\n" + [...new Set(errs)].slice(0, 20).join("\n"));
  await browser.close(); server.close();
})().catch(e => { console.error(e); process.exit(1); });
