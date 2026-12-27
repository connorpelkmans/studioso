#!/usr/bin/env node
// node scripts/theme-loops.js   (ONLY=ocean,summer for some; FORCE=1 to make them again)
// A short looping video of each animated Pro theme, light and dark (stills/loop/<theme>-l.mp4, -d.mp4): the Style Shop's Build Your
// Look preview plays it for a theme whose pack this account can't have, so everyone sees the theme move before buying it. Made from
// the packs themselves by the app's own drawing code (SBSCENE.live, stepped frame by frame, 20-scenes.js), in a browser like
// theme-stills.js. The scene runs 2 s first (so what drifts in is there), then 5 s are kept and the last second (0.4 s where things travel) is faded into the
// first, so the 4 s loop has no seam. H.264 (every browser plays it, decoded by the graphics chip), no sound. Needs ffmpeg and
// Python with Pillow. Run it after changing a scene's animation, and commit stills/loop/.
"use strict";
/* global window, document, SBPACKS, SBSCENE */
const fs = require("fs"), path = require("path"), http = require("http"), os = require("os"), {execFileSync} = require("child_process");
const root = path.join(__dirname, "..");
const {chromium, executablePath} = require("../tests/pw");
const ENT = require("../tests/ent-token-fixture"), PS = require("../tests/pack-server");
require("./app-files").build();
const OUT = path.join(root, "stills", "loop");
const W = 960, H = 600, FPS = 24, LOOP = 4, FADE = 1, WARM = 2;
// scenes where things travel (fish, balloons, sails, a train's view): a long dissolve shows them twice, so theirs is short
const QUICK = new Set(["biology", "autumn", "easter", "egypt", "gaming", "jelly", "july4", "koi", "marinebio", "nighttrain", "spring", "stpatricks", "sunset", "valentines", "volcano"]);
const MIME = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2"};

// the last FADE seconds laid over the first, fading in: frame N-1 runs on into frame 0 as the scene itself would
const BLEND = `
import sys, os
from PIL import Image
d, n, f = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
out = os.path.join(d, "o"); os.makedirs(out, exist_ok=True)
for i in range(n):
    a = Image.open(os.path.join(d, "f%04d.png" % i)).convert("RGB")
    if i < f: a = Image.blend(Image.open(os.path.join(d, "f%04d.png" % (n + i))).convert("RGB"), a, i / f)
    a.save(os.path.join(out, "o%04d.png" % i))
`;

(async () => {
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html";
    const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
    res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"});
    if (p === "/bundle/app.js") { res.end(ENT.patchApp(fs.readFileSync(f, "utf8"))); return; }
    if (p === "/index.html") { res.end(require("./csp").apply(require("./app-files").stamp(fs.readFileSync(f, "utf8")))); return; }
    fs.createReadStream(f).pipe(res);
  });
  await new Promise(r => server.listen(0, r));
  const browser = await chromium.launch({executablePath});
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "loops-")), blend = path.join(tmp, "blend.py");
  fs.writeFileSync(blend, BLEND);
  let made = 0, skipped = 0, still = 0;
  try {
    const ctx = await browser.newContext({viewport: {width: W + 40, height: H + 40}, deviceScaleFactor: 1});
    await ctx.addInitScript(() => { window.__SB_TEST = true; try { localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); } catch (e) {} });
    await ctx.route(/supabase\.co\/(?!functions\/v1\/theme-pack|storage)/, r => r.abort());
    await PS.route(ctx, () => ({kind: "session", ttl: 3600}));
    const page = await ctx.newPage();
    await page.goto(`http://localhost:${server.address().port}/`);
    await page.waitForFunction(() => window.SBPACKS && window.SBSCENE && SBSCENE.liveStep, null, {timeout: 30000});
    const ids = Object.keys(PS.manifest().packs).filter(id => id !== "sfx" && (!process.env.ONLY || process.env.ONLY.split(",").includes(id)));
    // New Year's billboard counts down live from the device's clock; a video would freeze a time that's wrong the moment it's seen,
    // so it's recorded on New Year's Day (the sign then celebrates), and last, since the page's clock stays fixed after
    ids.sort((a, b) => (a === "newyear") - (b === "newyear"));
    fs.mkdirSync(OUT, {recursive: true});
    for (const id of ids) {
      if (id === "newyear") await page.clock.setFixedTime(new Date(new Date().getFullYear() + 1, 0, 1, 12));
      const ok = await page.evaluate(async id => (await SBPACKS.want(id)) && SBSCENE.has(id) && SBSCENE.animated(id), id);
      if (!ok) { still++; continue; }
      for (const dk of [0, 1]) {
        const file = path.join(OUT, `${id}-${dk ? "d" : "l"}.mp4`);
        if (fs.existsSync(file) && !process.env.FORCE) { skipped++; continue; }
        const dir = path.join(tmp, `${id}-${dk}`); fs.mkdirSync(dir, {recursive: true});
        await page.evaluate(([id, dk, W, H, warm, FPS]) => {
          document.querySelectorAll("dialog[open]").forEach(d => d.close());
          let b = document.getElementById("loopBox");
          if (!b) { b = document.createElement("div"); b.id = "loopBox"; document.body.appendChild(b); }
          b.style.cssText = `position:fixed;left:0;top:0;width:${W}px;height:${H}px;overflow:hidden;z-index:2147483647;background:#000`;
          b.innerHTML = "";
          SBSCENE.liveStop(); SBSCENE.live(b, id, !!dk, {manual: true});
          for (let i = 0; i < warm * FPS; i++) SBSCENE.liveStep(1 / FPS);
        }, [id, dk, W, H, WARM, FPS]);
        const fade = QUICK.has(id) ? FADE * 0.4 : FADE, n = Math.round((LOOP + fade) * FPS);
        for (let i = 0; i < n; i++) {
          if (i) await page.evaluate(FPS => SBSCENE.liveStep(1 / FPS), FPS);
          await page.screenshot({path: path.join(dir, `f${String(i).padStart(4, "0")}.png`), clip: {x: 0, y: 0, width: W, height: H}});
        }
        execFileSync("python3", ["-I", blend, dir, String(LOOP * FPS), String(n - LOOP * FPS)]);
        execFileSync("ffmpeg", ["-v", "error", "-y", "-framerate", String(FPS), "-i", path.join(dir, "o", "o%04d.png"), "-c:v", "libx264", "-preset", "slow", "-crf", "30", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", file]);
        fs.rmSync(dir, {recursive: true, force: true});
        made++;
        console.log(`theme-loops: ${path.basename(file)} ${Math.round(fs.statSync(file).size / 1024)} KB`);
      }
    }
    console.log(`theme-loops: made ${made}, kept ${skipped}, ${still} themes without an animation (their still is shown)`);
  } finally { await browser.close(); server.close(); fs.rmSync(tmp, {recursive: true, force: true}); }
})().catch(e => { console.error(e); process.exit(1); });
