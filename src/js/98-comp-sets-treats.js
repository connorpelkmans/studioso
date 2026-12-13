/* ===== module: 98-comp-sets-treats.js ===== */
/* Signature Sets made to match the cafe, lemonade, mint, baking, culinary, bokeh, lavenderfields, koi themes (skins). Drawn with the shared kit (COMP_SET_KIT in 98-comp-sets.js),
   on the same anchors as every other set piece. */
COMP_SETS.push(
  {id: "barista", name: "Corner Café", theme: "Cozy & Sweet", skins: ["cafe"], blurb: "An espresso beret with a bean pin, tortoiseshell specs, a barista's canvas apron and a latte that's still steaming.", pieces: ["set-espressoberet", "set-tortoisespecs", "set-baristaapron", "set-lattepin"]},
  {id: "squeeze", name: "Sunny Squeeze", theme: "Cozy & Sweet", skins: ["lemonade"], blurb: "A cap striped like the stand's awning with a lemon on top, lemon-slice shades, a lei of lemons and a glass that fizzes.", pieces: ["set-awningcap", "set-lemonshades", "set-lemonlei", "set-lemonadeglass"]},
  {id: "mintchip", name: "Mint Chip Parlour", theme: "Cozy & Sweet", skins: ["mint"], blurb: "A soda-fountain cap with a sprig of mint, choc-chip frames, a waffle-cone collar dripping mint and a square of mint chocolate.", pieces: ["set-sodacap", "set-chipframes", "set-wafflecollar", "set-mintchoc"]},
  {id: "patissier", name: "Pâtisserie Window", theme: "Cozy & Sweet", skins: ["baking"], blurb: "A polka-dot baker's kerchief, frames with a macaron on the bridge, bunting from the shop window and a slice of strawberry shortcake.", pieces: ["set-bakerkerchief", "set-macaronspecs", "set-bunting", "set-shortcake"]},
  {id: "headchef", name: "Head Chef", theme: "Cozy & Sweet", skins: ["culinary"], blurb: "A tall pleated toque, half-moon readers fogged by the stockpot, a red chef's neckerchief and a spoon and whisk with a sprig of basil.", pieces: ["set-toque", "set-foggedreaders", "set-chefkerchief", "set-spoonwhisk"]},
  {id: "softfocus", name: "Soft Focus", theme: "Cozy & Sweet", skins: ["bokeh"], blurb: "A headband of floating lights, iridescent lenses full of glow, a string of fairy lights and a little camera with its lens wide open.", pieces: ["set-orbband", "set-glowlenses", "set-fairylights", "set-bokehcam"]},
  {id: "provence", name: "Provençal Summer", theme: "Cozy & Sweet", skins: ["lavenderfields"], blurb: "A wide straw hat with a bunch of lavender, lilac oval shades, a sprigged cotton fichu and a bumblebee brooch that won't sit still.", pieces: ["set-lavenderhat", "set-lilacovals", "set-fichu", "set-beebrooch"]},
  {id: "koipond", name: "Koi Pond", theme: "Cozy & Sweet", skins: ["koi"], blurb: "A lily pad hat with a lotus in bloom, ripple specs with a koi on each lens, river pebbles with a lotus bud and a koi that never stops swimming.", pieces: ["set-lilypadhat", "set-ripplespecs", "set-pebblestrand", "set-koipin"]}
);
COMP_SET_PARTS.push((K, T) => {
  const {OUT, INK} = K, {f, WF, WS, GOLD, GOLD_D, GOLD_L, SILVER, SILVER_D, BRASS, BRASS_D, A, line2, ny, along, band, bandD, arcP, star, spark, pair, bridge, temples, shine, rr, gem, pearl, heart, gear, tartan, puffs, bolt, feath, bell} = T;
  // a full circle as a path (for rings cut with evenodd)
  const circ = r => `M${f(-r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`;
  // a leaf from (0,0) pointing along +x, l long and w wide, with a vein
  const leaf = (x, y, a, l, w, fill, vein) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})"><path d="M0 0Q${f(l * .45)} ${f(-w)} ${f(l)} 0Q${f(l * .45)} ${f(w)} 0 0Z" fill="${fill}" ${OUT(Math.max(.7, w * .38))}/><path d="M${f(l * .12)} 0H${f(l * .78)}" stroke="${vein || "#fff"}" stroke-opacity=".55" stroke-width="${f(Math.max(.45, w * .22))}" stroke-linecap="round"/></g>`;
  // a lavender sprig: a stem from (x,y) at angle a, purple buds along its top part
  const sprig = (x, y, a, l, bud) => { let b = ""; for (let i = 0; i < 6; i++) { const t = l * (.42 + i * .1), s = i % 2 ? 1 : -1, r = 1.05 - i * .08; b += `<ellipse cx="${f(t)}" cy="${f(s * .75)}" rx="${f(r * 1.2)}" ry="${f(r * .85)}" transform="rotate(${s * 28} ${f(t)} ${f(s * .75)})" fill="${bud || "#8E6BD6"}"/>`; }
    return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})"><path d="M0 0H${f(l)}" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/><path d="M0 0H${f(l)}" stroke="#6E9A52" stroke-width="1" stroke-linecap="round"/><g ${OUT(1.4)}>${b}</g>${b}<circle cx="${f(l + .6)}" cy="0" r=".9" fill="${bud || "#8E6BD6"}" ${OUT(.6)}/></g>`; };

  /* ================= Head ================= */
  const head = [
    // Café: a slouchy espresso beret, ribbed band, a coffee-bean pin in gold
    {id: "set-espressoberet", name: "Espresso Beret", def: "#5C3A28", icon: [10, .85], art: () => {
      const B = "M-15.4 2.4Q-18.8 -3.6 -14.6 -8.6Q-7.6 -14.8 4 -14.6Q16.8 -13.8 20.6 -7.4Q22.2 -2.2 15.4 1.4Q0 4.4 -15.4 2.4Z", b = "M-15.6 -.8Q0 -3.4 15.6 -.8V3.2Q0 .6 -15.6 3.2Z";
      return `<path d="${B}" ${WF} ${OUT(2.4)}/><path d="M-12.6 -7.6Q-6 -12.6 3.6 -12.6" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="2" stroke-linecap="round"/><path d="M8.4 -11.6Q15.2 -10.2 18 -6" fill="none" stroke="${INK}" stroke-opacity=".22" stroke-width="1.6" stroke-linecap="round"/>
        ${line2("M2.8 -14.4Q2.4 -17.4 4.8 -18.6", 1.4, WS("#5C3A28"))}
        <path d="${b}" ${WF} ${OUT(1.8)}/><path d="${b}" fill="${INK}" opacity=".2"/>${[-12, -9, -6, -3, 0, 3, 6, 9, 12].map(x => `<path d="M${x} ${f(-1.6 + .004 * x * x * 1.6 + .2)}V${f(1.8 + .004 * x * x * 1.6)}" stroke="${INK}" stroke-opacity=".22" stroke-width=".8"/>`).join("")}
        <g transform="translate(-9.4 -6.4) rotate(-28)"><circle r="3.9" fill="${GOLD}" ${OUT(1.2)}/><ellipse rx="2.3" ry="3" fill="#3A2216"/><path d="M0 -2.4Q-1.1 -1 0 0Q1.1 1 0 2.4" fill="none" stroke="#C08A5A" stroke-width=".8" stroke-linecap="round"/><path d="M-1.2 -1.6q.4 -.8 1 -1" stroke="#fff" stroke-opacity=".6" stroke-width=".6" stroke-linecap="round"/></g>`; }},
    // Lemonade: a cap striped like the stand's awning, a scalloped valance and a lemon with leaves on top
    {id: "set-awningcap", name: "Awning Cap", def: "#FFC83D", icon: [12, .85], art: () => {
      const C = "M-15 1.6C-16 -9 -8.6 -15.6 0 -15.6S16 -9 15 1.6Z";
      let w = ""; for (let i = 0; i < 8; i++) { const x0 = -18 + i * 4.5, x1 = x0 + 4.5; w += `<path d="M0 -17L${f(x0)} 4L${f(x1)} 4Z" ${i % 2 ? `fill="#FFFDF4"` : WF}/>`; }
      let v = "M-16 -1.8Q0 -4.6 16 -1.8"; const n = 8; for (let i = 0; i < n; i++) { const x0 = 16 - i * 4, x1 = x0 - 4, y0 = f(1.6 + .006 * x0 * x0 * .5), y1 = f(1.6 + .006 * x1 * x1 * .5); v += `${i ? "" : `L${x0} ${y0}`}Q${f((x0 + x1) / 2)} ${f((+y0 + +y1) / 2 + 3.4)} ${x1} ${y1}`; }
      v += "Z";
      return `<clipPath id="cpsTrtAwn"><path d="${C}"/></clipPath><g clip-path="url(#cpsTrtAwn)">${w}</g><path d="${C}" fill="none" ${OUT(2.4)}/><path d="M-9.6 -12Q-12 -7 -12.4 -2" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.8" stroke-linecap="round"/>
        <path d="${v}" ${WF} ${OUT(1.8)}/><path d="M-15 -.6Q0 -3.2 15 -.6" fill="none" stroke="#fff" stroke-width="1" stroke-opacity=".9" stroke-linecap="round"/>
        ${leaf(1, -19.4, -40, 7, 2.2, "#5DBB63")}${leaf(.4, -19, -150, 5.4, 1.8, "#4CA857")}
        <path d="M-7 -17.8Q-6.2 -21.6 0 -21.8Q6.2 -21.6 7 -17.8Q6.2 -14 0 -14Q-6.2 -14 -7 -17.8Z" fill="#FFE14D" ${OUT(1.8)}/><path d="M-7 -17.8l-1.4 -.2M7 -17.8l1.4 -.2" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/><path d="M-7 -17.8l-1.2 -.2M7 -17.8l1.2 -.2" stroke="#FFE14D" stroke-width="1.1" stroke-linecap="round"/><path d="M-4.4 -19.6Q-2 -20.8 1 -20.6" fill="none" stroke="#fff" stroke-width="1.1" stroke-linecap="round"/>${[[-2.6, -16.4], [2, -17.4], [4.4, -15.8], [-4.8, -17.6]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".35" fill="#D9B21F"/>`).join("")}`; }},
    // Mint: a soda-fountain paper cap in mint with chocolate chips, a white cuff and a sprig of mint tucked in
    {id: "set-sodacap", name: "Soda Fountain Cap", def: "#9FE3C6", icon: [8, .9], art: () => {
      const C = "M-16 1.6Q-16.6 -5 -12 -8.4Q-4 -13 3 -12.2Q12 -11.2 15.6 -5.8Q17 -1.4 16 1.6Z", cuff = "M-16.6 -2.4Q0 -5.6 16.6 -2.4V3Q0 -.2 -16.6 3Z";
      const chips = [[-10, -7, 20], [-4.6, -10, -30], [2, -9.4, 60], [8.4, -8.4, 10], [12.2, -5, -50], [-12.6, -3.6, 40], [-6.6, -5.6, 80], [5.2, -5.4, -20], [0, -6.6, 30]];
      return `<clipPath id="cpsTrtSoda"><path d="${C}"/></clipPath><path d="${C}" ${WF}/><g clip-path="url(#cpsTrtSoda)">${chips.map(([x, y, a]) => `<path d="M-1 .7L0 -1L1.1 .6Q0 1.1 -1 .7Z" transform="translate(${x} ${y}) rotate(${a})" fill="#4A2A1A"/>`).join("")}<path d="M-13 -5Q-8 -10.4 -1 -10.6" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.6" stroke-linecap="round"/></g><path d="${C}" fill="none" ${OUT(2.4)}/><path d="M1.6 -12V-4.4" stroke="${INK}" stroke-opacity=".25" stroke-width="1.2" stroke-linecap="round"/>
        <path d="${cuff}" fill="#FFFDF8" ${OUT(1.8)}/><path d="M-16 .2Q0 -3 16 .2" fill="none" stroke="#6B3F2A" stroke-width="1.1"/><path d="M-16 -1.4Q0 -4.6 16 -1.4" fill="none" ${WS("#9FE3C6")} stroke-width=".9"/>
        <path d="M-12.4 -1.6Q-13.4 -6 -15.6 -9" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/><path d="M-12.4 -1.6Q-13.4 -6 -15.6 -9" fill="none" stroke="#3F9A5C" stroke-width="1" stroke-linecap="round"/>${leaf(-13.6, -6, -150, 6.4, 2.4, "#4CB782")}${leaf(-13, -5, -40, 5.6, 2.2, "#5FC98E")}${leaf(-15.4, -8.6, -105, 5.4, 2.1, "#3FAF6B")}`; }},
    // Bake Shop: a pink polka-dot kerchief over the hair, tied in a bow on top
    {id: "set-bakerkerchief", name: "Baker's Kerchief", def: "#F49AB5", icon: [10, .85], art: () => {
      const C = "M-15.6 3C-16.6 -9 -9 -15.6 0 -15.6S16.6 -9 15.6 3Q0 .4 -15.6 3Z", fold = "M-16.2 -.8Q0 -3.8 16.2 -.8V3.4Q0 .4 -16.2 3.4Z";
      let d = ""; for (let r = 0; r < 6; r++) for (let x = -18; x <= 18; x += 5) d += `<circle cx="${f(x + (r % 2) * 2.5)}" cy="${f(-15 + r * 3.6)}" r=".95" fill="#fff"/>`;
      const loop = (p) => `<path d="${p}" ${WF} ${OUT(1.6)}/>`;
      return `<clipPath id="cpsTrtKer"><path d="${C}"/><path d="${fold}"/></clipPath>
        ${loop("M6.4 -14.6Q-.6 -21.6 2.6 -24.4Q6.6 -26 8.4 -15.8Z")}${loop("M8.6 -14.4Q16.4 -21.4 18.4 -17.4Q19.4 -12.6 9.2 -12.8Z")}
        <path d="${C}" ${WF}/><path d="${fold}" ${WF}/><g clip-path="url(#cpsTrtKer)">${d}</g><path d="${C}" fill="none" ${OUT(2.4)}/><path d="M-10 -12.4Q-12.8 -7 -12.6 -2" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="1.8" stroke-linecap="round"/>
        <path d="${fold}" fill="${INK}" opacity=".12"/><path d="${fold}" fill="none" ${OUT(1.8)}/>
        <ellipse cx="8" cy="-14.4" rx="2.6" ry="2.2" ${WF} ${OUT(1.4)}/><path d="M2.4 -21.6Q3.6 -18.6 6.2 -16.4M11.6 -17.2q2.6 -1.6 4.8 -.8" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width=".9" stroke-linecap="round"/>`; }},
    // Test Kitchen: the tall pleated toque blanche, a little red piping round the band
    {id: "set-toque", name: "Pleated Toque", def: "#FFFFFF", icon: [14, .72], art: () => {
      const b = "M-13.4 3.4V-4.4Q0 -6.6 13.4 -4.4V3.4Q0 5.6 -13.4 3.4Z";
      return `${puffs([[-11.4, -9, 6.6], [-5, -14.6, 7.6], [5, -14.8, 7.6], [11.4, -8.8, 6.6], [0, -9.4, 7]], WF)}<path d="M-7.6 -18.6Q-4 -22 .4 -20.8" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/><path d="M0 -12.6Q.8 -8.4 -.4 -5.6M-6.6 -11Q-6 -7.6 -7 -5.6M6.6 -11Q7.2 -7.6 6.4 -5.6" fill="none" stroke="#D6DBE3" stroke-width="1.1" stroke-linecap="round"/>
        <path d="${b}" ${WF} ${OUT(2.2)}/>${[-9.4, -4.7, 0, 4.7, 9.4].map(x => `<path d="M${x} ${f(-5.2 + .006 * x * x)}V${f(3.4 + .006 * x * x)}" stroke="#C9CFD8" stroke-width="1"/>`).join("")}<path d="M-13 2Q0 4.2 13 2" fill="none" stroke="#E5484D" stroke-width="1.1"/><path d="M-11.2 -2.6V1.2" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>`; }},
    // Bokeh: a soft headband with circles of coloured light floating over it, each glowing and drifting on its own
    {id: "set-orbband", name: "Floating Lights", def: "#B8A4F2", anim: true, icon: [10, .85], art: () => {
      const O = [[-15.4, -6.6, 3.4, "#FF9EC4"], [-8.4, -12.6, 4.4, "#B49BFF"], [1.6, -15.4, 3.4, "#7FD8F0"], [10.6, -11.4, 4.2, "#FFC28A"], [16.6, -4.6, 2.8, "#FFE07A"], [-1.8, -7.6, 2.2, "#9BE8B0"]];
      const orb = ([x, y, r, c], i) => A("bob", `${A("glow", `<circle cx="${x}" cy="${y}" r="${f(r + 2.2)}" fill="${c}" opacity=".55"/>`, `animation-duration:${f(2.2 + i * .3)}s;animation-delay:${f(-i * .6)}s`)}<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" fill-opacity=".85" ${OUT(1.1)}/><circle cx="${x}" cy="${y}" r="${f(r * .62)}" fill="#fff" opacity=".35"/><circle cx="${f(x - r * .38)}" cy="${f(y - r * .38)}" r="${f(r * .24)}" fill="#fff"/>`, `animation-duration:${f(2 + i * .4)}s;animation-delay:${f(-i * .45)}s`);
      return `${O.map(orb).join("")}<path d="M-16 -.8Q0 -4 16 -.8V3Q0 -.2 -16 3Z" ${WF} ${OUT(1.8)}/><path d="M-13 .2Q0 -2.4 13 .2" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1" stroke-linecap="round"/>${[[-10, 1.2, "#FF9EC4"], [-3.4, .4, "#7FD8F0"], [3.4, .4, "#FFE07A"], [10, 1.2, "#FF9EC4"]].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="1.1" fill="${c}" ${OUT(.6)}/>`).join("")}`; }},
    // Lavender Fields: a wide straw hat, a lavender ribbon and a bunch of lavender tucked in the band
    {id: "set-lavenderhat", name: "Lavender Straw Hat", def: "#8E6BD6", icon: [10, .7], art: () => {
      const brim = "M-26 .4Q-24.6 -5 -12 -4.8Q0 -4.2 12 -4.8Q24.6 -5 26 .4Q26.6 5.6 0 6Q-26.6 5.6 -26 .4Z", crown = "M-11 -3.8Q-12.2 -15.8 0 -16.2Q12.2 -15.8 11 -3.8Q0 -2.2 -11 -3.8Z", rib = "M-11.6 -8.4Q0 -6.6 11.6 -8.4V-3.6Q0 -2 -11.6 -3.6Z";
      let wv = ""; for (let y = -15; y < -3; y += 2.2) wv += `<path d="M-13 ${f(y)}Q0 ${f(y + 1.4)} 13 ${f(y)}" fill="none" stroke="#C9A15E" stroke-width=".8" stroke-dasharray="1.6 1"/>`;
      return `<path d="${brim}" fill="#EBCB8B" ${OUT(2.4)}/><path d="M-22.6 1Q0 5.6 22.6 1M-19 -1.6Q0 2.6 19 -1.6" fill="none" stroke="#C9A15E" stroke-width=".8" stroke-dasharray="1.6 1"/><path d="M-23 -1.6Q-20 -3.4 -14 -3.2" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.2" stroke-linecap="round"/>
        <clipPath id="cpsTrtStraw"><path d="${crown}"/></clipPath><path d="${crown}" fill="#EBCB8B"/><g clip-path="url(#cpsTrtStraw)">${wv}</g><path d="${crown}" fill="none" ${OUT(2.4)}/><path d="M-7.6 -12.6Q-9 -9.6 -9 -7.6" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.6" stroke-linecap="round"/>
        <path d="${rib}" ${WF} ${OUT(1.6)}/><path d="M-10.6 -7.2Q0 -5.6 10.6 -7.2" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width=".8" stroke-linecap="round"/>
        ${sprig(-6.6, -6, -128, 12)}${sprig(-7.4, -5.6, -150, 11.4)}${sprig(-6, -6.4, -106, 11)}
        <path d="M-7.6 -7.6L-4.4 -4.4M-4.4 -7.6L-7.6 -4.4" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/><path d="M-7.6 -7.6L-4.4 -4.4M-4.4 -7.6L-7.6 -4.4" ${WS("#8E6BD6")} stroke-width="1" stroke-linecap="round"/><circle cx="-6" cy="-6" r="1.4" ${WF} ${OUT(.9)}/>`; }},
    // Koi Pond: a lily pad worn flat on the head, a lotus in bloom and a dewdrop
    {id: "set-lilypadhat", name: "Lily Pad & Lotus", def: "#5FB97A", icon: [8, .85], art: () => {
      const P = "M-19.4 -.6Q-19.4 -7.8 0 -7.8Q19.4 -7.8 19.4 -.6Q19.4 4.8 0 4.8Q-3.6 4.8 -6 4.4L-2.6 -.8L-9.6 4.2Q-19.4 3.2 -19.4 -.6Z";
      const petal = (a, l, w, c) => `<path d="M0 0Q${f(-w)} ${f(-l * .5)} 0 ${f(-l)}Q${f(w)} ${f(-l * .5)} 0 0Z" transform="rotate(${a})" fill="${c}" ${OUT(1.2)}/><path d="M0 ${f(-l * .25)}V${f(-l * .75)}" transform="rotate(${a})" stroke="#fff" stroke-opacity=".6" stroke-width=".7" stroke-linecap="round"/>`;
      return `<path d="${P}" ${WF} ${OUT(2.2)}/><path d="M-17 -1.4Q-16 -5.6 0 -6Q16 -5.6 17 -1.4" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.3" stroke-linecap="round"/>${[[-17, -3], [-10, -6.4], [0, -7.2], [10, -6.4], [17, -2.4], [12, 3.4], [3, 4.4]].map(([x, y]) => `<path d="M-2.6 -.8L${x} ${y}" stroke="${INK}" stroke-opacity=".2" stroke-width=".8"/>`).join("")}<path d="M-2.6 -.8L-6 4.4M-2.6 -.8L-9.6 4.2" stroke="${INK}" stroke-opacity=".3" stroke-width=".8"/>
        <g transform="translate(4 -3.4)">${petal(-62, 9, 3.4, "#FFD3E2")}${petal(62, 9, 3.4, "#FFD3E2")}${petal(-28, 11, 3.6, "#FFB3CB")}${petal(28, 11, 3.6, "#FFB3CB")}<circle cx="0" cy="-4.6" r="2.6" fill="#FFD35A" ${OUT(1)}/>${petal(0, 12.4, 3.8, "#FF8DB3")}${petal(-14, 7.6, 3, "#FFA6C4")}${petal(14, 7.6, 3, "#FFA6C4")}</g>
        <path d="M-12.4 -4.4Q-14.2 -2 -12.4 -.8Q-10.6 -2 -12.4 -4.4Z" fill="#BFE9FF" ${OUT(.9)}/><circle cx="-12.9" cy="-1.9" r=".45" fill="#fff"/>`; }}
  ];

  /* ================= Eyewear ================= */
  const face = [
    // Café: round tortoiseshell frames with a keyhole bridge
    {id: "set-tortoisespecs", name: "Tortoiseshell Specs", def: "#C98A3E", art: g => {
      const R = g.R * .98, ro = R + 1.5, ri = R - .5;
      const sp = [[-150, 1.5], [-110, 1], [-70, 1.4], [-25, 1.1], [15, 1.5], [55, 1], [95, 1.4], [135, 1.1], [175, 1.3]];
      return `${bridge(g, 2.8, 1.6, WS("#C98A3E"))}${temples(g, 1.6, WS("#C98A3E"))}${pair(g, (r, s) => `<circle r="${f(ri)}" fill="#FFE9C7" fill-opacity=".2"/><clipPath id="cpsTrtTor${s > 0 ? "R" : "L"}"><path d="${circ(ro)}${circ(ri)}" clip-rule="evenodd"/></clipPath><path d="${circ(ro)}${circ(ri)}" fill-rule="evenodd" ${WF}/><g clip-path="url(#cpsTrtTor${s > 0 ? "R" : "L"})">${sp.map(([a, z]) => { const t = a * Math.PI / 180; return `<ellipse cx="${f((R + .5) * Math.cos(t))}" cy="${f((R + .5) * Math.sin(t))}" rx="${z}" ry="${f(z * .7)}" transform="rotate(${a + 90} ${f((R + .5) * Math.cos(t))} ${f((R + .5) * Math.sin(t))})" fill="#4A2616" opacity=".75"/>`; }).join("")}</g><circle r="${f(ro)}" fill="none" stroke="${INK}" stroke-width="1.6"/><circle r="${f(ri)}" fill="none" stroke="${INK}" stroke-width="1.2"/>${shine(R * .85)}`)}`; }},
    // Lemonade: lemon-slice shades, rind for the rim and segments in the lenses
    {id: "set-lemonshades", name: "Lemon Slice Shades", def: "#FFD23F", art: g => {
      const R = g.R;
      return `${bridge(g, 2.4, 1.4, "#5DBB63")}${temples(g, 1.3, "#5DBB63")}${pair(g, () => `<circle r="${f(R)}" fill="#FFF08A" fill-opacity=".38"/>${[0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = i * Math.PI / 4 + Math.PI / 8; return `<path d="M${f(R * .14 * Math.cos(a))} ${f(R * .14 * Math.sin(a))}L${f(R * .78 * Math.cos(a))} ${f(R * .78 * Math.sin(a))}" stroke="#fff" stroke-opacity=".8" stroke-width=".8" stroke-linecap="round"/>`; }).join("")}<circle r="${f(R * .84)}" fill="none" stroke="#fff" stroke-width="1.2"/><circle r="${f(R)}" fill="none" stroke="${INK}" stroke-width="4"/><circle r="${f(R)}" fill="none" ${WS("#FFD23F")} stroke-width="2.2"/>${shine(R * .9)}`)}${leaf(g.rx + g.R * .55, g.y - g.R * 1.05, -35, Math.max(4, g.R * .8), 1.6, "#5DBB63")}`; }},
    // Mint: rounded mint frames with chocolate chips baked into them
    {id: "set-chipframes", name: "Choc-Chip Frames", def: "#7FD8B4", art: g => {
      const hw = Math.min(g.R * 1.08, g.gap / 2 - .5), hh = g.R * .86, lens = rr(-hw, -hh, hw * 2, hh * 2, g.R * .55);
      const chips = [[-.55, -1, 20], [.45, -1, -40], [1, .1, 70], [.4, 1, 10], [-.5, 1, -60], [-1, -.1, 45]];
      return `${line2(`M${f(g.lx + hw)} ${f(g.y - hh * .3)}Q${g.mx} ${f(g.y - hh * .7)} ${f(g.rx - hw)} ${f(g.y - hh * .3)}`, 1.8, WS("#7FD8B4"))}${temples(g, 1.6, WS("#7FD8B4"))}${pair(g, () => `<path d="${lens}" fill="#F0FFF8" fill-opacity=".2" stroke="${INK}" stroke-width="4.8"/><path d="${lens}" fill="none" ${WS("#7FD8B4")} stroke-width="2.8"/>${chips.map(([x, y, a]) => `<path d="M-.8 .55L0 -.85L.85 .5Q0 .9 -.8 .55Z" transform="translate(${f(x * hw)} ${f(y * hh)}) rotate(${a})" fill="#4A2A1A"/>`).join("")}${shine(g.R)}`)}`; }},
    // Bake Shop: soft pink frames with a tiny macaron perched on the bridge
    {id: "set-macaronspecs", name: "Macaron Specs", def: "#F49AB5", art: g => {
      const R = g.R * .98, m = Math.max(2.2, Math.min(3.4, g.gap * .16)), my = g.y - R * .95;
      return `${bridge(g, 2.2, 1.4, WS("#F49AB5"))}${temples(g, 1.4, WS("#F49AB5"))}${pair(g, () => `<circle r="${f(R)}" fill="#FFF0F5" fill-opacity=".22" stroke="${INK}" stroke-width="4"/><circle r="${f(R)}" fill="none" ${WS("#F49AB5")} stroke-width="2.2"/><circle r="${f(R)}" fill="none" stroke="#FFF6E8" stroke-width=".6" stroke-dasharray="1 1.4"/>${shine(R)}`)}
        <g transform="translate(${g.mx} ${f(my)})"><path d="M${f(-m)} ${f(-m * .1)}Q${f(-m)} ${f(-m * .9)} 0 ${f(-m * .9)}Q${f(m)} ${f(-m * .9)} ${f(m)} ${f(-m * .1)}Z" fill="#B7E4C7" ${OUT(1)}/><path d="M${f(-m)} ${f(m * .1)}Q${f(-m)} ${f(m * .9)} 0 ${f(m * .9)}Q${f(m)} ${f(m * .9)} ${f(m)} ${f(m * .1)}Z" fill="#B7E4C7" ${OUT(1)}/><rect x="${f(-m * .94)}" y="${f(-m * .22)}" width="${f(m * 1.88)}" height="${f(m * .44)}" rx="${f(m * .2)}" fill="#FFF6E8" ${OUT(.7)}/><path d="M${f(-m * .5)} ${f(-m * .55)}q${f(m * .3)} ${f(-m * .2)} ${f(m * .6)} ${f(-m * .15)}" fill="none" stroke="#fff" stroke-width=".6" stroke-linecap="round"/></g>`; }},
    // Test Kitchen: copper half-moon readers, fogging up from the stockpot (the fog comes and goes)
    {id: "set-foggedreaders", name: "Fogged Readers", def: "#C8743A", anim: true, art: g => {
      const R = g.R * 1.02, lens = `M${f(-R * 1.05)} ${f(-R * .1)}H${f(R * 1.05)}Q${f(R * 1.05)} ${f(R * .95)} 0 ${f(R * .95)}Q${f(-R * 1.05)} ${f(R * .95)} ${f(-R * 1.05)} ${f(-R * .1)}Z`;
      return `${line2(`M${f(g.lx + R * 1.05)} ${f(g.y - R * .05)}Q${g.mx} ${f(g.y - R * .5)} ${f(g.rx - R * 1.05)} ${f(g.y - R * .05)}`, 1.3, WS("#C8743A"))}${line2(`M${f(g.lx - R * 1.05)} ${f(g.y - R * .05)}l-${f(Math.min(3, g.ext))} -.8M${f(g.rx + R * 1.05)} ${f(g.y - R * .05)}l${f(Math.min(3, g.ext))} -.8`, 1.3, WS("#C8743A"))}
        ${pair(g, (r, s) => `<clipPath id="cpsTrtFog${s > 0 ? "R" : "L"}"><path d="${lens}"/></clipPath><path d="${lens}" fill="#EEF7FF" fill-opacity=".25"/><g clip-path="url(#cpsTrtFog${s > 0 ? "R" : "L"})">${A("glow", `<circle cx="${f(-R * .45)}" cy="${f(R * .55)}" r="${f(R * .42)}" fill="#fff" opacity=".6"/><circle cx="${f(R * .15)}" cy="${f(R * .75)}" r="${f(R * .4)}" fill="#fff" opacity=".55"/><circle cx="${f(R * .62)}" cy="${f(R * .4)}" r="${f(R * .34)}" fill="#fff" opacity=".5"/>`, `animation-duration:3.4s;animation-delay:${s > 0 ? -1.2 : 0}s`)}</g><path d="${lens}" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/><path d="${lens}" fill="none" ${WS("#C8743A")} stroke-width="1.6" stroke-linejoin="round"/><path d="M${f(-R * .6)} ${f(R * .15)}q${f(R * .3)} ${f(-R * .1)} ${f(R * .6)} ${f(-R * .05)}" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="1.2" stroke-linecap="round"/>`)}
        <g transform="translate(${f(g.rx + R * .7)} ${f(g.y - R * .4)})">${A("rise", line2("M0 0q-1.2 -1.4 0 -2.8q1.2 -1.4 0 -2.8", .9, "#fff"), "animation-duration:2.4s")}</g>`; }},
    // Bokeh: round lenses in pearly rims, an iridescent tint and soft circles of light glowing in them
    {id: "set-glowlenses", name: "Iridescent Lenses", def: "#C9A8FF", anim: true, art: g => {
      const R = g.R * .98;
      const dots = [[-.42, -.3, .26, "#FFB8D9"], [.36, -.4, .2, "#FFF3B0"], [.1, .32, .3, "#9FE6F5"], [-.38, .42, .18, "#fff"], [.52, .22, .16, "#B7F0C0"]];
      return `<defs><linearGradient id="cpsTrtIri" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFB8D9"/><stop offset=".5" style="stop-color:var(--cp-wear,#C9A8FF)"/><stop offset="1" stop-color="#9FE6F5"/></linearGradient></defs>${bridge(g, 2.6, 1.3, "#F4F0FF")}${temples(g, 1.3, "#F4F0FF")}${pair(g, (r, s) => `<circle r="${f(R)}" fill="url(#cpsTrtIri)" fill-opacity=".55"/>${dots.map(([x, y, z, c], i) => i % 2 ? `<circle cx="${f(x * R)}" cy="${f(y * R)}" r="${f(z * R)}" fill="${c}" opacity=".75"/>` : A("glow", `<circle cx="${f(x * R)}" cy="${f(y * R)}" r="${f(z * R)}" fill="${c}" opacity=".9"/>`, `animation-duration:${f(2 + i * .4)}s;animation-delay:${f(-(i * .5 + (s > 0 ? 1 : 0)))}s`)).join("")}<circle r="${f(R)}" fill="none" stroke="${INK}" stroke-width="3.4"/><circle r="${f(R)}" fill="none" stroke="#F4F0FF" stroke-width="1.4"/>${shine(R)}`)}`; }},
    // Lavender Fields: lilac oval shades in thin gold, a sprig of lavender at each corner
    {id: "set-lilacovals", name: "Lilac Ovals", def: "#B79CF0", art: g => {
      const rx = Math.min(g.R * 1.15, g.gap / 2 - .4), ry = g.R * .8;
      return `${bridge(g, 2.2, 1.1, GOLD)}${temples(g, 1.1, GOLD)}${pair(g, () => `<ellipse rx="${f(rx)}" ry="${f(ry)}" ${WF} fill-opacity=".5" stroke="${INK}" stroke-width="3.2"/><ellipse rx="${f(rx)}" ry="${f(ry)}" fill="none" stroke="${GOLD}" stroke-width="1.2"/>${shine(Math.min(rx, ry) * 1.05)}${sprig(rx * .7, -ry * .85, -42, Math.max(5.6, g.R * .95))}`)}`; }},
    // Koi Pond: round teal-rimmed specs, ripples in the lenses and a little koi curled over each one
    {id: "set-ripplespecs", name: "Koi Ripple Specs", def: "#3FA796", art: g => {
      const R = g.R * .98, k = R / 7;
      const koi = `<g transform="translate(${f(R * .08)} ${f(-R * 1.02)}) scale(${f(k)})"><path d="M3.2 -.2Q6.6 -3.6 7.6 -2Q6.8 -.6 7.6 1.4Q6.2 2.2 3.2 .4Z" fill="#FFF8F0" ${OUT(.9)}/><path d="M-5.4 0Q-5 -2.6 -.6 -2.6Q3 -2.4 4 0Q3 2.2 -.6 2.4Q-5 2.4 -5.4 0Z" fill="#FFF8F0" ${OUT(1.1)}/><path d="M-2.4 -2.5Q-.6 -1 1.4 -2.4Q.4 .4 -1.6 .2Z" fill="#F2683C"/><path d="M1.6 1.6Q2.6 .8 3.4 .6L3.6 1.4Z" fill="#F2683C"/><circle cx="-3.6" cy="-.7" r=".55" fill="${INK}"/></g>`;
      return `${bridge(g, 2.4, 1.3, WS("#3FA796"))}${temples(g, 1.3, WS("#3FA796"))}${pair(g, () => `<circle r="${f(R)}" fill="#CFF3EA" fill-opacity=".3"/><ellipse cx="0" cy="${f(R * .5)}" rx="${f(R * .58)}" ry="${f(R * .17)}" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width=".7"/><ellipse cx="0" cy="${f(R * .5)}" rx="${f(R * .3)}" ry="${f(R * .08)}" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width=".6"/><circle r="${f(R)}" fill="none" stroke="${INK}" stroke-width="3.4"/><circle r="${f(R)}" fill="none" ${WS("#3FA796")} stroke-width="1.5"/>${shine(R * .85)}${koi}`)}`; }}
  ];

  /* ================= Neckwear ================= */
  const neck = [
    // Café: the bib of a canvas barista apron on leather straps, a pocket with a pen and a milk thermometer
    {id: "set-baristaapron", name: "Barista Apron", def: "#B5643C", icon: [-12, .8], art: hw => {
      const s = f(Math.min(hw * .62, 13)), bib = "M-6.2 5.2Q-6.2 3.8 -4.8 3.8H4.8Q6.2 3.8 6.2 5.2L7 13.4Q7 14.8 5.6 14.8H-5.6Q-7 14.8 -7 13.4Z", pocket = "M-4.2 8.8H4.2V11.8Q4.2 12.8 3.2 12.8H-3.2Q-4.2 12.8 -4.2 11.8Z";
      return `${line2(`M-5 4.8Q${f(-s + 1.4)} .6 ${-s} -4.2`, 1.6, "#6B4A2F")}${line2(`M5 4.8Q${f(+s - 1.4)} .6 ${s} -4.2`, 1.6, "#6B4A2F")}<path d="${bib}" ${WF} ${OUT(2)}/><path d="M-5 5H5L5.8 13.6H-5.8Z" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width=".7" stroke-dasharray="1.2 1"/><path d="M-5 6.2Q-5.4 9 -5.6 11.4" stroke="#fff" stroke-opacity=".25" stroke-width="1.4" stroke-linecap="round"/>
        <path d="M2.4 10V5.6" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/><path d="M2.4 10V5.6" stroke="#2B2233" stroke-width="1.2" stroke-linecap="round"/><path d="M-1.8 10V7.4" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/><path d="M-1.8 10V7.4" stroke="${SILVER}" stroke-width=".7" stroke-linecap="round"/><circle cx="-1.8" cy="6.6" r="1.6" fill="#fff" ${OUT(.9)}/><path d="M-1.8 6.6L-1 5.8" stroke="#E5484D" stroke-width=".6" stroke-linecap="round"/>
        <path d="${pocket}" ${WF} ${OUT(1.3)}/><path d="${pocket}" fill="${INK}" opacity=".12"/><path d="M-3.4 9.8H3.4" stroke="#fff" stroke-opacity=".45" stroke-width=".6" stroke-dasharray="1 .9"/><path d="M-1.4 11.2Q0 10.2 1.4 11.2Q0 12.4 -1.4 11.2Z" fill="#3A2216"/>
        ${[-5.4, 5.4].map(x => `<circle cx="${x}" cy="5" r=".95" fill="${BRASS}" ${OUT(.6)}/>`).join("")}`; }},
    // Lemonade: a lei of lemon slices and leaves on a string
    {id: "set-lemonlei", name: "Lemon Lei", def: "#FFD93D", icon: [-10, .85], art: hw => {
      const n = Math.max(7, Math.round(hw / 2.6)), pts = along(hw, -1, 5, n, .92);
      return `${line2(arcP(hw, -1, 5, .94), .7, "#C9A66B")}${pts.map(([x, y], i) => i % 2 ? leaf(x, y, 90 - (x / hw) * 30 + (i % 4 === 1 ? -24 : 24), 4.4, 1.6, "#5DBB63") : `<circle cx="${x}" cy="${y}" r="2.7" ${WF} ${OUT(1.1)}/><circle cx="${x}" cy="${y}" r="1.95" fill="#FFF7B8"/>${[0, 1, 2].map(k => { const a = k * Math.PI / 3; return `<path d="M${f(+x - 1.7 * Math.cos(a))} ${f(+y - 1.7 * Math.sin(a))}L${f(+x + 1.7 * Math.cos(a))} ${f(+y + 1.7 * Math.sin(a))}" stroke="#F2C82E" stroke-width=".5"/>`; }).join("")}`).join("")}`; }},
    // Mint: a waffle-cone collar with mint ice cream dripping over it, chips and all
    {id: "set-wafflecollar", name: "Waffle Cone Collar", def: "#9FE3C6", icon: [-8, .85], art: hw => {
      const d = bandD(hw, -2.6, 3, 3.6, 3.2);
      let gr = ""; for (let x = -hw - 12; x <= hw + 12; x += 3.2) gr += `<path d="M${f(x)} -6L${f(x + 12)} 14M${f(x)} 14L${f(x + 12)} -6" stroke="#B5803F" stroke-width=".9"/>`;
      const e = f(hw + 1.4), yb = x => f(ny(hw, -2, 3, x)), D = [1.4, 3.6, 1.8, 4.4, 1.4, 3.2, 1.8, 4, 1.6];
      const m = Math.max(5, Math.round(hw / 3.4)); let p = `M${-e} -5.4Q0 .6 ${e} -5.4L${e} ${yb(+e)}`;
      for (let i = 0; i < m; i++) { const x1 = +e - 2 * e * i / m, x2 = +e - 2 * e * (i + 1) / m, dd = D[i % D.length] * (i === 0 || i === m - 1 ? .5 : 1); p += `C${f(x1)} ${f(+yb(x1) + dd * 1.3)} ${f(x2)} ${f(+yb(x2) + dd * 1.3)} ${f(x2)} ${yb(x2)}`; }
      p += "Z";
      const chips = along(hw, -2.8, 3, Math.max(4, Math.round(hw / 4.6)), .7);
      return `<clipPath id="cpsTrtWaf"><path d="${d}"/></clipPath><path d="${d}" fill="#E8B46A"/><g clip-path="url(#cpsTrtWaf)">${gr}</g><path d="${d}" fill="none" ${OUT(2.2)}/>
        <path d="${p}" ${WF} ${OUT(2)}/><path d="M${f(-hw + 2)} -2.6Q0 2.6 ${f(hw - 2)} -2.6" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.1" stroke-linecap="round"/>${chips.map(([x, y], i) => `<path d="M-.9 .6L0 -.9L1 .5Q0 1 -.9 .6Z" transform="translate(${x} ${f(+y + (i % 2 ? .5 : -.3))}) rotate(${i * 47})" fill="#4A2A1A"/>`).join("")}`; }},
    // Bake Shop: a string of pastel bunting like the banner over the pastry case
    {id: "set-bunting", name: "Bake Shop Bunting", def: "#F49AB5", icon: [-10, .85], art: hw => {
      const n = Math.max(5, Math.round(hw / 3.2)), pts = along(hw, -1.4, 4.6, n, .86), C = ["#FFF1C9", "#B7E4C7", "#D7C4F5", "#9FD8F0"];
      return `${line2(arcP(hw, -1.4, 4.6, .96), .6, "#F4EDE2")}${pts.map(([x, y], i) => { const a = f(-(x / hw) * 16), fill = i % 2 ? `fill="${C[(i >> 1) % 4]}"` : WF;
        return `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M-2.4 -.2H2.4L0 5.6Z" ${fill} ${OUT(1.1)}/><path d="M-1.6 .8H1.6" stroke="#fff" stroke-opacity=".7" stroke-width=".6" stroke-linecap="round"/>${i % 2 ? "" : `<circle cx="0" cy="2.2" r=".6" fill="#fff"/>`}</g>`; }).join("")}`; }},
    // Test Kitchen: a red chef's neckerchief, rolled round the neck and knotted at the front
    {id: "set-chefkerchief", name: "Chef's Neckerchief", def: "#D93A2F", icon: [-10, .85], art: hw => {
      const ky = f(ny(hw, -2, 3, 0) + 2.4), tw = along(hw, -1.2, 3, Math.max(6, Math.round(hw / 2.6)), .86);
      return `<path d="M-1.4 ${f(+ky + .6)}Q-4.4 ${f(+ky + 5)} -6.6 ${f(+ky + 10)}L-2.4 ${f(+ky + 10.6)}Q-1.4 ${f(+ky + 6)} .4 ${f(+ky + 1.6)}Z" ${WF} ${OUT(1.6)}/><path d="M1.2 ${f(+ky + .6)}Q4.6 ${f(+ky + 4.4)} 7.4 ${f(+ky + 8.6)}L3.6 ${f(+ky + 10.2)}Q2.2 ${f(+ky + 5.6)} -.4 ${f(+ky + 1.6)}Z" ${WF} ${OUT(1.6)}/><path d="M-5.6 ${f(+ky + 9.4)}L-2.8 ${f(+ky + 9.8)}M6.4 ${f(+ky + 8)}L3.8 ${f(+ky + 9.2)}" stroke="#fff" stroke-width=".8" stroke-linecap="round"/>
        ${band(hw, -4, 3, 1.4, 3, WF, 2.2)}${tw.map(([x, y]) => `<path d="M${f(+x - 1)} ${f(+y - 2.2)}L${f(+x + 1)} ${f(+y + 1.4)}" stroke="${INK}" stroke-opacity=".22" stroke-width=".9" stroke-linecap="round"/>`).join("")}<path d="M${f(-hw + 3)} -2.2Q0 3 ${f(hw - 3)} -2.2" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width=".9" stroke-linecap="round"/>
        <path d="M-3.4 ${ky}Q-3.6 ${f(+ky - 3)} 0 ${f(+ky - 3)}Q3.6 ${f(+ky - 3)} 3.4 ${ky}Q3.4 ${f(+ky + 2.6)} 0 ${f(+ky + 2.6)}Q-3.4 ${f(+ky + 2.6)} -3.4 ${ky}Z" ${WF} ${OUT(1.6)}/><path d="M-1.6 ${f(+ky - 1.4)}q1 -.8 2.4 -.4" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width=".8" stroke-linecap="round"/>`; }},
    // Bokeh: a string of fairy lights, each bulb glowing in its own colour
    {id: "set-fairylights", name: "String of Lights", def: "#FFC46B", anim: true, icon: [-10, .85], art: hw => {
      const n = Math.max(5, Math.round(hw / 3.4)), pts = along(hw, -1.4, 5, n, .84), C = ["var(--cp-wear,#FFC46B)", "#FF8FB8", "#8FD7FF", "#B9A0FF", "#9BE8B0"];
      let wire = ""; for (let i = 0; i <= 16; i++) { const x = -hw * .96 + 2 * hw * .96 * i / 16; wire += `${i ? "L" : "M"}${f(x)} ${f(+ny(hw, -1.4, 5, x) - (i % 2 ? .7 : 0))}`; }
      return `<path d="${wire}" fill="none" stroke="${INK}" stroke-width="1" stroke-linejoin="round"/>${pts.map(([x, y], i) => { const c = C[i % 5], fill = c.indexOf("var") === 0 ? `style="fill:${c}"` : `fill="${c}"`, a = f(-(x / hw) * 22 + (i % 2 ? 10 : -10));
        return `<g transform="translate(${x} ${y}) rotate(${a})">${A("glow", `<circle cx="0" cy="4.4" r="3.8" ${fill} opacity=".55"/>`, `animation-duration:${f(1.8 + (i % 3) * .5)}s;animation-delay:${f(-i * .4)}s`)}<rect x="-1" y="-.4" width="2" height="2" rx=".4" fill="#3A3450" ${OUT(.6)}/><path d="M0 1.6Q2.2 2.6 2 4.8Q1.6 7 0 7.2Q-1.6 7 -2 4.8Q-2.2 2.6 0 1.6Z" ${fill} ${OUT(1)}/><path d="M-.9 3.4q.2 -.8 .8 -1" stroke="#fff" stroke-width=".7" stroke-linecap="round"/></g>`; }).join("")}`; }},
    // Lavender Fields: a cotton fichu over the shoulders, printed with sprigs, its ends crossed and knotted
    {id: "set-fichu", name: "Sprigged Fichu", def: "#F6EFE2", icon: [-8, .8], art: hw => {
      const b = hw + 2.8, d = `M${f(-hw)} -4.6Q0 2.6 ${f(hw)} -4.6Q${f(b + 1)} 1.4 ${f(hw * .58)} 6.4Q${f(hw * .26)} 8.6 1.6 9.6L-1.6 9.6Q${f(-hw * .26)} 8.6 ${f(-hw * .58)} 6.4Q${f(-b - 1)} 1.4 ${f(-hw)} -4.6Z`;
      const tails = "M-1.2 9.6L-4.4 16.6L-1 15.6L0 10.8ZM1.2 9.6L4.6 16L1.2 15.6L0 10.8Z";
      let pr = ""; for (let r = 0; r < 5; r++) for (let x = -hw - 4; x <= hw + 4; x += 4.4) { const cx = f(x + (r % 2) * 2.2), cy = f(-3.4 + r * 3.4); pr += `<path d="M${cx} ${cy}l-.6 1.6" stroke="#6E9A52" stroke-width=".6" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r=".75" fill="#8E6BD6"/><circle cx="${f(+cx + .7)}" cy="${f(+cy + .6)}" r=".55" fill="#A98BE6"/>`; }
      return `<clipPath id="cpsTrtFichu"><path d="${d}"/><path d="${tails}"/></clipPath><path d="${tails}" ${WF}/><path d="${d}" ${WF}/><g clip-path="url(#cpsTrtFichu)">${pr}</g><path d="${tails}" fill="none" ${OUT(1.6)}/><path d="${d}" fill="none" ${OUT(2.2)}/>
        <path d="M${f(-hw * .9)} -1.4Q${f(-hw * .5)} 5.2 -1.4 8.4M${f(hw * .9)} -1.4Q${f(hw * .5)} 5.2 1.4 8.4" fill="none" stroke="#C9B9E8" stroke-width=".8" stroke-dasharray="1 1"/>
        <ellipse cx="0" cy="9.4" rx="2.6" ry="2" ${WF} ${OUT(1.4)}/><path d="M-1.2 8.8q.8 -.8 2 -.4" fill="none" stroke="#C9B9E8" stroke-width=".7" stroke-linecap="round"/>`; }},
    // Koi Pond: smooth river pebbles on a cord, a pink lotus bud swaying in the middle
    {id: "set-pebblestrand", name: "River Pebbles", def: "#7CC6A4", anim: true, icon: [-10, .85], art: hw => {
      const n = Math.max(3, Math.round(hw / 5.4)) * 2 + 1, pts = along(hw, -1, 5.4, n, .84), C = ["var(--cp-wear,#7CC6A4)", "#A3ADB8", "#E8DCC4", "#5E8C7A", "#F2F0EA"], mid = (n - 1) / 2;
      return `${line2(arcP(hw, -1.2, 5.4, .9), .7, "#5A4636")}${pts.map(([x, y], i) => { if (i === mid) return ""; const c = C[i % 5], fill = c.indexOf("var") === 0 ? `style="fill:${c}"` : `fill="${c}"`, a = f(-(x / hw) * 24 + (i % 2 ? 14 : -8));
        return `<ellipse cx="${x}" cy="${f(+y + .4)}" rx="2.3" ry="1.7" transform="rotate(${a} ${x} ${f(+y + .4)})" ${fill} ${OUT(1)}/><ellipse cx="${f(+x - .7)}" cy="${f(+y - .2)}" rx=".7" ry=".4" fill="#fff" opacity=".7"/>`; }).join("")}
        <g transform="translate(0 ${ny(hw, -1, 5.4, 0)})">${A("swing", `<path d="M0 0V2" stroke="#5A4636" stroke-width="1"/><path d="M0 2.4Q-3.4 5.6 -2.6 8.6Q-1.4 10.6 0 10.8Q1.4 10.6 2.6 8.6Q3.4 5.6 0 2.4Z" fill="#FFB3CB" ${OUT(1.2)}/><path d="M0 3.6Q-1.6 6.6 0 10.6Q1.6 6.6 0 3.6Z" fill="#FF8DB3"/><path d="M-2.4 8.6Q-3.8 10.6 -1.6 11.4Q0 11 0 10.6Q0 11 1.6 11.4Q3.8 10.6 2.4 8.6" fill="#7CC6A4" ${OUT(.9)}/><path d="M-1.4 5.4q.4 -1.2 1 -1.6" stroke="#fff" stroke-width=".7" stroke-linecap="round"/>`, "animation-duration:2s")}</g>`; }}
  ];

  /* ================= Chest ================= */
  const chest = [
    // Café: a latte in a cup and saucer, a heart in the foam and steam curling up
    {id: "set-lattepin", name: "Steaming Latte", at: "pin", def: "#F7F1E8", anim: true, art: () =>
      `${[[-2, 0], [1.8, -.9]].map(([x, d]) => `<g transform="translate(${x} -5.6)">${A("rise", line2("M0 0q-1.1 -1.1 0 -2.2q1.1 -1.1 0 -2.2", .9, "#fff"), `animation-duration:2.2s;animation-delay:${d}s`)}</g>`).join("")}
      <ellipse cx="0" cy="6.4" rx="8.4" ry="2.1" fill="#fff" ${OUT(1.3)}/><path d="M5.2 -1.8Q9.6 -2.4 9 .8Q8.4 3.4 4.4 3.2" fill="none" stroke="${INK}" stroke-width="3.2"/><path d="M5.2 -1.8Q9.6 -2.4 9 .8Q8.4 3.4 4.4 3.2" fill="none" ${WS("#F7F1E8")} stroke-width="1.4"/>
      <path d="M-6.2 -3.4H6.2Q6.2 4.6 0 6Q-6.2 4.6 -6.2 -3.4Z" ${WF} ${OUT(1.5)}/><path d="M-4.6 -1Q-4.4 3 -1.6 4.4" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="1" stroke-linecap="round"/><path d="M-6 -.4Q0 1.4 6 -.4" fill="none" stroke="#C8935A" stroke-width="1"/>
      <ellipse cx="0" cy="-3.4" rx="6.2" ry="1.9" fill="#C8935A" ${OUT(1.1)}/>${heart(0, -3.6, 1, `fill="#FFF4E2"`)}`},
    // Lemonade: a glass of lemonade, ice and a lemon wheel, a striped straw and bubbles rising
    {id: "set-lemonadeglass", name: "Fizzy Lemonade", at: "pin", def: "#FFE45C", anim: true, art: () => {
      const G = "M-5.2 -6.6H5.2L4.2 6.6Q4.1 8 2.8 8H-2.8Q-4.1 8 -4.2 6.6Z";
      return `<path d="M-.6 -5L-2.8 -10.4" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/><path d="M-.6 -5L-2.8 -10.4" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/><path d="M-1.2 -6.4L-1.7 -7.6M-2.2 -8.8L-2.6 -9.8" stroke="#FF6B8A" stroke-width="1.4"/>
        <clipPath id="cpsTrtLem"><path d="${G}"/></clipPath><path d="${G}" fill="#F4FBFF" fill-opacity=".85"/><g clip-path="url(#cpsTrtLem)"><path d="M-7 -3.6Q0 -4.6 7 -3.6V9H-7Z" ${WF}/><rect x="-3.6" y="-2.6" width="3.4" height="3.2" rx=".8" fill="#fff" opacity=".6" transform="rotate(-12 -2 -1)"/><rect x=".6" y="-.4" width="3" height="2.8" rx=".7" fill="#fff" opacity=".55" transform="rotate(15 2 1)"/>${[-2.4, .6, 2.6].map((x, i) => `<g transform="translate(${x} 6.4)">${A("rise", `<circle r="${f(.55 + i * .15)}" fill="#fff" opacity=".9"/>`, `animation-delay:${f(-i * .55)}s`)}</g>`).join("")}</g><path d="${G}" fill="none" ${OUT(1.5)}/><path d="M-3.8 -5V4.6" stroke="#fff" stroke-opacity=".75" stroke-width=".9" stroke-linecap="round"/>
        <g transform="translate(4.8 -6.2)"><circle r="3.2" fill="#FFE14D" ${OUT(1.1)}/><circle r="2.3" fill="#FFF7B8"/>${[0, 1, 2].map(k => { const a = k * Math.PI / 3; return `<path d="M${f(-2 * Math.cos(a))} ${f(-2 * Math.sin(a))}L${f(2 * Math.cos(a))} ${f(2 * Math.sin(a))}" stroke="#F2C82E" stroke-width=".5"/>`; }).join("")}</g>`; }},
    // Mint: a square of chocolate with mint inside, a bite out of the corner and a mint leaf
    {id: "set-mintchoc", name: "Mint Choc Square", at: "pin", def: "#6B3F2A", art: () => {
      const S = "M-6.6 -5.4Q-6.6 -6.6 -5.4 -6.6H1.2Q1.6 -4.2 3.8 -4Q4 -1.8 6.6 -1.6V5.4Q6.6 6.6 5.4 6.6H-5.4Q-6.6 6.6 -6.6 5.4Z";
      return `<path d="${S}" ${WF} ${OUT(1.5)}/><path d="M1 -5.8Q1.6 -3.4 3.2 -3.2Q3.4 -1.2 5.8 -.8" fill="none" stroke="#9FE3C6" stroke-width="1.6" stroke-linecap="round"/><path d="M0 -6V6M-6 .2H6" stroke="${INK}" stroke-opacity=".35" stroke-width=".9"/><path d="M-5.6 -1Q-5.6 -5.6 -1.2 -5.6M-5.6 5.4Q-5.6 1.4 -1.2 1.4M1 5.4Q1 1.4 5.4 1.4" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width=".9" stroke-linecap="round"/>
        ${leaf(-4.4, -5.4, -130, 6, 2.2, "#4CB782")}${leaf(-4.2, -5, -40, 5.2, 2, "#5FC98E")}`; }},
    // Bake Shop: a slice of strawberry shortcake, cream piped on top and a strawberry
    {id: "set-shortcake", name: "Strawberry Shortcake", at: "pin", def: "#E84B6A", art: () => {
      const B = rr(-7.2, -2.4, 14.4, 9.4, 1.6);
      return `<clipPath id="cpsTrtCake"><path d="${B}"/></clipPath><path d="${B}" fill="#F6D38A"/><g clip-path="url(#cpsTrtCake)"><path d="M-8 .6H8V2.4H-8ZM-8 4.2H8V5.6H-8Z" fill="#FFFDF8"/>${[-5, -1.6, 1.8, 5.2].map(x => `<ellipse cx="${x}" cy="1.5" rx="1.3" ry=".85" ${WF}/>`).join("")}<path d="M-6 -1Q-6 3 -5.6 6" stroke="#fff" stroke-opacity=".4" stroke-width="1" stroke-linecap="round"/></g><path d="${B}" fill="none" ${OUT(1.5)}/>
        <path d="M-7.6 -1.6Q-6.4 -4.6 -4 -3Q-2 -5.2 0 -3Q2 -5.2 4 -3Q6.4 -4.6 7.6 -1.6Q0 -.2 -7.6 -1.6Z" fill="#FFFDF8" ${OUT(1.2)}/>
        <path d="M0 -4.4Q-3.4 -6.6 -2.6 -9Q-1.4 -10.6 0 -9.6Q1.4 -10.6 2.6 -9Q3.4 -6.6 0 -4.4Z" ${WF} ${OUT(1.2)}/><path d="M-1.8 -9.6L0 -11.4L1.8 -9.6L0 -10.2Z" fill="#4CB782" ${OUT(.6)}/>${[[-1.2, -8], [1, -7.6], [0, -6.2]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".3" fill="#FFE07A"/>`).join("")}`; }},
    // Test Kitchen: a wooden spoon and a whisk crossed, a basil sprig where they meet
    {id: "set-spoonwhisk", name: "Spoon & Whisk", at: "pin", def: "#B07A45", art: () => {
      const loops = [1.4, 2.8, 4.2].map(w => `M0 2Q${-w} -3.4 0 -9Q${w} -3.4 0 2`).join("");
      return `<g transform="scale(.88)"><g transform="rotate(30)"><path d="${loops}" fill="none" stroke="${INK}" stroke-width="2"/><path d="${loops}" fill="none" stroke="${SILVER}" stroke-width=".9"/>${line2("M0 2V10", 1.6, SILVER_D)}</g>
        <g transform="rotate(-30)">${line2("M0 -2V10.4", 1.4, WS("#B07A45"))}<ellipse cx="0" cy="-5.6" rx="2.7" ry="3.8" ${WF} ${OUT(1.2)}/><ellipse cx="0" cy="-5.4" rx="1.6" ry="2.5" fill="${INK}" opacity=".18"/><path d="M-1.4 -7.2q.4 -1.2 1.2 -1.4" stroke="#fff" stroke-opacity=".6" stroke-width=".7" stroke-linecap="round"/></g>
        ${leaf(0, 3.2, -150, 5.4, 2.2, "#3F9A4C")}${leaf(0, 3.2, -30, 5.4, 2.2, "#4CB75A")}<circle cx="0" cy="3.4" r=".9" fill="#3F9A4C" ${OUT(.5)}/></g>`; }},
    // Bokeh: a little camera, its lens wide open with a glint of light in it
    {id: "set-bokehcam", name: "Little Camera", at: "pin", def: "#6E6A8E", anim: true, art: () =>
      `<path d="M-3.8 -4.4V-6.4Q-3.8 -7.6 -2.6 -7.6H2.6Q3.8 -7.6 3.8 -6.4V-4.4Z" fill="${SILVER}" ${OUT(1.2)}/><rect x="4.2" y="-6.8" width="2.6" height="1.6" rx=".5" fill="#E5484D" ${OUT(.7)}/>
      <path d="${rr(-8.4, -4.6, 16.8, 11, 2)}" ${WF} ${OUT(1.5)}/><path d="${rr(-8.4, -4.6, 16.8, 3, 1.4)}" fill="${SILVER}"/><path d="M-8.4 -1.6H8.4" stroke="${INK}" stroke-opacity=".35" stroke-width=".7"/><rect x="-7" y="-4" width="2.6" height="1.8" rx=".4" fill="#FFF3B0" ${OUT(.6)}/>
      <circle cx="0" cy="1.4" r="4.6" fill="${SILVER}" ${OUT(1.3)}/><circle cx="0" cy="1.4" r="3.3" fill="#2B2D3A"/><path d="M0 -.6L1.7 .4V2.4L0 3.4L-1.7 2.4V.4Z" fill="#B49BFF" opacity=".85"/><circle cx="1.6" cy="2.8" r=".8" fill="#FF9EC4" opacity=".8"/><circle cx="-1.3" cy=".2" r=".9" fill="#fff" opacity=".85"/>${A("gemglint", spark(1.2, -.2, 2.2), "animation-delay:-2s")}`},
    // Lavender Fields: a striped bumblebee brooch, its wings never still
    {id: "set-beebrooch", name: "Bumblebee Brooch", at: "pin", def: "#FFC93C", anim: true, art: () => {
      const wing = (x, a, d) => `<g transform="translate(${x} -2.4) rotate(${a})">${A("flap", `<ellipse cx="0" cy="-3" rx="2.2" ry="3.4" fill="#EAF6FF" fill-opacity=".85" ${OUT(1)}/><path d="M0 -.6V-5" stroke="#B9D8EE" stroke-width=".6"/>`, `transform-origin:50% 100%;animation-duration:.3s;animation-delay:${d}s`)}</g>`;
      return `<g transform="rotate(-14)">${wing(-.6, -22, 0)}${wing(2.4, 22, -.15)}<clipPath id="cpsTrtBee"><ellipse cx="1" cy="1" rx="5.8" ry="4.4"/></clipPath><ellipse cx="1" cy="1" rx="5.8" ry="4.4" ${WF}/><g clip-path="url(#cpsTrtBee)"><path d="M-.6 -4V6M3.2 -4V6" stroke="#2B2233" stroke-width="1.8"/></g><ellipse cx="1" cy="1" rx="5.8" ry="4.4" fill="none" ${OUT(1.3)}/><path d="M6.6 .4L8.6 1L6.6 1.8Z" fill="#2B2233" ${OUT(.6)}/>
        <circle cx="-5.4" cy=".4" r="2.8" fill="#2B2233" ${OUT(1.2)}/><circle cx="-6.2" cy="-.2" r=".7" fill="#fff"/><path d="M-6 -2.2Q-7 -5.4 -9 -5.4M-4.6 -2.4Q-4.4 -5.6 -2.6 -6.2" fill="none" stroke="#2B2233" stroke-width=".8" stroke-linecap="round"/><circle cx="-9" cy="-5.4" r=".8" fill="${GOLD}"/><circle cx="-2.6" cy="-6.2" r=".8" fill="${GOLD}"/><path d="M-2 -1.6q1.2 -1.4 3 -1.2" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width=".8" stroke-linecap="round"/></g>`; }},
    // Koi Pond: a koi in red and white, its tail swishing and bubbles rising from its mouth
    {id: "set-koipin", name: "Swimming Koi", at: "pin", def: "#F2683C", anim: true, art: () => {
      const body = "M-8.4 0Q-8 -3.8 -2.6 -4Q3 -3.6 6.6 -.6V.6Q3 3.6 -2.6 3.8Q-8 3.6 -8.4 0Z";
      return `<g transform="rotate(-18)"><g transform="translate(6 0)">${A("wobble", `<path d="M0 0Q3 -4.6 5.4 -4.8Q3.8 -1.6 4.4 0Q3.8 1.6 5.4 4.8Q3 4.6 0 0Z" fill="#FFF8F0" ${OUT(1.1)}/><path d="M1.4 -1.4Q3 -3.4 4.4 -3.8M1.4 1.4Q3 3.4 4.4 3.8" fill="none" ${WS("#F2683C")} stroke-width=".8" stroke-linecap="round"/>`, "transform-origin:0% 50%;animation-duration:.9s")}</g>
        <path d="M-3.6 3.2Q-4.6 6 -2 6.4Q-1.4 4.4 -1.6 3.4Z" fill="#FFF8F0" ${OUT(.9)}/><path d="M-2 -3.6Q0 -6.4 3 -5Q2 -3.6 2.4 -3Z" fill="#FFF8F0" ${OUT(.9)}/>
        <clipPath id="cpsTrtKoi"><path d="${body}"/></clipPath><path d="${body}" fill="#FFF8F0"/><g clip-path="url(#cpsTrtKoi)"><path d="M-6.4 -4.4Q-5 -1 -2 -1.6Q-.4 -.4 1.4 -2Q2.4 -3.6 1.6 -5Z" ${WF}/><path d="M1.4 1.4Q3.4 -.2 5.6 .6L6 5H1Z" ${WF}/><circle cx="-4.2" cy="2.4" r="1.2" ${WF}/></g><path d="${body}" fill="none" ${OUT(1.4)}/>
        <circle cx="-6" cy="-1" r=".75" fill="${INK}"/><circle cx="-6.2" cy="-1.2" r=".25" fill="#fff"/><path d="M-8.2 .8q-1 .8 -1.8 .6" fill="none" stroke="${INK}" stroke-width=".6" stroke-linecap="round"/><path d="M-4.6 -3.2Q-1.6 -4.2 1.6 -3.4" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width=".8" stroke-linecap="round"/></g>
        ${[[-9.4, -4, 0], [-10.6, -6.6, -.8]].map(([x, y, d], i) => `<g transform="translate(${x} ${y})">${A("rise", `<circle r="${f(.7 + i * .25)}" fill="#DFF6FF" ${OUT(.5)}/>`, `animation-duration:2s;animation-delay:${d}s`)}</g>`).join("")}`; }}
  ];
  return {head, face, neck, chest};
});
