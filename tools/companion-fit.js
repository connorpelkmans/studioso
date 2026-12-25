// Every accessory in the shop on a theme's companions: a pixel check against companions known to wear them well, and a sheet to look at
//   node tools/companion-fit.js <theme id> [...] --out <dir> [--ref ids] [--no-check] [--pick id,id]
// Writes <dir>/<theme>-fit.png (one row per companion: bare, then a spread of head, face, neck, chest and cape pieces), <dir>/<theme>-flags.png
// (each flagged piece on its companion) and <dir>/<theme>-flags.txt. A piece is flagged when it's less visible, less on the body, further off it,
// further outside the drawing or covers more of the eyes and mouth than on any of the reference companions (--ref; finished ones by default).
// Neckwear has its own, finer check as well: tools/companion-neck-fit.js --check --only <theme>. Run its --write first, then scripts/csp.js.
"use strict";
const http = require("http"), fs = require("fs"), path = require("path");
const {chromium, executablePath} = require("../tests/pw");
const ENT = require("../tests/ent-token-fixture"), PS = require("../tests/pack-server");
const root = path.join(__dirname, "..");
const args = process.argv.slice(2), arg = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const OUT = arg("--out"), REF = (arg("--ref") || "japan,winter,gaming,diner,film,greece,engineering,aquarium").split(","), CHECK = !args.includes("--no-check");
const THEMES = args.filter((a, i) => !a.startsWith("--") && !["--out", "--ref", "--pick"].includes(args[i - 1]));
if (!OUT || !THEMES.length) { console.log("usage: node tools/companion-fit.js <theme id> [...] --out <dir> [--ref ids] [--no-check]"); process.exit(2); }
fs.mkdirSync(OUT, {recursive: true});
const MIME = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".webmanifest": "application/manifest+json"};
const server = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p === "/") p = "/index.html"; const f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); if (p === "/bundle/app.js") { r.end(ENT.patchApp(fs.readFileSync(f, "utf8"))); return; } fs.createReadStream(f).pipe(r); });
const PICK = (arg("--pick") || "beanie,hat,cap,crown,headphones,glasses,scarf,bowtie,necktie,cape,medal,star").split(",");

(async () => {
  await new Promise(r => server.listen(0, r));
  const browser = await chromium.launch({executablePath});
  const ctx = await browser.newContext({viewport: {width: 1800, height: 1000}, deviceScaleFactor: 1, serviceWorkers: "block"});
  await ctx.addInitScript(() => { window.__SB_TEST = true; try { localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studyboard:tips", "off"); localStorage.setItem("studyboard:theme-access", JSON.stringify({uid: "owner", on: true})); } catch (e) {} });
  await ctx.route(/supabase\.co\/(?!functions\/v1\/theme-pack|storage)/, r => r.abort());
  await PS.route(ctx, () => ({kind: "session", ttl: 3600}));
  // the reference companions' numbers, kept in the output folder so they're only worked out once
  const CACHE = path.join(OUT, "ref-" + REF.join("-") + ".json"), ref = CHECK && fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, "utf8")) : null;
  const need = CHECK && !ref ? THEMES.concat(REF) : THEMES;
  async function open(){
    const pg = await ctx.newPage(); await pg.goto("http://localhost:" + server.address().port + "/");
    await pg.waitForFunction(() => window.SBPACKS && window.__sbComp && window.SBCOMP && window.SB_COMP_SETS, null, {timeout: 30000});
    const bad = await pg.evaluate(async ids => { const no = []; for (const id of ids) if (!(await SBPACKS.want(id))) no.push(id); await new Promise(r => setTimeout(r, 300)); return no; }, need);
    if (bad.length) throw new Error("no pack for " + bad.join(", "));
    await pg.evaluate(() => {
      const S = 1.5, PAD = 40 * S, CW = 200 * S, W = 120 * S, cv = document.createElement("canvas"); cv.width = cv.height = CW; const cx = cv.getContext("2d", {willReadFrequently: true});
      const HIDE = ".cp-eyes .cp-e-happy,.cp-eyes .cp-e-sleepy,.cp-mouth>g:not(.cp-m-neutral),.cp-zs,.cp-prop{display:none}";
      const prep = (svg, css) => svg.replace(/<svg([^>]*)viewBox="0 0 120 120"/, `<svg$1 xmlns="http://www.w3.org/2000/svg" width="${CW}" height="${CW}" viewBox="-40 -40 200 200"`).replace(/^(<svg[^>]*>)/, `$1<style>${HIDE}${css}</style>`).replace(/ class="cp-svg"/, ' class="cp-svg" style="--cp-wear:#5B7FD6"');
      const draw = svg => new Promise((res, rej) => { const im = new Image(); im.onload = () => { cx.clearRect(0, 0, CW, CW); cx.drawImage(im, 0, 0); res(cx.getImageData(0, 0, CW, CW).data); }; im.onerror = () => rej(new Error("img")); im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); });
      const MAG = ".cp-acc,.cp-acc *{fill:#FF00FF!important;stroke:#FF00FF!important;fill-opacity:1!important;stroke-opacity:1!important;opacity:1!important}.cp-acc [fill=none]{fill:none!important}";
      const base = {};
      window.__fit = async (id, items) => {
        if (!base[id]) { const b = await draw(prep(__sbComp.rig(id, []), "")), sil = new Uint8Array(CW * CW); for (let i = 0; i < CW * CW; i++) if (b[i * 4 + 3] > 40) sil[i] = 1;
          const f = await draw(prep(__sbComp.rig(id, []), "svg *{visibility:hidden}.cp-eyes *,.cp-mouth *{visibility:visible}")), face = new Uint8Array(CW * CW); let n = 0; for (let i = 0; i < CW * CW; i++) if (f[i * 4 + 3] > 100) { face[i] = 1; n++; } base[id] = {sil, face, n}; }
        const B = base[id], out = {};
        for (const it of items) {
          const svg = __sbComp.rig(id, [it]), only = await draw(prep(svg, MAG + "svg *{visibility:hidden}.cp-acc,.cp-acc *{visibility:visible}")), full = await draw(prep(svg, MAG));
          let tot = 0, vis = 0, on = 0, o = 0, fc = 0;
          for (let i = 0; i < CW * CW; i++) { if (only[i * 4 + 3] < 128) continue; tot++; const x = i % CW, y = (i / CW) | 0; if (B.sil[i]) on++; if (x < PAD || y < PAD || x >= PAD + W || y >= PAD + W) o++; if (full[i * 4] > 200 && full[i * 4 + 1] < 60 && full[i * 4 + 2] > 200) { vis++; if (B.face[i]) fc++; } }
          let gap = 0; if (tot && !on) { gap = 60; for (let i = 0; i < CW * CW; i += 3) { if (only[i * 4 + 3] < 128) continue; const x = i % CW, y = (i / CW) | 0; for (let d = 1; d < gap; d++) if ((y + d < CW && B.sil[i + d * CW]) || (y - d >= 0 && B.sil[i - d * CW]) || (x + d < CW && B.sil[i + d]) || (x - d >= 0 && B.sil[i - d])) { gap = d; break; } } gap = Math.round(gap / S); }
          out[it] = {vis: tot ? vis / tot : 0, on: tot ? on / tot : 0, out: tot ? o / tot : 0, face: B.n ? fc / B.n : 0, gap};
        }
        return out;
      };
    });
    return pg;
  }
  const pages = await Promise.all(Array.from({length: CHECK ? 3 : 1}, open)), page = pages[0];
  const list = await page.evaluate(ids => __sbComp.themes().filter(t => ids.includes(t.theme)).flatMap(t => t.ids.map(id => ({id, theme: t.theme}))), need);
  const slots = await page.evaluate(() => SBCOMP.slots()), items = Object.keys(slots);
  const flags = {}; THEMES.forEach(t => { flags[t] = []; });
  if (CHECK) {
    const got = {}, jobs = []; list.forEach(c => { got[c.id] = {}; for (let i = 0; i < items.length; i += 60) jobs.push([c.id, items.slice(i, i + 60)]); });
    await Promise.all(pages.map(async pg => { for (let j; (j = jobs.shift());) Object.assign(got[j[0]], await pg.evaluate(([id, its]) => __fit(id, its), j)); }));
    const old = ref || {}; if (!ref) { list.filter(c => REF.includes(c.theme) && !THEMES.includes(c.theme)).forEach(c => { old[c.id] = got[c.id]; }); fs.writeFileSync(CACHE, JSON.stringify(old)); }
    const refs = Object.values(old);
    list.filter(c => THEMES.includes(c.theme)).forEach(c => items.forEach(it => {
      const m = got[c.id][it], r = refs.map(o => o[it]).filter(Boolean), lo = k => Math.min(...r.map(x => x[k])), hi = k => Math.max(...r.map(x => x[k])), why = [], pc = v => Math.round(v * 100) + "%";
      if (!r.length) return;
      if (m.vis < lo("vis") - .08) why.push(`${pc(m.vis)} visible (others ${pc(lo("vis"))} or more)`);
      if (m.on < lo("on") - .1) why.push(`${pc(m.on)} on the body (others ${pc(lo("on"))} or more)`);
      if (m.gap > hi("gap") + 1) why.push(`${m.gap} away from the body`);
      if (m.out > hi("out") + .05) why.push(`${pc(m.out)} outside the drawing (others ${pc(hi("out"))} or less)`);
      if (m.face > hi("face") + .04) why.push(`covers ${pc(m.face)} of the eyes and mouth (others ${pc(hi("face"))} or less)`);
      if (why.length) flags[c.theme].push({id: c.id, it, slot: slots[it], why: why.join(", ")});
    }));
  }
  for (const t of THEMES) {
    const ids = list.filter(c => c.theme === t).map(c => c.id), sheet = async (name, rows, w) => {
      await page.evaluate(([rows, w]) => { document.getElementById("fitSheet")?.remove(); const h = document.createElement("div"); h.id = "fitSheet"; h.style.cssText = `position:absolute;left:0;top:0;z-index:2147483647;background:#F3F1F8;padding:8px;width:${w}px;display:flex;flex-direction:column;gap:6px;font:600 10px Inter,Arial,sans-serif;color:#333`;
        h.innerHTML = rows.map(r => `<div style="display:flex;flex-wrap:wrap;gap:6px">${r.map(([id, it, cap]) => `<div style="width:126px"><div style="background:#fff;border-radius:8px;width:126px;height:126px;position:relative" class="fc">${__sbComp.rig(id, it ? [it] : [])}</div><div style="padding:2px 3px;word-break:break-word">${cap}</div></div>`).join("")}</div>`).join("");
        document.body.appendChild(h); h.insertAdjacentHTML("afterbegin", `<style>#fitSheet .fc>svg{position:absolute;left:3px;top:3px;width:120px;height:120px;overflow:visible}#fitSheet *{animation:none!important}</style>`); }, [rows, w]);
      await page.waitForTimeout(150); await page.locator("#fitSheet").screenshot({path: path.join(OUT, name)}); console.log("saved " + path.join(OUT, name)); };
    const has = PICK.filter(i => slots[i]);
    await sheet(t + "-fit.png", ids.map(id => [[id, "", id]].concat(has.map(it => [id, it, it]))), 132 * (has.length + 1) + 12);
    if (!CHECK) continue;
    fs.writeFileSync(path.join(OUT, t + "-flags.txt"), flags[t].map(f => `${f.id} ${f.it} (${f.slot}): ${f.why}`).join("\n") + "\n");
    console.log(`${t}: ${flags[t].length} of ${ids.length * items.length} flagged`);
    if (flags[t].length) await sheet(t + "-flags.png", ids.map(id => flags[t].filter(f => f.id === id).slice(0, 39).map(f => [f.id, f.it, `${f.it}: ${f.why}`])).filter(r => r.length), 1740);
  }
  await browser.close(); server.close();
})().catch(e => { console.error(e); process.exit(1); });
