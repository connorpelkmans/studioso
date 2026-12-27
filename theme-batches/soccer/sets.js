/* Signature Set of the Match Day theme (soccer): what a regular in the grandstand turns up in. Drawn with the shared kit (COMP_SET_KIT in 98-comp-sets.js),
   on the same anchors as every other set piece. */
COMP_SETS.push(
  {id: "terrace", name: "Grandstand Regular", theme: "Hobbies", skins: ["soccer"], blurb: "A halftime pie worn as a hat, still steaming, shades cut from the goal net with a ball stuck in one side, a striped fan scarf and the number nine off the scoreboard.", pieces: ["set-piehat", "set-netshades", "set-barscarf", "set-ninetile"]}
);
COMP_SET_PARTS.push((K, T) => {
  const {OUT, INK} = K, {f, WF, WS, A, line2, bandD, temples} = T;
  const head = [
    // a hot pie from the snack stand, in its striped paper case, with a crimped lid and two vents
    {id: "set-piehat", name: "Halftime Pie Hat", def: "#DDA254", anim: true, icon: [11, .8], art: () =>
      `${A("rise", line2("M-4.6 -16.6q-2.4 -2 0 -4t0 -4.2", 1.5, "#FFFFFF"), "transform-origin:-4.6px -16px")}${A("rise", line2("M4.4 -17q-2.2 -1.8 0 -3.6t0 -3.8", 1.5, "#FFFFFF"), "transform-origin:4.4px -16px;animation-delay:-.8s")}
      <path d="M-14.6 -7.4L-12.2 2.6Q0 5.4 12.2 2.6L14.6 -7.4Z" fill="#FFFFFF" ${OUT(2.2)}/><path d="M-12.6 -6.4L-10.8 3.1L-7.6 3.6L-8.6 -6ZM-5 -5.8L-4.4 4.1L-1 4.3L-1.1 -5.6ZM2.6 -5.6L2.4 4.3L5.8 3.9L6.6 -5.8ZM10 -6L9 3.4L11.6 2.8L13.6 -6.6Z" fill="#D5393F"/><path d="M-14.6 -7.4L-12.2 2.6Q0 5.4 12.2 2.6L14.6 -7.4Z" fill="none" ${OUT(2.2)}/>
      <path d="M-17.2 -6.8Q-18.4 -9.4 -15.8 -10.6Q-13 -15.6 -5.4 -16.8Q0 -17.6 5.6 -16.8Q13 -15.6 15.8 -10.6Q18.4 -9.4 17.2 -6.8Q16.4 -4.6 13.6 -5.2Q12 -3 9 -4.2Q7 -2.2 4.2 -3.6Q2 -1.8 -.4 -3.4Q-3 -1.8 -5 -3.6Q-7.6 -2.2 -9.4 -4.2Q-12.2 -3 -13.8 -5.2Q-16.6 -4.6 -17.2 -6.8Z" ${WF} ${OUT(2.4)}/>
      <path d="M-13.6 -7.8Q-7 -5.4 0 -5.4T13.6 -7.8" fill="none" stroke="#7E4A1E" stroke-opacity=".55" stroke-width="1.3" stroke-linecap="round"/><path d="M-13.4 -5.6L-12.4 -7.6M-9 -4.6L-8.2 -6.8M-4.6 -4L-4 -6.2M0 -3.8V-6M4.4 -4L4 -6.2M9 -4.6L8.2 -6.8M13.4 -5.6L12.4 -7.6" stroke="#7E4A1E" stroke-opacity=".6" stroke-width="1" stroke-linecap="round"/>
      <path d="M-5.4 -13.6L-3 -10.4M5.4 -13.6L3 -10.4" stroke="#6A3A1C" stroke-width="1.9" stroke-linecap="round"/><path d="M-11.6 -11.2Q-9 -13.8 -5.8 -14.8" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.8" stroke-linecap="round"/>`}
  ];
  const face = [
    // six-sided frames with the goal net across the lenses; one side has caught the ball
    {id: "set-netshades", name: "Net Shades", def: "#FFFFFF", art: g => {
      const hw = Math.min(g.R * 1.16, g.gap / 2 - .5), hh = g.R * .96, hex = `M${f(-hw)} 0L${f(-hw * .54)} ${f(-hh)}H${f(hw * .54)}L${f(hw)} 0L${f(hw * .54)} ${f(hh)}H${f(-hw * .54)}Z`, s = g.R * .36;
      let net = ""; for (let r = -3; r <= 3; r++) for (let c = -3; c <= 3; c++) { const x = (c + (r & 1 ? .5 : 0)) * s * 1.732, y = r * s * 1.5; if (y < -hh * .1) continue; net += `M${f(x)} ${f(y - s)}L${f(x + s * .866)} ${f(y - s * .5)}V${f(y + s * .5)}M${f(x + s * .866)} ${f(y - s * .5)}L${f(x + s * 1.732)} ${f(y - s)}`; }
      const br = g.R * .36, P = [0, 1, 2, 3, 4].map(i => { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; return [Math.cos(a), Math.sin(a)]; });
      const ball = `<g transform="translate(${f(hw * .34)} ${f(hh * .46)})"><circle r="${f(br)}" fill="#FFFFFF" ${OUT(Math.max(.8, br * .24))}/><path d="${P.map(([x, y], i) => (i ? "L" : "M") + f(x * br * .42) + " " + f(y * br * .42)).join("")}Z" fill="#22304A"/>${P.map(([x, y]) => `<path d="M${f(x * br * .42)} ${f(y * br * .42)}L${f(x * br * .8)} ${f(y * br * .8)}" stroke="#22304A" stroke-width="${f(Math.max(.4, br * .13))}"/>`).join("")}</g>`;
      const lens = (x, id, caught) => `<g transform="translate(${f(x)} ${g.y})"><clipPath id="${id}"><path d="${hex}"/></clipPath><path d="${hex}" fill="url(#cpsSocLens)" fill-opacity=".72"/><g clip-path="url(#${id})"><path d="${net}" fill="none" stroke="#FFFFFF" stroke-width="${f(Math.max(.6, g.R * .09))}" stroke-linecap="round" stroke-linejoin="round" opacity=".95"/></g><path d="${hex}" fill="none" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="${hex}" fill="none" ${WS("#FFFFFF")} stroke-width="2.7" stroke-linejoin="round"/>${caught ? ball : ""}<path d="M${f(-hw * .62)} ${f(-hh * .42)}L${f(-hw * .44)} ${f(-hh * .68)}H${f(-hw * .02)}" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></g>`;
      return `<defs><linearGradient id="cpsSocLens" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1D5231"/><stop offset="1" stop-color="#8DC65E"/></linearGradient></defs>
        ${line2(`M${f(g.lx + hw - .8)} ${f(g.y - .4)}Q${g.mx} ${f(g.y - g.R * .42)} ${f(g.rx - hw + .8)} ${f(g.y - .4)}`, 2, WS("#FFFFFF"))}${temples(g, 1.8, WS("#FFFFFF"))}${lens(g.lx, "cpsSocNetL", false)}${lens(g.rx, "cpsSocNetR", true)}`; }}
  ];
  const neck = [
    // a bar scarf, knitted at home, with one end left to swing
    {id: "set-barscarf", name: "Striped Fan Scarf", def: "#D5393F", anim: true, icon: [-7, .85], art: hw => {
      const B = bandD(hw, -5, 3.2, 4.4, 3.6), k = f(-Math.min(hw * .46, 11)), w = 5.6, x0 = -hw - 5, TL = `M${f(+k - 4.6)} 5.4L${f(+k - 5.4)} 21L${f(+k + 4.4)} 21.6L${f(+k + 4.8)} 5.8Z`;
      let bars = "", rib = ""; for (let x = x0 + w * .6, i = 0; x < hw + 6; x += w, i++) { if (i % 2) bars += `<rect x="${f(x)}" y="-8" width="${w}" height="22" fill="#FFFFFF"/>`; rib += `<path d="M${f(x)} -8V14M${f(x + w / 2)} -8V14" stroke="${INK}" stroke-opacity=".13" stroke-width=".8"/>`; }
      const fr = [0, 1, 2, 3, 4].map(i => { const x = +k - 4.4 + i * 2.1; return `<path d="M${f(x)} ${f(21.2 + i * .1)}v2.8" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/><path d="M${f(x)} ${f(21.2 + i * .1)}v2.8" ${i % 2 ? `stroke="#FFFFFF"` : WS("#D5393F")} stroke-width="1.1" stroke-linecap="round"/>`; }).join("");
      return `<clipPath id="cpsSocBar"><path d="${B}"/></clipPath><clipPath id="cpsSocEnd"><path d="${TL}"/></clipPath>
        ${A("swing", `${fr}<path d="${TL}" ${WF}/><g clip-path="url(#cpsSocEnd)"><path d="M${f(+k - 8)} 10.2l16 .4v4.4l-16 -.4ZM${f(+k - 8)} 18l16 .4v1.8l-16 -.4Z" fill="#FFFFFF"/></g><path d="${TL}" fill="none" ${OUT(2)}/>`, `transform-origin:${k}px 3px`)}
        <path d="${B}" ${WF}/><g clip-path="url(#cpsSocBar)">${bars}${rib}<path d="M${f(-hw - 6)} 5.6Q0 13 ${f(hw + 6)} 5.6V16H${f(-hw - 6)}Z" fill="${INK}" opacity=".12"/></g><path d="${B}" fill="none" ${OUT(2.2)}/>
        <path d="M${f(+k - 5.8)} -.2Q${k} 2.6 ${f(+k + 5.8)} -.8L${f(+k + 5.4)} 7.4Q${k} 10 ${f(+k - 5.4)} 8Z" ${WF} ${OUT(2)}/><path d="M${f(+k - 2.6)} 2.4V7.6M${f(+k + 1.4)} 2.2V7.6" stroke="${INK}" stroke-opacity=".25" stroke-width="1" stroke-linecap="round"/>`; }}
  ];
  const chest = [
    // the nine off the scoreboard, still on its nail
    {id: "set-ninetile", name: "Scoreboard Nine", at: "pin", def: "#EDF3F8", anim: true, art: () =>
      A("swing", `<path d="M-7.2 -7.4L7.2 -7L6.8 9.4L-7 9Z" ${WF} ${OUT(1.7)}/><path d="M-6.4 -6.6L6.4 -6.2V-4.6L-6.4 -5Z" fill="#D5393F"/><path d="M-6.2 7.2L6 7.6" stroke="${INK}" stroke-opacity=".18" stroke-width="1.4"/>
        <path d="M3.4 .2Q1.8 2.4 -.4 2Q-3.4 1.4 -2.8 -1.2Q-2.2 -3.4 .4 -3.2Q3.6 -2.8 3.2 1Q2.8 4.8 -.6 6.8" fill="none" stroke="#22304A" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>`, "transform-origin:0px -8px") + `<circle cx="0" cy="-8" r="1.7" fill="#BACCD8" ${OUT(1)}/><path d="M-.6 -8.6l.6 -.3" stroke="#fff" stroke-width=".7" stroke-linecap="round"/>`}
  ];
  return {head, face, neck, chest};
});
