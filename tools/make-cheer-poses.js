// node tools/make-cheer-poses.js [out.png]: a sheet of cheering-pose concepts for Hoot, Mochi and Packy (tools/companion-cheer.js)
const {chromium} = require("playwright"), fs = require("fs"), path = require("path");
const {cheer} = require("./companion-cheer");
const ROOT = path.join(__dirname, ".."), OUT = process.argv[2] || path.join(ROOT, "build-resources/ios-listing/art/concepts/cheer-poses.png");
const CSS = fs.readFileSync(path.join(ROOT, "marketing/merch/_build/comp.css"), "utf8");
const LEX = fs.readFileSync(path.join(ROOT, "website/assets/fonts/lexend-latin-800-normal.woff2")).toString("base64");
const W = 1500, H = 640, G = 560;
// pose set: [hoot, mochi, packy], each {pose, lift, rot}
const HW = {p: {limbs: "waveL", mouth: "smile"}, rot: 4}, PW = {p: {limbs: "waveR", mouth: "smile"}, rot: -4};
const CONCEPTS = [
  {name: "E · Fist pump", note: "One arm punched up and out, the other at Mochi's side, leaning into it.",
    c: [HW, {p: {limbs: "upR", arm: "pump", flare: true}, lift: 95, rot: -6}, PW]},
  {name: "F · Reach", note: "One arm flung out wide and high, the other down, tipped toward the raised arm.",
    c: [HW, {p: {limbs: "upR", arm: "hooray", flare: true}, lift: 95, rot: 7}, PW]},
  {name: "G · Fist pump + pom-pom", note: "The fist pump with a yellow pom-pom in the raised hand.",
    c: [HW, {p: {limbs: "upR", arm: "pump", flare: true, pom: "#FFE45C"}, lift: 95, rot: -6}, PW]},
  {name: "H · Fist pump, other side", note: "The same fist pump with the left arm, so Mochi faces Hoot's wave.",
    c: [HW, {p: {limbs: "upL", arm: "pump", flare: true}, lift: 95, rot: 6}, PW]},
  {name: "A · Hooray (used in the headers)", note: "Both arms wide. Used in the headers, tilted a little.",
    c: [HW, {p: {limbs: "hooray", flare: true}, lift: 95}, PW]},
];
function trio(c) {
  const xs = [W / 2 - 430, W / 2, W / 2 + 430], ids = ["plain-owl", "plain-mochi", "plain-packy"], sz = [330, 350, 330];
  return c.map((k, i) => { const s = sz[i], lift = k.lift || 0, feet = G - lift, top = feet - s * 111 / 120;
    const sh = `<div style="position:absolute;left:${xs[i] - s * .3}px;top:${G - s * .05}px;width:${s * .6 * (1 - lift / 300)}px;margin-left:${s * .3 * lift / 300}px;height:${s * .1}px;border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,0,.35),rgba(0,0,0,0))"></div>`;
    const marks = lift ? `<svg style="position:absolute;left:${xs[i] - 60}px;top:${feet + 6}px;overflow:visible" width="120" height="60">${[-1, 0, 1].map(j => `<path d="M${60 + j * 42} ${8 - Math.abs(j) * 6}l0 ${26 - Math.abs(j) * 6}" stroke="rgba(255,255,255,.55)" stroke-width="8" stroke-linecap="round"/>`).join("")}</svg>` : "";
    return sh + marks + `<div style="position:absolute;left:${xs[i] - s / 2}px;top:${top}px;width:${s}px;height:${s}px;transform-origin:50% 92%;transform:rotate(${k.rot || 0}deg) ${i === 1 ? `scale(${k.sx || .96},${k.sy || 1.05})` : ""}">${cheer(ids[i], k.p)}</div>`; }).join("");
}
const panel = k => `<div class="panel"><div class="art">${trio(k.c)}</div><div class="cap"><b>${k.name}</b><span>${k.note}</span></div></div>`;
const html = `<!doctype html><html><head><meta charset="utf-8"><style>@font-face{font-family:Lexend;font-weight:800;src:url(data:font/woff2;base64,${LEX})}${CSS}
body{margin:0;background:#E9EDF3;font-family:Lexend;width:${W * 2 + 120}px;display:flex;flex-wrap:wrap;gap:40px;padding:40px;box-sizing:border-box}
.cp-svg{width:100%;height:100%;overflow:visible;display:block}
.panel{width:${W}px;background:#fff;border-radius:28px;overflow:hidden;box-shadow:0 6px 24px rgba(14,42,86,.12)}
.art{position:relative;width:${W}px;height:${H}px;overflow:hidden;background:radial-gradient(900px 500px at 50% 62%,#3470C4,#1E4C92 50%,#0E2A56)}
.cap{padding:26px 36px;display:flex;flex-direction:column;gap:6px}.cap b{font-size:40px;color:#0E2A56}.cap span{font-family:system-ui,sans-serif;font-size:26px;color:#5A6A86}</style></head>
<body>${CONCEPTS.map(panel).join("")}</body></html>`;
(async () => { const b = await chromium.launch(); const p = await b.newPage({viewport: {width: W * 2 + 120, height: 800}});
  await p.setContent(html); await p.evaluate(() => document.fonts.ready); await p.screenshot({path: OUT, fullPage: true}); await b.close(); console.log("made", OUT); })();
