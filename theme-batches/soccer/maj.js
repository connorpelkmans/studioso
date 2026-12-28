/* Match Day, batch soccer (Hobbies) */
(() => {
  const lg = (a, b) => `linear-gradient(180deg,${a},${b})`, lg2 = (a, b) => `linear-gradient(135deg,${a},${b})`;
  // a soccer ball with its real panels, a pennant off the bunting, and slips of paper
  const BP = "M-1.5-6.5L-0.5-5.3L0.5-3.9L-0.6-2.5L-1.7-0.9L-3.5-1.3L-5.1-1.6L-5.2-3.4L-5-5.1L-3.3-5.9ZM0.3 7.6L-1 6.6L-2.2 5.4L-1.2 4.1L-0.2 2.6L1.6 2.9L3.4 3.1L3.7 4.7L3.8 6.2L2.1 7ZM8.2 0.1L7.1 0.1L5.7 0L5-1.7L4.2-3.5L5.1-4.6L5.8-5.5L7.2-4.5L8.2-3.3L8.4-1.6ZM-3.9 8.5L-4 8.5L-4.1 8.4L-2.5 8.9L-0.7 9.1L0.6 9.3L1.8 9.2L0.9 9.4L-0.1 9.4L-2.1 9.2ZM-6.7-6.6L-6-7.3L-5.3-7.8L-6.2-6.9L-6.9-5.7L-8-4.4L-8.9-2.9L-8.9-3.1L-8.8-3.4L-7.9-5.1ZM4.1-8.4L4-8.4L3.7-8.1L1.9-8.5L0.1-8.6L-0.9-9.1L-1.8-9.2L-0.6-9.4L0.7-9.4L2.5-9.1ZM-8.6 3.6L-9 2.1L-8.9 0.5L-8.2 0.9L-7.1 1.2L-6.5 3L-5.6 4.7L-6.2 5.6L-6.6 6.2L-7.8 5ZM7.2 6L6.3 7L5.3 7.8L5.9 7.2L6.3 6.2L7.5 4.8L8.5 3.2L8.8 3.1L8.9 2.9L8.3 4.5Z", BS = "M-1.7-0.9L-1 0.8L-0.2 2.6M0.5-3.9L2.4-3.8L4.2-3.5M-5-5.1L-6.1-5.5L-6.9-5.7M-1.5-6.5L-0.8-7.7L0.1-8.6M-5.1-1.6L-6.2-0.2L-7.1 1.2M3.4 3.1L4.6 1.6L5.7 0M0.3 7.6L-0.2 8.5L-0.7 9.1M-2.2 5.4L-4 5.1L-5.6 4.7M3.8 6.2L5.1 6.3L6.3 6.2M8.2-3.3L8.6-3.5M5.8-5.5L4.9-6.9L3.7-8.1M8.2 0.1L8.5 1.7L8.5 3.2M-4.1 8.4L-5.5 7.5L-6.6 6.2M-3.6-8.7L-1.8-9.2M-8.9-2.9L-9.1-1.2L-8.9 0.5";
  const PENN = "M-7.6 -8.6L7.8 -9.4L1 10Z", SLIP = "M-9 -3.4L9.2 -4L9 3.2L-9.4 3.8Z";
  const paths = {}, P = d => paths[d] || (paths[d] = new Path2D(d));
  Object.assign(FX_SHAPES, {
    socball: {d: "M-10 0a10 10 0 1 0 20 0a10 10 0 1 0-20 0ZM-9 0a9 9 0 1 1 18 0a9 9 0 1 1-18 0ZM-1.5-6.1L0.5-3.7L-1.6-0.9L-4.8-1.5L-4.8-4.8ZM0.3 7.2L-2.1 5.1L-0.2 2.4L3.3 2.9L3.6 5.8ZM7.7 0.1L5.4 0L4-3.3L5.5-5.2L7.8-3.1ZM-3.7 8.1L-3.9 8L-0.7 8.6L1.7 8.7L-0.1 8.9ZM-6.3-6.3L-5-7.4L-6.5-5.4L-8.4-2.7L-8.3-3.2ZM3.9-8L3.5-7.6L0.1-8.1L-1.7-8.7L0.7-8.9ZM-8.2 3.5L-8.5 0.5L-6.7 1.1L-5.3 4.4L-6.2 5.9ZM6.9 5.7L5 7.4L5.9 5.9L8 3.1L8.5 2.8Z", flat: true, paint: (g, c) => { g.fillStyle = "#22304A"; g.beginPath(); g.arc(0, 0, 10.6, 0, 6.3); g.fill(); g.fillStyle = "#FFFFFF"; g.beginPath(); g.arc(0, 0, 9.4, 0, 6.3); g.fill();
      g.lineWidth = 0.7; g.strokeStyle = "#AFC0CE"; g.stroke(P(BS)); g.fillStyle = c; g.fill(P(BP)); }},
    socpenn: {d: PENN, flat: true, paint: (g, c) => { g.fillStyle = c; g.fill(P(PENN)); g.fillStyle = "rgba(20,30,70,.16)"; g.fill(P("M1.8 -9.2L7.8 -9.4L1 10Z")); g.fillStyle = "#FFFFFF"; g.fill(P("M-8.6 -10.2L8.8 -11L8.9 -8.2L-8.5 -7.4Z")); }},
    socslip: {d: SLIP, flat: true}
  });

  MAJ_THEMES.push({
    skin: {id: "soccer", name: "Match Day", group: "hobby", desc: "Saturday afternoon at a small-town soccer field, seen from the corner flag.",
      light: ["#F2F9EE", "rgba(59,134,73,.10)", "#FFFFFF", "#1C2A42", "#53627A", "#D0E2CE", "#E3F1DD", "#F8FCF6", "#C8303A", "#4A90D9", "#FFFFFF", "#9C2430", "#174527", "#F2FAEF", "#FFDF7A"],
      dark: ["#0F1B31", "rgba(143,200,120,.06)", "#16263F", "#EEF4FB", "#A9B9D0", "#2A3F5E", "#1C3049", "#111F36", "#F4736C", "#7FB2EC", "#230A10", "#8F2F3A", "#0B2A1C", "#E6F3E6", "#6A5420"],
      glow: ["linear-gradient(180deg,#8ECAF0,#E6F4F9 48%,#7BB752)", "linear-gradient(180deg,#0A142F,#1C365D 50%,#1E4D2B)"],
      spine: [lg("#1F5A34", "#174527"), lg("#123A26", "#0B2A1C")], btn: [lg2("#CF343D", "#B52A36"), lg2("#F4736C", "#E25F5B")]},
    kit: {motif: "socball", card: ["#FFFFFF", "#E6F2E1"], ink: "#1C2A42", bd: "#C6DBC3", mc: "#3B8649", r: 8, notes: ["#FFEFB3", "#FAD7D6", "#D6EEC6", "#D0E5F7", "#EDF4FA", "#DDE3F6"], shape: "rounded", pin: "pin", fab: "16px", btn: "8px"},
    fx: {spawn: (W, H, d, n) => fxBurst(W, H, n(12), "socball", d ? ["#22304A", "#C23A45", "#2C5EA0"] : ["#22304A", "#D5393F", "#2F6CB4"], [[0.2, 1.02], [0.5, 1.04], [0.82, 1.02]], {smin: 13, smax: 19}).map(p => Object.assign(p, {vr: fxR(-0.16, 0.16)}))
      .concat(fxBurst(W, H, n(12), "socpenn", d ? ["#C23A45", "#3B73BC", "#E3B24A"] : ["#D5393F", "#2F6CB4", "#F7C544"], [[0.32, 1.02], [0.68, 1.02]], {smin: 11, smax: 16}),
        fxFall(W, H, n(46), "socslip", d ? ["#DCE6F2", "#D34C52", "#5B92CF", "#E3B24A"] : ["#8FBDEB", "#D5393F", "#2F6CB4", "#F7C544", "#D5393F"], {sway: 1.8, flip: true, smin: 5, smax: 10, vmin: 1.3, vmax: 2.6}))},
    tag: "A small-town soccer field on match day, seen from the corner flag: a red-roofed grandstand full of fans, a snack stand, a blue scoreboard with hand-turned numbers, a goal with a muddy goalmouth, and a robin on an old match ball in the grass"
  });
})();
