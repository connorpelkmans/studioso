/* New Theme Ideas, batch australia (Around the World) */
(() => {
  const lg = (a, b) => `linear-gradient(180deg,${a},${b})`, lg2 = (a, b) => `linear-gradient(135deg,${a},${b})`;
  Object.assign(FX_SHAPES, {
    // a long gum leaf
    australialeaf: {d: "M-10.6 8Q-9 -4 1 -8.4Q6 -10.6 10.8 -10.4Q9.6 -1 2.4 4.4Q-3.6 9 -10.6 8Z", detail: "M-9 7Q0 1.6 8.6 -8.8M-2.6 2.2L-1.8 6.2M1.6 -1.2L5 1", dstroke: true},
    // a kangaroo at full stretch
    australiaroo: {d: "M-11.6 2.6Q-7.4 3 -5 0Q-4 -4 0.4 -5Q4 -6 5.6 -8L4.6 -11.4L6.4 -11.8L7.6 -9.4L8.8 -11.2L9.8 -8.6Q12 -7.4 12 -6Q10.8 -4.8 8.4 -5.2Q7.4 -3 6.4 -1.4L8.6 1L7.2 2L4.8 -0.2Q3.8 1.8 1.4 2.4L4.4 5.4L2 9.8L7.6 10.2V11.4H0.2L1.2 6.2L-2.6 3.8Q-6 5.2 -11.6 4Z", detail: "M-3.6 0.6Q-2.4 -2.6 1.4 -2.8Q3.4 -1.4 1.4 1.2Q-1 2.6 -3.6 0.6Z", dfill: true},
    // a galah in flight
    australiagalah: {d: "M-11.4 2.4Q-6 1 -3.4 -1.2L-8.4 -10.6Q0 -9.8 3.2 -3.4Q6 -5.8 9 -4.6L11.4 -2.2L9.2 -1.6Q8.4 2.6 3.4 4.4Q-2 6 -5 3.8Z", detail: "M-2.8 -1.4L-6.6 -9.2Q-0.4 -8 2.4 -2.6Q0 0.4 -2.8 -1.4Z", dfill: true}
  });

  MAJ_THEMES.push({
    skin: {id: "australia", name: "Australia", group: "world", desc: "A tin-roofed homestead on red earth, with a ghost gum, a wind pump and a kangaroo whose joey keeps looking out.",
      light: ["#FBF4E6", "rgba(169,68,42,.08)", "#FFFCF4", "#2E1D18", "#6E5548", "#E8D6B8", "#F5E8CF", "#FFFEF9", "#A9442A", "#E9AC42", "#FFFFFF", "#6C302E", "#1D4886", "#F6ECD6", "#F3CC74"],
      dark: ["#15100D", "rgba(238,154,82,.07)", "#1F1813", "#F3E9D6", "#B9AB97", "#3A2D24", "#2B211A", "#191310", "#EE9A52", "#93B4B4", "#22120A", "#7A4426", "#0E1519", "#E4DCCB", "#6E4A1C"],
      glow: ["linear-gradient(180deg,#2B62AC,#A9BFAE 48%,#EFCB8E)", "linear-gradient(180deg,#0B131D,#1F2E35 50%,#57483D)"],
      spine: [lg("#24569C", "#173A70"), lg("#17222A", "#0B1014")], btn: [lg2("#A9442A", "#B9562C"), lg2("#EE9A52", "#F0BC68")]},
    kit: {motif: "australialeaf", card: ["#FFFCF4", "#F7E9CE"], ink: "#2E1D18", bd: "#E2C79C", mc: "#A9442A", r: 6, notes: ["#F6D3C4", "#D5E0E6", "#F6E2A8", "#F1D9B4", "#DCE2C6", "#EAD6D4"], shape: "folded", pin: "pins", fab: "16px", btn: "8px"},
    fx: {spawn: (W, H, d, n) => fxFall(W, H, n(30), "australialeaf", d ? ["#64735F", "#3F564A", "#C08A34"] : ["#55684E", "#848F68", "#B4502C"], {sway: 1.7, smin: 8, smax: 13, vmin: 1, vmax: 2})
      .concat(fxBurst(W, H, n(24), "australiagalah", d ? ["#C46878", "#7D888B", "#E0A6A4"] : ["#DE7488", "#AE4E68", "#969FA4"], [[0.12, 1.02], [0.45, 1.04], [0.82, 1.02]], {smin: 10, smax: 17}).map(p => Object.assign(p, {vr: fxR(-0.02, 0.02)})),
        fxBurst(W, H, n(8), "australiaroo", d ? ["#9A6340", "#EBA25C"] : ["#B86A3D", "#8A4628"], [[0.25, 1.02], [0.7, 1.02]], {smin: 14, smax: 19}).map(p => Object.assign(p, {vr: fxR(-0.02, 0.02)})))},
    tag: "Red earth and an outback homestead in the afternoon sun: a white ghost gum, a wind pump, a billabong, a red kangaroo with her joey, a kookaburra and galahs going over"
  });
})();
