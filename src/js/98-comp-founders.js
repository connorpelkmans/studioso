/* ===== module: 98-comp-founders.js ===== */
/* The Founder and Early Supporter themes' companions: City of Gold (Oro, Ruby, Lucky), Dragon's Peak (Jinlong, Kumo, Yuki) and
   Atlantis (Atlas, Triton, Inkling), on the same sitting rig as Kuri (Japan), so every hat, pair of glasses, scarf and pin fits.
   Head 30..90 x 32..80, body 32..88 x 64..110, neck at 60,76, same anchors. Like every Pro companion, their art ships in their
   theme's pack (scripts/theme-packs.js); who has them follows the theme (exclusive in 20-scenes-maj-founders.js). */
(() => {
  const {INK, O, OW, LG, RG, LINE} = COMP_KIT;
  const f = v => Math.round(v * 10) / 10;
  const mir = d => d.replace(/(-?\d*\.?\d+)[ ,](-?\d*\.?\d+)/g, (_, x, y) => `${f(120 - +x)} ${y}`);
  const pair = (dL, fill, inner, innerFill, pv) => { pv = pv || [44, 42]; return {
    earL: {svg: `<path d="${dL}" fill="${fill}" ${O}/>${inner ? `<path d="${inner}" fill="${innerFill}"/>` : ""}`, pivot: pv},
    earR: {svg: `<path d="${mir(dL)}" fill="${fill}" ${O}/>${inner ? `<path d="${mir(inner)}" fill="${innerFill}"/>` : ""}`, pivot: [f(120 - pv[0]), pv[1]]}}; };
  const EARS = {
    pointy: (c, i) => pair("M35 48C32 38 33 26 38 20C45 24 53 32 56 38Z", c, "M38.6 42C37 35 38 29 40 26C44 29 48 33 50 37Z", i),
    cat: (c, i) => pair("M34 46C32 37 33 28 37 22C44 26 50 32 53 37Z", c, "M37.5 41C36.5 35 37 31 39 28C43 31 46 34 48 37Z", i),
    lynx: (c, i) => pair("M34 47C31 37 32 26 37 18C44 23 51 31 54 37Z", c, "M37.6 41C36.6 34 37 28 39.4 24C43.6 28 47.4 32 49 36Z", i),
    round: (c, i) => pair("M28 38C28 30 34 25 41 26C46 27 49 31 49 35C44 37 38 40 34 45C30 44 28 42 28 38Z", c, "M33 37C33 33 36 31 40 31C42 32 43 33 43 35C40 37 37 39 35 41C34 40 33 39 33 37Z", i),
    small: (c, i) => pair("M31 42C30 36 34 32 39 33C42 34 44 36 44 39C40 40 36 42 33 46C32 45 31 44 31 42Z", c, "M34.4 41C34 38 36 36 38.6 36.4C40 37 40.6 38 40.6 39.2C38.4 40 36.4 41.4 35.4 43C34.8 42.4 34.4 41.8 34.4 41Z", i, [38, 42]),
    big: (c, i) => pair("M24 40C20 28 28 18 39 20C46 22 50 28 50 34C44 36 38 41 34 47C29 47 25 45 24 40Z", c, "M29 39C27 31 32 25 39 26C43 27 45 30 45 33C41 35 37 38 35 41C32 42 30 41 29 39Z", i),
    bat: (c, i) => pair("M37 50C27 40 23 24 27 11C38 14 49 26 54 38Z", c, "M38 45C31 37 29 26 31 18C38 21 45 29 48.6 37Z", i, [45, 42]),
    horns: (c, i) => pair("M43 38C38 33 35 26 36 19C40 22 46 28 50 33Z", c, "M41.4 33C39.4 30 38.4 27 38.6 24C40.6 26 42.6 28.6 44 31Z", i, [46, 36]),
    stalk: (c, i) => pair("M43.6 40C41.6 32 41.6 25 44 20.6C46.6 18.6 49.6 20 50 24.6C50.4 30 49.6 35.6 50 40Z", c, "M42.6 27.4C42.4 22.6 44.4 20 47 20.2C49 20.6 50 22.6 50 25.6C47.6 26.4 45 26.8 42.6 27.4Z", i, [47, 40]),
    lamb: (c, i) => pair("M35 50C28 51 21 49 18 45C21 41 28 41 36 45Z", c, "M33 48.4C28 48.8 24 47.6 22 45.6C25 44 29 44 33.6 46Z", i, [35, 47]),
    fin: (c, i) => pair("M34 46C30 38 30 28 35 21C38 24 39 27 41 25C43 28 45 29 47 28C49 31 51 34 53 37Z", c, "M37.6 41C35.6 35 35.6 30 37.6 26.6C41 30 45 33 48 36.6Z", i)};
  // tails sit to the right of the body, pivot near the hip
  const TAILS = {
    bushy: (c, w) => ({svg: `<path d="M83 99C100 102 113 89 111 72C110 62 102 57 97 63C101 72 99 84 86 90Z" fill="${c}" ${O}/><path d="M97 63C102 57 110 62 111 72C106 70 101 67 97 63Z" fill="${w}" ${OW(2.4)}/>`, pivot: [86, 94]}),
    ringed: (c, w) => ({svg: `<path d="M83 99C100 102 113 89 111 72C110 62 102 57 97 63C101 72 99 84 86 90Z" fill="${c}" ${O}/><path d="M103 64C106 66 108 68 110 71M100 82C104 82 107 80 109 78M90 93C94 94 98 93 101 91" fill="none" stroke="${w}" stroke-width="4.4" stroke-linecap="round"/><path d="M97 63C102 57 110 62 111 72C106 70 101 67 97 63Z" fill="${w}" ${OW(2.4)}/>`, pivot: [86, 94]}),
    puff: (c, w) => ({svg: `<circle cx="88" cy="101" r="8" fill="${c}" ${O}/>${w ? `<path d="M91 95A8 8 0 0 1 95.6 102.4Q91 100 91 95Z" fill="${w}"/>` : ""}`, pivot: [84, 100]}),
    long: (c, w) => ({svg: `${LINE("M84 101C101 102 107 88 100 76C97 71 98 66 102 64", c, 6)}<circle cx="102.4" cy="63.4" r="3.2" fill="${w}" ${OW(2)}/>`, pivot: [84, 98]}),
    ringlong: (c, w) => { const d = "M84 102C102 104 110 90 104 76C100 66 104 56 112 54"; return {svg: `${LINE(d, c, 7.4)}<path d="${d}" fill="none" stroke="${w}" stroke-width="7.4" stroke-dasharray="4.6 4.6" stroke-dashoffset="2"/>${LINE("M110.6 54.4L112 54", w, 7.4)}`, pivot: [84, 100]}; },
    thick: (c, w) => { const d = "M83 102C102 106 113 93 108 78C105 69 99 66 95 69"; return {svg: `${LINE(d, c, 10)}${[[96, 103, 2], [104, 97, 2.2], [109, 87, 2], [107, 76, 1.8], [99, 69, 1.8]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${f(r * .8)}" fill="${w}"/>`).join("")}`, pivot: [84, 100]}; },
    scaly: (c, w) => ({svg: `<path d="M82 100C99 105 113 95 111 79C110 70 104 66 99 68C102 78 99 88 85 92Z" fill="${c}" ${O}/><path d="M86 97Q93 95 95 90M93 100Q101 97 103 91M101 98Q107 93 108 86M104 89Q109 84 108 77M103 78Q106 74 104 70" fill="none" stroke="${w}" stroke-width="1.8" stroke-linecap="round"/>`, pivot: [85, 96]}),
    dragon: (c, w) => ({svg: `${LINE("M83 102C98 106 108 98 108 87", c, 6.4)}<path d="M108 88L101.6 82L108 72L114.4 82Z" fill="${w}" ${OW(2.2)}/><path d="M90 100.4L92 96.6L94.6 101M98 99.4L101 95.6L102.4 100" fill="${w}" ${OW(1.4)}/>`, pivot: [84, 100]}),
    fish: (c, w) => ({svg: `<path d="M80 98C94 104 104 98 104 86C104 82 103 79 101 77" fill="none" stroke="${INK}" stroke-width="12.4" stroke-linecap="round"/><path d="M80 98C94 104 104 98 104 86C104 82 103 79 101 77" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round"/><path d="M101 78C96 70 96 62 100 56C103 62 104 66 103 70C106 64 110 60 116 60C114 68 109 74 103 79Z" fill="${w}" ${OW(2.4)}/><path d="M101 72L100 62M103 74L110 64" stroke="#fff" stroke-opacity=".55" stroke-width="1.2" stroke-linecap="round"/>`, pivot: [82, 98]}),
    flipper: (c, w) => ({svg: `<g transform="rotate(-22 96 103)"><path d="M84 103C88 99 94 97 100 96C106 95 110 98 110 103C110 108 106 111 100 110C94 109 88 107 84 103Z" fill="${c}" ${O}/><path d="M100 98Q104 103 100 108" fill="none" stroke="${w}" stroke-width="1.6" stroke-linecap="round"/></g>`, pivot: [84, 100]}),
    plume: (c, w) => ({svg: `<path d="M83 101C95 102 108 94 114 80C106 86 95 92 83 96Z" fill="${c}" ${O}/><path d="M83 99C96 98 110 86 118 68C108 76 96 88 83 94Z" fill="${w}" ${O}/><path d="M84 102C98 104 112 100 120 90C110 92 96 96 84 98Z" fill="#F5C542" ${O}/><path d="M88 96Q100 92 110 82M88 99Q102 98 114 92" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.2" stroke-linecap="round"/>`, pivot: [84, 98]}),
    // (Atlas's shell: round behind the body, its plates showing either side)
    shell: (c, w) => { const sc = [[40, 64], [60, 60], [80, 64], [33, 78], [87, 78]].map(([x, y]) => `<path d="M${x - 6} ${y}L${x - 3} ${y - 5}L${x + 3} ${y - 5}L${x + 6} ${y}L${x + 3} ${y + 5}L${x - 3} ${y + 5}Z" fill="none" stroke="${w}" stroke-width="1.8" stroke-linejoin="round" opacity=".8"/>`).join("");
      return {svg: `<path d="M24 96C20 74 36 54 60 54C84 54 100 74 96 96C92 106 28 106 24 96Z" fill="${c}" ${O}/>${sc}`, pivot: [84, 100]}; },
    gills: (c, w) => ({svg: `${[-30, 0, 30].map(a => `<g transform="rotate(${a} 88 100)"><path d="M88 100C86 94 87 89 90 86C93 89 93 95 88 100Z" fill="${c}" ${OW(2)}/><path d="M89.4 90V96" stroke="${w}" stroke-width="1.2" stroke-linecap="round"/></g>`).join("")}`, pivot: [86, 100]})};
  const HEAD = "M60 32C80 32 90 44 90 56C90 70 78 80 60 80C42 80 30 70 30 56C30 44 40 32 60 32Z";
  const BODY = "M60 64C77 64 86 78 87.5 93C89 105 79 110.5 60 110.5C41 110.5 31 105 32.5 93C34 78 43 64 60 64Z";
  const MUZZLE = "M33 60C36 52 46 52 52 58C56 62 64 62 68 58C74 52 84 52 87 60C86 72 74 79 60 79C46 79 34 72 33 60Z";
  const SNOUT = "M50 62C50 56 70 56 70 62C70 70 50 70 50 62Z";
  const NOSE = c => `<path d="M56.4 61.4Q60 59.6 63.6 61.4Q63 64.6 60 65.4Q57 64.6 56.4 61.4Z" fill="${c || INK}"/><ellipse cx="59" cy="61.6" rx="1.2" ry=".7" fill="#fff" opacity=".7"/>`;
  const NOSE_S = c => `<ellipse cx="60" cy="62.4" rx="2.6" ry="1.8" fill="${c || "#FF8FA8"}" ${OW(1.4)}/>`;
  // glints that take turns round a companion, one lit at a time over one shared cycle: a part's spots are slots i0.. of the
  // companion's N in all, and the slots light in a scrambled order (every 5th), so each flash is somewhere new ([x, y, r] each)
  const GLS = (spots, i0, N) => { const step = 1.25, T = f(N * step), star = r => `M0 ${-r}Q${f(r * .15)} ${f(-r * .15)} ${r} 0Q${f(r * .15)} ${f(r * .15)} 0 ${r}Q${f(-r * .15)} ${f(r * .15)} ${-r} 0Q${f(-r * .15)} ${f(-r * .15)} 0 ${-r}Z`;
    return spots.map(([x, y, r], k) => `<g transform="translate(${x} ${y})"><g class="cpa cpa-glintr" style="animation-duration:${T}s;animation-delay:${f(((i0 + k) * 5 % N) * step - N * step)}s"><path d="${star(r)}" fill="#fff"/></g></g>`).join(""); };
  const GL = (x, y, r, d) => `<g transform="translate(${x} ${y})"><g class="cpa cpa-glint" style="animation-delay:${d || 0}s"><path d="M0 ${-r}Q${f(r * .15)} ${f(-r * .15)} ${r} 0Q${f(r * .15)} ${f(r * .15)} 0 ${r}Q${f(-r * .15)} ${f(r * .15)} ${-r} 0Q${f(-r * .15)} ${f(-r * .15)} 0 ${-r}Z" fill="#fff"/></g></g>`;
  const DOT = (x, y, r, c, d) => `<g transform="translate(${x} ${y})"><g class="cpa cpa-glow" style="animation-delay:${d}s"><circle r="${f(r * 2.3)}" fill="${c}" opacity=".45"/></g><circle r="${r}" fill="${c}"/></g>`;
  const ROSETTE = (x, y, s, c) => [0, 1, 2, 3].map(i => { const a = i * 1.57 + .5; return `<ellipse cx="${f(x + Math.cos(a) * 2.4 * s)}" cy="${f(y + Math.sin(a) * 2.2 * s)}" rx="${f(1.3 * s)}" ry="${f(1 * s)}" fill="${c}"/>`; }).join("");
  const arm = (side, c, pad) => { const x = side < 0 ? 33.4 : 86.6, r = side < 0 ? 30 : -30;
    return {svg: `<g transform="rotate(${r} ${x} 90.6)"><ellipse cx="${x}" cy="90.6" rx="5.2" ry="7.4" fill="${c}"/>${pad ? `<path d="M${f(x - 4.7)} 93.8A5.2 7.4 0 0 0 ${f(x + 4.7)} 93.8Q${x} 92.2 ${f(x - 4.7)} 93.8Z" fill="${pad}"/>` : ""}<ellipse cx="${x}" cy="90.6" rx="5.2" ry="7.4" fill="none" ${O}/></g>`, pivot: side < 0 ? [40.4, 83.6] : [79.6, 83.6]}; };
  // a tentacle: thick near the body, thinner as it curls; every outline goes under every fill so the joins don't show
  const TENT = (segs, c) => segs.map(([d, w]) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 2.6}" stroke-linecap="round" stroke-linejoin="round"/>`).join("") + segs.map(([d, w]) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`).join("");
  // Inkling's arms: a tentacle from each shoulder that curls outward at the tip, suckers underneath
  const KARM = side => { const d = "M40 80C33.4 84 30 90.6 30.4 97.4", t = "M30.4 97.4C30.8 102.6 26 104.8 23.4 102.4C21.6 100.6 23.2 98.2 25.4 99.4", m = side < 0 ? (x => x) : mir;
    return {svg: TENT([[m(d), 7.4], [m(t), 5]], "#8E6CE0") + [[32.6, 92.6], [31.6, 97.6], [29.2, 101.8], [25.6, 102.6]].map(([x, y]) => `<circle cx="${side < 0 ? x : f(120 - x)}" cy="${y}" r="1" fill="#F1DDFF"/>`).join(""), pivot: side < 0 ? [40.4, 81] : [79.6, 81]}; };
  // small wings behind the shoulders: a dragon's (scaled) or a bat's (membrane with fingers)
  const WINGS = (c, v, kind) => { const L = kind === "bat" ? "M42 76C32 66 18 64 12 70C14 74 16 75 19 74C19 78 21 80 24 79C25 83 28 84 31 82C34 84 38 83 41 80Z" : "M42 74C34 64 22 60 16 64C18 68 21 70 24 70C22 74 24 77 28 76C29 80 33 81 36 79C38 81 41 80 43 78Z";
    const ribs = kind === "bat" ? "M40 77L19 74M40 78L24 79M40 79L31 82" : "M41 75L24 70M41 76L28 76M41 77L36 79";
    return {wingL: {svg: `<path d="${L}" fill="${c}" ${O}/><path d="${ribs}" fill="none" stroke="${v}" stroke-width="1.6" stroke-linecap="round"/>`, pivot: [42, 76]},
      wingR: {svg: `<path d="${mir(L)}" fill="${c}" ${O}/><path d="${mir(ribs)}" fill="none" stroke="${v}" stroke-width="1.6" stroke-linecap="round"/>`, pivot: [78, 76]}}; };
  const mk = o => { const id = o.id, k = o.c;
    const ears = o.ears ? EARS[o.ears](k.ear || k.body, k.earIn || "#FFD9C2") : {};
    if (ears.earL) { ears.earL.svg += o.earExtraL || ""; ears.earR.svg += o.earExtraR || ""; }
    const bs = k.bodyStops || [[0, k.body], [1, k.bodyD]], hs = k.headStops || [[0, k.headL || k.body], [0.7, k.body], [1, k.bodyD]];
    const parts = {
      body: `${LG(id + "-b", bs)}<path d="${BODY}" fill="url(#${id}-b)" ${O}/>${o.belly === false ? "" : `<path d="M60 74C67.5 74 70.5 84 70 96C69.5 104 50.5 104 50 96C49.5 84 52.5 74 60 74Z" fill="${k.belly}"/>`}${o.bodyExtra || ""}
        ${o.feet != null ? o.feet : `<ellipse cx="45" cy="107.6" rx="7.4" ry="4.3" fill="${k.foot || k.belly}" ${O}/><ellipse cx="75" cy="107.6" rx="7.4" ry="4.3" fill="${k.foot || k.belly}" ${O}/><path d="M43.2 109.6v-1.8M46.8 109.6v-1.8M73.2 109.6v-1.8M76.8 109.6v-1.8" stroke="${k.toe || k.bodyD}" stroke-width="1.2" stroke-linecap="round"/>`}
        <path d="M33.6 94Q34.4 90 37.6 88.4" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2.4" stroke-linecap="round"/>`,
      head: `${o.behind || ""}${RG(id + "-h", hs, 0.42, 0.32, 0.8)}<path d="${HEAD}" fill="url(#${id}-h)" ${O}/>${o.muzzle === "snout" ? `<path d="${o.snoutD || SNOUT}" fill="${k.belly}" ${OW(2)}/>` : o.muzzle === false ? "" : `<path d="${o.muzzleD || MUZZLE}" fill="${k.belly}"/>`}${o.headExtra || ""}<path d="M40.5 43Q45 38.4 51.5 37" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2.6" stroke-linecap="round"/>`,
      face: o.face != null ? o.face : NOSE(k.nose),
      armL: o.armL || arm(-1, k.arm || k.body, k.pad), armR: o.armR || arm(1, k.arm || k.body, k.pad), ...ears, ...(o.wings || {})};
    if (o.tail) { parts.tail = TAILS[o.tail](k.tail || k.body, k.tailTip || k.belly); if (o.tailExtra) parts.tail.svg += o.tailExtra; }
    return {id, name: o.name, kind: o.kind, pose: "sit", wearColor: o.wear, scarfOverArms: true, bio: o.bio, idle: o.idle, cheer: o.cheer, neck: [60, 76], parts,
      eyes: {lx: o.eyeLX || 49, rx: o.eyeRX || 71, y: o.eyeY || 54, r: o.eyeR || 4.4, style: o.eyeStyle || "dot", color: o.eyeColor || INK},
      mouth: {x: 60, y: o.mouthY || 68, w: 3.2, color: INK, style: o.mouth || "cat"},
      cheeks: {lx: 41, rx: 79, y: o.cheekY || 63, w: 4.4, h: 2.6, color: k.cheek || "#FF9A9A"},
      anchors: {top: [60, o.top || 31.5, 0.95, 0], neck: [60, 82.5, 1, 0, 55, 70], chest: o.chest || [60, 84.5, 0.5], back: [84, 86, 0.8], hands: [60, 100, 0.84]},
      lines: lines(o.v)};
  };
  // each companion's voice: its sound, its spot in the scene, what it loves, and two lines of its own
  function lines(v) { const s = v.s;
    return {
      tap: [`${s}! You found me!`, `I saved you a spot by the ${v.home}.`, v.quip, `One task at a time. I'll cheer for each one.`, v.fact, `Ready when you are. Let's ${v.go}!`],
      pet: [`${s}! Right there, perfect!`, `One more pat? Please?`],
      hello: [`You're back! The ${v.home} missed you.`, `${s}! Hi again!`],
      morning: [`Good morning! Let's make today shine.`], night: [`Sleep well. The ${v.home} will keep.`],
      focus: [`Quiet time. I'll keep watch.`, `Deep breath. You've got this.`],
      done: [`Session done! ${s}!`, `That was a great one. I'm proud of you.`],
      task: [`${s}! Checked off!`, `Done! On to the next one.`, v.win], break: [`Stretch break! ${v.brk}`]};
  }
  const GOLD = [[0, "#FFF0A8"], [0.35, "#F7CE4A"], [0.7, "#E0A82A"], [1, "#B9801A"]], GOLDH = [[0, "#FFF6C6"], [0.55, "#F5C542"], [1, "#C8901E"]];
  // jaguar rosette: a broken dark ring with a gold centre
  const JRING = (x, y, s) => [0, 1, 2, 3, 4].map(i => { const a = i * 1.257 + .3; return `<ellipse cx="${f(x + Math.cos(a) * 2.6 * s)}" cy="${f(y + Math.sin(a) * 2.3 * s)}" rx="${f(1.25 * s)}" ry="${f(.85 * s)}" transform="rotate(${f(a * 57.3)} ${f(x + Math.cos(a) * 2.6 * s)} ${f(y + Math.sin(a) * 2.3 * s)})" fill="#5A3210"/>`; }).join("") + `<circle cx="${x}" cy="${y}" r="${f(1.1 * s)}" fill="#C07A1C"/>`;
  // a lion mane: a ring of soft points behind the head
  const MANE = (cx, cy, r, n, c, d) => { let o = "", h = ""; for (let i = 0; i < n; i++) { const a0 = i / n * Math.PI * 2, a1 = a0 + Math.PI / n, a2 = a0 + 2 * Math.PI / n; o += (i ? "" : `M${f(cx + Math.cos(a0) * r * .8)} ${f(cy + Math.sin(a0) * r * .8)}`) + `Q${f(cx + Math.cos(a1) * r * 1.16)} ${f(cy + Math.sin(a1) * r * 1.1)} ${f(cx + Math.cos(a2) * r * .8)} ${f(cy + Math.sin(a2) * r * .8)}`;
      h += `M${f(cx + Math.cos(a1) * r * .86)} ${f(cy + Math.sin(a1) * r * .82)}L${f(cx + Math.cos(a1) * r * 1.02)} ${f(cy + Math.sin(a1) * r * .98)}`; }
    return `<path d="${o}Z" fill="${c}" ${O}/><path d="${h}" fill="none" stroke="${d}" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>`; };
  // fluffy wool: overlapping circles with a soft outline
  const WOOL = (pts, c) => `<path d="${pts.map(([x, y, r]) => `M${f(x - r)} ${y}a${r} ${r} 0 1 0 ${f(2 * r)} 0a${r} ${r} 0 1 0 ${f(-2 * r)} 0Z`).join("")}" fill="${c}" ${OW(1.8)}/><path d="${pts.map(([x, y, r]) => `M${f(x - r * .6)} ${f(y - r * .2)}a${f(r * .6)} ${f(r * .6)} 0 0 1 ${f(r * .7)} ${f(-r * .5)}`).join("")}" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".9"/>`;
  // macaw wings: turquoise feathers with a ruby shoulder band
  const FEATHERS = (c, v, band) => { const L = "M42 74C34 66 22 63 13 67C15 70 18 71 21 71C18 74 20 77 24 77C23 80 27 82 31 80C32 83 37 84 41 80Z", B = "M42 74C38 70 32 67 25 66C29 70 35 73 41 77Z", R = "M40 77L21 71M40 78L24 77M40 79L31 80";
    return {wingL: {svg: `<path d="${L}" fill="${c}" ${O}/><path d="${B}" fill="${band}"/><path d="${R}" fill="none" stroke="${v}" stroke-width="1.6" stroke-linecap="round"/>`, pivot: [42, 76]},
      wingR: {svg: `<path d="${mir(L)}" fill="${c}" ${O}/><path d="${mir(B)}" fill="${band}"/><path d="${mir(R)}" fill="none" stroke="${v}" stroke-width="1.6" stroke-linecap="round"/>`, pivot: [78, 76]}}; };
  // a flying squirrel's glide flaps between arm and foot
  const GLIDE = (c, e) => { const L = "M40 76C31 78 24 84 22 92C23 98 29 102 38 104C36 96 36 86 40 76Z", E = "M22.6 93C24 98 29 101.6 37 103.6";
    return {wingL: {svg: `<path d="${L}" fill="${c}" ${O}/><path d="${E}" fill="none" stroke="${e}" stroke-width="2" stroke-linecap="round"/>`, pivot: [40, 80]},
      wingR: {svg: `<path d="${mir(L)}" fill="${c}" ${O}/><path d="${mir(E)}" fill="none" stroke="${e}" stroke-width="2" stroke-linecap="round"/>`, pivot: [80, 80]}}; };
  COMP_DATA.push(
    /* ---------- City of Gold: three companions made of solid gold ---------- */
    {theme: "cityofgold", companions: [
      mk({id: "cityofgold-jaguar", name: "Oro", kind: "Golden Jaguar Cub", wear: "#0F7A5A", bio: "A golden jaguar cub who prowls the City of Gold for shiny new ideas.", idle: ["tailSwish", "earTwitch", "headTilt"], cheer: "hop", ears: "round", tail: "thick", eyeStyle: "sparkle", eyeColor: "#0B6A4C",
        c: {body: "#F2B33A", bodyD: "#B8701A", belly: "#FFF1C8", ear: "#E9A232", earIn: "#5A3210", tail: "#EDA834", tailTip: "#5A3210", pad: "#FFF1C8", nose: "#5A3210", cheek: "#FF9A5A", bodyStops: [[0, "#FFE49A"], [0.4, "#F5B83E"], [0.75, "#DE8F22"], [1, "#A8621A"]], headStops: [[0, "#FFF0B8"], [0.55, "#F5B83E"], [1, "#C07A1C"]]},
        earExtraL: `<circle cx="40" cy="34.6" r="2.2" fill="#FFF1C8"/>`, earExtraR: `<circle cx="80" cy="34.6" r="2.2" fill="#FFF1C8"/>`,
        headExtra: `${JRING(38.6, 47, 1.15)}${JRING(81.4, 47, 1.15)}${JRING(50, 39.4, .95)}${JRING(70, 39.4, .95)}<circle cx="60" cy="37.6" r="1.5" fill="#5A3210"/><circle cx="44" cy="40.6" r="1.1" fill="#5A3210"/><circle cx="76" cy="40.6" r="1.1" fill="#5A3210"/><path d="M46 62.4L39 61M46 64.6L39.6 65.6M74 62.4L81 61M74 64.6L80.4 65.6" stroke="#8A5A1A" stroke-width="1" stroke-linecap="round" opacity=".7"/>${GLS([[80, 40, 5], [40, 52, 4], [60, 34, 4.4], [84, 62, 4], [36, 64, 3.6], [42, 32, 3.6], [72, 46, 3.6]], 0, 13)}`,
        bodyExtra: `${JRING(41, 82, 1.35)}${JRING(79, 82, 1.35)}${JRING(40.6, 97, 1.2)}${JRING(79.4, 97, 1.2)}${JRING(60, 69.6, .9)}${GLS([[44, 76, 4], [76, 90, 4], [50, 104, 3.6], [84, 102, 3.4]], 7, 13)}`,
        tailExtra: `${GLS([[106, 72, 4.2], [98, 88, 3.4]], 11, 13)}`,
        v: {s: "Prrr", home: "sun temple", go: "find some treasure", quip: "Every step of the temple is real gold. I've counted!", fact: "Jaguars love to swim. I love to shine. Both!", win: "Another one for the treasure room!", brk: "I'll nap in the sun."}}),
      mk({id: "cityofgold-macaw", name: "Ruby", kind: "Gilded Macaw Chick", wear: "#1F8FA8", bio: "A gilded macaw chick who swoops in with ruby feathers and good news.", idle: ["wingFlutter", "headTilt", "tailSwish"], cheer: "spin", tail: "plume", muzzle: false, mouth: "smile", mouthY: 64.6, top: 30, eyeStyle: "sparkle",
        wings: FEATHERS("#2FB5C8", "#1A7E92", "#E4413B"),
        c: {body: "#F5C542", bodyD: "#C8901E", belly: "#FFF3C4", tail: "#E4413B", tailTip: "#2FB5C8", arm: "#F2BE3E", pad: "#FFF0B0", foot: "#5A4A50", toe: "#3A2E34", cheek: "#FF8A7A", bodyStops: GOLD, headStops: GOLDH},
        behind: `<path d="M52 37C47 28 48 19 53 14C55 21 57 28 58.6 34Z" fill="#E4413B" ${O}/><path d="M57.6 34C56.6 23 59.6 13 66 8.6C66.6 18 64.6 26 63.4 34Z" fill="#F5C542" ${O}/><path d="M62.6 35C66 26.6 72 22.4 78 22.4C74.6 28.4 70.4 32.4 66.6 37Z" fill="#2FB5C8" ${O}/>`,
        headExtra: `<path d="M38 51C38 44 46 42 51 44.6C55.6 47 56 54 53 58.6C49.4 63 41.6 62 39.4 57.6C38.6 55.6 38 53.4 38 51Z M82 51C82 44 74 42 69 44.6C64.4 47 64 54 67 58.6C70.6 63 78.4 62 80.6 57.6C81.4 55.6 82 53.4 82 51Z" fill="#FFF8EA"/><path d="M41.4 55.6Q44 56.6 46.4 56M41.6 58.4Q44 59.4 46 59M78.6 55.6Q76 56.6 73.6 56M78.4 58.4Q76 59.4 74 59" fill="none" stroke="#E4413B" stroke-width="1" stroke-linecap="round"/><path d="M40 40Q50 34 60 35Q70 34 80 40Q72 38 60 39Q48 38 40 40Z" fill="#E4413B" opacity=".9"/>${GLS([[82, 44, 4.4], [36, 44, 4], [60, 33, 4], [86, 64, 3.6], [34, 66, 3.6], [70, 38, 3.4]], 0, 12)}`,
        face: `<path d="M53.4 58.6C53.6 54.4 66.4 54.4 66.6 58.6C66.8 63.6 63.6 68.4 60 70.8C59.4 67.4 56.4 65.6 54.6 63C53.8 61.6 53.4 60.2 53.4 58.6Z" fill="#3A3036" ${OW(1.6)}/><path d="M56 57.6Q60 56 64 57.6" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.4" stroke-linecap="round"/><path d="M55.6 63.4Q58.6 66.6 61.4 66Q61 69.4 59.8 70Q57 68 55.6 63.4Z" fill="#6A5A62"/>`,
        bodyExtra: `<path d="M53 80Q56.5 83 60 80Q63.5 83 67 80M51.6 87Q55.8 90.4 60 87Q64.2 90.4 68.4 87M52 94Q56 97.4 60 94Q64 97.4 68 94" fill="none" stroke="#E0B050" stroke-width="1.4" stroke-linecap="round"/>${GLS([[78, 78, 4], [42, 82, 3.8], [72, 100, 3.6], [46, 102, 3.4]], 6, 12)}`,
        tailExtra: `${GLS([[116, 66, 4.2], [106, 80, 3.4]], 10, 12)}`,
        v: {s: "Rawk", home: "golden falls", go: "fly over the river", quip: "My feathers are ruby, turquoise and solid gold.", fact: "Macaws can live for 60 years. Lots of study time!", win: "Rawk! Another one done!", brk: "Loop the loop break!"}}),
      mk({id: "cityofgold-frog", name: "Lucky", kind: "Golden Frog Idol", wear: "#1F8FA8", bio: "A little gold frog idol who hopped off the temple shelf to bring you luck.", idle: ["headTilt", "sway", "wave"], cheer: "hop", muzzle: false, mouth: "smile", mouthY: 66, top: 29, eyeStyle: "sparkle", eyeLX: 45, eyeRX: 75, eyeY: 44, eyeR: 5, cheekY: 58,
        c: {body: "#F5C542", bodyD: "#B9801A", belly: "#FFF1BE", arm: "#F0BC3E", pad: "#FFE9A0", foot: "#E3A82E", toe: "#7A4E10", cheek: "#FF9A7A", bodyStops: GOLD, headStops: GOLDH},
        behind: `<ellipse cx="60" cy="61" rx="35" ry="17" fill="#F2BE3E" ${O}/><circle cx="45" cy="42" r="12.4" fill="#F5C542" ${O}/><circle cx="75" cy="42" r="12.4" fill="#F5C542" ${O}/><path d="M36 38Q39 31 46 30.6M84 38Q81 31 74 30.6" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2" stroke-linecap="round"/>`,
        headExtra: `<circle cx="45" cy="44" r="8.6" fill="#FFF0B0"/><circle cx="75" cy="44" r="8.6" fill="#FFF0B0"/><circle cx="33" cy="56" r="1.8" fill="#3A2A10"/><circle cx="87" cy="56" r="1.8" fill="#3A2A10"/><circle cx="60" cy="40" r="2.6" fill="#1FA8B8" ${OW(1.2)}/><path d="M42 62Q51 70 60 70Q69 70 78 62" fill="none" stroke="#9A6414" stroke-width="1.6" stroke-linecap="round"/>${GLS([[84, 36, 4.6], [36, 36, 4], [60, 48, 3.6], [88, 64, 3.8], [32, 66, 3.6], [52, 34, 3.4]], 0, 11)}`,
        face: `<circle cx="57.4" cy="56" r=".9" fill="#7A4E10"/><circle cx="62.6" cy="56" r=".9" fill="#7A4E10"/>`,
        bodyExtra: `<circle cx="40" cy="84" r="2.2" fill="#3A2A10"/><circle cx="80" cy="86" r="2" fill="#3A2A10"/><circle cx="42" cy="99" r="1.8" fill="#3A2A10"/><circle cx="78" cy="99" r="2.2" fill="#3A2A10"/><path d="M56 84C56 80 64 80 64 84C64 88 58 89 57 86C56 84 59 83 60 84.4" fill="none" stroke="#C8901E" stroke-width="1.4" stroke-linecap="round"/><circle cx="60" cy="94" r="2.2" fill="#E4413B" ${OW(1.1)}/>${GLS([[44, 78, 4], [78, 76, 4], [70, 104, 3.6], [48, 102, 3.4], [62, 88, 3.2]], 6, 11)}`,
        v: {s: "Ribbit", home: "temple shelf", go: "hop to it", quip: "Gold frogs bring good luck. You've got me now!", fact: "Real golden frogs wave to each other to say hi.", win: "Ribbit! Lucky you, another one done!", brk: "Lily pad break!"}})]},
    /* ---------- Dragon's Peak ---------- */
    {theme: "dragonpeak", companions: [
      mk({id: "dragonpeak-hatchling", name: "Jinlong", kind: "Jade Dragon Hatchling", wear: "#E0A82A", bio: "A jade dragon hatchling who flies to the top of the peak to cheer you on.", idle: ["wingFlutter", "tailSwish", "headTilt"], cheer: "hop", ears: "horns", tail: "dragon", muzzle: "snout", wings: WINGS("#7FD1A8", "#3E9C74", "dragon"),
        c: {body: "#5DBE8E", bodyD: "#2F8A62", headL: "#8EE0B6", belly: "#FFF0C8", ear: "#F2C94C", earIn: "#FFE8A0", tail: "#5DBE8E", tailTip: "#F2C94C", pad: "#FFF0C8", foot: "#5DBE8E", toe: "#2F8A62", nose: "#2F8A62", cheek: "#FF9AA2"},
        headExtra: `<path d="M50.6 65C46 67 42 70.6 40 74.6C39 76.6 40.6 77.6 42 76.4M69.4 65C74 67 78 70.6 80 74.6C81 76.6 79.4 77.6 78 76.4" fill="none" stroke="#F2C94C" stroke-width="1.8" stroke-linecap="round"/><path d="M56 34L60 28L64 34Z" fill="#F2C94C" ${OW(1.4)}/>`, face: `<ellipse cx="56.6" cy="61" rx="1.2" ry=".9" fill="#2F8A62"/><ellipse cx="63.4" cy="61" rx="1.2" ry=".9" fill="#2F8A62"/>`,
        bodyExtra: `<path d="M53 80H67M51.6 87H68.4M51 94H69M52 101H68" stroke="#E8C97A" stroke-width="1.6" stroke-linecap="round"/>`,
        tailExtra: `${GL(108, 76, 4, -.8)}`,
        v: {s: "Rawr", home: "mountain temple", go: "climb the peak", quip: "I'm a very small dragon. But my roar is huge.", fact: "My scales are jade. My horns are gold. I checked.", win: "Roar! Another one done!", brk: "Little nap on a warm cloud."}}),
      mk({id: "dragonpeak-redpanda", name: "Kumo", kind: "Red Panda Cub", wear: "#2F8A62", bio: "A sleepy red panda cub who naps on the temple bell between study sessions.", idle: ["tailSwish", "earTwitch", "headTilt"], cheer: "hop", ears: "round", tail: "ringed",
        c: {body: "#D9663A", bodyD: "#A8462A", headL: "#EE8550", belly: "#FFF6EC", ear: "#FFF6EC", earIn: "#5A2E22", tail: "#D9663A", tailTip: "#F6B47A", arm: "#4A261C", pad: "#7A4030", foot: "#4A261C", toe: "#2A1610", nose: "#2A1610", cheek: "#FF9AA2"}, belly: false,
        muzzleD: "M38 62C38 56 46 55 52 59C56 61 64 61 68 59C74 55 82 56 82 62C82 72 72 78 60 78C48 78 38 72 38 62Z",
        headExtra: `<path d="M41 48C43 44 49 44 51 47M79 48C77 44 71 44 69 47" fill="none" stroke="#FFF6EC" stroke-width="3.4" stroke-linecap="round"/><path d="M47 59C46 64 44 68 40 70M73 59C74 64 76 68 80 70" fill="none" stroke="#8A3A22" stroke-width="2.2" stroke-linecap="round"/>`,
        bodyExtra: `<path d="M44 74C50 70 70 70 76 74C74 78 68 80 60 80C52 80 46 78 44 74Z" fill="#4A261C" opacity=".55"/>`,
        v: {s: "Squeak", home: "temple bell", go: "explore the pines", quip: "I tried to ring the temple bell. It rang me back.", fact: "Red pandas use their tails as blankets. Very cosy.", win: "Ding! That's the bell for you!", brk: "Tail blanket time."}}),
      mk({id: "dragonpeak-snowleopard", name: "Yuki", kind: "Snow Leopard Cub", wear: "#3A78C8", bio: "A snow leopard cub who leaps from cloud to cloud and always lands softly.", idle: ["tailSwish", "earTwitch", "headTilt"], cheer: "hop", ears: "small", tail: "thick", eyeStyle: "sparkle",
        c: {body: "#E9EDF2", bodyD: "#BCC6D2", headL: "#FFFFFF", belly: "#FFFFFF", ear: "#D6DDE6", earIn: "#5A6472", tail: "#E9EDF2", tailTip: "#5A6472", pad: "#FFC9D2", nose: "#FF8FA8", cheek: "#FFB0C0"},
        headExtra: `${ROSETTE(37, 50, .9, "#6A7484")}${ROSETTE(83, 50, .9, "#6A7484")}<circle cx="54" cy="40" r="1.3" fill="#6A7484"/><circle cx="60" cy="37.6" r="1.3" fill="#6A7484"/><circle cx="66" cy="40" r="1.3" fill="#6A7484"/>`,
        bodyExtra: `${ROSETTE(42, 82, 1.1, "#6A7484")}${ROSETTE(78, 82, 1.1, "#6A7484")}${ROSETTE(44, 98, 1, "#6A7484")}${ROSETTE(76, 98, 1, "#6A7484")}`,
        face: NOSE("#FF8FA8"), tailExtra: `${GL(100, 70, 3.6, -1)}`,
        v: {s: "Mrrp", home: "snowy ridge", go: "leap to the next one", quip: "I can jump six times my length. Want to see?", fact: "Snow leopards wrap their tails round them like scarves.", win: "Leap! Landed it!", brk: "Stretch! Big cat stretch."}})]},
    /* ---------- Atlantis ---------- */
    {theme: "atlantis", companions: [
      // Atlas: a sea turtle hatchling (Atlantis is named after Atlas, who held up the sky)
      mk({id: "atlantis-turtle", name: "Atlas", kind: "Temple Turtle", wear: "#E0A82A", bio: "A gentle sea turtle who swims slow, steady laps round the sunken palace.", idle: ["headTilt", "sway", "wave"], cheer: "bounce", tail: "shell", muzzle: false, mouth: "smile", mouthY: 66.4, eyeR: 4.8,
        c: {body: "#6CC49A", bodyD: "#3A8C68", headL: "#A6E6C4", belly: "#F3E7B8", tail: "#3A7468", tailTip: "#A6DCC4", arm: "#5DB88C", pad: "#A6E6C4", foot: "#5DB88C", toe: "#2F7A5A", cheek: "#FF9AA2"},
        headExtra: `${[[38, 50, 2.6], [82, 50, 2.6], [44, 41, 2.2], [76, 41, 2.2], [60, 37.4, 2.4], [52, 38.6, 1.4], [68, 38.6, 1.4]].map(([x, y, r]) => `<path d="M${f(x - r)} ${y}L${f(x - r / 2)} ${f(y - r * .86)}L${f(x + r / 2)} ${f(y - r * .86)}L${f(x + r)} ${y}L${f(x + r / 2)} ${f(y + r * .86)}L${f(x - r / 2)} ${f(y + r * .86)}Z" fill="#3A8C68" opacity=".45"/>`).join("")}`,
        face: `<circle cx="57.6" cy="61.4" r=".9" fill="#2F6A50"/><circle cx="62.4" cy="61.4" r=".9" fill="#2F6A50"/>`,
        bodyExtra: `<path d="M51 82H69M50 90H70M51 98H69M60 75V103" stroke="#D9C68A" stroke-width="1.5" stroke-linecap="round"/>`,
        v: {s: "Hup", home: "old palace", go: "carry on", quip: "I carry my home on my back. It goes everywhere I go.", fact: "Sea turtles swim back to the beach they hatched on, years later.", win: "Hup! Another one carried!", brk: "Shell break. I'll tuck in for a minute."}}),
      // Triton: a hippocampus foal, the sea-horse of the old stories: a pony up front, a fish behind
      mk({id: "atlantis-hippocampus", name: "Triton", kind: "Hippocampus Foal", wear: "#B57BFF", bio: "A little sea pony who gallops through the waves of Atlantis.", idle: ["tailSwish", "earTwitch", "headTilt"], cheer: "hop", ears: "fin", tail: "fish", muzzle: "snout", eyeStyle: "sparkle", eyeColor: "#0E4A5A", top: 26,
        snoutD: "M49 61C49 54.6 71 54.6 71 61L71.6 67.6C71.6 74.6 48.4 74.6 48.4 67.6Z",
        c: {body: "#3FC1C9", bodyD: "#1E8A98", headL: "#8EE8EE", belly: "#E6FBF8", ear: "#2BB6C8", earIn: "#C9F7F4", tail: "#2BB6C8", tailTip: "#B57BFF", arm: "#3FC1C9", pad: "#F2C94C", foot: "#2BB6C8", toe: "#1E8A98", cheek: "#FFA8C4"},
        behind: `<path d="M45 37C44 27 47 19 52 14C53 20 55 23 58 23C58 17 62 12 68 10C67 16 68 21 71 23C73 20 77 19 81 20C78 25 78 30 79 34C73 31 60 31 45 37Z" fill="#B57BFF" ${O}/><path d="M52 18L55 32M63 14L62 30M75 22L70 32" fill="none" stroke="#7E4FD0" stroke-width="1.4" stroke-linecap="round" opacity=".7"/>`,
        headExtra: `<path d="M60 47V37.6M56.4 40.4V38.4Q56.4 42.4 60 42.4Q63.6 42.4 63.6 38.4V40.4" fill="none" stroke="#F2C94C" stroke-width="1.8" stroke-linecap="round"/><path d="M58.6 38.6L60 36L61.4 38.6Z" fill="#F2C94C"/>${GL(80, 42, 4, -.8)}`,
        face: `<path d="M54.6 66.4Q55.6 64.2 57.4 64.6M65.4 66.4Q64.4 64.2 62.6 64.6" fill="none" stroke="#1E6A78" stroke-width="1.5" stroke-linecap="round"/>`, mouth: "smile", mouthY: 69.4,
        bodyExtra: `<path d="M53 80Q56.5 83 60 80Q63.5 83 67 80M51.6 87Q55.8 90.4 60 87Q64.2 90.4 68.4 87M52 94Q56 97.4 60 94Q64 97.4 68 94" fill="none" stroke="#8EDCE2" stroke-width="1.4" stroke-linecap="round"/>`,
        tailExtra: `${GL(108, 62, 4.4, -.4)}`,
        v: {s: "Splish", home: "coral stables", go: "gallop through the waves", quip: "I'm half pony, half fish. I gallop and I swim.", fact: "Real seahorse dads carry the babies. Mine carried me!", win: "Splish! Galloped it!", brk: "Wave break! Let's ride one."}}),
      // Inkling: a baby kraken, the deep's guard, with a pearl in its forehead
      mk({id: "atlantis-kraken", name: "Inkling", kind: "Baby Kraken", wear: "#2BB6C8", bio: "A baby kraken who gives the best eight-armed hugs in the deep.", idle: ["sway", "headTilt", "wave"], cheer: "bounce", muzzle: false, mouth: "smile", mouthY: 66, top: 15, eyeStyle: "sparkle", eyeY: 55,
        c: {body: "#8E6CE0", bodyD: "#5A3FA8", headL: "#B9A2F5", belly: "#F1DDFF", arm: "#8E6CE0", pad: "#F1DDFF", foot: "#8E6CE0", toe: "#5A3FA8", cheek: "#FF9AC8"}, belly: false,
        headExtra: `${RG("atlantis-kraken-m", [[0, "#C9B6FA"], [0.55, "#A286EC"], [1, "#8E6CE0"]], 0.4, 0.25, 0.9)}<path d="M30.4 58C27 31 42 14 60 14C78 14 93 31 89.6 58C82 50 72 46 60 46C48 46 38 50 30.4 58Z" fill="url(#atlantis-kraken-m)"/><path d="M30.4 58C27 31 42 14 60 14C78 14 93 31 89.6 58" fill="none" ${O}/>${[[44, 26, 2.4], [74, 24, 2], [82, 38, 2.6], [38, 40, 2], [62, 20, 1.6], [54, 32, 1.4], [70, 33, 1.6]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#D9C8FF" opacity=".75"/>`).join("")}<circle cx="60" cy="38.4" r="3.4" fill="#E0A82A" ${OW(1.2)}/>${DOT(60, 38.4, 2, "#FFF6FB", 0)}${DOT(36, 47, 1, "#7FF0FF", -1)}${DOT(84, 47, 1, "#7FF0FF", -2)}<path d="M40 22Q46 17 52 16" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2.4" stroke-linecap="round"/>`,
        face: "",
        armL: KARM(-1), armR: KARM(1),
        feet: `${TENT([["M47 104C46 109 41 111.4 38.4 109.6C36.6 108.2 38 106 39.6 107.2", 5.6], ["M55 106C55 110.4 52.6 112 50.6 111", 5], [mir("M47 104C46 109 41 111.4 38.4 109.6C36.6 108.2 38 106 39.6 107.2"), 5.6], [mir("M55 106C55 110.4 52.6 112 50.6 111"), 5]], "#8E6CE0")}${[[44, 109.4], [40.6, 109.8], [76, 109.4], [79.4, 109.8], [53, 110.8], [67, 110.8]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".9" fill="#F1DDFF"/>`).join("")}`,
        bodyExtra: `<path d="M44 82Q52 86 60 82Q68 86 76 82" fill="none" stroke="#B9A2F5" stroke-width="1.6" stroke-linecap="round"/>${[[46, 92], [60, 96], [74, 92]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.6" fill="#B9A2F5"/>`).join("")}`,
        v: {s: "Bloop", home: "deep trench", go: "reach for the next one", quip: "Eight arms means eight tasks at once. Well, I try.", fact: "Octopuses have three hearts. All three love a finished task.", win: "Bloop! Eight arms up!", brk: "Ink break. Kidding! Stretch break."}})]}
  );
})();
/* end of module 98-comp-founders.js */
