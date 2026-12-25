/* Match Day, batch soccer (Hobbies) */
(() => {
  const lg = (a, b) => `linear-gradient(180deg,${a},${b})`, lg2 = (a, b) => `linear-gradient(135deg,${a},${b})`;
  // a soccer ball with its real panels, half an orange cut in quarters for halftime, and paper torn up by hand
  const BP = "M-1.5-6.5L-0.5-5.3L0.5-3.9L-0.6-2.5L-1.7-0.9L-3.5-1.3L-5.1-1.6L-5.2-3.4L-5-5.1L-3.3-5.9ZM0.3 7.6L-1 6.6L-2.2 5.4L-1.2 4.1L-0.2 2.6L1.6 2.9L3.4 3.1L3.7 4.7L3.8 6.2L2.1 7ZM8.2 0.1L7.1 0.1L5.7 0L5-1.7L4.2-3.5L5.1-4.6L5.8-5.5L7.2-4.5L8.2-3.3L8.4-1.6ZM-3.9 8.5L-4 8.5L-4.1 8.4L-2.5 8.9L-0.7 9.1L0.6 9.3L1.8 9.2L0.9 9.4L-0.1 9.4L-2.1 9.2ZM-6.7-6.6L-6-7.3L-5.3-7.8L-6.2-6.9L-6.9-5.7L-8-4.4L-8.9-2.9L-8.9-3.1L-8.8-3.4L-7.9-5.1ZM4.1-8.4L4-8.4L3.7-8.1L1.9-8.5L0.1-8.6L-0.9-9.1L-1.8-9.2L-0.6-9.4L0.7-9.4L2.5-9.1ZM-8.6 3.6L-9 2.1L-8.9 0.5L-8.2 0.9L-7.1 1.2L-6.5 3L-5.6 4.7L-6.2 5.6L-6.6 6.2L-7.8 5ZM7.2 6L6.3 7L5.3 7.8L5.9 7.2L6.3 6.2L7.5 4.8L8.5 3.2L8.8 3.1L8.9 2.9L8.3 4.5Z", BS = "M-1.7-0.9L-1 0.8L-0.2 2.6M0.5-3.9L2.4-3.8L4.2-3.5M-5-5.1L-6.1-5.5L-6.9-5.7M-1.5-6.5L-0.8-7.7L0.1-8.6M-5.1-1.6L-6.2-0.2L-7.1 1.2M3.4 3.1L4.6 1.6L5.7 0M0.3 7.6L-0.2 8.5L-0.7 9.1M-2.2 5.4L-4 5.1L-5.6 4.7M3.8 6.2L5.1 6.3L6.3 6.2M8.2-3.3L8.6-3.5M5.8-5.5L4.9-6.9L3.7-8.1M8.2 0.1L8.5 1.7L8.5 3.2M-4.1 8.4L-5.5 7.5L-6.6 6.2M-3.6-8.7L-1.8-9.2M-8.9-2.9L-9.1-1.2L-8.9 0.5";
  const RIND = "M-10.4 -3.6Q-9.6 6.8 0.4 7.6Q10 7 10.4 -3.4Q5.6 -5.2 0.2 -4.8Q-5.4 -5.2 -10.4 -3.6Z", SCRAP = "M-10 -3.4L-4.6 -4.2L-1.8 -3.2L3.4 -4.6L9.8 -3.2L8.8 -0.6L10.4 2.4L4.2 3.4L0.8 4.6L-4.4 3.2L-9.4 4L-8.4 0.8Z";
  const paths = {}, P = d => paths[d] || (paths[d] = new Path2D(d));
  Object.assign(FX_SHAPES, {
    socball: {d: "M-10 0a10 10 0 1 0 20 0a10 10 0 1 0-20 0ZM-9 0a9 9 0 1 1 18 0a9 9 0 1 1-18 0ZM-1.5-6.1L0.5-3.7L-1.6-0.9L-4.8-1.5L-4.8-4.8ZM0.3 7.2L-2.1 5.1L-0.2 2.4L3.3 2.9L3.6 5.8ZM7.7 0.1L5.4 0L4-3.3L5.5-5.2L7.8-3.1ZM-3.7 8.1L-3.9 8L-0.7 8.6L1.7 8.7L-0.1 8.9ZM-6.3-6.3L-5-7.4L-6.5-5.4L-8.4-2.7L-8.3-3.2ZM3.9-8L3.5-7.6L0.1-8.1L-1.7-8.7L0.7-8.9ZM-8.2 3.5L-8.5 0.5L-6.7 1.1L-5.3 4.4L-6.2 5.9ZM6.9 5.7L5 7.4L5.9 5.9L8 3.1L8.5 2.8Z", flat: true, paint: (g, c) => { g.fillStyle = "#20303C"; g.beginPath(); g.arc(0, 0, 10.6, 0, 6.3); g.fill(); g.fillStyle = "#FAF4E2"; g.beginPath(); g.arc(0, 0, 9.4, 0, 6.3); g.fill();
      g.lineWidth = 0.7; g.strokeStyle = "#B9B094"; g.stroke(P(BS)); g.fillStyle = c; g.fill(P(BP)); }},
    socorange: {d: RIND, flat: true, paint: (g, c) => { g.fillStyle = c; g.fill(P(RIND)); g.fillStyle = "#FBE9C4"; g.fill(P("M-9.2 -3.2Q-8 5 0.4 5.8Q8.4 5.2 9.2 -3Q5 -4.2 0.2 -3.8Q-5 -4.2 -9.2 -3.2Z")); g.fillStyle = "#F0A24A";
      g.fill(P("M-7.8 -2.4L-1.2 -2.8L-4 3Q-7 1.4 -7.8 -2.4ZM-0.4 -2.6L0.9 -2.6L3 3.9Q0.4 5 -2.7 3.8ZM1.8 -2.8L7.8 -2.2Q7 1.6 4 3.2Z")); }},
    socscrap: {d: SCRAP, flat: true}
  });

  MAJ_THEMES.push({
    skin: {id: "soccer", name: "Match Day", group: "hobby", desc: "Saturday afternoon at a small-town soccer field, seen from the corner flag.",
      light: ["#F5EFDD", "rgba(47,97,70,.10)", "#FFFDF5", "#20303C", "#56645F", "#DAD3BA", "#EBE5CF", "#FBF7E9", "#B8402A", "#D8683A", "#FFF8E8", "#8E2E1D", "#1D4231", "#EFE6CB", "#F0CE7E"],
      dark: ["#0E1D24", "rgba(227,169,63,.07)", "#152A31", "#F3EFDB", "#A9BDB2", "#29444A", "#1B343A", "#11242B", "#E3A93F", "#DB6D4C", "#1C1708", "#7A5520", "#0A171D", "#E8E1C8", "#5C481C"],
      glow: ["linear-gradient(180deg,#BFD3C4,#EFE3C2 45%,#7BA958)", "linear-gradient(180deg,#0C1824,#1C3A48 50%,#2C7A53)"],
      spine: [lg("#24503B", "#16352A"), lg("#10252C", "#0A171D")], btn: [lg2("#B8402A", "#9C3525"), lg2("#E3A93F", "#D08A2C")]},
    kit: {motif: "socball", card: ["#FFFDF5", "#EEE8D2"], ink: "#20303C", bd: "#D6CFB4", mc: "#2F6146", r: 8, notes: ["#F4E3B0", "#F0CDBB", "#CFDFC0", "#C9DCE2", "#F6EFD9", "#E6D3B4"], shape: "torn", pin: "pin", fab: "16px", btn: "8px"},
    fx: {spawn: (W, H, d, n) => fxBurst(W, H, n(12), "socball", d ? ["#20303C", "#A83E2C", "#2F5A70"] : ["#20303C", "#B8402A", "#2F6146"], [[0.2, 1.02], [0.5, 1.04], [0.82, 1.02]], {smin: 13, smax: 19}).map(p => Object.assign(p, {vr: fxR(-0.16, 0.16)}))
      .concat(fxBurst(W, H, n(10), "socorange", d ? ["#C9742A", "#D98A34"] : ["#D9772E", "#E08C38"], [[0.32, 1.02], [0.68, 1.02]], {smin: 11, smax: 16}),
        fxFall(W, H, n(46), "socscrap", d ? ["#EFE4C6", "#C2452F", "#4F86A0", "#E3A93F"] : ["#F3E7CB", "#C9472F", "#40708A", "#DDA23A", "#FFFDF5"], {sway: 1.8, flip: true, smin: 5, smax: 11, vmin: 1.3, vmax: 2.6}))},
    tag: "A small-town soccer field on match day, seen from the corner flag: a red-roofed grandstand full of fans, a snack stand, a blue scoreboard with hand-turned numbers, a goal with a muddy goalmouth, and a robin on an old match ball in the grass"
  });
})();
