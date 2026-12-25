/* Signature Set made to match Model Railway: the Little Engineer. Drawn with the shared kit (COMP_SET_KIT), on the same anchors as every other set piece. */
COMP_SETS.push(
  {id: "littleengineer", name: "Little Engineer", theme: "Hobbies", skins: ["railway"], blurb: "A striped driver's cap with a brass engine badge, round brass goggles, a red spotted neckerchief and a pocket watch that really ticks.", pieces: ["set-drivercap", "set-footplategoggles", "set-spottedkerchief", "set-railwaywatch"]}
);
COMP_SET_PARTS.push((K, T) => {
  const {OUT, INK} = K, {f, WF, WS, GOLD, GOLD_D, GOLD_L, SILVER, BRASS, BRASS_D, A, line2, ny, bandD, arcP, spark, pair, temples, shine} = T;

  /* ================= Head ================= */
  const head = [
    // a soft striped cap, a brass badge with a tiny engine and a stitched peak
    {id: "set-drivercap", name: "Driver's Striped Cap", def: "#3F78C8", icon: [10, .85], art: () => {
      const crown = "M-15.4 -1.6C-19.4 -7 -17.6 -15.4 -8 -16.8Q0 -18.6 8 -16.8C17.6 -15.4 19.4 -7 15.4 -1.6Q0 -4.4 -15.4 -1.6Z", B = "M-15.6 -5.2Q0 -8.2 15.6 -5.2L15 1.4Q0 -1.4 -15 1.4Z";
      return `<clipPath id="rwySetCap"><path d="${crown}"/></clipPath><path d="${crown}" fill="#FFFDF6"/><g clip-path="url(#rwySetCap)">${[-17, -12.6, -8.2, -4, 0, 4, 8.2, 12.6, 17].map(x => `<path d="M${f(x * .5)} -19Q${f(x * 1.06)} -12 ${x} -1" fill="none" ${WS("#3F78C8")} stroke-width="2.1"/>`).join("")}<path d="M-19 -5.6Q0 -8.6 19 -5.6" fill="none" stroke="${INK}" stroke-opacity=".2" stroke-width="2.2"/></g><path d="${crown}" fill="none" ${OUT(2.4)}/>
        <circle cx="0" cy="-17.6" r="1.7" ${WF} ${OUT(1.2)}/><path d="M-12.4 -12.6Q-10.6 -15 -7.4 -15.4" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>
        <path d="${B}" ${WF} ${OUT(2)}/><path d="M-13 -3.2Q0 -6 13 -3.2" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1" stroke-linecap="round"/>
        <path d="M-13.6 .9Q0 -2.2 13.6 .9Q14.4 6.6 0 7Q-14.4 6.6 -13.6 .9Z" ${WF} ${OUT(2.2)}/><path d="M-10.6 3.6Q0 5.8 10.6 3.6" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width=".9" stroke-dasharray="1.6 1.2" stroke-linecap="round"/><path d="M-9 1.4Q0 -.2 9 1.4" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="1.2" stroke-linecap="round"/>
        <circle cx="0" cy="-5.4" r="4.7" fill="${GOLD}" ${OUT(1.3)}/><circle cx="0" cy="-5.4" r="3.7" fill="none" stroke="${GOLD_L}" stroke-width=".7"/><path d="M-2.5 -4.2V-7.4H-.8V-6H.9V-7.5H2V-6Q2.7 -6 2.7 -4.2Z" fill="#7A4A12"/><circle cx="-1.6" cy="-3.7" r=".9" fill="#7A4A12"/><circle cx=".3" cy="-3.7" r=".75" fill="#7A4A12"/><circle cx="1.9" cy="-3.7" r=".75" fill="#7A4A12"/>`; }}
  ];

  /* ================= Eyewear ================= */
  const face = [
    // round brass goggles with side vents, a glint sliding over the glass
    {id: "set-footplategoggles", name: "Footplate Goggles", def: "#D4A04A", anim: true, art: g => {
      const R = g.R, e = Math.min(3, g.ext);
      return `<clipPath id="rwySetGog"><circle cx="${g.lx}" cy="${g.y}" r="${f(R * .84)}"/><circle cx="${g.rx}" cy="${g.y}" r="${f(R * .84)}"/></clipPath>
        ${line2(`M${f(g.lx - R)} ${f(g.y - R * .1)}l-${f(e + .6)} -1M${f(g.rx + R)} ${f(g.y - R * .1)}l${f(e + .6)} -1`, 2.6, "#6B4326")}${line2(`M${f(g.lx + R * .9)} ${f(g.y - R * .2)}Q${g.mx} ${f(g.y - R * .55)} ${f(g.rx - R * .9)} ${f(g.y - R * .2)}`, 2, WS("#D4A04A"))}
        ${[g.lx, g.rx].map(x => `<circle cx="${x}" cy="${g.y}" r="${f(R * .84)}" fill="#BFE9F5" fill-opacity=".26"/>`).join("")}<g clip-path="url(#rwySetGog)">${A("sweep", `<path d="M${f(g.lx - R * 1.6)} ${f(g.y + R)}L${f(g.lx - R * .7)} ${f(g.y - R)}h${f(R * .5)}L${f(g.lx - R * .7)} ${f(g.y + R)}Z" fill="#fff" fill-opacity=".6"/>`, "animation-duration:4.6s")}</g>
        ${pair(g, () => `<circle r="${f(R)}" fill="none" stroke="${INK}" stroke-width="4.6"/><circle r="${f(R)}" fill="none" ${WS("#D4A04A")} stroke-width="2.4"/><circle r="${f(R * .84)}" fill="none" stroke="#6B4326" stroke-width=".7"/>${[-140, -90, -40, 40, 90, 140].map(a => { const t = a * Math.PI / 180; return `<circle cx="${f(R * Math.cos(t))}" cy="${f(R * Math.sin(t))}" r=".62" fill="${BRASS_D}"/>`; }).join("")}<path d="M${f(-R * .7)} ${f(-R * .72)}Q0 ${f(-R * 1.24)} ${f(R * .7)} ${f(-R * .72)}" fill="none" stroke="#FFF0C4" stroke-opacity=".9" stroke-width=".8" stroke-linecap="round"/>${shine(R * .82)}`)}`; }}
  ];

  /* ================= Neckwear ================= */
  const neck = [
    // a red spotted neckerchief knotted at the front, two short tails
    {id: "set-spottedkerchief", name: "Spotted Neckerchief", def: "#D8352E", icon: [-8, .85], art: hw => {
      const B = bandD(hw, -4.4, 3, 2.2, 3.2), k = ny(hw, 2.4, 3, 0), TL = `M-.6 ${k}Q-6.4 ${f(+k + 4)} -8.6 ${f(+k + 11)}Q-5 ${f(+k + 9.6)} -2.8 ${f(+k + 12)}Q-1 ${f(+k + 6)} 1 ${f(+k + 1)}Z`, TR = `M.6 ${k}Q6.6 ${f(+k + 3)} 10 ${f(+k + 8.6)}Q6.6 ${f(+k + 8.4)} 5.4 ${f(+k + 11.4)}Q2 ${f(+k + 6)} -1 ${f(+k + 1)}Z`;
      let dots = ""; for (let y = -6, r = 0; y < 24; y += 3.6, r++) for (let x = -hw - 4 + (r % 2) * 2.4; x < hw + 5; x += 4.8) dots += `<circle cx="${f(x)}" cy="${f(y)}" r=".95" fill="#FFF8EC"/>`;
      return `<clipPath id="rwySetKer"><path d="${B}${TL}${TR}"/></clipPath><path d="${TL}${TR}" ${WF} ${OUT(2)}/><path d="${B}" ${WF} ${OUT(2.2)}/><g clip-path="url(#rwySetKer)">${dots}</g><path d="${arcP(hw, -2.4, 3.1, .9)}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.1" stroke-linecap="round"/><path d="${arcP(hw, 1, 3.1, .94)}" fill="none" stroke="${INK}" stroke-opacity=".22" stroke-width="1.2" stroke-linecap="round"/>
        <path d="M-3.4 ${f(+k - 1)}Q0 ${f(+k - 3.6)} 3.4 ${f(+k - 1)}Q4 ${f(+k + 2.4)} 0 ${f(+k + 3)}Q-4 ${f(+k + 2.4)} -3.4 ${f(+k - 1)}Z" ${WF} ${OUT(1.8)}/><path d="M-1.6 ${f(+k - .6)}Q0 ${f(+k - 1.8)} 1.6 ${f(+k - .8)}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width=".9" stroke-linecap="round"/>`; }}
  ];

  /* ================= Chest ================= */
  const chest = [
    // a brass pocket watch on its chain, the second hand going round
    {id: "set-railwaywatch", name: "Stationmaster's Watch", at: "pin", def: "#F2C14B", anim: true, art: () =>
      `<g transform="translate(0 1.4) scale(1.12)"><path d="M-1.6 -10.6Q-6 -13.6 -9.8 -9.4" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/><path d="M-1.6 -10.6Q-6 -13.6 -9.8 -9.4" fill="none" stroke="${GOLD}" stroke-width="1.2" stroke-dasharray="1.3 .7"/>
      <circle cx="0" cy="-10.4" r="2" fill="none" stroke="${INK}" stroke-width="2.6"/><circle cx="0" cy="-10.4" r="2" fill="none" ${WS("#F2C14B")} stroke-width="1.1"/><path d="M-1.4 -9H1.4V-6.6H-1.4Z" ${WF} ${OUT(1)}/>
      <circle r="7.6" ${WF} ${OUT(1.6)}/><circle r="5.8" fill="#FFFBF0" stroke="${GOLD_D}" stroke-width=".7"/><path d="M-5.6 -3.6A6.7 6.7 0 0 1 -2 -6.4" fill="none" stroke="#fff" stroke-width="1" stroke-linecap="round"/>
      ${[...Array(12)].map((_, i) => `<path d="M0 -5V${i % 3 ? -4.5 : -3.9}" transform="rotate(${i * 30})" stroke="${INK}" stroke-width="${i % 3 ? .5 : .9}"/>`).join("")}<path d="M0 0L-2 -2M0 0L.8 -3.6" stroke="${INK}" stroke-width="1" stroke-linecap="round"/>
      ${A("spin", `<circle r="4.6" fill="none"/><path d="M0 1.2V-4.4" stroke="#D8352E" stroke-width=".6" stroke-linecap="round"/>`, "animation-duration:8s;animation-timing-function:steps(48)")}<circle r=".8" fill="${GOLD}" ${OUT(.4)}/>${A("gemglint", spark(4.6, -5, 2, "#fff"), "animation-delay:-1.4s")}</g>`}
  ];
  return {head, face, neck, chest};
});
