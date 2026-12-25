/* The Signature Set made to match the uk theme (skin). Drawn with the shared kit (COMP_SET_KIT in 98-comp-sets.js), on the same anchors as every other set piece. */
COMP_SETS.push(
  {id: "bitofdrizzle", name: "Bit of Drizzle", theme: "Culture", skins: ["uk"], blurb: "A yellow sou'wester, specs with a wiper that works, a yellow mac with a tartan lining and a small umbrella that puts itself up.", pieces: ["set-souwester", "set-wiperspecs", "set-yellowmac", "set-tinybrolly"]}
);
COMP_SET_PARTS.push((K, T) => {
  const {OUT, INK} = K, {f, WF, WS, A, line2, ny, band, bandD, arcP, pair, bridge, temples, shine} = T;
  const YEL = "#F2B632", YEL_D = "#C98A1E", RED = "#C8352B", PET = "#1E4A58", CRE = "#F6EBD0", RAIN = "#8FC0C6", GLASS = "#CFE4E2", CANE = "#B4793E";
  const drop = (x, y, s) => `<path d="M${x} ${f(y - 2.2 * s)}Q${f(x + 1.7 * s)} ${f(y + .2 * s)} ${f(x + 1.4 * s)} ${f(y + 1.1 * s)}A${f(1.5 * s)} ${f(1.5 * s)} 0 0 1 ${f(x - 1.4 * s)} ${f(y + 1.1 * s)}Q${f(x - 1.7 * s)} ${f(y + .2 * s)} ${x} ${f(y - 2.2 * s)}Z" fill="${RAIN}" ${OUT(.8)}/>`;

  const head = [
    // United Kingdom: a fisherman's oilskin hat, the front of the brim turned up and the sides hanging low, sewn in rows; a drop runs off one side
    {id: "set-souwester", name: "Yellow Sou'wester", def: YEL, anim: true, icon: [1, .92], art: () => {
      const C = "M-14.8 1C-16 -9 -10 -16.8 .3 -17C10.4 -16.8 15.8 -9 14.8 1Z", B = "M-14.6 -4.4C-19.6 -2.6 -24.6 3 -26.6 10.2C-22 12.4 -17.6 10.6 -14.8 5.4Q0 1 14.8 5.4C17.6 10.6 22 12.4 26.6 10.2C24.6 3 19.6 -2.6 14.6 -4.4Q0 1 -14.6 -4.4Z";
      const F = "M-15.2 2.8C-14.6 -2.6 -9.8 -6.8 -.4 -7C9.4 -7 14.8 -2.6 15.2 2.8Q0 7 -15.2 2.8Z";
      return `<path d="${B}" ${WF} ${OUT(2.4)}/><path d="M14.6 -4.4C19.6 -2.6 24.6 3 26.6 10.2C22 12.4 17.6 10.6 14.8 5.4Z" fill="${INK}" opacity=".16"/><path d="M-23.4 8.4C-21.6 3.8 -19 .4 -15.8 -1.6M23.4 8.4C21.6 3.8 19 .4 15.8 -1.6" fill="none" stroke="${INK}" stroke-opacity=".4" stroke-width="1" stroke-dasharray="2.4 1.6"/>
        <path d="${C}" ${WF} ${OUT(2.4)}/><path d="M4.4 -16.4C11.4 -14.4 15.4 -8 14.8 -.6L9.6 -4.6Q8.6 -11.6 4.4 -16.4Z" fill="${INK}" opacity=".14"/><path d="M.3 -16.6Q-.8 -12 -.4 -7.4M-7 -14.8Q-10 -10.6 -9.8 -5.4M7.6 -14.8Q10.6 -10.6 10 -5.4" fill="none" stroke="${INK}" stroke-opacity=".38" stroke-width="1.1" stroke-linecap="round"/><path d="M-11.6 -8.4Q-10.4 -11.8 -7.4 -13.8" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.8" stroke-linecap="round"/>
        <path d="${F}" ${WF} ${OUT(2.2)}/><path d="${F}" fill="${YEL_D}" opacity=".3"/><path d="M-12.6 1.2C-11.4 -2.4 -7.4 -4.7 -.4 -4.8C6.8 -4.8 11.4 -2.4 12.6 1.2" fill="none" stroke="${INK}" stroke-opacity=".4" stroke-width="1" stroke-dasharray="2.4 1.6"/>
        <circle cx=".3" cy="-17.2" r="1.7" fill="${YEL_D}" ${OUT(1.2)}/><g transform="translate(24.8 14.4)">${A("drop", drop(0, 0, 1), "animation-duration:2.6s")}</g>`; }}
  ];

  const face = [
    // United Kingdom: round specs with rain on the glass and one small wiper going
    {id: "set-wiperspecs", name: "Wiper Specs", def: PET, anim: true, art: g => {
      return `${bridge(g, 2.2, 1.8, WS(PET))}${temples(g, 1.6, WS(PET))}${pair(g, R => `<circle r="${f(R * .96)}" fill="${GLASS}" fill-opacity=".34" stroke="${INK}" stroke-width="4"/><circle r="${f(R * .96)}" fill="none" ${WS(PET)} stroke-width="2.3"/>${shine(R * .84)}`)}
        ${[[-.5, -.36], [.46, -.5], [.56, .3]].map(([x, y]) => `<circle cx="${f(g.lx + g.R * x)}" cy="${f(g.y + g.R * y)}" r=".95" fill="#fff" stroke="${INK}" stroke-width=".5"/>`).join("")}
        <g transform="translate(${f(g.rx)} ${f(g.y + g.R * .86)})"><g>${`<g>${A("swing", `<path d="M0 0V${f(-g.R * .62)}" fill="none" stroke="${INK}" stroke-width="1.7" stroke-linecap="round"/><path d="M0 ${f(-g.R * .5)}V${f(-g.R * 1.42)}" fill="none" stroke="${RED}" stroke-width="1.7" stroke-linecap="round"/>`, "transform-origin:50% 100%;animation-duration:1.5s")}</g>`}</g><circle r="1.6" fill="${RED}" ${OUT(1)}/></g>`; }}
  ];

  const neck = [
    // United Kingdom: the shoulders of a yellow mac, its collar turned back to show a tartan lining, a toggle at the front
    {id: "set-yellowmac", name: "Yellow Mac", def: YEL, reach: 5, icon: [-6, .82], art: hw => {
      const h2 = hw + 2.4, y1 = f(ny(hw, -3, 3.4, 0)), M = `M${f(-hw + .6)} -5.4Q0 ${f(3.4)} ${f(hw - .6)} -5.4C${f(h2 - .4)} -2 ${f(h2)} 3.4 ${f(h2 - .6)} 8.6Q0 ${f(18.4)} ${f(-h2 + .6)} 8.6C${f(-h2)} 3.4 ${f(-h2 + .4)} -2 ${f(-hw + .6)} -5.4Z`;
      const lap = s => `<g transform="scale(${s} 1)"><path d="M.8 ${f(y1 - .4)}Q${f(hw * .55)} ${f(y1 - 1.6)} ${f(hw - 1)} -6L${f(hw * .86)} .6L${f(hw * .4)} 6.8Q${f(hw * .18)} 5 .8 ${f(y1 - .4)}Z" fill="${RED}" ${OUT(1.7)}/><clipPath id="cpsUkM${s > 0 ? "a" : "b"}"><path d="M.8 ${f(y1 - .4)}Q${f(hw * .55)} ${f(y1 - 1.6)} ${f(hw - 1)} -6L${f(hw * .86)} .6L${f(hw * .4)} 6.8Q${f(hw * .18)} 5 .8 ${f(y1 - .4)}Z"/></clipPath><g clip-path="url(#cpsUkM${s > 0 ? "a" : "b"})"><path d="M${f(hw * .22)} -8L${f(hw * .06)} 10M${f(hw * .52)} -8L${f(hw * .36)} 10M${f(hw * .82)} -8L${f(hw * .66)} 10" stroke="${PET}" stroke-width="2.3" fill="none"/><path d="M0 4.4L${f(hw)} -3M0 .6L${f(hw)} -6.6" stroke="${PET}" stroke-width="1.6" stroke-opacity=".75" fill="none"/><path d="M${f(hw * .37)} -8L${f(hw * .21)} 10M${f(hw * .67)} -8L${f(hw * .51)} 10M0 2.6L${f(hw)} -4.8" stroke="${YEL}" stroke-width=".8" fill="none"/></g></g>`;
      return `<path d="${M}" ${WF} ${OUT(2.4)}/><path d="M${f(-h2 + 2)} 5.8Q0 ${f(15.4)} ${f(h2 - 2)} 5.8" fill="none" stroke="${INK}" stroke-opacity=".34" stroke-width="1" stroke-dasharray="2.4 1.6"/><path d="M0 ${f(y1 + 1)}V12.8" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>${lap(-1)}${lap(1)}
        ${[7.4].map(y => `<path d="M-4.4 ${y}H4.4" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/><rect x="-2.6" y="${f(y - 1.3)}" width="5.2" height="2.6" rx="1.3" fill="${CRE}" ${OUT(1.1)}/>`).join("")}`; }}
  ];

  const chest = [
    // United Kingdom: a small umbrella worn as a pin; it opens, thinks about it, and folds again
    {id: "set-tinybrolly", name: "Tiny Umbrella", at: "pin", def: RED, anim: true, art: () => `<g transform="rotate(10)"><path d="M0 -7.4V6.2Q0 9 -2.4 9Q-4.6 9 -4.6 6.8" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M0 -7.4V6.2Q0 9 -2.4 9Q-4.6 9 -4.6 6.8" fill="none" stroke="${CANE}" stroke-width="1.3" stroke-linecap="round"/>
      ${A("flap", `<path d="M-9.4 1.2C-9.2 -5 -5.4 -9.4 0 -9.4C5.4 -9.4 9.2 -5 9.4 1.2Q7.6 -.6 6 .9Q4.4 -.8 3 .7Q1.6 -.8 0 .9Q-1.6 -.8 -3 .7Q-4.4 -.8 -6 .9Q-7.6 -.6 -9.4 1.2Z" ${WF} ${OUT(1.7)}/><path d="M2.4 -8.8C6.4 -7.6 8.8 -4 9 -.2Q7.4 -.4 6 .9Q5.6 -5 2.4 -8.8Z" fill="${INK}" opacity=".16"/><path d="M0 -9.2C-2.4 -6.4 -3.2 -3 -3 .6M0 -9.2C2.4 -6.4 3.2 -3 3 .6" fill="none" stroke="${INK}" stroke-opacity=".5" stroke-width=".9"/><path d="M-6.6 -3Q-5.4 -6 -3 -7.4" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.2" stroke-linecap="round"/>`, "transform-origin:50% 50%;animation-duration:2.4s")}<circle cx="0" cy="-10" r="1.1" fill="${CANE}" ${OUT(.9)}/></g>`}
  ];
  return {head, face, neck, chest};
});
