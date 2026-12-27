/* New Theme Ideas, batch beehive (Scenes) */
(() => {
  const lg = (a, b) => `linear-gradient(180deg,${a},${b})`, lg2 = (a, b) => `linear-gradient(135deg,${a},${b})`;
  const hex = (r, flip) => { const p = [0, 1, 2, 3, 4, 5].map(i => { const a = i * Math.PI / 3; return (r * Math.cos(a)).toFixed(2) + " " + (r * Math.sin(a)).toFixed(2); }); return "M" + (flip ? p.reverse() : p).join("L") + "Z"; };
  const fillP = (g, col, d) => { g.fillStyle = col; g.fill(new Path2D(d)); }, line = (g, col, w, d) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = "round"; g.stroke(new Path2D(d)); };
  const DROP = "M0 -11C2.2 -5.6 6.6 -1 6.6 4.2A6.6 6.6 0 0 1 -6.6 4.2C-6.6 -1 -2.2 -5.6 0 -11Z";
  // the scene's worker bee from the side, in half units: [path, color, line width], painted in order
  const BEE = [["M22-32c4-8 7-39 6-59s-8-48-16-62-22-20-31-20-19 8-21 21 3 38 10 57 22 43 30 54 17 18 22 9z","rgba(205,230,246,0.9)",0],["M40 28l12 14-4 12m-22-22l4 18-8 12m-14-32l-10 16-2 16","#2B1A15",4],["M0-36c-7-13-26-14-40-14s-32 3-46 12-33 32-36 44 9 20 20 26 29 12 46 12 47-1 56-14 7-53 0-66z","#FFC02E",0],["M0 6c-9-2-32 14-52 14s-62-16-70-14 9 20 20 26 29 12 46 12 47-8 56-14 9-22 0-24z","#E2921A",0],["M-30-45q-20 0-40 6","#FFE08A",6],["M-26-47q14 47-2 86l-18 4q16-43 4-93zm-32-1q16 48-2 92l-16-4q16-40 3-84zm-29 10q15 38-2 75l-12-4q15-29 3-63zm-22 21q9 25 1 45-15-10-15-22 4-13 14-23z","#43291C",0],["M65-4c0 3-6 5-7 8s4 8 3 10-8 3-10 6 0 8-2 10-8-1-10 1-4 7-7 8-6-4-10-3-6 5-9 5-5-6-8-7-8 3-10 1-2-7-5-9-8-1-10-3 2-8 0-11-7-4-8-7 5-6 5-9-5-7-5-9 7-4 8-7-1-8 0-11 8-1 10-3 2-8 5-9 7 2 10 1 5-7 8-7 6 5 9 5 8-4 10-3 4 7 7 8 8 0 10 1 0 8 2 10 8 3 10 6-3 7-3 10 7 5 7 8z","#F2AE38",0],["M-22 10c2-2 17 7 26 8s19 1 28-2 23-16 26-14-2 19-8 26-20 13-30 14-23-5-30-10-14-20-12-22z","#CE8420",0],["M-12-28c0-3 12-13 20-14s24 5 28 8-1 10-6 12-15-1-22-2-20-1-20-4z","#FFD98C",0],["M34 32l10 14-6 14 6 4m-26-28l0 18-10 12 4 6m-10-40l-18 14-6 20-8 6","#43291C",5],["M-28 48c3-4 13-4 16-2s5 9 4 14-4 13-8 14-12-2-14-6-1-16 2-20z","#F58B24",0],["M-29 60c3-1 18 0 20 2s-3 11-7 12-12-4-14-6-3-7 1-8z","#D66C10",0],["M72-22l16-22 18 4m-40 16l10-26 18-6","#43291C",4.2],["M50-24c3-7 14-7 20-6s13 8 16 14 5 17 4 24-7 17-12 20-11 1-16-2-10-8-12-16-3-27 0-34z","#7D4A22",0],["M74-27c1-3 9 5 12 11s5 17 4 24-9 17-12 20-9 3-8-1 11-14 12-23-9-27-8-31z","#F2AE38",0],["M55-3a11 16 0 1 1 22 0 11 16 0 1 1-22 0z","#2B1A15",0],["M59-10a3 5 0 1 1 6 0 3 5 0 1 1-6 0z","#FFFFFF",0],["M48-30c3-1 9 4 10 8s-4 11-4 16 4 11 3 16-2 15-5 16-8-3-10-10-3-24-2-32 5-13 8-14z","#F2AE38",0],["M12-30c0-5-24-16-39-24s-36-25-48-28-20 6-21 13 7 19 18 27 34 17 49 19 40-1 41-7z","rgba(205,230,246,0.9)",0],["M18-29c5-7-2-32-9-51s-22-49-34-63-25-18-34-18-23 7-24 18 8 35 19 52 31 41 44 51 33 17 38 11z","rgba(255,255,255,.9)",0],["M9-44q-24-56-72-99m45 53l-36-4","#9CC3DC",2.6]].map(([d, c, w]) => ({d, c, w}));
  Object.assign(FX_SHAPES, {
    // one cell of comb, part full
    bhcell: {d: hex(11.4) + hex(8.4, 1), paint: (g, col, dark) => {
      fillP(g, dark ? "#1A2354" : "#C97F12", hex(9.6)); fillP(g, col, "M-8.9 .8H8.9L4.8 8.4H-4.8Z"); line(g, "#FFE9A2", 1.3, "M-8.2 .9H8.2");
      g.fillStyle = dark ? "#8D9CDB" : "#FFF3C9"; g.fill(new Path2D(hex(11.4) + hex(8.6, 1))); g.strokeStyle = dark ? "#2B3873" : "#D9920F"; g.lineWidth = 1; g.lineJoin = "round"; g.stroke(new Path2D(hex(11.4))); g.lineWidth = .7; g.stroke(new Path2D(hex(8.6))); }},
    // a drop of honey
    bhdrop: {d: DROP, paint: (g, col, dark) => { fillP(g, dark ? "#A8691A" : "#D9850C", DROP); fillP(g, col, "M-.6 -8.4C1 -4.4 4.9 -.6 4.9 3.7A5.2 5.2 0 0 1 -5.5 3.7C-5.5 -.6 -2 -4.4 -.6 -8.4Z"); line(g, "#FFF0B8", 1.4, "M-3.3 2.6Q-3.4 4.6 -2.2 6"); }},
    // a worker on her way home, pollen on her back legs
    bhworker: {d: "M-15 1Q-8 -8 0 -6Q8 -8 12 0Q8 7 0 5Q-9 8 -15 1Z", paint: (g, col, dark) => { g.save(); g.scale(.125, .125); BEE.forEach(p => { const P = p.p || (p.p = new Path2D(p.d)); if (p.w) { g.strokeStyle = p.c; g.lineWidth = p.w; g.lineCap = g.lineJoin = "round"; g.stroke(P); } else { g.fillStyle = p.c; g.fill(P); } }); g.restore(); }}
  });

  /* Honey comes over the top edge of the page, runs down in a few thick runs of different lengths, and thins out again */
  const ease = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
  // [place across the page, width, length, start]: uneven on purpose, with a bare stretch right of the middle
  const RUNS = [[.035, 26, .5, 6], [.115, 15, .23, 0], [.2, 34, .82, 10], [.29, 13, .3, 20], [.385, 21, .5, 3], [.45, 12, .18, 14], [.7, 17, .28, 8], [.79, 38, 1, 14], [.87, 14, .4, 2], [.965, 28, .62, 11]];
  const pour = (g, f, W, H, dk) => {
    const away = 1 - ease((f - 168) / 84); if (away <= 0) return;
    const k = Math.min(1, Math.max(.62, W / 1200)), L = H * .24, lip = 15 * k * ease(f / 22) * away, col = dk ? "#E3A334" : "#FFBE28", low = dk ? "#A86D1B" : "#E5960F";
    const runs = RUNS.filter((_, i) => W > 700 || i % 3 !== 1).map(([x, w, l, d]) => ({x: x * W, w: w * k, y: lip + L * l * ease((f - d) / 120) * away * (1 + .02 * Math.sin(f * .08 + x * 40))}));
    const shape = (dx, dw) => { g.beginPath(); g.moveTo(-10, -10); g.lineTo(-10, lip);
      runs.forEach(r => { const a = r.w * .5 - dw, x = r.x + dx, y = Math.max(lip + 2, r.y), n = a * .72, m = lip + (y - lip) * .55, b = Math.min(a, (y - lip) * .5); g.quadraticCurveTo(x - a * 2.2, lip + 1, x - a, lip + b * .6); g.quadraticCurveTo(x - n, m, x - a * .96, y - b); g.bezierCurveTo(x - a * 1.04, y + b * .5, x + a * 1.04, y + b * .5, x + a * .96, y - b); g.quadraticCurveTo(x + n, m, x + a, lip + b * .6); g.quadraticCurveTo(x + a * 1.2, lip + 1, x + a * 2.4, lip); });
      g.lineTo(W + 10, lip); g.lineTo(W + 10, -10); g.closePath(); };
    g.save(); g.globalAlpha = Math.min(1, away * 1.6); g.fillStyle = low; shape(0, 0); g.fill(); g.fillStyle = col; shape(-2.2 * k, 2.4 * k); g.fill();
    g.strokeStyle = dk ? "#FFE4A0" : "#FFF0B8"; g.lineCap = "round"; g.lineWidth = 2.4 * k; runs.forEach((r, i) => { if (i % 3 === 2 || r.y - lip < 34 * k) return; const x = r.x - r.w * .22, y = r.y - r.w * .5; g.beginPath(); g.moveTo(x, y - Math.min(34 * k, (r.y - lip) * .4)); g.quadraticCurveTo(x + 1.5, y - 8 * k, x - .5, y); g.stroke(); });
    g.restore();
  };

  MAJ_THEMES.push({
    skin: {id: "beehive", name: "Honey Hive", group: "newscenes", desc: "Inside a wild hive: honeycomb all round, honey on the floor, and a knot hole that looks out on a poppy meadow.",
      light: ["#FFF9E8", "rgba(229,150,15,.12)", "#FFFFFF", "#22294A", "#586084", "#F2DC97", "#FFF0BC", "#FFFDF6", "#1C68AE", "#E5960F", "#FFFFFF", "#154A7E", "#163F70", "#FFF0C4", "#FFE27A"],
      dark: ["#0F1536", "rgba(255,192,67,.07)", "#1B2351", "#EEF2FF", "#B0BAE2", "#333F7C", "#26306A", "#141B44", "#FFC043", "#7FB9F0", "#1B1F3D", "#3A5AA8", "#161F56", "#FFE3A3", "#6E5214"],
      glow: [lg("#BDE2F7", "#FFF3C6 48%,#FFC83E"), lg("#141C46", "#26326C 54%,#B87D26")],
      spine: [lg("#17467A", "#102D57"), lg("#161E4C", "#0A0F2B")], btn: [lg2("#1C68AE", "#2374BD"), lg2("#FFCB55", "#F0A82C")]},
    kit: {motif: "bhcell", card: ["#FFFFFF", "#FFF3C9"], ink: "#22294A", bd: "#F0CC62", mc: "#E5960F", r: 10, notes: ["#FFE27A", "#BEE1F7", "#FFCDB8", "#CDEBB9", "#FFF3C9", "#D8DEFB"], shape: "rounded", pin: "tape", fab: "50% 50% 50% 12px", btn: "10px"},
    fx: {draw: pour, spawn: (W, H, d, n) => fxFall(W, H, n(26), "bhdrop", d ? ["#F0B03C", "#FFC653"] : ["#FFBE28", "#FFCB45"], {smin: 7, smax: 15, vmin: 2.6, vmax: 5, sway: .1, rock: 0, spread: 110}).map(p => Object.assign(p, {rot: 0, vr: 0, rock: 0}))
      .concat(fxBurst(W, H, n(13), "bhcell", d ? ["#F0B03C", "#E3A334"] : ["#FFBE28", "#F7AE1B"], [[.16, 1.03], [.62, 1.03], [.9, 1.03]], {smin: 13, smax: 23, bounce: true}).map(p => Object.assign(p, {term: 7, vr: fxR(-.07, .07)})),
        Array.from({length: n(8)}, (_, i) => { const l = i % 3 !== 1; return {shape: "bhworker", c: "#FFC02E", x: l ? -30 : W + 30, y: H * fxR(.2, .84), vx: (l ? 1 : -1) * (W * fxR(.0032, .005) + 1), vy: fxR(-.6, .3), g: 0, size: fxR(17, 28), rot: 0, vr: 0, face: true, sway: 1.1, swf: fxR(.07, .12), rock: 0, life: 300, delay: 6 + Math.floor(fxR(0, 90))}; }))},
    tag: "The inside of a wild hive: honeycomb in rings round a knot hole that looks out on a meadow with poppies, daisies, a stream and a white farmhouse, cells of honey, pollen and wax lids, two curled-up grubs, one cell fitted out as a tiny library, worker bees with three of them dancing, and honey pooled along the bottom; by night the hive is navy blue and the library lamp is on"
  });
})();
