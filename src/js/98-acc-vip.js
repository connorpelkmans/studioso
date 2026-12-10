/* ===== module: 98-acc-vip.js ===== */
/* The Gifted Set: accessories nobody can buy or win. Each one is given to an account by the owner from the SQL Editor
   (supabase-vip-accessories.sql: studyboard_give_accessory), and only an account the server says owns it sees it in the
   Wardrobe or can wear it (98-companion.js: isEarned asks SBCREDITS.owns("acc", id), never the synced settings).

   Pieces:
   - head: Fluffy Earmuffs, Bow Headband, Bridal Dupatta (a sheer veil with a gold border and a matha patti), Bandana, Durag
   - hair: Glitter Locks (long, glittering) and Medusa Locks (snakes), worn with or without a hat
   - facial: Handlebar Mustache and Full Beard

   How each is drawn (read by 98-companion.js's rigSvg):
   - art(): the wardrobe tile's picture, in a hat's space (band at y 0 to 4, about 34 wide). A plain head piece is also worn
     this way, at anchors.top
   - fit(g): drawn in the companion's own space instead, from g (below), in front of the head (earmuffs, the veil's front)
   - back(g): drawn behind the body, so whatever the body covers is hidden and it frames any shape (long hair, the veil)
   - face(g): drawn on the face, from the eyes and mouth (facial hair)
   g = {cx, y0, s, hw, W, yb, ey, er, lx, rx, mx, my, mw}: the top of the head (cx, y0) and the hat scale s; hw the head's
   half-width at the top (about 17 s); W the half-width the sides reach (the body at the neck, at least the head); yb how far
   down long things hang; the eyes' y, size and x; the mouth's x, y and half-width. */
var COMP_ACC_VIP = K => {
  const {OUT, WEAR, INK} = K, f = n => Math.round(n * 100) / 100;
  const Wf = def => `style="fill:var(--cp-wear,${def})"`;
  const GOLD = "#F5C542", GOLD_D = "#D99A1E", RUBY = "#B3123E";
  // a little four-point sparkle that twinkles (cp-glit: 98-companion.css; still when motion is reduced)
  const spark = (x, y, r, d) => `<path class="cp-glit" style="animation-delay:${f(d)}s" d="M${f(x)} ${f(y - r)}Q${f(x + r * .18)} ${f(y - r * .18)} ${f(x + r)} ${f(y)}Q${f(x + r * .18)} ${f(y + r * .18)} ${f(x)} ${f(y + r)}Q${f(x - r * .18)} ${f(y + r * .18)} ${f(x - r)} ${f(y)}Q${f(x - r * .18)} ${f(y - r * .18)} ${f(x)} ${f(y - r)}Z" fill="#fff"/>`;
  const dot = (x, y, r, fill, extra) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${fill}"${extra || ""}/>`;
  // a line drawn twice: an ink outline, then the colour on top
  const line2 = (d, w, col) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${f(w + 2)}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" ${col} stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  // the geometry a tile's picture is drawn from (a round head about the size of a hat's band)
  const TILE = {cx: 0, y0: -6, s: .8, hw: 13.6, W: 17, yb: 30, ey: 12, er: 3.4, lx: -7, rx: 7, mx: 0, my: 20, mw: 3};

  /* ---------- Long hair ---------- */
  // the outline of long hair: a crown over the head, two long locks down the sides ending in a soft curl; the inner edge runs
  // behind the body, so only the frame shows
  function locks(g, out){
    const {cx, y0, s, yb} = g, W = g.W + (out || 0), top = y0 - 8 * s, mid = y0 + (g.ey - y0) * .45, m1 = mid + (yb - mid) * .45;
    const x = (k, v) => f(cx + k * v);
    // from the crown down the right lock to its curl, up behind the body, across, down behind the body, the left curl, up the left lock
    return `M${f(cx)} ${f(top)}C${x(1, W * .75)} ${f(top)} ${x(1, W + 4)} ${f(y0 - 2 * s)} ${x(1, W + 4)} ${f(mid)}`
      + `C${x(1, W + 6)} ${f(m1)} ${x(1, W + 2)} ${f(yb - 10 * s)} ${x(1, W + 5)} ${f(yb - 2 * s)}Q${x(1, W + 6)} ${f(yb + 4 * s)} ${x(1, W)} ${f(yb + 4 * s)}Q${x(1, W - 5 * s)} ${f(yb + 3 * s)} ${x(1, W - 8 * s)} ${f(yb - 1 * s)}`
      + `L${x(1, W - 12 * s)} ${f(y0 + 12 * s)}Q${f(cx)} ${f(y0 + 4 * s)} ${x(-1, W - 12 * s)} ${f(y0 + 12 * s)}`
      + `L${x(-1, W - 8 * s)} ${f(yb - 1 * s)}Q${x(-1, W - 5 * s)} ${f(yb + 3 * s)} ${x(-1, W)} ${f(yb + 4 * s)}Q${x(-1, W + 6)} ${f(yb + 4 * s)} ${x(-1, W + 5)} ${f(yb - 2 * s)}`
      + `C${x(-1, W + 2)} ${f(yb - 10 * s)} ${x(-1, W + 6)} ${f(m1)} ${x(-1, W + 4)} ${f(mid)}C${x(-1, W + 4)} ${f(y0 - 2 * s)} ${x(-1, W * .75)} ${f(top)} ${f(cx)} ${f(top)}Z`;
  }
  // flowing strands and shine down each lock
  function strands(g){
    const {cx, y0, s, W, yb} = g, mid = y0 + (g.ey - y0) * .45;
    let o = "";
    [1, -1].forEach(k => {
      const x = v => f(cx + k * v);
      o += `<path d="M${x(W * .55)} ${f(y0 - 5 * s)}C${x(W + 1)} ${f(y0)} ${x(W + 3)} ${f(mid + 6 * s)} ${x(W + 1.5)} ${f(yb - 6 * s)}" fill="none" stroke="${INK}" stroke-opacity=".22" stroke-width="${f(1.3 * s)}" stroke-linecap="round"/>`;
      o += `<path d="M${x(W * .35)} ${f(y0 - 6.5 * s)}C${x(W * .9)} ${f(y0 - 4 * s)} ${x(W + 2.6)} ${f(mid)} ${x(W + 3.2)} ${f(mid + (yb - mid) * .5)}" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="${f(1.6 * s)}" stroke-linecap="round"/>`;
    });
    return o;
  }
  const glitterAt = g => {
    const {cx, y0, s, W, yb} = g, mid = y0 + (g.ey - y0) * .45, pts = [[.2, -7], [-.45, -5.5], [.75, -2]].map(([a, b]) => [cx + a * W, y0 + b * s]);
    [[1, .2], [-1, .35], [1, .62], [-1, .78], [1, .92], [-1, .5]].forEach(([k, t], i) => pts.push([cx + k * (W + 2 + (i % 2)), mid + (yb - mid) * t]));
    return pts.map(([x, y], i) => spark(x, y, (1.6 + (i % 3) * .5) * s, i * .37)).join("") + pts.map(([x, y], i) => dot(x + (i % 2 ? 2.4 : -2.2) * s, y + 2.6 * s, .55 * s, "#FFF6C8")).join("");
  };
  // the fringe in front, over the top of the head, swept to one side (in a hat's space)
  const fringe = (fill, sh) => `<path d="M-18 8C-19.5 -5 -10 -9 0 -9C10.5 -9 19.5 -5 18 8Q15.5 4 12.5 6.5Q9.5 1 5.5 4.5Q1 -.5 -4 3.5Q-9 .5 -12.5 5Q-15.5 3.5 -18 8Z" ${fill} ${OUT(2.2)}/>
    <path d="M-9 -6.5Q-2 -8 6 -6" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.8" stroke-linecap="round"/><path d="M-4 3Q1 -3 7 -5M4.5 4Q9 -1 14 -2" fill="none" stroke="${INK}" stroke-opacity=".2" stroke-width="1.1" stroke-linecap="round"/>${sh || ""}`;

  /* ---------- Medusa ---------- */
  // one snake: rising from behind the head along direction a, an S-curve, its head with eyes and a forked tongue
  function snake(x0, y0, a, L, s, fill, i){
    const dx = Math.cos(a), dy = Math.sin(a), px = -dy, py = dx, k = i % 2 ? 1 : -1;
    const p1 = [x0 + dx * L * .35 + px * 4 * s * k, y0 + dy * L * .35 + py * 4 * s * k], p2 = [x0 + dx * L * .7 - px * 4 * s * k, y0 + dy * L * .7 - py * 4 * s * k], e = [x0 + dx * L, y0 + dy * L];
    const d = `M${f(x0)} ${f(y0)}C${f(p1[0])} ${f(p1[1])} ${f(p2[0])} ${f(p2[1])} ${f(e[0])} ${f(e[1])}`;
    const deg = f(a * 180 / Math.PI), hs = s;
    return `<g class="cp-snake" style="animation-delay:${f(i * .3)}s;transform-origin:${f(x0)}px ${f(y0)}px">${line2(d, f(4.2 * s), fill.replace("fill:", "stroke:"))}
      <path d="${d}" fill="none" stroke="${INK}" stroke-opacity=".22" stroke-width="${f(1.2 * s)}" stroke-dasharray="${f(1.2 * s)} ${f(2.4 * s)}" stroke-linecap="round"/>
      <g transform="translate(${f(e[0])} ${f(e[1])}) rotate(${deg}) scale(${f(hs)})"><path d="M5 0l3 -1.1M5 0l3 1.1M4.4 0H6" stroke="#E5484D" stroke-width=".9" stroke-linecap="round" fill="none"/><ellipse cx="1" cy="0" rx="4.2" ry="3.1" ${fill.replace("style=\"fill:", "style=\"fill:")} ${OUT(1.6)}/>
      <circle cx="2" cy="-1.3" r=".75" fill="${INK}"/><circle cx="2" cy="1.3" r=".75" fill="${INK}"/><circle cx="2.2" cy="-1.5" r=".25" fill="#fff"/><circle cx="2.2" cy="1.1" r=".25" fill="#fff"/></g></g>`;
  }
  function medusaBack(g){
    const {cx, y0, s, W} = g, cy = y0 + (g.ey - y0) * .55, rx = Math.max(10 * s, W - 7 * s), ry = Math.max(9 * s, (g.ey - y0) * .55 + 3 * s), fill = Wf("#3E9E5B");
    const A = [-172, -150, -128, -108, -90, -72, -52, -30, -8, 14, 166];
    return A.map((deg, i) => { const a = deg * Math.PI / 180; return snake(cx + rx * Math.cos(a), cy + ry * Math.sin(a), a, (12 + (i % 3) * 2.5) * s, s, fill, i); }).join("");
  }

  /* ---------- The pieces ---------- */
  const ITEMS = [
    {id: "earmuffs", name: "Fluffy Earmuffs", rarity: "uncommon", slot: "head", def: "#FF9DB8",
      fit: g => {
        const R = 6.6 * g.s, y = g.y0 + (g.ey - g.y0) * .62, X = Math.max(g.hw + 2 * g.s, g.W - 3 * g.s, (g.rx - g.lx) / 2 + g.er + R * .95), band = `M${f(g.cx - X)} ${f(y - R * .4)}C${f(g.cx - X)} ${f(g.y0 - 9 * g.s)} ${f(g.cx + X)} ${f(g.y0 - 9 * g.s)} ${f(g.cx + X)} ${f(y - R * .4)}`;
        const muff = k => { const x = g.cx + k * X; let p = ""; for (let i = 0; i < 9; i++) { const a = i * 2 * Math.PI / 9; p += `<circle cx="${f(x + R * .78 * Math.cos(a))}" cy="${f(y + R * .78 * Math.sin(a))}" r="${f(R * .36)}" ${Wf("#FF9DB8")} ${OUT(1.4)}/>`; }
          return p + `<circle cx="${f(x)}" cy="${f(y)}" r="${f(R * .82)}" ${Wf("#FF9DB8")}/><circle cx="${f(x - R * .25)}" cy="${f(y - R * .28)}" r="${f(R * .3)}" fill="#fff" opacity=".55"/>`; };
        return `${line2(band, f(2.2 * g.s), 'stroke="#C9CED8"')}<path d="${band}" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="${f(.7 * g.s)}"/>${muff(-1)}${muff(1)}`;
      },
      art: () => null},
    {id: "headband", name: "Bow Headband", rarity: "common", slot: "head", pat: true, def: "#E5484D", art: () =>
      `<path d="M-17.5 5.5Q-17 -3.5 0 -4Q17 -3.5 17.5 5.5L14 6Q13.5 0 0 0Q-13.5 0 -14 6Z" ${WEAR} ${OUT(2.2)}/><path d="M-12 -1.4Q0 -3.4 12 -1.4" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.3" stroke-linecap="round"/>
      <g transform="translate(9 -4) rotate(-14)"><path d="M0 0C-3 -5 -10 -6 -10 -1C-10 4 -3 3 0 0C3 3 10 4 10 -1C10 -6 3 -5 0 0Z" ${WEAR} ${OUT(2)}/><path d="M-7.5 -1.5Q-5 -3 -3 -1.4M3 -1.4Q5 -3 7.5 -1.5" fill="none" stroke="${INK}" stroke-opacity=".25" stroke-width="1" stroke-linecap="round"/><ellipse cx="0" cy="0" rx="2.4" ry="2.8" ${WEAR} ${OUT(1.6)}/></g>`},
    {id: "dupatta", name: "Bridal Dupatta", rarity: "legendary", slot: "head", def: "#E8CFA0",
      // the veil hangs behind the head and down both sides; in front, its gold border crowns the head and a matha patti
      // (a jewelled chain) crosses the brow with a ruby maang tikka at its centre
      back: g => { const d = locks(Object.assign({}, g, {W: g.W + 4}), 0); return `<path d="${d}" ${Wf("#E8CFA0")} fill-opacity=".92" ${OUT(2)}/><path d="${d}" fill="none" stroke="${GOLD}" stroke-width="${f(2.6 * g.s)}" stroke-dasharray="${f(1.4 * g.s)} ${f(1.6 * g.s)}" opacity=".9"/>${[.25, .5, .75].map((t, i) => [1, -1].map(k => `<circle cx="${f(g.cx + k * (g.W + 7))}" cy="${f(g.y0 + (g.yb - g.y0) * t)}" r="${f(1.3 * g.s)}" fill="${GOLD}" ${OUT(.6)}/>`).join("")).join("")}`; },
      fit: g => {
        const {cx, y0, s} = g, brow = y0 + Math.min((g.ey - g.er - y0) * .55, 10 * s), hw = g.hw * 1.15;
        const arc = `M${f(cx - hw - 3 * s)} ${f(y0 + 8 * s)}C${f(cx - hw)} ${f(y0 - 11 * s)} ${f(cx + hw)} ${f(y0 - 11 * s)} ${f(cx + hw + 3 * s)} ${f(y0 + 8 * s)}`;
        let beads = ""; for (let i = 0; i <= 12; i++) { const t = i / 12, x = cx - hw * .95 + 2 * hw * .95 * t, y = brow - 3 * s + 4.2 * s * (1 - Math.pow(2 * t - 1, 2)); beads += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(1.05 * s)}" fill="${i % 3 ? GOLD : "#fff"}" ${OUT(.6)}/>`; }
        const tx = cx, ty = brow + 1.6 * s;
        const tikka = `<g transform="translate(${f(tx)} ${f(ty)}) scale(${f(s)})"><circle r="2.6" fill="${GOLD}" ${OUT(1)}/>${[0, 1, 2, 3, 4, 5].map(i => { const a = i * Math.PI / 3; return `<circle cx="${f(2.6 * Math.cos(a))}" cy="${f(2.6 * Math.sin(a))}" r=".9" fill="#fff" ${OUT(.4)}/>`; }).join("")}<path d="M0 1.2C-1.6 3 -1.6 5 0 6C1.6 5 1.6 3 0 1.2Z" fill="${RUBY}" ${OUT(.8)}/><circle cx="-.5" cy="3.6" r=".45" fill="#fff" opacity=".7"/>${[-2.4, 0, 2.4].map((x, i) => `<path d="M${x} 6.2v${i === 1 ? 1.6 : 1}" stroke="${GOLD}" stroke-width=".6"/><circle cx="${x}" cy="${i === 1 ? 8.6 : 7.8}" r="${i === 1 ? 1.1 : .9}" fill="${i === 1 ? "#5A1A6E" : RUBY}" ${OUT(.5)}/>`).join("")}</g>`;
        return `${line2(arc, f(3.6 * s), `stroke="${GOLD}"`)}<path d="${arc}" fill="none" stroke="${GOLD_D}" stroke-width="${f(1.1 * s)}" stroke-dasharray="${f(.8 * s)} ${f(1.5 * s)}"/><path d="${arc}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="${f(.6 * s)}" transform="translate(0 ${f(-1 * s)})"/>${beads}${tikka}${spark(cx - hw * .6, y0 - 5 * s, 1.6 * s, .2)}${spark(cx + hw * .7, y0 - 3 * s, 1.3 * s, 1)}`;
      },
      art: () => null},
    {id: "bandanahead", name: "Bandana", rarity: "common", slot: "head", pat: true, def: "#E5484D", art: () =>
      `<path d="M-17.5 4C-18.5 -12 -8 -17.5 0 -17.5S18.5 -12 17.5 4Q0 7.5 -17.5 4Z" ${WEAR} ${OUT(2.4)}/>
      <g data-paisley="1" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="1.1" stroke-linecap="round"><path d="M-9 -9q-2.4 2 0 4q2.4 1.4 2.8 -1.4q.2 -2.6 -2.8 -2.6zM5.5 -12q-2 1.6 0 3.4q2 1.2 2.4 -1.2q.2 -2.2 -2.4 -2.2zM-1 -3q-1.8 1.4 0 3q1.8 1 2.1 -1q.2 -2 -2.1 -2z"/></g><circle cx="-13" cy="-3" r=".9" fill="#fff"/><circle cx="11" cy="-4" r=".9" fill="#fff"/><circle cx="1.5" cy="-14" r=".8" fill="#fff"/><circle cx="-4.5" cy="-13" r=".7" fill="#fff"/>
      <path d="M-17 2.2Q0 6 17 2.2" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.1" stroke-dasharray="1.4 1.6"/>
      <path d="M16 1.5L24.5 8L21 10.5ZM16.5 2.5L21 12.5L17 13Z" ${WEAR} ${OUT(2)}/><circle cx="17" cy="2.5" r="3" ${WEAR} ${OUT(2)}/>`},
    {id: "durag", name: "Durag", rarity: "uncommon", slot: "head", pat: true, def: "#3A3450", art: () =>
      `<path d="M15 1.5C18 6 21 12 21.5 20L18 21C17.5 14 15.5 8 13 4ZM12.5 2.5C14 8 14.5 15 13.5 22.5L10.5 22.3C11 15 10.5 9 9 4Z" ${WEAR} ${OUT(2)}/><path d="M15 3Q18 10 19.5 19.5M11.5 4Q12.6 12 12 21.5" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="1.1" stroke-linecap="round"/>
      <path d="M-17 4.5C-18 -13 -8.5 -17 0 -17S18 -13 17 4.5Q0 8 -17 4.5Z" ${WEAR} ${OUT(2.4)}/><path d="M0 -16.6V5.6" stroke="${INK}" stroke-opacity=".25" stroke-width="1.1"/>
      <path d="M-11 -12Q-6.5 -15.2 -1.4 -15.4M3 -15Q9 -14 12.5 -9" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2" stroke-linecap="round"/><path d="M-12.5 -5Q-13.2 -1 -13 2" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M-17 2Q0 5.6 17 2L17 4.5Q0 8 -17 4.5Z" fill="${INK}" opacity=".22"/>`},
    {id: "glitterlocks", name: "Glitter Locks", rarity: "legendary", slot: "hair", def: "#6B3A2A",
      back: g => `<path d="${locks(g)}" ${Wf("#6B3A2A")} ${OUT(2.2)}/>${strands(g)}${glitterAt(g)}`,
      front: () => fringe(Wf("#6B3A2A"), spark(-8, -4, 1.7, .5) + spark(9, -3, 1.4, 1.4) + spark(1, 1, 1.1, 2)),
      art: () => `<path d="${locks(TILE)}" ${Wf("#6B3A2A")} ${OUT(2)}/>${strands(TILE)}<g transform="translate(0 -6) scale(.8)">${fringe(Wf("#6B3A2A"))}</g>${glitterAt(TILE)}`},
    {id: "medusa", name: "Medusa Locks", rarity: "legendary", slot: "hair", def: "#3E9E5B",
      back: g => medusaBack(g),
      // three small snakes peek over the top of the head
      front: () => `${snake(-9, 2, -2.2, 11, .75, Wf("#3E9E5B"), 1)}${snake(9, 2, -.95, 11, .75, Wf("#3E9E5B"), 2)}${snake(0, 0, -1.57, 12, .8, Wf("#3E9E5B"), 3)}<path d="M-16 5C-17 -6 -8 -10 0 -10S17 -6 16 5Q8 2 0 3Q-8 2 -16 5Z" ${Wf("#3E9E5B")} ${OUT(2)}/><path d="M-11 -5Q-4 -8 4 -7.4" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.6" stroke-linecap="round"/>`,
      art: () => `${medusaBack(TILE)}<g transform="translate(0 -6) scale(.8)"><path d="M-16 5C-17 -6 -8 -10 0 -10S17 -6 16 5Q8 2 0 3Q-8 2 -16 5Z" ${Wf("#3E9E5B")} ${OUT(2)}/></g>`},
    {id: "mustache", name: "Handlebar Mustache", rarity: "uncommon", slot: "facial", def: "#5A3A28",
      face: g => {
        const k = Math.max(.55, (g.rx - g.lx) / 26), y = g.my - g.mw * .55 - 1.4 * k;
        const half = `M0 0C2 -2.4 6.2 -2.8 8.8 -.9C10.2 .2 11.4 -.6 11.2 -2.5C12.8 -.3 11.6 2.9 8.4 2.7C5.4 2.5 2.4 2.6 0 1.6Z`;
        return `<g transform="translate(${f(g.mx)} ${f(y)}) scale(${f(k)})"><path d="${half}" ${Wf("#5A3A28")} ${OUT(1.6)}/><path d="${half}" transform="scale(-1 1)" ${Wf("#5A3A28")} ${OUT(1.6)}/><path d="M2 -1Q5 -2.2 8 -1M-2 -1Q-5 -2.2 -8 -1" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width=".9" stroke-linecap="round"/></g>`;
      },
      art: () => null},
    {id: "beard", name: "Full Beard", rarity: "rare", slot: "facial", def: "#5A3A28",
      face: g => {
        const k = Math.max(.55, (g.rx - g.lx) / 26), d = 16 * k, top = g.my - 4 * k, low = g.my + 15 * k, inner = g.my + g.mw * 1.1 + 2.2 * k, x = g.mx;
        const beard = `M${f(x - d)} ${f(top)}C${f(x - d - 1 * k)} ${f(g.my + 8 * k)} ${f(x - 9 * k)} ${f(low)} ${f(x)} ${f(low + 1 * k)}C${f(x + 9 * k)} ${f(low)} ${f(x + d + 1 * k)} ${f(g.my + 8 * k)} ${f(x + d)} ${f(top)}Q${f(x + d * .55)} ${f(g.my + 2 * k)} ${f(x + d * .42)} ${f(g.my)}Q${f(x)} ${f(inner + 2 * k)} ${f(x - d * .42)} ${f(g.my)}Q${f(x - d * .55)} ${f(g.my + 2 * k)} ${f(x - d)} ${f(top)}Z`;
        const mus = `M0 0C2 -2 5.4 -2.4 7.6 -1C8.8 0 9.4 1.4 8.4 2.2C5.4 2.4 2.4 2.4 0 1.6Z`, my = g.my - g.mw * .55 - 1.2 * k;
        return `<path d="${beard}" ${Wf("#5A3A28")} ${OUT(1.8)}/><path d="M${f(x - d * .7)} ${f(g.my + 6 * k)}q${f(2 * k)} ${f(3 * k)} ${f(1 * k)} ${f(6 * k)}M${f(x + d * .7)} ${f(g.my + 6 * k)}q${f(-2 * k)} ${f(3 * k)} ${f(-1 * k)} ${f(6 * k)}M${f(x)} ${f(inner + 4 * k)}v${f(5 * k)}" fill="none" stroke="${INK}" stroke-opacity=".25" stroke-width="${f(1 * k)}" stroke-linecap="round"/>
          <g transform="translate(${f(x)} ${f(my)}) scale(${f(k)})"><path d="${mus}" ${Wf("#5A3A28")} ${OUT(1.5)}/><path d="${mus}" transform="scale(-1 1)" ${Wf("#5A3A28")} ${OUT(1.5)}/></g>`;
      },
      art: () => null}
  ];
  // the tile picture of a piece drawn in the companion's own space: the same drawing on the tile's round head
  ITEMS.forEach(a => {
    a.vip = true; a.gift = true;
    if (a.art() !== null) return;
    if (a.face) a.art = () => `<circle cx="0" cy="${TILE.my - 4}" r="17" fill="#FFF3E6" ${OUT(1.6)}/>${a.face(Object.assign({}, TILE, {lx: -8, rx: 8, my: TILE.my - 4}))}`;
    else if (a.fit) a.art = () => `${a.back ? a.back(TILE) : ""}<circle cx="0" cy="12" r="17" fill="#FFF3E6" ${OUT(1.6)}/>${a.fit(Object.assign({}, TILE, {y0: -5}))}`;
  });
  return ITEMS;
};
