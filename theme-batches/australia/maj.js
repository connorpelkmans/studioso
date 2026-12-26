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
    skin: {id: "australia", name: "Australia", group: "world", desc: "A tin-roofed homestead on red earth, with a white gum, a wind pump, the flag out front and a kangaroo with her joey.",
      light: ["#FFF8F6", "rgba(194,63,53,.07)", "#FFFFFF", "#2E1A22", "#5F444C", "#F4D5CC", "#FDEAE5", "#FFFCFB", "#C23F35", "#E8684A", "#FFFFFF", "#7E2A33", "#0F5464", "#EAF8FA", "#BDEBEF"],
      dark: ["#10142F", "rgba(255,156,134,.07)", "#181D40", "#F1EEF8", "#B4B0D2", "#31376A", "#232952", "#13183A", "#FF9C86", "#7FCBB0", "#2A0D14", "#8A3A4A", "#0B1030", "#DDE1F4", "#4F3A66"],
      glow: ["linear-gradient(180deg,#86D8E5,#E6F7F6 50%,#FBCBBA)", "linear-gradient(180deg,#081132,#27306C 55%,#54406C)"],
      spine: [lg("#125F70", "#0C4654"), lg("#161D48", "#0A0F2C")], btn: [lg2("#C23F35", "#C94A3B"), lg2("#FF9C86", "#FFC09A")]},
    kit: {motif: "australialeaf", card: ["#FFFFFF", "#FDEFEB"], ink: "#2E1A22", bd: "#F0C6BA", mc: "#C23F35", r: 10, notes: ["#FCD8CF", "#CFEFF3", "#D6EEDB", "#FFEFB8", "#F9D3DF", "#E2E6F6"], shape: "folded", pin: "pins", fab: "16px", btn: "10px"},
    fx: {spawn: (W, H, d, n) => fxFall(W, H, n(30), "australialeaf", d ? ["#3C7284", "#5E9C97", "#8CC9B0"] : ["#3F8462", "#68AA78", "#97C98B"], {sway: 1.7, smin: 8, smax: 13, vmin: 1, vmax: 2})
      .concat(fxBurst(W, H, n(24), "australiagalah", d ? ["#D9708F", "#94A4C6", "#EFB2C2"] : ["#EE6E8C", "#C44A70", "#8CA4B5"], [[0.12, 1.02], [0.45, 1.04], [0.82, 1.02]], {smin: 10, smax: 17}).map(p => Object.assign(p, {vr: fxR(-0.02, 0.02)})),
        fxBurst(W, H, n(8), "australiaroo", d ? ["#E07A66", "#FF9C86"] : ["#D95A48", "#B43E37"], [[0.25, 1.02], [0.7, 1.02]], {smin: 14, smax: 19}).map(p => Object.assign(p, {vr: fxR(-0.02, 0.02)})))},
    tag: "Red earth and an outback homestead under a wide blue sky: a white gum, a wind pump, the flag of Australia, a waterhole with lilies and a turtle, a kangaroo with her joey, a kookaburra and galahs"
  });
})();
