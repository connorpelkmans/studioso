/* ===== module: 98-comp-sets-holidays.js ===== */
/* Signature Sets made to match the newyear, lunarnewyear, valentines, stpatricks, easter, july4, thanksgiving, xmas themes (skins). Drawn with the shared kit (COMP_SET_KIT in 98-comp-sets.js),
   on the same anchors as every other set piece. */
COMP_SETS.push(
  {id: "nyegala", name: "Midnight Gala", theme: "Holidays", skins: ["newyear"], blurb: "A sequinned fascinator with a firework going off, alarm-clock specs at one to midnight, party streamers and a popper ready to pop.", pieces: ["set-sequinfascinator", "set-clockspecs", "set-partystreamers", "set-partypopper"]},
  {id: "liondance", name: "Lion Dance", theme: "Holidays", skins: ["lunarnewyear"], blurb: "The lion dancer's crown with its mirror and pom-poms, paper lantern lenses, a cord of lucky coins and plum blossom, and a red knot charm with a tassel.", pieces: ["set-liondancecrown", "set-lanternspecs", "set-luckycoins", "set-luckyknot"]},
  {id: "sweetheart", name: "Sweetheart", theme: "Holidays", skins: ["valentines"], blurb: "Heart boppers on springs, rose-tinted glasses with roses at the corners, a lace collar with a satin bow and a love letter sealed with a heart.", pieces: ["set-heartboppers", "set-rosetinted", "set-lacecollar", "set-loveletter"]},
  {id: "luckyclover", name: "Luck of the Clover", theme: "Holidays", skins: ["stpatricks"], blurb: "A rainbow arching from cloud to cloud, shamrock specs, a green ribbon with a gold horseshoe and the pot of gold at the end of it all.", pieces: ["set-rainbowband", "set-cloverspecs", "set-horseshoe", "set-potogold"]},
  {id: "egghunt", name: "Spring Egg Hunt", theme: "Holidays", skins: ["easter"], blurb: "A painted eggshell cap with a butterfly on top, bunny-eared specs, pastel bunting and a basket of eggs found in the grass.", pieces: ["set-eggshellcap", "set-bunnyspecs", "set-springbunting", "set-eggbasket"]},
  {id: "spangled", name: "Star-Spangled", theme: "Holidays", skins: ["july4"], blurb: "A tiara of stars on springs, stars-and-stripes shades, a glow-stick necklace for the fireworks and a sparkler that won't stop fizzing.", pieces: ["set-startiara", "set-flagshades", "set-glowsticks", "set-sparkler"]},
  {id: "harvesthearth", name: "Harvest Hearth", theme: "Holidays", skins: ["thanksgiving"], blurb: "A pumpkin beanie with its stem and a leaf, tortoiseshell specs with a maple leaf landed on them, a chunky cable-knit cowl and a slice of pie.", pieces: ["set-pumpkinbeanie", "set-tortoiseleaf", "set-cablecowl", "set-pumpkinpie"]},
  {id: "yuletide", name: "Twinkle Twinkle", theme: "Holidays", skins: ["xmas"], blurb: "Reindeer antlers strung with glowing lights, candy-cane specs, a holly garland with a jingle bell and a glass bauble that catches the light.", pieces: ["set-twinkleantlers", "set-candycanespecs", "set-hollycollar", "set-bauble"]}
);
COMP_SET_PARTS.push((K, T) => {
  const {OUT, INK} = K, {f, WF, WS, GOLD, GOLD_D, GOLD_L, SILVER, SILVER_D, BRASS, BRASS_D, A, line2, ny, along, band, bandD, arcP, star, spark, pair, bridge, temples, shine, rr, gem, pearl, heart, gear, tartan, puffs, bolt, feath, bell} = T;
  // a neck's slope at x (for things hung along it)
  const tilt = (hw, dip, x) => f(Math.atan(-2 * dip * x / (hw * hw)) * 180 / Math.PI);
  // a five-petal blossom
  const blossom = (x, y, r, fill, mid) => `<g transform="translate(${f(x)} ${f(y)})">${[0, 72, 144, 216, 288].map(a => `<ellipse cy="${f(-r * .55)}" rx="${f(r * .42)}" ry="${f(r * .55)}" transform="rotate(${a})" fill="${fill}" ${OUT(Math.max(.6, r * .26))}/>`).join("")}${[0, 72, 144, 216, 288].map(a => `<ellipse cy="${f(-r * .55)}" rx="${f(r * .3)}" ry="${f(r * .42)}" transform="rotate(${a})" fill="${fill}"/>`).join("")}<circle r="${f(r * .26)}" fill="${mid || GOLD}"/></g>`;
  // a little maple leaf
  const maple = (x, y, s, a, fill) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${a}) scale(${s})"><path d="M0 4.6V1.6M0 1.6L-1 2.4L-4.4 1.2L-3.6 .2L-5 -1.6L-3 -1.6L-3.4 -3.2L-1.4 -2.2L0 -4.8L1.4 -2.2L3.4 -3.2L3 -1.6L5 -1.6L3.6 .2L4.4 1.2L1 2.4Z" fill="${fill}" ${OUT(1.1 / s)} /><path d="M0 1.6V-3.4M0 0L-2.6 -1.2M0 0L2.6 -1.2" stroke="#fff" stroke-opacity=".45" stroke-width="${f(.6 / s)}" fill="none" stroke-linecap="round"/></g>`;

  /* ================= Head ================= */
  const head = [
    // New Year: a sequinned pillbox fascinator on a headband, a plume, and a little firework bursting beside it
    {id: "set-sequinfascinator", name: "Sequin Fascinator", def: "#3A2E6E", anim: true, icon: [12, .85], art: () => {
      const P = "M-8 0V-6.4Q0 -9.4 8 -6.4V0Q0 3 -8 0Z";
      let sq = ""; for (let y = -7; y <= 2; y += 2.2) for (let x = -8; x <= 8; x += 2.2) sq += `<circle cx="${f(x + (Math.round(y) % 2 ? 1.1 : 0))}" cy="${f(y)}" r=".75" fill="${(Math.round(x * 3 + y) % 3) ? "#fff" : GOLD_L}" opacity="${(Math.round(x + y) % 2) ? .55 : .3}"/>`;
      const burst = (n, r, col) => [...Array(n)].map((_, i) => { const a = i * 2 * Math.PI / n; const d = `M${f(r * .35 * Math.cos(a))} ${f(r * .35 * Math.sin(a))}L${f(r * Math.cos(a))} ${f(r * Math.sin(a))}`; return `<path d="${d}" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/><path d="${d}" stroke="${col}" stroke-width="1" stroke-linecap="round"/><circle cx="${f(r * 1.16 * Math.cos(a))}" cy="${f(r * 1.16 * Math.sin(a))}" r=".9" fill="${col}" ${OUT(.6)}/>`; }).join("");
      return `${line2("M-16.4 3.6Q0 -4.4 16.4 3.6", 1.8, WS("#3A2E6E"))}
        <g transform="translate(-11.4 -10.4)">${A("ring", `${burst(10, 5, "#FF7AC8")}${burst(8, 2.6, GOLD_L)}<circle r="1" fill="#fff"/>`, "animation-duration:2.6s")}</g>
        <g transform="translate(4.4 -3.2) rotate(12) scale(1.2)">
          ${feath(-3, -6.6, -24, 11, 3.2, `fill="${GOLD}"`)}${feath(-1, -6.8, -4, 9.4, 2.8, `fill="#E4E8EF"`)}
          <clipPath id="cpsHolFsc"><path d="${P}"/></clipPath><path d="${P}" ${WF}/><g clip-path="url(#cpsHolFsc)">${sq}<path d="M-8 -2.6Q0 0 8 -2.6V1Q0 3.6 -8 1Z" fill="${GOLD}"/></g><path d="${P}" fill="none" ${OUT(2)}/>
          <ellipse cx="0" cy="-6.6" rx="8" ry="2.4" ${WF} ${OUT(1.6)}/><ellipse cx="0" cy="-6.6" rx="6" ry="1.3" fill="#fff" opacity=".16"/>
          ${star(4.6, -2.2, 2.8, GOLD, 1)}<circle cx="4.6" cy="-2.2" r=".8" fill="#fff"/>${A("gemglint", spark(-4.4, -4.4, 2.2), "animation-delay:-1.6s")}
        </g>`; }},
    // Lunar New Year: the lion dancer's head worn as a crown: red and gold, a mirror on the brow, a fur trim, a horn and two pom-poms
    {id: "set-liondancecrown", name: "Lion Dance Crown", def: "#D7263D", anim: true, icon: [12, .85], art: () => {
      const D = "M-15 2C-16 -9.6 -9 -16.4 0 -16.4S16 -9.6 15 2Q0 -1 -15 2Z";
      const pom = (x, d) => `<g transform="translate(${x} -11.6)">${A("bob", `${line2(`M0 0Q${f(Math.sign(x) * 2)} -3 ${f(Math.sign(x) * 1.4)} -6`, .8, GOLD)}${puffs([[f(Math.sign(x) * 1.4), -7.6, 2.4]], `fill="#FF9A3C"`)}<circle cx="${f(Math.sign(x) * 1.4 - .8)}" cy="-8.4" r=".7" fill="#fff" opacity=".7"/>`, `animation-delay:${d}s;animation-duration:1.6s`)}</g>`;
      return `${pom(-13.6, 0)}${pom(13.6, -.8)}
        <path d="M-2.2 -15.4Q-1.6 -21.6 0 -22.6Q1.6 -21.6 2.2 -15.4Z" fill="${GOLD}" ${OUT(1.4)}/><path d="M-.7 -17.6Q-.4 -20 0 -20.8" stroke="#fff" stroke-width=".7" stroke-linecap="round"/>
        <path d="${D}" ${WF} ${OUT(2.4)}/><path d="M-10 -11.6Q-6 -9.4 -4.4 -6.2M10 -11.6Q6 -9.4 4.4 -6.2" fill="none" stroke="${GOLD}" stroke-width="1.1" stroke-linecap="round"/><path d="M-12.4 -6.4q1.6 -.4 2.2 1.2q-.2 1.6 -1.8 1.2M12.4 -6.4q-1.6 -.4 -2.2 1.2q.2 1.6 1.8 1.2" fill="none" stroke="${GOLD}" stroke-width=".9" stroke-linecap="round"/><path d="M-8.4 -13.4Q-10.8 -9.6 -11.6 -5" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="1.8" stroke-linecap="round"/>
        ${puffs([[-7.4, -9.6, 2.6], [-4, -10.6, 2.2], [4, -10.6, 2.2], [7.4, -9.6, 2.6]], `fill="#FFF8F0"`)}
        <circle cx="0" cy="-8.2" r="3.4" fill="${GOLD}" ${OUT(1.4)}/><circle cx="0" cy="-8.2" r="2.2" fill="${SILVER}"/><path d="M-1.2 -9.2l1.4 -.9" stroke="#fff" stroke-width=".8" stroke-linecap="round"/>${A("gemglint", spark(.6, -8.8, 2.2), "animation-delay:-2.2s")}
        ${puffs([-13.4, -9.6, -5.8, -1.9, 1.9, 5.8, 9.6, 13.4].map(x => [x, f(1.6 - .9 * (1 - x * x / 200)), 2.2]), `fill="#FFF8F0"`)}${[-11.6, -3.8, 3.8, 11.6].map(x => `<circle cx="${x}" cy="${f(.6 - .9 * (1 - x * x / 200))}" r=".8" fill="#E8DCC8"/>`).join("")}`; }},
    // Valentine's: heart boppers, two hearts on springs over a headband, a little heart floating up between them
    {id: "set-heartboppers", name: "Heart Boppers", def: "#FF4F8B", anim: true, icon: [12, .85], art: () => {
      const spring = s => { let d = `M${f(s * 6.4)} -1`; for (let k = 0; k < 6; k++) d += `L${f(s * (6.4 + .7 * (k + 1)) + (k % 2 ? -1.1 : 1.1))} ${f(-1 - 1.9 * (k + 1))}`; return d; };
      const top = s => `${line2(spring(s), .8, SILVER)}${heart(s * 11.4, -16.8, 5, WF, 1.6)}<path d="M${f(s * 11.4 - 3.6)} -18.4q.8 -2 2.6 -1.8" fill="none" stroke="#fff" stroke-width="1.1" stroke-linecap="round" opacity=".85"/>`;
      return `${A("swing", top(-1), "transform-origin:80% 100%;animation-duration:1.4s")}${A("swing", top(1), "transform-origin:20% 100%;animation-duration:1.4s;animation-delay:-.7s")}
        <g transform="translate(0 -9)">${A("rise", heart(0, 0, 2, `fill="#FFB3CB"`, .9), "animation-duration:2.4s")}</g>
        ${line2("M-16.4 3.6Q0 -4.6 16.4 3.6", 2, WS("#FF4F8B"))}<path d="M-12 .2Q0 -4 12 .2" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width=".8" stroke-linecap="round"/>`; }},
    // St. Patrick's: a rainbow arching over the head from cloud to cloud, gold glinting at one end
    {id: "set-rainbowband", name: "Over the Rainbow", def: "#2FA84F", anim: true, icon: [10, .85], art: () => {
      const arc = r => `M${f(-r)} -1A${f(r)} ${f(r * 1.02)} 0 0 1 ${f(r)} -1`, cols = ["#E5484D", "#FF9A3C", "#FFD35A", "#4CB782", "#5A95FF", "#8E6BE0"];
      return `${line2("M-16.4 3.6Q0 -4.6 16.4 3.6", 1.8, WS("#2FA84F"))}
        <path d="${arc(11.6)}" fill="none" stroke="${INK}" stroke-width="13.2"/>${cols.map((c, i) => `<path d="${arc(16.2 - i * 1.84)}" fill="none" stroke="${c}" stroke-width="1.9"/>`).join("")}<path d="${arc(15.4)}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width=".6"/>
        ${puffs([[-15.4, -1.4, 3.2], [-11.4, -.6, 2.8], [-13.6, -4.4, 2.8], [-18.6, .4, 2.2]], `fill="#FFFFFF"`)}${puffs([[15.4, -1.4, 3.2], [11.4, -.6, 2.8], [13.6, -4.4, 2.8], [18.6, .4, 2.2]], `fill="#FFFFFF"`)}
        ${[[12.6, 2.6], [15.6, 3.2], [14, 4.4]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.5" fill="${GOLD}" ${OUT(.8)}/>`).join("")}${A("gemglint", spark(16.4, 1.6, 2.4), "animation-delay:-1s")}
        <g transform="translate(-14.2 1.6) scale(.5)">${[0, 120, 240].map(a => heart(0, -2.4, 2.4, WF, 1.4).replace("<path", `<path transform="rotate(${a})"`)).join("")}</g>`; }},
    // Easter: the top of a painted egg worn as a cap, its cracked edge round the brow, a butterfly resting on it
    {id: "set-eggshellcap", name: "Eggshell Cap", def: "#B79CFF", anim: true, icon: [10, .85], art: () => {
      const E = "M-14.8 2.4C-16 -9.4 -8.4 -21 0 -21C8.4 -21 16 -9.4 14.8 2.4L12.2 -.8L9.4 3L6.4 -.6L3.2 3.4L0 -.4L-3.2 3.4L-6.4 -.6L-9.4 3L-12.2 -.8Z";
      return `<clipPath id="cpsHolEgg"><path d="${E}"/></clipPath><path d="${E}" ${WF}/>
        <g clip-path="url(#cpsHolEgg)"><path d="M-17 -10.4L-13 -13L-9 -10.4L-5 -13L-1 -10.4L3 -13L7 -10.4L11 -13L15 -10.4L17 -13V-8.4L15 -5.8L11 -8.4L7 -5.8L3 -8.4L-1 -5.8L-5 -8.4L-9 -5.8L-13 -8.4L-17 -5.8Z" fill="#FFE07A" ${OUT(.8)}/><path d="M-17 -3.4Q0 -5.4 17 -3.4V-1Q0 -3 -17 -1Z" fill="#8FD9B6" ${OUT(.7)}/>${[[-6.4, -16.4], [0, -17.6], [6.4, -16.4], [-11.4, -15], [11.4, -15]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="1.2" fill="${i % 2 ? "#fff" : "#FF9AB8"}"/>`).join("")}${[-10, -5, 0, 5, 10].map(x => `<circle cx="${x}" cy="${f(.4 - Math.abs(x) * .04)}" r=".8" fill="#fff" opacity=".8"/>`).join("")}<path d="M-8.6 -16Q-12 -11 -12.4 -5.6" stroke="#fff" stroke-opacity=".5" stroke-width="2" fill="none" stroke-linecap="round"/></g>
        <path d="${E}" fill="none" ${OUT(2.4)}/><path d="M9.4 -13.6l1.6 1.8l-1 1.6" fill="none" stroke="${INK}" stroke-opacity=".45" stroke-width=".8" stroke-linecap="round"/>
        <g transform="translate(-4.6 -20.6) rotate(-12)">${A("flap", `<path d="M0 0Q-4.6 -5 -5.6 -1.4Q-5.4 1.2 0 .4Q-4 1.6 -3 3.6Q-1 4.4 0 .6Z" fill="#FFB3CB" ${OUT(1)}/><circle cx="-3.4" cy="-1.4" r=".7" fill="#fff" opacity=".8"/>`, "transform-origin:100% 50%;animation-duration:.5s")}${A("flap", `<path d="M0 0Q4.6 -5 5.6 -1.4Q5.4 1.2 0 .4Q4 1.6 3 3.6Q1 4.4 0 .6Z" fill="#FFB3CB" ${OUT(1)}/><circle cx="3.4" cy="-1.4" r=".7" fill="#fff" opacity=".8"/>`, "transform-origin:0% 50%;animation-duration:.5s")}<path d="M0 -1.6V2.4" stroke="${INK}" stroke-width="1.4" stroke-linecap="round"/><path d="M0 -1.6Q-1 -3.6 -2 -4M0 -1.6Q1 -3.6 2 -4" stroke="${INK}" stroke-width=".6" fill="none" stroke-linecap="round"/></g>`; }},
    // Fourth of July: a striped tiara with stars on springs and a big star in the middle
    {id: "set-startiara", name: "Star-Spangled Tiara", def: "#2E4A9A", anim: true, icon: [12, .85], art: () => {
      const T = "M-16 -1.2Q0 -5.6 16 -1.2V3.2Q0 -1.2 -16 3.2Z";
      const st = (x, y, r, col, d) => `${line2(`M${f(x * .55)} -2.6Q${f(x * .9)} ${f(y * .5)} ${x} ${f(y + r * .6)}`, .7, SILVER)}${A("swing", `${star(x, y, r, col, 1.2)}<path d="M${f(x - r * .3)} ${f(y - r * .2)}l${f(r * .2)} ${f(-r * .3)}" stroke="#fff" stroke-width=".7" stroke-linecap="round"/>`, `transform-origin:50% 100%;animation-duration:1.5s;animation-delay:${d}s`)}`;
      return `${st(-12.4, -11.4, 3.2, "#E5484D", -.3)}${st(12.4, -11.4, 3.2, "#E5484D", -.9)}${st(-6.4, -16.4, 2.8, "#fff", -.6)}${st(6.4, -16.4, 2.8, "#fff", 0)}
        <path d="M0 -4V-12" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/><path d="M0 -4V-12" stroke="${SILVER}" stroke-width="1"/>${star(0, -15.4, 5.6, "var(--cp-wear,#2E4A9A)", 1.6).replace('fill="var(--cp-wear,#2E4A9A)"', WF)}${star(0, -15, 2.2, "#fff")}${A("gemglint", spark(2.6, -18.6, 2.4), "animation-delay:-2.4s")}
        <clipPath id="cpsHolTia"><path d="${T}"/></clipPath><path d="${T}" fill="#fff"/><g clip-path="url(#cpsHolTia)">${[-15, -9, -3, 3, 9, 15].map(x => `<path d="M${x} -8V6" stroke="#E5484D" stroke-width="3" transform="rotate(28 ${x} 0)"/>`).join("")}</g><path d="${T}" fill="none" ${OUT(1.8)}/>`; }},
    // Thanksgiving: a pumpkin-orange knit beanie, ribbed like a pumpkin, with a stem, a curling vine and a leaf on top
    {id: "set-pumpkinbeanie", name: "Pumpkin Beanie", def: "#F08A3C", icon: [10, .85], art: () => {
      const D = "M-14.6 0C-15.6 -11 -8.4 -17.4 0 -17.4S15.6 -11 14.6 0Z", C = "M-15.8 -3.4Q0 -6.4 15.8 -3.4V3.4Q0 .4 -15.8 3.4Z";
      return `<path d="M-.6 -16.6Q-2 -20.6 -.2 -23.4L2.6 -22.6Q1.2 -20.4 1.8 -16.6Z" fill="#7A5230" ${OUT(1.3)}/>${line2("M1.4 -20.6Q5 -23.4 6.4 -21Q7 -19 5.2 -19.4", .7, "#4C9A3C")}
        <path d="${D}" ${WF} ${OUT(2.4)}/>${[-9.4, -4.6, 0, 4.6, 9.4].map(x => `<path d="M${f(x * .5)} -17Q${f(x * 1.36)} -10 ${x} -3.6" fill="none" stroke="${INK}" stroke-opacity=".2" stroke-width="1.3" stroke-linecap="round"/>`).join("")}<path d="M-8.4 -13Q-11 -8 -11.2 -4" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="2" stroke-linecap="round"/>
        ${[-7, -2.3, 2.3, 7].map(x => `<path d="M${f(x - 1)} -12.4l1 1.2l1 -1.2M${f(x - 1)} -8.4l1 1.2l1 -1.2" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width=".7" stroke-linecap="round"/>`).join("")}
        <path d="${C}" ${WF} ${OUT(2)}/><path d="${C}" fill="${INK}" opacity=".12"/>${[-13.6, -11, -8.4, -5.8, -3.2, -.6, 2, 4.6, 7.2, 9.8, 12.4].map(x => `<path d="M${x} ${f(-4 + x * x * .0055)}V${f(2.6 + x * x * .0055)}" stroke="${INK}" stroke-opacity=".22" stroke-width=".9" stroke-linecap="round"/>`).join("")}
        <path d="M3.4 -18.6Q7.6 -22.4 11.4 -19.4Q9 -15.6 3.4 -18.6Z" fill="#5DB04A" ${OUT(1.2)}/><path d="M4.4 -18.6Q7.6 -19.6 10 -19.4" stroke="#2F7A2C" stroke-width=".7" fill="none" stroke-linecap="round"/>`; }},
    // Christmas: reindeer antlers on a headband, a string of lights wound round them, holly and a bell in the middle
    {id: "set-twinkleantlers", name: "Twinkle Antlers", def: "#9C6B3E", anim: true, icon: [12, .85], art: () => {
      const ant = "M6 -.4Q7 -8 10.4 -13Q12.4 -16.4 11.8 -21.4M8.8 -8.2Q12.8 -8.2 15.8 -12.2M10.8 -14.2Q7.6 -16.4 7.8 -19.8";
      const wire = "M7.2 -4.6Q11.4 -3.6 15 -11M12.4 -9.4Q14.6 -14.6 9.2 -18.4";
      const bulbs = s => [[9.6, -3.4, 0], [12.9, -5.6, 1], [13.1, -13.4, 2]].map(([x, y, k]) => { const c = (s > 0 ? ["#FF5C5C", "#FFD35A", "#5CD6FF"] : ["#7CF08A", "#5CD6FF", "#FF5C5C"])[k], d = f(-(k * .6 + (s > 0 ? 0 : .3))); return `<g transform="translate(${f(s * x)} ${y})">${A("glow", `<circle cy="1.6" r="3.4" fill="${c}" opacity=".6"/>`, `animation-delay:${d}s;animation-duration:1.8s`)}<rect x="-.9" y="-1.2" width="1.8" height="1.4" rx=".3" fill="#2F5A34" ${OUT(.5)}/><ellipse cy="1.7" rx="1.6" ry="2.1" fill="${c}" ${OUT(.8)}/><circle cx="-.5" cy="1.1" r=".5" fill="#fff"/></g>`; }).join("");
      return `${[1, -1].map(s => `<g transform="scale(${s} 1)">${line2(ant, 2.8, WS("#9C6B3E"))}<path d="M7 -3Q8 -9 10.6 -12.6" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width=".9" stroke-linecap="round"/><path d="${wire}" fill="none" stroke="#2F5A34" stroke-width=".9" stroke-linecap="round"/></g>${bulbs(s)}`).join("")}
        ${line2("M-16.4 3.6Q0 -4.6 16.4 3.6", 2, "#C21837")}
        <path d="M0 -2.2Q-4.6 -5.6 -7 -3Q-4.6 -1 0 -2.2Z" fill="#2F8F4E" ${OUT(1)}/><path d="M0 -2.2Q4.6 -5.6 7 -3Q4.6 -1 0 -2.2Z" fill="#2F8F4E" ${OUT(1)}/>${[[-1.3, -3.2], [1.3, -3.2], [0, -4.8]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.3" fill="#E5303F" ${OUT(.7)}/>`).join("")}<circle cx="-.4" cy="-5.2" r=".4" fill="#fff"/>`; }}
  ];

  /* ================= Eyewear ================= */
  const face = [
    // New Year: round alarm-clock specs, bells on top and the hands at one minute to midnight
    {id: "set-clockspecs", name: "Countdown Specs", def: "#F5C542", art: g => {
      const r = Math.min(g.R * 1.02, g.gap / 2 - .6);
      const ticks = [...Array(12)].map((_, i) => { const a = i * Math.PI / 6, q = i % 3 ? .8 : .66; return `<path d="M${f(r * .86 * Math.sin(a))} ${f(-r * .86 * Math.cos(a))}L${f(r * q * Math.sin(a))} ${f(-r * q * Math.cos(a))}" stroke="${INK}" stroke-opacity=".55" stroke-width="${i % 3 ? .6 : 1}" stroke-linecap="round"/>`; }).join("");
      const bellA = s => `<g transform="translate(${f(r * .7)} ${f(-r * .9)}) rotate(36) scale(${f(r / 7.6)})"><path d="M-3 .6Q-3 -3.4 0 -3.4Q3 -3.4 3 .6Z" ${WF} ${OUT(1.1)}/><circle cy="-4.2" r=".9" ${WF} ${OUT(.7)}/><path d="M-1.6 -1.8q.6 -.9 1.6 -1" stroke="#fff" stroke-width=".7" fill="none" stroke-linecap="round"/></g>`;
      return `${temples(g, 1.4, WS("#F5C542"))}${bridge(g, 2, 1.4, WS("#F5C542"))}${pair(g, (R, s) => `${bellA(s)}<circle r="${f(r)}" fill="#F4F0FF" fill-opacity=".22" stroke="${INK}" stroke-width="4"/><circle r="${f(r)}" fill="none" ${WS("#F5C542")} stroke-width="1.9"/>${ticks}${shine(r)}`)}
        <g transform="translate(${g.rx} ${g.y})"><path d="M0 0L${f(-r * .1)} ${f(-r * .6)}M0 0L${f(-r * .05)} ${f(-r * .42)}" stroke="${INK}" stroke-opacity=".75" stroke-width=".9" stroke-linecap="round"/><circle r=".8" fill="#E5484D"/></g>`; }},
    // Lunar New Year: red paper lanterns for lenses, gold caps and ribs, and a short gold tassel under each
    {id: "set-lanternspecs", name: "Lantern Lenses", def: "#E5303F", anim: true, art: g => {
      const rx = Math.min(g.R * 1.05, g.gap / 2 - .7), ry = g.R * .9, cw = f(rx * .5);
      return `${line2(`M${f(g.lx + rx * .5)} ${f(g.y - ry - 1)}Q${g.mx} ${f(g.y - ry - 3.6)} ${f(g.rx - rx * .5)} ${f(g.y - ry - 1)}`, 1, "#C21837")}<circle cx="${g.mx}" cy="${f(g.y - ry - 2.4)}" r="1.1" fill="${GOLD}" ${OUT(.6)}/>${temples(g, 1, "#C21837")}
        ${pair(g, () => `<g>${A("swing", `<path d="M0 ${f(ry + .6)}V${f(ry + 2.2)}" stroke="${GOLD_D}" stroke-width=".8"/><path d="M-1.1 ${f(ry + 2)}H1.1L1.5 ${f(ry + 5)}H-1.5Z" fill="${GOLD}" ${OUT(.7)}/>`, "transform-origin:50% 0%;animation-duration:1.8s")}</g>
          <ellipse rx="${f(rx)}" ry="${f(ry)}" ${WF} fill-opacity=".38" stroke="${INK}" stroke-width="3.8"/><ellipse rx="${f(rx)}" ry="${f(ry)}" fill="none" ${WS("#E5303F")} stroke-width="1.7"/>
          <path d="M${f(-rx * .55)} ${f(-ry * .82)}Q${f(-rx * .82)} 0 ${f(-rx * .55)} ${f(ry * .82)}M${f(rx * .55)} ${f(-ry * .82)}Q${f(rx * .82)} 0 ${f(rx * .55)} ${f(ry * .82)}" fill="none" stroke="${GOLD}" stroke-width=".7" opacity=".85"/>
          <rect x="${-cw}" y="${f(-ry - 1.4)}" width="${f(cw * 2)}" height="2.2" rx=".6" fill="${GOLD}" ${OUT(.9)}/><rect x="${-cw}" y="${f(ry - .8)}" width="${f(cw * 2)}" height="2.2" rx=".6" fill="${GOLD}" ${OUT(.9)}/>${shine(rx * .9)}`)}`; }},
    // Valentine's: rose-tinted glasses, rose-gold wire, a rose in bloom at each top corner
    {id: "set-rosetinted", name: "Rose-Tinted Glasses", def: "#FF5C8A", art: g => {
      const r = Math.min(g.R, g.gap / 2 - .7), RG = "#E8A18F";
      const rose = `<g transform="translate(${f(r * .82)} ${f(-r * .8)}) scale(${f(Math.max(.8, r / 7.4))})"><path d="M-.6 1.6Q-4 3.6 -4.6 1.2Q-2.4 -.2 -.6 1.6ZM.8 1.8Q3.6 4.2 4.8 2Q3 .2 .8 1.8Z" fill="#4CB782" ${OUT(.8)}/><circle r="2.5" ${WF} ${OUT(1)}/><path d="M-.2 -.2Q.6 -1.2 1 0Q.8 1.2 -.4 1.1Q-1.6 .8 -1.3 -.6Q-1 -1.8 .6 -1.8" fill="none" stroke="${INK}" stroke-opacity=".45" stroke-width=".6" stroke-linecap="round"/><circle cx="-.9" cy="-1.2" r=".5" fill="#fff" opacity=".7"/></g>`;
      return `${temples(g, 1, RG)}${bridge(g, 2.2, 1, RG)}${pair(g, () => `<circle r="${f(r)}" fill="#FF8FB1" fill-opacity=".4" stroke="${INK}" stroke-width="3"/><circle r="${f(r)}" fill="none" stroke="${RG}" stroke-width="1.1"/>${shine(r)}${heart(f(r * .32), f(r * .34), f(r * .14), `fill="#fff" opacity=".55"`)}${rose}`)}`; }},
    // St. Patrick's: three-leaf shamrock frames, a little stem curling off each
    {id: "set-cloverspecs", name: "Shamrock Specs", def: "#2FA84F", art: g => {
      const R = Math.min(g.R * 1.06, (g.gap / 2 - .6) / .9);
      let d = ""; for (let i = 0; i <= 72; i++) { const t = i / 72 * 2 * Math.PI, q = R * (.58 + .46 * Math.abs(Math.cos(1.5 * (t + Math.PI / 2)))); d += (i ? "L" : "M") + f(q * Math.cos(t)) + " " + f(q * Math.sin(t)); }
      return `${bridge(g, 1.6, 1.4, WS("#2FA84F"))}${temples(g, 1.4, WS("#2FA84F"))}${pair(g, () => `${line2(`M${f(R * .12)} ${f(R * .6)}Q${f(R * .3)} ${f(R * 1.2)} ${f(R * .9)} ${f(R * 1.16)}`, 1, "#2F7A2C")}<path d="${d}Z" fill="#DFFFE6" fill-opacity=".22" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="${d}Z" fill="none" ${WS("#2FA84F")} stroke-width="1.9" stroke-linejoin="round"/>${shine(R * .8)}`)}`; }},
    // Easter: round specs with a bunny's ears popping up over each lens, pink inside
    {id: "set-bunnyspecs", name: "Bunny Specs", def: "#FFFFFF", art: g => {
      const r = Math.min(g.R, g.gap / 2 - .7), k = Math.max(.85, r / 7);
      const ear = (x, a) => `<g transform="translate(${f(x)} ${f(-r * .78)}) rotate(${a}) scale(${f(k)})"><path d="M-1.9 .6Q-2.8 -6.8 0 -8.2Q2.8 -6.8 1.9 .6Z" ${WF} ${OUT(1.3)}/><path d="M-.9 -.4Q-1.4 -5.4 0 -6.6Q1.4 -5.4 .9 -.4Z" fill="#FFB3CB"/></g>`;
      return `${temples(g, 1.3, "#B79CFF")}${bridge(g, 2, 1.3, "#B79CFF")}${pair(g, () => `${ear(-r * .38, -14)}${ear(r * .38, 18)}<circle r="${f(r)}" fill="#F3EEFF" fill-opacity=".22" stroke="${INK}" stroke-width="3.8"/><circle r="${f(r)}" fill="none" stroke="#B79CFF" stroke-width="1.8"/>${shine(r)}`)}`; }},
    // Fourth of July: shades with stars on the left lens and stripes on the right
    {id: "set-flagshades", name: "Stars & Stripes Shades", def: "#F4F6FA", art: g => {
      const w = Math.min(g.R * 1.1, g.gap / 2 - .5), h = g.R * .78;
      const L = s => `M${f(-w * s)} ${f(-h)}H${f(w * s)}Q${f(w * 1.08 * s)} ${f(-h)} ${f(w * 1.02 * s)} ${f(-h * .4)}Q${f(w * .9 * s)} ${f(h * .9)} ${f(w * .2 * s)} ${f(h)}H${f(-w * .4 * s)}Q${f(-w * s)} ${f(h)} ${f(-w * s)} ${f(h * .2)}Z`;
      const stars = [[-.5, -.45], [.15, -.5], [.6, .05], [-.2, .25], [-.65, .4], [.25, .6]].map(([x, y]) => star(f(g.lx + x * w), f(g.y + y * h), f(Math.max(1.1, w * .17)), "#fff")).join("");
      let stripes = ""; for (let i = 0; i < 4; i++) stripes += `<rect x="${f(g.rx - w - 1)}" y="${f(g.y - h + i * h * .5)}" width="${f(w * 2.2 + 2)}" height="${f(h * .25)}" fill="#fff" opacity=".9"/>`;
      return `${temples(g, 1.6, WS("#F4F6FA"))}${line2(`M${f(g.lx + w)} ${f(g.y - h * .55)}Q${g.mx} ${f(g.y - h * 1.1)} ${f(g.rx - w)} ${f(g.y - h * .55)}`, 1.6, WS("#F4F6FA"))}
        <clipPath id="cpsHolUsL"><path transform="translate(${g.lx} ${g.y})" d="${L(-1)}"/></clipPath><clipPath id="cpsHolUsR"><path transform="translate(${g.rx} ${g.y})" d="${L(1)}"/></clipPath>
        <path transform="translate(${g.lx} ${g.y})" d="${L(-1)}" fill="#2E4A9A" fill-opacity=".88"/><g clip-path="url(#cpsHolUsL)">${stars}</g>
        <path transform="translate(${g.rx} ${g.y})" d="${L(1)}" fill="#E5303F" fill-opacity=".88"/><g clip-path="url(#cpsHolUsR)">${stripes}</g>
        ${[[g.lx, -1], [g.rx, 1]].map(([x, s]) => `<path transform="translate(${x} ${g.y})" d="${L(s)}" fill="none" stroke="${INK}" stroke-width="4.2" stroke-linejoin="round"/><path transform="translate(${x} ${g.y})" d="${L(s)}" fill="none" ${WS("#F4F6FA")} stroke-width="2" stroke-linejoin="round"/><path transform="translate(${x} ${g.y})" d="M${f(-w * .6)} ${f(-h * .45)}q${f(w * .3)} ${f(-h * .35)} ${f(w * .75)} ${f(-h * .3)}" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.3" stroke-linecap="round"/>`).join("")}`; }},
    // Thanksgiving: round tortoiseshell specs, a maple leaf landed on one corner
    {id: "set-tortoiseleaf", name: "Falling Leaf Specs", def: "#8A5A36", art: g => {
      const r = Math.min(g.R * 1.02, g.gap / 2 - .6), lens = rr(-r, -r * .9, r * 2, r * 1.8, r * .75);
      return `${temples(g, 1.6, WS("#8A5A36"))}${bridge(g, 1.8, 1.6, WS("#8A5A36"))}${pair(g, (R, s) => `<path d="${lens}" fill="#FFD9A0" fill-opacity=".2" stroke="${INK}" stroke-width="4.6"/><path d="${lens}" fill="none" ${WS("#8A5A36")} stroke-width="2.6"/><path d="${lens}" fill="none" stroke="#4A2A14" stroke-width="2.6" stroke-dasharray="1.4 2.2 .7 3.1" opacity=".7"/><path d="${lens}" fill="none" stroke="#E0A050" stroke-width="1.4" stroke-dasharray=".8 4.2" stroke-dashoffset="2" opacity=".8"/>${shine(r)}`)}${maple(g.rx + r * .78, g.y - r * .82, f(Math.max(.75, r / 8.4)), 24, "#E5622E")}`; }},
    // Christmas: candy-cane frames, striped red and white, the temples hooked like canes
    {id: "set-candycanespecs", name: "Candy Cane Specs", def: "#E5303F", art: g => {
      const r = Math.min(g.R, g.gap / 2 - .7), hk = Math.min(3.6, g.ext + 1);
      const cane = d => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="4.4" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path d="${d}" fill="none" ${WS("#E5303F")} stroke-width="2.4" stroke-dasharray="1.5 1.5"/>`;
      return `${cane(`M${f(g.lx + r * .95)} ${f(g.y - r * .3)}Q${g.mx} ${f(g.y - r * .3 - 2.2)} ${f(g.rx - r * .95)} ${f(g.y - r * .3)}`)}${pair(g, () => `${cane(`M${f(r * .96)} ${f(-r * .3)}Q${f(r + hk)} ${f(-r * .5)} ${f(r + hk * .9)} ${f(-r * .9)}Q${f(r + hk * .7)} ${f(-r - 2.6)} ${f(r + hk * .1)} ${f(-r - 1.4)}`)}<circle r="${f(r)}" fill="#FFF4F4" fill-opacity=".2"/>${cane(`M0 ${f(-r)}A${f(r)} ${f(r)} 0 1 1 ${f(-.01)} ${f(-r)}Z`)}${shine(r)}`)}`; }}
  ];

  /* ================= Neckwear ================= */
  const neck = [
    // New Year: party streamers twisted round the neck, curls hanging down the front, confetti caught in them
    {id: "set-partystreamers", name: "Party Streamers", def: "#F5C542", anim: true, icon: [-6, .85], art: hw => {
      const wave = (ph, amp) => { let d = ""; for (let i = 0; i <= 24; i++) { const x = -hw - .4 + (2 * hw + .8) * i / 24; d += (i ? "L" : "M") + f(x) + " " + f(+ny(hw, -2.2, 3.2, x) + amp * Math.sin(x * .62 + ph)); } return d; };
      const curl = (x, y, col, n) => { let d = `M${f(x)} ${f(y)}`; for (let k = 0; k < n; k++) d += `q${k % 2 ? -2.6 : 2.6} 1.4 0 2.8`; return line2(d, 1.1, col); };
      const a = f(hw * .42), ya = ny(hw, -2.2, 3.2, -hw * .42), yb = ny(hw, -2.2, 3.2, hw * .2);
      const conf = [[-hw * .7, 4.6, "#FF7AC8", 30], [hw * .55, 5.2, "#5CD6FF", -20], [-hw * .1, 7.6, GOLD, 60], [hw * .85, .6, "#fff", 10]];
      return `${line2(wave(0, 1.2), 1.5, "#FF7AC8")}${line2(wave(3.1, 1.2), 1.5, WS("#F5C542"))}
        <g transform="translate(${-a} ${ya})">${A("swing", curl(0, 0, WS("#F5C542"), 5), "animation-duration:1.7s")}</g>
        <g transform="translate(${f(hw * .2)} ${yb})">${A("swing", curl(0, 0, "#FF7AC8", 4), "animation-duration:1.5s;animation-delay:-.6s")}</g>
        ${conf.map(([x, y, c, r]) => `<rect x="${f(x - 1)}" y="${f(y - .6)}" width="2" height="1.2" rx=".3" fill="${c}" ${OUT(.6)} transform="rotate(${r} ${f(x)} ${y})"/>`).join("")}`; }},
    // Lunar New Year: a red cord with gold coins and plum blossoms
    {id: "set-luckycoins", name: "Plum Blossom Coins", def: "#D7263D", icon: [-8, .85], art: hw => {
      const coin = (x, y, r) => `<g transform="translate(${f(x)} ${f(y)})"><circle r="${r}" fill="${GOLD}" ${OUT(1.2)}/><circle r="${f(r * .72)}" fill="none" stroke="${GOLD_D}" stroke-width=".7"/><rect x="${f(-r * .26)}" y="${f(-r * .26)}" width="${f(r * .52)}" height="${f(r * .52)}" fill="#8E1A25" ${OUT(.6)}/>${[0, 90, 180, 270].map(a => `<circle cy="${f(-r * .5)}" r=".45" fill="${GOLD_D}" transform="rotate(${a})"/>`).join("")}<path d="M${f(-r * .6)} ${f(-r * .45)}q${f(r * .3)} ${f(-r * .35)} ${f(r * .6)} ${f(-r * .45)}" stroke="#fff" stroke-width=".7" fill="none" stroke-linecap="round"/></g>`;
      const s = f(hw * .46), ys = ny(hw, -2, 4, hw * .46);
      return `${line2(arcP(hw, -2, 4, 1), 1.4, WS("#D7263D"))}${[-1, 1].map(k => `<path d="M${f(k * s)} ${ys}v3" stroke="#8E1A25" stroke-width="1"/>`).join("")}<path d="M0 2V4.4" stroke="#8E1A25" stroke-width="1"/>
        ${coin(-s, +ys + 5.4, 3)}${coin(s, +ys + 5.4, 3)}${coin(0, 8.6, 4)}
        ${[-hw * .24, hw * .24].map(x => blossom(x, +ny(hw, -2, 4, x) + .2, 3.2, "#FFB3CB", "#E5303F")).join("")}${[-hw * .72, hw * .72].map(x => `<circle cx="${f(x)}" cy="${ny(hw, -2, 4, x)}" r="1.3" fill="#E5303F" ${OUT(.8)}/>`).join("")}`; }},
    // Valentine's: a scalloped lace collar, eyelets round the edge and a red satin bow
    {id: "set-lacecollar", name: "Sweetheart Lace Collar", def: "#FFFFFF", icon: [-8, .85], art: hw => {
      const c = f(Math.max(10, Math.min(hw * .92, 20)));
      const lobe = s => `M${f(s * c)} -3.6Q${f(s * c * .5)} -.4 0 1.4Q${f(s * 1.6)} 8 ${f(s * c * .44)} 9.4Q${f(s * c * .86)} 9.6 ${f(s * (c + 1.4))} 2.4Q${f(s * (c + 1.6))} -1.6 ${f(s * c)} -3.6Z`;
      const edge = s => `M${f(s * .6)} 3.4Q${f(s * 2)} 7.4 ${f(s * c * .44)} 7.8Q${f(s * c * .8)} 7.8 ${f(s * (c - .2))} 2`;
      return `${[-1, 1].map(s => `<path d="${lobe(s)}" ${WF} ${OUT(2)}/><path d="${edge(s)}" fill="none" stroke="#F2B8C8" stroke-width="1.5" stroke-dasharray=".1 2.2" stroke-linecap="round"/><path d="${edge(s)}" fill="none" stroke="#F2B8C8" stroke-width=".5" transform="translate(${f(-s * .8)} -1.6)" opacity=".7"/>`).join("")}
        <path d="M-1 3.4L-4 10.4L-1.6 9.6L-1 11.4L.4 4ZM1 3.4L4 10.4L1.6 9.6L1 11.4L-.4 4Z" fill="#C21837" ${OUT(1)}/><path d="M0 2.6Q-4.6 -1.6 -6.2 1.4Q-6 4.6 0 3.2Q6 4.6 6.2 1.4Q4.6 -1.6 0 2.6Z" fill="#E5303F" ${OUT(1.3)}/>${heart(0, 2.6, 1.6, `fill="#C21837"`, .8)}<path d="M-4.6 1q.8 -1 2 -.6M4.6 1q-.8 -1 -2 -.6" stroke="#fff" stroke-opacity=".6" stroke-width=".7" fill="none" stroke-linecap="round"/>`; }},
    // St. Patrick's: a green satin ribbon with a lucky gold horseshoe hanging from it
    {id: "set-horseshoe", name: "Lucky Horseshoe", def: "#2FA84F", anim: true, icon: [-8, .85], art: hw => {
      const pts = along(hw, -1.6, 3, Math.max(4, Math.round(hw / 5)), .8).filter(([x]) => Math.abs(x) > 4);
      return `${band(hw, -4, 2.8, .4, 3, WF, 2)}<path d="${arcP(hw, -2.6, 2.9, .9)}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width=".9" stroke-linecap="round"/>
        ${pts.map(([x, y]) => `<g transform="translate(${x} ${y}) scale(.36)">${[0, 120, 240].map(a => `<path transform="rotate(${a})" d="M0 0C-3.4 -2.6 -2.4 -6 0 -4.6C2.4 -6 3.4 -2.6 0 0Z" fill="#B8F0C4"/>`).join("")}</g>`).join("")}
        <g transform="translate(0 3.6) scale(.82)">${A("swing", `<circle cy="-.6" r="1.3" fill="none" stroke="${INK}" stroke-width="1.8"/><circle cy="-.6" r="1.3" fill="none" stroke="${GOLD_D}" stroke-width=".7"/>${line2("M-4.2 2.2Q-6 9.6 0 10.2Q6 9.6 4.2 2.2", 2.6, GOLD)}<path d="M-5.6 2.2h2.8M2.8 2.2h2.8" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/><path d="M-5.6 2.2h2.8M2.8 2.2h2.8" stroke="${GOLD}" stroke-width="1" stroke-linecap="round"/>${[[-4.6, 5], [-3.6, 7.8], [3.6, 7.8], [4.6, 5]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".45" fill="${BRASS_D}"/>`).join("")}<path d="M-4.4 4Q-4.6 6.6 -2.6 8" stroke="#fff" stroke-width=".6" fill="none" stroke-linecap="round"/>`, "transform-origin:50% 0%;animation-duration:2s")}</g>`; }},
    // Easter: a string of pastel bunting flags
    {id: "set-springbunting", name: "Spring Bunting", def: "#8FD9B6", icon: [-8, .85], art: hw => {
      const n = hw > 17 ? 7 : 5, pts = along(hw, -2.4, 4.4, n, .78), cols = ["#FFB3CB", "#FFE07A", null, "#C9B5FF", "#9AD8FF"];
      return `${line2(arcP(hw, -2.4, 4.4, 1), .6, "#fff")}${pts.map(([x, y], i) => { const c = cols[i % 5], fl = c ? `fill="${c}"` : WF; return `<g transform="translate(${x} ${f(+y - .2)}) rotate(${tilt(hw, 4.4, +x)})"><path d="M-2.6 0H2.6L0 5.8Z" ${fl} ${OUT(1.1)}/><circle cx="0" cy="1.8" r=".65" fill="#fff" opacity=".85"/><path d="M-1.6 .8h3.2" stroke="#fff" stroke-opacity=".6" stroke-width=".5"/></g>`; }).join("")}`; }},
    // Fourth of July: a glow-stick necklace, red, white and blue tubes glowing for the fireworks
    {id: "set-glowsticks", name: "Glow Stick Necklace", def: "#5A95FF", anim: true, icon: [-8, .85], art: hw => {
      const n = 6, xs = [...Array(n + 1)].map((_, i) => -hw * .96 + 1.92 * hw * i / n), cols = ["#FF5C6C", "#F4F6FA", "var(--cp-wear,#5A95FF)"];
      const seg = (x0, x1) => `M${f(x0)} ${ny(hw, -2.4, 4.2, x0)}Q${f((x0 + x1) / 2)} ${f(2 * +ny(hw, -2.4, 4.2, (x0 + x1) / 2) - (+ny(hw, -2.4, 4.2, x0) + +ny(hw, -2.4, 4.2, x1)) / 2)} ${f(x1)} ${ny(hw, -2.4, 4.2, x1)}`;
      return `${A("glow", xs.slice(0, n).map((x, i) => `<path d="${seg(x, xs[i + 1])}" fill="none" style="stroke:${cols[i % 3]}" stroke-width="5.6" stroke-linecap="round" opacity=".45"/>`).join(""), "animation-duration:2.6s")}
        ${xs.slice(0, n).map((x, i) => `<path d="${seg(x + .5, xs[i + 1] - .5)}" fill="none" stroke="${INK}" stroke-width="4.4" stroke-linecap="round"/><path d="${seg(x + .5, xs[i + 1] - .5)}" fill="none" style="stroke:${cols[i % 3]}" stroke-width="2.4" stroke-linecap="round"/><path d="${seg(x + 1.4, xs[i + 1] - 1.4)}" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width=".5" transform="translate(0 -.4)"/>`).join("")}
        ${xs.slice(1, n).map(x => `<rect x="${f(x - 1)}" y="${f(+ny(hw, -2.4, 4.2, x) - 1.3)}" width="2" height="2.6" rx=".6" fill="#3A3450" ${OUT(.7)} transform="rotate(${tilt(hw, 4.2, x)} ${f(x)} ${ny(hw, -2.4, 4.2, x)})"/>`).join("")}${star(0, f(+ny(hw, -2.4, 4.2, 0) + 4), 3.2, "#fff", 1.1)}${star(0, f(+ny(hw, -2.4, 4.2, 0) + 4.2), 1.4, "#FF5C6C")}`; }},
    // Thanksgiving: a chunky cable-knit cowl, ribbed edges and twisting cables
    {id: "set-cablecowl", name: "Cable-Knit Cowl", def: "#E0A93B", icon: [-6, .85], art: hw => {
      const y0 = -5.2, y1 = 4.4, dp = 3.2, cx = [-hw * .62, 0, hw * .62].filter((x, i, a) => i === 1 || hw > 15);
      const cable = x => [0, 1, 2].map(k => { const y = +ny(hw, y0, dp, x) + 1.8 + k * 2.6; return `<path d="M${f(x - 1.6)} ${f(y)}Q${f(x)} ${f(y + 2.6)} ${f(x + 1.6)} ${f(y + 1.4)}" fill="none" stroke="${INK}" stroke-opacity=".42" stroke-width="2" stroke-linecap="round"/><path d="M${f(x - 1.6)} ${f(y)}Q${f(x)} ${f(y + 2.6)} ${f(x + 1.6)} ${f(y + 1.4)}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width=".8" stroke-linecap="round"/>`; }).join("");
      const ribs = [...Array(Math.round(hw / 1.6))].map((_, i, a) => { const x = -hw + 1 + (2 * hw - 2) * i / (a.length - 1); return `<path d="M${f(x)} ${f(+ny(hw, y0, dp, x) + .4)}v1.2M${f(x)} ${f(+ny(hw, y1, 3.4, x) - 1.4)}v1.2" stroke="${INK}" stroke-opacity=".25" stroke-width=".8" stroke-linecap="round"/>`; }).join("");
      return `${band(hw, y0, dp, y1, 3.4, WF, 2.4)}${ribs}${cx.map(x => `<path d="M${f(x - 2.6)} ${f(+ny(hw, y0, dp, x) + 1.6)}V${f(+ny(hw, y1, 3.4, x) - 1.6)}M${f(x + 2.6)} ${f(+ny(hw, y0, dp, x) + 1.6)}V${f(+ny(hw, y1, 3.4, x) - 1.6)}" stroke="${INK}" stroke-opacity=".25" stroke-width=".9"/>${cable(x)}`).join("")}`; }},
    // Christmas: a garland of holly leaves and berries, a red bow and a jingle bell in front
    {id: "set-hollycollar", name: "Holly Garland", reach: 3.3, def: "#2F8F4E", anim: true, icon: [-8, .85], art: hw => {
      const L = "M-5 0L-4 -1.4L-2.8 -.9L-1.7 -2.2L-.4 -1.4L.9 -2.3L2 -1.2L3.4 -1.8L5 0L3.4 1.8L2 1.2L.9 2.3L-.4 1.4L-1.7 2.2L-2.8 .9L-4 1.4Z";
      const n = Math.max(6, Math.round(hw / 2.8)), pts = along(hw, -2.8, 3.4, n, .95);
      return `${pts.map(([x, y], i) => `<g transform="translate(${x} ${y}) rotate(${f(+tilt(hw, 3.4, +x) + (i % 2 ? 28 : -28))}) scale(.9)"><path d="${L}" ${WF} ${OUT(1.2)}/><path d="M-4 0H4" stroke="#fff" stroke-opacity=".4" stroke-width=".6"/></g>`).join("")}
        ${pts.filter((_, i) => i % 2).map(([x, y]) => `<g transform="translate(${x} ${f(+y + 1.4)})"><circle cx="-1" r="1.2" fill="#E5303F" ${OUT(.7)}/><circle cx="1" cy=".4" r="1.2" fill="#E5303F" ${OUT(.7)}/><circle cx="-1.3" cy="-.3" r=".35" fill="#fff"/></g>`).join("")}
        <g transform="translate(0 ${f(+ny(hw, -2.8, 3.4, 0) + 3.4)})">${A("swing", `<path d="M0 0V2" stroke="${INK}" stroke-width=".9"/>${bell(0, 4.4, 2.8)}<path d="M-.9 6.6h1.8" stroke="${INK}" stroke-width="1" stroke-linecap="round"/>`, "animation-duration:1.2s")}</g>
        <g transform="translate(0 ${f(+ny(hw, -2.8, 3.4, 0) + 1)})"><path d="M-1 0L-3.6 5.6L-1.4 5L-.8 6.6L.4 .4ZM1 0L3.6 5.6L1.4 5L.8 6.6L-.4 .4Z" fill="#C21837" ${OUT(.9)}/><path d="M0 0Q-5 -4 -6.4 -.8Q-6 2.4 0 .6Q6 2.4 6.4 -.8Q5 -4 0 0Z" fill="#E5303F" ${OUT(1.2)}/><rect x="-1.4" y="-1.4" width="2.8" height="2.6" rx=".8" fill="#C21837" ${OUT(.9)}/><path d="M-4.8 -1.2q.8 -1 2 -.7" stroke="#fff" stroke-opacity=".6" stroke-width=".7" fill="none" stroke-linecap="round"/></g>`; }}
  ];

  /* ================= Chest ================= */
  const chest = [
    // New Year: a party popper, confetti and streamers bursting out of it
    {id: "set-partypopper", name: "Party Popper", at: "pin", def: "#FF5CA8", anim: true, art: () =>
      `<g transform="scale(.86)"><g transform="rotate(-32)"><path d="M0 9.4L-4.4 -1.6Q0 .4 4.4 -1.6Z" ${WF} ${OUT(1.4)}/><clipPath id="cpsHolPop"><path d="M0 9.4L-4.4 -1.6Q0 .4 4.4 -1.6Z"/></clipPath><g clip-path="url(#cpsHolPop)">${[-1, 2.6, 6.2].map(y => `<path d="M-6 ${f(y + 2)}L6 ${f(y - 1)}" stroke="${GOLD}" stroke-width="1.3"/>`).join("")}</g><ellipse cx="0" cy="-1.6" rx="4.4" ry="1.4" fill="#3A2E6E" ${OUT(1.1)}/></g>
      ${A("ring", `${line2("M-1 -2.6Q-2.6 -6 -.4 -7.4Q1.4 -8.6 .4 -10.4", .8, GOLD)}${line2("M.6 -2Q2.6 -4.4 4.6 -3.4Q6.4 -2.4 7.6 -4.6", .8, "#5CD6FF")}${line2("M-.2 -2.4Q-.6 -5 1.8 -6.8Q3.8 -8 5.2 -7.2", .8, "#E4E8EF")}${[[-3.6, -7.2, "#5CD6FF", 30], [3, -10.4, "#FFD35A", -20], [7.6, -8.2, "#FF7AC8", 50], [6.6, -1.4, "#FFD35A", 10], [-2.6, -10.8, "#FF7AC8", 70]].map(([x, y, c, r]) => `<rect x="${x - .9}" y="${y - .55}" width="1.8" height="1.1" rx=".3" fill="${c}" ${OUT(.5)} transform="rotate(${r} ${x} ${y})"/>`).join("")}${star(4.2, -11.4, 1.5, GOLD, .7)}`, "animation-duration:2.4s;transform-origin:20% 90%")}</g>`},
    // Lunar New Year: a red woven knot charm with a gold bead and a swinging tassel
    {id: "set-luckyknot", name: "Lucky Knot Charm", at: "pin", def: "#D7263D", anim: true, box: [-7.4, -11.6, 7.4, 13], art: () => {
      const K = "M0 -8.2L6.2 -2L0 4.2L-6.2 -2Z";
      return `<path d="M0 -11V-8" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/><path d="M0 -11V-8" ${WS("#D7263D")} stroke-width=".9"/><circle cx="0" cy="-11.4" r="1.2" fill="none" ${OUT(.9)}/>
        ${[[-6.2, -2], [6.2, -2], [0, -8.2]].map(([x, y]) => `<circle cx="${f(x * 1.18)}" cy="${f(y === -2 ? -2 : -8.8)}" r="1.5" fill="none" stroke="${INK}" stroke-width="2.4"/><circle cx="${f(x * 1.18)}" cy="${f(y === -2 ? -2 : -8.8)}" r="1.5" fill="none" ${WS("#D7263D")} stroke-width="1"/>`).join("")}
        <clipPath id="cpsHolKnot"><path d="${K}"/></clipPath><path d="${K}" ${WF}/><g clip-path="url(#cpsHolKnot)">${[-6, -3, 0, 3, 6].map(v => `<path d="M${f(v - 8)} ${f(-2 - 8)}L${f(v + 8)} ${f(-2 + 8)}M${f(v + 8)} ${f(-2 - 8)}L${f(v - 8)} ${f(-2 + 8)}" stroke="#8E1A25" stroke-width=".7" opacity=".7"/>`).join("")}<path d="M-6 -4L0 -10" stroke="#fff" stroke-opacity=".35" stroke-width="1.4"/></g><path d="${K}" fill="none" ${OUT(1.4)}/>
        <circle cx="0" cy="5.6" r="1.6" fill="${GOLD}" ${OUT(.9)}/>
        <g transform="translate(0 6.6)">${A("swing", `<path d="M-1.4 .4H1.4L2.8 6.4Q0 7.4 -2.8 6.4Z" ${WF} ${OUT(1.1)}/><path d="M-1.4 1.6H1.4" stroke="${GOLD}" stroke-width="1.1"/><path d="M-1 3V6.4M0 3V6.8M1 3V6.4" stroke="#8E1A25" stroke-width=".45"/>`, "transform-origin:50% 0%;animation-duration:1.9s")}</g>`; }},
    // Valentine's: a love letter sealed with a wax heart, little hearts floating up from it
    {id: "set-loveletter", name: "Love Letter", at: "pin", def: "#FFE3EC", anim: true, art: () =>
      `<g transform="rotate(-10)"><rect x="-8" y="-5.4" width="16" height="10.8" rx="1.2" ${WF} ${OUT(1.5)}/><path d="M-8 4.8L-1.6 .2M8 4.8L1.6 .2" stroke="${INK}" stroke-opacity=".25" stroke-width=".9" fill="none"/><path d="M-7.6 -5L0 1.2L7.6 -5" fill="none" ${OUT(1.2)}/>${heart(0, .6, 2.6, `fill="#D7263D"`, 1)}<path d="M-1.4 -.4q.4 -.8 1 -.8" stroke="#fff" stroke-width=".6" fill="none" stroke-linecap="round"/></g>
      <g transform="translate(5.4 -8.6)">${A("rise", heart(0, 0, 1.8, `fill="#FF5C8A"`, .8), "animation-duration:2.2s")}</g><g transform="translate(1.4 -7.4)">${A("rise", heart(0, 0, 1.3, `fill="#FFB3CB"`, .7), "animation-duration:2.2s;animation-delay:-1.1s")}</g>`},
    // St. Patrick's: the pot of gold, coins heaped over the rim
    {id: "set-potogold", name: "Pot o' Gold", at: "pin", def: "#2B2233", anim: true, art: () =>
      `<path d="M-5.6 7.4L-6.4 9.4M5.6 7.4L6.4 9.4" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
      ${puffs([[-4, -2.2, 2.4], [0, -3.4, 2.6], [4, -2.2, 2.4], [-2, -5, 2], [2.2, -5.4, 2], [0, -7.4, 1.8]], `fill="${GOLD}"`)}${[[-4, -2.2], [0, -3.4], [4, -2.2], [-2, -5], [2.2, -5.4], [0, -7.4]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.1" fill="none" stroke="${GOLD_D}" stroke-width=".6"/>`).join("")}
      <path d="M-7.6 -1Q-8.6 8.6 0 8.6Q8.6 8.6 7.6 -1Z" ${WF} ${OUT(1.6)}/><path d="M-5.4 1.4Q-5.6 5.4 -2.6 6.8" stroke="#fff" stroke-opacity=".3" stroke-width="1.3" fill="none" stroke-linecap="round"/>
      <rect x="-8.6" y="-2.4" width="17.2" height="2.8" rx="1.4" ${WF} ${OUT(1.4)}/><path d="M-6.6 -1.2H6.6" stroke="#fff" stroke-opacity=".25" stroke-width=".8" stroke-linecap="round"/>
      ${A("gemglint", spark(-1.2, -6.4, 2.4), "animation-delay:-1.2s")}${A("gemglint", spark(4.4, -3.6, 1.8), "animation-delay:-3.6s")}`},
    // Easter: a woven basket of eggs on spring grass
    {id: "set-eggbasket", name: "Egg Hunt Basket", at: "pin", def: "#C98A4B", art: () => {
      const egg = (x, y, a, c, p) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0 -3.4C2 -3.4 2.6 -.4 2.6 .8C2.6 2.6 1.4 3.4 0 3.4C-1.4 3.4 -2.6 2.6 -2.6 .8C-2.6 -.4 -2 -3.4 0 -3.4Z" fill="${c}" ${OUT(1)}/>${p}</g>`;
      return `${line2("M-6.4 0Q-6.6 -10.6 0 -10.6Q6.6 -10.6 6.4 0", 1.3, WS("#C98A4B"))}
        ${egg(-3.4, -1.6, -16, "#FFB3CB", `<path d="M-2.4 0L-1.2 -.8L0 0L1.2 -.8L2.4 0" stroke="#fff" stroke-width=".7" fill="none"/>`)}${egg(3.4, -1.6, 18, "#9AD8FF", `<circle cx="-.8" cy="-.6" r=".55" fill="#fff"/><circle cx=".9" cy=".6" r=".55" fill="#fff"/><circle cx="-.4" cy="1.8" r=".5" fill="#fff"/>`)}${egg(0, -3, 0, "#FFE07A", `<path d="M-2.5 .2H2.5" stroke="#B79CFF" stroke-width="1"/>`)}
        <path d="M-8 -.4L-6.6 -2.6L-5.4 -.8L-4 -3L-2.6 -.8L-1.2 -2.4L0 -.8L1.4 -2.6L2.6 -.8L4 -3L5.4 -.8L6.6 -2.6L8 -.4Z" fill="#7CCB6A" ${OUT(.9)}/>
        <path d="M-8.4 -.6H8.4L6.6 7.6Q0 8.8 -6.6 7.6Z" ${WF} ${OUT(1.5)}/><clipPath id="cpsHolBsk"><path d="M-8.4 -.6H8.4L6.6 7.6Q0 8.8 -6.6 7.6Z"/></clipPath><g clip-path="url(#cpsHolBsk)">${[-6, -3, 0, 3, 6].map(x => `<path d="M${x} -1V9" stroke="${INK}" stroke-opacity=".2" stroke-width=".8"/>`).join("")}${[1.6, 4, 6.4].map((y, i) => `<path d="M-9 ${y}H9" stroke="#fff" stroke-opacity=".28" stroke-width="1.2" stroke-dasharray="2 1" stroke-dashoffset="${i}"/>`).join("")}</g>
        <path d="M-8.8 -.8H8.8" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M-8.8 -.8H8.8" ${WS("#C98A4B")} stroke-width="1.4" stroke-linecap="round"/>`; }},
    // Fourth of July: a sparkler, fizzing at the tip
    {id: "set-sparkler", name: "Sparkler", at: "pin", def: "#FFD35A", anim: true, art: () =>
      `<g transform="scale(.86) translate(0 1.6) rotate(24)">${line2("M0 10.6V-1", 1, "#9AA3B2")}${line2("M0 3V-2.4", 1.6, "#5A5266")}
        <g transform="translate(0 -4.4)">${A("flicker", `${[...Array(12)].map((_, i) => { const a = i * Math.PI / 6 + .2, l = i % 2 ? 4.4 : 6.4; return `<path d="M${f(1.6 * Math.cos(a))} ${f(1.6 * Math.sin(a))}L${f(l * Math.cos(a))} ${f(l * Math.sin(a))}" stroke="${INK}" stroke-width="2" stroke-linecap="round"/><path d="M${f(1.6 * Math.cos(a))} ${f(1.6 * Math.sin(a))}L${f(l * Math.cos(a))} ${f(l * Math.sin(a))}" stroke="${i % 3 ? "#FFF6C8" : "var(--cp-wear,#FFD35A)"}" stroke-width=".8" stroke-linecap="round"/>`; }).join("")}`, "transform-origin:50% 50%;animation-duration:.5s")}
        ${A("glow", `<circle r="3.6" ${WF} opacity=".6"/>`, "animation-duration:.8s")}<circle r="2" fill="#FFF6C8" ${OUT(.9)}/>${A("gemglint", spark(4.6, -4.6, 1.8), "animation-duration:1.6s")}${A("gemglint", spark(-5, -2.4, 1.5), "animation-duration:1.6s;animation-delay:-.8s")}</g></g>`},
    // Thanksgiving: a slice of pumpkin pie, whipped cream on top, still warm
    {id: "set-pumpkinpie", name: "Pumpkin Pie Slice", at: "pin", def: "#E8893A", anim: true, art: () =>
      `<g transform="scale(1.15)"><path d="M-8.8 1.6L7.8 1.6L7.8 5.8L-8.8 3.8Z" fill="#E0AE68" ${OUT(1.4)}/><path d="M-8.4 2.2L7.8 2.2V3.4L-8.4 3Z" ${WF}/>
      <path d="M-8.8 1.6L6.4 -5.6Q9.2 -2.4 7.8 1.6Z" ${WF} ${OUT(1.4)}/><path d="M6 -5.4Q9.8 -2.4 8 1.8" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="M6 -5.4Q9.8 -2.4 8 1.8" fill="none" stroke="#E0AE68" stroke-width="2.4" stroke-linecap="round"/><path d="M6.8 -4.6l1.4 .2M8 -2.6l1.2 .4M8 -.4l1.2 .4" stroke="#B9813A" stroke-width=".6" stroke-linecap="round"/>
      ${[[-3, -.6], [0, -1.6], [2.6, .2], [-5, .6]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".35" fill="#A0521C" opacity=".6"/>`).join("")}${puffs([[1.4, -3.4, 1.6], [3.2, -3.4, 1.5], [2.3, -4.8, 1.3]], `fill="#FFFDF5"`)}<circle cx="1.6" cy="-4" r=".5" fill="#fff"/>
      ${[-2.4, 1.4].map((x, i) => `<g transform="translate(${x} -7.6)">${A("rise", `<path d="M0 2Q-1.2 .6 0 -.8Q1.2 -2.2 0 -3.6" fill="none" stroke="#fff" stroke-width=".9" stroke-linecap="round" opacity=".9"/>`, `animation-duration:2.4s;animation-delay:${-i * 1.2}s`)}</g>`).join("")}</g>`},
    // Christmas: a glass bauble, gold cap, a painted snowflake and light sweeping across
    {id: "set-bauble", name: "Glass Bauble", at: "pin", def: "#C21837", anim: true, art: () =>
      `<circle cx="0" cy="-9.6" r="1.4" fill="none" stroke="${INK}" stroke-width="1.8"/><circle cx="0" cy="-9.6" r="1.4" fill="none" stroke="${GOLD_D}" stroke-width=".7"/>
      <circle cx="0" cy="1" r="7.6" ${WF} ${OUT(1.6)}/><clipPath id="cpsHolBau"><circle cx="0" cy="1" r="7.6"/></clipPath><g clip-path="url(#cpsHolBau)"><path d="M-8 -1.4L-5.4 .8L-2.7 -1.4L0 .8L2.7 -1.4L5.4 .8L8 -1.4V2.2L5.4 4.4L2.7 2.2L0 4.4L-2.7 2.2L-5.4 4.4L-8 2.2Z" fill="${GOLD}" opacity=".9"/><circle cx="0" cy="1" r="7.6" fill="${INK}" opacity="0"/>${A("shimmer", `<path d="M-2 -8H1L-3 10H-6Z" fill="#fff" opacity=".55"/>`, "--sh:9px")}</g>
      ${[0, 60, 120].map(a => `<path d="M0 -2.4V2.4" transform="translate(0 7.2) rotate(${a}) scale(.5)" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>`).join("")}${[0, 60, 120].map(a => `<path d="M0 -2.4V2.4" transform="translate(0 -3.6) rotate(${a}) scale(.5)" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>`).join("")}
      <path d="M-4.8 -3.2q1.6 -2 3.6 -2.4" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.2" stroke-linecap="round"/>
      <path d="M-2.6 -8.4H2.6V-5.6Q0 -5 -2.6 -5.6Z" fill="${GOLD}" ${OUT(1.1)}/><path d="M-1.4 -8V-5.6M0 -8V-5.4M1.4 -8V-5.6" stroke="${GOLD_D}" stroke-width=".5"/>`}
  ];

  return {head, face, neck, chest};
});
