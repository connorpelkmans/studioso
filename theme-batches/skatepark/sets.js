/* Signature Set made to match Skate Park: the First Drop. Drawn with the shared kit (COMP_SET_KIT), on the same anchors as every other set piece. */
COMP_SETS.push(
  {id: "firstdrop", name: "First Drop", theme: "Hobbies", skins: ["skatepark"], blurb: "A scraped teal helmet with a lemon sticker on it, wraparound shades, a spare wheel worn on a shoelace and a pocket fingerboard.", pieces: ["set-scrapedhelmet", "set-lowsunshades", "set-wheelonalace", "set-pocketboard"]}
);
COMP_SET_PARTS.push((K, T) => {
  const {OUT, INK} = K, {f, WF, A, line2, ny, arcP} = T, CREAM = "#F4E8CF", CORAL = "#DB6749", MUS = "#E6AE45";
  // a skate wheel, a mark on its side so you can see it turn
  const wheel = (r, col) => `<circle r="${r}" fill="${col}" ${OUT(f(r * .28))}/><circle r="${f(r * .5)}" fill="${INK}"/><circle r="${f(r * .26)}" fill="${CREAM}"/><path d="M0 ${f(-r * .96)}V${f(-r * .6)}M${f(r * .83)} ${f(r * .48)}L${f(r * .52)} ${f(r * .3)}" stroke="${INK}" stroke-width="${f(r * .2)}" stroke-linecap="round"/>`;

  const head = [
    // a skate helmet: a painted stripe, two vents, a lemon sticker and the scrapes to prove it
    {id: "set-scrapedhelmet", name: "Scraped Skate Helmet", def: "#1F7C82", icon: [9, .85], art: () => {
      const H = "M-17.2 2.8C-19.8 -10.6 -11.8 -20.2 0 -20.2S19.8 -10.6 17.2 2.8Q12.8 5 8.6 2.2Q0 -.6 -8.6 2.2Q-12.8 5 -17.2 2.8Z";
      return `<clipPath id="skSetHel"><path d="${H}"/></clipPath><path d="${H}" ${WF}/><g clip-path="url(#skSetHel)"><path d="M-5.4 -21Q-4.4 -9 -5 3H4.6Q4.2 -9 4.8 -21Z" fill="${CREAM}"/><path d="M12.6 -20Q15 -8 13 6H22V-20Z" fill="${INK}" opacity=".2"/><path d="M-19 .8Q-9 -3.4 0 -3.4T19 .8" fill="none" stroke="${INK}" stroke-opacity=".28" stroke-width="1.3"/></g><path d="${H}" fill="none" ${OUT(2.4)}/>
        <path d="M-10.6 -14.6Q-12.8 -11.4 -13 -8.2" fill="none" stroke="${INK}" stroke-width="2.7" stroke-linecap="round"/><path d="M10.4 -14.6Q12.4 -11.6 12.8 -8.4" fill="none" stroke="${INK}" stroke-width="2.7" stroke-linecap="round"/><path d="M0 -15.6V-9.4" stroke="${INK}" stroke-width="2.7" stroke-linecap="round"/>
        <g transform="translate(-9.6 -4.2) rotate(-16)"><path d="M-4.4 0Q-3.2 -3 0 -3Q3 -3 4 -.4L5 .4L3.8 1.2Q2.6 3 0 3Q-3 3 -4.4 0Z" fill="#F2C53D" ${OUT(1.1)}/><path d="M-2 -1.2Q-1 -2 .4 -1.8" fill="none" stroke="#FFF3BE" stroke-width=".8" stroke-linecap="round"/></g>
        <path d="M7.4 -6.4L11.2 -7.8M7 -4.2L12.8 -5.8M8.8 -2.4L11.8 -3" stroke="${CREAM}" stroke-width="1" stroke-linecap="round" opacity=".85"/><path d="M-7.6 -17Q-4.6 -18.6 -1.4 -18.6" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>`; }}
  ];

  const face = [
    // one long lens the colour of the sky at half past seven
    {id: "set-lowsunshades", name: "Low Sun Shades", def: "#2B2A3C", anim: true, art: g => {
      const R = g.R, e = Math.min(2.6, g.ext), x0 = f(g.lx - R - e * .4), x1 = f(g.rx + R + e * .4), t = f(g.y - R * .66), b = f(g.y + R * .62), D = `M${x0} ${t}Q${g.mx} ${f(g.y - R * .98)} ${x1} ${t}Q${f(x1 + 1.4)} ${f(g.y + R * .2)} ${f(g.rx + R * .5)} ${b}Q${f(g.rx - R * .5)} ${f(g.y + R * .86)} ${f(g.mx + R * .24)} ${f(g.y + R * .12)}Q${g.mx} ${f(g.y - R * .16)} ${f(g.mx - R * .24)} ${f(g.y + R * .12)}Q${f(g.lx + R * .5)} ${f(g.y + R * .86)} ${f(g.lx - R * .5)} ${b}Q${f(x0 - 1.4)} ${f(g.y + R * .2)} ${x0} ${t}Z`;
      return `<defs><linearGradient id="skSetSun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2F8C90"/><stop offset=".55" stop-color="${MUS}"/><stop offset="1" stop-color="${CORAL}"/></linearGradient><clipPath id="skSetLens"><path d="${D}"/></clipPath></defs>
        <path d="${D}" fill="url(#skSetSun)" fill-opacity=".34"/><g clip-path="url(#skSetLens)">${A("sweep", `<path d="M${f(g.lx - R * 1.6)} ${f(g.y + R)}L${f(g.lx - R * .8)} ${f(g.y - R)}h${f(R * .42)}L${f(g.lx - R * .8)} ${f(g.y + R)}Z" fill="#fff" fill-opacity=".5"/>`, "animation-duration:5.4s")}</g>
        <path d="${D}" fill="none" ${OUT(1.8)}/><path d="M${x0} ${t}Q${g.mx} ${f(g.y - R * .98)} ${x1} ${t}" fill="none" stroke="${INK}" stroke-width="4.2" stroke-linecap="round"/><path d="M${x0} ${t}Q${g.mx} ${f(g.y - R * .98)} ${x1} ${t}" fill="none" style="stroke:var(--cp-wear,#2B2A3C)" stroke-width="2.4" stroke-linecap="round"/><path d="M${f(+x0 + 1.4)} ${f(g.y - R * .7)}L${f(+x0 + R * .7)} ${f(g.y - R * .78)}" stroke="#fff" stroke-opacity=".55" stroke-width=".9" stroke-linecap="round"/>`; }}
  ];

  const neck = [
    // a spare wheel on an old shoelace, spinning when nobody's looking
    {id: "set-wheelonalace", name: "Wheel on a Shoelace", def: "#DB6749", icon: [-9, .9], anim: true, art: hw => {
      const y = +ny(hw, 0, 4.4, 0), L = arcP(hw, -3.4, 4.6, .985);
      return `${line2(L, 2.6, CREAM)}<path d="${L}" fill="none" stroke="#2F8C90" stroke-width="1" stroke-dasharray="1.6 2.6"/>
        <path d="M-1 ${f(y + 13)}Q-6.4 ${f(y + 16)} -8 ${f(y + 21)}" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/><path d="M-1 ${f(y + 13)}Q-6.4 ${f(y + 16)} -8 ${f(y + 21)}" fill="none" stroke="${CREAM}" stroke-width="1.6" stroke-linecap="round"/>
        <g transform="translate(0 ${f(y + 7.6)})">${A("spin", `<g style="fill:var(--cp-wear,${CORAL})">${wheel(7.4, "inherit").replace('fill="inherit"', 'style="fill:var(--cp-wear,#DB6749)"')}</g>`, "animation-duration:3.6s;animation-timing-function:linear")}</g>
        <path d="M-1.8 ${f(y - 2.2)}Q0 ${f(y - 3.4)} 1.8 ${f(y - 2.2)}L1.4 ${f(y + 3)}H-1.4Z" fill="${CREAM}" ${OUT(1.2)}/>`; }}
  ];

  const chest = [
    // a fingerboard pinned on at a slant: five plies, tiny trucks, wheels that turn
    {id: "set-pocketboard", name: "Pocket Fingerboard", at: "pin", def: "#E6AE45", anim: true, art: () =>
      `<g transform="rotate(-24)"><path d="M-12.4 -4.8Q-10 -1.4 -7 -1.4H7Q10 -1.4 12.4 -4.8Q14.6 -4.4 13.8 -2Q11.4 2.4 7.4 2.4H-7.4Q-11.4 2.4 -13.8 -2Q-14.6 -4.4 -12.4 -4.8Z" ${WF} ${OUT(1.6)}/><path d="M-11.6 -3.2Q-9.4 -.3 -7 -.3H7Q9.4 -.3 11.6 -3.2" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/><path d="M-5 1.1H2.4" stroke="#fff" stroke-opacity=".7" stroke-width=".8" stroke-linecap="round"/>
        <path d="M-7.6 2.4H-4.8V4.4H-7.6ZM4.8 2.4H7.6V4.4H4.8Z" fill="#AEB2BE" ${OUT(.9)}/>${[-6.2, 6.2].map(x => `<g transform="translate(${x} 6.4)">${A("spin", wheel(3.1, CREAM), "animation-duration:1.8s;animation-timing-function:linear")}</g>`).join("")}</g>`}
  ];
  return {head, face, neck, chest};
});
