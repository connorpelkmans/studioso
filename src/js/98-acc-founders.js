/* ===== module: 98-acc-founders.js ===== */
/* The Founder and Early Supporter wardrobe: 15 animated pieces, five per theme, never sold. City of Gold's are Mythical and only
   for Founders; Dragon's Peak's and Atlantis's are Legendary, for Founders and Early Supporters (early: "founder" or "early",
   checked by isEarned in 98-companion.js through SBEARLY.has). Like the Gifted Set, a piece stays hidden until it's yours.
   Same fit rules as 98-comp-acc.js: head around (0,0) at anchors.top (band at y 0..4, about 34 wide); face art(g) from the eyes;
   neck art(hw) for a body hw wide; chest "pin" (to one side) or "mid" (hanging in the middle). */
var FOUNDER_ACC = K => {
  const {OUT, INK} = K, f = n => Math.round(n * 100) / 100;
  const A = (k, inner, st) => `<g class="cpa cpa-${k}"${st ? ` style="${st}"` : ""}>${inner}</g>`;
  const line2 = (d, w, col) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${f(w + 2)}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const ny = (hw, y0, dip, x) => f(y0 + dip * (1 - (x / hw) * (x / hw)));
  const along = (hw, y0, dip, n, s) => { const out = []; for (let i = 0; i < n; i++) { const x = n === 1 ? 0 : -hw * s + (2 * hw * s) * i / (n - 1); out.push([f(x), ny(hw, y0, dip, x)]); } return out; };
  const arcP = (hw, y0, dip, sp) => { const a = hw * (sp || 1), ye = ny(hw, y0, dip, a); return `M${f(-a)} ${ye}Q0 ${f(2 * (y0 + dip) - ye)} ${f(a)} ${ye}`; };
  const pair = (g, fn) => `<g transform="translate(${g.lx} ${g.y}) scale(-1 1)">${fn(g.R)}</g><g transform="translate(${g.rx} ${g.y})">${fn(g.R)}</g>`;
  const bridge = (g, lift, w, col) => line2(`M${f(g.lx + g.R * .92)} ${f(g.y - g.R * .25)}Q${g.mx} ${f(g.y - g.R * .25 - lift)} ${f(g.rx - g.R * .92)} ${f(g.y - g.R * .25)}`, w || 1.8, col || INK);
  const temples = (g, w, col) => line2(`M${f(g.lx - g.R * 1.02)} ${f(g.y - g.R * .3)}l-${f(Math.min(3, g.ext))} -.6M${f(g.rx + g.R * 1.02)} ${f(g.y - g.R * .3)}l${f(Math.min(3, g.ext))} -.6`, w || 1.6, col || INK);
  const shine = R => `<path d="M${f(-R * .55)} ${f(-R * .45)}q${f(R * .3)} ${f(-R * .3)} ${f(R * .7)} ${f(-R * .35)}" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="1.5" stroke-linecap="round"/>`;
  const G = id => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF2B0"/><stop offset=".45" stop-color="#F5C542"/><stop offset="1" stop-color="#C8901E"/></linearGradient>`;
  const star = (x, y, r, fill, sw, n = 5, k = .45) => { let p = ""; for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r * k : r; p += (i ? "L" : "M") + f(x + q * Math.cos(a)) + " " + f(y + q * Math.sin(a)); } return `<path d="${p}Z" fill="${fill}"${sw ? ` ${OUT(sw)}` : ""}/>`; };
  const twk = (x, y, r, d) => `<g transform="translate(${x} ${y})">${A("glint", `<path d="M0 ${-r}Q${f(r * .15)} ${f(-r * .15)} ${r} 0Q${f(r * .15)} ${f(r * .15)} 0 ${r}Q${f(-r * .15)} ${f(r * .15)} ${-r} 0Q${f(-r * .15)} ${f(-r * .15)} 0 ${-r}Z" fill="#fff"/>`, `animation-delay:${d}s`)}</g>`;
  const scarf = (hw, base, extra, id) => { const e = f(hw + 4), band = `M${-hw} -5Q0 2 ${hw} -5Q${e} 0 ${hw} 5.5Q0 12 ${-hw} 5.5Q${-e} 0 ${-hw} -5Z`, k = f(hw * .45 - 9.5), tail = `M${f(+k + 6)} 4L${f(+k + 9)} 21L${f(+k + 18)} 19.5L${f(+k + 13)} 3Z`;
    return `<clipPath id="${id}"><path d="${band}"/><path d="${tail}"/></clipPath><path d="${band}" fill="${base}"/><path d="${tail}" fill="${base}"/><g clip-path="url(#${id})">${extra}</g><path d="${band}" fill="none" ${OUT(2.4)}/><path d="${tail}" fill="none" ${OUT(2.4)}/><path d="M${f(-hw + 2)} -1.5Q0 5 ${f(hw - 2)} -1.5" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="2" stroke-linecap="round"/>`; };
  const ribbon = (c) => `<path d="M-6 -12L0 -3L6 -12" fill="none" stroke="${INK}" stroke-width="5.6" stroke-linejoin="round"/><path d="M-6 -12L0 -3L6 -12" fill="none" stroke="${c}" stroke-width="3" stroke-linejoin="round"/>`;
  const sweepIn = (id, shape, w) => `<clipPath id="${id}">${shape}</clipPath><g clip-path="url(#${id})">${A("sweep", `<path d="M-3 -24L1 -24L-3 20L-7 20Z" fill="#fff" opacity=".85"/>`, `--sw:${w}px`)}</g>`;
  const M = o => { const r = Object.assign({rarity: "mythic", anim: true, gift: true, early: /^cg-/.test(o.id) ? "founder" : "early"}, o);
    if (r.slot === "chest") { const art = r.art, k = r.at === "mid" ? 1.3 : 1.45; r.art = (...a) => `<g transform="scale(${k})">${art(...a)}</g>`; }
    return r; };
  const leafPath = "M0 0C-2 -2 -3.4 -1 -3 -3.6C-4.6 -4 -4.4 -6 -2.6 -6.4C-3 -8.4 -1 -9 0 -10.6C1 -9 3 -8.4 2.6 -6.4C4.4 -6 4.6 -4 3 -3.6C3.4 -1 2 -2 0 0Z";

  return [
    /* ---------- City of Gold ---------- */
    M({id: "cg-suncrown", name: "Crown of the Sun King", slot: "head", def: "#F5C542", icon: [14, .8], art: () => {
      const rays = Array.from({length: 9}, (_, i) => { const a = -150 + i * 15; return `<path d="M0 -4L2.2 -17L0 -21L-2.2 -17Z" transform="translate(0 2) rotate(${a + 90})" fill="url(#cgScG)" ${OUT(1.3)}/>`; }).join("");
      return `<defs>${G("cgScG")}</defs>${A("glow", `<circle cy="-6" r="20" fill="#FFE27A" opacity=".35"/>`, "animation-duration:3s")}${rays}<path d="M-15 4C-15 -6 15 -6 15 4Z" fill="url(#cgScG)" ${OUT(2.2)}/><rect x="-16" y="0" width="32" height="5.6" rx="2.6" fill="#C8901E" ${OUT(1.8)}/>
        <circle cy="-3" r="3.4" fill="#1EA67A" ${OUT(1.3)}/>${A("gemglint", `<circle cy="-3" r="3.4" fill="#fff"/>`)}${[-10, -5, 5, 10].map((x, i) => `<circle cx="${x}" cy="2.8" r="1.2" fill="#FFF2B0"/>${A("glint", `<circle cx="${x}" cy="2.8" r="2.2" fill="#fff"/>`, `animation-delay:${f(-i * .5)}s`)}`).join("")}`; }}),
    M({id: "cg-sunspecs", name: "Sun-disc Spectacles", slot: "face", def: "#F5C542", art: g =>
      `<defs>${G("cgSsG")}</defs><clipPath id="cgSsC"><circle r="${f(g.R)}"/></clipPath>${bridge(g, 2.4, 1.8, "#F5C542")}${temples(g, 1.6, "#F5C542")}${pair(g, R => `${Array.from({length: 8}, (_, i) => `<path d="M0 ${f(-R - 1)}L1.4 ${f(-R - 4)}L-1.4 ${f(-R - 4)}Z" transform="rotate(${i * 45})" fill="#F5C542" ${OUT(.8)}/>`).join("")}<circle r="${f(R)}" fill="#FFB43D" fill-opacity=".45"/><g clip-path="url(#cgSsC)">${A("sweep", `<path d="M${f(-R * .5)} ${f(-R * 1.2)}L${f(R * .05)} ${f(-R * 1.2)}L${f(-R * .5)} ${f(R * 1.2)}L${f(-R * 1.05)} ${f(R * 1.2)}Z" fill="#fff" opacity=".9"/>`, `--sw:${f(R * 2.4)}px`)}</g><circle r="${f(R)}" fill="none" stroke="${INK}" stroke-width="4.6"/><circle r="${f(R)}" fill="none" stroke="url(#cgSsG)" stroke-width="2.6"/>${shine(R)}`)}`}),
    M({id: "cg-torc", name: "Emerald Torc", slot: "neck", def: "#F5C542", art: hw => {
      const d = arcP(hw, -1, 6.4, .96), e = along(hw, -1, 6.4, 2, .96);
      return `<defs>${G("cgToG")}</defs>${line2(d, 4.4, "#F5C542")}<path d="${d}" fill="none" stroke="#FFF2B0" stroke-width="1.2" stroke-dasharray="1.2 3" stroke-linecap="round"/>${e.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.6" fill="url(#cgToG)" ${OUT(1.6)}/>`).join("")}
        <g transform="translate(0 ${ny(hw, -1, 6.4, 0)})"><path d="M0 -1L5 4L0 11L-5 4Z" fill="#1EA67A" ${OUT(1.6)}/><path d="M0 -1L5 4H-5Z" fill="#6FE0B4"/>${A("gemglint", `<path d="M0 -1L5 4L0 11L-5 4Z" fill="#fff"/>`)}</g>${twk(f(-hw * .55), ny(hw, -1, 6.4, -hw * .55), 2.4, -.8)}${twk(f(hw * .5), ny(hw, -1, 6.4, hw * .5), 2.4, -2)}`; }}),
    M({id: "cg-medallion", name: "Sun Medallion", slot: "chest", at: "mid", def: "#F5C542", art: () =>
      `<defs>${G("cgMdG")}</defs>${ribbon("#0F7A5A")}<g transform="translate(0 4)">${A("spin", `<circle r="11" fill="none"/>${Array.from({length: 12}, (_, i) => `<path d="M0 -8L1.6 -11.4L-1.6 -11.4Z" transform="rotate(${i * 30})" fill="#F5C542" ${OUT(.9)}/>`).join("")}`, "animation-duration:10s")}<circle r="7.6" fill="url(#cgMdG)" ${OUT(1.8)}/><circle r="5" fill="none" stroke="#C8901E" stroke-width="1"/><circle cx="-1.8" cy="-.6" r=".9" fill="#8A5A12"/><circle cx="1.8" cy="-.6" r=".9" fill="#8A5A12"/><path d="M-2 2Q0 3.6 2 2" fill="none" stroke="#8A5A12" stroke-width="1" stroke-linecap="round"/>${twk(7, -7, 3, -1.2)}</g>`}),
    M({id: "cg-idolpin", name: "Golden Idol Pin", slot: "chest", at: "pin", def: "#F5C542", art: () =>
      `<defs>${G("cgIpG")}</defs><path d="M-4.4 7L-5.4 -2C-5.4 -7.6 5.4 -7.6 5.4 -2L4.4 7Z" fill="url(#cgIpG)" ${OUT(1.4)}/><path d="M-5.6 -3.4H5.6" stroke="#C8901E" stroke-width="1.2"/><rect x="-2.8" y="-1.6" width="2" height="1.4" rx=".4" fill="#8A5A12"/><rect x=".8" y="-1.6" width="2" height="1.4" rx=".4" fill="#8A5A12"/><path d="M-2 3H2" stroke="#8A5A12" stroke-width="1" stroke-linecap="round"/>${sweepIn("cgIpC", `<path d="M-4.4 7L-5.4 -2C-5.4 -7.6 5.4 -7.6 5.4 -2L4.4 7Z"/>`, 6)}${twk(5, -6, 2.6, -.6)}`}),

    /* ---------- Dragon's Peak ---------- */
    M({rarity: "legendary", id: "dp-horncirclet", name: "Dragon Horn Circlet", slot: "head", def: "#2F8A62", icon: [12, .85], art: () =>
      `<defs>${G("dpHcG")}</defs><path d="M-11 1C-14 -6 -14 -14 -9 -19C-9 -13 -7 -8 -5 -3ZM11 1C14 -6 14 -14 9 -19C9 -13 7 -8 5 -3Z" fill="url(#dpHcG)" ${OUT(1.8)}/><rect x="-16" y="-1" width="32" height="6" rx="3" fill="#2F8A62" ${OUT(2)}/><path d="M-13 2H13" stroke="#8EE0B6" stroke-width="1.2" stroke-dasharray="2 2"/>
       <g transform="translate(0 2)">${A("aura", `<circle r="5.6" fill="#BFFFE2" opacity=".55"/>`, "animation-duration:2.4s")}<circle r="3.4" fill="#E8FFF6" ${OUT(1.3)}/><circle cx="-1" cy="-1" r="1" fill="#fff"/></g>${twk(-10, -18, 2.6, 0)}${twk(10, -18, 2.6, -1.5)}`}),
    M({rarity: "legendary", id: "dp-pearlmonocle", name: "Dragon Pearl Monocle", slot: "face", def: "#F5C542", art: g =>
      `<defs>${G("dpPmG")}</defs><g transform="translate(${g.rx} ${g.y})"><circle r="${f(g.R * 1.05)}" fill="#E8FFF6" fill-opacity=".45" stroke="${INK}" stroke-width="4.6"/><circle r="${f(g.R * 1.05)}" fill="none" stroke="url(#dpPmG)" stroke-width="2.4"/>${shine(g.R)}
       <g transform="translate(${f(g.R * .7)} ${f(g.R * .9)})">${A("swing", `<path d="M0 0Q2.4 5 0 10" fill="none" stroke="#F5C542" stroke-width="1.2" stroke-dasharray="1.6 1.2"/><g transform="translate(0 12)">${A("aura", `<circle r="3.6" fill="#BFFFE2" opacity=".6"/>`)}<circle r="2.2" fill="#F4FFFA" ${OUT(.9)}/></g>`, "transform-origin:0 0;animation-duration:1.9s")}</g></g>`}),
    M({rarity: "legendary", id: "dp-cloudscarf", name: "Cloud-silk Scarf", slot: "neck", def: "#E9F1FF", art: hw => {
      let c = ""; for (let x = -hw - 60; x < hw + 60; x += 14) c += `<path d="M${f(x)} 6C${f(x)} 2 ${f(x + 4)} 0 ${f(x + 7)} 2C${f(x + 9)} -2 ${f(x + 14)} -1 ${f(x + 14)} 3" fill="none" stroke="#9FB6E8" stroke-width="1.3" stroke-linecap="round"/>`;
      return scarf(hw, "#E9F1FF", A("flow", c, "animation-duration:5s"), "dpCsC"); }}),
    M({rarity: "legendary", id: "dp-flamepearl", name: "Flaming Pearl", slot: "chest", at: "mid", def: "#FF8A3D", art: () =>
      `${ribbon("#C8442E")}<g transform="translate(0 10) scale(.86)">${A("flicker", `<path d="M0 -17C3 -12 9 -10 9 -2C9 5 5 9 0 9C-5 9 -9 5 -9 -2C-9 -7 -6 -9 -4.6 -13C-3.4 -10 -2 -9 -1 -10C-1 -12.6 -1 -14.6 0 -17Z" fill="#FF6A3D" ${OUT(1.3)}/><path d="M0 -11C2 -8 6 -6 6 -1C6 4 3 7 0 7C-3 7 -6 4 -6 -1C-6 -4 -4 -6 -3 -8C-2 -6 -1 -6 0 -7Z" fill="#FFB43D"/>`, "transform-origin:50% 100%")}<circle cy="1" r="4.6" fill="#FFFBF0" ${OUT(1.4)}/><circle cx="-1.4" cy="-.4" r="1.3" fill="#fff"/>${A("glint", `<circle cy="1" r="5" fill="#fff"/>`)}</g>`}),
    M({rarity: "legendary", id: "dp-lanternpin", name: "Paper Lantern Pin", slot: "chest", at: "pin", def: "#E4513B", art: () =>
      `<path d="M0 -10V-7" stroke="${INK}" stroke-width="1.2"/><g transform="translate(0 -7)">${A("swing", `<rect x="-3.4" y="0" width="6.8" height="1.8" rx=".6" fill="#2A2A33"/><ellipse cy="6.4" rx="5.4" ry="5" fill="#E4513B" ${OUT(1.3)}/>${A("glow", `<ellipse cy="6.4" rx="3.6" ry="3.4" fill="#FFD36B"/>`, "animation-duration:1.8s")}<path d="M-5 6.4H5M-4 3.6H4M-4 9.2H4" stroke="#B8362A" stroke-width=".7"/><rect x="-3.4" y="11" width="6.8" height="1.8" rx=".6" fill="#2A2A33"/><path d="M0 12.8V16.4" stroke="#F5C542" stroke-width="1.2"/>`, "transform-origin:50% 0;animation-duration:1.6s")}</g>`}),

    /* ---------- Atlantis ---------- */
    M({rarity: "legendary", id: "at-coralcrown", name: "Coral & Pearl Crown", slot: "head", def: "#FF7A8A", icon: [12, .85], art: () =>
      `${[[-11, 1, -14], [0, 1, 0], [11, 1, 14]].map(([x, y, a], i) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0 0V-12M0 -7L-4 -11M0 -9L4 -14M-4 -11L-5 -15M4 -14L6 -16" fill="none" stroke="${INK}" stroke-width="4.4" stroke-linecap="round"/><path d="M0 0V-12M0 -7L-4 -11M0 -9L4 -14M-4 -11L-5 -15M4 -14L6 -16" fill="none" stroke="${["#FF7A8A", "#FF9A6A", "#FF7A8A"][i]}" stroke-width="2.4" stroke-linecap="round"/></g>`).join("")}
       <rect x="-16" y="-1" width="32" height="6" rx="3" fill="#2BB6C8" ${OUT(2)}/>${[-11, -5.5, 0, 5.5, 11].map((x, i) => `<circle cx="${x}" cy="2" r="1.9" fill="#FFFBF2" ${OUT(.8)}/>${A("glint", `<circle cx="${x}" cy="2" r="2.6" fill="#fff"/>`, `animation-delay:${f(-i * .4)}s`)}`).join("")}`}),
    M({rarity: "legendary", id: "at-bubblevisor", name: "Bubble Visor", slot: "face", def: "#7FE0F0", art: g => {
      const w = f(g.rx - g.lx + g.R * 2.6), x0 = f(g.lx - g.R * 1.3), h = f(g.R * 2.2);
      return `<rect x="${x0}" y="${f(g.y - g.R * 1.1)}" width="${w}" height="${h}" rx="${f(h / 2)}" fill="#BFF6FF" fill-opacity=".4" stroke="${INK}" stroke-width="4"/><rect x="${x0}" y="${f(g.y - g.R * 1.1)}" width="${w}" height="${h}" rx="${f(h / 2)}" fill="none" stroke="#2BB6C8" stroke-width="2"/><path d="M${f(x0 + h * .3)} ${f(g.y - g.R * .5)}h${f(w * .3)}" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".85"/>
        ${[[g.rx + g.R * 1.4, -.0, 1.6], [g.rx + g.R * 1.9, -.9, 1.2], [g.rx + g.R * 1.2, -1.7, 1]].map(([x, d, r]) => `<g transform="translate(${f(x)} ${f(g.y - g.R)})">${A("rise", `<circle r="${r}" fill="#E8FBFF" fill-opacity=".5" stroke="#7FD8EA" stroke-width=".7"/>`, `animation-delay:${d}s;animation-duration:2.2s`)}</g>`).join("")}`; }}),
    M({rarity: "legendary", id: "at-pearlstrand", name: "Pearl & Kelp Strand", slot: "neck", def: "#FFFBF2", art: hw => {
      const pts = along(hw, -1, 6.4, Math.max(8, Math.round(hw / 3)), .92);
      return `<path d="${arcP(hw, -1, 6.4, .96)}" fill="none" stroke="#3E9C74" stroke-width="2.4" stroke-dasharray="4 2"/>${pts.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="2.2" fill="#FFFBF2" ${OUT(.9)}/>${A("glint", `<circle cx="${x}" cy="${y}" r="2.6" fill="#fff"/>`, `animation-delay:${f(i * .14)}s`)}`).join("")}<g transform="translate(0 ${f(ny(hw, -1, 6.4, 0) + 3)})"><circle r="3.4" fill="#F6E7FF" ${OUT(1.2)}/>${A("aura", `<circle r="4.6" fill="#E0C6FF" opacity=".5"/>`)}</g>`; }}),
    M({rarity: "legendary", id: "at-jellypin", name: "Moon Jelly Pin", slot: "chest", at: "pin", def: "#C9A6FF", art: () =>
      `${A("bob", `${A("glow", `<ellipse cy="-2" rx="9" ry="7" fill="#C9A6FF" opacity=".45"/>`, "animation-duration:2.4s")}<path d="M-7 0C-7 -9 7 -9 7 0Q3.5 1.6 0 0Q-3.5 1.6 -7 0Z" fill="#E8D8FF" fill-opacity=".9" ${OUT(1.3)}/><path d="M-3 -4Q0 -7 3 -4" fill="none" stroke="#B58CFF" stroke-width="1"/><path d="M-4 1Q-5 5 -3 8M0 1.4Q1 6 -1 10M4 1Q5 5 3 8" fill="none" stroke="#B58CFF" stroke-width="1.2" stroke-linecap="round"/>`)}`}),
    M({rarity: "legendary", id: "at-conch", name: "Glowing Conch", slot: "chest", at: "mid", def: "#FFB0A0", art: () =>
      `${ribbon("#2BB6C8")}<g transform="translate(0 4)">${A("aura", `<circle r="10" fill="#7FF0FF" opacity=".35"/>`, "animation-duration:3s")}<path d="M-7 4C-8 -2 -4 -8 2 -8C6 -8 8 -4 6 -1C4 2 0 1 0 -2C2 -2 3 -4 1 -5C-2 -5 -4 -1 -3 2C-2 6 4 7 8 5C6 9 -4 10 -7 4Z" fill="#FFD6C8" ${OUT(1.4)}/><path d="M-5 3Q-1 6 5 4" fill="none" stroke="#E89A88" stroke-width="1"/>${twk(7, -7, 2.6, -1.4)}</g>`})
  ];
};
// the Founder and Early Supporter wardrobe joins the rest of the props
(function () { const base = COMP_ACC_MORE; COMP_ACC_MORE = K => base(K).concat(FOUNDER_ACC(K)); })();
/* end of module 98-acc-founders.js */
