// How wide neckwear wraps on each companion, measured from its drawing, and a check that every neck item fits every companion
//   node tools/companion-neck-fit.js --write              measure every companion and rewrite src/js/98-companion-neckfit.js
//   node tools/companion-neck-fit.js --check [--out dir]  every neck item on every companion: how far it reaches past the body's outline
//        [--only ids/themes] [--items ids] [--sheets]     (writes <dir>/neck-fit.json, <dir>/neck-flags.txt and, with --sheets, contact sheets)
// The width is the body's own outline (no arms, wings, tail or feet) where a scarf's rounded ends stand out most, around anchors.neck:
// the narrowest of those rows, so a wrap ends at the outline (98-companion.js then takes it 1.5 past, NECK_WRAP, to go round the body)
// instead of standing out past it like a pool ring. It's never wider than anchors.neck's 5th number, and a companion whose drawing
// has no body there (a stem, tentacles) keeps that number.
// --write also lists the companions whose arms start level with their neckwear: those wear it over their arms (COMP_NECK_OVER).
// After changing a companion's body or anchors.neck, run --write again (then node scripts/csp.js).
"use strict";
const http = require("http"), fs = require("fs"), path = require("path");
const {chromium, executablePath} = require("../tests/pw");
const PS = require("../tests/pack-server"), ENT = require("../tests/ent-token-fixture");
const root = path.join(__dirname, "..");
const args = process.argv.slice(2), arg = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const WRITE = args.includes("--write"), CHECK = args.includes("--check"), SHEETS = args.includes("--sheets");
if (!WRITE && !CHECK) { console.log("usage: node tools/companion-neck-fit.js --write | --check [--out dir] [--only ids] [--items ids] [--sheets]"); process.exit(2); }
const OUT = arg("--out") || "/tmp/neck-fit", ONLY = (arg("--only") || "").split(",").filter(Boolean), ITEMS = (arg("--items") || "").split(",").filter(Boolean);
const TABLE = path.join(root, "src", "js", "98-companion-neckfit.js");
// the drawing helpers, run in the page
const HELPERS = () => {
  const S = 4, PAD = 40 * S, CW = 200 * S;
  const cv = document.createElement("canvas"); cv.width = cv.height = CW; const cx = cv.getContext("2d", {willReadFrequently: true});
  const HIDE = ".cp-eyes .cp-e-happy,.cp-eyes .cp-e-sleepy,.cp-mouth>g:not(.cp-m-neutral),.cp-zs,.cp-prop{display:none}";
  const prep = (svg, css) => svg.replace(/<svg([^>]*)viewBox="0 0 120 120"/, `<svg$1 xmlns="http://www.w3.org/2000/svg" width="${CW}" height="${CW}" viewBox="-40 -40 200 200"`).replace(/^(<svg[^>]*>)/, `$1<style>${HIDE}${css}</style>`).replace(/ class="cp-svg"/, ' class="cp-svg" style="--cp-wear:#5B7FD6"');
  const draw = svg => new Promise((res, rej) => { const im = new Image(); im.onload = () => { cx.clearRect(0, 0, CW, CW); cx.drawImage(im, 0, 0); res(); }; im.onerror = () => rej(new Error("img")); im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); });
  // the leftmost and rightmost drawn pixel on each row from y0 to y1 (only those rows are read)
  const rows = async (svg, test, y0, y1) => { await draw(svg); y0 = Math.max(0, y0); y1 = Math.min(CW - 1, y1);
    const d = cx.getImageData(0, y0, CW, y1 - y0 + 1).data, L = new Int32Array(CW).fill(-1), R = new Int32Array(CW).fill(-1);
    for (let y = y0; y <= y1; y++) for (let x = 0; x < CW; x++) if (test(d, ((y - y0) * CW + x) * 4)) { if (L[y] < 0) L[y] = x; R[y] = x; }
    return {L, R}; };
  const LIMBS = ".cp-armL,.cp-armR,.cp-wingL,.cp-wingR,.cp-tail,.cp-feet,.cp-back,.cp-over{display:none}";
  const toY = v => Math.round((v + 40) * S), u = px => px / S;
  // the rows a scarf's band covers, 5 above the anchor to 5.5 below at its scale (the check looks there too)
  const band = na => [toY(na[1] - 5 * (na[2] || 1)), toY(na[1] + 5.5 * (na[2] || 1))];
  // the body alone, row by row, around the neck
  const body = async id => { const b = band(SBCOMP.fit(id).anchors.neck); return rows(prep(SBCOMP.rigSvg(id, {wear: []}), LIMBS), (d, i) => d[i + 3] > 40, b[0] - 2 * S, b[1] + 2 * S); };
  // a scarf's rounded end, as drawn (98-companion.js scarfArt): from (hw, -5) bulging out to hw + 2 and back to (hw, 5.5); with its
  // outline it stands 1.2 further. As [row, how far past hw] pairs, at scale 1
  // (low on a round body that curves in under it, a scarf's ends may stand out up to LOW at their bottom tips: held to the
  // outline there too, a small round companion's scarf shrinks to a bib under its chin)
  const LOW = 4; const CAP = []; for (let k = 0; k <= 40; k++) { const t = k / 40; CAP.push([-5 * (1 - t) * (1 - t) + 5.5 * t * t, 8 * t * (1 - t) + 1.2]); }
  // the arms alone (or wings worn as arms): the first and last rows they're drawn on, in the rig's own units
  const ARMS_ONLY = ".cp-rig *{visibility:hidden}.cp-armL,.cp-armL *,.cp-armR,.cp-armR *{visibility:visible}";
  const arms = async id => { const r = await rows(prep(SBCOMP.rigSvg(id, {wear: []}), ARMS_ONLY), (d, i) => d[i + 3] > 40, 0, CW - 1);
    let top = -1, bot = -1; for (let y = 0; y < CW; y++) if (r.L[y] >= 0) { if (top < 0) top = y; bot = y; }
    return top < 0 ? null : [u(top) - 40, u(bot) - 40]; };
  window.__nf = {S, CW, PAD, draw, prep, rows, body, toY, u, band, arms,
    // the widest a scarf can be with its rounded ends inside the body's outline on every row they cover (on both sides of
  // anchors.neck, which it's centred on: a body that isn't, a boot's leg, fits by its nearer side). A row counts where the
    // body goes on at least 2 further down (the last sliver of a rounded bottom doesn't, nor rows a low scarf hangs below it).
    // w is given as the width neckwear wraps to: 98-companion.js sets hw = w / 2 / s - NECK_REACH (3)
    // (narrow: the narrowest row around the anchor and wide: the widest, for a neck that's only a thin stem, where the scarf
    // then hugs what's around it, a plant's pot rim)
    width: async id => { const fit = SBCOMP.fit(id), na = fit.anchors.neck, s = na[2] || 1, b = await body(id), ax = (na[0] + 40) * S,
        half = y => b.L[y] < 0 ? -1 : Math.max(0, u(Math.min(ax - b.L[y], b.R[y] + 1 - ax)));
      let w = Infinity, narrow = Infinity, wide = 0;
      for (const [dy, out] of CAP) { const y = toY(na[1] + dy * s); if (half(y) < 0 || half(y + Math.round(2 * S)) < 0) continue; w = Math.min(w, 2 * (half(y) - s * (out - 3 - LOW * Math.max(0, dy) / 5.5))); }
      for (let y = toY(na[1] - 3 * s); y <= toY(na[1] + 5.5 * s); y++) { const h = half(y); if (h < 0) continue; if (y <= toY(na[1] + s)) narrow = Math.min(narrow, 2 * h); wide = Math.max(wide, 2 * h); }
      const r = v => v === Infinity ? 0 : Math.round(v * 2) / 2;
      return {na, head: fit.head, w: r(w), narrow: r(narrow), wide: r(wide)}; },
    // how far an item's visible part reaches past the body's outline, left and right, on the band's rows
    over: async (id, it, b) => { const na = SBCOMP.fit(id).anchors.neck, s = na[2] || 1, svg = SBCOMP.rigSvg(id, {wear: [it]});
      const MAG = ".cp-acc,.cp-acc *{fill:#FF00FF!important;stroke:#FF00FF!important;fill-opacity:1!important;stroke-opacity:1!important;opacity:1!important}.cp-acc [fill=none]{fill:none!important}";
      const [y0, y1] = band(na), v = await rows(prep(svg, MAG), (d, i) => d[i] > 200 && d[i + 1] < 60 && d[i + 2] > 200 && d[i + 3] > 128, y0, y1);
      let l = 0, r = 0;
      for (let y = y0; y <= y1; y++) { if (v.L[y] < 0 || b.L[y] < 0) continue; const a = u(b.L[y] - v.L[y]), c = u(v.R[y] - b.R[y]); if (a > l) l = a; if (c > r) r = c; }
      return {l: +l.toFixed(1), r: +r.toFixed(1)}; }};
};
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
  const ctx = await browser.newContext({viewport: {width: 1800, height: 1500}, deviceScaleFactor: 2, serviceWorkers: "block"});
  await ctx.addInitScript(() => { window.__SB_TEST = true; try { localStorage.setItem("studyboard:early", JSON.stringify({uid: null, d: {member: true, founder: true}, at: 0})); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studyboard:tips", "off"); localStorage.setItem("studyboard:theme-access", JSON.stringify({uid: "owner", on: true})); } catch (e) {} });
  await ctx.route(/supabase\.co\/(?!functions\/v1\/theme-pack|storage)/, r => r.abort());
  await PS.route(ctx, () => ({kind: "session", ttl: 3600}));
  const errs = [], packs = Object.keys(PS.manifest().packs).filter(id => id !== "sfx");
  // a page with every theme's pack, so the Pro companions are drawn (not their stand-in pictures)
  const open = async () => {
    const page = await ctx.newPage(); page.on("pageerror", e => errs.push(e.message));
    await page.goto("http://localhost:" + server.address().port + "/");
    await page.waitForFunction(() => window.SBPACKS && window.__sbComp && window.SBCOMP, null, {timeout: 30000});
    const bad = await page.evaluate(async ids => { const no = []; for (const id of ids) if (!(await SBPACKS.want(id))) no.push(id); await new Promise(r => setTimeout(r, 300)); return no; }, packs);
    if (bad.length) { console.error("packs that didn't load: " + bad.join(", ")); process.exit(1); }
    await page.evaluate(HELPERS);
    return page;
  };
  const page = await open();
  const list = await page.evaluate(only => { const out = []; __sbComp.themes().forEach(t => t.ids.forEach(id => { if (!__sbComp.stub(id) && (!only.length || only.includes(id) || only.includes(t.theme))) out.push({id, theme: t.theme}); })); return out; }, WRITE ? [] : ONLY);

  if (WRITE) {
    const res = [];
    for (const c of list) res.push(Object.assign({id: c.id}, await page.evaluate(async id => Object.assign(await __nf.width(id), {arms: await __nf.arms(id)}), c.id)));
    const keep = [], table = {};
    res.forEach(r => { const decl = r.na[4];
      if (!(decl > 0)) return;
      // a neck much narrower than anchors.neck says is a thin stem or a gap between parts: the widest row there instead
      // (and if that's narrow too, nothing like a body is there: anchors.neck's number stays)
      // (a body that tapers fast under the scarf can leave its ends hardly any room: then the narrowest row around the anchor)
      // (and never wider than the narrowest row around the anchor, where the scarf's ends stand out most)
      let m = r.w < decl * 0.6 || !r.w ? r.narrow : Math.min(r.w, r.narrow);
      if (m < decl * 0.6) { m = r.wide; keep.push(`${r.id} (${r.narrow} at its narrowest, ${m < decl * 0.6 ? decl + " kept" : m + " used, its widest"})`); if (m < decl * 0.6) return; }
      const w = Math.min(decl, m); if (w < decl) table[r.id] = w; });
    // over the arms: arms that start level with the scarf's band (from 4 above its top to 1 short of its bottom) have their upper
    // part where it sits, so it goes over them; arms that start higher only meet it with their lower part, so it goes under
    const over = res.filter(r => { if (!r.arms) return false; const s = r.na[2] || 1, t = r.arms[0] - (r.na[1] - 5 * s); return t >= -4 && t < 10.5 * s - 1; }).map(r => r.id).sort();
    const ids = Object.keys(table).sort();
    const body = ids.map(id => `"${id}":${table[id]}`).reduce((lines, e) => { const last = lines[lines.length - 1]; if (last && last.length + e.length < 130) lines[lines.length - 1] = last + "," + e; else lines.push(e); return lines; }, []);
    const text = `/* ===== module: 98-companion-neckfit.js ===== */
/* Made by tools/companion-neck-fit.js --write (don't edit by hand): each companion's width where neckwear wraps, measured from its
   drawing (the body's outline, without arms, wings or tail, where a scarf's rounded ends stand out most). 98-companion.js wraps the
   scarf, the cape's collar and every other neck item to it, so they end at the outline instead of standing out past it.
   A companion not listed wraps to anchors.neck's 5th number (it's measured no narrower than that) */
var COMP_NECK_FIT = {
  ${body.join(",\n  ")}
};
/* The companions whose arms start level with their neckwear: they wear it over their arms (the rest, under) */
var COMP_NECK_OVER = {
  ${over.map(id => `"${id}":1`).reduce((lines, e) => { const last = lines[lines.length - 1]; if (last && last.length + e.length < 130) lines[lines.length - 1] = last + "," + e; else lines.push(e); return lines; }, []).join(",\n  ")}
};
`;
    fs.writeFileSync(TABLE, text);
    console.log(`${list.length} companions measured, ${ids.length} narrower than anchors.neck says, ${over.length} wear it over their arms; wrote ${path.relative(root, TABLE)}`);
    if (keep.length) console.log("narrow necks:\n  " + keep.join("\n  "));
  }

  if (CHECK) {
    fs.mkdirSync(OUT, {recursive: true});
    const items = ITEMS.length ? ITEMS : await page.evaluate(() => { const s = SBCOMP.slots(); return Object.keys(s).filter(id => s[id] === "neck" && id !== "cape"); });
    console.log(`${list.length} companions x ${items.length} neck items`);
    // the companions shared out over a few pages at once
    const pages = [page]; for (let k = 1; k < (Number(arg("--pages")) || 3); k++) pages.push(await open());
    const report = new Array(list.length); let next = 0, done = 0;
    await Promise.all(pages.map(async pg => { while (next < list.length) { const i = next++, id = list[i].id;
      report[i] = {id, items: await pg.evaluate(async ([id, items]) => { const b = await __nf.body(id), o = {}; for (const it of items) o[it] = await __nf.over(id, it, b); return o; }, [id, items])};
      if (++done % 25 === 0) console.log(`  ${done} of ${list.length}`); } }));
    fs.writeFileSync(path.join(OUT, "neck-fit.json"), JSON.stringify(report));
    // (every piece goes NECK_WRAP, 1.5 at its scale, past the outline on purpose, so it reads as going round the body: flagged past 3.5)
    const LIMIT = Number(arg("--limit")) || 3.5, flags = [];
    report.forEach(r => Object.keys(r.items).forEach(it => { const m = r.items[it], o = Math.max(m.l, m.r); if (o > LIMIT) flags.push([o, `${r.id} ${it}: ${m.l} past the outline on the left, ${m.r} on the right`]); }));
    flags.sort((a, b) => b[0] - a[0]);
    fs.writeFileSync(path.join(OUT, "neck-flags.txt"), flags.map(f => f[1]).join("\n") + "\n");
    const byItem = {}; flags.forEach(f => { const it = f[1].split(" ")[1].replace(":", ""); byItem[it] = (byItem[it] || 0) + 1; });
    console.log(`${flags.length} of ${report.length * items.length} reach more than ${LIMIT} past the outline (${path.join(OUT, "neck-flags.txt")})`);
    Object.entries(byItem).sort((a, b) => b[1] - a[1]).slice(0, 20).forEach(([it, n]) => console.log(`  ${it}: ${n}`));
    if (SHEETS) {
      const cols = ["bare"].concat(items), ROWS = 10;
      for (let s = 0; s * ROWS < list.length; s++) for (let k = 0; k * 12 < cols.length; k++) {
        const chunk = list.slice(s * ROWS, (s + 1) * ROWS).map(c => c.id), cc = cols.slice(k * 12, (k + 1) * 12);
        await page.evaluate(([chunk, cols]) => {
          document.getElementById("nfSheet")?.remove();
          const host = document.createElement("div"); host.id = "nfSheet";
          host.style.cssText = `position:fixed;left:0;top:0;z-index:99999;background:#F4F1F8;display:grid;grid-template-columns:96px repeat(${cols.length},120px);gap:3px;padding:6px;font:600 10px system-ui;color:#333`;
          host.insertAdjacentHTML("beforeend", `<div></div>` + cols.map(c => `<div style="text-align:center;word-break:break-all">${c}</div>`).join(""));
          chunk.forEach(id => { host.insertAdjacentHTML("beforeend", `<div style="display:flex;align-items:center;word-break:break-all">${id}</div>`);
            cols.forEach(it => host.insertAdjacentHTML("beforeend", `<div class="nf-art" data-id="${id}" style="background:#fff;border-radius:8px">${SBCOMP.rigSvg(id, {wear: it === "bare" ? [] : [it]})}</div>`)); });
          if (!document.getElementById("nfCss")) { const st = document.createElement("style"); st.id = "nfCss"; st.textContent = "#nfSheet .nf-art{width:120px;height:120px;position:relative;overflow:hidden}#nfSheet .nf-art>svg{position:absolute!important;left:10px;top:10px;width:100px!important;height:100px!important;overflow:visible;transform:none!important}#nfSheet .cp-zs{display:none}"; document.head.appendChild(st); }
          document.body.appendChild(host);
          host.querySelectorAll(".nf-art").forEach(a => { const s = a.querySelector("svg"); if (!s) return; s.dataset.e = "open"; s.dataset.prop = ""; s.style.setProperty("--cp-wear", SBCOMP.wearColorOf(a.dataset.id) || "#5B7FD6"); });
        }, [chunk, cc]);
        await page.waitForTimeout(150);
        await page.locator("#nfSheet").screenshot({path: path.join(OUT, `neck-${String(s + 1).padStart(2, "0")}-${k + 1}.png`)});
      }
    }
  }
  if (errs.length) console.log("page errors:\n" + errs.slice(0, 5).join("\n"));
  await browser.close(); server.close();
})().catch(e => { console.error(e); process.exit(1); });
