/* ===== module: 98-comp-sets-festivals.js ===== */
/* Signature Sets made to match the hanukkah, diwali, diadelosmuertos, holi, ramadan, midautumn, campfire, nighttrain themes (skins). Drawn with the shared kit (COMP_SET_KIT in 98-comp-sets.js),
   on the same anchors as every other set piece. */
COMP_SETS.push(
  {id: "eightnights", name: "Eight Nights", theme: "Holidays", skins: ["hanukkah"], blurb: "A dreidel spinning on a silver band, specs with a candle on each, a garland of gold gelt and a sufganiyah dusted in sugar.", pieces: ["set-dreidelband", "set-candlespecs", "set-geltstrand", "set-sufganiyah"]},
  {id: "diyaglow", name: "Diya Glow", theme: "Holidays", skins: ["diwali"], blurb: "A headband with a lit diya and marigolds, sparkler shades, a collar of little mirrors and a rangoli in full bloom.", pieces: ["set-diyaband", "set-sparklershades", "set-shishacollar", "set-rangolipin"]},
  {id: "ofrenda", name: "Marigold Ofrenda", theme: "Holidays", skins: ["diadelosmuertos"], blurb: "A crown of cempasúchil, painted calavera frames, a string of papel picado and a monarch come home for the night.", pieces: ["set-cempacrown", "set-calaveraframes", "set-papelpicado", "set-monarchpin"]},
  {id: "colorsplash", name: "Colour Splash", theme: "Holidays", skins: ["holi"], blurb: "A crown of gulal clouds, splattered shades, a rainbow bandhani scarf and a thali heaped with colour.", pieces: ["set-gulalcloud", "set-splashshades", "set-rangscarf", "set-gulalthali"]},
  {id: "moonlitiftar", name: "Moonlit Iftar", theme: "Holidays", skins: ["ramadan"], blurb: "A golden crescent with a star hung from it, arched lattice frames, a glowing fanous on a chain and a dallah of something warm.", pieces: ["set-crescentband", "set-archframes", "set-fanouspendant", "set-dallahpin"]},
  {id: "moonrabbit", name: "Moon Rabbit", theme: "Holidays", skins: ["midautumn"], blurb: "The full moon with its rabbit and a sprig of osmanthus, lucky-cloud specs, a rabbit lantern and a mooncake.", pieces: ["set-moonband", "set-cloudspecs", "set-rabbitlantern", "set-mooncake"]},
  {id: "smores", name: "S'mores & Stars", theme: "Outdoors", skins: ["campfire"], blurb: "A trusty headlamp, tortoiseshell specs with the fire in them, a flannel collar and a marshmallow toasted just right.", pieces: ["set-headlamp", "set-firelightspecs", "set-flannelcollar", "set-toastymallow"]},
  {id: "sleeper", name: "Moonlight Sleeper", theme: "Outdoors", skins: ["nighttrain"], blurb: "A conductor's cap with a winged wheel, window specs with the night rolling past, a braided collar and a little engine puffing steam.", pieces: ["set-conductorcap", "set-nightwindow", "set-uniformcollar", "set-locopin"]}
);
COMP_SET_PARTS.push((K, T) => {
  const {OUT, INK} = K, {f, WF, WS, GOLD, GOLD_D, GOLD_L, SILVER, SILVER_D, BRASS, BRASS_D, A, line2, ny, along, band, bandD, arcP, star, spark, pair, bridge, temples, shine, rr, gem, pearl, heart, gear, tartan, puffs, bolt, feath, bell} = T;
  // a candle flame standing on (0, 0), 9.4 * s tall (for the flicker animation, which bends it from its base)
  const flame = s => `<g transform="scale(${s})"><path d="M0 0C-3.4 -.6 -3.6 -5 -.2 -9.4C.4 -6.8 1.6 -6.2 1.8 -7.6C3.8 -5 3.6 -.8 0 0Z" fill="#FF8A2B" ${OUT(f(1.1 / s))}/><path d="M0 -.9C-1.6 -1.3 -1.8 -3.4 -.3 -5.6C.6 -4.2 1.7 -3.6 1.4 -2.2C1.2 -1.4 .8 -.9 0 -.9Z" fill="#FFE07A"/></g>`;
  // a scalloped ring of n bumps round (0, 0): r to the dips, k how far the bumps' curves pull out
  const scal = (r, n, k, rot) => { let p = ""; const o = rot || 0; for (let i = 0; i < n; i++) { const a0 = i / n * 2 * Math.PI + o, a1 = (i + 1) / n * 2 * Math.PI + o, am = (a0 + a1) / 2; if (!i) p += `M${f(r * Math.cos(a0))} ${f(r * Math.sin(a0))}`; p += `Q${f(r * k * Math.cos(am))} ${f(r * k * Math.sin(am))} ${f(r * Math.cos(a1))} ${f(r * Math.sin(a1))}`; } return p + "Z"; };
  // a marigold seen from the front: ruffled rings of petals, darker towards the middle
  const mari = (x, y, r, fill, rot) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${rot || 0})"><path d="${scal(r * .8, 11, 1.34)}" ${fill} ${OUT(1.3)}/><path d="${scal(r * .56, 9, 1.34, .3)}" ${fill} ${OUT(.7)}/><path d="${scal(r * .56, 9, 1.34, .3)}" fill="#C2410C" opacity=".28"/><path d="${scal(r * .3, 7, 1.3)}" fill="#FFB020" ${OUT(.6)}/><path d="M${f(-r * .5)} ${f(-r * .45)}q${f(r * .22)} ${f(-r * .25)} ${f(r * .5)} ${f(-r * .3)}" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width=".8" stroke-linecap="round"/></g>`;
  // a little five-petal flower
  const posy = (x, y, r, fill, mid) => `${[0, 1, 2, 3, 4].map(i => { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; return `<circle cx="${f(x + r * .62 * Math.cos(a))}" cy="${f(y + r * .62 * Math.sin(a))}" r="${f(r * .46)}" ${fill} ${OUT(.7)}/>`; }).join("")}<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * .34)}" fill="${mid || "#FFD35A"}" ${OUT(.6)}/>`;
  // a crescent with its horns to the right, r the outer radius
  const cres = (r, k) => `M0 ${f(-r)}A${f(r)} ${f(r)} 0 0 0 0 ${f(r)}A${f(r * k)} ${f(r * k)} 0 0 1 0 ${f(-r)}Z`;
  const BAND = "M-16 -1.4Q0 -4.4 16 -1.4V3.2Q0 .2 -16 3.2Z";
  const bandY = (x, d) => f(-2.9 + d + 1.5 * (x / 16) * (x / 16));

  /* ================= Head ================= */
  const head = [
    // Hanukkah: a silver headband with a blue stripe and a dreidel spinning on its point on top
    {id: "set-dreidelband", name: "Dreidel Headband", def: "#3D6FD6", anim: true, icon: [10, .85], art: () => {
      const D = "M-6 -16H6V-9.6Q6 -7 3.8 -5.4L0 -1.6L-3.8 -5.4Q-6 -7 -6 -9.6Z";
      const dr = `<rect x="-1.5" y="-22.4" width="3" height="5.8" rx="1.2" fill="${SILVER}" ${OUT(1.3)}/><path d="${D}" ${WF} ${OUT(2)}/><path d="M2.4 -16H6V-9.6Q6 -7 3.8 -5.4L.9 -2.5Q2.4 -6 2.4 -9.6Z" fill="${INK}" opacity=".16"/><path d="M-6 -16L-4.6 -17.8H4.6L6 -16Z" ${WF} ${OUT(1.3)}/><path d="M-6 -16L-4.6 -17.8H4.6L6 -16Z" fill="#fff" opacity=".45"/>
        ${line2("M-5.6 -12.6H5.6", 1, GOLD)}${gem(0, -8.8, 2.2, "#E9EEF5", .8)}<path d="M-4.3 -15V-10.6" stroke="#fff" stroke-opacity=".5" stroke-width="1.3" stroke-linecap="round"/>`;
      return `<path d="${BAND}" fill="${SILVER}" ${OUT(2)}/><path d="M-15.8 .9Q0 -2.1 15.8 .9" fill="none" ${WS("#3D6FD6")} stroke-width="1.6"/><path d="M-12 -1.4Q0 -3.6 12 -1.4" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width=".8" stroke-linecap="round"/>
        ${A("glow", spark(-11, -8.4, 2.4, GOLD), "animation-duration:2.6s")}${A("glow", spark(11.4, -11, 2, GOLD), "animation-duration:2.6s;animation-delay:-1.3s")}<circle cx="-14" cy="-12.6" r=".8" fill="${GOLD}"/><circle cx="14.4" cy="-5.6" r=".8" fill="${GOLD}"/>
        ${A("wobble", dr, "animation-duration:1.7s")}`; }},
    // Diwali: a magenta band with little mirrors, a lit diya in the middle and a marigold each side
    {id: "set-diyaband", name: "Diya Headband", def: "#D6246E", anim: true, icon: [10, .85], art: () => {
      const bowl = "M-6.6 -3.4Q-6 1.8 0 2Q4.8 1.8 6 -1.4L9 -4.2Q5 -4.2 3.6 -3.6Q0 -2.4 -6.6 -3.4Z";
      const diya = `<path d="${bowl}" fill="#E07A3A" ${OUT(1.6)}/><path d="M-6.6 -3.4Q0 -2.4 3.6 -3.6Q5 -4.2 9 -4.2Q4 -5.6 0 -5.4Q-5 -5.2 -6.6 -3.4Z" fill="#8A3A1C" ${OUT(1.2)}/><path d="M-5.4 -.6Q0 1.2 4.6 -.8" fill="none" stroke="${GOLD}" stroke-width="1" stroke-dasharray=".1 1.6" stroke-linecap="round"/><path d="M-4.6 -2Q-3.6 .4 -1.4 .8" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width=".9" stroke-linecap="round"/>
        ${A("glow", `<circle cx="8.2" cy="-8.4" r="4.6" fill="#FFD35A" opacity=".45"/>`, "animation-duration:2.4s")}<g transform="translate(8.2 -4.6)">${A("flicker", flame(.68))}</g>`;
      return `<path d="${BAND}" ${WF} ${OUT(2)}/><path d="M-15.6 -.6Q0 -3.6 15.6 -.6M-15.6 2.4Q0 -.6 15.6 2.4" fill="none" stroke="${GOLD}" stroke-width=".8"/>${[-13.6, -4.2, 4.2, 13.6].map(x => `<circle cx="${x}" cy="${bandY(x, 2.3)}" r="1.15" fill="#EEF3F8" ${OUT(.6)}/>`).join("")}
        ${mari(-9.4, -3.6, 4, `fill="#F28C28"`, 10)}${mari(9.6, -3.4, 4, `fill="#FFB020"`, -15)}<g transform="translate(-1.2 -4.6)">${diya}</g>`; }},
    // Día de los Muertos: a crown of big ruffled cempasúchil, little magenta and purple blooms between them
    {id: "set-cempacrown", name: "Cempasúchil Crown", def: "#F28C1E", icon: [10, .82], art: () => {
      const L = (x, y, a, s) => `<path d="M0 0Q${f(2.4 * s)} ${f(-2.3 * s)} ${f(6.4 * s)} 0Q${f(2.4 * s)} ${f(2.3 * s)} 0 0Z" transform="translate(${x} ${y}) rotate(${a})" fill="#3E9A5A" ${OUT(1)}/>`;
      return `${line2("M-16.6 2.4Q0 -6 16.6 2.4", 1.8, "#3E7A4A")}${[[-15, -3.6, -125, 1], [15, -3.6, -55, 1], [-4, -10.4, -110, .9], [4, -10.4, -70, .9], [-18, 1.6, 170, .9], [18, 1.6, 10, .9]].map(([x, y, a, s]) => L(x, y, a, s)).join("")}
        ${posy(-11.6, -9.4, 3.2, `fill="#E0367A"`)}${posy(11.8, -9.4, 3.2, `fill="#8E4FC8"`)}${mari(-14.6, -.2, 4.4, WF, 0)}${mari(14.6, -.2, 4.4, WF, 20)}${mari(-7.6, -4.6, 5.2, WF, 10)}${mari(7.6, -4.6, 5.2, WF, -10)}${mari(0, -7.4, 6.2, WF, 5)}`; }},
    // Holi: a white band splashed with colour and clouds of gulal bursting up from it
    {id: "set-gulalcloud", name: "Gulal Cloud Crown", def: "#FF4FA0", anim: true, icon: [10, .82], art: () => {
      const C = [[-11.8, -4.4, 5, WF], [-4.6, -8.8, 6.2, `fill="#FFD23F"`], [4.8, -9, 6.2, `fill="#3FB8FF"`], [12, -4.6, 5, `fill="#3CCB7F"`], [0, -14.8, 4.6, `fill="#9B5CFF"`]];
      const dots = C.map(([x, y, r], i) => [[-.35, -.3], [.3, .1], [-.1, .45], [.45, -.4]].map(([a, b], j) => `<circle cx="${f(x + a * r)}" cy="${f(y + b * r)}" r="${f(.35 + (j % 2) * .2)}" fill="#fff" opacity=".55"/>`).join("")).join("");
      const P = [[-15, -11, "#FF4FA0"], [15.4, -11.6, "#3FB8FF"], [8.6, -18.6, "#FFD23F"], [-7.6, -17.4, "#3CCB7F"], [-1.4, -21.6, "#FF4FA0"]];
      return `${C.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}" stroke="${INK}" stroke-width="3.4"/>`).join("")}${C.map(([x, y, r, fl]) => `<circle cx="${x}" cy="${y}" r="${r}" ${fl}/>`).join("")}${dots}
        <path d="M-14.2 -6.6q1.6 -2.6 4.4 -2.6M-7.8 -11.6q1.8 -2.6 4.6 -2.6M1.6 -12q1.8 -2.4 4.6 -2.4" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.2" stroke-linecap="round"/>
        ${P.map(([x, y, c], i) => `<g transform="translate(${x} ${y})">${A("rise", `<circle r="${i % 2 ? .9 : 1.2}" fill="${c}" ${OUT(.5)}/>`, `animation-duration:2.4s;animation-delay:${f(-i * .45)}s`)}</g>`).join("")}
        <path d="${BAND}" fill="#FFFDF8" ${OUT(2)}/>${[[-12.6, "#FF4FA0", 1.3], [-8, "#FFD23F", 1], [-3, "#3CCB7F", 1.4], [2.6, "#FF4FA0", .9], [7.4, "#9B5CFF", 1.3], [12.6, "#3FB8FF", 1.1]].map(([x, c, r], i) => `<circle cx="${x}" cy="${bandY(x, 2.2 + (i % 2 ? .5 : -.4))}" r="${r}" fill="${c}"/><circle cx="${f(x + 1.6)}" cy="${bandY(x, 1.4)}" r=".45" fill="${c}"/>`).join("")}`; }},
    // Ramadan: a midnight-blue band with gold stars, a golden crescent resting on it and a star hung from its horn
    {id: "set-crescentband", name: "Crescent Moon Headband", def: "#1F2A6B", anim: true, icon: [10, .85], art: () =>
      `<path d="${BAND}" ${WF} ${OUT(2)}/><path d="M-15.6 -.6Q0 -3.6 15.6 -.6M-15.6 2.4Q0 -.6 15.6 2.4" fill="none" stroke="${GOLD}" stroke-width=".7"/>${[-12.4, -7.4, -2.4, 13.4].map((x, i) => star(x, +bandY(x, 2.3), i % 2 ? 1.1 : 1.4, GOLD_L)).join("")}
      <g transform="translate(-9.6 -9.4)">${star(0, 0, 2.6, GOLD, 1)}</g>${A("glow", spark(-13.6, -15, 1.6, GOLD), "animation-duration:2.4s")}
      <g transform="translate(5.6 -9.4) rotate(20)"><path d="${cres(8.4, 1.32)}" fill="${GOLD}" ${OUT(1.9)}/><path d="M-6.6 -2.6Q-6.8 2.6 -3.6 5.8" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.1" stroke-linecap="round"/><path d="M-3.6 -6.4Q-1.6 -7.6 0 -7.8" fill="none" stroke="${GOLD_D}" stroke-width=".9" stroke-linecap="round"/></g>
      <g transform="translate(8.5 -17.3)">${A("swing", `<path d="M0 0V4.4" stroke="${GOLD_D}" stroke-width=".8"/>${star(0, 6.6, 2.6, GOLD_L, 1)}`, "animation-duration:2.2s")}</g>`},
    // Mid-Autumn: a navy band, the full moon rising on one side with the moon rabbit sitting by it, and a sprig of osmanthus
    {id: "set-moonband", name: "Moon & Osmanthus Band", def: "#2E3A73", anim: true, icon: [10, .85], art: () => {
      const bloom = (x, y) => [[0, 0], [1.3, .5], [.4, 1.4], [-.9, .9], [.6, -1.1]].map(([a, b]) => `<circle cx="${f(x + a)}" cy="${f(y + b)}" r=".75" fill="#F5B731" ${OUT(.45)}/>`).join("");
      const rabbit = `<path d="M-1.4 -5.6Q-2.6 -11 -1 -11.4Q.2 -11 -.2 -5.8Z" fill="#fff" ${OUT(1)}/><path d="M.4 -5.6Q.4 -10.8 2 -10.8Q3 -10.2 1.6 -5.4Z" fill="#fff" ${OUT(1)}/><path d="M-1 -6.4Q-1.6 -9.6 -1 -10.2M1.2 -6.2Q1.4 -9 2 -9.8" fill="none" stroke="#FFB3C1" stroke-width=".7" stroke-linecap="round"/>
        <path d="M-2.4 -.2Q-4.4 -.6 -4.2 -3Q-4 -5.4 -1.6 -5.6Q.4 -7.4 2.4 -5.8Q4 -4.4 2.6 -2.6Q3.6 -1.6 2.6 -.2Z" fill="#fff" ${OUT(1.2)}/><circle cx="1.2" cy="-4.2" r=".55" fill="${INK}"/><circle cx="2.6" cy="-3.4" r=".45" fill="#FF9AB0"/><circle cx="-4.4" cy="-2" r="1.1" fill="#fff" ${OUT(.8)}/>`;
      return `<path d="${BAND}" ${WF} ${OUT(2)}/><path d="M-15.6 .9Q0 -2.1 15.6 .9" fill="none" stroke="${GOLD}" stroke-width=".7" stroke-dasharray="2 1.2"/>
        ${A("glow", `<circle cx="-5.6" cy="-10.6" r="10" fill="#FFF1C1" opacity=".55"/>`, "animation-duration:3.4s")}<circle cx="-5.6" cy="-10.6" r="7.6" fill="#FFF1C1" ${OUT(1.9)}/><circle cx="-8.4" cy="-12.6" r="1.5" fill="#F1DDA0"/><circle cx="-3.4" cy="-7.6" r="1.1" fill="#F1DDA0"/><circle cx="-2.6" cy="-13.6" r=".8" fill="#F1DDA0"/><circle cx="-8.6" cy="-7.8" r=".7" fill="#F1DDA0"/><path d="M-10.6 -11.4Q-10 -15 -6.6 -16" fill="none" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/>
        <g transform="translate(4.4 -2.6)">${rabbit}</g>
        ${line2("M8.6 -2.2Q11 -7 15 -10.4M12 -6.2L15.6 -5.4", .9, "#6B4A2F")}<path d="M11 -6.4Q12.4 -9.8 15.6 -10Q14.4 -7 11 -6.4Z" fill="#4CA05A" ${OUT(.9)}/><path d="M13.2 -5Q16.6 -6.6 18 -4.4Q15.6 -2.8 13.2 -5Z" fill="#4CA05A" ${OUT(.9)}/>${bloom(14.6, -12.2)}${bloom(16.6, -7.6)}${bloom(10.8, -9.6)}`; }},
    // Campfire: a headlamp on a green elastic strap, a strap over the top, its lamp glowing warm
    {id: "set-headlamp", name: "Camp Headlamp", def: "#2F6B4A", anim: true, icon: [8, .85], art: () => {
      let zz = "M-14 .8"; for (let x = -12.6; x <= 14; x += 1.4) zz += `L${f(x)} ${f(+bandY(x, 2.3) + ((Math.round((x + 14) / 1.4)) % 2 ? -.7 : .7))}`;
      return `${line2("M-14.2 -.4Q-15.4 -14.6 0 -15.6Q15.4 -14.6 14.2 -.4", 2.2, WS("#2F6B4A"))}<path d="M-9.6 -12.4Q-4 -15 1 -15" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width=".9" stroke-linecap="round"/>
        <path d="${BAND}" ${WF} ${OUT(2)}/><path d="${zz}" fill="none" stroke="#A8E0BC" stroke-width=".7" stroke-linejoin="round"/>${[-1, 1].map(s => `<rect x="${f(s * 12.4 - 1.6)}" y="${f(+bandY(s * 12.4, .3))}" width="3.2" height="4.4" rx=".8" fill="#3A3450" ${OUT(.9)}/>`).join("")}
        <path d="${rr(-6.4, -9.6, 12.8, 10, 3)}" fill="#3A3450" ${OUT(1.9)}/><rect x="-2" y="-11.2" width="4" height="2" rx=".8" fill="#FF7A2F" ${OUT(.9)}/><path d="M-4.8 -7.8Q-4.6 -8.6 -3.4 -8.6" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width=".9" stroke-linecap="round"/>
        ${A("glow", `<circle cx="0" cy="-4.6" r="6.6" fill="#FFE07A" opacity=".5"/>`, "animation-duration:2.6s")}<circle cx="0" cy="-4.6" r="3.5" fill="#FFF3B0" ${OUT(1.3)}/><circle cx="0" cy="-4.6" r="2.2" fill="none" stroke="#FFC93C" stroke-width=".9"/><circle cx="-1.1" cy="-5.7" r=".8" fill="#fff"/>`; }},
    // Night Train: a navy conductor's cap, gold braid, a black visor and a winged-wheel badge
    {id: "set-conductorcap", name: "Conductor's Cap", def: "#24305E", icon: [10, .85], art: () => {
      const wing = `<path d="M2.6 -.4Q6 -2.6 9.4 -2.2Q8.4 -1.2 8.6 -.6Q6.6 -.4 6.4 .4Q4.4 .6 2.6 1.2Z" fill="${GOLD}" ${OUT(.8)}/>`;
      return `<path d="M-13.2 1.6L-16.6 -10.8Q-8 -15 0 -15Q8 -15 16.6 -10.8L13.2 1.6Q0 3.4 -13.2 1.6Z" ${WF} ${OUT(2.4)}/><path d="M-16.6 -10.8Q-8 -15 0 -15Q8 -15 16.6 -10.8Q8 -8.4 0 -8.4Q-8 -8.4 -16.6 -10.8Z" ${WF} ${OUT(1.6)}/><path d="M-16.6 -10.8Q-8 -15 0 -15Q8 -15 16.6 -10.8Q8 -8.4 0 -8.4Q-8 -8.4 -16.6 -10.8Z" fill="#fff" opacity=".14"/><path d="M-12.6 -7Q-13.4 -3 -12.4 .2" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M-14 -2.6Q0 -.8 14 -2.6V1.4Q0 3.2 -14 1.4Z" fill="${GOLD}" ${OUT(1.4)}/><path d="M-13.6 -.6Q0 1.2 13.6 -.6" fill="none" stroke="${GOLD_D}" stroke-width="1.6" stroke-dasharray="1 .9"/><circle cx="-12" cy="-.4" r="1" fill="${GOLD_L}" ${OUT(.6)}/><circle cx="12" cy="-.4" r="1" fill="${GOLD_L}" ${OUT(.6)}/>
        <path d="M-13.4 1.2Q0 3.8 13.4 1.2Q13 5.6 0 6.4Q-13 5.6 -13.4 1.2Z" fill="#1E1B26" ${OUT(2)}/><path d="M-9 3.6Q0 5.2 9 3.6" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width=".9" stroke-linecap="round"/>
        <g transform="translate(0 -7.2)">${wing}<g transform="scale(-1 1)">${wing}</g><circle r="2.8" fill="${GOLD}" ${OUT(1)}/><circle r="1.6" fill="none" stroke="${GOLD_D}" stroke-width=".6"/><path d="M0 -2.4V2.4M-2.4 0H2.4M-1.7 -1.7L1.7 1.7M1.7 -1.7L-1.7 1.7" stroke="${GOLD_D}" stroke-width=".5"/><circle r=".7" fill="${GOLD_D}"/></g>`; }}
  ];

  /* ================= Eyewear ================= */
  const face = [
    // Hanukkah: round blue frames, each with a little striped candle lit on top
    {id: "set-candlespecs", name: "Candlelight Specs", def: "#3D6FD6", anim: true, art: g => {
      const R = g.R * .95, cx = R * .6, cy = -R * .8;
      const candle = `<rect x="${f(cx - 1.1)}" y="${f(cy - 4.4)}" width="2.2" height="4.8" rx=".5" fill="#fff" ${OUT(.9)}/><path d="M${f(cx - 1.1)} ${f(cy - 2.6)}l2.2 -.9M${f(cx - 1.1)} ${f(cy - .8)}l2.2 -.9" ${WS("#3D6FD6")} stroke-width=".8"/><g transform="translate(${f(cx)} ${f(cy - 4.5)})">${A("flicker", flame(.42))}</g>`;
      return `${bridge(g, 2.6, 1.3, SILVER)}${temples(g, 1.3, WS("#3D6FD6"))}${pair(g, () => `<circle r="${f(R)}" fill="#EAF2FF" fill-opacity=".22" stroke="${INK}" stroke-width="3.8"/><circle r="${f(R)}" fill="none" ${WS("#3D6FD6")} stroke-width="1.9"/><circle r="${f(R - 1.4)}" fill="none" stroke="${SILVER}" stroke-width=".6"/>${shine(R)}${candle}`)}`; }},
    // Diwali: warm-tinted gold frames with a sparkler fizzing up from each corner
    {id: "set-sparklershades", name: "Sparkler Shades", def: "#F5C542", anim: true, art: g => {
      const hw = Math.min(g.R * 1.06, g.gap / 2 - .5), hh = g.R * .84, lens = rr(-hw, -hh, hw * 2, hh * 2, g.R * .5);
      const bx = f(hw * .8 + Math.min(2.2, g.ext * .5)), by = f(-hh - 4.6);
      const burst = (s) => `${line2(`M${f(hw * .5)} ${f(-hh * .92)}L${bx} ${by}`, .6, "#9AA0AA")}${A("glow", `${[0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = i * Math.PI / 4 + .2; return `<path d="M${f(+bx + 1 * Math.cos(a))} ${f(+by + 1 * Math.sin(a))}L${f(+bx + 2.8 * Math.cos(a))} ${f(+by + 2.8 * Math.sin(a))}" stroke="${i % 2 ? "#FFB020" : "#FFE07A"}" stroke-width=".6" stroke-linecap="round"/>`; }).join("")}`, `animation-duration:1.2s;animation-delay:${s > 0 ? -.6 : 0}s`)}${spark(+bx, +by, 1.8, "#FFF3B0")}<circle cx="${bx}" cy="${by}" r=".6" fill="#fff"/>`;
      return `<defs><linearGradient id="cpsFesSpk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B0186A"/><stop offset="1" stop-color="#FFB347"/></linearGradient></defs>${line2(`M${f(g.lx + hw)} ${f(g.y - hh * .45)}Q${g.mx} ${f(g.y - hh * .45 - 2)} ${f(g.rx - hw)} ${f(g.y - hh * .45)}`, 1.4, WS("#F5C542"))}${temples(g, 1.3, WS("#F5C542"))}
        ${pair(g, (r, s) => `<path d="${lens}" fill="url(#cpsFesSpk)" fill-opacity=".5" stroke="${INK}" stroke-width="4"/><path d="${lens}" fill="none" ${WS("#F5C542")} stroke-width="1.9"/>${shine(g.R)}<circle cx="${f(-hw * .7)}" cy="${f(hh * .62)}" r=".7" fill="#FFE07A"/>${burst(s)}`)}`; }},
    // Día de los Muertos: turquoise frames painted like a calavera's eyes, icing dots, a curl above and a flower on each
    {id: "set-calaveraframes", name: "Calavera Frames", def: "#2FB5C9", art: g => {
      const R = g.R * .98, dots = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => { const a = i * Math.PI / 6 + .26; return `<circle cx="${f(R * Math.cos(a))}" cy="${f(R * Math.sin(a))}" r=".42" fill="#fff"/>`; }).join("");
      return `${bridge(g, 2.6, 1.4, WS("#2FB5C9"))}${temples(g, 1.3, WS("#2FB5C9"))}${pair(g, () => `<circle r="${f(R)}" fill="#FFF6E8" fill-opacity=".22" stroke="${INK}" stroke-width="4.4"/><circle r="${f(R)}" fill="none" ${WS("#2FB5C9")} stroke-width="2.4"/>${dots}${shine(R)}
        ${line2(`M${f(-R * .75)} ${f(-R * 1.28)}Q${f(-R * .05)} ${f(-R * 1.75)} ${f(R * .5)} ${f(-R * 1.38)}q1 -.8 .3 -1.8q-1 -.6 -1.5 .4`, .8, "#E0367A")}${posy(R * .66, -R * .76, 2.4, `fill="#FFB020"`, "#E0367A")}`)}${posy(g.mx, g.y - g.R * .52, 1.8, `fill="#E0367A"`)}`; }},
    // Holi: chunky white shades splattered with colour, rainbow lenses
    {id: "set-splashshades", name: "Splash Shades", def: "#FFFFFF", art: g => {
      const hw = Math.min(g.R * 1.12, g.gap / 2 - .4), hh = g.R * .88, lens = rr(-hw, -hh, hw * 2, hh * 2, g.R * .6);
      const sp = [[[-.8, -1, "#FF4FA0", 1.1], [.55, -1.02, "#3FB8FF", .8], [1, .3, "#3CCB7F", .9], [-.2, 1, "#FFD23F", 1]], [[-.6, -1.02, "#FFD23F", .9], [.7, -.95, "#FF4FA0", 1.1], [-1, .4, "#9B5CFF", .9], [.4, 1, "#3CCB7F", .8]]];
      return `<defs><linearGradient id="cpsFesHol" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF4FA0"/><stop offset=".5" stop-color="#FFD23F"/><stop offset="1" stop-color="#3FB8FF"/></linearGradient></defs>${line2(`M${f(g.lx + hw)} ${f(g.y - hh * .4)}Q${g.mx} ${f(g.y - hh * .4 - 2)} ${f(g.rx - hw)} ${f(g.y - hh * .4)}`, 2.2, WS("#FFFFFF"))}${temples(g, 1.8, WS("#FFFFFF"))}
        ${[g.lx, g.rx].map((x, k) => `<g transform="translate(${x} ${g.y})"><path d="${lens}" fill="url(#cpsFesHol)" fill-opacity=".45" stroke="${INK}" stroke-width="5"/><path d="${lens}" fill="none" ${WS("#FFFFFF")} stroke-width="2.8"/>${shine(g.R)}${sp[k].map(([a, b, c, r]) => `<circle cx="${f(a * hw)}" cy="${f(b * hh)}" r="${r}" fill="${c}"/><circle cx="${f(a * hw + r * 1.2)}" cy="${f(b * hh - r * .6)}" r="${f(r * .38)}" fill="${c}"/>`).join("")}${k ? `<path d="M${f(hw * .4 - .6)} ${f(hh * 1.02)}v1.4a.6 .6 0 0 0 1.2 0v-1.4Z" fill="#3CCB7F"/>` : ""}</g>`).join("")}`; }},
    // Ramadan: gold frames shaped like arched windows, a little lattice in each arch
    {id: "set-archframes", name: "Mashrabiya Frames", def: "#F5C542", art: g => {
      const w = Math.min(g.R * 1.02, g.gap / 2 - .5), R = g.R;
      const lens = `M${f(-w)} ${f(R * .5)}Q${f(-w)} ${f(R * .95)} 0 ${f(R * .95)}Q${f(w)} ${f(R * .95)} ${f(w)} ${f(R * .5)}V${f(-R * .3)}Q${f(w)} ${f(-R * .95)} 0 ${f(-R * 1.3)}Q${f(-w)} ${f(-R * .95)} ${f(-w)} ${f(-R * .3)}Z`;
      let lat = ""; for (let v = -2.4 * R; v <= 2.4 * R; v += 2) lat += `M${f(v)} ${f(-R * 1.4)}l${f(R)} ${f(R)}M${f(v)} ${f(-R * 1.4)}l${f(-R)} ${f(R)}`;
      return `<clipPath id="cpsFesArc">${[g.lx, g.rx].map(x => `<path transform="translate(${x} ${g.y})" d="${lens}"/>`).join("")}</clipPath>${bridge(g, 2.2, 1.3, WS("#F5C542"))}${temples(g, 1.2, WS("#F5C542"))}
        ${[g.lx, g.rx].map(x => `<path transform="translate(${x} ${g.y})" d="${lens}" fill="#1F2A6B" fill-opacity=".22"/>`).join("")}<g clip-path="url(#cpsFesArc)">${[g.lx, g.rx].map(x => `<g transform="translate(${x} ${g.y})"><path d="${lat}" stroke="${GOLD}" stroke-width=".55" opacity=".9"/><path d="M${f(-w - 1)} ${f(-R * .42)}H${f(w + 1)}" stroke="${INK}" stroke-width="2"/><path d="M${f(-w - 1)} ${f(-R * .42)}H${f(w + 1)}" ${WS("#F5C542")} stroke-width=".9"/></g>`).join("")}</g>
        ${[g.lx, g.rx].map(x => `<g transform="translate(${x} ${g.y})"><path d="${lens}" fill="none" stroke="${INK}" stroke-width="3.8" stroke-linejoin="round"/><path d="${lens}" fill="none" ${WS("#F5C542")} stroke-width="1.8" stroke-linejoin="round"/><circle cy="${f(-R * 1.3 - 1)}" r=".9" fill="${GOLD}" ${OUT(.6)}/><path d="M${f(-w * .55)} ${f(R * .1)}q${f(w * .2)} ${f(-R * .2)} ${f(w * .55)} ${f(-R * .22)}" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.2" stroke-linecap="round"/></g>`).join("")}`; }},
    // Mid-Autumn: round gold frames tinted lantern-amber, a lucky cloud curling off each top corner
    {id: "set-cloudspecs", name: "Lucky Cloud Specs", def: "#F5C542", art: g => {
      const R = g.R * .98;
      const cloud = `<g transform="translate(${f(R * .3)} ${f(-R * 1.02)})"><path d="M0 0Q-.4 -3 2.4 -3.2Q4.6 -3.2 4.4 -1.2Q4.2 .4 2.6 .2Q1.4 0 1.8 -1.2Q2.2 -2 3 -1.6M4.2 -.6Q6.4 -1.6 7 .4Q7.2 2 5.4 2.2" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M0 0Q-.4 -3 2.4 -3.2Q4.6 -3.2 4.4 -1.2Q4.2 .4 2.6 .2Q1.4 0 1.8 -1.2Q2.2 -2 3 -1.6M4.2 -.6Q6.4 -1.6 7 .4Q7.2 2 5.4 2.2" fill="none" stroke="#FFF1C1" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/></g>`;
      return `${bridge(g, 2.6, 1.3, WS("#F5C542"))}${temples(g, 1.2, WS("#F5C542"))}${pair(g, () => `<circle r="${f(R)}" fill="#FFB347" fill-opacity=".28" stroke="${INK}" stroke-width="3.8"/><circle r="${f(R)}" fill="none" ${WS("#F5C542")} stroke-width="1.8"/>${shine(R)}${cloud}`)}`; }},
    // Campfire: round tortoiseshell specs with the campfire flickering in them
    {id: "set-firelightspecs", name: "Firelight Specs", def: "#8A5A36", anim: true, art: g => {
      const R = g.R;
      return `${bridge(g, 2.6, 1.6, WS("#8A5A36"))}${temples(g, 1.4, WS("#8A5A36"))}${pair(g, (r, s) => `<circle r="${f(R)}" fill="#FFB060" fill-opacity=".2" stroke="${INK}" stroke-width="4.4"/><circle r="${f(R)}" fill="none" ${WS("#8A5A36")} stroke-width="2.4"/><circle r="${f(R)}" fill="none" stroke="#3E2414" stroke-width="2.4" stroke-dasharray="1.3 2.4 .6 1.6" opacity=".55"/><circle r="${f(R)}" fill="none" stroke="#E8A860" stroke-width="1" stroke-dasharray=".8 3.2" opacity=".7"/>${shine(R)}<g transform="translate(${f(R * .38)} ${f(R * .66)})" opacity=".85">${A("flicker", flame(.36), `animation-delay:${s > 0 ? -.45 : 0}s`)}</g>`)}`; }},
    // Night Train: burgundy frames shaped like carriage windows, the night (hills, stars, the moon) rolling past in them
    {id: "set-nightwindow", name: "Night Window Specs", def: "#7A1F2B", anim: true, art: g => {
      const hw = Math.min(g.R * 1.08, g.gap / 2 - .5), hh = g.R * .84, W = x => rr(x - hw, g.y - hh, hw * 2, hh * 2, g.R * .45);
      const x0 = g.lx - hw - 50, x1 = g.rx + hw + 2, top = g.y + hh * .58, bot = g.y + hh + 1;
      let hills = `M${f(x0)} ${f(bot)}`; for (let x = x0; x < x1; x += 12) hills += `L${f(x)} ${f(top + 1.2)}Q${f(x + 3)} ${f(top - 1.4)} ${f(x + 6)} ${f(top + .6)}Q${f(x + 9)} ${f(top + 1.8)} ${f(x + 12)} ${f(top + 1.2)}`;
      hills += `L${f(x1 + 12)} ${f(bot)}Z`;
      let lights = ""; for (let x = x0 + 4; x < x1; x += 24) lights += `<rect x="${f(x)}" y="${f(top + 1.4)}" width=".9" height=".9" fill="#FFD27A"/>`;
      const stars = [[g.lx - hw * .5, -.55], [g.lx + hw * .4, -.7], [g.rx - hw * .55, -.35], [g.rx + hw * .1, -.75], [g.lx - hw * .1, -.2]].map(([x, k]) => `<circle cx="${f(x)}" cy="${f(g.y + k * hh)}" r=".45" fill="#fff"/>`).join("");
      return `<clipPath id="cpsFesWin"><path d="${W(g.lx)}"/><path d="${W(g.rx)}"/></clipPath>${line2(`M${f(g.lx + hw)} ${f(g.y - hh * .3)}H${f(g.rx - hw)}`, 1.2, GOLD)}${temples(g, 1.4, WS("#7A1F2B"))}
        <path d="${W(g.lx)}" fill="#1C2550" fill-opacity=".42"/><path d="${W(g.rx)}" fill="#1C2550" fill-opacity=".42"/><g clip-path="url(#cpsFesWin)">${stars}<path transform="translate(${f(g.rx + hw * .5)} ${f(g.y - hh * .55)}) rotate(-30)" d="${cres(1.6, 1.3)}" fill="#FFF1C1"/>${A("flow", `<path d="${hills}" fill="#0F1638" opacity=".75"/>${lights}`, "animation-duration:9s")}</g>
        ${[g.lx, g.rx].map(x => `<path d="${W(x)}" fill="none" stroke="${INK}" stroke-width="4.2"/><path d="${W(x)}" fill="none" ${WS("#7A1F2B")} stroke-width="2.2"/><g transform="translate(${x} ${g.y})">${shine(g.R)}</g><circle cx="${f(x - hw + 1.2)}" cy="${f(g.y - hh + 1.2)}" r=".55" fill="${GOLD}"/><circle cx="${f(x + hw - 1.2)}" cy="${f(g.y - hh + 1.2)}" r=".55" fill="${GOLD}"/>`).join("")}`; }}
  ];

  /* ================= Neckwear ================= */
  const neck = [
    // Hanukkah: gold and silver gelt on a blue cord, a big coin in the middle
    {id: "set-geltstrand", name: "Gelt Garland", def: "#F5C542", icon: [-10, .85], art: hw => {
      const n = 2 * Math.max(2, Math.round(hw / 7)) + 1, pts = along(hw, .6, 4.4, n, .8).filter(([x]) => Math.abs(x) > 3.6);
      const coin = (x, y, r, gold, t) => `<ellipse cx="${x}" cy="${y}" rx="${f(r * t)}" ry="${r}" ${gold ? WF : `fill="${SILVER}"`} ${OUT(1.1)}/><ellipse cx="${x}" cy="${y}" rx="${f(r * t * .68)}" ry="${f(r * .68)}" fill="none" stroke="${gold ? GOLD_D : SILVER_D}" stroke-width=".6" stroke-dasharray=".7 .6"/><path d="M${f(x - r * t * .45)} ${f(y - r * .3)}q${f(r * t * .25)} ${f(-r * .35)} ${f(r * t * .6)} ${f(-r * .35)}" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width=".7" stroke-linecap="round"/>`;
      const cy = +ny(hw, -1.6, 4.4, 0);
      return `${line2(arcP(hw, -1.6, 4.4, .92), 1, "#3D6FD6")}${pts.map(([x, y], i) => coin(x, f(+y + .6), 2.9, i % 2 === 0, i % 3 === 1 ? .74 : 1)).join("")}
        <circle cx="0" cy="${f(cy + 1)}" r="1.1" fill="none" stroke="${INK}" stroke-width="2"/><circle cx="0" cy="${f(cy + 1)}" r="1.1" fill="none" stroke="${GOLD_D}" stroke-width=".8"/>${coin(0, f(cy + 6.2), 4.2, true, 1)}${spark(0, cy + 6.2, 1.8, GOLD_D)}`; }},
    // Diwali: a teal collar with mirror-work, gold edging and little tassels
    {id: "set-shishacollar", name: "Mirror-Work Collar", def: "#1FA3A3", anim: true, icon: [-8, .85], art: hw => {
      const pts = along(hw, -.7, 3.3, Math.max(5, Math.round(hw / 3.8)), .82), tx = [f(-hw * .45), 0, f(hw * .45)];
      return `${band(hw, -4.4, 3.2, 3, 3.4, WF, 2.2)}<path d="${arcP(hw, -3, 3.2, .96)}" fill="none" stroke="${GOLD}" stroke-width=".9"/><path d="${arcP(hw, 1.7, 3.4, .96)}" fill="none" stroke="${GOLD}" stroke-width=".9"/>
        ${pts.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="2.1" fill="none" stroke="#F28C28" stroke-width=".8" stroke-dasharray=".7 .5"/><circle cx="${x}" cy="${y}" r="1.4" fill="#EEF3F8" ${OUT(.7)}/>${i % 2 ? "" : A("gemglint", spark(+x - .3, +y - .3, 1.5), `animation-delay:${f(-i * 1.1)}s`)}`).join("")}
        ${tx.map((x, i) => `<g transform="translate(${x} ${f(+ny(hw, 3, 3.4, +x) - .4)})">${A("swing", `<path d="M0 0V${i === 1 ? 3.6 : 2.6}" stroke="${GOLD_D}" stroke-width=".8"/><circle cy="${i === 1 ? 4.4 : 3.4}" r="1.1" fill="#D6246E" ${OUT(.7)}/><path d="M-1.2 ${i === 1 ? 5.4 : 4.4}L1.2 ${i === 1 ? 5.4 : 4.4}L1.6 ${i === 1 ? 8.2 : 6.8}H-1.6Z" fill="#F28C28" ${OUT(.7)}/>`, `animation-duration:${1.5 + i * .2}s;animation-delay:${-i * .4}s`)}</g>`).join("")}`; }},
    // Día de los Muertos: a string of papel picado, cut-paper flags in every colour, fluttering
    {id: "set-papelpicado", name: "Papel Picado Garland", def: "#E0367A", anim: true, icon: [-8, .85], art: hw => {
      const n = Math.max(5, Math.round(hw / 4)), pts = along(hw, -3, 4.2, n, .84), cols = [null, "#FF9A2E", "#3CC8DC", "#FFD23F", "#B07ADB", "#5CD68F"];
      const w = 3.1, h = 8, hole = (x, y, r) => `M${f(x - r)} ${f(y)}a${r} ${r} 0 1 0 ${f(2 * r)} 0a${r} ${r} 0 1 0 ${f(-2 * r)} 0Z`;
      let d = `M${-w} 0H${w}V${h}`; for (let i = 0; i < 4; i++) d += `L${f(w - (i + .5) * w / 2)} ${f(h - 1.1)}L${f(w - (i + 1) * w / 2)} ${h}`;
      d += `ZM0 2L1.5 3.9L0 5.8L-1.5 3.9Z${hole(-1.9, 1.6, .5)}${hole(1.9, 1.6, .5)}`;
      return `${pts.map(([x, y], i) => `<g transform="translate(${x} ${f(+y + .2)})">${A("swing", `<path d="${d}" ${cols[i % 6] ? `fill="${cols[i % 6]}"` : WF} fill-rule="evenodd" ${OUT(.8)}/><path d="M${-w + .6} .8V${h - 1.4}" stroke="#fff" stroke-opacity=".35" stroke-width=".7" stroke-linecap="round"/>`, `animation-duration:${f(1.3 + (i % 3) * .25)}s;animation-delay:${f(-i * .35)}s`)}</g>`).join("")}${line2(arcP(hw, -2.6, 4.2, .98), .7, "#F4E9D4")}`; }},
    // Holi: a scarf tie-dyed in every colour, dotted like bandhani, knotted at the side
    {id: "set-rangscarf", name: "Bandhani Scarf", def: "#FF4FA0", icon: [-8, .8], art: hw => {
      const B = bandD(hw, -4.6, 3, 2.6, 3.2), k = f(Math.min(hw * .5, 10)), ky = +ny(hw, -1, 3.1, +k);
      const T1 = `M${f(k - 1.6)} ${f(ky + .8)}Q${f(k - 3.6)} ${f(ky + 7)} ${f(k - 2.2)} ${f(ky + 12.4)}L${f(k + 1.6)} ${f(ky + 12)}Q${f(k + .4)} ${f(ky + 6.6)} ${f(k + 1.6)} ${f(ky + 1.4)}Z`, T2 = `M${f(+k + 1)} ${f(ky + .6)}Q${f(+k + 4.8)} ${f(ky + 5)} ${f(+k + 6)} ${f(ky + 9.8)}L${f(+k + 9.2)} ${f(ky + 8.4)}Q${f(+k + 6.6)} ${f(ky + 3.6)} ${f(+k + 2.6)} ${f(ky - .8)}Z`;
      let dots = ""; for (let y = -6; y < ky + 14; y += 2.6) for (let x = -hw - 4 + (Math.round(y / 2.6) % 2) * 1.3; x < +k + 11; x += 2.6) dots += `<circle cx="${f(x)}" cy="${f(y)}" r=".42" fill="#fff" opacity=".85"/>`;
      return `<defs><linearGradient id="cpsFesBan" gradientUnits="userSpaceOnUse" x1="${f(-hw)}" y1="0" x2="${f(hw)}" y2="0"><stop offset="0" style="stop-color:var(--cp-wear,#FF4FA0)"/><stop offset=".3" stop-color="#FFD23F"/><stop offset=".55" stop-color="#3CCB7F"/><stop offset=".8" stop-color="#3FB8FF"/><stop offset="1" stop-color="#9B5CFF"/></linearGradient><clipPath id="cpsFesBanC"><path d="${B}"/><path d="${T1}"/><path d="${T2}"/></clipPath></defs>
        <path d="${T1}" fill="url(#cpsFesBan)" ${OUT(1.6)}/><path d="${T2}" fill="url(#cpsFesBan)" ${OUT(1.6)}/><path d="${B}" fill="url(#cpsFesBan)" ${OUT(2.2)}/><g clip-path="url(#cpsFesBanC)">${dots}</g><path d="${B}" fill="none" ${OUT(2.2)}/>
        <path d="M${f(-hw + 3)} -1.6Q0 4 ${f(hw - 3)} -1.6" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.1" stroke-linecap="round"/><ellipse cx="${k}" cy="${f(ky + .4)}" rx="3" ry="2.6" fill="url(#cpsFesBan)" ${OUT(1.6)}/><path d="M${f(k - 1.4)} ${f(ky - .4)}q1 -1 2.4 -.6" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width=".8" stroke-linecap="round"/>`; }},
    // Ramadan: a little fanous on a gold chain, its coloured glass glowing
    {id: "set-fanouspendant", name: "Fanous Pendant", def: "#F5C542", anim: true, icon: [-12, .85], art: hw => {
      const lant = `${A("glow", `<ellipse cx="0" cy="10.8" rx="6.6" ry="6.4" fill="#FFD27A" opacity=".5"/>`, "animation-duration:2.4s")}<circle cy="1.4" r="1.1" fill="none" stroke="${INK}" stroke-width="2"/><circle cy="1.4" r="1.1" fill="none" stroke="${GOLD}" stroke-width=".8"/>
        <path d="M-3.6 5.4Q-3.4 2.4 0 2.2Q3.4 2.4 3.6 5.4Z" ${WF} ${OUT(1.1)}/><rect x="-4.6" y="5.2" width="9.2" height="1.5" rx=".6" ${WF} ${OUT(1)}/>
        <path d="M-3.8 6.7H3.8L4.6 10.6L3.4 14.6H-3.4L-4.6 10.6Z" fill="#FFC56B" ${OUT(1.2)}/><path d="M-3.8 6.7H-1.3L-1.6 14.6H-3.4L-4.6 10.6Z" fill="#2FB5C9" opacity=".75"/><path d="M1.3 6.7H3.8L4.6 10.6L3.4 14.6H1.6Z" fill="#E0365A" opacity=".7"/><path d="M-1.3 6.7L-1.6 14.6M1.3 6.7L1.6 14.6M-4.6 10.6H4.6" ${WS("#F5C542")} stroke-width=".7"/><path d="M-3.8 6.7H3.8L4.6 10.6L3.4 14.6H-3.4L-4.6 10.6Z" fill="none" ${OUT(1.2)}/>
        <path d="M-3.4 14.6H3.4L0 18.2Z" ${WF} ${OUT(1)}/><circle cy="18.9" r=".8" ${WF} ${OUT(.6)}/><path d="M-.4 8.4V12.6" stroke="#fff" stroke-opacity=".7" stroke-width=".8" stroke-linecap="round"/>`;
      return `${line2(arcP(hw, -1.6, 5, .84), .9, GOLD)}<path d="${arcP(hw, -1.6, 5, .84)}" fill="none" stroke="${GOLD_D}" stroke-width=".9" stroke-dasharray=".7 .7"/><g transform="translate(0 ${ny(hw, -1.6, 5, 0)}) scale(.86)">${A("swing", lant, "animation-duration:2s")}</g>`; }},
    // Mid-Autumn: a white rabbit lantern on a red cord, lit from inside
    {id: "set-rabbitlantern", name: "Rabbit Lantern", def: "#FFFFFF", anim: true, icon: [-12, .85], art: hw => {
      const lant = `<path d="M0 0V4" stroke="#D9412F" stroke-width=".9"/>${A("glow", `<ellipse cx="0" cy="8.8" rx="8.4" ry="6.4" fill="#FFD27A" opacity=".5"/>`, "animation-duration:2.6s")}
        <ellipse cx="-6" cy="1.6" rx="1.2" ry="3.2" transform="rotate(-18 -6 1.6)" ${WF} ${OUT(1)}/><ellipse cx="-3.8" cy="1.4" rx="1.2" ry="3.2" transform="rotate(12 -3.8 1.4)" ${WF} ${OUT(1)}/><ellipse cx="-3.8" cy="1.6" rx=".45" ry="2" transform="rotate(12 -3.8 1.6)" fill="#FFB3C1"/>
        <circle cx="7" cy="7.6" r="1.7" ${WF} ${OUT(1)}/><ellipse cx="0" cy="8.8" rx="6.8" ry="4.6" ${WF} ${OUT(1.5)}/><path d="M-3 4.6Q-4 8.8 -3 13M0 4.2V13.4M3 4.6Q4 8.8 3 13" fill="none" stroke="#F2C9CF" stroke-width=".7"/><path d="M-1.6 9.6q1.8 -2 3.6 0q1.4 1.4 2.6 0" fill="none" stroke="#D9412F" stroke-width=".8" stroke-linecap="round"/>
        <circle cx="-5.4" cy="6.6" r="3.1" ${WF} ${OUT(1.3)}/><circle cx="-6.3" cy="6.3" r=".7" fill="#D9412F"/><circle cx="-7.9" cy="7.4" r=".45" fill="#FF9AB0"/><path d="M-3.4 5Q-2.4 4.4 -1.4 4.8" fill="none" stroke="#fff" stroke-width=".7" stroke-linecap="round"/>
        <path d="M0 13.4V15" stroke="#D9412F" stroke-width=".9"/><path d="M-1.2 15L-1.6 19.4M0 15V19.8M1.2 15L1.6 19.4" stroke="#D9412F" stroke-width="1" stroke-linecap="round"/><circle cy="15" r=".9" fill="${GOLD}"/>`;
      return `${line2(arcP(hw, -1.6, 5, .84), 1, "#D9412F")}<g transform="translate(0 ${ny(hw, -1.6, 5, 0)}) scale(.9)">${A("swing", lant, "animation-duration:2.2s")}</g>`; }},
    // Campfire: a red buffalo-check flannel collar, two buttons down the placket
    {id: "set-flannelcollar", name: "Flannel Shirt Collar", def: "#C8322F", icon: [-10, .85], art: hw => {
      const c = f(Math.min(hw * .46, 10.4)), bk = bandD(hw, -4.8, 2.6, -1.2, 3);
      const L = `M${f(-c - 1.4)} -4Q${f(-c * .4)} .8 -.4 2.8L-3.2 10.2L${f(-c - 3.2)} 3.2Z`, R = `M${f(+c + 1.4)} -4Q${f(c * .4)} .8 .4 2.8L3.2 10.2L${f(+c + 3.2)} 3.2Z`, P = "M-1.9 4H1.9V18.4H-1.9Z";
      let chk = ""; for (let x = -hw - 6; x < hw + 6; x += 6) chk += `<rect x="${f(x)}" y="-8" width="3" height="30" fill="#1E1B26" opacity=".45"/>`; for (let y = -8; y < 22; y += 6) chk += `<rect x="${f(-hw - 6)}" y="${y}" width="${f(2 * hw + 12)}" height="3" fill="#1E1B26" opacity=".45"/>`;
      return `<clipPath id="cpsFesChk"><path d="${bk}"/><path d="${P}"/><path d="${L}"/><path d="${R}"/></clipPath><path d="${bk}" ${WF}/><path d="${P}" ${WF}/><path d="${L}" ${WF}/><path d="${R}" ${WF}/><g clip-path="url(#cpsFesChk)">${chk}</g>
        <path d="${bk}" fill="none" ${OUT(2)}/><path d="${P}" fill="none" ${OUT(1.4)}/>${[8.6, 14.4].map(y => `<circle cx="0" cy="${y}" r="1.1" fill="#F4E9D4" ${OUT(.7)}/>`).join("")}<path d="${L}" fill="none" ${OUT(1.8)}/><path d="${R}" fill="none" ${OUT(1.8)}/>
        <path d="M${f(-c + 1)} -1.6Q${f(-c * .4)} 1.4 -2 3.2M${f(c - 1)} -1.6Q${f(c * .4)} 1.4 2 3.2" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width=".8" stroke-linecap="round"/>`; }},
    // Night Train: the uniform's stand-up collar in navy and gold braid, a white shirt and a burgundy bow at the front
    {id: "set-uniformcollar", name: "Conductor's Collar", def: "#24305E", icon: [-10, .85], art: hw => {
      const pin = s => `<g transform="translate(${f(s * hw * .6)} ${f(+ny(hw, -.8, 3.1, hw * .6))})"><path d="M-1 0Q-3.4 -1.4 -4.4 -.6Q-3.4 .6 -1 .6Z" fill="${GOLD}" ${OUT(.5)}/><path d="M1 0Q3.4 -1.4 4.4 -.6Q3.4 .6 1 .6Z" fill="${GOLD}" ${OUT(.5)}/><circle r="1.3" fill="${GOLD}" ${OUT(.6)}/><circle r=".45" fill="${GOLD_D}"/></g>`;
      return `${band(hw, -4.6, 3, 2.6, 3.2, WF, 2.2)}<path d="${arcP(hw, -3, 3, .95)}" fill="none" stroke="${GOLD}" stroke-width="1.1"/><path d="${arcP(hw, 1.2, 3.2, .95)}" fill="none" stroke="${GOLD}" stroke-width=".7" stroke-dasharray="1 .7"/>${pin(-1)}${pin(1)}
        <path d="M-3.6 1.4Q0 3.4 3.6 1.4L0 8.4Z" fill="#fff" ${OUT(1.3)}/><path d="M0 3.6L-3.6 2Q-4.2 4 -3.6 5.6ZM0 3.6L3.6 2Q4.2 4 3.6 5.6Z" fill="#7A1F2B" ${OUT(1)}/><rect x="-1.1" y="2.6" width="2.2" height="2" rx=".7" fill="#7A1F2B" ${OUT(.8)}/>`; }}
  ];

  /* ================= Chest ================= */
  const chest = [
    // Hanukkah: a sufganiyah, the pale ring round its middle, sugar on top and jam peeking out
    {id: "set-sufganiyah", name: "Sufganiyah", at: "pin", def: "#D98B3A", box: [-8.8, -7.8, 8.8, 8.2], art: () =>
      `<ellipse cx="0" cy="1" rx="8.2" ry="6.6" ${WF} ${OUT(1.6)}/><path d="M-7.8 3.2Q0 6.6 7.8 3.2" fill="none" stroke="#FBE3B8" stroke-width="1.8"/><path d="M-6.4 5.2Q0 8.6 6.4 5.2" fill="none" stroke="${INK}" stroke-opacity=".15" stroke-width="1.2" stroke-linecap="round"/>
      <path d="M-7.4 -1.2Q-6.2 -5.4 0 -5.6Q6.2 -5.4 7.4 -1.2Q5.2 -.2 3.8 -1.2Q2 0 0 -.8Q-2 0 -3.8 -1Q-5.4 0 -7.4 -1.2Z" fill="#FFFDF8"/><circle cx="-5" cy=".8" r=".45" fill="#fff"/><circle cx="4.4" cy="1.4" r=".4" fill="#fff"/><circle cx="-1.4" cy="2" r=".4" fill="#fff"/><circle cx="6.2" cy=".2" r=".35" fill="#fff"/>
      <path d="M-2.6 -4.2Q-2.4 -6.8 0 -7Q2.6 -6.8 2.6 -4.2Q2 -2.6 1.2 -3.2Q.8 -1.6 0 -2.4Q-1 -3.2 -2.6 -4.2Z" fill="#D62C4A" ${OUT(.9)}/><circle cx="-.9" cy="-5.4" r=".6" fill="#fff" opacity=".85"/>`},
    // Diwali: a rangoli in teal, saffron and magenta, dotted round the edge
    {id: "set-rangolipin", name: "Rangoli Medallion", at: "pin", def: "#D6246E", box: [-9.4, -9.4, 9.4, 9.4], art: () => {
      const pet = (n, r, rx, ry, fill, rot, sw) => Array.from({length: n}, (_, i) => `<ellipse cx="0" cy="${-r}" rx="${rx}" ry="${ry}" transform="rotate(${rot + i * 360 / n})" ${fill} ${OUT(sw)}/>`).join("");
      return `${Array.from({length: 8}, (_, i) => { const a = i * Math.PI / 4; return `<circle cx="${f(8.6 * Math.cos(a))}" cy="${f(8.6 * Math.sin(a))}" r=".75" fill="#FFD23F" ${OUT(.5)}/>`; }).join("")}${pet(8, 5.4, 1.9, 2.8, `fill="#1FA3A3"`, 22.5, 1)}${pet(8, 4, 1.7, 2.4, `fill="#F28C28"`, 0, .9)}
        <circle r="3.4" ${WF} ${OUT(1.1)}/>${Array.from({length: 8}, (_, i) => { const a = i * Math.PI / 4 + .39; return `<circle cx="${f(2.4 * Math.cos(a))}" cy="${f(2.4 * Math.sin(a))}" r=".35" fill="#fff"/>`; }).join("")}<circle r="1.4" fill="#FFD23F" ${OUT(.6)}/><path d="M-2.2 -1.4q.6 -1 1.6 -1.2" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width=".6" stroke-linecap="round"/>`; }},
    // Día de los Muertos: a monarch butterfly, gently opening and closing its wings
    {id: "set-monarchpin", name: "Monarch Butterfly", at: "pin", def: "#F28C1E", anim: true, box: [-10.4, -9.6, 10.4, 8.4], art: () => {
      const W = `<path d="M.5 -.6Q2.6 -8.6 9.4 -7.6Q11.4 -3.6 7.8 -.4Q4.4 1 .5 -.6Z" ${WF} stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><path d="M.6 .3Q6.4 .2 7.4 3.6Q7 7.6 3 7Q.8 5 .6 .3Z" ${WF} stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M1 -1L7.6 -6.2M1.4 -.7L8.6 -3.4M1.2 .8L5.6 5.8M1.2 .6L6.6 2.8" stroke="${INK}" stroke-width=".55" opacity=".85"/>${[[8.6, -7.4], [9.9, -5.4], [9.6, -3], [7.4, 4], [5.6, 6.6], [3.4, 7]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".4" fill="#fff"/>`).join("")}`;
      return `<g transform="rotate(-10)">${A("flap", `${W}<g transform="scale(-1 1)">${W}</g>`, "animation-duration:1.8s")}<ellipse cx="0" cy=".8" rx="1" ry="4.8" fill="${INK}"/><circle cx="0" cy="-4.4" r="1.2" fill="${INK}"/><path d="M-.3 -5.2Q-1.4 -8 -2.8 -8.6M.3 -5.2Q1.4 -8 2.8 -8.6" fill="none" stroke="${INK}" stroke-width=".6" stroke-linecap="round"/><circle cx="-2.8" cy="-8.6" r=".55" fill="${INK}"/><circle cx="2.8" cy="-8.6" r=".55" fill="${INK}"/></g>`; }},
    // Holi: a brass thali heaped with gulal in five colours
    {id: "set-gulalthali", name: "Gulal Thali", at: "pin", def: "#E8B54A", box: [-10, -6.6, 10, 8.4], art: () => {
      const heap = (x, y, w, h, c) => `<path d="M${f(x - w)} ${y}Q${f(x - w * .7)} ${f(y - h)} ${x} ${f(y - h)}Q${f(x + w * .7)} ${f(y - h)} ${f(x + w)} ${y}Z" fill="${c}" ${OUT(1)}/><path d="M${f(x - w * .45)} ${f(y - h * .7)}q${f(w * .2)} ${f(-h * .2)} ${f(w * .45)} ${f(-h * .25)}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width=".7" stroke-linecap="round"/>`;
      return `<ellipse cx="0" cy="4" rx="9.6" ry="4" ${WF} ${OUT(1.5)}/><ellipse cx="0" cy="3.6" rx="7.8" ry="2.8" fill="${BRASS_D}" opacity=".35"/>${heap(-3, 3.2, 3, 4.6, "#3FB8FF")}${heap(3.2, 3.2, 3, 4.4, "#9B5CFF")}${heap(-5.4, 4.8, 3, 4, "#FF4FA0")}${heap(0, 5, 3.2, 5.6, "#FFD23F")}${heap(5.4, 4.8, 3, 4, "#3CCB7F")}
        <path d="M-8.6 5.6Q0 9.4 8.6 5.6" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width=".8" stroke-linecap="round"/>${[[-7.6, -2, "#FF4FA0"], [7, -3, "#3FB8FF"], [-1.6, -4.4, "#3CCB7F"], [3.4, -5.6, "#FFD23F"]].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r=".6" fill="${c}"/>`).join("")}`; }},
    // Ramadan: a brass dallah, its long spout steaming
    {id: "set-dallahpin", name: "Dallah Pin", at: "pin", def: "#D4A04A", anim: true, box: [-10.6, -11, 8, 8.6], art: () => {
      const wisp = `<path d="M0 0q-1 -1.4 0 -2.8q1 -1.4 0 -2.8" fill="none" stroke="#C9D3E6" stroke-width="1" stroke-linecap="round"/>`;
      return `<g transform="translate(-9.2 -8.6)">${A("rise", wisp, "animation-duration:2.2s")}</g><g transform="translate(-7.6 -9.6)">${A("rise", wisp, "animation-duration:2.2s;animation-delay:-1.1s")}</g>
        <path d="M-3.4 -.2Q-6.6 -1.2 -8.8 -6.6Q-9.4 -7.8 -10.2 -7Q-8.4 -2.4 -5.6 2Z" ${WF} ${OUT(1.2)}/>${line2("M2.6 -3.4Q7.6 -3.6 7.2 1.6Q7 4.2 5 5.4", .9, WS("#D4A04A"))}
        <path d="M-4.4 7Q-6.4 7 -6 3.6Q-5.4 .2 -2.6 -.6Q-1.8 -2.6 -2.2 -4H2.2Q1.8 -2.6 2.6 -.6Q5.4 .2 6 3.6Q6.4 7 4.4 7Z" ${WF} ${OUT(1.4)}/><rect x="-4.8" y="6.6" width="9.6" height="1.7" rx=".7" ${WF} ${OUT(1.1)}/>
        <path d="M-5.2 3.4Q0 5 5.2 3.4" fill="none" stroke="${BRASS_D}" stroke-width=".8"/><path d="M-4.6 4.8Q0 6.2 4.6 4.8" fill="none" stroke="${BRASS_D}" stroke-width=".5" stroke-dasharray=".5 .8"/><path d="M-3.6 1.6Q-3 .2 -1.6 -.2" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width=".8" stroke-linecap="round"/>
        <path d="M-3.2 -4Q-2.8 -7.2 0 -7.6Q2.8 -7.2 3.2 -4Z" ${WF} ${OUT(1.2)}/><path d="M-.9 -7.4L0 -10.4L.9 -7.4Z" ${WF} ${OUT(.9)}/><circle cy="-10.6" r=".7" ${WF} ${OUT(.6)}/>`; }},
    // Mid-Autumn: a mooncake with a scalloped edge and a flower pressed into its top
    {id: "set-mooncake", name: "Mooncake", at: "pin", def: "#D69A4A", art: () =>
      `<path d="${scal(7.4, 12, 1.26)}" ${WF} ${OUT(1.6)}/><path d="${scal(7.4, 12, 1.26)}" fill="#7A4420" opacity=".18"/><circle r="5.6" ${WF} ${OUT(1)}/><circle cx="-.6" cy="-.6" r="5" fill="#fff" opacity=".1"/>
      ${[0, 90, 180, 270].map(a => `<ellipse cx="0" cy="-2.5" rx="1.3" ry="2.1" transform="rotate(${a + 45})" fill="none" stroke="#A86A2A" stroke-width=".8"/>`).join("")}<circle r="1.1" fill="none" stroke="#A86A2A" stroke-width=".8"/>${Array.from({length: 12}, (_, i) => { const a = i * Math.PI / 6; return `<circle cx="${f(4.5 * Math.cos(a))}" cy="${f(4.5 * Math.sin(a))}" r=".35" fill="#A86A2A"/>`; }).join("")}
      <path d="M-5.6 -3.4q1.4 -2.6 4 -3" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1" stroke-linecap="round"/>`},
    // Campfire: a marshmallow on a stick, toasted golden on one side, still steaming
    {id: "set-toastymallow", name: "Toasted Marshmallow", at: "pin", def: "#E0A050", anim: true, box: [-8.4, -8.4, 8.4, 10.6], art: () => {
      const M = "M-4.4 -9.6Q-4.6 -11.2 0 -11.2Q4.6 -11.2 4.4 -9.6V-1.6Q4.6 .2 0 .2Q-4.6 .2 -4.4 -1.6Z";
      return `<g transform="translate(.8 3.4) scale(.82) rotate(34)">${line2("M0 -1V12.4", 1.4, "#8A5A36")}<path d="M-.4 4L-2.4 2.6" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/><path d="M-.4 4L-2.4 2.6" stroke="#8A5A36" stroke-width=".8" stroke-linecap="round"/>
        <clipPath id="cpsFesMal"><path d="${M}"/></clipPath><path d="${M}" fill="#FFFDF8"/><g clip-path="url(#cpsFesMal)"><path d="M.6 -12Q-1.6 -6 1.2 1H6V-12Z" ${WF}/><path d="M1.8 -12Q.6 -6 2.6 1H6V-12Z" fill="#7A4420" opacity=".25"/><path d="M2.8 -9.6l1.2 .8M3 -4.6l1 .6" stroke="#5A3018" stroke-width=".7" stroke-linecap="round"/></g><path d="${M}" fill="none" ${OUT(1.4)}/><path d="M-4.4 -9.6Q0 -7.8 4.4 -9.6" fill="none" stroke="${INK}" stroke-opacity=".3" stroke-width=".8"/><path d="M-2.8 -7.4V-2.6" stroke="#fff" stroke-width="1" stroke-linecap="round"/>
        <g transform="translate(-1 -12.4)">${A("rise", `<path d="M0 0q-.9 -1.2 0 -2.4q.9 -1.2 0 -2.4" fill="none" stroke="#C9D3E6" stroke-width=".9" stroke-linecap="round"/>`, "animation-duration:2.4s")}</g><g transform="translate(1.8 -12.6)">${A("rise", `<path d="M0 0q-.9 -1.2 0 -2.4q.9 -1.2 0 -2.4" fill="none" stroke="#C9D3E6" stroke-width=".9" stroke-linecap="round"/>`, "animation-duration:2.4s;animation-delay:-1.2s")}</g></g>`; }},
    // Night Train: a little steam engine in enamel, headlamp lit and smoke puffing from its chimney
    {id: "set-locopin", name: "Night Express Pin", at: "pin", def: "#1F5A3A", anim: true, box: [-11.6, -13, 10, 8.8], art: () => {
      const wheel = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#C21837" ${OUT(1.1)}/><path d="M${f(x - r * .7)} ${y}H${f(x + r * .7)}M${x} ${f(y - r * .7)}V${f(y + r * .7)}" stroke="#7A1F2B" stroke-width=".6"/><circle cx="${x}" cy="${y}" r=".8" fill="${GOLD}"/>`;
      const puff = (x, y, r, d) => `<g transform="translate(${x} ${y})">${A("rise", `<circle r="${r}" fill="#E6E9F2" ${OUT(.8)}/>`, `animation-duration:2.6s;animation-delay:${d}s`)}</g>`;
      return `${puff(-6.4, -10.6, 1.8, 0)}${puff(-4.4, -12, 1.3, -1.3)}<path d="M-9.4 3.2H9.6V5H-9.4Z" fill="#2B2233" ${OUT(.8)}/><path d="M-9.6 3.6L-11.4 7.4H-7V3.6Z" fill="#3A3450" ${OUT(1)}/>
        <path d="M-7.4 -2.4V-6.4H-8.6V-7.8H-4.6V-6.4H-5.8V-2.4Z" fill="#2B2233" ${OUT(1)}/><path d="M-8.6 -2.6H2.2V3.6H-8.6Q-10 3.6 -10 .5Q-10 -2.6 -8.6 -2.6Z" ${WF} ${OUT(1.4)}/><path d="M-6 -2.6V3.6M-2.4 -2.6V3.6" stroke="${GOLD}" stroke-width=".8"/><path d="M-3 -2.6Q-3 -5 -1 -5Q1 -5 1 -2.6Z" fill="${GOLD}" ${OUT(.9)}/><path d="M-8.4 -1.2H1" stroke="#fff" stroke-opacity=".3" stroke-width=".9" stroke-linecap="round"/>
        <rect x="2" y="-7.4" width="7.2" height="11" rx=".8" fill="#7A1F2B" ${OUT(1.4)}/><rect x="3.6" y="-5.6" width="3.8" height="3.4" rx=".6" fill="#FFD27A" ${OUT(.7)}/><rect x="1.2" y="-8.8" width="8.8" height="1.9" rx=".8" fill="#2B2233" ${OUT(.9)}/>
        ${A("glow", `<circle cx="-10.2" cy="-.6" r="2.8" fill="#FFE07A" opacity=".55"/>`, "animation-duration:2.2s")}<circle cx="-10.2" cy="-.6" r="1.2" fill="#FFF3B0" ${OUT(.8)}/>${wheel(-5.4, 5.6, 2.6)}${wheel(.4, 5.6, 2.6)}${wheel(6.4, 6.2, 2)}`; }}
  ];
  return {head, face, neck, chest};
});
