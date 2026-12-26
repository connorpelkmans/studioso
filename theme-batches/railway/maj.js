/* Model Railway (Hobbies) */
(() => {
  const lg = (a, b) => `linear-gradient(180deg,${a},${b})`, lg2 = (a, b) => `linear-gradient(135deg,${a},${b})`;
  const circ = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  Object.assign(FX_SHAPES, {
    // a little engine, a drift of steam, a signal arm on its post, a spoked wheel
    rwengine: {d: "M-11 4.6V-8.4H-3.6V-3.2H4.4V-7.8H3.4V-9.8H8.6V-7.8H7.6V-3.2Q11 -3 11 0.8V4.6ZM-12.4 -10.6H-2.4V-8.4H-12.4Z" + circ(-7.4, 5.4, 3.8) + circ(0.8, 5.8, 3.2) + circ(7.6, 5.8, 3.2), detail: "M-9.4 -6.6H-5.6V-3.4H-9.4Z" + circ(-7.4, 5.4, 1.4) + circ(0.8, 5.8, 1.2) + circ(7.6, 5.8, 1.2), dfill: true},
    rwpuff: {d: "M-12 5.4Q-8.6 1.4 -7.4 -1.6Q-8 -7 -2.4 -7.2Q0.6 -11 5.6 -8.4Q11 -8 10.2 -2.6Q13 1.4 8.4 3.6Q5.6 6.6 1.6 4.6Q-4.6 8 -12 5.4Z", detail: "M-3.6 -3Q-2 -5.4 0.8 -4.6M4.4 1Q7 1 7.6 -1.2", dstroke: true},
    rwsignal: {d: "M-4.6 11V-9.4L-3.2 -11.6L-1.8 -9.4V11ZM-1 -8.6L10.4 -12L11.6 -8L0.2 -4.6Z", detail: "M6 -10.7L8 -11.3L9.2 -7.3L7.2 -6.7Z", dfill: true},
    rwwheel: {d: circ(0, 0, 9), detail: circ(0, 0, 2) + "M-0.7 -7H0.7V-2H-0.7ZM-0.7 2H0.7V7H-0.7ZM-7 -0.7H-2V0.7H-7ZM2 -0.7H7V0.7H2ZM-5.3 -4.3L-4.3 -5.3L-1 -2L-2 -1ZM5.3 4.3L4.3 5.3L1 2L2 1ZM5.3 -4.3L4.3 -5.3L1 -2L2 -1ZM-5.3 4.3L-4.3 5.3L-1 2L-2 1Z", dfill: true}
  });

  MAJ_THEMES.push({
    skin: {id: "railway", name: "Model Railway", group: "hobby", desc: "A model railway fills a pale blue attic: a small red train runs through a snowy mountain and over a white viaduct while big green engine 24 waits for its signal.",
      light: ["#EDF6FC", "rgba(20,118,79,.08)", "#FFFFFF", "#1E2C44", "#51607A", "#CDE0ED", "#DFEEF8", "#F6FBFE", "#14764F", "#DB6A26", "#FFFFFF", "#BE352F", "#125C43", "#E9F8F0", "#FFE48F"],
      dark: ["#0F1A3A", "rgba(111,221,170,.07)", "#18264E", "#EEF3FF", "#A9B8DC", "#2B3C70", "#203060", "#131F44", "#6FDDAA", "#FF9A86", "#0B1A2C", "#A5333B", "#0C1632", "#DCE6FB", "#5E5226"],
      glow: ["linear-gradient(180deg,#BFE0F2,#DDF0FA 48%,#A2DC7C)", "linear-gradient(180deg,#101D3F,#1C3270 50%,#16443D)"],
      spine: [lg("#146A4B", "#0C4935"), lg("#1A2B5C", "#0C1632")], btn: [lg2("#14764F", "#19815A"), lg2("#6FDDAA", "#3DB489")]},
    kit: {motif: "rwengine", card: ["#FFFFFF", "#E6F2FA"], ink: "#1E2C44", bd: "#BCD8E8", mc: "#E0443A", r: 12, notes: ["#FFF0B4", "#D2F0DE", "#FFD8D1", "#D0E7F7", "#E2DCF6"], shape: "folded", pin: "pin", fab: "16px", btn: "12px"},
    fx: {spawn: (W, H, d, n) => fxBurst(W, H, n(16), "rwengine", d ? ["#4FD39A", "#FF7A66", "#FFD36A", "#7FB4F4"] : ["#16825C", "#E0443A", "#F2B02E", "#3676C4"], [[0.12, 1.03], [0.5, 1.05], [0.88, 1.03]], {smin: 15, smax: 21}).map(p => Object.assign(p, {vr: fxR(-0.05, 0.05)}))
      .concat(fxRise(W, H, n(24), "rwpuff", d ? ["#A9B8E2", "#D3DEF6", "#8597C4"] : ["#FFFFFF", "#E4EEF7", "#CFE0EF"], {smin: 12, smax: 24, vmin: 1.4, vmax: 2.8, sway: 0.8, life: 240}),
        fxBurst(W, H, n(10), "rwsignal", d ? ["#FF7A66", "#FFD36A"] : ["#E0443A", "#F2B02E"], [[0.3, 1.02], [0.7, 1.02]], {smin: 12, smax: 16}),
        fxBurst(W, H, n(14), "rwwheel", d ? ["#FF7A66", "#D3DEF6"] : ["#E0443A", "#52617D"], [[0.2, 1.02], [0.62, 1.03], [0.94, 1.02]], {smin: 7, smax: 12}))},
    tag: "A model railway in a pale blue attic: a snow-capped mountain with a tunnel, a small red train on a white viaduct over a lake, a village, a station with a clock tower, a gray cat asleep on a round window's sill and a big green steam engine, number 24, pulling a red and white coach"
  });
})();
