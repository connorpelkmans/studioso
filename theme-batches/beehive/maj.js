/* New Theme Ideas, batch beehive (Scenes) */
(() => {
  const lg = (a, b) => `linear-gradient(180deg,${a},${b})`, lg2 = (a, b) => `linear-gradient(135deg,${a},${b})`;
  const hex = (r, flip) => { const p = [0, 1, 2, 3, 4, 5].map(i => { const a = i * Math.PI / 3; return (r * Math.cos(a)).toFixed(2) + " " + (r * Math.sin(a)).toFixed(2); }); return "M" + (flip ? p.reverse() : p).join("L") + "Z"; };
  const fillP = (g, col, d) => { g.fillStyle = col; g.fill(new Path2D(d)); }, line = (g, col, w, d) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = "round"; g.stroke(new Path2D(d)); };
  const BODY = "M-11.4 1.6C-9.6 -3 -5.6 -5 -1.4 -4.4C1.6 -4 3.2 -2.2 3.2 .8C3.2 4.2 .4 6 -3.6 5.8C-7.4 5.6 -10 4 -11.4 1.6Z", HEAD = "M2 .2C2 -3 4.2 -4.8 7 -4.6C9.8 -4.4 11.6 -2.2 11.4 .6C11.2 3.4 9 5 6.4 4.8C3.8 4.6 2 2.8 2 .2Z";
  const DROP = "M.4 -11C2.6 -5.6 6.8 -1 6.6 4.2C6.4 8.4 3.4 11 -.2 10.8C-4 10.6 -6.6 7.8 -6.4 4C-6.2 -.8 -1.4 -5.4 .4 -11Z";
  Object.assign(FX_SHAPES, {
    // one cell broken off the comb, honey still in the bottom of it
    bhcell: {d: hex(11.4) + hex(8.4, 1), paint: (g, col, dark) => {
      fillP(g, dark ? "#4A2D18" : "#6E4726", hex(9.6)); fillP(g, col, "M-8.9 1.4Q-4 .2 0 1.4T8.9 1.2L4.8 8.4H-4.8Z"); line(g, dark ? "#F5D894" : "#FFE9AE", .9, "M-7.6 1.5Q-3.6 .6 -.2 1.6");
      g.fillStyle = dark ? "#B89A62" : "#F4DFA8"; g.fill(new Path2D(hex(11.4) + hex(8.6, 1))); g.strokeStyle = dark ? "#33200F" : "#6E4726"; g.lineWidth = .9; g.lineJoin = "round"; g.stroke(new Path2D(hex(11.4)));
      line(g, "rgba(59,32,16,.5)", .7, "M9.6 1.6L5.4 9M8.2 2.2L5.2 7.4"); }},
    // a drop of honey: the shadow side is a second flat colour that misses the edge a little
    bhdrop: {d: DROP, paint: (g, col, dark) => {
      fillP(g, col, DROP); fillP(g, dark ? "#8A4F14" : "#B96A17", "M2 -6.4C3.4 -2.6 6.8 .4 6.6 4.4C6.4 8.4 3.4 11 -.2 10.8C-1.8 10.7 -3.2 10.2 -4.2 9.3C1.6 10.2 4.2 2.6 2 -6.4Z"); line(g, "#FFF1C4", 1.3, "M-3.6 2.4C-3.7 4.2 -3.2 5.6 -2.2 6.6"); }},
    // a worker on her way home, pollen on the back legs
    bhworker: {d: BODY + HEAD, paint: (g, col, dark) => {
      const ink = "#3B2010", wing = dark ? "rgba(214,224,214,.75)" : "rgba(255,252,240,.92)";
      line(g, ink, .9, "M-1.4 5.2L-.4 7.8M1 4.8L2.6 7.2M-4.6 5.4L-5.4 7.6"); g.fillStyle = "#D9822B"; g.beginPath(); g.ellipse(-5.8, 8.2, 1.9, 1.5, .5, 0, 6.3); g.fill();
      [[-5.2, -7.6, 2.4, 4.6, -.75], [-1, -8.4, 2.8, 5.6, -.3]].forEach(q => { g.fillStyle = wing; g.strokeStyle = "rgba(59,32,16,.55)"; g.lineWidth = .7; g.beginPath(); g.ellipse(q[0], q[1], q[2], q[3], q[4], 0, 6.3); g.fill(); g.stroke(); });
      fillP(g, col, BODY); fillP(g, ink, "M-9.8 -.5L-7.7 -2.6Q-6.2 1.2 -7.5 5L-9.6 3.6Q-9 1.4 -9.8 -.5ZM-5.4 -3.9L-2.9 -4.5Q-1.5 .7 -2.8 5.8L-5.3 5.6Q-4.2 .8 -5.4 -3.9Z"); line(g, ink, .9, BODY);
      fillP(g, "#F6CB6C", HEAD); line(g, ink, .9, HEAD); line(g, ink, .8, "M7.6 -4.5Q7.8 -7.4 9.6 -8.2M5.8 -4.6Q5 -7.2 5.6 -8.8"); fillP(g, ink, "M8.6 -8.4a1 1 0 1 0 2 0a1 1 0 1 0 -2 0ZM4.7 -9a1 1 0 1 0 2 0a1 1 0 1 0 -2 0Z");
      fillP(g, ink, "M6.4 -.6a.95 1.2 0 1 0 1.9 0a.95 1.2 0 1 0 -1.9 0ZM9.2 -.4a.8 1.1 0 1 0 1.6 0a.8 1.1 0 1 0 -1.6 0Z"); line(g, ink, .6, "M7.8 2.2Q8.7 2.9 9.6 2.1"); fillP(g, "rgba(203,75,50,.5)", "M5 1.9a1.1 .8 0 1 0 2.2 0a1.1 .8 0 1 0 -2.2 0Z"); }}
  });

  /* Honey comes over the top edge of the page, runs down in a few thick runs of different lengths, and thins out again */
  const ease = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
  // [place across the page, width, length, start]: uneven on purpose, with a bare stretch right of the middle
  const RUNS = [[.035, 26, .5, 6], [.115, 15, .23, 0], [.2, 34, .82, 10], [.29, 13, .3, 20], [.385, 21, .5, 3], [.45, 12, .18, 14], [.7, 17, .28, 8], [.79, 38, 1, 14], [.87, 14, .4, 2], [.965, 28, .62, 11]];
  const pour = (g, f, W, H, dk) => {
    const away = 1 - ease((f - 168) / 84); if (away <= 0) return;
    const k = Math.min(1, Math.max(.62, W / 1200)), L = H * .24, lip = 15 * k * ease(f / 22) * away, col = dk ? "#D18A20" : "#EFA62C", low = dk ? "#9C5F1C" : "#C87A1C";
    const runs = RUNS.filter((_, i) => W > 700 || i % 3 !== 1).map(([x, w, l, d]) => ({x: x * W, w: w * k, y: lip + L * l * ease((f - d) / 120) * away * (1 + .02 * Math.sin(f * .08 + x * 40))}));
    const shape = (dx, dw) => { g.beginPath(); g.moveTo(-10, -10); g.lineTo(-10, lip);
      runs.forEach(r => { const a = r.w * .5 - dw, x = r.x + dx, y = Math.max(lip + 2, r.y), n = a * .72, m = lip + (y - lip) * .55, b = Math.min(a, (y - lip) * .5); g.quadraticCurveTo(x - a * 2.2, lip + 1, x - a, lip + b * .6); g.quadraticCurveTo(x - n, m, x - a * .96, y - b); g.bezierCurveTo(x - a * 1.04, y + b * .5, x + a * 1.04, y + b * .5, x + a * .96, y - b); g.quadraticCurveTo(x + n, m, x + a, lip + b * .6); g.quadraticCurveTo(x + a * 1.2, lip + 1, x + a * 2.4, lip); });
      g.lineTo(W + 10, lip); g.lineTo(W + 10, -10); g.closePath(); };
    g.save(); g.globalAlpha = Math.min(1, away * 1.6); g.fillStyle = low; shape(0, 0); g.fill(); g.fillStyle = col; shape(-2.2 * k, 2.4 * k); g.fill();
    g.strokeStyle = dk ? "rgba(255,236,190,.7)" : "#FFE9AE"; g.lineCap = "round"; g.lineWidth = 2.4 * k; runs.forEach((r, i) => { if (i % 3 === 2 || r.y - lip < 34 * k) return; const x = r.x - r.w * .22, y = r.y - r.w * .5; g.beginPath(); g.moveTo(x, y - Math.min(34 * k, (r.y - lip) * .4)); g.quadraticCurveTo(x + 1.5, y - 8 * k, x - .5, y); g.stroke(); });
    g.restore();
  };

  MAJ_THEMES.push({
    skin: {id: "beehive", name: "Honey Hive", group: "newscenes", desc: "Inside a wild hive: honeycomb all round, honey on the floor, and a knot hole that looks out on a poppy meadow.",
      light: ["#FBF1DA", "rgba(185,106,23,.11)", "#FFFAEC", "#3B2010", "#775230", "#EAD3A2", "#F6E5BE", "#FFFCF3", "#A4530F", "#CB4B32", "#FFFFFF", "#46643A", "#5B3419", "#FBEBC4", "#FFD36B"],
      dark: ["#1C1209", "rgba(232,161,44,.07)", "#2A1A0F", "#F8E9CB", "#CBAA7C", "#4B321F", "#382314", "#22150B", "#E8A12C", "#E07A58", "#241305", "#2F5F66", "#130B05", "#F5D894", "#7A4F13"],
      glow: [lg("#B8D4D6", "#F4DFA8 48%,#E8A12C"), lg("#0F2A33", "#4A2D18 52%,#9C5F1C")],
      spine: [lg("#6E4726", "#3B2010"), lg("#33200F", "#130B05")], btn: [lg2("#A4530F", "#B8640E"), lg2("#F0B244", "#D9861F")]},
    kit: {motif: "bhcell", card: ["#FFFCF1", "#FBEBC8"], ink: "#3B2010", bd: "#E2C386", mc: "#C87A1C", r: 10, notes: ["#FFE59A", "#F9CFA6", "#DCE5BC", "#F6C2B0", "#CFE0DF", "#F1DDB6"], shape: "rounded", pin: "tape", fab: "50% 50% 50% 12px", btn: "10px"},
    fx: {draw: pour, spawn: (W, H, d, n) => fxFall(W, H, n(26), "bhdrop", d ? ["#D18A20", "#E09A2C"] : ["#EFA62C", "#F4B740"], {smin: 7, smax: 15, vmin: 2.6, vmax: 5, sway: .1, rock: 0, spread: 110}).map(p => Object.assign(p, {rot: 0, vr: 0, rock: 0}))
      .concat(fxBurst(W, H, n(13), "bhcell", d ? ["#D18A20", "#B4701C", "#CBAF6E"] : ["#EFA62C", "#D9861F", "#F3CE6A"], [[.16, 1.03], [.62, 1.03], [.9, 1.03]], {smin: 13, smax: 23, bounce: true}).map(p => Object.assign(p, {term: 7, vr: fxR(-.07, .07)})),
        Array.from({length: n(8)}, (_, i) => { const l = i % 3 !== 1; return {shape: "bhworker", c: d ? "#D9952F" : "#EFA62C", x: l ? -30 : W + 30, y: H * fxR(.2, .84), vx: (l ? 1 : -1) * (W * fxR(.0032, .005) + 1), vy: fxR(-.6, .3), g: 0, size: fxR(17, 28), rot: 0, vr: 0, face: true, sway: 1.1, swf: fxR(.07, .12), rock: 0, life: 300, delay: 6 + Math.floor(fxR(0, 90))}; }))},
    tag: "The inside of a wild hive: honeycomb in rings round a knot hole that looks out on a meadow with poppies, daisies, a stream and a white farmhouse, cells of honey, pollen and wax lids, two curled-up grubs, one cell fitted out as a tiny library, worker bees with three of them dancing, and honey pooled along the bottom; by night the hive is navy blue and the library lamp is on"
  });
})();
