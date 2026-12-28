#!/usr/bin/env node
// Everything one theme comes with, on a few contact sheets (each theme's pack is loaded the way scripts/theme-stills.js loads it):
//   node tools/theme-sheet.js <theme id> [...] --out <dir> [--only scene,comp,collection,extras] [--scale 1]
//   <id>-scene.png       its scene drawn still: desktop and phone, light and dark
//   <id>-comp.png        its companions at rest, happy and cheering, and wearing its Signature Set (then the set's four pieces)
//   <id>-collection.png  its stickers, pins and flashcard style, in light and dark
//   <id>-extras.png      its calculator and its concept map style
// The theme has to be in src/ and built (tools/insert-theme-batches.py <id>, node scripts/csp.js). Prints page errors and exits 1 on any.
// (its motion and its finish moment: tools/theme-review.js; the app wearing it: tools/theme-shots.js)
"use strict";
/* global window, document, SBPACKS, SBSCENE, SBCOMP, SBTP, SBTPCSS, SBCALC, CMPACK, SB_COMP_SETS, SBCALCSKIN */
const http = require("http"), fs = require("fs"), path = require("path");
const {chromium, executablePath} = require("../tests/pw");
const ENT = require("../tests/ent-token-fixture"), PS = require("../tests/pack-server");
const root = path.join(__dirname, ".."), args = process.argv.slice(2), arg = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const OUT = arg("--out"), ONLY = (arg("--only") || "scene,comp,collection,extras").split(","), SCALE = Number(arg("--scale")) || 1;
const IDS = args.filter((a, i) => !a.startsWith("--") && !(i && args[i - 1].startsWith("--")));
if (!OUT || !IDS.length) { console.log("usage: node tools/theme-sheet.js <theme id> [...] --out <dir> [--only scene,comp,collection,extras] [--scale 1]"); process.exit(2); }
fs.mkdirSync(OUT, {recursive: true});
const MIME = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp"};
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p === "/") p = "/index.html"; const f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"});
  if (p === "/bundle/app.js") { r.end(ENT.patchApp(fs.readFileSync(f, "utf8"))); return; }
  if (p === "/index.html") { r.end(require("../scripts/csp").apply(require("../scripts/app-files").stamp(fs.readFileSync(f, "utf8")))); return; }
  fs.createReadStream(f).pipe(r); });
const errs = [];
(async () => {
  await new Promise(r => server.listen(0, r));
  const browser = await chromium.launch({executablePath});
  try {
    for (const id of IDS) {
      const ctx = await browser.newContext({viewport: {width: 1400, height: 1000}, deviceScaleFactor: SCALE, serviceWorkers: "block"});
      await ctx.addInitScript(id => { window.__SB_TEST = true; try { localStorage.setItem("studyboard:early", JSON.stringify({uid: null, d: {member: true, founder: true}, at: 0})); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studyboard:tips", "off"); localStorage.setItem("studioso:theme", "light");
        if (!localStorage.getItem("coursework:v2")) localStorage.setItem("coursework:v2", JSON.stringify({v: 2, courses: [], tasks: [], decks: [], notes: [], files: [], events: [], settings: {style: {skin: id}, owned: ["skin:" + id]}, updated: 1})); } catch (e) {} }, id);
      await ctx.route(/supabase\.co\/(?!functions\/v1\/theme-pack|storage)/, r => r.abort());
      await PS.route(ctx, () => ({kind: "session", ttl: 3600}));
      const page = await ctx.newPage(); page.on("pageerror", e => errs.push(id + ": " + e.message));
      page.on("console", m => { if (/error|warning/.test(m.type()) && /theme|scene|engine|comp|skin|pack|calculator/i.test(m.text()) && !/ERR_|supabase|Content Security/i.test(m.text())) errs.push(id + ": " + m.text()); });
      await page.goto(`http://localhost:${server.address().port}/`);
      await page.waitForFunction(() => window.SBPACKS && window.SBSCENE && window.__sbComp && window.SBTP, null, {timeout: 30000});
      const kind = await page.evaluate(async id => { const s = SBCALCSKIN.list().find(x => x.id === id); if (!s) return "none"; if (s.group === "plain") return "plain"; const ok = await SBPACKS.want(id); await new Promise(r => setTimeout(r, 300)); return ok ? "scene" : "nopack"; }, id);
      if (kind === "none" || kind === "nopack") { errs.push(id + (kind === "none" ? ": no such theme in the app (insert it and build first)" : ": its pack didn't load")); await ctx.close(); continue; }
      const sheet = async (name, make, arg) => {
        const no = await page.evaluate(make, arg); if (no) { errs.push(`${id}: ${name}: ${no}`); return; }
        await page.waitForTimeout(350); await page.locator("#tsheet").screenshot({path: path.join(OUT, `${id}-${name}.png`)}); console.log("saved", path.join(OUT, `${id}-${name}.png`));
        await page.evaluate(() => document.querySelectorAll("#tsheet,#tpGallery").forEach(x => x.remove()));
      };
      const BOX = "position:absolute;left:0;top:0;z-index:2147483000;background:#F4F1F8;font:600 13px system-ui;color:#333;";
      if (ONLY.includes("scene") && kind === "scene") await sheet("scene", ([id, BOX]) => {
        const d = document.createElement("div"); d.id = "tsheet"; d.style.cssText = BOX + "width:1380px;padding:10px;display:grid;grid-template-columns:960px 1fr;gap:10px";
        const pic = (dk, w, h, pw, ph) => { const s = SBSCENE.svg(id, dk, w, h); return s ? `<img style="width:${pw}px;height:${ph}px;display:block;border-radius:8px" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}">` : ""; };
        d.innerHTML = [false, true].map(dk => pic(dk, 1280, 800, 960, 600) + pic(dk, 390, 844, 277, 600)).join(""); document.body.appendChild(d); return d.querySelector("img") ? "" : "no scene drawn";
      }, [id, BOX]);
      if (ONLY.includes("comp") && kind === "scene") await sheet("comp", ([id, BOX]) => {
        const t = __sbComp.themes().find(x => x.theme === id); if (!t) return "no companions";
        const set = SBCOMP.setList().find(s => s.skins.includes(id)), pieces = set ? SB_COMP_SETS.find(s => s.id === set.id).pieces : [], d = document.createElement("div"); d.id = "tsheet"; d.style.cssText = BOX + "width:1380px;padding:10px;display:grid;grid-template-columns:repeat(5,1fr);gap:8px";
        const cell = (html, label) => `<div style="background:#fff;border-radius:10px;padding:6px;text-align:center"><div class="ts-art">${html}</div>${label}</div>`;
        d.innerHTML = `<style>#tsheet .ts-art{width:250px;height:250px;margin:0 auto}#tsheet .ts-art>svg{position:static!important;width:250px!important;height:250px!important;overflow:visible;transform:none!important}</style>` + t.ids.map(c => {
          const n = (SBCOMP.nameOf && SBCOMP.nameOf(c)) || c;
          return cell(SBCOMP.rigSvg(c, {}), n + ": rest") + cell(SBCOMP.rigSvg(c, {eyes: "happy", mouth: "smile"}), "happy") + cell(SBCOMP.rigSvg(c, {rot: {armL: 115, armR: -115, head: 5, tail: 12, wingL: 26, wingR: -26}, eyes: "happy", mouth: "smile"}), "cheer")
            + cell(SBCOMP.rigSvg(c, {rot: {head: 9, tail: 14, earL: -16, earR: 16, armL: 10, armR: -10}}), "idle") + cell(set ? __sbComp.rig(c, pieces) : "", set ? set.name : "(no Signature Set)"); }).join("")
          + (set ? `<div style="grid-column:1/-1;display:flex;gap:14px;align-items:center;background:#fff;border-radius:10px;padding:10px"><b>${set.name}</b><style>#tsheet .cp-set-ics{display:flex;gap:10px;zoom:2.4}</style>${SBCOMP.setIcons(set.id)}<span>${set.blurb}</span></div>` : "");
        d.querySelectorAll(".ts-art>svg").forEach((s, i) => { s.dataset.e = i % 5 === 1 || i % 5 === 2 ? "happy" : "open"; s.dataset.prop = ""; }); document.body.appendChild(d); return "";
      }, [id, BOX]);
      if (ONLY.includes("collection") && kind === "scene") await sheet("collection", async ([id, BOX]) => {
        if (!SBTP.rec(id)) return "no Theme Collection"; await SBTPCSS.load();
        const d = document.createElement("div"); d.id = "tsheet"; d.style.cssText = BOX + "width:1380px;padding:10px;display:grid;gap:10px"; document.body.appendChild(d);
        const was = document.documentElement.dataset.theme, g = SBTP.gallery([id], {}); g.removeAttribute("id"); g.style.cssText = "position:static;background:#fff;border-radius:10px;padding:12px;width:auto;height:auto;inset:auto"; d.appendChild(g);
        const st = document.createElement("style"); st.textContent = "#tsheet .tpg-stk{display:grid;grid-template-columns:repeat(8,1fr);gap:8px}#tsheet .tpg-stk figure{margin:0;text-align:center;font-size:10px}#tsheet .tpg-stk svg{width:132px!important;height:132px!important}#tsheet .env-stk{display:block;width:132px;height:132px;margin:0 auto}#tsheet .tpg-more{display:grid;grid-template-columns:420px 1fr;gap:16px;margin-top:14px}#tsheet .tpg-pins{display:flex;gap:24px}#tsheet .tpg-pins figure{margin:16px 0 0}#tsheet .tpg-cards{display:grid;grid-template-columns:1fr 1fr;gap:16px}#tsheet .flip{width:100%;height:270px;position:relative;display:block}#tsheet h2{margin:0 0 8px;font-size:15px}";
        d.appendChild(st);
        const cards = g.querySelector(".tpg-cards"); if (cards) { const dk = document.createElement("div"); dk.dataset.theme = "dark"; dk.style.cssText = "background:#15131c;border-radius:10px;padding:12px;color:#eee"; dk.innerHTML = `<div class="tpg-cards">${cards.innerHTML}</div>`; d.appendChild(dk); }
        document.documentElement.dataset.theme = was || ""; return "";
      }, [id, BOX]);
      if (ONLY.includes("extras")) await sheet("extras", async ([id, BOX]) => {
        const pk = CMPACK.P["t_" + id], miss = []; if (!pk) miss.push("no concept map style of its own"); if (!SBCALCSKIN.designed(id)) miss.push("no calculator design");
        const d = document.createElement("div"); d.id = "tsheet"; d.style.cssText = BOX + "width:1180px;padding:14px;display:flex;gap:20px;align-items:flex-start";
        const W = 760, H = 470; let map = "";
        if (pk) {
          // a whole little map in the style: a main idea and five more, their lines drawn by the style
          const defs = (pk.defs || "") + `<pattern id="ts-tile" width="${pk.tile.w}" height="${pk.tile.h}" patternUnits="userSpaceOnUse">${pk.tile.svg.replace(/^<svg[^>]*>|<\/svg>$/g, "")}</pattern>`;
          const words = ["Cell Biology", "Membrane", "Nucleus", "Mitochondria", "Ribosomes", "Cytoskeleton"], at = [[W / 2, H / 2], [140, 90], [W - 150, 90], [130, H - 90], [W - 150, H - 90], [W / 2, 60]];
          const node = (i) => { const root = !i, t = pk.box({w: 100, h: 40, root, i: Math.max(0, i - 1)}).t || {}, sz = (root ? 21 : 16) * (t.sz || 1), n = {root, i: Math.max(0, i - 1), x: at[i][0], y: at[i][1], text: words[i], fs: sz, w: words[i].length * sz * 0.6 + 44 + (t.pad || 0), h: (root ? 58 : 44) + (t.padH || 0)};
            if (pk.round === true || (pk.round === "ideas" && !root)) n.w = n.h = root ? 130 : 112; n.b = pk.box(n); return n; };
          const N = words.map((_, i) => node(i)), R = N[0];
          const lines = N.slice(1).map((k, i) => { const top = Math.abs(k.x - R.x) < 60, sx = top ? R.x : R.x + Math.sign(k.x - R.x) * R.w / 2, sy = top ? R.y - R.h / 2 : R.y, ex = top ? k.x : k.x - Math.sign(k.x - R.x) * k.w / 2, ey = top ? k.y + k.h / 2 : k.y, mx = (sx + ex) / 2, p = top ? [[sx, sy], [sx, (sy + ey) / 2], [ex, (sy + ey) / 2], [ex, ey]] : [[sx, sy], [mx, sy], [mx, ey], [ex, ey]], L = CMPACK.drawLine(pk, p, i);
            return `${L.pre || ""}<path d="${L.d || CMPACK.D(p)}" style="fill:none;${L.st}"/>${L.post || ""}`; }).join("");
          const boxes = N.map(n => { const b = n.b, t = b.t || {}; return `<g transform="translate(${n.x} ${n.y})">${b.pre || ""}${b.o}${b.post || ""}<text x="${t.dx || 0}" y="${n.fs * 0.36 + (t.dy || 0)}" text-anchor="middle" font-size="${n.fs}" font-weight="${t.fw || 700}" fill="${t.ink || "#222"}">${t.up ? n.text.toUpperCase() : n.text}</text></g>`; }).join("");
          map = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="border-radius:12px;display:block"><defs>${defs}</defs><rect width="${W}" height="${H}" fill="${pk.base}"/><rect width="${W}" height="${H}" fill="url(#ts-tile)"/>${lines}${boxes}</svg><p style="margin:8px 0 14px">${pk.name}: ${pk.desc}</p>${CMPACK.preview(pk)}`;
        }
        d.innerHTML = `<div class="ts-calc" style="width:340px"></div><div>${map}</div>`; document.body.appendChild(d);
        document.documentElement.dataset.skin = id;   // (a Pro theme isn't worn without Pro)
        try { SBCALC.open(); await new Promise(r => setTimeout(r, 200)); for (const k of ["7", "8", "mul", "4", "5"]) await SBCALC.press(k); await new Promise(r => setTimeout(r, 200)); const w = document.querySelector(".cx-win,.cx,#cxWin,[data-cxskin]"); if (w) { document.documentElement.dataset.skin = id; SBCALCSKIN.apply(w); if (w.dataset.cxskin !== id) miss.push("calculator: showing " + (w.dataset.cxskin || "the default")); const c = w.cloneNode(true); c.removeAttribute("hidden"); c.style.position = "static"; c.style.left = c.style.top = c.style.right = c.style.bottom = "auto"; c.style.transform = "none"; d.querySelector(".ts-calc").appendChild(c); w.style.visibility = "hidden"; } } catch (e) { miss.push("calculator: " + e.message); }
        return miss.length ? miss.join("; ") : "";
      }, [id, BOX]);
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
  if (errs.length) { console.log("\nPROBLEMS:\n" + [...new Set(errs)].join("\n")); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
