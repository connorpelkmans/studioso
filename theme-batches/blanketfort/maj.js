/* Blanket Fort (New Scenes) */
(() => {
  const lg = (a, b) => `linear-gradient(180deg,${a},${b})`, lg2 = (a, b) => `linear-gradient(135deg,${a},${b})`;
  Object.assign(FX_SHAPES, {
    // a popped kernel, a wooden clothespin and a four-hole button
    bfpop: {d: "M-9 2C-11 -3 -7 -7.6 -3 -6.4C-1.6 -10.6 5 -10.4 5.8 -5.6C10.4 -6 11.8 0 8 2.6C9 7 3.6 9.8 .4 7C-3 10.4 -9.2 7.6 -9 2Z", detail: "M-3.4 -1.4C-1.4 -3.4 1.6 -2.6 1.8 -.2M3.2 2.6C2.6 4 1 4.6 -.4 4M-5.8 1.6C-5 2.8 -3.6 3 -2.8 2.4", dstroke: true},
    bfpeg: {d: "M-3.4 -10.6C-1.2 -10.4 -.4 -9 -.5 -7L-.7 -2L-.5 10.2L-3 10.8L-3.8 -1.8C-5 -5 -5 -9 -3.4 -10.6ZM3.4 -10.6C1.2 -10.4 .4 -9 .5 -7L.7 -2L.5 10.2L3 10.8L3.8 -1.8C5 -5 5 -9 3.4 -10.6Z", detail: "M-4.4 -2.6H4.4M-4.2 -.8H4.2", dstroke: true},
    bfbtn: {d: "M-8.4 0a8.4 8.4 0 1 0 16.8 0a8.4 8.4 0 1 0 -16.8 0ZM-3.9 -2.4a1.5 1.5 0 1 1 3 0a1.5 1.5 0 1 1 -3 0ZM.9 -2.4a1.5 1.5 0 1 1 3 0a1.5 1.5 0 1 1 -3 0ZM-3.9 2.4a1.5 1.5 0 1 1 3 0a1.5 1.5 0 1 1 -3 0ZM.9 2.4a1.5 1.5 0 1 1 3 0a1.5 1.5 0 1 1 -3 0Z"}
  });

  MAJ_THEMES.push({
    skin: {id: "blanketfort", name: "Blanket Fort", group: "newscenes", desc: "A living room fort: a patchwork quilt and a striped sheet over two chairs and a broom, lit up from inside.",
      light: ["#FAF4E9", "rgba(162,68,58,.09)", "#FFFDF8", "#3B2C2A", "#6E5A50", "#E7DAC4", "#F3E8D5", "#FDF9F1", "#A2443A", "#C75B4B", "#FFFFFF", "#7E322B", "#3F607D", "#E3EDF2", "#F3D48C"],
      dark: ["#1D1B1C", "rgba(237,182,90,.07)", "#282526", "#F4E8D2", "#C2B49C", "#3D3837", "#322E2E", "#231F20", "#EDB65A", "#D9824E", "#211A14", "#7A5630", "#16202F", "#E3D3B4", "#6B4A26"],
      glow: ["linear-gradient(180deg,#DD8872,#F5EAD3 55%,#E0AB45)", "linear-gradient(180deg,#22344D,#262220 55%,#735024)"],
      spine: [lg("#A2443A", "#7E322B"), lg("#22344D", "#141C2A")], btn: [lg2("#A2443A", "#B9543F"), lg2("#EDB65A", "#D9924E")]},
    kit: {motif: "bfbtn", card: ["#FFFDF8", "#F3E8D5"], ink: "#3B2C2A", bd: "#E2CFB0", mc: "#A2443A", r: 14, notes: ["#F6D5CB", "#F8E4B4", "#CFDFE8", "#F1E3CB", "#D7E3CC", "#EBC9A8"], shape: "folded", pin: "pin", fab: "18px", btn: "14px"},
    fx: {spawn: (W, H, d, n) => fxBurst(W, H, n(26), "bfpop", d ? ["#F2E2BE", "#E8CF9A", "#F7EBD2"] : ["#F3DFB0", "#EBCD8C", "#F7E9C8"], [[0.2, 1.03], [0.52, 1.05], [0.84, 1.02]], {smin: 10, smax: 17})
      .concat(fxBurst(W, H, n(9), "bfpeg", d ? ["#B07A48", "#C98F56"] : ["#CE8F52", "#B87A42"], [[0.34, 1.03], [0.68, 1.03]], {smin: 12, smax: 17}),
        fxFall(W, H, n(16), "bfbtn", d ? ["#C96A56", "#5F87A8", "#EDB65A", "#7F9E72"] : ["#C75B4B", "#3F607D", "#E0AB45", "#64895A"], {sway: 1.2, flip: true, smin: 7, smax: 11, vmin: 1.3, vmax: 2.5}))},
    tag: "A blanket fort in a living room: a patchwork quilt and a striped sheet over two chairs and a broom, string lights held with clothespins, a teddy bear on the cushions inside, popcorn on the rug, a calico cat asleep on the arm of the couch and a cardboard rocket"
  });
})();
