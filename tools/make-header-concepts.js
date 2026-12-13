// node tools/make-header-concepts.js [outDir]: three App Store header concepts (3840x1646, Apple's header art safe area kept), logo over Hoot, Mochi (jumping) and Packy.
// Renders three App Store header concepts (3840x1646) with the Studyboard logo above Hoot, Mochi (jumping, cheering) and Packy.
const {chromium} = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = '/home/user/studioso', D = ROOT + '/marketing/merch/_build/';
const OUT = process.argv[2] || path.join(ROOT, 'build-resources/ios-listing/art/concepts');
const CSS = fs.readFileSync(D + 'comp.css', 'utf8');
const b64 = f => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
const LOGO_W = b64(ROOT + '/build-resources/brand/studyboard-logo-white.png'), LOGO_N = b64(ROOT + '/build-resources/brand/studyboard-logo-navy.png');
const W = 3840, H = 1646, SAFE = [1097, 493, 1646, 661], CX = 1920;
const INK = '#2B2233';

// ---------- characters ----------
function raw(id) { return fs.readFileSync(D + 'comp/' + id + '.svg', 'utf8'); }
function hoot() {
  let s = raw('plain-owl').replace(/data-e="[a-z]+"/, 'data-e="happy"').replace(/data-m="[a-z]+"/, 'data-m="open"');
  s = s.replace('style="transform-origin:31px 60px"', 'style="transform-origin:31px 60px;transform:rotate(128deg)"')
       .replace('style="transform-origin:89px 60px"', 'style="transform-origin:89px 60px;transform:rotate(-128deg)"');
  return s;
}
function packy() {
  let s = raw('plain-packy').replace(/data-e="[a-z]+"/, 'data-e="happy"').replace(/data-m="[a-z]+"/, 'data-m="open"');
  s = s.replace('style="transform-origin:31px 64px"', 'style="transform-origin:31px 64px;transform:rotate(118deg)"')
       .replace('style="transform-origin:89px 64px"', 'style="transform-origin:89px 64px;transform:rotate(-118deg)"');
  return s;
}
function mochi() {
  let s = raw('plain-mochi').replace(/data-e="[a-z]+"/, 'data-e="happy"').replace(/data-m="[a-z]+"/, 'data-m="open"');
  // hands thrown up at the shoulders, "\o/"
  const arm = (x1, y1, x2, y2) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${INK}" stroke-width="17" stroke-linecap="round"/><path d="M${x1} ${y1}L${x2} ${y2}" stroke="#FFF1E4" stroke-width="11" stroke-linecap="round"/>`;
  s = s.replace(/<g class="cp-p cp-armL"[^>]*><ellipse[^>]*\/><\/g>/, '').replace(/<g class="cp-p cp-armR"[^>]*><ellipse[^>]*\/><\/g>/, '');
  s = s.replace('<g class="cp-p cp-body">', `<g class="cp-arms">${arm(34, 70, 16, 49)}${arm(86, 70, 104, 49)}</g><g class="cp-p cp-body">`);
  // a big, happy open mouth
  s = s.replace(/<g class="cp-m-open">.*?<\/g>/s, `<g class="cp-m-open"><path d="M53.6 81.6Q60 80.6 66.4 81.6Q66 91.4 60 91.4Q54 91.4 53.6 81.6Z" fill="${INK}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/><path d="M56 88.6Q60 85.2 64 88.6Q60 91.2 56 88.6Z" fill="#FF8FA8"/></g>`);
  // leaves perked up
  s = s.replace('class="cp-p cp-top" style="transform-origin:60px 43px"', 'class="cp-p cp-top" style="transform-origin:60px 43px;transform:scale(1.08)"');
  return s;
}
// a character in a box of size s, feet (y=111 of the 120 viewBox) at (cx, feet), optional tilt/stretch
function place(svg, s, cx, feet, o = {}) {
  const top = feet - s * 111 / 120;
  return `<div style="position:absolute;left:${cx - s / 2}px;top:${top}px;width:${s}px;height:${s}px;transform-origin:50% 92%;transform:rotate(${o.rot || 0}deg) scale(${o.sx || 1},${o.sy || 1});${o.filter ? 'filter:' + o.filter : ''}">${svg}</div>`;
}
const shadow = (cx, y, w, a = .28, col = '0,0,0') => `<div style="position:absolute;left:${cx - w / 2}px;top:${y - w * 0.09}px;width:${w}px;height:${w * 0.18}px;border-radius:50%;background:radial-gradient(closest-side,rgba(${col},${a}),rgba(${col},0))"></div>`;

// ---------- deco ----------
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const rr = (a, b) => a + rnd() * (b - a);
const pick = a => a[Math.floor(rnd() * a.length)];
const star4 = (x, y, r, fill, rot = 0, op = 1) => `<path transform="translate(${x} ${y}) rotate(${rot})" opacity="${op}" fill="${fill}" d="M0 ${-r}C${r * .14} ${-r * .14} ${r * .14} ${-r * .14} ${r} 0C${r * .14} ${r * .14} ${r * .14} ${r * .14} 0 ${r}C${-r * .14} ${r * .14} ${-r * .14} ${r * .14} ${-r} 0C${-r * .14} ${-r * .14} ${-r * .14} ${-r * .14} 0 ${-r}Z"/>`;
const star5 = (x, y, r, fill, rot = 0, stroke = '', sw = 0) => { let p = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .48 : r; p += (i ? 'L' : 'M') + (Math.cos(a) * q).toFixed(1) + ' ' + (Math.sin(a) * q).toFixed(1); }
  return `<path transform="translate(${x} ${y}) rotate(${rot})" d="${p}Z" fill="${fill}" ${stroke ? `stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"` : ''}/>`; };
// confetti burst from (ox, oy): pieces fly outwards, denser near the middle, kept off the logo box
function confetti(n, ox, oy, cols, avoid, o = {}) {
  let g = '';
  for (let i = 0; i < n; i++) {
    const a = rr(0, Math.PI * 2), d = Math.pow(rnd(), o.pow || 0.75) * (o.reach || 2000);
    const x = ox + Math.cos(a) * d * 1.25, y = oy + Math.sin(a) * d * 0.62 - (o.lift || 0);
    if (x < -40 || x > W + 40 || y < -40 || y > H + 40) continue;
    if (avoid.some(([ax, ay, aw, ah]) => x > ax && x < ax + aw && y > ay && y < ay + ah)) continue;
    if (d < (o.inner || 260)) continue;
    const c = pick(cols), sz = rr(14, 30) * (o.scale || 1), r = rr(0, 360), k = rnd();
    if (k < .42) g += `<rect x="${-sz / 2}" y="${-sz * .28}" width="${sz}" height="${sz * .56}" rx="${sz * .12}" fill="${c}" transform="translate(${x} ${y}) rotate(${r})"/>`;
    else if (k < .62) g += `<circle cx="${x}" cy="${y}" r="${sz * .34}" fill="${c}"/>`;
    else if (k < .82) g += `<path d="M${-sz * .7} 0q${sz * .35} ${-sz * .5} ${sz * .7} 0t${sz * .7} 0" fill="none" stroke="${c}" stroke-width="${sz * .26}" stroke-linecap="round" transform="translate(${x} ${y}) rotate(${r})"/>`;
    else g += star5(x, y, sz * .55, c, r);
  }
  return g;
}
const motion = (cx, y, col, w = 5) => [-1, 0, 1].map(i => `<path d="M${cx + i * 56} ${y + 34 - Math.abs(i) * 10}l0 ${34 - Math.abs(i) * 8}" stroke="${col}" stroke-width="${w * 2}" stroke-linecap="round" opacity=".75"/>`).join('');
const cheerMarks = (col, w) => burstLines(CX - 0, 850, 250, 320, 3, col, w, 180, 46) + burstLines(CX, 850, 250, 320, 3, col, w, 0, 46);
const burstLines = (cx, cy, r1, r2, n, col, w, a0 = -90, spread = 360) => { let g = ''; for (let i = 0; i < n; i++) { const a = (a0 - spread / 2 + spread * (i + .5) / n) * Math.PI / 180;
  g += `<path d="M${cx + Math.cos(a) * r1} ${cy + Math.sin(a) * r1}L${cx + Math.cos(a) * r2} ${cy + Math.sin(a) * r2}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`; } return g; };

// ---------- layout (shared) ----------
const LOGO = {w: 820, top: 512}; LOGO.h = Math.round(LOGO.w * 240 / 1074); LOGO.left = CX - LOGO.w / 2;
const logoImg = (src, shadowCss) => `<img src="${src}" style="position:absolute;left:${LOGO.left}px;top:${LOGO.top}px;width:${LOGO.w}px;height:${LOGO.h}px;${shadowCss || ''}">`;
const AVOID = [[LOGO.left - 60, LOGO.top - 50, LOGO.w + 120, LOGO.h + 100]];
const G = 1132; // ground (feet) for Hoot and Packy
const HX = CX - 480, PX = CX + 480, SIDE = 390, MS = 420, LIFT = 84;
const trio = (o = {}) => {
  const g = o.ground || G, mg = (o.mground || g) - LIFT;
  return `${shadow(HX, g + 4, SIDE * .62, o.sh || .28, o.shc)}${shadow(PX, g + 4, SIDE * .62, o.sh || .28, o.shc)}${shadow(CX, (o.mground || g) + 4, MS * .4, (o.sh || .28) * .75, o.shc)}
  ${place(hoot(), SIDE, HX, g, {rot: 5, filter: o.cf})}
  ${place(packy(), SIDE, PX, g, {rot: -5, filter: o.cf})}
  ${place(mochi(), MS, CX, mg, {sx: .96, sy: 1.05, filter: o.cf})}`;
};

function page(bg, body) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Lexend;font-weight:800;src:url(data:font/woff2;base64,${fs.readFileSync(ROOT + '/website/assets/fonts/lexend-latin-800-normal.woff2').toString('base64')})}
${CSS}
html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden}
.cp-svg{width:100%;height:100%;overflow:visible;display:block}
#art{position:absolute;inset:0;overflow:hidden;${bg}}
svg.deco{position:absolute;inset:0;width:${W}px;height:${H}px;overflow:visible}
</style></head><body><div id="art">${body}</div></body></html>`;
}
const svgLayer = inner => `<svg class="deco" viewBox="0 0 ${W} ${H}">${inner}</svg>`;

// ---------- Concept A: Confetti night ----------
function conceptA() {
  seed = 11;
  const cols = ['#FFE45C', '#FFE45C', '#3988FE', '#6FD3A8', '#FF8FA8', '#B59BFF', '#FFFFFF', '#FF9F5A'];
  const bg = `background:radial-gradient(1900px 1100px at ${CX}px 820px,#3470C4 0%,#1E4C92 38%,#12336A 68%,#0A1F44 100%)`;
  const grid = `<div style="position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.05) 3px,transparent 3px),linear-gradient(90deg,rgba(255,255,255,.05) 3px,transparent 3px);background-size:96px 96px;background-position:${CX % 96}px 0;-webkit-mask:radial-gradient(1600px 900px at ${CX}px 820px,#000 30%,transparent 100%)"></div>`;
  const glow = `<div style="position:absolute;left:${CX - 700}px;top:${640}px;width:1400px;height:640px;border-radius:50%;background:radial-gradient(closest-side,rgba(255,228,92,.42),rgba(255,228,92,.12) 55%,rgba(255,228,92,0))"></div>`;
  const deco = svgLayer(`${confetti(520, CX, 880, cols, AVOID.concat([[HX - 170, 780, 340, 380], [PX - 170, 780, 340, 380], [CX - 200, 660, 400, 420]]), {reach: 2300, inner: 230})}
    ${cheerMarks('rgba(255,228,92,.95)', 14)}
    ${star4(CX - 300, 720, 34, '#FFE45C')}${star4(CX + 310, 700, 26, '#fff')}${star4(CX + 250, 1010, 22, '#FFE45C')}${star4(CX - 270, 990, 18, '#fff')}
    ${star4(HX - 230, 820, 26, '#fff', 0, .9)}${star4(PX + 240, 830, 30, '#FFE45C')}${star4(HX + 60, 700, 16, '#FFE45C')}${star4(PX - 40, 690, 18, '#fff')}
    ${motion(CX, 1060, 'rgba(255,255,255,.55)', 5)}`);
  return page(bg, `${grid}${glow}${deco}${trio({sh: .4})}${logoImg(LOGO_W, `filter:drop-shadow(0 10px 28px rgba(0,0,0,.35))`)}`);
}

// ---------- Concept B: Sunny notebook ----------
function conceptB() {
  seed = 29;
  const bg = `background:#F2F5FA`;
  const grid = `<div style="position:absolute;inset:0;background-image:linear-gradient(rgba(31,111,235,.08) 3px,transparent 3px),linear-gradient(90deg,rgba(31,111,235,.08) 3px,transparent 3px);background-size:96px 96px;background-position:${CX % 96}px 0"></div>`;
  // highlighter-yellow sunburst behind Mochi
  const n = 28; let rays = '';
  for (let i = 0; i < n; i++) { const a1 = (i / n) * Math.PI * 2, a2 = ((i + .5) / n) * Math.PI * 2, R = 2400;
    rays += `<path d="M${CX} 900L${CX + Math.cos(a1) * R} ${900 + Math.sin(a1) * R}L${CX + Math.cos(a2) * R} ${900 + Math.sin(a2) * R}Z" fill="#FFE45C"/>`; }
  const sun = `<svg class="deco" viewBox="0 0 ${W} ${H}"><defs><radialGradient id="fade" cx="${CX}" cy="900" r="1500" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".45" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><mask id="m"><rect width="${W}" height="${H}" fill="url(#fade)"/></mask></defs>
    <g mask="url(#m)">${rays}</g><circle cx="${CX}" cy="935" r="250" fill="#FFE45C"/><circle cx="${CX}" cy="935" r="250" fill="none" stroke="#FFD52E" stroke-width="10" stroke-dasharray="2 34" stroke-linecap="round"/></svg>`;
  // notebook doodles in pen
  const pen = '#1F6FEB', nv = '#0E2A56', sw = 9;
  const check = (x, y, s, c) => `<path d="M${x} ${y}l${s * .38} ${s * .38}l${s * .8} ${-s * .9}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const heart = (x, y, s, c, r = 0) => `<path transform="translate(${x} ${y}) rotate(${r}) scale(${s / 40})" d="M0 14C-18 2-22-12-12-18C-6-21 -1-17 0-12C1-17 6-21 12-18C22-12 18 2 0 14Z" fill="${c}" stroke="${nv}" stroke-width="${sw * 40 / s * .5}" stroke-linejoin="round"/>`;
  const swirl = (x, y, s, c, r = 0) => `<path transform="translate(${x} ${y}) rotate(${r}) scale(${s / 100})" d="M0 0C30 -40 90 -30 80 10C70 45 20 30 40 0C60 -30 120 -20 150 10" fill="none" stroke="${c}" stroke-width="${sw * 100 / s}" stroke-linecap="round"/><path transform="translate(${x} ${y}) rotate(${r}) scale(${s / 100})" d="M128 -4L152 11L132 30" fill="none" stroke="${c}" stroke-width="${sw * 100 / s}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const sticky = (x, y, w, c, r, lines) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="6" y="14" width="${w}" height="${w}" rx="10" fill="rgba(14,42,86,.12)"/><rect width="${w}" height="${w}" rx="10" fill="${c}"/><rect x="${w / 2 - 70}" y="-22" width="140" height="44" rx="6" fill="rgba(255,255,255,.65)"/>${lines.map((l, i) => `<path d="M40 ${80 + i * 62}h${l}" stroke="rgba(14,42,86,.35)" stroke-width="12" stroke-linecap="round"/>`).join('')}${check(42, 200, 60, '#1E9E74').replace(`stroke-width="${sw}"`, 'stroke-width="14"')}</g>`;
  const confB = confetti(150, CX, 860, ['#1F6FEB', '#FFB800', '#E4513B', '#1E9E74', '#7A4FD6', '#FF8FA8'], AVOID.concat([[HX - 190, 760, 380, 420], [PX - 190, 760, 380, 420], [CX - 230, 640, 460, 460]]), {reach: 1500, inner: 380, scale: .95});
  const deco = svgLayer(`${confB}
    ${cheerMarks(nv, 12)}
    ${star5(CX - 640, 640, 40, '#FFE45C', -12, nv, 8)}${star5(CX + 660, 630, 34, '#FFE45C', 14, nv, 8)}
    ${heart(HX - 250, 800, 64, '#FF8FA8', -16)}${heart(PX + 260, 790, 58, '#FF8FA8', 14)}
    ${check(HX - 320, 600, 70, pen)}${swirl(PX + 190, 560, 150, pen, -6)}
    ${star4(CX - 250, 1010, 22, pen)}${star4(CX + 260, 1000, 26, pen)}
    ${sticky(380, 560, 300, '#FFE45C', -8, [190, 150])}${sticky(3150, 520, 290, '#BFE6FF', 7, [180, 200])}
    ${sticky(120, 1060, 250, '#FFC9D6', 6, [140])}${sticky(3480, 1100, 250, '#C9F0D8', -7, [150])}
    ${motion(CX, 1060, nv, 5)}`);
  return page(bg, `${grid}${sun}${`<div style="position:absolute;left:${LOGO.left - 160}px;top:${LOGO.top - 90}px;width:${LOGO.w + 320}px;height:${LOGO.h + 180}px;border-radius:50%;background:radial-gradient(closest-side,rgba(242,245,250,.97) 55%,rgba(242,245,250,0))"></div>`}${deco}${trio({sh: .22, shc: '14,42,86'})}${logoImg(LOGO_N)}`);
}

// ---------- Concept C: Pep rally ----------
function conceptC() {
  seed = 47;
  const bg = `background:radial-gradient(1500px 900px at ${CX}px 900px,#4F8DFF 0%,rgba(79,141,255,0) 70%),linear-gradient(120deg,#1F6FEB 0%,#3D55D8 45%,#6A3FCB 100%)`;
  const bokeh = Array.from({length: 26}, () => { const r = rr(40, 160), x = rr(0, W), y = rr(0, H); return `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity="${rr(.04, .1).toFixed(2)}"/>`; }).join('');
  // bunting: two sagging strings of pennants into the top corners, behind the logo
  const pens = ['#FFE45C', '#FF8FA8', '#6FD3A8', '#FFFFFF', '#FF9F5A', '#8FC1FF'];
  function bunting(x1, y1, x2, y2, sag, n) { let g = `<path d="M${x1} ${y1}Q${(x1 + x2) / 2} ${(y1 + y2) / 2 + sag * 2} ${x2} ${y2}" fill="none" stroke="rgba(255,255,255,.85)" stroke-width="7"/>`;
    for (let i = 1; i < n; i++) { const t = i / n, x = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * (x1 + x2) / 2 + t * t * x2, y = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * ((y1 + y2) / 2 + sag * 2) + t * t * y2;
      const dx = 2 * (1 - t) * ((x1 + x2) / 2 - x1) + 2 * t * (x2 - (x1 + x2) / 2), dy = 2 * (1 - t) * ((y1 + y2) / 2 + sag * 2 - y1) + 2 * t * (y2 - ((y1 + y2) / 2 + sag * 2)), a = Math.atan2(dy, dx) * 180 / Math.PI;
      g += `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M-46 0L46 0L0 108Z" fill="${pens[i % pens.length]}" stroke="rgba(14,42,86,.25)" stroke-width="4" stroke-linejoin="round"/></g>`; } return g; }
  // books for Hoot and Packy to stand on
  function book(cx, y, w, h, col, dark, tilt = 0) { return `<g transform="translate(${cx} ${y + h / 2}) rotate(${tilt})">
    <rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="14" fill="${col}" stroke="${INK}" stroke-width="9"/>
    <rect x="${-w / 2 + 26}" y="${-h / 2 + 12}" width="${w - 40}" height="${h - 24}" rx="6" fill="#FFF8EA" stroke="${INK}" stroke-width="5"/>
    <path d="M${-w / 2 + 40} ${-h / 2 + 24}h${w - 70}M${-w / 2 + 40} ${h / 2 - 24}h${w - 70}" stroke="#E6DCC8" stroke-width="5"/>
    <rect x="${-w / 2}" y="${-h / 2}" width="40" height="${h}" rx="14" fill="${dark}" stroke="${INK}" stroke-width="9"/></g>`; }
  const BT = 1090; // top of the book stacks
  const stack = (cx, a, b) => book(cx + 6, BT + 46, 330, 50, b[0], b[1], 1.5) + book(cx, BT, 300, 48, a[0], a[1], -1.5);
  // floating stickers: the app's ideas, round badges
  const badge = (x, y, r, fill, inner, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot})"><circle r="${r}" cx="6" cy="12" fill="rgba(14,20,60,.25)"/><circle r="${r}" fill="#fff" stroke="${INK}" stroke-width="8"/><circle r="${r - 16}" fill="${fill}"/>${inner}</g>`;
  const tick = r => `<path d="M${-r * .42} 0l${r * .3} ${r * .3}l${r * .55} ${-r * .6}" fill="none" stroke="#fff" stroke-width="${r * .2}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const aplus = r => `<text x="0" y="${r * .3}" text-anchor="middle" font-family="Lexend" font-weight="800" font-size="${r * .9}" fill="#fff">A+</text>`;
  const tomato = r => `<circle r="${r * .5}" cy="${r * .08}" fill="#fff" opacity=".0"/><circle r="${r * .48}" cy="${r * .1}" fill="#E4513B" stroke="#fff" stroke-width="${r * .08}"/><path d="M0 ${-r * .36}l${-r * .22} ${-r * .14}M0 ${-r * .36}l${r * .22} ${-r * .14}M0 ${-r * .36}l0 ${-r * .2}" stroke="#7BE0A6" stroke-width="${r * .12}" stroke-linecap="round"/>`;
  const flame = r => `<path transform="scale(${r / 60})" d="M0 -38C14 -20 30 -10 26 12C23 30 10 38 0 38C-10 38 -23 30 -26 12C-28 -2 -18 -12 -12 -20C-10 -8 -4 -4 0 -6C6 -14 4 -26 0 -38Z" fill="#fff"/>`;
  const cal = r => `<g><rect x="${-r * .46}" y="${-r * .4}" width="${r * .92}" height="${r * .82}" rx="${r * .12}" fill="#fff"/><rect x="${-r * .46}" y="${-r * .4}" width="${r * .92}" height="${r * .24}" rx="${r * .1}" fill="#0E2A56"/><text x="0" y="${r * .32}" text-anchor="middle" font-family="Lexend" font-weight="800" font-size="${r * .46}" fill="#0E2A56">14</text></g>`;
  const deco = svgLayer(`${bokeh}
    ${bunting(-40, 120, LOGO.left - 140, 360, 70, 9)}${bunting(W + 40, 120, LOGO.left + LOGO.w + 140, 360, 70, 9)}
    ${confetti(300, CX, 860, ['#FFE45C', '#FFE45C', '#FF8FA8', '#6FD3A8', '#FFFFFF', '#FF9F5A'], AVOID.concat([[HX - 190, 760, 380, 420], [PX - 190, 760, 380, 420], [CX - 220, 640, 440, 440], [0, 0, W, 300]]), {reach: 2100, inner: 260})}
    ${cheerMarks('rgba(255,228,92,.95)', 14)}
    ${badge(720, 760, 110, '#1E9E74', tick(110), -8)}${badge(1010, 1190, 82, '#E4513B', aplus(82), 10)}
    ${badge(3130, 760, 106, '#B86A00', flame(106), 8)}${badge(2850, 1200, 84, '#7A4FD6', cal(84), -10)}
    ${badge(300, 1260, 76, '#FFB800', tomato(76), 6)}${badge(3560, 1290, 74, '#1F6FEB', tick(74), -6)}
    ${star4(CX - 300, 720, 34, '#FFE45C')}${star4(CX + 310, 700, 28, '#fff')}${star4(CX + 250, 1010, 22, '#FFE45C')}${star4(CX - 260, 1000, 20, '#fff')}
    ${stack(HX, ['#E4513B', '#B23A28'], ['#1E9E74', '#157A59'])}${stack(PX, ['#7A4FD6', '#5A35A8'], ['#FFB800', '#C98E00'])}
    ${motion(CX, 1050, 'rgba(255,255,255,.6)', 5)}`);
  return page(bg, `${deco}${trio({ground: BT + 4, mground: G - 10, sh: .3, shc: '14,20,60'})}${logoImg(LOGO_W, 'filter:drop-shadow(0 10px 0 rgba(14,20,60,.28))')}`);
}

(async () => {
  const b = await chromium.launch();
  const list = {'concept-a-confetti-night': conceptA(), 'concept-b-sunny-notebook': conceptB(), 'concept-c-pep-rally': conceptC()};
  for (const [name, html] of Object.entries(list)) {
    const p = await b.newPage({viewport: {width: W, height: H}, deviceScaleFactor: 1});
    await p.setContent(html, {waitUntil: 'load'}); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150);
    await p.screenshot({path: path.join(OUT, name + '.png')});
    await p.evaluate(([x, y, w, h]) => { const d = document.createElement('div'); d.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;outline:8px solid #0f0;background:rgba(0,255,0,.10)`; document.body.appendChild(d); }, SAFE);
    await p.screenshot({path: path.join(OUT, 'check-' + name + '.png')});
    console.log('made', name); await p.close();
  }
  await b.close();
})();
