/* Signature Set made to match Dino Valley: an outfit from somebody who knits and digs. Drawn with the shared kit (COMP_SET_KIT in 98-comp-sets.js), on the same anchors as every other set piece. */
COMP_SETS.push(
  {id: "knitherd", name: "Hand-Knit Herd", theme: "Nature", skins: ["dinovalley"], blurb: "A beanie with a long-neck knitted on top, amber glasses with a gnat stuck in one lens, a scarf with footprints all the way around, and an ammonite pin.", pieces: ["set-longneckbeanie", "set-amberspecs", "set-trackscarf", "set-ammonitepin"]}
);
COMP_SET_PARTS.push((K, T) => {
  const {OUT, INK} = K, {f, WF, A, line2, ny, bridge, temples, pair} = T;
  const head = [
    // a jade beanie, coral stripes; where the pompom would be, a little long-neck looks round
    {id: "set-longneckbeanie", name: "Long-Neck Beanie", def: "#3F8E80", anim: true, icon: [12, .8], art: () => {
      const neck = `<path d="M-3.4 0C-3.2 -4 -2 -6.4 -1.8 -9.6C-1.6 -13.2 1 -15 4.4 -14.8C7.8 -14.6 9.6 -12.8 9.4 -11C9.2 -9.4 7 -9 4.6 -9.2C3 -9.3 2.6 -8.4 2.6 -7C2.6 -4.4 3.2 -2 3.6 0Z" ${WF} ${OUT(1.8)}/><path d="M-1.7 -9.6L.8 -9M-2.6 -5L.2 -4.8" stroke="#D2694B" stroke-width="1.5" stroke-linecap="round"/><circle cx="4.6" cy="-12" r=".95" fill="${INK}"/><circle cx="4.9" cy="-12.3" r=".32" fill="#fff"/><path d="M6.6 -10.4Q7.8 -10.4 8.4 -11" fill="none" stroke="${INK}" stroke-width=".7" stroke-linecap="round"/>`;
      return `<g transform="translate(-1 -13.8) scale(.88)">${A("wobble", neck, "animation-duration:1.9s;transform-origin:35% 100%")}</g>
        <path d="M-15 1.4C-16.4 -10 -9.4 -15.6 0 -15.6S16.4 -10 15 1.4Z" ${WF} ${OUT(2.4)}/>
        <path d="M-13.9 -7.4Q0 -11.6 13.9 -7.4L14.6 -4.2Q0 -8.2 -14.6 -4.2Z" fill="#D2694B"/><path d="M-8.6 -13.2Q0 -15.6 8.6 -13.2L10 -11.9Q0 -14.4 -10 -11.9Z" fill="#DDA63C"/>
        ${[-9, -4.5, 0, 4.5, 9].map(x => `<path d="M${f(x * .78)} ${f(-13.6 + .02 * x * x)}Q${f(x * 1.08)} -8 ${f(x * 1.14)} -2.6" fill="none" stroke="${INK}" stroke-opacity=".16" stroke-width="1.1" stroke-linecap="round"/>`).join("")}
        <path d="M-15 1.4C-16.4 -10 -9.4 -15.6 0 -15.6S16.4 -10 15 1.4" fill="none" ${OUT(2.4)}/>
        <path d="M-15.8 -3.2Q0 -5.8 15.8 -3.2L15.6 3.6Q0 1.2 -15.6 3.6Z" fill="#F2E3BD" ${OUT(2)}/>${[-12.4, -9.4, -6.2, -3.1, 0, 3.1, 6.2, 9.4, 12.4].map(x => `<path d="M${x} ${f(-3.7 + .007 * x * x)}V${f(1.7 + .008 * x * x)}" stroke="#CFB48A" stroke-width="1"/>`).join("")}`; }}
  ];
  const face = [
    // two pieces of amber in dark frames: a gnat in one, a bit of fern in the other
    {id: "set-amberspecs", name: "Amber Specs", def: "#E59A2E", art: g => {
      const blob = (R, k) => `<path d="M${f(-R * 1.02)} ${f(-R * .1)}C${f(-R * 1.04)} ${f(-R * .78)} ${f(-R * .4)} ${f(-R * 1.06)} ${f(R * .12)} ${f(-R)}C${f(R * .78)} ${f(-R * .92)} ${f(R * 1.1)} ${f(-R * .36)} ${f(R * 1.02)} ${f(R * .2)}C${f(R * .92)} ${f(R * .84)} ${f(R * .3)} ${f(R * 1.04)} ${f(-R * .2)} ${f(R)}C${f(-R * .76)} ${f(R * .92)} ${f(-R)} ${f(R * .5)} ${f(-R * 1.02)} ${f(-R * .1)}Z"`;
      const gnat = (x, y) => `<g transform="translate(${f(x)} ${f(y)}) rotate(-24)" stroke="#5A2E12" stroke-width=".55" stroke-linecap="round" fill="none"><path d="M-.6 -.6L-2 -1.9M0 -.7L.2 -2.4M.6 -.6L2 -1.7M-.4 .7L-1.4 1.8M.4 .7L1.6 1.6"/><ellipse rx="1.3" ry=".62" fill="#5A2E12"/><ellipse cx="-1" cy="-1" rx="1.5" ry=".55" transform="rotate(38 -1 -1)" fill="#FFF3D0" fill-opacity=".7" stroke-width=".35"/></g>`;
      const sprig = (x, y) => `<g transform="translate(${f(x)} ${f(y)}) rotate(28)" fill="none" stroke="#6B4A14" stroke-width=".6" stroke-linecap="round"><path d="M0 2.4V-2.2M0 1.2L-1.5 .2M0 1.2L1.5 .2M0 -.2L-1.2 -1.1M0 -.2L1.2 -1.1"/></g>`;
      const R = g.R, back = pair(g, (r, k) => `${blob(r, k)} ${WF} fill-opacity=".38"/>`);
      return `${temples(g, 1.8, "#5A3B2C")}${back}${gnat(g.lx - R * .5, g.y + R * .58)}${sprig(g.rx + R * .56, g.y + R * .5)}${pair(g, (r, k) => `${blob(r, k)} fill="none" ${OUT(3)}/>${blob(r, k)} fill="none" stroke="#7A4A2C" stroke-width="1.2"/>`)}<path d="M${f(g.lx - R * .6)} ${f(g.y - R * .42)}q${f(R * .24)} ${f(-R * .3)} ${f(R * .6)} ${f(-R * .3)}M${f(g.rx - R * .6)} ${f(g.y - R * .42)}q${f(R * .24)} ${f(-R * .3)} ${f(R * .6)} ${f(-R * .3)}" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.3" stroke-linecap="round"/>${bridge(g, 2, 1.8, "#7A4A2C")}`; }}
  ];
  const neck = [
    // a knitted scarf with a trackway walking round it, three toes at a time, and a fringe
    {id: "set-trackscarf", name: "Trackway Scarf", def: "#E3B64E", art: hw => {
      const y0 = -5, dip = 3.5, pr = (x, y, a, s) => `<path d="M-.8 1.2C-1.4 .6 -2.4 -.5 -2.5 -1.6C-1.6 -1.4 -.9 -.9 -.5 0C-1 -1.4 -.6 -2.2 0 -3.1C.6 -2.2 1 -1.4 .5 0C.9 -.9 1.6 -1.4 2.5 -1.6C2.4 -.5 1.4 .6 .8 1.2C1 2.2 .5 2.6 0 2.6C-.5 2.6 -1 2.2 -.8 1.2Z" transform="translate(${f(x)} ${f(y)}) rotate(${a}) scale(${s || 1})" fill="#27686A"/>`;
      const n = Math.max(4, Math.round(hw / 4)), tr = Array.from({length: n}, (_, i) => { const x = -hw * .86 + hw * 1.72 * i / (n - 1); return pr(x, +ny(hw, y0, dip, x) + (i % 2 ? 6.6 : 3.4), 90 + x / hw * 14, .92); }).join("");
      const k = f(hw * .42 - 3);
      return `<path d="M${f(-hw)} -5Q0 2 ${f(hw)} -5Q${f(hw + 4)} 0 ${f(hw)} 5.5Q0 12 ${f(-hw)} 5.5Q${f(-hw - 4)} 0 ${f(-hw)} -5Z" ${WF} ${OUT(2.4)}/><path d="M${f(-hw + 1)} -3.2Q0 3.6 ${f(hw - 1)} -3.2M${f(-hw + 1)} 3.9Q0 10.2 ${f(hw - 1)} 3.9" fill="none" stroke="#D2694B" stroke-width="1.2"/>${tr}
        <g transform="translate(${k} 0)"><path d="M-1 3.4L1.2 17.4L9 16L6.6 2.2Z" ${WF} ${OUT(2.4)}/><path d="M.8 14.2L8.4 12.9" stroke="#D2694B" stroke-width="1.3"/>${pr(3.2, 6.6, 172)}${pr(5.4, 10.4, 172)}${[1.8, 4, 6.2, 8.4].map((x, i) => line2(`M${x} ${f(17.6 - i * .42)}l.5 2.6`, 1.1, "#F2E3BD")).join("")}</g>`; }}
  ];
  const chest = [
    // a polished ammonite, its chambers showing
    {id: "set-ammonitepin", name: "Ammonite Pin", at: "pin", def: "#C9694B", art: () => {
      const ribs = Array.from({length: 13}, (_, i) => { const a = -40 + i * 25, r0 = 3.9 + i * .03, r1 = 7.3, c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); return `<path d="M${f(c * r0)} ${f(s * r0)}Q${f(c * 5.6 - s * .9)} ${f(s * 5.6 + c * .9)} ${f(c * r1)} ${f(s * r1)}" fill="none" stroke="${INK}" stroke-opacity=".38" stroke-width=".9" stroke-linecap="round"/>`; }).join("");
      return `<path d="M7.8 -1.4C8.2 5 3.6 8.4 -.4 8.3C-5.4 8.2 -8.6 4.4 -8.3 -.4C-8 -5.4 -4.2 -8.6 .6 -8.3C4.4 -8.1 6.4 -6.8 9.6 -8.6C11.2 -5.2 10.6 -2.6 7.8 -1.4Z" ${WF} ${OUT(1.6)}/>
        ${ribs}<path d="M7.8 -1.4C5.6 -1.6 4.4 -3 1 -4C-2.4 -4.6 -4.4 -2 -3.9 .8C-3.4 3.6 -.4 4.4 1.6 3C3.4 1.7 3 -.9 1 -1.5C-.6 -1.9 -1.8 -.6 -1.2 .6" fill="none" ${OUT(1.3)}/>
        <path d="M-6.2 -3.2Q-4.8 -6 -1.8 -6.8" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.2" stroke-linecap="round"/><path d="M-6 3Q-4.6 5.6 -2.2 6.4" fill="none" stroke="#7FD0BE" stroke-opacity=".8" stroke-width="1.1" stroke-linecap="round"/><path d="M3.6 6Q5.6 4.8 6.4 2.6" fill="none" stroke="#F5C76A" stroke-opacity=".85" stroke-width="1.1" stroke-linecap="round"/>`; }}
  ];
  return {head, face, neck, chest};
});
