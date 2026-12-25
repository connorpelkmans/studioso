/* Vet Clinic (Fields) */
(() => {
  const lg = (a, b) => `linear-gradient(180deg,${a},${b})`, lg2 = (a, b) => `linear-gradient(135deg,${a},${b})`;
  Object.assign(FX_SHAPES, {
    vtpaw: {d: "M0.2 0.4C3.2 0.2 6.6 3.6 6 7C5.5 9.6 2.6 8.6 0 8.8C-2.6 9 -5.6 9.4 -6 6.8C-6.4 3.6 -2.8 0.6 0.2 0.4ZM-8.4 -3.2C-6.6 -3.8 -4.9 -1.8 -4.9 0.3C-4.9 2 -6.3 2.6 -7.6 1.9C-9.6 0.8 -10.2 -2.6 -8.4 -3.2ZM-3.4 -8.6C-1.5 -8.8 -0.6 -6.2 -0.8 -4C-1 -2.2 -2.6 -1.6 -3.8 -2.6C-5.6 -4.2 -5.3 -8.4 -3.4 -8.6ZM3.2 -8.8C5.1 -8.7 5.6 -5.2 4.3 -3.2C3.3 -1.7 1.4 -2 0.9 -3.8C0.3 -6 1.3 -8.9 3.2 -8.8ZM8.6 -3.6C10.3 -2.9 9.4 0.8 7.4 1.9C6 2.7 4.7 2 4.8 0.3C4.9 -1.8 6.9 -4.3 8.6 -3.6Z", flat: true},
    vtbone: {d: "M-5 -2.2C-4.6 -5 -8.4 -6.2 -9.4 -3.4C-11.6 -2.6 -11.4 0.6 -9.8 0.9C-11 3.4 -8.6 5.6 -6.4 4.2C-5.2 3.6 -5.2 2.8 -4.8 2.1L5 1.9C5.2 4.6 7.6 5.8 9.2 4.2C10.8 2.8 10 1 9.6 0.4C11.6 -0.8 11 -3.8 8.8 -4.2C6.8 -4.8 5.2 -3.6 5 -2Z", detail: "M-2.6 -0.6h.1M1 0.6h.1M4 -0.5h.1", dstroke: true},
    vtfeather: {d: "M1.4 -11C5.8 -7.4 6 0.2 2.4 6.2L1.8 4L0.8 7.6L0.6 11H-0.4L-0.3 7.8C-2 7 -4.4 4.6 -5 1.4L-3 1.8C-5.4 -3 -3.6 -8.6 1.4 -11Z", detail: "M1 -8.4Q-0.6 0 0.2 9M0.2 -2L3.4 -4.6M0 1.4L3 -0.6M-0.2 0L-3 -2.4", dstroke: true}
  });

  MAJ_THEMES.push({
    skin: {id: "vetmed", name: "Vet Clinic", group: "majors", desc: "A country vet's surgery with a big dog on the table and a pony at the half door.",
      light: ["#F6F0DC", "rgba(79,123,59,.1)", "#FFFCF2", "#33291F", "#6B5A46", "#E2D6B6", "#EFE7CD", "#FFFDF6", "#4F7B3B", "#8BB067", "#FFFFFF", "#8E3F24", "#3F2E20", "#F4E8C8", "#FFDF8C"],
      dark: ["#191B13", "rgba(232,179,71,.07)", "#23261A", "#F4EBD2", "#BDB393", "#3A3E2B", "#2C3022", "#1D2016", "#E8B347", "#F2CC7C", "#231A08", "#7A4A24", "#10150D", "#E6DDBE", "#5F4A1C"],
      glow: ["linear-gradient(180deg,#C5D8D2,#F0E2C0 45%,#C8704A)", "linear-gradient(180deg,#16302C,#38392A 50%,#4B2C1E)"],
      spine: [lg("#5C3E28", "#3F2E20"), lg("#1F2A1B", "#10150D")], btn: [lg2("#4F7B3B", "#5F8F47"), lg2("#E8B347", "#D79A2C")]},
    kit: {motif: "vtpaw", card: ["#FFFCF2", "#F3EBD2"], ink: "#33291F", bd: "#D9CBA6", mc: "#B4552F", r: 9, notes: ["#FBE3A2", "#D5E3BE", "#F2CDB4", "#CFE0E2", "#F6EEDA", "#E3D3B4"], shape: "torn", pin: "tape", fab: "16px", btn: "10px"},
    fx: {spawn: (W, H, d, n) => fxBurst(W, H, n(26), "vtbone", d ? ["#C99550", "#B07A38", "#DDB06C"] : ["#CE9650", "#B27C36", "#DDAE6A"], [[0.12, 1.02], [0.46, 1.04], [0.9, 1.02]], {smin: 12, smax: 19})
      .concat(fxFall(W, H, n(20), "vtfeather", d ? ["#D9CDAA", "#A99C7C", "#6C6350"] : ["#FFF7E0", "#D3BF95", "#6A5A4A"], {sway: 2.4, flip: true, smin: 10, smax: 17, vmin: 0.8, vmax: 1.7}),
        fxTw(W, H, n(18), "vtpaw", d ? ["#8A6238", "#6F4E2C"] : ["#8A5C3A", "#A9744C"], {smin: 9, smax: 14, glow: 0, glint: false}))},
    tag: "A country vet's surgery just after nine: a big dog in a scuffed cone eyes the biscuit jar, a pony looks in over the half door, and the lost tortoise walks out under its own poster"
  });
})();
