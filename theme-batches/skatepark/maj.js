/* Skate Park (Hobbies) */
(() => {
  const lg = (a, b) => `linear-gradient(180deg,${a},${b})`, lg2 = (a, b) => `linear-gradient(135deg,${a},${b})`;
  const circ = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  Object.assign(FX_SHAPES, {
    // a board, a wheel, a dab of paint from the roller
    skboard: {d: "M-12.4 -4.4Q-9.6 -1.4 -7 -1.4H7Q9.6 -1.4 12.4 -4.4L13 -2.8Q10.4 1.2 7 1.2H-7Q-10.4 1.2 -13 -2.8Z" + circ(-6, 3.8, 2.7) + circ(6, 3.8, 2.7), detail: circ(-6, 3.8, 1) + circ(6, 3.8, 1), dfill: true},
    skwheel: {d: circ(0, 0, 8.4), detail: circ(0, 0, 3.6) + "M-0.6 -8.2H0.9V-5.4H-0.6Z", dfill: true},
    skpaint: {d: "M-10.6 -3.8L-4 -5L3 -4.2L11.4 -5.4L9 -2.8L10.8 -0.6L7.6 1.2L9.4 3.6L1.8 3L-3.6 4.6L-9 3.4L-7.4 0.8L-11 -0.8Z", detail: "M-6 -1.6L4 -1.8", dstroke: true}
  });

  MAJ_THEMES.push({
    skin: {id: "skatepark", name: "Skate Park", group: "hobby", desc: "A half-painted concrete bowl by the sea, late in the afternoon, with a handful of kids who won't go home until the lights come on.",
      light: ["#F6EEDD", "rgba(31,110,118,.10)", "#FFFCF4", "#2B2A3C", "#625E68", "#E2D3B6", "#EFE3CB", "#FBF5E8", "#1F6E76", "#E6AE45", "#FFFCF4", "#B5492F", "#1F5F67", "#F4E8CF", "#F3D48C"],
      dark: ["#0F2229", "rgba(230,174,69,.07)", "#17313A", "#F1E9D6", "#A9B8B2", "#2B4A51", "#203F47", "#132A32", "#E6AE45", "#EFC474", "#1B2126", "#7D4A34", "#0B1B21", "#DDE3D2", "#6E5626"],
      glow: ["linear-gradient(180deg,#B4D0B6,#F1D3A3 55%,#E8D6B6)", "linear-gradient(180deg,#0B1E26,#2C5150 55%,#23434A)"],
      spine: [lg("#27737B", "#1A545C"), lg("#14353D", "#0B1B21")], btn: [lg2("#1F6E76", "#2A7F85"), lg2("#E6AE45", "#DB8A45")]},
    kit: {motif: "skboard", card: ["#FFFCF4", "#F3E9D3"], ink: "#2B2A3C", bd: "#DCCBAE", mc: "#DB6749", r: 9, notes: ["#F6E1A8", "#CBE0D6", "#F2C9B4", "#E9DDC4", "#DDD0E4"], shape: "folded", pin: "pin", fab: "14px", btn: "9px"},
    fx: {spawn: (W, H, d, n) => fxBurst(W, H, n(15), "skboard", d ? ["#C9573B", "#E6AE45", "#3F908F", "#EADDBD"] : ["#DB6749", "#E6AE45", "#2F8C90", "#2B2A3C"], [[0.16, 1.03], [0.55, 1.05], [0.9, 1.03]], {smin: 14, smax: 21})
      .concat(fxBurst(W, H, n(22), "skpaint", d ? ["#C9573B", "#E6AE45", "#EADDBD"] : ["#DB6749", "#E6AE45", "#2F8C90"], [[0.3, 1.02], [0.72, 1.02]], {smin: 8, smax: 19}),
        fxBurst(W, H, n(12), "skwheel", d ? ["#EADDBD", "#E6AE45"] : ["#F4E8CF", "#E6AE45", "#DB6749"], [[0.08, 1.02], [0.6, 1.02]], {smin: 7, smax: 11}))},
    tag: "A skate park by the sea: a concrete bowl with a half-finished mural, a plywood halfpipe, a lemonade stand with a big lemon on its roof, and kids riding: one carving the wall on a skateboard, one leaning a wheelchair through a turn"
  });
})();
