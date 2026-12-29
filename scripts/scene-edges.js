#!/usr/bin/env node
// node scripts/scene-edges.js [ids]: a phone's theme scene ends just above the tab bar (and some start under the header); behind
// those it fades into its own edge colours. This draws every scene at a phone's size, light and dark, reads the colours along its
// bottom edge (and its top, for the scenes in HANGS, 20-scenes.js) and writes them into SCENE_EDGES in src/js/20-scenes-lib.js.
"use strict";
/* global document, window, Image */
const fs = require("fs"), path = require("path"), root = path.join(__dirname, "..");
const {chromium, executablePath} = require("../tests/pw");
const LIB = path.join(root, "src/js/20-scenes-lib.js"), src = fs.readFileSync(LIB, "utf8");
const hangs = new Set(/const HANGS = new Set\("([^"]+)"/.exec(fs.readFileSync(path.join(root, "src/js/20-scenes.js"), "utf8"))[1].split(" "));
const W = 402, STOPS = 9;
// where something standing on the edge (a stool, a leaf, a chip) covers the ground's or the wall's own colour: which stretch to
// use for each of the nine instead, [bottom, top]
const all9 = n => Array(STOPS).fill(n);
const USE = {civics: [all9(4)], onsen: [all9(4)], ramen: [all9(4)], volcano: [all9(4)], spring: [all9(4)], compsci: [all9(6), all9(8)], stpatricks: [all9(4)], valentines: [[5, 5, 5, 3, 4, 5, 5, 5, 5]], candy: [[0, 1, 2, 3, 3, 6, 6, 7, 8]]};
(async () => {
  const b = await chromium.launch({executablePath});
  try {
    const at = src.indexOf("var SCENE_EDGES = "), end = src.indexOf("\n", at), table = JSON.parse(src.slice(at + 18, end - 1));
    const p = await b.newPage({viewport: {width: W * 6, height: 820}});
    await p.setContent("<body style='margin:0;display:flex'></body>"); await p.addScriptTag({content: src + "\n;window.LIB = SCN20_LIB;"});
    const all = process.argv.length > 2 ? process.argv.slice(2) : await p.evaluate(() => Object.keys(window.LIB.SCENES));
    for (const dk of [false, true]) for (let i = 0; i < all.length; i += 6) {
      const ids = all.slice(i, i + 6);
      const hs = await p.evaluate(([ids, dk, W, tops]) => {
        const LIB = window.LIB, hs = []; document.body.innerHTML = "";
        ids.forEach((id, n) => {
          // the size 20-scenes.js gives it on a 402 x 874 phone with a notch
          const room = 874 - 64 - (tops[n] ? 111 : 0), k = Math.min(W / 390, room / 760), bw = Math.round(W / k), bh = Math.round(room / k), A = {};
          LIB.setAnim(A); const v = LIB.buildSceneAt(id, dk, bw, bh, false); LIB.setAnim(null); LIB.setScale(k);
          const eng = LIB.ENGINES[id] ? LIB.ENGINES[id](A, v, dk) : null, H = Math.round(bh * k); hs.push(H);
          const lay = L => { let s = ""; for (const q in L) if (/^[a-zA-Z]$/.test(q) && L[q] && L[q].d) s += /^[st]$/.test(q) ? `<path d="${L[q].d}" fill="none" stroke="${L[q].c}" stroke-width="${L[q].w}"/>` : `<path d="${L[q].d}" fill="${L[q].c}"/>`; return `<svg style="position:absolute;left:0;top:0;overflow:visible" width="${W}" height="${H}" viewBox="${v.vb}" preserveAspectRatio="none">${s}${L.raw || ""}</svg>`; };
          const d = document.createElement("div"), cv = `<canvas width="${W}" height="${H}" style="position:absolute;left:0;top:0"></canvas>`;
          d.style.cssText = `position:relative;flex:none;overflow:hidden;width:${W}px;height:${H}px;background:${v.sky}`;
          d.innerHTML = (v.band.h ? `<div style="position:absolute;left:0;width:100%;top:${v.band.top * k}px;bottom:0;background:${v.band.bg}"></div>` : "") + lay(v.far) + lay(v.refl) + lay(v.mid) + cv + lay(v.near) + cv; document.body.append(d);
          if (eng) { const c = [...d.querySelectorAll("canvas")].map(x => x.getContext("2d")); eng.step(1 / 30, 1 / 30, {s: 1, a: 1}); c.forEach(x => x.setTransform(k, 0, 0, k, 0, 0)); eng.draw(c[0], c[1], 1 / 30, {s: 1, a: 1}); if (eng.stat) { eng.stat.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px`; d.insertBefore(eng.stat, d.lastChild); } }
        });
        return hs;
      }, [ids, dk, W, ids.map(id => hangs.has(id))]);
      await p.waitForTimeout(80);
      const shot = (await p.screenshot()).toString("base64");
      const got = await p.evaluate(async ([shot, hs, W, N, tops, use]) => {
        const im = new Image(); im.src = "data:image/png;base64," + shot; await im.decode();
        const c = document.createElement("canvas"); c.width = im.width; c.height = im.height; const x = c.getContext("2d"); x.drawImage(im, 0, 0);
        const mid = a => a.sort((p, q) => p - q)[a.length >> 1];
        // the middle colour of each stretch of the edge (so a stem or a petal doesn't count), evened out with its neighbours
        const row = (n, y, h, use) => { let raw = []; for (let i = 0; i < N; i++) { const w = Math.floor(W / N), d = x.getImageData(n * W + i * w, y, w, h).data, ch = [[], [], []]; for (let q = 0; q < d.length; q += 4) for (let z = 0; z < 3; z++) ch[z].push(d[q + z]); raw.push(ch.map(mid)); } if (use) raw = use.map(i => raw[i]);
          return raw.map((_, i) => "#" + [0, 1, 2].map(z => { let s = 0, t = 0; for (let j = -2; j <= 2; j++) { const v = raw[Math.max(0, Math.min(N - 1, i + j))][z], g = [6, 4, 1][Math.abs(j)]; s += v * g; t += g; } return Math.round(s / t).toString(16).padStart(2, "0"); }).join("")); };
        return hs.map((H, n) => tops[n] ? [row(n, H - 16, 15, use[n][0]), row(n, 1, 8, use[n][1])] : [row(n, H - 16, 15, use[n][0])]);
      }, [shot, hs, W, STOPS, ids.map(id => hangs.has(id)), ids.map(id => USE[id] || [])]);
      ids.forEach((id, n) => { (table[id] = table[id] || [])[dk ? 1 : 0] = got[n]; });
    }
    fs.writeFileSync(LIB, src.slice(0, at + 18) + JSON.stringify(table) + src.slice(end - 1));
    console.log("scene-edges: " + all.length + " scenes, light and dark");
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exit(1); });
