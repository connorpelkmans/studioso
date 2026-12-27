/* ===== module: 99-calculator-art.js: the drawing kit for calculators that are drawn, not only coloured ===== */
/* 99-calculator-skins.js puts a theme's art on the calculator. The themes' own drawings are in 99-calculator-art-<group>.js, each as
   ART.<theme id> = () => ({rim, frame, frieze, ...}), made only when that theme's calculator is first shown. */
var SBCALCART = window.SBCALCART = (() => {
  /* Art: a theme whose calculator is drawn, not only coloured. Each part is an SVG handed to the stylesheet as --a-<part>:
     rim (the carved edge of the body), frame (round the screen), frieze (the picture under the screen), lcd (a faint picture in the
     screen, behind the digits), nm, op, fn, dl, sh, eq (what is cut into the faces of the keys) and foot (the ornament under the keys). */
  const ART = {}, PARTS = ["rim", "frame", "frieze", "lcd", "nm", "op", "fn", "dl", "sh", "eq", "foot"];
  const sv = (w, h, body, defs, par = "none") => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}' preserveAspectRatio='${par}'>${defs ? `<defs>${defs}</defs>` : ""}${body}</svg>`)}")`;
  const pf = (d, f, x = "") => `<path d='${d}' fill='${f}' ${x}/>`, pl = (d, c, w = 1, x = "") => `<path d='${d}' fill='none' stroke='${c}' stroke-width='${w}' stroke-linecap='round' stroke-linejoin='round' ${x}/>`;
  const ci = (x, y, r, f, x2 = "") => `<circle cx='${x}' cy='${y}' r='${r}' fill='${f}' ${x2}/>`, op = v => `opacity='${v}'`, r1 = v => Math.round(v * 10) / 10;
  const mv = (g, x, y, s = 1, sx = 1, rot = 0) => `<g transform='translate(${x} ${y})${rot ? ` rotate(${rot})` : ""} scale(${s * sx} ${s})'>${g}</g>`;
  // an edge that goes all the way round: one stretch of it (c wide, its outside at the top) and one corner (c by c), turned to each side
  const around = (c, edge, corner) => sv(c * 3, c * 3, [0, 90, 180, 270].map(r => `<g transform='rotate(${r} ${c * 1.5} ${c * 1.5})'><svg width='${c}' height='${c}'>${corner}</svg><svg x='${c}' width='${c}' height='${c}'>${edge}</svg></g>`).join(""));
  // a band round a corner: outer radius R, inner radius r, in a corner box of R
  const bend = (R, w) => `M0 ${R}A${R} ${R} 0 0 1 ${R} 0V${w}A${R - w} ${R - w} 0 0 0 ${w} ${R}Z`, arc = (R, d) => `M${d} ${R}A${R - d} ${R - d} 0 0 1 ${R} ${d}`;
  // a long body that winds along y = f(x), half as thick as th(t); q(k) is a line along it (k = 1 its back, -1 its belly)
  const winding = (x0, x1, f, th) => { const P = [], n = Math.round((x1 - x0) / 3); for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, d = f(x + .5) - f(x - .5), l = Math.hypot(1, d); P.push([x, f(x), d / l, -1 / l, th(t)]); }
    const at = (p, k) => [r1(p[0] + p[2] * p[4] * k), r1(p[1] + p[3] * p[4] * k)], line = (k, back) => (back ? P.slice().reverse() : P).map(p => at(p, k).join(" ")).join("L");
    return {P, at, band: (a, b) => `M${line(a)}L${line(b, true)}Z`, line: k => `M${line(k)}`}; };
  // n of something, and a drawing with its mirror image (w is the width of the whole)
  const rep = (n, f) => Array.from({length: n}, (_, i) => f(i)).join(""), both = (g, w) => g + `<g transform='translate(${w} 0) scale(-1 1)'>${g}</g>`;
  // the same "random" numbers every time, 0 to 1
  const rnd = seed => () => { seed = seed * 16807 % 2147483647; return (seed - 1) / 2147483646; };
  // the faces of the keys: big (numbers, + - x, DEL, AC, =) 56 by 44, small (SHIFT and the functions) 48 by 30; inlay is a line let in along the rim
  const big = (g, defs) => sv(56, 44, g, defs), small = (g, defs) => sv(48, 30, g, defs);
  const inlay = (w, h, c, o = 1, {rx = 6, pad = 3.5, lw = 1} = {}) => `<rect x='${pad}' y='${pad}' width='${w - pad * 2}' height='${h - pad * 2}' rx='${rx}' fill='none' stroke='${c}' stroke-width='${lw}' opacity='${o}'/>`;
  // the picture under the screen: 314 by 30, g cut off inside its border (bg and line: its ground and border colours; bg may be url(#id) from defs)
  const strip = (bg, line, g, defs = "", rx = 6) => sv(314, 30, `<g clip-path='url(#c)'><path d='M0 0H314V30H0Z' fill='${bg}'/>${g}</g><rect x='.6' y='.6' width='312.8' height='28.8' rx='${rx}' fill='none' stroke='${line}' stroke-width='1.2'/>`, `<clipPath id='c'><rect x='.6' y='.6' width='312.8' height='28.8' rx='${rx}'/></clipPath>${defs}`);
  // the ornament under the keys, 120 by 26: it stands on the bottom edge
  const foot = (g, defs) => sv(120, 26, g, defs, "xMidYMax meet");
  return {ART, PARTS, sv, pf, pl, ci, op, r1, mv, around, bend, arc, winding, rep, both, rnd, inlay, big, small, strip, foot};
})();
