/* Model Railway (Hobbies) */
(() => {
  const lg = (a, b) => `linear-gradient(180deg,${a},${b})`, lg2 = (a, b) => `linear-gradient(135deg,${a},${b})`;
  const circ = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  Object.assign(FX_SHAPES, {
    // a little engine, a puff of smoke, a signal arm on its post
    rwengine: {d: "M-11 4.6V-8.4H-3.6V-3.2H4.4V-7.8H3.4V-9.8H8.6V-7.8H7.6V-3.2Q11 -3 11 0.8V4.6ZM-12.4 -10.6H-2.4V-8.4H-12.4Z" + circ(-7.4, 5.4, 3.8) + circ(0.8, 5.8, 3.2) + circ(7.6, 5.8, 3.2), detail: "M-9.4 -6.6H-5.6V-3.4H-9.4Z" + circ(-7.4, 5.4, 1.4) + circ(0.8, 5.8, 1.2) + circ(7.6, 5.8, 1.2), dfill: true},
    rwpuff: {d: "M-7 6.4A4.6 4.6 0 0 1 -8.4 -2.4A5.2 5.2 0 0 1 -2.6 -7.6A5.6 5.6 0 0 1 6.6 -5.4A5 5 0 0 1 8.4 4.2Q7 6.4 4.6 6.4Z", detail: "M-4.6 -1.4Q-4 -4.6 -0.8 -4.8", dstroke: true},
    rwsignal: {d: "M-4.6 11V-9.4L-3.2 -11.6L-1.8 -9.4V11ZM-1 -8.6L10.4 -12L11.6 -8L0.2 -4.6Z", detail: "M6 -10.7L8 -11.3L9.2 -7.3L7.2 -6.7Z", dfill: true}
  });

  MAJ_THEMES.push({
    skin: {id: "railway", name: "Model Railway", group: "hobby", desc: "A model railway fills a cozy attic: a snowy mountain with a tunnel, a viaduct, a small village and a shiny green steam engine.",
      light: ["#FBF5E8", "rgba(26,122,84,.10)", "#FFFFFF", "#24302E", "#5C655F", "#E8DCC2", "#F3EBD8", "#FDFAF2", "#18794F", "#E9AE3A", "#FFFFFF", "#A6322A", "#1C6B49", "#DDF2E2", "#FFE09A"],
      dark: ["#171432", "rgba(255,206,110,.08)", "#211C44", "#F6F0FA", "#B9B0D4", "#352E60", "#2A2452", "#1C183C", "#FFC861", "#FFDB95", "#241A3C", "#7A4A2C", "#120F2A", "#E4DAF4", "#6A4A24"],
      glow: ["linear-gradient(180deg,#FBEBCB,#F1D6A6 48%,#A8DC7E)", "linear-gradient(180deg,#231C49,#38306E 50%,#1F5A5C)"],
      spine: [lg("#1F8F62", "#136A48"), lg("#2C2354", "#120F2A")], btn: [lg2("#18794F", "#2E9C72"), lg2("#FFC861", "#FF9A5C")]},
    kit: {motif: "rwengine", card: ["#FFFFFF", "#F6EEDB"], ink: "#24302E", bd: "#E6D6B4", mc: "#C8382F", r: 12, notes: ["#FFF1C4", "#D6F0DA", "#FFD8CC", "#D3E8F6", "#E9DCF6"], shape: "folded", pin: "pin", fab: "16px", btn: "12px"},
    fx: {spawn: (W, H, d, n) => fxBurst(W, H, n(16), "rwengine", d ? ["#5FD8A2", "#FF7A66", "#FFD36A", "#7FB4F4"] : ["#1F8F62", "#CF3F35", "#F0A92E", "#3F78B8"], [[0.12, 1.03], [0.5, 1.05], [0.88, 1.03]], {smin: 15, smax: 21}).map(p => Object.assign(p, {vr: fxR(-0.05, 0.05)}))
      .concat(fxRise(W, H, n(26), "rwpuff", d ? ["#CFC8EE", "#FFFFFF", "#A9A0DA"] : ["#FFFFFF", "#E7EDF3", "#D3DEE8"], {smin: 12, smax: 24, vmin: 1.4, vmax: 2.8, sway: 0.8, life: 240}),
        fxBurst(W, H, n(10), "rwsignal", d ? ["#FF7A66", "#FFD36A"] : ["#E2483A", "#F0A92E"], [[0.3, 1.02], [0.7, 1.02]], {smin: 12, smax: 16}),
        fxTw(W, H, n(22), "sparkle", d ? ["#FFE3A8", "#FFFFFF", "#8FF0C0"] : ["#F2B53A", "#1F8F62", "#FFFFFF"], {smin: 3, smax: 7, glow: d ? 10 : 4}))},
    tag: "A model railway in a pale blue attic: a snow-capped mountain with a tunnel, a red train on a white viaduct, a small village, a station with a clock tower, a gray cat asleep on a round window's sill and a big green steam engine pulling a red and white coach"
  });
})();
