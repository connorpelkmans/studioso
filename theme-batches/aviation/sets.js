/* Signature Set for Flight Deck (aviation): captain's cap and headset, a head-up display visor, a windsock scarf and a working attitude dial */
COMP_SETS.push(
  {id: "flightdeck", name: "Cleared for Takeoff", theme: "Studies", skins: ["aviation"], blurb: "A captain's cap with the headset on over it, specs that show the horizon, a scarf cut from an old windsock and the dial that tells you which way is up.", pieces: ["set-captainscap", "set-hudspecs", "set-windsockscarf", "set-horizondial"]}
);
COMP_SET_PARTS.push((K, T) => {
  const {OUT, INK} = K, {f, WF, WS, GOLD, GOLD_D, GOLD_L, SILVER, SILVER_D, A, line2, ny, along, band, bandD, arcP, star, spark, pair, bridge, temples, shine, rr} = T;
  const head = [
    // a white-topped captain's cap: navy band, gold braid, a glossy peak, gold wings, and a headset worn over the crown with its boom mic
    {id: "set-captainscap", name: "Captain's Cap & Headset", def: "#22386B", icon: [8, .8], anim: true, art: () => {
      const wing = `<path d="M1.6 -1.4Q5 -3.4 8.6 -2.8Q7.8 -1.9 8 -1.2Q6.2 -1.1 6.3 -.3Q4.6 -.1 4.7 .7Q3 .9 1.6 .9Z" fill="${GOLD}" ${OUT(.7)}/><path d="M3 -1.5H7.2M3 -.4H5.6" stroke="${GOLD_D}" stroke-width=".4"/>`;
      return `<path d="M-13 -4.6C-20.6 -7.4 -21.6 -12.6 -15.4 -15Q-8 -17.8 0 -17.4Q8 -17.8 15.4 -15C21.6 -12.6 20.6 -7.4 13 -4.6Z" fill="#FDFDFB" ${OUT(2.4)}/><path d="M-18.6 -10.6Q-10 -14.4 0 -14.2Q10 -14.4 18.6 -10.6" fill="none" stroke="#C9D2E0" stroke-width="1.1" stroke-linecap="round"/><path d="M13.6 -13.8Q18.8 -11.6 16.4 -7.6" fill="none" stroke="#C9D2E0" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M-14.2 -6.4Q0 -8.6 14.2 -6.4V.8Q0 -1.4 -14.2 .8Z" ${WF} ${OUT(2)}/><path d="M-13.8 -4.6Q0 -6.8 13.8 -4.6M-13.8 -.9Q0 -3.1 13.8 -.9" fill="none" stroke="${GOLD}" stroke-width=".9"/>
        <path d="M-13.4 .4Q0 -1.8 13.4 .4Q12.6 6 0 6.6Q-12.6 6 -13.4 .4Z" fill="#1B1D2B" ${OUT(2)}/><path d="M-9 3Q0 1.6 9 3" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.1" stroke-linecap="round"/><path d="M-11 4Q0 6.6 11 4" fill="none" stroke="${GOLD}" stroke-width=".9" stroke-linecap="round"/>
        <g transform="translate(0 -9.4)">${wing}<g transform="scale(-1 1)">${wing}</g><circle r="2.5" fill="${GOLD}" ${OUT(1)}/>${star(0, .1, 1.6, "#22386B")}</g>
        <path d="M-17.4 2C-21 -15 -9 -21 0 -21S21 -15 17.4 2" fill="none" stroke="${INK}" stroke-width="4.8" stroke-linecap="round"/><path d="M-17.4 2C-21 -15 -9 -21 0 -21S21 -15 17.4 2" fill="none" stroke="#3FA36C" stroke-width="2.4" stroke-linecap="round"/><path d="M-13.4 -15.4Q-8 -20.4 0 -20.8" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width=".9" stroke-linecap="round"/>
        ${[-1, 1].map(s => `<g transform="scale(${s} 1)"><path d="${rr(14.8, -.4, 6, 10, 2.8)}" fill="#3FA36C" ${OUT(1.8)}/><path d="${rr(13.2, .8, 2.8, 7.6, 1.3)}" fill="#22252F" ${OUT(1)}/><path d="M18.6 2V6.6" stroke="#fff" stroke-opacity=".6" stroke-width="1.1" stroke-linecap="round"/></g>`).join("")}
        ${line2("M-19.4 8.6Q-20.4 12 -17.8 12.6", 1, "#3A4152")}<ellipse cx="-16.2" cy="12.4" rx="2.2" ry="1.6" fill="#22252F" ${OUT(1)}/>${A("glow", `<circle cx="-18" cy="4.4" r="1.1" fill="#FF6A4A"/>`, "animation-duration:1.6s")}`; }}
  ];
  const face = [
    // clear green glass in a slim frame, the horizon line and its ladder rocking gently across both lenses
    {id: "set-hudspecs", name: "Head-Up Display Specs", def: "#2C5FA8", anim: true, art: g => {
      const hw = Math.min(g.R * 1.14, g.gap / 2 - .5), hh = g.R * .96, lens = `M${f(-hw)} ${f(-hh * .8)}Q${f(-hw)} ${f(-hh)} ${f(-hw * .8)} ${f(-hh)}H${f(hw * .84)}Q${f(hw)} ${f(-hh)} ${f(hw)} ${f(-hh * .8)}L${f(hw * .92)} ${f(hh * .3)}Q${f(hw * .8)} ${f(hh)} ${f(hw * .2)} ${f(hh)}H${f(-hw * .3)}Q${f(-hw * .86)} ${f(hh)} ${f(-hw * .94)} ${f(hh * .3)}Z`;
      const G = "#5CFFB0", lad = `<path d="M${f(g.lx - hw * 1.3)} ${f(g.y)}H${f(g.mx - 1.4)}M${f(g.mx + 1.4)} ${f(g.y)}H${f(g.rx + hw * 1.3)}" stroke="${G}" stroke-width="1"/>${[g.lx, g.rx].map(x => `<path d="M${f(x - hw * .4)} ${f(g.y - hh * .5)}h${f(hw * .8)}M${f(x - hw * .4)} ${f(g.y + hh * .5)}h${f(hw * .8)}" stroke="${G}" stroke-width=".7" stroke-dasharray="1.4 .8"/>`).join("")}`;
      return `${line2(`M${f(g.lx + hw - .4)} ${f(g.y - hh * .6)}Q${g.mx} ${f(g.y - hh * .95)} ${f(g.rx - hw + .4)} ${f(g.y - hh * .6)}`, 1.9, WS("#2C5FA8"))}${temples(g, 1.6, WS("#2C5FA8"))}
        <clipPath id="cpsAviHud"><path transform="translate(${g.lx} ${g.y}) scale(-1 1)" d="${lens}"/><path transform="translate(${g.rx} ${g.y})" d="${lens}"/></clipPath>
        ${pair(g, () => `<path d="${lens}" fill="#7DF0C4" fill-opacity=".26"/>`)}<g clip-path="url(#cpsAviHud)">${A("bob", A("swing", lad, "animation-duration:3.4s;transform-box:fill-box;transform-origin:50% 50%"), "animation-duration:4.6s")}</g>
        ${pair(g, () => `<path d="${lens}" fill="none" stroke="${INK}" stroke-width="3.8" stroke-linejoin="round"/><path d="${lens}" fill="none" ${WS("#2C5FA8")} stroke-width="1.9" stroke-linejoin="round"/>${shine(g.R * .9)}`)}`; }}
  ];
  const neck = [
    // orange and white stripes round the neck, the end a real little windsock on its hoop, streaming out to the side
    {id: "set-windsockscarf", name: "Windsock Scarf", def: "#F2762E", icon: [-6, .8], anim: true, art: hw => {
      const B = bandD(hw, -4.8, 3, 2.8, 3.3), k = f(Math.min(hw * .5, 10)), n = Math.max(5, Math.round(hw / 3)); let st = "";
      for (let i = 0; i < n; i += 2) { const x = -hw + 2 * hw * (i + .5) / n, w = hw / n; st += `<path d="M${f(x - w)} -8L${f(x + w)} -8L${f(x + w * 1.1)} 12L${f(x - w * 1.1)} 12Z" fill="#FFF8EC"/>`; }
      const sock = `<path d="M0 -4.4Q8 -3.6 19 1.6Q20.4 3.4 18.4 4.6Q8 5 0 4.6Z" ${WF}/><path d="M4.6 -4Q5.4 .2 4.6 4.7L9 4.9Q9.6 .8 8.8 -3Z" fill="#FFF8EC"/><path d="M12.8 -1.6Q13.6 1.6 12.8 4.8L16 4.8Q16.6 2.4 16.2 .2Z" fill="#FFF8EC"/><path d="M0 -4.4Q8 -3.6 19 1.6Q20.4 3.4 18.4 4.6Q8 5 0 4.6Z" fill="none" ${OUT(1.7)}/><ellipse cx="0" cy=".1" rx="2.1" ry="4.8" fill="#8E3A12" ${OUT(1.7)}/><ellipse cx="0" cy=".1" rx="2.1" ry="4.8" fill="none" stroke="${SILVER}" stroke-width=".9"/>`;
      return `<clipPath id="cpsAviSck"><path d="${B}"/></clipPath><path d="${B}" ${WF}/><g clip-path="url(#cpsAviSck)">${st}<path d="M${f(-hw)} 1.4Q0 9 ${f(hw)} 1.4" fill="none" stroke="${INK}" stroke-opacity=".12" stroke-width="3"/></g><path d="${B}" fill="none" ${OUT(2.2)}/>
        <g transform="translate(${f(+k + 1.6)} 6.6) rotate(24)">${A("flutter", sock, "animation-duration:.9s")}</g><ellipse cx="${k}" cy="4" rx="3.4" ry="3" ${WF} ${OUT(1.7)}/><path d="M${f(+k - 1.8)} 3.2Q${k} 5.2 ${f(+k + 1.8)} 3.4" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width=".8" stroke-linecap="round"/>`; }}
  ];
  const chest = [
    // an attitude dial in a cream bezel: blue sky, brown ground, the little gold wings standing still while the horizon rolls
    {id: "set-horizondial", name: "Attitude Dial", at: "mid", def: "#FFF6E4", anim: true, art: () =>
      `<circle r="10" ${WF} ${OUT(2)}/><circle r="8.4" fill="none" stroke="${INK}" stroke-opacity=".18" stroke-width=".9"/>${[45, 135, 225, 315].map(a => `<circle cx="${f(9 * Math.cos(a * Math.PI / 180))}" cy="${f(9 * Math.sin(a * Math.PI / 180))}" r=".7" fill="${SILVER_D}"/>`).join("")}
      <clipPath id="cpsAviDial"><circle r="7.4"/></clipPath><g clip-path="url(#cpsAviDial)">${A("seek", `<path d="M-14 -14H14V.6H-14Z" fill="#4AA5EA"/><path d="M-14 .6H14V14H-14Z" fill="#A8642E"/><path d="M-14 .6H14" stroke="#fff" stroke-width="1"/><path d="M-2 -2.6H2M-1.2 -4.6H1.2M-2 3.6H2" stroke="#fff" stroke-width=".7" stroke-linecap="round"/>`, "animation-duration:9s")}</g><circle r="7.4" fill="none" ${OUT(1.2)}/>
      <path d="M-5.6 .4H-2.2L-1 2L0 .8L1 2L2.2 .4H5.6" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M-5.6 .4H-2.2L-1 2L0 .8L1 2L2.2 .4H5.6" fill="none" stroke="${GOLD}" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M0 -7L1.2 -5L-1.2 -5Z" fill="#FF8A3C"/><path d="M-5 -4.4A6.6 6.6 0 0 1 -1.6 -6.4" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="1" stroke-linecap="round"/>`}
  ];
  return {head, face, neck, chest};
});
