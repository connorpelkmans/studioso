/* Signature Set for Backstage (theatre): everything in it came out of the prop trunk or the wardrobe room */
COMP_SETS.push(
  {id: "propbox", name: "From the Prop Box", theme: "Studies", skins: ["theatre"], blurb: "A cardboard crown with one jewel hanging by a thread, prop spectacles with no glass in them, the wardrobe room's tape measure and a rose somebody threw on opening night.", pieces: ["set-cardcrown", "set-propspecs", "set-tapemeasure", "set-thrownrose"]}
);
COMP_SET_PARTS.push((K, T) => {
  const {OUT, INK} = K, {f, WF, WS, SILVER, SILVER_D, A, line2, ny, bandD, pair, temples} = T;
  const head = [
    // gold paint that stops short of the edges, so the brown card shows; one point bent over, a strip of tape at the join
    {id: "set-cardcrown", name: "Cardboard Crown", def: "#E3AE3E", icon: [2, .95], anim: true, art: () =>
      `<path d="M-15.6 3.4L-18 -12.4L-10.4 -5.6L-7.2 -16.6L-1.2 -6.4L3.6 -18.6L7.4 -5.8L13.4 -13.6L15.6 3.4Q0 -1.4 -15.6 3.4Z" fill="#B98A56" ${OUT(2.4)}/>
      <path d="M-14.2 1.4L-16 -8.4L-10 -3L-6.8 -13L-1.4 -4L3.4 -15L6.8 -3.8L12 -9.6L14.2 1.6Q0 -3 -14.2 1.4Z" ${WF}/>
      <path d="M-13.4 -1.4L-8.6 -2.6M-7 -7.6L-5 -4.2M2 -9L1.4 -4.6M9 -4.6L12.8 -3.4M-3.4 -2.6L2.6 -2.8" stroke="#fff" stroke-opacity=".45" stroke-width="1.2" stroke-linecap="round"/>
      <path d="M13.4 -13.6L18.6 -8.8L10.8 -8.4Z" fill="#8F6638" ${OUT(1.6)}/>
      <path d="M-15.2 -.2Q0 -4.8 15.2 -.2" fill="none" stroke="${INK}" stroke-opacity=".22" stroke-width="1"/>
      <path d="M-13.2 -4.4L-9 -5.4L-7.6 1.6L-12 2.6Z" fill="#F4EBD8" ${OUT(1)}/>
      <circle cx="-2" cy="-1.4" r="2.6" fill="#C0392F" ${OUT(1.4)}/><path d="M-3.2 -1.4H-.8M-2 -2.6V-.2" stroke="#fff" stroke-opacity=".7" stroke-width=".6"/>
      <circle cx="9.8" cy="-.8" r="1.7" fill="#8F6638" fill-opacity=".8"/>
      ${A("swing", `<path d="M9.8 -.8L10.4 7.4" stroke="${INK}" stroke-width=".8"/><circle cx="10.6" cy="9.6" r="2.6" fill="#2B7A7E" ${OUT(1.4)}/><path d="M9.4 9.6H11.8M10.6 8.4V10.8" stroke="#fff" stroke-opacity=".7" stroke-width=".6"/>`, "animation-duration:2.2s;transform-origin:9.8px -.8px")}`}
  ];
  const face = [
    // round frames, nothing in them, taped at the bridge; the prop department's label still tied to one arm
    {id: "set-propspecs", name: "Prop Spectacles", def: "#8A5630", anim: true, art: g => {
      const R = f(Math.min(g.R * 1.12, g.gap / 2 - .6)), x = f(g.rx + g.R * 1.16), y = f(g.y - g.R * .2);
      return `${temples(g, 1.7, WS("#8A5630"))}${line2(`M${f(g.lx + +R - .3)} ${f(g.y - g.R * .3)}Q${g.mx} ${f(g.y - g.R * .85)} ${f(g.rx - +R + .3)} ${f(g.y - g.R * .3)}`, 1.9, WS("#8A5630"))}
        ${pair(g, () => `<circle r="${R}" fill="none" stroke="${INK}" stroke-width="3.9"/><circle r="${R}" fill="none" ${WS("#8A5630")} stroke-width="2"/>`)}
        <path d="M${f(g.mx - 1.9)} ${f(g.y - g.R * .95)}L${f(g.mx + 1.7)} ${f(g.y - g.R * 1.02)}L${f(g.mx + 2.1)} ${f(g.y - g.R * .16)}L${f(g.mx - 1.6)} ${f(g.y - g.R * .1)}Z" fill="#F4EBD8" ${OUT(1)}/>
        ${A("swing", `<path d="M${x} ${y}q1.6 2 1 4.2" fill="none" stroke="${INK}" stroke-width=".8"/><g transform="translate(${f(+x + 1)} ${f(+y + 3.8)}) rotate(-8)"><path d="M-1.8 1.4L0 0L1.8 1.4V7H-1.8Z" fill="#F4EBD8" ${OUT(1)}/><path d="M-.8 3.4H.8M-.8 5H.6" stroke="#C0392F" stroke-width=".7"/></g>`, `animation-duration:2.6s;transform-origin:${x}px ${y}px`)}`; }}
  ];
  const neck = [
    // slung round the neck the way every costume maker wears it, one end always longer than the other
    {id: "set-tapemeasure", name: "Tape Measure", def: "#EBC062", icon: [-6, .85], anim: true, art: hw => {
      const B = bandD(hw, -4, 3, .6, 3.1), n = Math.max(8, Math.round(hw / 1.7)); let tk = "";
      for (let i = 1; i < n; i++) { const x = -hw + 2 * hw * i / n; tk += `M${f(x)} ${f(+ny(hw, -3.6, 3, x))}v${i % 4 ? 1.7 : 3}`; }
      const a = f(-Math.min(hw * .34, 7)), b = f(Math.min(hw * .3, 6)), end = (l, t) => { let s = ""; for (let i = 1; i < l / 1.9 - 1; i++) s += `M-2.1 ${f(i * 1.9 + .6)}h${i % 4 ? 1.6 : 2.8}`; return `<path d="M-2.3 0H2.3L${f(2.5 + t)} ${l}H${f(-2.1 + t)}Z" ${WF} ${OUT(1.7)}/><path d="${s}" stroke="${INK}" stroke-width=".7"/><path d="M${f(-2.2 + t)} ${f(l - 2.4)}H${f(2.4 + t)}V${l}H${f(-2.1 + t)}Z" fill="${SILVER}" ${OUT(1.2)}/>`; };
      return `<g transform="translate(${b} 2.6)">${A("swing", end(9.6, -.3), "animation-duration:3.1s;transform-origin:0 0")}</g><g transform="translate(${a} 2.6)">${A("swing", end(14.4, .5), "animation-duration:2.7s;transform-origin:0 0")}</g>
        <path d="${B}" ${WF} ${OUT(2.1)}/><path d="${tk}" stroke="${INK}" stroke-width=".7"/>`; }}
  ];
  const chest = [
    // pinned on in a hurry, stem and all
    {id: "set-thrownrose", name: "Thrown Rose", at: "pin", def: "#B8282F", anim: true, art: () =>
      `${A("swing", `${line2("M.4 1Q2.4 6.4 .6 12.4", 1.5, "#57703F")}<path d="M1.6 6.4Q5.4 3 8.4 5.2Q6.4 9 1.8 8.4Z" fill="#6E8A4E" ${OUT(1.3)}/><path d="M1.4 9.4Q-2.6 7 -5 9.6Q-2.6 12.4 1.2 11.2Z" fill="#57703F" ${OUT(1.3)}/>
      <path d="M-6.6 1.6L-8 -3.6L-4.4 -7.8L.4 -9.6L5.4 -7.6L7.6 -3L6 2.4L1.4 5L-3.6 4.6Z" ${WF} ${OUT(2)}/><path d="M7.6 -3L6 2.4L1.4 5L-3.6 4.6L-6.6 1.6Q2.6 3 7.6 -3Z" fill="${INK}" fill-opacity=".24"/><path d="M-4.6 -3.4Q-1 .8 4.4 -3M-2.6 -6.2Q.4 -2.8 3.4 -6.4" fill="none" stroke="${INK}" stroke-opacity=".5" stroke-width="1.2" stroke-linecap="round"/><path d="M-6 -3Q-5.4 .6 -2.4 2.4" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1" stroke-linecap="round"/>`, "animation-duration:3.4s;transform-origin:0 2px")}
      <path d="M-5.6 5.2L4.8 3.2" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/><path d="M-5.6 5.2L4.8 3.2" stroke="${SILVER}" stroke-width="1.2" stroke-linecap="round"/><circle cx="-6" cy="5.4" r="1.7" fill="${SILVER_D}" ${OUT(1.1)}/>`}
  ];
  return {head, face, neck, chest};
});
