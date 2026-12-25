/* Signature Set, Blanket Fort. Drawn with the shared kit (COMP_SET_KIT in 98-comp-sets.js), on the same anchors as every other set piece. */
COMP_SETS.push(
  {id: "fortbuilder", name: "Fort Builder", theme: "Cozy & Sweet", skins: ["blanketfort"], blurb: "A kitchen colander for a helmet with string lights around it, cardboard-tube goggles, a quilt held on by a clothespin and a tin-can phone.", pieces: ["set-colander", "set-tubegoggles", "set-quiltcape", "set-tincanphone"]}
);
COMP_SET_PARTS.push((K, T) => {
  const {OUT, INK} = K, {f, WF, WS, SILVER, SILVER_D, A, line2, ny, along, bandD, arcP, pair, shine} = T;
  const CREAM = "#F6E7C4", RED = "#C75B4B", BLUE = "#6F95AE", MUST = "#EDB65A", GREEN = "#7DA06C", KRAFT = "#D3A26C", KRAFT_D = "#A87643";
  const line = (d, c, w, da) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"${da ? ` stroke-dasharray="${da}"` : ""}/>`;

  const head = [
    // an enamel colander, upside down: two loop handles, its foot on top, a string of fairy lights wound once round it
    {id: "set-colander", name: "Colander Helmet", def: "#C75B4B", anim: true, icon: [9, .85], art: () => {
      const dots = [[0, -14], [-4.2, -13.6], [4.2, -13.6], [-8, -11.6], [8, -11.6], [-2.1, -10.8], [2.1, -10.8], [-6.2, -9.6], [6.2, -9.6], [-10.2, -7.4], [10.2, -7.4]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="1.05" ry=".95" fill="${INK}" opacity=".8"/>`).join("");
      const cord = x => -5.4 + 2.6 * (1 - (x / 14.6) * (x / 14.6)), bulbs = [-11.8, -5.9, .2, 6.2, 11.9].map((x, i) => { const y = f(cord(x)), a = [16, -10, 9, -12, 6][i], c = [MUST, "#F08A5A", "#FFF1CE", MUST, "#F08A5A"][i];
        const lamp = `<path d="M-1 0H1L1.2 1.2C2.8 2.6 2.5 5.8 0 6.8C-2.5 5.8 -2.8 2.6 -1.2 1.2Z" fill="${c}" ${OUT(1)}/>`;
        return `<g transform="translate(${x} ${y}) rotate(${a}) scale(.95)">${lamp}${i === 2 ? "" : A("glow", `<path d="M-1.2 1.2C-2.8 2.6 -2.5 5.8 0 6.8C2.5 5.8 2.8 2.6 1.2 1.2Z" fill="#FFF8DC"/>`, `animation-delay:${f(-i * .5)}s`)}<path d="M-1.2 -.5H1.2V1.4H-1.2Z" fill="${GREEN}" ${OUT(.7)}/></g>`; }).join("");
      return `${line2("M-15 -4.6C-22.6 -8.6 -24.4 1.4 -15.6 2.2", 2, WS("#C75B4B"))}${line2("M15 -4.6C22.6 -8.6 24.4 1.4 15.6 2.2", 2, WS("#C75B4B"))}
        <path d="M-5.6 -15.6L-4.8 -18.4Q0 -19.6 4.8 -18.4L5.6 -15.6Z" ${WF} ${OUT(1.8)}/><path d="M-15.4 2.8C-15 -9.6 -9.4 -16.6 0 -16.6C9.4 -16.6 15 -9.6 15.4 2.8Q0 5.6 -15.4 2.8Z" ${WF} ${OUT(2.4)}/>
        <path d="M-15.4 2.8C-15 -9.6 -9.4 -16.6 0 -16.6C-7.6 -14 -10.8 -6.6 -10.6 3.6Q-13.4 3.3 -15.4 2.8Z" fill="#fff" opacity=".2"/><path d="M15.4 2.8C15 -9.6 9.4 -16.6 0 -16.6C8 -14 11.4 -6.6 11 3.6Q13.6 3.3 15.4 2.8Z" fill="${INK}" opacity=".16"/>${dots}
        <path d="M-16 2Q0 5.2 16 2Q17 3.4 15.8 4.6Q0 7.8 -15.8 4.6Q-17 3.4 -16 2Z" ${WF} ${OUT(1.9)}/><path d="M-14 3.5Q0 6 14 3.5" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width=".9" stroke-linecap="round"/>
        <path d="M11.4 5.2L13.2 4.9L13.9 2.9L12.4 1.9Q10.8 3.4 11.4 5.2Z" fill="${INK}" opacity=".85"/>
        ${line2("M-14.6 -5.5Q0 -.1 14.6 -5.5", .7, GREEN)}${bulbs}`; }}
  ];

  const face = [
    // two cardboard tubes and too much red tape: a goggle for each eye, string round the back
    {id: "set-tubegoggles", name: "Cardboard Tube Goggles", def: "#D3A26C", art: g => {
      const R = Math.min(g.R * 1.04, g.gap / 2 - .7), r = R * .69;
      const ring = `<path d="M${f(-R)} 0A${f(R)} ${f(R)} 0 1 0 ${f(R)} 0A${f(R)} ${f(R)} 0 1 0 ${f(-R)} 0ZM${f(-r)} 0A${f(r)} ${f(r)} 0 1 1 ${f(r)} 0A${f(r)} ${f(r)} 0 1 1 ${f(-r)} 0Z" fill-rule="evenodd"`;
      const tube = side => `<circle r="${f(r)}" fill="#BFE0EA" fill-opacity=".16"/>${ring} ${WF} ${OUT(1.7)}/>
        <path d="M${f(-R * .82)} ${f(R * .3)}A${f(R * .87)} ${f(R * .87)} 0 0 0 ${f(R * .5)} ${f(R * .71)}" fill="none" stroke="${KRAFT_D}" stroke-width=".7" stroke-linecap="round" opacity=".8"/>
        <path d="M${f(-R * .66)} ${f(-R * .58)}A${f(R * .87)} ${f(R * .87)} 0 0 1 ${f(-R * .05)} ${f(-R * .87)}" fill="none" stroke="#fff" stroke-width=".9" stroke-linecap="round" opacity=".7"/>
        <path d="M${f(R * .6)} ${f(-R * .92)}L${f(R * 1.06)} ${f(-R * .42)}L${f(R * .74)} ${f(-R * .2)}L${f(R * .36)} ${f(-R * .7)}Z" fill="${side < 0 ? BLUE : RED}" ${OUT(1)}/>`;
      const w = Math.max(1.5, R * .3), x0 = f(g.lx + R * .86), x1 = f(g.rx - R * .86);
      return `${line2(`M${f(g.lx - R * .98)} ${f(g.y - R * .16)}l-${f(Math.min(3.4, g.ext))} -.8M${f(g.rx + R * .98)} ${f(g.y - R * .16)}l${f(Math.min(3.4, g.ext))} -.8`, 1, CREAM)}
        ${[[g.lx, -1], [g.rx, 1]].map(([x, s]) => `<g transform="translate(${x} ${g.y}) scale(${s} 1)">${tube(s)}</g>`).join("")}
        <path d="M${x0} ${f(g.y - w * 1.1)}L${f(g.mx - .3)} ${f(g.y - w * 1.35)}L${x1} ${f(g.y - w * .9)}L${f(+x1 + .4)} ${f(g.y + w * 1.05)}L${g.mx} ${f(g.y + w * .8)}L${f(+x0 - .3)} ${f(g.y + w * 1.2)}Z" fill="${RED}" ${OUT(1.3)}/>`; }}
  ];

  const neck = [
    // a patchwork quilt worn as a cape, its corners held together with a wooden clothespin
    {id: "set-quiltcape", name: "Pinned Quilt Cape", def: "#F6E7C4", icon: [-3, .78],
      back: hw => { const w = f(hw + Math.max(8, 22 - hw * .4)), d = `M${f(-hw)} -4.6Q${f(-hw - 6)} 4 ${f(-w)} 18.6Q${f(-w * .72)} 21.6 ${f(-w * .5)} 20.4Q0 23.4 ${f(w * .46)} 20.8Q${f(w * .74)} 22 ${w} 17.4Q${f(hw + 6)} 4 ${f(hw)} -4.6Z`;
        return `<path d="${d}" fill="#4F7690" ${OUT(2.2)}/><path d="M${f(-w + 2.4)} 15.6Q${f(-hw - 4)} 5 ${f(-hw - .6)} -1M${f(w - 2.4)} 14.6Q${f(hw + 4)} 5 ${f(hw + .6)} -1" fill="none" stroke="${CREAM}" stroke-width=".9" stroke-linecap="round" stroke-dasharray="1.8 1.8"/>`; },
      art: hw => {
        const n = Math.max(6, Math.round(hw / 3.6)), d = bandD(hw, -4.8, 2.6, 3.4, 3.4), cols = [RED, "", MUST, BLUE, "", GREEN];
        let sq = ""; for (let i = 0; i < n; i++) { const x = -hw - 2.6 + (2 * hw + 5.2) * i / n, w = (2 * hw + 5.2) / n, c = cols[(i * 5 + (i > n / 2 ? 1 : 0)) % 6]; if (c) sq += `<path d="M${f(x)} -8H${f(x + w + .4)}L${f(x + w)} 14H${f(x - .3)}Z" fill="${c}"/>`; if (c === BLUE) sq += [0, 1, 2].map(k => `<circle cx="${f(x + w * (.3 + .22 * k))}" cy="${f(-1.4 + (k % 2 ? 4.4 : 1.4) + 1.6 * (1 - Math.abs(x / hw)))}" r=".55" fill="${CREAM}"/>`).join(""); if (c === MUST) sq += `<path d="M${f(x + w * .33)} -8V14M${f(x + w * .66)} -8V14" stroke="#C98A33" stroke-width=".7" opacity=".8"/>`; if (i) sq += `<path d="M${f(x)} -8V14" stroke="#7A5648" stroke-width=".6" opacity=".55"/>`; }
        const tails = `M-2 4.6Q-5.4 8 -8 13.4Q-4.4 13.6 -1.8 15.4Q-.4 10.4 .4 6.4ZM2 4.6Q5 8.4 6.6 14.4Q3.6 13.8 .8 14.8Q0 10.4 -.4 6.4Z`;
        const peg = (dx, da) => `<path d="M${f(dx)} -4.4C${f(dx - 1.6)} -4.4 ${f(dx - 1.7)} -2 ${f(dx - 1.4)} .8L${f(dx - 1.2)} 7.2Q${f(dx)} 8.2 ${f(dx + 1.2)} 7.2L${f(dx + 1.4)} .8C${f(dx + 1.7)} -2 ${f(dx + 1.6)} -4.4 ${f(dx)} -4.4Z" transform="rotate(${da})" fill="${dx < 0 ? "#E8BF85" : KRAFT}" ${OUT(1.2)}/>`;
        const k = f(-Math.min(hw * .56, 13)), ky = f(ny(hw, 0, 3, k) - 3);
        return `<clipPath id="cpsFortQuilt"><path d="${d}"/></clipPath><path d="${d}" ${WF}/><g clip-path="url(#cpsFortQuilt)">${sq}</g><path d="${d}" fill="none" ${OUT(2.2)}/>${line(arcP(hw, 1.6, 3.2, .93), "#fff", .9, "1.8 1.9")}
          <g transform="translate(${k} ${ky}) rotate(9)"><path d="${tails}" fill="${RED}" ${OUT(1.6)}/><path d="M-5.8 12.2Q-3.8 12.4 -2.2 13.4M5.2 12.8Q3.4 12.4 1.6 12.9" fill="none" stroke="${CREAM}" stroke-width=".9" stroke-linecap="round"/>
          <g transform="translate(0 3.6) rotate(-10) scale(1.08)">${peg(-1.45, 3)}${peg(1.45, -3)}<path d="M-3 .4H3" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/><path d="M-3 .4H3" stroke="${SILVER}" stroke-width="1.1" stroke-linecap="round"/></g></g>`; }}
  ];

  const chest = [
    // a tin can on a string: hold it to your ear, somebody is talking at the other end
    {id: "set-tincanphone", name: "Tin-Can Phone", at: "mid", def: "#6F95AE", anim: true, art: () => {
      const can = `<path d="M-5.8 -5.2L-5 6.4Q0 8.4 5 6.4L5.8 -5.2Z" fill="#D6DCE0" ${OUT(1.5)}/><path d="M-5.6 -2.2Q0 -.2 5.6 -2.2L5.1 4.6Q0 6.6 -5.1 4.6Z" ${WF} ${OUT(.9)}/><path d="M-4 -1.2L-3.6 5M4.4 -1.3L4 4.7" stroke="#fff" stroke-opacity=".45" stroke-width=".9" stroke-linecap="round"/>
        <path d="M-1.6 1.3C-2.4 -.3 .4 -.8 .9 .5C1.4 1.8 -.2 2 -.3 3.1M-.35 4.3V4.4" fill="none" stroke="${CREAM}" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/>
        <ellipse cx="0" cy="-5.2" rx="5.8" ry="2" fill="#EEF1F2" ${OUT(1.3)}/><ellipse cx="0" cy="-5" rx="4.3" ry="1.25" fill="#8E9AA3"/><path d="M0 -5L0 -4.6" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`;
      return `<g transform="translate(0 2.8)"><g transform="translate(0 -9.4)">${A("swing", `<g transform="translate(0 9.4)">${line2("M0 -5C-.8 -7.4 .8 -9 0 -11.6", .8, CREAM)}${can}</g>`, "animation-duration:2s")}</g><g transform="translate(0 -10.6)"><path d="M-4.4 -1.6L4 -2.2L4.6 1.4L-3.8 2Z" fill="${RED}" ${OUT(1)}/><path d="M-4.4 -1.6l1 1.2l-.6 1l1.2 1.4M4 -2.2l-.8 1.2l.8 1l-.6 1.4" fill="none" stroke="${INK}" stroke-width=".5" opacity=".5"/></g></g>`; }}
  ];
  return {head, face, neck, chest};
});
