/* The Signature Set for Vet Clinic (vetmed). Drawn with the shared kit (COMP_SET_KIT in 98-comp-sets.js), on the same anchors as every other set piece. */
COMP_SETS.push(
  {id: "farmvisit", name: "Farm Visit", theme: "Studies", skins: ["vetmed"], blurb: "A tweed cap a hen has settled on, glasses mended with yellow vet wrap, a leash that got chewed through and a prize ribbon for the bravest patient.", pieces: ["set-broodycap", "set-mendedspecs", "set-chewedlead", "set-bravestpatient"]}
);
COMP_SET_PARTS.push((K, T) => {
  const {OUT, INK} = K, {f, WF, WS, SILVER, SILVER_D, A, line2, ny, arcP, temples, shine} = T;
  const WRAP = "#F0B63C", WRAP_D = "#C68A1E";
  return {
    head: [
      // a tweed flat cap with a speckled hen asleep on it; she breathes
      {id: "set-broodycap", name: "Broody Hen Cap", def: "#8A7350", anim: true, icon: [12, .78], art: () => {
        const hen = `<path d="M7.4 -13.4L11.4 -20.4L13 -16.8L15.8 -16.6L14 -13.6L15.6 -12L10.6 -8.4Z" fill="#6A5A4A" ${OUT(1.6)}/>
          <path d="M-9 -20.6L-9.4 -23.6L-7.3 -22.4L-6.1 -24.6L-4.7 -22.5L-2.9 -23.2L-3.4 -20Z" fill="#C24A34" ${OUT(1.3)}/>
          <path d="M-6.4 -21.2C-9.8 -21.2 -11 -18.6 -10.6 -15.8C-10.4 -13.4 -12.4 -12.4 -12 -9.2C-11.4 -5.6 -6 -5 0 -5C7.4 -5 12.6 -6 12.6 -10.8C12.6 -14.6 8.8 -16.4 5 -15.6C1 -14.8 -2.2 -15.4 -2.6 -18C-2.9 -20 -4.2 -21.2 -6.4 -21.2Z" fill="#FFF7E3" ${OUT(2)}/>
          <path d="M-11.4 -8.4Q-6 -5.6 0 -7.4Q6 -5.6 11.8 -9.6Q11 -6 0 -6Q-9.4 -6 -11.4 -8.4Z" fill="#E2D0A8"/><path d="M-.6 -12.8C2.6 -14.2 7.4 -13 9.4 -9.8C6.8 -10 6.6 -7.8 4 -8.4C4 -6.8 .2 -7.4 -1.2 -9.8Z" fill="#DCC79A" ${OUT(1)}/>
          <path d="M-10.8 -18.8L-14 -17L-10.6 -16Z" fill="#E39A34" ${OUT(1)}/><path d="M-10.6 -15.8C-9.4 -16 -9 -14.4 -9.4 -13.2C-10 -12.4 -11.2 -13 -11 -14.6Z" fill="#C24A34" ${OUT(.8)}/><path d="M-8.8 -18.2q1.1 1.2 2.4 .1" fill="none" stroke="${INK}" stroke-width="1.2" stroke-linecap="round"/>
          <path d="M-7 -13l.6 1M-4.4 -14.2l.5 1M-8.8 -10.2l.8 .8M-5.4 -10.6l.6 1M-3 -11.8l.6 1M2.4 -14.2l.7 .4M-6.8 -7.8l.8 .5" stroke="#6A5A4A" stroke-width="1.2" stroke-linecap="round"/>`;
        return `${A("bob", hen, "animation-duration:3.4s;--bob:-.7px")}
          <path d="M-9.6 -6.4l-4.4 -2.2M-6 -5.8l-3.6 -3M9 -6.2l4.8 -1.8M5.6 -5.6l4 -2.8" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/><path d="M-9.6 -6.4l-4.4 -2.2M-6 -5.8l-3.6 -3M9 -6.2l4.8 -1.8M5.6 -5.6l4 -2.8" stroke="#E6C15E" stroke-width="1.1" stroke-linecap="round"/>
          <path d="M-17 2.2C-18.6 -3.4 -12 -7.8 0 -7.8C12 -7.8 18.6 -3.4 17 2.2Q0 -.6 -17 2.2Z" ${WF} ${OUT(2.4)}/>
          <path d="M-13.4 -1.4l1.4 -1.4l1.4 1.4M-8.6 -2.6l1.4 -1.4l1.4 1.4M-3.6 -3.2l1.4 -1.4l1.4 1.4M1.4 -3.2l1.4 -1.4l1.4 1.4M6.4 -2.8l1.4 -1.4l1.4 1.4M11 -1.6l1.4 -1.4l1.4 1.4M-6 -5.4l1 -1l1 1M4 -5.4l1 -1l1 1" fill="none" stroke="${INK}" stroke-opacity=".34" stroke-width=".9" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M-14.6 -2.4Q-10.6 -5.6 -4 -6.2" fill="none" stroke="#fff" stroke-opacity=".34" stroke-width="1.5" stroke-linecap="round"/>
          <path d="M-14 1.3Q0 -1.2 14 1.3Q13 6 0 6.6Q-13 6 -14 1.3Z" ${WF} ${OUT(2.2)}/><path d="M-14 1.3Q0 -1.2 14 1.3Q13 6 0 6.6Q-13 6 -14 1.3Z" fill="${INK}" opacity=".2"/><path d="M-10.4 3Q0 1.2 10.4 3" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="1" stroke-linecap="round"/>`; }}
    ],
    face: [
      // round horn-rims, the bridge bound up in yellow vet wrap with the end left loose
      {id: "set-mendedspecs", name: "Mended Glasses", def: "#8E3F24", art: g => {
        const r = f(Math.min(g.R * 1.1, g.gap / 2 - 1.4)), w = f(Math.max(5, g.gap - 2 * r + 2.6)), h = f(Math.max(3.6, r * .62)), y = f(g.y - r * .22), x0 = f(g.mx - w / 2);
        const lens = x => `<circle cx="${x}" cy="${g.y}" r="${r}" fill="#FFFDF0" fill-opacity=".3"/><circle cx="${x}" cy="${g.y}" r="${r}" fill="none" stroke="${INK}" stroke-width="3.6"/><circle cx="${x}" cy="${g.y}" r="${r}" fill="none" ${WS("#8E3F24")} stroke-width="1.7"/><g transform="translate(${x} ${g.y})">${shine(r)}</g>`;
        return `${temples(g, 1.7, WS("#8E3F24"))}${lens(g.lx)}${lens(g.rx)}
          <g transform="rotate(-7 ${g.mx} ${y})"><path d="M${f(g.mx + w * .3)} ${f(y - h * .4)}l${f(h * .5)} ${f(-h * .9)}l${f(h * .32)} ${f(h * .5)}l${f(h * .6)} 0l${f(-h * .5)} ${f(h * .8)}Z" fill="${WRAP}" ${OUT(1.1)}/>
          <path d="M${x0} ${f(y - h * .5)}Q${g.mx} ${f(y - h * .72)} ${f(x0 + w)} ${f(y - h * .5)}L${f(x0 + w)} ${f(y + h * .5)}Q${g.mx} ${f(y + h * .72)} ${x0} ${f(y + h * .5)}Z" fill="${WRAP}" ${OUT(1.5)}/><path d="M${f(x0 + w * .3)} ${f(y - h * .5)}l${f(w * .1)} ${f(h)}M${f(x0 + w * .64)} ${f(y - h * .52)}l${f(-w * .06)} ${f(h * 1.04)}" stroke="${WRAP_D}" stroke-width="1" stroke-linecap="round"/></g>`; }}
    ],
    neck: [
      // a webbing leash slung round the neck: the clip on one end, tooth marks on the other
      {id: "set-chewedlead", name: "Chewed Leash", def: "#F0B63C", icon: [-10, .85], art: hw => {
        const d = arcP(hw, -1.4, 4.6, .97), kx = f(-hw * .3), ky = +ny(hw, -1.4, 4.6, -hw * .3);
        return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="${d}" fill="none" ${WS("#F0B63C")} stroke-width="4.2" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width=".9" stroke-dasharray="1.8 1.5" stroke-linecap="round"/>
          <g transform="translate(${kx} ${f(ky + 1)})"><path d="M.4 0Q-5 3.6 -5.6 8" fill="none" stroke="${INK}" stroke-width="5.8" stroke-linecap="round"/><path d="M.4 0Q-5 3.6 -5.6 8" fill="none" ${WS("#F0B63C")} stroke-width="3.2" stroke-linecap="round"/>
            <path d="M-7.4 7.4L-3.8 8L-3.4 11.4L-4.9 9.9L-5.5 13L-6.7 10.2L-8.6 12L-8.2 9.2L-9.8 8.6Z" ${WF} ${OUT(1.2)}/>
            <path d="M.6 0Q2.6 3 2.6 6" fill="none" stroke="${INK}" stroke-width="5.8" stroke-linecap="round"/><path d="M.6 0Q2.6 3 2.6 6" fill="none" ${WS("#F0B63C")} stroke-width="3.2" stroke-linecap="round"/>
            <path d="M.9 6.2H4.3V8.2H.9Z" fill="${SILVER_D}" ${OUT(1)}/><path d="M2.6 8.2C-.4 8.8 -.2 13 2.6 13.2C5.4 13.2 5.8 10.4 4.8 9.2" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M2.6 8.2C-.4 8.8 -.2 13 2.6 13.2C5.4 13.2 5.8 10.4 4.8 9.2" fill="none" stroke="${SILVER}" stroke-width="1.3" stroke-linecap="round"/>
            <path d="M-3 -2.2Q.4 -3.6 3.4 -1.6Q4.4 1 2.8 2.8Q-.2 4 -2.8 2.6Q-4 .2 -3 -2.2Z" ${WF} ${OUT(1.4)}/><path d="M-1.6 -1.4Q.6 -1.8 1.8 1.6" fill="none" stroke="${INK}" stroke-opacity=".3" stroke-width="1" stroke-linecap="round"/></g>`; }}
    ],
    chest: [
      // a pleated rosette with a paw in the middle, its ribbons swinging
      {id: "set-bravestpatient", name: "Bravest Patient", at: "pin", def: "#C24A34", anim: true, art: () => { let p = "", l = ""; for (let i = 0; i < 22; i++) { const a = i * Math.PI / 11, q = i % 2 ? 6.7 : 8; p += (i ? "L" : "M") + f(q * Math.cos(a)) + " " + f(q * Math.sin(a) - 2); if (i % 2) l += `M${f(4.6 * Math.cos(a))} ${f(4.6 * Math.sin(a) - 2)}L${f(6.3 * Math.cos(a))} ${f(6.3 * Math.sin(a) - 2)}`; }
        const tails = `<path d="M-4 0L-5.8 11.6L-2.8 10L-1 12.6L1.4 1Z" ${WF} ${OUT(1.4)}/><path d="M-4 0L-5.8 11.6L-2.8 10L-1 12.6L1.4 1Z" fill="${INK}" opacity=".22"/><path d="M0 1L2.4 12.4L4 9.8L7 10.8L4.2 0Z" ${WF} ${OUT(1.4)}/>`;
        return `${A("swing", tails, "animation-duration:2.2s")}<path d="${p}Z" ${WF} ${OUT(1.7)}/><path d="${l}" stroke="${INK}" stroke-opacity=".34" stroke-width=".9" stroke-linecap="round"/><circle cx="0" cy="-2" r="4.3" fill="#FBF4E2" ${OUT(1.1)}/>
          <path d="M0 -2.2C1.3 -2.2 2.2 -1 1.9 -.1C1.5 .8 .7 .3 0 .4C-.7 .3 -1.5 .8 -1.9 -.1C-2.2 -1 -1.3 -2.2 0 -2.2Z" ${WF}/><circle cx="-2.2" cy="-2.7" r=".75" ${WF}/><circle cx="-.8" cy="-3.9" r=".8" ${WF}/><circle cx=".9" cy="-3.9" r=".8" ${WF}/><circle cx="2.3" cy="-2.7" r=".75" ${WF}/>`; }}
    ]
  };
});
