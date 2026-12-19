/* ===== module: 98-comp-sets-seasons.js ===== */
/* Signature Sets made to match the spring, summer, autumn, arctic, sakura, forest, ocean, sunset themes (skins). Drawn with the shared kit (COMP_SET_KIT in 98-comp-sets.js),
   on the same anchors as every other set piece. */
COMP_SETS.push(
  {id: "tulipfield", name: "Tulip Time", theme: "Seasons & Skies", skins: ["spring"], blurb: "A headband sprouting tulips (a butterfly has stopped by), tulip-shaped frames, a butterfly bow tie and a ladybird out for a stroll.", pieces: ["set-tulipband", "set-tulipframes", "set-butterflybow", "set-ladybirdpin"]},
  {id: "beachday", name: "Beach Day", theme: "Seasons & Skies", skins: ["summer"], blurb: "A striped beach umbrella for a hat, beach-ball shades, a swim ring round the neck and an ice pop that won't stop dripping.", pieces: ["set-beachbrella", "set-beachballshades", "set-swimring", "set-icepop"]},
  {id: "maplelane", name: "Maple Lane", theme: "Seasons & Skies", skins: ["autumn"], blurb: "A rust beret with maple leaves tucked in, lenses cut like maple leaves, a chunky knit scarf and a mug of hot cider, still steaming.", pieces: ["set-mapleberet", "set-maplelenses", "set-knitscarf", "set-cidermug"]},
  {id: "polaraurora", name: "Aurora Expedition", theme: "Seasons & Skies", skins: ["arctic"], blurb: "A fur-lined trapper with the northern lights across it, mirrored glacier glasses, a quilted parka collar and a lantern glowing aurora green.", pieces: ["set-auroratrapper", "set-glacierspecs", "set-parkacollar", "set-polarlantern"]},
  {id: "hanami", name: "Hanami", theme: "Seasons & Skies", skins: ["sakura"], blurb: "A sprig of cherry blossom that lets its petals fall, blossom-trimmed frames, a garland of sakura and a skewer of hanami dango.", pieces: ["set-sakurasprig", "set-blossomframes", "set-blossomgarland", "set-dangopin"]},
  {id: "evergreen", name: "Evergreen Trail", theme: "Seasons & Skies", skins: ["forest"], blurb: "A peaked ranger hat with a pine sprig, wood-rimmed lenses with a misty treeline in them, a flannel bandana and a trailblazer patch.", pieces: ["set-campaignhat", "set-treelinelenses", "set-flannelbandana", "set-trailpatch"]},
  {id: "seaside", name: "Seaside Sailor", theme: "Seasons & Skies", skins: ["ocean"], blurb: "A white sailor's cap, rope-rimmed shades, a striped sailor collar with its knot and a little lighthouse that keeps its lamp lit.", pieces: ["set-sailorcap", "set-ropeshades", "set-sailorcollar", "set-lighthousepin"]},
  {id: "sunsetbeach", name: "Sunset Beachcomber", theme: "Seasons & Skies", skins: ["sunset"], blurb: "A floppy straw sun hat with a coral ribbon, shades with the sunset in them, a puka shell strand with a cowrie and a sandy starfish.", pieces: ["set-goldensunhat", "set-sunsetshades", "set-pukastrand", "set-starfishpin"]}
);
COMP_SET_PARTS.push((K, T) => {
  const {OUT, INK} = K, {f, WF, WS, GOLD, GOLD_D, GOLD_L, SILVER, SILVER_D, BRASS, BRASS_D, A, line2, ny, along, band, bandD, arcP, star, spark, pair, bridge, temples, shine, rr, gem, pearl, heart, gear, tartan, puffs, bolt, feath, bell} = T;
  // small motifs of this batch
  // a five-petal cherry blossom (each petal notched at the tip), r its radius
  const blossom = (x, y, r, fill, core) => { let p = ""; for (let i = 0; i < 5; i++) p += `<path transform="translate(${f(x)} ${f(y)}) rotate(${i * 72 + 18})" d="M0 0C${f(-r * .62)} ${f(-r * .2)} ${f(-r * .7)} ${f(-r * .98)} ${f(-r * .2)} ${f(-r * 1.04)}L0 ${f(-r * .8)}L${f(r * .2)} ${f(-r * 1.04)}C${f(r * .7)} ${f(-r * .98)} ${f(r * .62)} ${f(-r * .2)} 0 0Z" ${fill} ${OUT(f(Math.max(.6, r * .26)))}/>`;
    return p + `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * .3)}" fill="${core || "#E8577F"}"/>${[0, 1, 2, 3, 4].map(i => { const a = (i * 72 - 90 + 18) * Math.PI / 180; return `<circle cx="${f(x + r * .5 * Math.cos(a))}" cy="${f(y + r * .5 * Math.sin(a))}" r="${f(Math.max(.25, r * .1))}" fill="#E8577F"/>`; }).join("")}`; };
  // a maple leaf of radius s, turned a degrees
  const MP = [[0, -1], [.18, -.6], [.46, -.8], [.38, -.36], [.92, -.48], [.74, -.16], [.9, .04], [.42, .12], [.52, .4], [.12, .26], [0, .48]];
  const MPD = MP.concat(MP.slice(1, -1).reverse().map(([x, y]) => [-x, y])).map(([x, y], i) => (i ? "L" : "M") + x + " " + y).join("") + "Z";
  const maple = (x, y, s, a, fill, sw) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${a}) scale(${s})"><path d="M0 .3L.1 .95" stroke="${INK}" stroke-width="${f(2.2 / s)}" stroke-linecap="round"/><path d="${MPD}" fill="${fill}" stroke="${INK}" stroke-width="${f((sw || 1.2) / s)}" stroke-linejoin="round"/><path d="M0 .44V-.7M0 .12L.56 -.3M0 .12L-.56 -.3M0 .3L.1 .95" fill="none" stroke="${INK}" stroke-opacity=".35" stroke-width="${f(.6 / s)}" stroke-linecap="round"/></g>`;
  // a tulip head about 9.6 wide and 10 tall, centred on (0,0)
  const TUL = "M-4.6 -4.4L-2.2 -2L0 -5.6L2.2 -2L4.6 -4.4Q5.6 3 0 4.8Q-5.6 3 -4.6 -4.4Z";
  const tulip = (x, y, a, fill, s) => `<g transform="translate(${x} ${y}) rotate(${a})${s ? ` scale(${s})` : ""}"><path d="${TUL}" ${fill} ${OUT(f(1.6 / (s || 1)))}/><path d="M-2.2 -2Q-1.6 2.4 0 4.4M2.2 -2Q1.6 2.4 0 4.4" fill="none" stroke="${INK}" stroke-opacity=".25" stroke-width=".9"/><path d="M-3.4 -1.8Q-3.6 .8 -2.2 2.6" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1" stroke-linecap="round"/></g>`;
  const drop = (x, y, col, st) => `<g transform="translate(${f(x)} ${f(y)})">${A("drop", `<path d="M0 0q-1.1 1.7 0 2.6q1.1 -.9 0 -2.6Z" fill="${col}" stroke="${INK}" stroke-opacity=".5" stroke-width=".4"/>`, st)}</g>`;
  const petal = `<path d="M0 -1.5Q1.7 -1.3 1.5 .6Q.7 1.7 0 1.2Q-.7 1.7 -1.5 .6Q-1.7 -1.3 0 -1.5Z" fill="#FFC9DA" stroke="${INK}" stroke-opacity=".6" stroke-width=".5"/>`;

  /* ================= Head ================= */
  const HEAD = [
    // Spring: a green headband with three tulips on stems, a butterfly fluttering on the right one
    {id: "set-tulipband", name: "Tulip Headband", def: "#FF6FA0", anim: true, icon: [12, .85], art: () => {
      const wing = `<path d="M-.3 -.2Q-3.6 -4.6 -5.2 -2.6Q-6 0 -.3 .6Z" fill="#FFB347" ${OUT(.8)}/><path d="M-.3 .5Q-4.2 1 -3.6 3.4Q-2 4.2 -.3 1.2Z" fill="#FFD35A" ${OUT(.8)}/><circle cx="-3.4" cy="-1.8" r=".7" fill="#fff" opacity=".85"/>`;
      return `${line2("M-5.2 -1Q-7.2 -5.4 -9 -9.2M0 -1.4V-14M5.2 -1Q7.2 -5.4 9 -9.2", 1.5, "#5BAE4E")}
        <path d="M-1.4 -1.6Q-7.6 -4.6 -10.6 -8.6Q-4.4 -7.6 -.6 -2.4Z" fill="#7CC36E" ${OUT(1.1)}/><path d="M1.4 -1.6Q7.6 -4.6 10.6 -8.6Q4.4 -7.6 .6 -2.4Z" fill="#7CC36E" ${OUT(1.1)}/>
        ${tulip(-10.2, -13.8, -16, `fill="#FFD35A"`, 1.24)}${tulip(10.2, -13.8, 16, `fill="#B48CF0"`, 1.24)}${tulip(0, -19.4, 0, WF, 1.3)}
        <path d="M-15.6 -1.6Q0 -4.6 15.6 -1.6V2.6Q0 -.4 -15.6 2.6Z" fill="#6DBE5A" ${OUT(1.8)}/><path d="M-12.6 .2Q0 -2.2 12.6 .2" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.1" stroke-linecap="round"/>
        <g transform="translate(16.4 -20.4) rotate(18)">${A("flap", `${wing}<g transform="scale(-1 1)">${wing}</g>`, "transform-origin:50% 50%;animation-duration:.45s")}<ellipse cx="0" cy=".6" rx=".8" ry="2.4" fill="#3A3450"/><path d="M-.3 -1.6Q-1 -3.4 -1.9 -3.8M.3 -1.6Q1 -3.4 1.9 -3.8" fill="none" stroke="${INK}" stroke-width=".6" stroke-linecap="round"/></g>`; }},
    // Summer: a little striped beach umbrella on a sunny headband
    {id: "set-beachbrella", name: "Beach Umbrella Hat", def: "#FF5A5F", icon: [14, .78], art: () => {
      const C = "M-17 -13Q-16.4 -26.4 0 -27.4Q16.4 -26.4 17 -13Q14.2 -10.6 11.3 -13Q8.5 -10.6 5.7 -13Q2.8 -10.6 0 -13Q-2.8 -10.6 -5.7 -13Q-8.5 -10.6 -11.3 -13Q-14.2 -10.6 -17 -13Z";
      const k = (27.4 - 8) / (27.4 - 13), wedge = (a, b) => `<path d="M0 -27.4L${f(a * k)} -8L${f(b * k)} -8Z" ${WF}/>`;
      return `${line2("M0 -1.6V-9.2", 1.4, "#F4E9D4")}<g transform="translate(0 3.4)"><clipPath id="cpsSeaUmb"><path d="${C}"/></clipPath><path d="${C}" fill="#FFFDF8"/><g clip-path="url(#cpsSeaUmb)">${wedge(-22, -11.3)}${wedge(-5.7, 0)}${wedge(5.7, 11.3)}<path d="M-17 -13Q-14.2 -10.6 -11.3 -13Q-8.5 -10.6 -5.7 -13Q-2.8 -10.6 0 -13Q2.8 -10.6 5.7 -13Q8.5 -10.6 11.3 -13Q14.2 -10.6 17 -13" fill="none" stroke="${INK}" stroke-opacity=".14" stroke-width="2.4"/></g>
        ${[-11.3, -5.7, 0, 5.7, 11.3].map(x => `<path d="M0 -27.2L${x} -13" stroke="${INK}" stroke-opacity=".28" stroke-width=".8"/>`).join("")}<path d="${C}" fill="none" ${OUT(2.2)}/><path d="M-12.4 -17.4Q-10.6 -23.4 -4.4 -25.4" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.4" stroke-linecap="round"/><circle cx="0" cy="-28.4" r="1.5" ${WF} ${OUT(1)}/></g>
        <path d="M-15.6 -1.6Q0 -4.6 15.6 -1.6V2.6Q0 -.4 -15.6 2.6Z" fill="#FFD35A" ${OUT(1.8)}/><path d="M-12.6 .2Q0 -2.2 12.6 .2" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.1" stroke-linecap="round"/>${[-9, -3, 3, 9].map(x => `<circle cx="${x}" cy="${f(.6 + .006 * x * x)}" r=".8" fill="#FF9A3C"/>`).join("")}`; }},
    // Autumn: a rust beret worn at a tilt, maple leaves tucked into it
    {id: "set-mapleberet", name: "Maple Leaf Beret", def: "#B84A2E", icon: [8, .85], art: () => {
      const B = "M-15.6 1Q-20.8 -4.6 -14 -10.6Q-5 -16.6 7 -14.8Q19.4 -12.6 19 -4.8Q18.4 .2 13.6 1.2Q0 -1 -15.6 1Z";
      return `<path d="${B}" ${WF} ${OUT(2.4)}/><path d="M-12 -8.8Q-4 -13.6 6 -12.8" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="2" stroke-linecap="round"/><path d="M-14.6 -3.4Q0 -6.4 16 -3.2" fill="none" stroke="${INK}" stroke-opacity=".18" stroke-width="1.4" stroke-linecap="round"/>
        <path d="M1.6 -15.4Q1.8 -17.8 3.6 -18.6" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M1.6 -15.4Q1.8 -17.8 3.6 -18.6" fill="none" ${WS("#B84A2E")} stroke-width="1.4" stroke-linecap="round"/>
        <path d="M-15 -.6Q0 -3.2 14.6 -.6L14.4 3Q0 .4 -14.8 3Z" ${WF} ${OUT(1.8)}/><path d="M-15 -.6Q0 -3.2 14.6 -.6L14.4 3Q0 .4 -14.8 3Z" fill="${INK}" opacity=".22"/>
        ${maple(15.8, -3.6, 4.4, 58, "#E5583A")}${maple(11.6, -8.6, 6.2, 24, "#F2A33A")}`; }},
    // Arctic: a navy trapper hat, fur-lined, the northern lights rippling across the crown
    {id: "set-auroratrapper", name: "Aurora Trapper", def: "#2E3F73", anim: true, icon: [8, .85], art: () => {
      const C = "M-15 .4C-16 -12 -8.4 -19.4 0 -19.4S16 -12 15 .4Z", fur = "#F3F5FA";
      const FL = "M-16.8 -2Q-18.6 3.4 -16.6 7.4Q-13.8 8.8 -11.4 7Q-11 3 -11.2 -1.6Z", flap = `<path d="${FL}" fill="${fur}" ${OUT(2)}/><path d="M-16.8 -2Q-18.6 3.4 -16.6 7.4Q-15.6 7.9 -14.8 7.8Q-16.2 3.4 -14.8 -1.6Z" ${WF}/><path d="${FL}" fill="none" ${OUT(2)}/>${[[-13, 2.6], [-12.8, 5.4]].map(([x, y]) => `<path d="M${x} ${y}l1 -1.1" stroke="#B9C3D6" stroke-width=".8" stroke-linecap="round"/>`).join("")}`;
      const W = "M-20 -13Q-12 -18.4 -4 -14Q4 -9.6 10 -15.4Q14 -18.4 20 -16V-9.4Q14 -12 10 -9Q4 -3.6 -4 -7.8Q-12 -11.8 -20 -7Z";
      return `<defs><linearGradient id="cpsSeaAurG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5CF2B0"/><stop offset=".5" stop-color="#3CC8E0"/><stop offset="1" stop-color="#A98BFF"/></linearGradient></defs>${flap}<g transform="scale(-1 1)">${flap}</g>
        <clipPath id="cpsSeaTrap"><path d="${C}"/></clipPath><path d="${C}" ${WF}/><g clip-path="url(#cpsSeaTrap)"><path d="${W}" fill="url(#cpsSeaAurG)" opacity=".9"/>${A("glow", `<path d="${W}" fill="#fff" opacity=".45"/>`, "animation-duration:3s")}<path d="M-20 -13Q-12 -18.4 -4 -14Q4 -9.6 10 -15.4Q14 -18.4 20 -16" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width=".7"/>${[[-6.4, -17.6], [8.4, -17.6], [-10.6, -6.6], [6, -6], [1.6, -4.6]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".6" fill="#fff"/>`).join("")}${spark(1.2, -16.8, 1.9, "#FFF3B0")}</g><path d="${C}" fill="none" ${OUT(2.4)}/><path d="M-9.8 -14.6Q-12 -10.4 -12.4 -6" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M-16.2 -3Q0 -6.4 16.2 -3Q17.8 1 15.8 3.6Q0 .6 -15.8 3.6Q-17.8 1 -16.2 -3Z" fill="${fur}" ${OUT(2)}/>${[-13, -9, -5, -1, 3, 7, 11, 14].map((x, i) => `<path d="M${x} ${f(-1.6 + .006 * x * x + (i % 2) * 1.6)}l.9 -1.2" stroke="#B9C3D6" stroke-width=".8" stroke-linecap="round"/>`).join("")}`; }},
    // Sakura: a cherry branch in bloom tucked into a pink ribbon, petals letting go
    {id: "set-sakurasprig", name: "Blossom Sprig", def: "#FFB7CE", anim: true, icon: [10, .85], art: () =>
      `${line2("M-8 -.6Q-3 -6 3 -9Q9 -12 13 -17.4M3 -9Q2 -13 4 -16.6M8 -11.6Q12 -11 15.6 -11.6", 1.8, "#6B4A3A")}
      <path d="M-15.6 -.8Q0 -3.8 15.6 -.8V2.6Q0 -.4 -15.6 2.6Z" fill="#E86A92" ${OUT(1.8)}/><path d="M-12.6 .6Q0 -1.8 12.6 .6" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1" stroke-linecap="round"/>
      <path d="M9.4 -13.4Q10.4 -17 14 -17.6Q13 -14.2 9.4 -13.4Z" fill="#7CC36E" ${OUT(.8)}/><path d="M-1 -6.4Q-4 -9.6 -7.4 -9Q-5.4 -6 -1 -6.4Z" fill="#7CC36E" ${OUT(.8)}/><ellipse cx="-9.8" cy="-2.6" rx="1.5" ry="2" transform="rotate(-40 -9.8 -2.6)" fill="#E86A92" ${OUT(.8)}/><ellipse cx="17" cy="-12.6" rx="1.4" ry="1.9" transform="rotate(60 17 -12.6)" fill="#E86A92" ${OUT(.8)}/>
      ${blossom(4.4, -18.6, 3.8, `fill="#FFF1F6"`)}${blossom(14, -18.6, 4.4, WF)}${blossom(-3.4, -5.4, 4.8, WF)}${blossom(13.8, -10.4, 3.6, `fill="#FFF1F6"`)}${blossom(4.8, -10.8, 5.2, WF)}
      <g transform="translate(-11 -11)">${A("drop", petal, "animation-duration:3.2s")}</g><g transform="translate(-15 -6) rotate(40)">${A("drop", petal, "animation-duration:3.2s;animation-delay:-1.6s")}</g>`},
    // Forest: a ranger's campaign hat, the crown pinched to a peak, a leather band and a pine sprig
    {id: "set-campaignhat", name: "Trail Ranger Hat", def: "#4F7A55", icon: [10, .8], art: () => {
      const Cr = "M-12 -.4C-12.4 -6.4 -9.8 -10.8 -5.6 -14.2Q-2 -17 0 -17.6Q2 -17 5.6 -14.2C9.8 -10.8 12.4 -6.4 12 -.4Z";
      return `<path d="${Cr}" ${WF} ${OUT(2.4)}/><path d="M0 -17V-6.4M-1.6 -16.2Q-4.6 -11 -5.4 -6M1.6 -16.2Q4.6 -11 5.4 -6" fill="none" stroke="${INK}" stroke-opacity=".24" stroke-width="1.2" stroke-linecap="round"/><path d="M-6.4 -11.4Q-8.6 -8.4 -9 -5.6" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M-12 -5.8Q0 -4.2 12 -5.8V-1.6Q0 0 -12 -1.6Z" fill="#7A5232" ${OUT(1.4)}/><rect x="5.6" y="-5.6" width="3.2" height="4.2" rx=".6" fill="none" stroke="${INK}" stroke-width="2.2"/><rect x="5.6" y="-5.6" width="3.2" height="4.2" rx=".6" fill="none" stroke="${BRASS}" stroke-width="1"/>
        <path d="M-24 .8Q-12 -2.6 0 -2.6Q12 -2.6 24 .8Q24.6 3.6 0 4.8Q-24.6 3.6 -24 .8Z" ${WF} ${OUT(2.4)}/><path d="M-21.6 1.8Q0 5.6 21.6 1.8" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width=".7" stroke-dasharray="1.2 1.2"/><path d="M-18 .2Q0 -2.6 18 .2" fill="none" stroke="${INK}" stroke-opacity=".18" stroke-width="1.2"/>
        ${line2(`M-6.6 -3.8L-12.4 -15${[0, 1, 2, 3].map(i => { const x = -7.8 - i * 1.3, y = -6 - i * 2.5, l = 3.4 - i * .5; return `M${f(x)} ${f(y)}l${f(-l)} ${f(l * .2)}M${f(x)} ${f(y)}l${f(l * .55)} ${f(-l * .85)}`; }).join("")}`, 1.1, "#3E8A55")}`; }},
    // Ocean: a white sailor's cap with its brim rolled up, stitched in blue, a small anchor on the front
    {id: "set-sailorcap", name: "Sailor's Cap", def: "#FFFFFF", icon: [8, .9], art: () =>
      `<g transform="rotate(-6)"><path d="M-12.6 -1Q-13.6 -13.4 0 -14.4Q13.6 -13.4 12.6 -1Z" ${WF} ${OUT(2.4)}/><path d="M-8 -11.6Q-10 -8 -10 -4.4" fill="none" stroke="#DDE6F0" stroke-width="2" stroke-linecap="round"/><path d="M0 -14.2Q-.6 -10 0 -6" fill="none" stroke="${INK}" stroke-opacity=".14" stroke-width="1"/>
      ${line2("M0 -12.2V-6.6M-2.4 -8.6Q-2.2 -6.4 0 -6.4Q2.2 -6.4 2.4 -8.6M-1.4 -11H1.4", .8, "#1F4E8C")}<circle cx="0" cy="-12.8" r=".8" fill="none" stroke="#1F4E8C" stroke-width=".7"/>
      <path d="M-15.6 -4.4Q0 -7.6 15.6 -4.4Q17.4 .2 15 3.8Q0 1.2 -15 3.8Q-17.4 .2 -15.6 -4.4Z" ${WF} ${OUT(2.2)}/>${[-2.4, -.2, 2].map(y => `<path d="M-14.6 ${y}Q0 ${f(y - 3)} 14.6 ${y}" fill="none" stroke="#7FA3CC" stroke-width=".7" stroke-dasharray="1 1"/>`).join("")}<path d="M-13 -4.2Q0 -6.8 13 -4.2" fill="none" stroke="#1F4E8C" stroke-width="1.1"/><path d="M-13.4 1.6Q0 -.8 13.4 1.6" fill="none" stroke="${INK}" stroke-opacity=".12" stroke-width="1.6"/></g>`},
    // Sunset: a floppy straw sun hat, a coral ribbon trailing off it, a little spiral shell on the band
    {id: "set-goldensunhat", name: "Beachcomber Sun Hat", def: "#FF7A6B", icon: [8, .78], art: () => {
      const straw = "#F2CF86", weave = "#D9A85C";
      return `<path d="M-24.4 1.6Q-22 -3 -13 -3.4Q0 -4.4 13 -3.4Q22 -3 24.4 1.6Q22.4 4.6 16 4Q8 6.4 0 5.4Q-8 6.4 -16 4Q-22.4 4.6 -24.4 1.6Z" fill="${straw}" ${OUT(2.4)}/><path d="M-21 1.4Q0 -2.6 21 1.4M-19.4 3.4Q0 .6 19.4 3.4" fill="none" stroke="${weave}" stroke-width=".8" stroke-dasharray="1.6 1"/>
        <path d="M-11.6 -2Q-12.6 -14.6 0 -15.4Q12.6 -14.6 11.6 -2Z" fill="${straw}" ${OUT(2.4)}/><path d="M-10.6 -9.4Q0 -11.8 10.6 -9.4M-9.6 -12.6Q0 -14.4 9.6 -12.6" fill="none" stroke="${weave}" stroke-width=".8" stroke-dasharray="1.6 1"/><path d="M-7.6 -12.4Q-9.6 -9 -9.8 -7" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M9.4 -4.4Q15 -1.4 18.6 6.6L15.4 6.4Q12.8 1.4 9 -1.6Z" ${WF} ${OUT(1.4)}/><path d="M10 -4Q16.4 -3.4 21 1.6L18.4 3.2Q15 -.6 9.8 -1.8Z" ${WF} ${OUT(1.4)}/><path d="M-12 -6.6Q0 -4.8 12 -6.6V-2.4Q0 -.8 -12 -2.4Z" ${WF} ${OUT(1.6)}/><path d="M-10 -5.2Q0 -3.8 10 -5.2" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width=".9" stroke-linecap="round"/>
        <path d="M-5.8 -6.6Q-2.6 -7 -2.4 -4.2Q-2.8 -1.6 -5.8 -1.8Q-8.6 -2.4 -8.2 -4.8Q-7.8 -6.4 -5.8 -6.6Z" fill="#FFE4D0" ${OUT(1)}/><path d="M-4.8 -3.4Q-6.6 -3.2 -6.6 -4.6Q-6.2 -5.8 -4.8 -5.4Q-4 -4.8 -4.8 -4.2" fill="none" stroke="#E39A7A" stroke-width=".8" stroke-linecap="round"/>`; }}
  ];

  /* ================= Eyewear ================= */
  const FACE = [
    // Spring: frames shaped like tulip cups, green stems for the bridge and a leaf at each hinge
    {id: "set-tulipframes", name: "Tulip Frames", def: "#FF6FA0", art: g => {
      const lens = r => `M${f(-r * 1.02)} ${f(-r * .92)}L${f(-r * .5)} ${f(-r * .62)}L0 ${f(-r * 1.08)}L${f(r * .5)} ${f(-r * .62)}L${f(r * 1.02)} ${f(-r * .92)}Q${f(r * 1.14)} ${f(r * .5)} 0 ${f(r * .98)}Q${f(-r * 1.14)} ${f(r * .5)} ${f(-r * 1.02)} ${f(-r * .92)}Z`;
      const lf = Math.min(3, g.ext + .6), leaf = `<path d="M${f(g.R * .96)} ${f(g.R * .1)}q${f(lf * .8)} -1 ${f(lf)} 1.6q${f(-lf * .9)} .6 ${f(-lf)} -1.6Z" fill="#7CC36E" ${OUT(.8)}/>`;
      return `${bridge(g, 2.4, 1.3, "#5BAE4E")}${temples(g, 1.3, "#5BAE4E")}${pair(g, R => `${leaf}<path d="${lens(R)}" fill="#FFF0F6" fill-opacity=".22" stroke="${INK}" stroke-width="3.8" stroke-linejoin="round"/><path d="${lens(R)}" fill="none" ${WS("#FF6FA0")} stroke-width="1.9" stroke-linejoin="round"/><path d="M${f(-R * .5)} ${f(-R * .62)}Q${f(-R * .66)} ${f(-R * .1)} ${f(-R * .9)} ${f(R * .2)}M${f(R * .5)} ${f(-R * .62)}Q${f(R * .66)} ${f(-R * .1)} ${f(R * .9)} ${f(R * .2)}" fill="none" ${WS("#FF6FA0")} stroke-width=".9" stroke-opacity=".75" stroke-linecap="round"/>${shine(R * .85)}`)}`; }},
    // Summer: round dark shades whose thick rims are striped like a beach ball
    {id: "set-beachballshades", name: "Beach Ball Shades", def: "#FF5A5F", art: g => {
      const R = g.R * .94, C = 2 * Math.PI * R, seg = (col, k) => `<circle r="${f(R)}" fill="none" ${col} stroke-width="2.6" stroke-dasharray="${f(C / 6)} ${f(C * 5 / 6)}" stroke-dashoffset="${f(-k * C / 6 + C / 12)}"/>`;
      return `${bridge(g, 2.6, 1.6, "#FFFDF8")}${temples(g, 1.4, "#FFFDF8")}${pair(g, () => `<circle r="${f(R)}" fill="#1F6F8B" fill-opacity=".55" stroke="${INK}" stroke-width="5"/><circle r="${f(R)}" fill="none" stroke="#FFFDF8" stroke-width="2.6"/>${seg(WS("#FF5A5F"), 0)}${seg(`stroke="#FFD35A"`, 2)}${seg(`stroke="#2FB5C9"`, 4)}${shine(R)}<circle cx="${f(R * .4)}" cy="${f(R * .4)}" r="${f(R * .14)}" fill="#fff" opacity=".5"/>`)}`; }},
    // Autumn: lenses cut in the shape of maple leaves, amber-tinted, rimmed in leaf orange
    {id: "set-maplelenses", name: "Maple Leaf Lenses", def: "#E5703A", art: g => {
      const L = [[0, -1], [.2, -.66], [.5, -.82], [.5, -.42], [.95, -.5], [.82, -.16], [.95, .04], [.52, .2], [.56, .42], [.16, .36], [0, .56]];
      const k = Math.min(g.R * 1.2, (g.gap / 2 - .3) / .95), d = L.concat(L.slice(1, -1).reverse().map(([x, y]) => [-x, y])).map(([x, y], i) => (i ? "L" : "M") + f(x * k) + " " + f(y * k)).join("") + "Z";
      return `${bridge(g, 2.4, 1.6, WS("#E5703A"))}${temples(g, 1.4, WS("#E5703A"))}${pair(g, R => `<path d="${d}" fill="#FFC56B" fill-opacity=".3" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="${d}" fill="none" ${WS("#E5703A")} stroke-width="2" stroke-linejoin="round"/><path d="M0 ${f(k * .52)}V${f(k * .3)}" stroke="#B8732E" stroke-width="1" stroke-linecap="round"/>${shine(R * .8)}`)}`; }},
    // Arctic: round glacier glasses, mirrored lenses with the aurora in them, leather side shields
    {id: "set-glacierspecs", name: "Glacier Glasses", def: "#3A3450", art: g => {
      const R = g.R * .98, sx = R + Math.min(R * .55, g.ext + .4);
      const shield = `<path d="M${f(R * .5)} ${f(-R * .86)}Q${f(sx + 1)} ${f(-R * .8)} ${f(sx)} 0Q${f(sx + 1)} ${f(R * .8)} ${f(R * .5)} ${f(R * .86)}Z" fill="#7A5232" ${OUT(1.4)}/><path d="M${f(R * .9)} ${f(-R * .62)}Q${f(sx - .4)} ${f(-R * .5)} ${f(sx - .8)} 0Q${f(sx - .4)} ${f(R * .5)} ${f(R * .9)} ${f(R * .62)}" fill="none" stroke="#D9B98A" stroke-width=".6" stroke-dasharray=".9 .9"/>`;
      return `<defs><linearGradient id="cpsSeaGla" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7DF2C2"/><stop offset=".5" stop-color="#4FB8E8"/><stop offset="1" stop-color="#9A7BFF"/></linearGradient></defs>${bridge(g, 2.4, 1.8, WS("#3A3450"))}
        ${pair(g, () => `${shield}<circle r="${f(R)}" fill="url(#cpsSeaGla)" fill-opacity=".8" stroke="${INK}" stroke-width="4"/><circle r="${f(R)}" fill="none" ${WS("#3A3450")} stroke-width="2"/>${shine(R)}<path d="M${f(R * .1)} ${f(R * .62)}l${f(R * .4)} ${f(-R * .4)}" stroke="#fff" stroke-opacity=".6" stroke-width="1" stroke-linecap="round"/>`)}`; }},
    // Sakura: round pale-pink frames, a cherry blossom on each outer corner
    {id: "set-blossomframes", name: "Blossom Frames", def: "#FF9EBB", art: g => {
      const R = g.R * .96, br = Math.max(2.2, R * .36);
      return `${bridge(g, 2.6, 1.2, GOLD)}${temples(g, 1.2, GOLD)}${pair(g, () => `<circle r="${f(R)}" fill="#FFE6EE" fill-opacity=".25" stroke="${INK}" stroke-width="3.8"/><circle r="${f(R)}" fill="none" ${WS("#FF9EBB")} stroke-width="2"/>${shine(R)}${blossom(R * .74, -R * .74, br, `fill="#FFF3F7"`)}`)}`; }},
    // Forest: wood-rimmed lenses with a misty treeline inside
    {id: "set-treelinelenses", name: "Treeline Lenses", def: "#8B6A4F", art: g => {
      const R = g.R * .98;
      const pine = (x, b, h, w, col, op) => `<path d="M${f(x)} ${f(b - h)}L${f(x + w * .4)} ${f(b - h * .5)}H${f(x + w * .25)}L${f(x + w * .5)} ${f(b)}H${f(x - w * .5)}L${f(x - w * .25)} ${f(b - h * .5)}H${f(x - w * .4)}Z" fill="${col}" opacity="${op}"/>`;
      const trees = x => [[-.78, .72, .7], [-.28, .62, .8], [.22, .7, .75], [.72, .6, .7]].map(([a, hh, w]) => pine(x + R * a, g.y + R * 1.05, R * hh, R * w * .7, "#86B795", .85)).join("") + [[-.52, .56, .6], [.02, .5, .55], [.5, .58, .6]].map(([a, hh, w]) => pine(x + R * a, g.y + R * 1.05, R * hh * 1.12, R * w * .8, "#1F5A3A", .92)).join("");
      return `<defs><linearGradient id="cpsSeaMist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF8E0"/><stop offset=".5" stop-color="#DDEFE2"/><stop offset="1" stop-color="#A8D0B2"/></linearGradient></defs><clipPath id="cpsSeaTree"><circle cx="${g.lx}" cy="${g.y}" r="${f(R)}"/><circle cx="${g.rx}" cy="${g.y}" r="${f(R)}"/></clipPath>
        ${bridge(g, 2.6, 1.6, WS("#8B6A4F"))}${temples(g, 1.5, WS("#8B6A4F"))}${[g.lx, g.rx].map(x => `<circle cx="${x}" cy="${g.y}" r="${f(R)}" fill="url(#cpsSeaMist)" fill-opacity=".55"/>`).join("")}<g clip-path="url(#cpsSeaTree)">${trees(g.lx)}${trees(g.rx)}</g>
        ${[g.lx, g.rx].map(x => `<circle cx="${x}" cy="${g.y}" r="${f(R)}" fill="none" stroke="${INK}" stroke-width="4"/><circle cx="${x}" cy="${g.y}" r="${f(R)}" fill="none" ${WS("#8B6A4F")} stroke-width="2.2"/><circle cx="${x}" cy="${g.y}" r="${f(R)}" fill="none" stroke="#C9A27A" stroke-width=".6" stroke-dasharray="3 1.4 1 2"/><g transform="translate(${x} ${g.y})">${shine(R)}</g>`).join("")}`; }},
    // Ocean: navy shades rimmed in twisted rope, a wave in each lens
    {id: "set-ropeshades", name: "Rope-Rim Shades", def: "#1F4E8C", art: g => {
      const R = g.R * .96, w = `M${f(-R * .72)} ${f(R * .4)}q${f(R * .18)} ${f(-R * .2)} ${f(R * .36)} 0t${f(R * .36)} 0t${f(R * .36)} 0t${f(R * .36)} 0`;
      return `${bridge(g, 2.8, 1.6, "#D9B98A")}${temples(g, 1.4, "#D9B98A")}${pair(g, () => `<circle r="${f(R)}" ${WF} fill-opacity=".58" stroke="${INK}" stroke-width="4.6"/><path d="${w}" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width=".9" stroke-linecap="round"/><circle r="${f(R)}" fill="none" stroke="#D9B98A" stroke-width="2.6"/><circle r="${f(R)}" fill="none" stroke="#8A6A40" stroke-width="2.6" stroke-dasharray=".9 1.3"/><circle r="${f(R)}" fill="none" stroke="#FFF3DC" stroke-width=".8" stroke-dasharray=".5 1.7" stroke-dashoffset="1"/>${shine(R)}`)}`; }},
    // Sunset: oversized shades with the sun setting into the sea in each lens
    {id: "set-sunsetshades", name: "Sunset Shades", def: "#F5C542", art: g => {
      const hw = Math.min(g.R * 1.16, g.gap / 2 - .4), hh = g.R * .95, lens = rr(-hw, -hh, hw * 2, hh * 2, g.R * .7), hz = hh * .32;
      const inside = x => `<g transform="translate(${x} ${g.y})"><path d="${lens}" fill="url(#cpsSeaSun)" fill-opacity=".78"/><circle cx="0" cy="${f(hz)}" r="${f(hh * .48)}" fill="#FFF3B0" opacity=".9"/><path d="M${f(-hw - 1)} ${f(hz)}H${f(hw + 1)}V${f(hh + 1)}H${f(-hw - 1)}Z" fill="#B8406A" opacity=".55"/><path d="M${f(-hw * .3)} ${f(hz + hh * .22)}H${f(hw * .3)}M${f(-hw * .18)} ${f(hz + hh * .42)}H${f(hw * .18)}" stroke="#FFE07A" stroke-width=".9" stroke-linecap="round"/></g>`;
      return `<defs><linearGradient id="cpsSeaSun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF6FA0"/><stop offset=".5" stop-color="#FF9A4D"/><stop offset="1" stop-color="#FFD35A"/></linearGradient><clipPath id="cpsSeaSunC"><path transform="translate(${g.lx} ${g.y})" d="${lens}"/><path transform="translate(${g.rx} ${g.y})" d="${lens}"/></clipPath></defs>
        ${temples(g, 1.8, WS("#F5C542"))}${line2(`M${f(g.lx + hw)} ${f(g.y - hh * .45)}H${f(g.rx - hw)}`, 2, WS("#F5C542"))}<g clip-path="url(#cpsSeaSunC)">${inside(g.lx)}${inside(g.rx)}</g>
        ${[g.lx, g.rx].map(x => `<path transform="translate(${x} ${g.y})" d="${lens}" fill="none" stroke="${INK}" stroke-width="4.8"/><path transform="translate(${x} ${g.y})" d="${lens}" fill="none" ${WS("#F5C542")} stroke-width="2.6"/><g transform="translate(${x} ${g.y})">${shine(g.R)}</g>`).join("")}`; }}
  ];

  /* ================= Neckwear ================= */
  const NECK = [
    // Spring: a bow tie that's a butterfly, on a thin green ribbon
    {id: "set-butterflybow", name: "Butterfly Bow Tie", def: "#B48CF0", icon: [-10, .85], art: hw => {
      const wing = `<path d="M1 -.6Q5 -7.4 12.2 -5.8Q14.8 -.8 8.6 2.2Q4.4 2.8 1 1Z" ${WF} ${OUT(1.6)}/><path d="M1 1.4Q7.2 2.4 9.4 6.6Q8.4 10.2 4.4 9.4Q1.4 7.2 1 2.4Z" ${WF} ${OUT(1.5)}/><path d="M3.4 -1.4Q6.6 -5 10.8 -4.6" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1" stroke-linecap="round"/><circle cx="9.2" cy="-1.8" r="1.7" fill="#FFE07A" ${OUT(.7)}/><circle cx="5.4" cy="6.2" r="1.1" fill="#fff" opacity=".85"/><path d="M2.4 .6Q6 .4 9.4 -1" fill="none" stroke="${INK}" stroke-opacity=".2" stroke-width=".8"/>`;
      return `${line2(arcP(hw, -2.6, 3.4, .88), 1.3, "#6DBE5A")}<g transform="translate(0 2)">${wing}<g transform="scale(-1 1)">${wing}</g><ellipse cx="0" cy="1.4" rx="1.7" ry="4.6" fill="#3A3450" ${OUT(1.1)}/><path d="M-.6 -2.8Q-1.2 -4.4 -2.6 -5M.6 -2.8Q1.2 -4.4 2.6 -5" fill="none" stroke="${INK}" stroke-width=".8" stroke-linecap="round"/><circle cx="-.5" cy="-.6" r=".5" fill="#fff" opacity=".7"/></g>`; }},
    // Summer: an inflatable swim ring in stripes, worn round the neck
    {id: "set-swimring", name: "Swim Ring", reach: 4.4, def: "#FF5A5F", icon: [-8, .85], art: hw => {
      const w = hw + 2, d = bandD(f(w), -5.4, 3.2, 4.8, 3.6);
      let st = ""; for (let i = 0; i < 8; i += 2) { const a = Math.sin(-Math.PI / 2 + i * Math.PI / 8) * (w + 3), b = Math.sin(-Math.PI / 2 + (i + 1) * Math.PI / 8) * (w + 3); st += `<path d="M${f(a)} -10H${f(b)}V12H${f(a)}Z" ${WF}/>`; }
      return `<clipPath id="cpsSeaRing"><path d="${d}"/></clipPath><path d="${d}" fill="#FFFDF8"/><g clip-path="url(#cpsSeaRing)">${st}<path d="${arcP(w, 3.6, 3.6, 1.1)}" fill="none" stroke="${INK}" stroke-opacity=".14" stroke-width="3"/></g><path d="${d}" fill="none" ${OUT(2.4)}/>
        <path d="${arcP(w, -3.4, 3.2, .78)}" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="1.3" stroke-linecap="round"/><rect x="${f(w * .5 - 1)}" y="${f(ny(w, -.4, 3.4, w * .5) - 1.4)}" width="2" height="2.6" rx=".6" fill="#FFFDF8" ${OUT(.8)}/>`; }},
    // Autumn: a chunky knit scarf, the ends knotted and hanging with a rust stripe and fringe
    {id: "set-knitscarf", name: "Chunky Knit Scarf", def: "#E0A030", icon: [-8, .85], art: hw => {
      const e = f(hw + 3.6), B = `M${-hw} -5Q0 2 ${hw} -5Q${e} 0 ${hw} 5.2Q0 11.6 ${-hw} 5.2Q${-e} 0 ${-hw} -5Z`, k = -Math.min(hw * .35, 7);
      const T1 = `M${f(k - 4)} 4L${f(k - 6.2)} 17.4L${f(k + 1)} 18.4L${f(k + 2.6)} 5Z`, T2 = `M${f(k + 1)} 5L${f(k + 4.4)} 16.6L${f(k + 10.6)} 14.6L${f(k + 6.6)} 3.6Z`;
      let kn = ""; for (let y = -8; y < 24; y += 2.2) for (let x = -hw - 6; x < hw + 12; x += 2.4) kn += `M${f(x - 1.1)} ${f(y)}l1.1 1.1l1.1 -1.1`;
      const fill = (id, d) => `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" ${WF}/><g clip-path="url(#${id})"><path d="${kn}" fill="none" stroke="#7A4A12" stroke-opacity=".3" stroke-width=".7"/><path d="M${f(k - 12)} 12.6L${f(k + 14)} 10V12L${f(k - 12)} 14.6Z" fill="#B84A2E" opacity=".9"/></g><path d="${d}" fill="none" ${OUT(2.2)}/>`;
      const fringe = (x0, y0, x1, y1) => [0, 1, 2, 3].map(i => { const x = x0 + (x1 - x0) * (i + .5) / 4, y = y0 + (y1 - y0) * (i + .5) / 4; return `<path d="M${f(x)} ${f(y)}l-.2 2.4" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/><path d="M${f(x)} ${f(y)}l-.2 2.4" ${WS("#E0A030")} stroke-width="1" stroke-linecap="round"/>`; }).join("");
      return `${fringe(k + 4.4, 16.6, k + 10.6, 14.6)}${fill("cpsSeaKn2", T2)}${fringe(k - 6.2, 17.4, k + 1, 18.4)}${fill("cpsSeaKn1", T1)}${fill("cpsSeaKnB", B)}<path d="M${f(-hw + 3)} -1.6Q0 3.4 ${f(hw - 3)} -1.6" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="1.2" stroke-linecap="round"/>
        <ellipse cx="${f(k + 1.4)}" cy="5" rx="3.4" ry="3" ${WF} ${OUT(1.8)}/><path d="M${f(k - .4)} 3.6Q${f(k + 1.4)} 5.4 ${f(k + 3.2)} 3.8" fill="none" stroke="#7A4A12" stroke-opacity=".35" stroke-width=".8"/>`; }},
    // Arctic: the quilted collar of an expedition parka, a fur ruff along the top and a zip
    {id: "set-parkacollar", name: "Parka Collar", reach: 3.5, def: "#E5583A", icon: [-8, .85],
      // on the rice ball the mouth sits right at the neck, so the fur ruff drops a little to keep clear of it
      lift: {"japan-musu": 2}, art: hw => {
      const w = hw + .8, d = bandD(f(w), -4.2, 3.2, 4.8, 3.6), fur = "#F3F5FA";
      let q = ""; for (let x = -w - 10; x <= w + 10; x += 4) q += `M${f(x)} -8l7 18M${f(x)} 10l7 -18`;
      const tufts = along(w, -4.4, 3.2, Math.max(8, Math.round(w / 2.4)), .98).map(([x, y], i) => `<path d="M${f(+x - 2.8)} ${f(+y + 1.4)}Q${f(+x - 2.4)} ${f(+y - 2.4)} ${f(+x - .2)} ${f(+y - 2.6)}Q${f(+x + 2.6)} ${f(+y - 2.4)} ${f(+x + 2.8)} ${f(+y + 1.4)}Z" fill="${i % 2 ? fur : "#E4E8F0"}" ${OUT(1.2)}/>`).join("");
      const zy = ny(w, -4.2, 3.2, 0), zb = ny(w, 4.8, 3.6, 0);
      return `<clipPath id="cpsSeaPar"><path d="${d}"/></clipPath><path d="${d}" ${WF}/><g clip-path="url(#cpsSeaPar)"><path d="${q}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width=".6" stroke-dasharray="1 1"/><path d="${arcP(w, 3.4, 3.6, 1.1)}" fill="none" stroke="${INK}" stroke-opacity=".16" stroke-width="2.4"/></g><path d="${d}" fill="none" ${OUT(2.2)}/>
        <path d="M0 ${zy}V${f(zb - .4)}" stroke="${INK}" stroke-width="2.6"/><path d="M0 ${zy}V${f(zb - .4)}" stroke="${SILVER}" stroke-width="1.2" stroke-dasharray=".6 .6"/>${tufts}<path d="M-1.1 ${f(zb - 4.4)}h2.2v4.4h-2.2Z" fill="${SILVER}" ${OUT(.8)}/><circle cx="0" cy="${f(zb - 1)}" r=".5" fill="${SILVER_D}"/>`; }},
    // Sakura: a garland of cherry blossoms on a twig cord, a bigger flower in the middle
    {id: "set-blossomgarland", name: "Blossom Garland", def: "#FFB7CE", icon: [-10, .85], art: hw => {
      const n = 2 * Math.max(2, Math.round(hw / 7)) + 1, pts = along(hw, -1.2, 5.2, n, .8), mid = (n - 1) / 2;
      const leaves = pts.slice(0, -1).map(([x, y], i) => { const [x2, y2] = pts[i + 1], mx = (+x + +x2) / 2, my = (+y + +y2) / 2 + 1.6; return `<path d="M${f(mx)} ${f(my - 1)}q1.8 .4 2 2.4q-1.8 -.2 -2 -2.4Z" fill="#7CC36E" ${OUT(.6)}/>`; }).join("");
      return `${line2(arcP(hw, -1.6, 5.4, .86), .9, "#6B4A3A")}${leaves}${pts.map(([x, y], i) => i === mid ? "" : blossom(+x, +y, 2.8, i % 2 ? `fill="#FFF3F7"` : WF)).join("")}${blossom(0, ny(hw, -1.2, 5.2, 0) + .6, 4, WF)}`; }},
    // Forest: a red buffalo-check flannel bandana, knotted at the throat
    {id: "set-flannelbandana", name: "Flannel Bandana", def: "#C8372D", icon: [-10, .85], art: hw => {
      const c = Math.min(hw * .62, 12.4), Tr = `M${f(-c)} -1.4Q0 3.4 ${f(c)} -1.4L1.4 13.2Q0 15 -1.4 13.2Z`, Bd = bandD(hw, -4.2, 3, -.4, 3);
      let ch = ""; for (let v = -hw - 4; v < hw + 4; v += 4.4) ch += `<path d="M${f(v)} -8h2.2v24h-2.2Z" fill="#1E1B26" opacity=".42"/>`;
      for (let v = -6; v < 16; v += 4.4) ch += `<path d="M${f(-hw - 4)} ${f(v)}H${f(hw + 4)}v2.2H${f(-hw - 4)}Z" fill="#1E1B26" opacity=".42"/>`;
      return `<clipPath id="cpsSeaFlan"><path d="${Bd}"/><path d="${Tr}"/></clipPath><path d="${Bd}" ${WF}/><path d="${Tr}" ${WF}/><g clip-path="url(#cpsSeaFlan)">${ch}</g><path d="${Tr}" fill="none" ${OUT(2.2)}/><path d="${Bd}" fill="none" ${OUT(2)}/>
        <path d="M-3 ${f(ny(hw, -4.2, 3, 0) - .6)}Q0 ${f(ny(hw, -4.2, 3, 0) - 2)} 3 ${f(ny(hw, -4.2, 3, 0) - .6)}Q3.6 ${f(ny(hw, -4.2, 3, 0) + 3)} 0 ${f(ny(hw, -4.2, 3, 0) + 3.6)}Q-3.6 ${f(ny(hw, -4.2, 3, 0) + 3)} -3 ${f(ny(hw, -4.2, 3, 0) - .6)}Z" ${WF} ${OUT(1.6)}/><path d="M-1.4 ${f(ny(hw, -4.2, 3, 0) + .2)}Q0 ${f(ny(hw, -4.2, 3, 0) + 1.4)} 1.4 ${f(ny(hw, -4.2, 3, 0) + .2)}" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width=".8" stroke-linecap="round"/>`; }},
    // Ocean: a navy sailor collar with white stripes, a striped dickey and a red neckerchief knot
    {id: "set-sailorcollar", name: "Sailor Collar", def: "#1F3B6E", icon: [-6, .8], art: hw => {
      const b = hw + 1.6, L = Math.max(8, Math.min(11, hw * .46)), k = hw * .5, ye = ny(hw, -4, 3.5, k);
      const d = `M${f(-hw)} -4Q0 3 ${f(hw)} -4C${f(hw + 2.4)} -2 ${f(b + .6)} ${f(L * .4)} ${f(b)} ${f(L)}L0 ${f(L + 6)}L${f(-b)} ${f(L)}C${f(-b - .6)} ${f(L * .4)} ${f(-hw - 2.4)} -2 ${f(-hw)} -4Z`;
      const V = `M${f(-k)} ${f(ye)}L0 ${f(L + 1)}L${f(k)} ${f(ye)}Q0 ${f(2 * -.5 - ye)} ${f(-k)} ${f(ye)}Z`;
      return `<path d="${d}" ${WF} ${OUT(2.2)}/><path d="M${f(-b + 2)} ${f(L - 1.4)}L0 ${f(L + 3.6)}L${f(b - 2)} ${f(L - 1.4)}M${f(-b + 2.4)} ${f(L - 3.4)}L0 ${f(L + 1.8)}L${f(b - 2.4)} ${f(L - 3.4)}" fill="none" stroke="#fff" stroke-width=".9" stroke-linejoin="round"/><path d="M${f(-hw - .6)} -1Q${f(-hw - 1.6)} ${f(L * .4)} ${f(-b + 2)} ${f(L - 1.4)}M${f(hw + .6)} -1Q${f(hw + 1.6)} ${f(L * .4)} ${f(b - 2)} ${f(L - 1.4)}" fill="none" stroke="#fff" stroke-width=".9"/>
        <clipPath id="cpsSeaDick"><path d="${V}"/></clipPath><path d="${V}" fill="#FFFDF8"/><g clip-path="url(#cpsSeaDick)">${[1.4, 4.2, 7].map(y => `<path d="M-12 ${y}H12" stroke="#1F3B6E" stroke-width="1.3"/>`).join("")}</g><path d="${V}" fill="none" ${OUT(1.4)}/>
        <path d="M-1.4 ${f(L + 1.6)}L-3.6 ${f(L + 7.6)}L-.6 ${f(L + 6.6)}ZM1.4 ${f(L + 1.6)}L3.6 ${f(L + 7.6)}L.6 ${f(L + 6.6)}Z" fill="#E5484D" ${OUT(1.2)}/><ellipse cx="0" cy="${f(L + .8)}" rx="2.6" ry="2.2" fill="#E5484D" ${OUT(1.3)}/><path d="M-1.2 ${f(L + .2)}q.8 -.8 2 -.6" stroke="#fff" stroke-opacity=".6" stroke-width=".7" stroke-linecap="round"/>`; }},
    // Sunset: a strand of puka shells and coral beads, a spotted cowrie hanging in the middle
    {id: "set-pukastrand", name: "Puka Shell Strand", def: "#E8A87C", anim: true, icon: [-10, .85], art: hw => {
      const n = 2 * Math.max(4, Math.round(hw / 4.4)) + 1, pts = along(hw, -1.4, 5.2, n, .84), mid = (n - 1) / 2;
      return `${line2(arcP(hw, -1.4, 5.2, .88), .7, "#8B6A4F")}${pts.map(([x, y], i) => i === mid ? "" : i % 3 === 1 ? `<circle cx="${x}" cy="${y}" r="1.1" fill="#FF8A6B" ${OUT(.7)}/>` : `<ellipse cx="${x}" cy="${y}" rx="1.7" ry="1.35" fill="#FBF3E6" ${OUT(.8)}/><circle cx="${x}" cy="${y}" r=".45" fill="#C9B79A"/>`).join("")}
        <g transform="translate(0 ${ny(hw, -1.4, 5.2, 0)})">${A("swing", `<circle cx="0" cy="0" r="1.1" fill="none" stroke="${INK}" stroke-width="1.6"/><circle cx="0" cy="0" r="1.1" fill="none" stroke="${GOLD}" stroke-width=".7"/><ellipse cx="0" cy="5.4" rx="3.3" ry="4.4" ${WF} ${OUT(1.3)}/><path d="M0 2.2Q-.9 5.4 0 8.6" fill="none" stroke="${INK}" stroke-width="1"/>${[3.2, 4.6, 6, 7.4].map(y => `<path d="M-.9 ${y}h-.8M.6 ${y}h.8" stroke="${INK}" stroke-opacity=".5" stroke-width=".5"/>`).join("")}<circle cx="-1.9" cy="3.4" r=".55" fill="#fff" opacity=".8"/><circle cx="1.9" cy="6.4" r=".5" fill="#fff" opacity=".7"/><circle cx="-2" cy="6.6" r=".4" fill="#fff" opacity=".6"/>`, "animation-duration:2s")}</g>`; }}
  ];

  /* ================= Chest ================= */
  const CHEST = [
    // Spring: a ladybird out for a stroll on a clover leaf
    {id: "set-ladybirdpin", name: "Ladybird Pin", at: "pin", def: "#E5484D", anim: true, art: () =>
      `${[-40, 40, 180].map(a => `<path d="M0 3.6Q-3.6 6.6 -1 9.4Q1 8.6 0 3.6Z" transform="rotate(${a} 0 3.6)" fill="#7CC36E" ${OUT(1)}/>`).join("")}${A("bob", `<path d="M-1.4 -6.8Q-2.4 -9.6 -4.2 -10.2M1.4 -6.8Q2.4 -9.6 4.2 -10.2" fill="none" stroke="${INK}" stroke-width=".9" stroke-linecap="round"/><circle cx="-4.2" cy="-10.2" r=".8" fill="${INK}"/><circle cx="4.2" cy="-10.2" r=".8" fill="${INK}"/><circle cx="0" cy="-5" r="3.4" fill="#2B2233" ${OUT(1.2)}/><circle cx="-1.3" cy="-5.6" r=".8" fill="#fff"/><circle cx="1.3" cy="-5.6" r=".8" fill="#fff"/>
      <ellipse cx="0" cy="1" rx="6.4" ry="6.6" ${WF} ${OUT(1.6)}/><path d="M0 -5.4V7.6" stroke="${INK}" stroke-width="1.1"/>${[[-3.4, -1.6, 1.3], [3.4, -1.6, 1.3], [-3.8, 3, 1.1], [3.8, 3, 1.1], [-1.6, 5.6, .9], [1.6, 5.6, .9]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#2B2233"/>`).join("")}<path d="M-4.6 -2.6q1 -1.8 2.8 -2.2" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width=".9" stroke-linecap="round"/>`, "animation-duration:2.4s")}`},
    // Summer: a three-stripe ice pop, a bite out of it and a drip falling
    {id: "set-icepop", name: "Ice Pop", at: "pin", def: "#FF5C8A", anim: true, art: () => {
      const P = "M-4.8 4.4V-4.6Q-4.8 -9.6 0 -9.6Q1.8 -9.6 2.8 -8.8Q1.6 -7 3.2 -6Q4.4 -7.2 4.8 -5.6V4.4Q0 5.6 -4.8 4.4Z";
      return `<g transform="rotate(-14)"><rect x="-1.3" y="3" width="2.6" height="7.8" rx="1.2" fill="#E8C48A" ${OUT(1.2)}/><clipPath id="cpsSeaPop"><path d="${P}"/></clipPath><path d="${P}" ${WF}/><g clip-path="url(#cpsSeaPop)"><path d="M-6 -1.6H6V1.4H-6Z" fill="#FFFDF8"/><path d="M-6 1.4H6V6H-6Z" fill="#5A95FF"/></g><path d="${P}" fill="none" ${OUT(1.5)}/><path d="M-3 -5.8Q-3.3 -2 -3 .6" stroke="#fff" stroke-opacity=".7" stroke-width="1" stroke-linecap="round"/><path d="M-4.8 3.6Q-4.6 6 -3.6 5.4Q-3 5 -3 4.6" fill="#5A95FF" ${OUT(.8)}/>${drop(-3.8, 5.8, "#5A95FF", "animation-duration:2.2s")}</g>`; }},
    // Autumn: a mug of hot cider with a cinnamon stick, a maple leaf on the side, steam curling up
    {id: "set-cidermug", name: "Hot Cider Mug", at: "pin", def: "#D9653B", anim: true, art: () =>
      `${[-3.2, .8].map((x, i) => `<g transform="translate(${x} -7.2)">${A("rise", `<path d="M0 0q-1.2 -1.2 0 -2.4q1.2 -1.2 0 -2.4" fill="none" stroke="${INK}" stroke-opacity=".25" stroke-width="2.2" stroke-linecap="round"/><path d="M0 0q-1.2 -1.2 0 -2.4q1.2 -1.2 0 -2.4" fill="none" stroke="#fff" stroke-width="1.1" stroke-linecap="round"/>`, `animation-duration:2.4s;animation-delay:${-i * 1.2}s`)}</g>`).join("")}
      ${line2("M4.6 -3.4Q9.6 -3.6 9.4 1Q9.2 5 4.6 4.6", 1.8, WS("#D9653B"))}${line2("M1.2 -4.6L4.6 -10.8", 1.6, "#8B4A22")}<path d="M-6.6 -5.6H5.2V5.4Q5.2 8.4 2.2 8.4H-3.6Q-6.6 8.4 -6.6 5.4Z" ${WF} ${OUT(1.6)}/><ellipse cx="-.7" cy="-5.6" rx="5.9" ry="1.5" fill="#C9792B" ${OUT(1.2)}/><path d="M-4 -5.9q2 -.6 4 -.3" stroke="#FFD08A" stroke-width=".7" stroke-linecap="round"/>
      ${maple(-.6, 1.6, 3.3, -8, "#FFE8C8", .8)}<path d="M-5 -3.4V5" stroke="#fff" stroke-opacity=".45" stroke-width="1" stroke-linecap="round"/>`},
    // Arctic: a brass lantern, the light inside glowing like the aurora
    {id: "set-polarlantern", name: "Aurora Lantern", at: "pin", def: "#5CF2B0", anim: true, art: () =>
      `${line2("M-2.4 -9.2Q0 -12.6 2.4 -9.2", .9, BRASS)}<path d="M-4.8 -6.2L-2.6 -9.2H2.6L4.8 -6.2Z" fill="${BRASS}" ${OUT(1.2)}/><rect x="-4.4" y="-6.2" width="8.8" height="11" rx="1.4" fill="#1E2A4A" ${OUT(1.4)}/>
      ${A("glow", `<ellipse cx="0" cy="-.8" rx="3.6" ry="4.8" ${WF} opacity=".9"/>`, "animation-duration:2.6s")}<ellipse cx="0" cy="-.8" rx="2" ry="3" ${WF} opacity=".8"/><path d="M0 -3.4Q-1.4 -1.2 0 1.2Q1.4 -1.2 0 -3.4Z" fill="#fff"/>
      <path d="M-4.4 -6.2V4.8M4.4 -6.2V4.8" stroke="${BRASS_D}" stroke-width="1"/><path d="M-3 -4.6V3.4" stroke="#fff" stroke-opacity=".55" stroke-width=".8" stroke-linecap="round"/><path d="M-5.6 4.8H5.6L4.6 7.6H-4.6Z" fill="${BRASS}" ${OUT(1.2)}/><circle cx="0" cy="-12.2" r="1" fill="none" stroke="${BRASS_D}" stroke-width=".8"/>`},
    // Sakura: a skewer of hanami dango, pink, white and green
    {id: "set-dangopin", name: "Hanami Dango", at: "pin", def: "#FFA6C1", art: () =>
      `<g transform="rotate(28) scale(.86)">${line2("M0 -12.4V11", 1.1, "#D9B27A")}${[[-6.8, WF], [0, `fill="#FFFDF5"`], [6.8, `fill="#8FD18A"`]].map(([y, c]) => `<circle cy="${y}" r="3.7" ${c} ${OUT(1.4)}/><circle cx="-1.3" cy="${f(y - 1.3)}" r=".9" fill="#fff" opacity=".8"/>`).join("")}<path d="M-2.4 -5.4Q0 -4 2.4 -5.4M-2.4 1.4Q0 2.8 2.4 1.4M-2.4 8.2Q0 9.6 2.4 8.2" fill="none" stroke="${INK}" stroke-opacity=".12" stroke-width=".9"/></g>${blossom(-6.4, -8, 2.2, `fill="#FFF3F7"`)}`},
    // Forest: an embroidered trail patch, pines under a snowy peak, a stitched border
    {id: "set-trailpatch", name: "Trailblazer Patch", at: "pin", def: "#3E6B48", art: () => {
      const S = "M0 -9.6L8 -6.6V1Q8 6.6 0 9.6Q-8 6.6 -8 1V-6.6Z";
      const pine = (x, b, h, w) => `<path d="M${x} ${f(b - h)}L${f(x + w * .4)} ${f(b - h * .5)}H${f(x + w * .25)}L${f(x + w * .5)} ${b}H${f(x - w * .5)}L${f(x - w * .25)} ${f(b - h * .5)}H${f(x - w * .4)}Z" fill="#2F5A3A"/>`;
      return `<path d="${S}" fill="none" stroke="${INK}" stroke-width="4.4" stroke-linejoin="round"/><clipPath id="cpsSeaPatch"><path d="${S}"/></clipPath><path d="${S}" fill="#CFE8F0"/><g clip-path="url(#cpsSeaPatch)"><circle cx="3.6" cy="-4" r="2" fill="#FFD35A"/><path d="M-9 3L-2.4 -5.6L.8 -1.6L3.4 -3.6L9 3Z" fill="#A7B3C4"/><path d="M-2.4 -5.6L-4.2 -3.3L-2.8 -3.7L-1.4 -3Z" fill="#fff"/><path d="M-9 2.4Q0 .4 9 2.6V10H-9Z" ${WF}/>${pine(-4.4, 6, 7.4, 4.2)}${pine(4.4, 6.4, 6.2, 3.6)}${pine(.4, 7.4, 4.6, 3)}</g><path d="${S}" fill="none" ${WS("#3E6B48")} stroke-width="2"/><path d="${S}" transform="scale(.8)" fill="none" stroke="#F4EBD6" stroke-width=".6" stroke-dasharray="1 1"/>`; }},
    // Ocean: a little striped lighthouse, its lamp sweeping light out both ways
    {id: "set-lighthousepin", name: "Lighthouse Pin", at: "pin", def: "#E5484D", anim: true, box: [-8, -11, 8, 10], art: () => {
      const Tw = "M-3.4 -2.4H3.4L4.8 8.2H-4.8Z";
      return `${A("glow", `<path d="M2.4 -6.2L11 -9.6V-3.2ZM-2.4 -6.2L-11 -9.6V-3.2Z" fill="#FFE07A" opacity=".75"/>`, "animation-duration:2.2s")}
        <clipPath id="cpsSeaLh"><path d="${Tw}"/></clipPath><path d="${Tw}" fill="#FFFDF8"/><g clip-path="url(#cpsSeaLh)"><path d="M-6 .2H6V2.8H-6ZM-6 5H6V7.6H-6Z" ${WF}/></g><path d="${Tw}" fill="none" ${OUT(1.4)}/><path d="M-1.2 8.2V6.2Q0 5 1.2 6.2V8.2Z" fill="#3A3450"/>
        <rect x="-2.6" y="-8.4" width="5.2" height="5" rx=".6" fill="#FFE07A" ${OUT(1.1)}/><path d="M0 -8.2V-3.6" stroke="${INK}" stroke-opacity=".4" stroke-width=".6"/><rect x="-4.4" y="-3.6" width="8.8" height="1.6" rx=".6" fill="#3A3450" ${OUT(.9)}/>
        <path d="M-3.6 -8.2L0 -11.2L3.6 -8.2Z" ${WF} ${OUT(1.1)}/><circle cx="0" cy="-11.6" r=".7" fill="#3A3450"/><path d="M-2.4 -1.6V6.8" stroke="#fff" stroke-opacity=".5" stroke-width=".8"/>
        <path d="M-7.6 9.2q1.9 -1.6 3.8 0t3.8 0t3.8 0t3.8 0" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/><path d="M-7.6 9.2q1.9 -1.6 3.8 0t3.8 0t3.8 0t3.8 0" fill="none" stroke="#5AB4E8" stroke-width="1.2" stroke-linecap="round"/>`; }},
    // Sunset: a sandy starfish, freckled, a glint now and then
    {id: "set-starfishpin", name: "Sandy Starfish", at: "pin", def: "#FF8A5B", anim: true, art: () => {
      const pt = (r, a) => [f(r * Math.cos(a)), f(r * Math.sin(a))];
      let p = ""; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / 5, [ix, iy] = pt(3.6, a - Math.PI / 5), [ox, oy] = pt(13.6, a); p += `${i ? "L" : "M"}${ix} ${iy}Q${ox} ${oy} `; const [jx, jy] = pt(3.6, a + Math.PI / 5); p += `${jx} ${jy}`; }
      const dots = []; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; [2.6, 4.8].forEach(r => { const [x, y] = pt(r, a); dots.push(`<circle cx="${x}" cy="${y}" r=".75" fill="#FFE0C8"/>`); }); }
      return `<g transform="rotate(-12)"><path d="${p}Z" ${WF} ${OUT(1.5)}/>${dots.join("")}<circle r="1" fill="#FFE0C8"/><path d="M-1.6 -4.4L-.6 -6.6" stroke="#fff" stroke-opacity=".6" stroke-width=".8" stroke-linecap="round"/></g>${A("gemglint", spark(4.6, -4.6, 2.4), "animation-delay:-2.4s")}`; }}
  ];
  return {head: HEAD, face: FACE, neck: NECK, chest: CHEST};
});
