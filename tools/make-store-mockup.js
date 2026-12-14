// node tools/make-store-mockup.js [concept-name]: a store-style mockup of a header concept, on an iPhone product page and
// a wide iPad page, to see the crop each shows. The crops are an approximation: every device shows the art safe area, centred.
const {chromium} = require("playwright"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), DIR = path.join(ROOT, "build-resources/ios-listing/art/concepts");
const NAME = process.argv[2] || "bg-9-doodle-wallpaper";
const b64 = f => "data:image/png;base64," + fs.readFileSync(f).toString("base64");
const ART = b64(path.join(DIR, NAME + ".png")), ICON = b64(path.join(ROOT, "icon-512.png"));
const SHOTS = ["01-today", "02-board", "03-due", "05-grades"].map(n => b64(path.join(ROOT, "build-resources/ios-listing/screenshots", n + ".png")));
// header crop: [crop width in art pixels, shown width, shown height], centred on the art. The iPhone shows the full height and
// about 2530 px of the width (measured from the real App Store page)
// y0: the art's top row shown (the iPad shows only about y 160-1310 of the full width)
const hdr = (cw, w, h, y0) => { const sc = w / cw; return `width:${w}px;height:${h}px;background:url(${ART}) no-repeat;background-size:${3840 * sc}px ${1646 * sc}px;background-position:${y0 == null ? "center" : `center ${-y0 * sc}px`}`; };
const info = (big) => `<div class="info ${big ? "big" : ""}"><img class="icon" src="${ICON}"><div class="t"><div class="n">Studyboard: Student Planner</div><div class="s">Deadlines &amp; grades into a plan</div>
  <div class="row"><span class="get">Get</span><span class="iap">In-App Purchases</span></div></div></div>
  <div class="stats"><div><b>Free</b><span>Price</span></div><div><b>Education</b><span>Category</span></div><div><b>4+</b><span>Age</span></div><div><b>EN</b><span>Language</span></div></div>`;
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
body{margin:0;background:#E9EDF3;font-family:-apple-system,system-ui,"Segoe UI",Roboto,sans-serif;display:flex;gap:70px;padding:60px;align-items:flex-start;width:max-content}
.cap{font-weight:700;color:#0E2A56;font-size:22px;margin:0 0 16px 6px}.cap span{font-weight:400;color:#5A6A86;font-size:17px;margin-left:8px}
.phone{width:390px;height:844px;border-radius:54px;background:#fff;overflow:hidden;position:relative;box-shadow:0 0 0 12px #111,0 0 0 14px #333,0 30px 60px rgba(0,0,0,.3)}
.island{position:absolute;top:11px;left:50%;margin-left:-62px;width:124px;height:36px;border-radius:20px;background:#000;z-index:3}
.status{position:absolute;top:16px;left:0;right:0;display:flex;justify-content:space-between;padding:0 32px 0 40px;color:#fff;font-weight:600;font-size:16px;z-index:2}
.back{position:absolute;top:58px;left:14px;width:34px;height:34px;border-radius:50%;background:rgba(0,0,0,.28);backdrop-filter:blur(8px);color:#fff;display:flex;align-items:center;justify-content:center;font-size:22px;z-index:2}
.info{display:flex;gap:14px;padding:16px 18px 10px}.icon{width:96px;height:96px;border-radius:22px;box-shadow:0 0 0 1px rgba(0,0,0,.08)}
.t .n{font-weight:700;font-size:20px;color:#000;line-height:1.15}.t .s{color:#8a8a8e;font-size:15px;margin-top:3px}
.row{display:flex;align-items:center;gap:10px;margin-top:12px}.get{background:#007AFF;color:#fff;font-weight:700;border-radius:999px;padding:6px 22px;font-size:16px}.iap{font-size:10px;color:#8a8a8e;width:60px;line-height:1.2}
.stats{display:flex;justify-content:space-around;border-top:1px solid #e5e5ea;border-bottom:1px solid #e5e5ea;margin:6px 18px;padding:10px 0}
.stats div{display:flex;flex-direction:column;align-items:center;gap:2px}.stats b{font-size:17px;color:#6c6c70}.stats span{font-size:11px;color:#8a8a8e}
.shots{display:flex;gap:10px;padding:14px 18px;overflow:hidden}.shots img{height:330px;border-radius:18px;box-shadow:0 0 0 1px rgba(0,0,0,.08)}
.ipad{width:1180px;height:820px;border-radius:36px;background:#fff;overflow:hidden;position:relative;box-shadow:0 0 0 14px #111,0 0 0 16px #333,0 30px 60px rgba(0,0,0,.3)}
.info.big .icon{width:128px;height:128px;border-radius:28px}.info.big{padding:22px 34px 12px}.info.big .n{font-size:28px}.info.big .s{font-size:18px}
.ipad .stats{margin:6px 34px}.ipad .shots{padding:16px 34px}.ipad .shots img{height:360px}
</style></head><body>
<div><div class="cap">iPhone<span>product page</span></div><div class="phone"><div class="island"></div><div class="status"><span>9:41</span><span>●●● ▮</span></div><div class="back">‹</div>
  <div style="${hdr(2528, 390, 254)}"></div>${info(false)}<div class="shots">${SHOTS.slice(0, 3).map(s => `<img src="${s}">`).join("")}</div></div></div>
<div><div class="cap">iPad<span>landscape product page</span></div><div class="ipad"><div class="back" style="top:22px;left:22px">‹</div>
  <div style="${hdr(3840, 1180, 354, 160)}"></div>${info(true)}<div class="shots">${SHOTS.map(s => `<img src="${s}">`).join("")}</div></div></div>
</body></html>`;
(async () => { const b = await chromium.launch(); const p = await b.newPage({viewport: {width: 1900, height: 1000}, deviceScaleFactor: 2});
  await p.setContent(html); await p.waitForTimeout(300);
  const out = path.join(DIR, "store-mockup-" + NAME + ".png"); await p.screenshot({path: out, fullPage: true}); await b.close(); console.log("made", out); })();
