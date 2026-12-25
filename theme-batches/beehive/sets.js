/* Signature Set, New Theme Ideas batch beehive (Scenes) */
COMP_SETS.push(
  {id: "hivevisitor", name: "Hive Visitor", theme: "Nature", skins: ["beehive"], blurb: "A straw hat with the bee net thrown back and one bee still on it, specs made from two cells of comb, a red ribbon with a row of bees holding on by the feet, and a pot of honey filled a bit too full.", pieces: ["set-netstrawhat", "set-cellspecs", "set-festoon", "set-pantrypot"]}
);
COMP_SET_PARTS.push((K, T) => {
  const {OUT, INK} = K, {f, WF, WS, A, line2, ny, arcP, pair, bridge, temples} = T;
  const hex = (r, x = 0, y = 0) => "M" + [30, 90, 150, 210, 270, 330].map(a => f(x + r * Math.cos(a * Math.PI / 180)) + " " + f(y + r * Math.sin(a * Math.PI / 180))).join("L") + "Z";
  // a small bee seen from the side, heading right; s makes it bigger, c is its own shade of honey
  const bee = (s, c, wings, legs = "") => `<g transform="scale(${s})">${legs}<path d="M-4.6 .4Q-3.8 -2.5 -.6 -2.4Q2 -2.2 2 .3Q1.9 2.7 -.8 2.7Q-3.6 2.7 -4.6 .4Z" fill="${c}" ${OUT(1.1)}/><path d="M-2.9 -1.7Q-2 .4 -2.8 2.2M-.4 -2.3Q.4 .3 -.4 2.6" fill="none" stroke="${INK}" stroke-width="1.15"/><circle cx="3.4" cy="-.1" r="2.1" fill="#F9D27C" ${OUT(1.1)}/><circle cx="4" cy="-.3" r=".55" fill="${INK}"/><path d="M3.6 -2.1Q3.7 -3.6 4.8 -4M4.6 -1.7Q5.2 -2.9 6.2 -2.9" fill="none" stroke="${INK}" stroke-width=".75" stroke-linecap="round"/>${wings}</g>`;
  const WING = `<path d="M-.6 -2.2Q-3.8 -4.4 -3.2 -6.4Q-.8 -7 0 -2.4ZM0 -2.3Q-.6 -6 1.6 -6.6Q3 -5.2 .8 -2.1Z" fill="#FBFCF4" ${OUT(.9)}/>`;

  const head = [
    // a broad straw hat; the bee net is rolled back over the crown with one corner loose, and somebody is still sitting on it
    {id: "set-netstrawhat", name: "Net-Back Straw Hat", def: "#6E97A3", anim: true, icon: [9, .8], art: () => {
      const S = "#EBC677", D = "#B98A40";
      return `<path d="M17 0Q24.6 1.4 25.6 8Q26.4 13.6 23.6 17.4Q20.8 16.2 18.8 18.2Q16.4 14 17 8Z" fill="#FFFDF4" fill-opacity=".9" ${OUT(1.7)}/><path d="M19.4 3.4Q20 10 20.6 16.4M22.8 4.6Q23.6 10 23 16.4M17.8 6.8Q21.6 5.8 25 6.6M17.2 11Q21.4 9.8 25.6 11" fill="none" stroke="#8FA0A0" stroke-width=".7"/>
        <path d="M-12.6 -2.4Q-13.6 -14.8 -6.4 -18Q0 -20 6.6 -17.8Q13.4 -14.6 12.6 -2.4Q0 .6 -12.6 -2.4Z" fill="${S}" ${OUT(2.4)}/><path d="M-10.6 -13.4Q0 -16.6 10.6 -13.2M-7.6 -16.6Q0 -18.6 7.8 -16.4" fill="none" stroke="${D}" stroke-width="1"/><path d="M-6 -16.4l1 2.6M-1.4 -17.4l.6 2.4M3.4 -17.2l.2 2.4M7.4 -15.8l-.4 2.2" stroke="${D}" stroke-width=".8" stroke-linecap="round"/>
        <path d="M-12.9 -6.6Q0 -3.6 12.9 -6.6V-1.6Q0 1.4 -12.9 -1.6Z" ${WF} ${OUT(1.5)}/>
        <g transform="translate(0 -1.9) scale(.97 .92)"><path d="M-14 -7.4Q-14.6 -11.4 -10.4 -11Q-8.6 -13 -5.2 -11.4Q-2 -13.4 1.4 -11.4Q5 -13.2 8 -11.2Q12.2 -12.6 13.6 -9.6Q15.8 -6 12 -5.2Q8.4 -3.4 4.6 -4.8Q.4 -2.8 -3.6 -4.8Q-8 -3.2 -10.6 -5.2Q-13.6 -4.6 -14 -7.4Z" fill="#FFFDF4" ${OUT(1.6)}/><path d="M-10.4 -10.6Q-9 -8 -10.2 -5.6M-5.2 -11Q-4.2 -8 -5 -5.2M1.4 -11Q2 -8 1 -4.8M8 -10.8Q8.4 -8 7.4 -5.2M-13 -8Q-6 -6.4 0 -8.2Q7 -9.6 13.4 -7.6" fill="none" stroke="#8FA0A0" stroke-width=".7"/></g>
        <path d="M-25 1.8Q-24 -2.8 -13 -2.4Q0 1 13 -2.6Q23.6 -3 25 1.2Q24.6 5 14 5.2Q0 6.8 -13.6 5.8Q-24.4 5.6 -25 1.8Z" fill="${S}" ${OUT(2.4)}/><path d="M-22 2Q-11 4.8 0 3.6Q12 4.2 22.2 1.4M-19.6 -.2Q-15 .2 -11 .9M10 .8Q15 -.2 20 -.4" fill="none" stroke="${D}" stroke-width="1"/><path d="M-17.4 2.4l-1 2M-11 3.4l-.8 1.9M-4 3.8l-.4 2M3.4 3.8l.4 2M10.6 3.2l.8 2M17 2l1.2 1.8" stroke="${D}" stroke-width=".8" stroke-linecap="round"/><path d="M24 -.4l4.4 -1.6M-23.6 3.4l-4 1.6" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/><path d="M24 -.4l4 -1.5M-23.6 3.4l-3.6 1.5" stroke="${S}" stroke-width="1.1" stroke-linecap="round"/>
        <g transform="translate(-6 -20.6) rotate(-8)">${bee(1.12, "#EFA62C", A("flap", WING, "transform-origin:0px -2px"), `<path d="M-2.4 2.2l-.8 1.8M-.6 2.4v1.8M1 2.2l.8 1.7" stroke="${INK}" stroke-width=".9" stroke-linecap="round"/>`)}</g>`; }}
  ];

  const face = [
    // two cells of comb for rims, with a little honey left in the bottom of each and a drop on its way out
    {id: "set-cellspecs", name: "Honeycomb Specs", def: "#F0D08A", anim: true, art: g => {
      const R = g.R * 1.06, lip = R * .5, w = R * .87, up = -R * .07;
      return `${temples(g, 1.6, WS("#F0D08A"))}${bridge(g, 1.2, 2, WS("#F0D08A"))}
        ${pair(g, () => `<g transform="translate(0 ${f(up)})"><path d="M${f(-w)} ${f(lip)}Q${f(-w * .3)} ${f(lip - 1)} 0 ${f(lip * .98)}T${f(w)} ${f(lip * .92)}L0 ${f(R)}Z" fill="#EFA62C" fill-opacity=".85"/><path d="M${f(-w)} ${f(lip)}Q${f(-w * .3)} ${f(lip - 1)} 0 ${f(lip * .98)}T${f(w)} ${f(lip * .92)}" fill="none" stroke="#FFF1C4" stroke-width=".9"/><path d="${hex(R)}" fill="none" stroke="${INK}" stroke-width="4.6" stroke-linejoin="round"/><path d="${hex(R)}" fill="none" ${WS("#F0D08A")} stroke-width="2.5" stroke-linejoin="round"/><path d="M${f(-w * .92)} ${f(-R * .1)}V${f(-R * .46)}L${f(-w * .3)} ${f(-R * .8)}" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/></g>`)}
        <g transform="translate(${f(g.rx + w * .5)} ${f(g.y + up + R * .8)})">${A("lavadrip", `<path d="M-1 1Q-.6 2.6 -1.8 4.5Q-2 6.7 0 6.8Q2 6.7 1.8 4.5Q.6 2.6 1 1Z" fill="#EFA62C" stroke="${INK}" stroke-width=".9" stroke-linejoin="round"/>`)}<path d="M-3.4 1.2Q-1.9 .7 -1.7 2.2Q-1.5 4.2 .1 4.2Q1.7 4.1 1.8 1.9Q1.9 -.4 3.2 -1.6Z" fill="#EFA62C" stroke="${INK}" stroke-width="1" stroke-linejoin="round"/></g>`; }}
  ];

  const neck = [
    // worker bees hang in chains like this when they measure out new comb: each one holds on to the next one's feet
    {id: "set-festoon", name: "Festoon Chain", def: "#CB4B32", icon: [-8, .85], art: hw => {
      const y0 = -1.4, dip = 3.4, n = Math.max(4, Math.min(8, Math.round(hw / 4.4))), step = 2 * hw * .84 / (n - 1), s = Math.min(1.16, step / 9.6), C = ["#EFA62C", "#D98F1C", "#F3B94A", "#E09A2C"];
      const at = Array.from({length: n}, (_, i) => { const x = -hw * .84 + step * i; return [x, +ny(hw, y0, dip, x) + 4.6 + (i % 3 === 1 ? .7 : 0), Math.atan(-2 * dip * x / (hw * hw)) * 180 / Math.PI + (i % 2 ? 5 : -4)]; });
      const hold = at.slice(1).map(([x, y], i) => { const [a, b] = at[i], m = (a + x) / 2 + .3 * s, d = Math.max(b, y) + 2.6 * s; return `M${f(a + 1.4 * s)} ${f(b + 2 * s)}Q${f(a + 3 * s)} ${f(d + .6)} ${f(m)} ${f(d - .2)}Q${f(x - 3.4 * s)} ${f(d + .4)} ${f(x - 2 * s)} ${f(y + 2 * s)}`; }).join("");
      const rib = arcP(hw, y0, dip, .99);
      return `<path d="${rib}" fill="none" stroke="${INK}" stroke-width="6.2" stroke-linecap="round"/><path d="${rib}" fill="none" ${WS("#CB4B32")} stroke-width="3.6" stroke-linecap="round"/><path d="${arcP(hw, y0 - .9, dip, .86)}" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width=".8" stroke-linecap="round"/>
        <path d="${hold}" fill="none" stroke="${INK}" stroke-width="1.1" stroke-linecap="round"/>${at.map(([x, y, a], i) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})">${bee(f(s), C[i % 4], WING)}</g>`).join("")}`; }}
  ];

  const chest = [
    // a red honey pot, cloth lid tied down with string, and it has been overfilled
    {id: "set-pantrypot", name: "Brimful Honey Pot", at: "pin", def: "#CB4B32", anim: true, art: () =>
      `<g transform="translate(0 .6) scale(1.06)"><path d="M-6.6 -3.4Q-9.4 -1.6 -9 3Q-8.4 8 -4.8 9.6H5Q8.6 7.8 9 3Q9.2 -1.6 6.4 -3.4Z" ${WF} ${OUT(1.6)}/><path d="M6.2 -2.6Q8 -.6 7.6 3.2Q7 7.2 4.2 8.8Q6.6 3 6.2 -2.6Z" fill="${INK}" opacity=".2"/><path d="M-7 -.4Q-7.4 3 -6 6" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.3" stroke-linecap="round"/>
      <path d="M-3.8 .2L4 -.2L4.2 6.4L-3.6 6.6Z" fill="#FFF6DC" ${OUT(1)}/><path d="${hex(2.3, .2, 3.2)}" fill="#EFA62C" stroke="#8A4F14" stroke-width=".8" stroke-linejoin="round"/>
      <path d="M3 -3.4Q3.6 -.4 3.4 1.4Q3.6 3.2 5 3.2Q6.5 3.1 6.4 1.2Q6.2 -.8 7 -3.4Z" fill="#EFA62C" ${OUT(1)}/><g transform="translate(5 -1.4)">${A("lavadrip", `<path d="M-1.4 0Q-1 2.4 -1.6 4.4Q-1.6 6.4 .1 6.4Q1.8 6.4 1.7 4.4Q1.1 2.4 1.5 0Z" fill="#EFA62C" ${OUT(1)}/>`)}</g>
      <path d="M-7.8 -5.4Q-9.2 -2.6 -7.6 -1.6Q-6 -3 -4.4 -1.2Q-2.8 -2.8 -1 -1Q.8 -2.8 2.6 -1.2Q4.4 -3 6.2 -1.4Q8.8 -2.4 7.8 -5.4Z" fill="#FFFAEC" ${OUT(1.1)}/><path d="M-7 -5.6Q-6.8 -9.8 0 -10Q6.8 -9.8 7 -5.6Q0 -3.6 -7 -5.6Z" fill="#FFFAEC" ${OUT(1.6)}/><path d="M-3.8 -8.8L-4.4 -5.4M0 -9.4V-4.8M3.8 -8.8L4.4 -5.4M-5.6 -7.2Q0 -8.8 5.6 -7.2" stroke="#7F9FA8" stroke-width=".8" fill="none"/>${line2("M-7.2 -5.2Q0 -3 7.2 -5.2", 1.1, "#B07A34")}<path d="M6.6 -5Q9.6 -5 10.2 -2.6M6.8 -4.8Q8.6 -3.2 8 -.8" fill="none" stroke="#8A5A2A" stroke-width="1.1" stroke-linecap="round"/></g>`}
  ];
  return {head, face, neck, chest};
});
