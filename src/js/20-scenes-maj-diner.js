/* ===== module: 20-scenes-maj-diner.js ===== */
/* New Theme Ideas, batch diner (Cozy Spots) */
(() => {
  const lg = (a, b) => `linear-gradient(180deg,${a},${b})`, lg2 = (a, b) => `linear-gradient(135deg,${a},${b})`;
  Object.assign(FX_SHAPES, {
    dnnote: {d: "M-6 5a4 3 -20 1 1 8 0a4 3 -20 1 1 -8 0ZM0.6 4V-10H2.2V4ZM2.2 -10Q9 -6.4 7 0.6Q6.4 -3.8 2.2 -5.4Z"},
    dncherry: {d: "M-7.8 4.6a4.4 4.4 0 1 1 8.8 0a4.4 4.4 0 1 1 -8.8 0ZM0.6 6.2a4 4 0 1 1 8 0a4 4 0 1 1 -8 0Z", detail: "M-3.4 0.4Q-2 -6 3 -9.4M4.6 2.4Q4.8 -4 3 -9.4M3 -9.4Q7 -11 8.6 -8", dstroke: true},
    dnstar: {d: "M0 -11L1.6 -1.6L11 0L1.6 1.6L0 11L-1.6 1.6L-11 0L-1.6 -1.6ZM-6 -6L0 -0.9L6 -6L0.9 0L6 6L0 0.9L-6 6L-0.9 0Z"}
  });

  MAJ_THEMES.push({
    skin: {id: "diner", name: "Rock 'n' Roll Diner", group: "newscenes", desc: "A 1950s diner with a glowing jukebox, teal stools and milkshakes on a checkerboard floor.",
      light: ["#F2FAF7", "rgba(214,63,122,.09)", "#FFFFFF", "#2A1E24", "#5E5860", "#D6E8E2", "#E6F2EE", "#FAFDFC", "#D63F7A", "#F07AA6", "#FFFFFF", "#8E2350", "#2A2A32", "#CDEDE4", "#FFE08A"],
      dark: ["#121A1E", "rgba(255,95,160,.08)", "#1A2428", "#F6F0F3", "#B6B0BA", "#2C3A3E", "#223034", "#162024", "#FF6FA8", "#FF9AC4", "#1A0E18", "#8A3A5A", "#0E1418", "#D6ECE8", "#6A4A22"],
      glow: ["linear-gradient(180deg,#F7EEDF,#F5A8C4 55%,#6ACFC9)", "linear-gradient(180deg,#14152A,#3E2034 55%,#1C5654)"],
      spine: [lg("#D63F7A", "#A82A5E"), lg("#3A1A2C", "#1A0E18")], btn: [lg2("#D63F7A", "#FF5F8A"), lg2("#FF6FA8", "#5FD8E6")]},
    kit: {motif: "dncherry", card: ["#FFFFFF", "#EAF7F3"], ink: "#2A1E24", bd: "#CFE4DE", mc: "#D63F7A", r: 14, notes: ["#FFD6E2", "#CDEDE4", "#FFF1B8", "#D6E6FF", "#FFE0C8", "#EBD9FF"], shape: "folded", pin: "pin", fab: "18px", btn: "14px"},
    fx: {spawn: (W, H, d, n) => fxBurst(W, H, n(22), "dnnote", d ? ["#FF6FA8", "#5FD8E6", "#FFD84A", "#B47AFF"] : ["#D63F7A", "#2FB8C8", "#F2B81E", "#8A5AE0"], [[0.15, 1.02], [0.5, 1.04], [0.85, 1.02]], {smin: 12, smax: 18}).map(p => Object.assign(p, {vr: fxR(-0.08, 0.08)}))
      .concat(fxBurst(W, H, n(14), "dncherry", d ? ["#C8203A", "#E04A60"] : ["#E0203A", "#F2405A"], [[0.3, 1.02], [0.7, 1.02]], {smin: 11, smax: 15}),
        fxFall(W, H, n(26), "confetti", d ? ["#FF6FA8", "#5FD8E6", "#FFD84A", "#FFFFFF"] : ["#FF5F8A", "#3FC8D8", "#FFD35C", "#2A2A32"], {sway: 1.6, flip: true, smin: 6, smax: 10, vmin: 1.2, vmax: 2.4}),
        fxTw(W, H, n(24), "dnstar", d ? ["#FFD84A", "#FFFFFF", "#FF9AC4"] : ["#F2B81E", "#FF5F8A", "#2FB8C8"], {smin: 5, smax: 10, glow: d ? 10 : 3}))},
    tag: "A 1950s diner: teal vinyl stools at a white chrome-trimmed counter below pink walls, a glowing jukebox, a starburst clock, walls of memorabilia and milkshakes on a checkerboard floor"
  });
})();
/* end of module 20-scenes-maj-diner.js */


