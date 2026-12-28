/* The Signature Set made to match the australia theme (skin). Drawn with the shared kit (COMP_SET_KIT in 98-comp-sets.js), on the same anchors as every other set piece. */
COMP_SETS.push(
  {id: "outbackdrover", name: "Outback Drover", theme: "Culture", skins: ["australia"], blurb: "A sweat-stained felt hat with a galah feather in the band, dust goggles, a neckerchief printed with kangaroos and a billy that's just come off the fire.", pieces: ["set-droverhat", "set-dustgoggles", "set-rookerchief", "set-billycan"]}
);
COMP_SET_PARTS.push((K, T) => {
  const {OUT, INK} = K, {f, WF, WS, SILVER, SILVER_D, BRASS, A, line2, ny, bandD, pair, bridge, temples} = T;
  const head = [
    // Australia: a drover's felt hat, dented by hand, the brim dipped lower on one side, a pink galah feather in the plaited band
    {id: "set-droverhat", name: "Drover's Hat", def: "#8A5A3C", anim: true, icon: [10, .78], art: () =>
      `${A("swing", `<path d="M10.600 -4.600Q14 -13.600 21.400 -18.600Q22.600 -10.600 13 -3.400Z" fill="#DE7488" ${OUT(1.3)}/><path d="M16 -13.800Q20 -17 21.400 -18.600Q22 -14 18.800 -9.800Z" fill="#8C969C"/><path d="M11.800 -4.400Q15.600 -11.600 20 -16" fill="none" stroke="#FBE3DC" stroke-width=".8" stroke-linecap="round"/>`, "transform-origin:0% 100%;animation-duration:2.8s")}
      <path d="M-12 -.4Q-13.200 -11 -10.200 -17.400Q-7 -21.800 -2.600 -18.400Q1.400 -21.600 6.600 -20.200Q11.600 -17.600 12 -.6Z" ${WF} ${OUT(2.4)}/><path d="M-2.600 -18.200Q-3 -13.600 -1.200 -9.800M-8 -16.200Q-9 -13 -8.400 -10.400M7 -17.600Q8.600 -14 8 -10.800" fill="none" stroke="${INK}" stroke-opacity=".32" stroke-width="1.5" stroke-linecap="round"/><path d="M-12.200 -7.800Q-6 -5.400 0 -6.800T12 -7.200L12.200 -5.200Q4 -3.800 -2 -4.600T-12.300 -5.400Z" fill="${INK}" opacity=".16"/>
      <path d="M-12.300 -5.600Q0 -3 12.200 -5.600V-1.800Q0 .8 -12.200 -1.800Z" fill="#4A2C20" ${OUT(1.5)}/><path d="M-10.600 -2.600l2.600 -1.800M-7 -2l2.600 -1.800M-3.400 -1.600l2.600 -1.800M.4 -1.600l2.600 -1.800M4 -1.900l2.600 -1.900M7.800 -2.500l2.600 -1.900" stroke="#C89A5E" stroke-width="1.1" stroke-linecap="round"/>
      <path d="M-26 .8Q-24.600 -3.400 -14 -1.400Q0 1.400 12 -1.400Q22.400 -5.800 25.600 -3.600Q26.800 3.400 10 5.200Q-24 8.200 -26 .8Z" ${WF} ${OUT(2.4)}/><path d="M-22.600 1.400Q-12 4.400 1 3.400T23 -1.200" fill="none" stroke="${INK}" stroke-opacity=".24" stroke-width="1.3" stroke-linecap="round" stroke-dasharray="9 1.6 5 1.4"/>`}
  ];
  const face = [
    // Australia: round goggles for the dust, leather round the glass and a scratch across one lens
    {id: "set-dustgoggles", name: "Dust Goggles", def: "#9A6238", art: g =>
      `${bridge(g, 1.6, 2.4, WS("#9A6238"))}${temples(g, 2.6, "#4A2C20")}${pair(g, (R, s) => `<circle r="${f(R * 1.02)}" fill="#F2C87A" fill-opacity=".3" stroke="${INK}" stroke-width="5.2"/><circle r="${f(R * 1.02)}" fill="none" ${WS("#9A6238")} stroke-width="3.2"/><circle r="${f(R * .86)}" fill="none" stroke="${SILVER_D}" stroke-width="1"/>${[-.7, .75, 2.3].map(a => `<circle cx="${f(R * 1.02 * Math.cos(a))}" cy="${f(R * 1.02 * Math.sin(a))}" r=".8" fill="${SILVER}"/>`).join("")}<path d="${s > 0 ? `M${f(-R * .5)} ${f(-R * .28)}L${f(R * .1)} ${f(-R * .62)}` : `M${f(-R * .46)} ${f(-R * .5)}L${f(R * .2)} ${f(-R * .58)}M${f(-R * .2)} ${f(-R * .72)}L${f(R * .1)} ${f(-R * .4)}`}" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1" stroke-linecap="round"/>`)}`}
  ];
  const neck = [
    // Australia: a cotton neckerchief, knotted to one side, with a print of bounding kangaroos
    {id: "set-rookerchief", name: "Kangaroo Neckerchief", def: "#B8452A", icon: [-6, .85], art: hw => {
      const B = bandD(hw, -4.4, 3.2, 1.6, 3.6), D = `M${f(-hw * .92)} ${f(ny(hw, 1, 3.6, hw * .92))}Q0 ${f(9)} ${f(hw * .92)} ${f(ny(hw, 1, 3.6, hw * .92))}Q${f(hw * .44)} 11.200 .8 16.400Q${f(-hw * .5)} 11.600 ${f(-hw * .92)} ${f(ny(hw, 1, 3.6, hw * .92))}Z`;
      const roo = (x, y, k) => `<path transform="translate(${f(x)} ${f(y)}) scale(${k})" d="M-11.600 2.600Q-7.400 3 -5 0Q-4 -4 .4 -5Q4 -6 5.600 -8L4.600 -11.400L6.400 -11.800L7.600 -9.400L8.800 -11.200L9.800 -8.600Q12 -7.400 12 -6Q10.800 -4.800 8.400 -5.200Q7.400 -3 6.400 -1.400L8.600 1L7.200 2L4.800 -.2Q3.800 1.800 1.400 2.400L4.400 5.400L2 9.800L7.600 10.200V11.400H.2L1.200 6.200L-2.600 3.800Q-6 5.200 -11.600 4Z" fill="#FBF0DC"/>`;
      return `<path d="${D}" ${WF} ${OUT(2.2)}/>${roo(-hw * .3, 8.2, .19)}${roo(hw * .28, 8.1, .19)}${roo(.2, 12.2, .16)}<path d="${B}" ${WF} ${OUT(2.2)}/><path d="M${f(-hw * .8)} ${f(ny(hw, -1.4, 3.4, hw * .8))}Q0 ${f(4.8)} ${f(hw * .5)} ${f(ny(hw, -1.4, 3.4, hw * .5))}" fill="none" stroke="${INK}" stroke-opacity=".22" stroke-width="1.3" stroke-linecap="round"/><g transform="translate(${f(hw * .56)} ${f(ny(hw, -1, 3.4, hw * .56))})"><path d="M1 1.200Q6 1.600 7.600 5.800L4 5.600L3.200 8.200Q.4 5.600 -.6 1.800Z" ${WF} ${OUT(1.5)}/><path d="M-2.800 -2.600Q.2 -4.400 3 -2.200Q4 .6 2 2.800Q-1 3.800 -3 1.600Q-4 -.6 -2.800 -2.600Z" ${WF} ${OUT(1.6)}/><path d="M-1.200 -1.400Q.4 0 .2 2" fill="none" stroke="${INK}" stroke-opacity=".3" stroke-width=".9" stroke-linecap="round"/></g>`; }}
  ];
  const chest = [
    // Australia: a tin billy, black at the bottom from the fire, a gum leaf over the lip and a thread of steam
    {id: "set-billycan", name: "Billy Tea", at: "pin", def: "#A9B2B2", anim: true, art: () =>
      `${A("rise", `<path d="M-2.400 -8.400Q-4.600 -10.600 -2.400 -12.600T-2.200 -16.200" fill="none" stroke="#fff" stroke-width="1.500" stroke-linecap="round" opacity=".85"/>`, "animation-duration:2.8s")}<path d="M-6.200 -4.600Q0 -15 6.200 -4.600" fill="none" stroke="${INK}" stroke-width="2.600" stroke-linecap="round"/><path d="M-6.200 -4.600Q0 -15 6.200 -4.600" fill="none" stroke="${SILVER_D}" stroke-width="1.100" stroke-linecap="round"/><path d="M-6.800 -5.200H6.800L6.200 7Q0 8.800 -6.200 7Z" ${WF} ${OUT(1.500)}/><path d="M-6.400 2.600Q-3.600 1.200 -1 2.800T6.400 2.200L6.200 7Q0 8.800 -6.200 7Z" fill="#33231D"/><path d="M-4.400 -2.600V1" stroke="#fff" stroke-width="1.300" stroke-linecap="round" opacity=".6"/><ellipse cy="-5.200" rx="6.800" ry="1.900" fill="#6B3E22" ${OUT(1.300)}/><path d="M1.400 -5.400Q6.800 -8.600 9.600 -3.200Q5.800 -1.800 1.400 -5.400Z" fill="#6E8568" ${OUT(1)}/>`}
  ];
  return {head, face, neck, chest};
});
