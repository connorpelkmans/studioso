// node tools/make-header-tee.js [outDir]: the App Store header (logo over Hoot, Mochi and Packy cheering) as a T-shirt.
// No background: the white logo, big, over the trio and the header's sparkles, on a Studyboard blue tee (the app's --accent).
// Saves header-tee-print.png (transparent, 300 dpi, about 12 in wide, for the printer) and header-tee-mockup.png (on a shirt).
// The logo is the vector one (build-resources/brand/studyboard-logo-white.svg), so it prints sharp at any size. Its blue page
// under the S would vanish on a blue shirt, so it's printed in light sky blue (PAGE).
const {chromium, executablePath} = require('../tests/pw'); const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), OUT = process.argv[2] || path.join(ROOT, 'marketing/merch');
const {cheer} = require('./companion-cheer');
const SHIRT = process.env.SHIRT || '#2C55D6', PAGE = process.env.PAGE || '#8FC1FF';
const CSS = fs.readFileSync(path.join(ROOT, 'marketing/merch/_build/comp.css'), 'utf8');
const LOGO = fs.readFileSync(path.join(ROOT, 'build-resources/brand/studyboard-logo-white.svg'), 'utf8')
  .replace(/<!--[\s\S]*?-->/, '').replace(/fill="url\(#pg\)"/, `fill="${PAGE}"`).replace(/ width="\d+" height="\d+"/, ' width="100%" height="100%"');

// the artboard: 1200 CSS px wide = 12 in, rendered at 3x for 300 dpi
const W = 1200, H = 900, CX = W / 2;
// the logo, big: nearly the full width
const LW = 1100, LH = Math.round(LW * 240 / 1074), LT = 30;
// the trio, as in the header (Mochi jumps with both arms up, Hoot and Packy wave), sized to sit under the logo
const T = 0.9, SPREAD = Math.round(400 * T), SIDE = Math.round(390 * T), MS = Math.round(420 * T), LIFT = Math.round(84 * T);
const MTOP = LT + LH + 26, MFEET = MTOP + MS * 111 / 120, G = MFEET + LIFT;
const place = (svg, s, cx, feet, o = {}) => `<div style="position:absolute;left:${cx - s / 2}px;top:${feet - s * 111 / 120}px;width:${s}px;height:${s}px;transform-origin:50% 92%;transform:rotate(${o.rot || 0}deg) scale(${o.sx || 1},${o.sy || 1})">${svg}</div>`;
const trio = place(cheer('plain-owl', {limbs: 'waveL', mouth: 'smile'}), SIDE, CX - SPREAD, G, {rot: 5})
  + place(cheer('plain-packy', {limbs: 'waveR', mouth: 'smile'}), SIDE, CX + SPREAD, G, {rot: -5})
  + place(cheer('plain-mochi', {limbs: 'hooray', flare: true, eyes: 'happy'}), MS, CX, MFEET, {sx: .96, sy: 1.05, rot: 6});
const star4 = (x, y, r, fill) => `<path transform="translate(${x} ${y})" fill="${fill}" d="M0 ${-r}C${r * .14} ${-r * .14} ${r * .14} ${-r * .14} ${r} 0C${r * .14} ${r * .14} ${r * .14} ${r * .14} 0 ${r}C${-r * .14} ${r * .14} ${-r * .14} ${r * .14} ${-r} 0C${-r * .14} ${-r * .14} ${-r * .14} ${-r * .14} 0 ${-r}Z"/>`;
// the header's four sparkles, two yellow and two white, round Mochi
const sparkles = `<svg style="position:absolute;inset:0;overflow:visible" width="${W}" height="${H}">
  ${star4(CX - 300, MTOP + 40, 30, '#FFE45C')}${star4(CX + 300, MTOP + 24, 23, '#fff')}${star4(CX + 230, MFEET - 40, 18, '#FFE45C')}${star4(CX - 240, MFEET - 50, 15, '#fff')}</svg>`;
const ART = `<div id="art" style="position:relative;width:${W}px;height:${H}px">
  <div style="position:absolute;left:${CX - LW / 2}px;top:${LT}px;width:${LW}px;height:${LH}px">${LOGO}</div>${sparkles}${trio}</div>`;

// the tee (the shape the other merch mockups use, marketing/merch/_build/shirts.html)
function tee(color) {
  const P = 'M520 150 C560 196 630 222 700 222 C770 222 840 196 880 150 L1100 230 C1150 250 1180 280 1200 320 L1300 560 L1135 640 L1060 480 L1060 1180 C1060 1205 1045 1220 1020 1220 L380 1220 C355 1220 340 1205 340 1180 L340 480 L265 640 L100 560 L200 320 C220 280 250 250 300 230 Z';
  const collar = 'M520 150 C590 126 810 126 880 150 C840 196 770 222 700 222 C630 222 560 196 520 150Z';
  return `<svg style="position:absolute;inset:0" viewBox="0 0 1400 1400" width="1400" height="1400"><defs>
    <linearGradient id="shade" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".12"/><stop offset=".22" stop-color="#000" stop-opacity="0"/><stop offset=".78" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient>
    <clipPath id="tc"><path d="${P}"/></clipPath></defs>
    <path d="${collar}" fill="${color}"/><path d="${collar}" fill="#000" opacity=".3"/>
    <ellipse cx="700" cy="1245" rx="420" ry="22" fill="#000" opacity=".07"/>
    <path d="${P}" fill="${color}"/><rect width="1400" height="1500" clip-path="url(#tc)" fill="url(#shade)"/>
    <path d="M520 150 C560 196 630 222 700 222 C770 222 840 196 880 150 L858 142 C820 178 765 196 700 196 C635 196 580 178 542 142 Z" fill="#000" opacity=".18"/>
    <path d="M265 640 L100 560 M1135 640 L1300 560" stroke="#000" stroke-opacity=".12" stroke-width="10" stroke-linecap="round"/>
    <path d="${P}" fill="none" stroke="#000" stroke-opacity=".12" stroke-width="3"/></svg>`;
}
const page = (body, bg) => `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}
html,body{margin:0;background:${bg}}.cp-svg{width:100%;height:100%;overflow:visible;display:block}</style></head><body>${body}</body></html>`;

(async () => {
  const b = await chromium.launch({executablePath});
  // print file: transparent, trimmed to the art plus a margin
  const q = await b.newPage({viewport: {width: W, height: H}, deviceScaleFactor: 3});
  await q.setContent(page(ART, 'transparent')); await q.waitForTimeout(200);
  const printPath = path.join(OUT, 'header-tee-print.png');
  await q.locator('#art').screenshot({path: printPath, omitBackground: true}); await q.close();
  // mockup: the print area is about 12 in across a 1400 px drawing of the shirt's 21 in chest
  const p = await b.newPage({viewport: {width: 1400, height: 1400}, deviceScaleFactor: 1});
  await p.setContent(page(`<div style="position:relative;width:1400px;height:1400px">${tee(SHIRT)}
    <div style="position:absolute;left:${700 - W * .54 / 2}px;top:300px;transform:scale(.54);transform-origin:0 0">${ART}</div></div>`, '#E9EDF3'));
  await p.waitForTimeout(200);
  await p.screenshot({path: path.join(OUT, 'header-tee-mockup.png')}); await b.close();
  require('child_process').execFileSync('python3', ['-c', `
from PIL import Image
p='${printPath}'; im=Image.open(p); l,t,r,b=im.getbbox(); m=60
im.crop((max(0,l-m),max(0,t-m),min(im.width,r+m),min(im.height,b+m))).save(p, dpi=(300,300)); print('print', im.size, '->', (r-l+2*m, b-t+2*m))`], {stdio: 'inherit'});
  console.log('saved header-tee-print.png and header-tee-mockup.png in', OUT);
})();
