/* The Signature Set made to match the peru theme (skin). Drawn with the shared kit (COMP_SET_KIT in 98-comp-sets.js), on the same anchors as every other set piece. */
COMP_SETS.push(
  {id: "highlandfestival", name: "Highland Festival", theme: "Culture", skins: ["peru"], blurb: "A knitted chullo with earflaps that swing, specs with wool wound round the rims, a scarf with a llama bell on it and a small cane panpipe.", pieces: ["set-chullo", "set-wovenspecs", "set-pompomscarf", "set-panpipepin"]}
);
COMP_SET_PARTS.push((K, T) => {
  const {OUT, INK} = K, {f, WF, WS, GOLD, GOLD_D, GOLD_L, A, line2, ny, along, band, bandD, arcP, pair, bridge, temples, shine, clear} = T;
  const MAG = "#B5285C", ORG = "#D9783A", TUR = "#2F8F88", YEL = "#E0B045", PUR = "#54305F", CRE = "#F6ECD6";
  // a stepped diamond, as it is woven, and a ball of yarn
  const dia = (x, y, u, c) => { u *= .68; return `<path d="M${f(x - u)} ${f(y - 5 * u)}h${f(2 * u)}v${f(2 * u)}h${f(2 * u)}v${f(2 * u)}h${f(2 * u)}v${f(2 * u)}h${f(-2 * u)}v${f(2 * u)}h${f(-2 * u)}v${f(2 * u)}h${f(-2 * u)}v${f(-2 * u)}h${f(-2 * u)}v${f(-2 * u)}h${f(-2 * u)}v${f(-2 * u)}h${f(2 * u)}v${f(-2 * u)}h${f(2 * u)}z" fill="${c}"/>`; };
  const yarn = (x, y, r, fill, sw) => `<circle cx="${x}" cy="${y}" r="${r}" ${fill} ${OUT(sw || 1.2)}/><path d="M${f(x - r * .55)} ${f(y + r * .1)}Q${x} ${f(y + r * .7)} ${f(x + r * .55)} ${f(y + r * .1)}M${f(x - r * .3)} ${f(y - r * .35)}Q${f(x + r * .1)} ${f(y - r * .7)} ${f(x + r * .5)} ${f(y - r * .3)}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="${f(Math.max(.5, r * .22))}" stroke-linecap="round"/>`;

  const head = [
    // Peru: a knitted chullo, bands of stepped diamonds and a comb of peaks, a yarn pompom on top and earflaps that swing on their cords
    {id: "set-chullo", name: "Festival Chullo", def: MAG, anim: true, aroundEyes: true, icon: [5, .8], art: e => {
      const C = "M-14.8 2.4Q-15.6 -9 -7.6 -14.4Q-3.4 -17 0 -20Q3.4 -17 7.6 -14.4Q15.6 -9 14.8 2.4Q0 6 -14.8 2.4Z";
      const by = (x, y) => f(y + 2.1 * (1 - (x / 15) * (x / 15)));
      const dR = clear(e, 1, 12.6, 22, 2, 22).d, dL = clear(e, -1, 12.6, 22, 2, 22).d;
      const flap = s => `<g transform="translate(${f((14.4 + (s > 0 ? dR : dL)) * s)} 2.4)">${A("swing", `<g transform="scale(${s} 1)"><path d="M-3.6 0Q-3.4 6 -.6 8.8Q2.6 6.6 2.6 -.6Z" ${WF} ${OUT(1.7)}/><path d="M-2.5 2.2Q0 3.4 2.4 1.8" fill="none" stroke="${YEL}" stroke-width="1"/><path d="M-1.9 5Q0 5.9 1.8 4.6" fill="none" stroke="${TUR}" stroke-width="1"/>${line2("M-.6 8.8Q.2 11 -.6 13.2", 1, ORG)}${yarn(-.6, 15, 2.2, `fill="${TUR}"`, 1.1)}</g>`, `transform-origin:50% 0%;animation-duration:2.4s${s > 0 ? ";animation-delay:-1.1s" : ""}`)}</g>`;
      return `${flap(-1)}${flap(1)}<g transform="translate(0 2) scale(1.16 1.06)"><path d="${C}" ${WF}/><clipPath id="cpsPerChu"><path d="${C}"/></clipPath><g clip-path="url(#cpsPerChu)">
        <path d="M-17 -7.4Q0 -3.2 17 -7.4V-1.4Q0 2.8 -17 -1.4Z" fill="${PUR}"/><path d="M-17 -7.4Q0 -3.2 17 -7.4M-17 -1.4Q0 2.8 17 -1.4" fill="none" stroke="${CRE}" stroke-width=".9"/>${[-11.6, -5.8, 0, 5.8, 11.6].map((x, i) => dia(x, by(x, -4.4), .62, i % 2 ? TUR : YEL)).join("")}
        <path d="M-16 1L-13 -.6L-10 2.2L-7 .4L-3.5 3.2L0 1L3.5 3.2L7 .4L10 2.2L13 -.6L16 1V7H-16Z" fill="${ORG}"/>
        <path d="M-10.4 -10.8L-7.8 -13L-5.2 -10.2L-2.6 -13.4L0 -10.4L2.6 -13.4L5.2 -10.2L7.8 -13L10.4 -10.8" fill="none" stroke="${YEL}" stroke-width="1.1" stroke-linejoin="round"/></g>
        <path d="${C}" fill="none" ${OUT(2.4)}/><path d="M-10.6 -8Q-9.6 -11 -6.6 -13" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.8" stroke-linecap="round"/>${yarn(0, -20.4, 3.8, `fill="${YEL}"`, 1.7)}</g>`; }}
  ];

  const face = [
    // Peru: round specs whose rims are wound with wool in three colours
    {id: "set-wovenspecs", name: "Woven-Rim Specs", def: MAG, art: g => {
      const q = R => f(2 * Math.PI * R * .94 / 12);
      return `${bridge(g, 2.4, 1.8, WS(MAG))}${temples(g, 1.6, WS(MAG))}${pair(g, R => `<circle r="${f(R * .94)}" fill="#BFF2EE" fill-opacity=".22" stroke="${INK}" stroke-width="4.6"/><circle r="${f(R * .94)}" fill="none" ${WS(MAG)} stroke-width="2.7"/><circle r="${f(R * .94)}" fill="none" stroke="${YEL}" stroke-width="2.7" stroke-dasharray="${f(q(R) * .5)} ${f(q(R) * 1.5)}"/><circle r="${f(R * .94)}" fill="none" stroke="${TUR}" stroke-width="2.7" stroke-dasharray="${f(q(R) * .5)} ${f(q(R) * 1.5)}" stroke-dashoffset="${f(-q(R))}"/>${shine(R * .84)}<g transform="translate(${f(R * .8)} ${f(-R * .78)})">${yarn(0, 0, 1.5, `fill="${ORG}"`, .8)}</g>`)}`; }}
  ];

  const neck = [
    // Peru: a woven scarf with stepped diamonds, a fringe of yarn pompoms and a brass bell in the middle
    {id: "set-pompomscarf", name: "Pompom Scarf", def: TUR, anim: true, icon: [-9, .85], art: hw => {
      const B = bandD(hw, -4.8, 3.2, 3, 3.6), n = Math.max(5, Math.round(hw / 3.6)), cols = [MAG, ORG, PUR, YEL];
      const poms = along(hw, 5.4, 3.8, n % 2 ? n : n + 1, .86), mid = (poms.length - 1) / 2;
      return `${poms.map(([x, y], i) => i === mid ? "" : yarn(x, y, 1.9, `fill="${cols[i % 4]}"`, 1)).join("")}<path d="${B}" ${WF}/><clipPath id="cpsPerScf"><path d="${B}"/></clipPath><g clip-path="url(#cpsPerScf)"><path d="${arcP(hw, -3.8, 3.2, 1.05)}" fill="none" stroke="${YEL}" stroke-width="1.5"/><path d="${arcP(hw, 2.2, 3.6, 1.05)}" fill="none" stroke="${MAG}" stroke-width="1.7"/>${along(hw, -.8, 3.4, Math.max(5, Math.round(hw / 3)), .86).map(([x, y], i) => dia(x, y, .58, i % 2 ? CRE : MAG)).join("")}</g><path d="${B}" fill="none" ${OUT(2.2)}/>
        <g transform="translate(0 ${f(ny(hw, 3, 3.6, 0) + .4)})">${A("swing", `<path d="M-1.9 0H1.9L3 4.6H-3Z" fill="${GOLD}" ${OUT(1.2)}/><circle cx="0" cy="5.6" r="1" fill="${GOLD_D}" ${OUT(.7)}/><path d="M-1 1V3" stroke="#fff" stroke-width=".8" stroke-linecap="round"/>`, "transform-origin:50% 0%;animation-duration:1.7s")}</g>`; }}
  ];

  const chest = [
    // Peru: a little cane panpipe tied with a woven band, hung on a cord with a yarn end that swings
    {id: "set-panpipepin", name: "Tiny Panpipe", at: "pin", def: MAG, anim: true, art: () => {
      const pipes = [[-7, 8], [-4.3, 6.4], [-1.6, 4.8], [1.1, 3.2], [3.8, 1.6]];
      return `${A("swing", `<path d="M7 -2.4Q10 -1 9.4 3.4" fill="none" ${OUT(2.2)}/><path d="M7 -2.4Q10 -1 9.4 3.4" fill="none" stroke="${TUR}" stroke-width="1"/>${yarn(9.4, 5, 1.9, `fill="${ORG}"`, 1)}`, "transform-origin:0% 0%;animation-duration:2.2s")}<g transform="rotate(6)">${pipes.map(([x, h]) => `<rect x="${x}" y="-6" width="2.7" height="${f(h + 6)}" rx=".9" fill="#F2CB78" ${OUT(1)}/><path d="M${f(x + .8)} -3.8V${f(h - 1.2)}" stroke="#fff" stroke-opacity=".6" stroke-width=".6"/><ellipse cx="${f(x + 1.35)}" cy="-5.2" rx=".8" ry=".45" fill="#6A4214"/>`).join("")}<path d="M-7.7 -3.2H7.2V.4H-7.7Z" ${WF} ${OUT(1)}/>${[-5.4, -1.8, 1.8, 5.4].map((x, i) => dia(f(x - .2), -1.4, .36, i % 2 ? YEL : CRE)).join("")}</g>`; }}
  ];
  return {head, face, neck, chest};
});
