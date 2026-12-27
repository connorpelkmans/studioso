/* Vet Clinic (Fields) */
(() => {
  const lg = (a, b) => `linear-gradient(180deg,${a},${b})`, lg2 = (a, b) => `linear-gradient(135deg,${a},${b})`;
  Object.assign(FX_SHAPES, {
    vtpaw: {d: "M0 0.2C3 0.2 6 3.4 6 6.6C6 9 3.4 9.2 0 9.2C-3.4 9.2 -6 9 -6 6.6C-6 3.4 -3 0.2 0 0.2ZM-8 -3.4C-6.4 -3.8 -4.8 -1.8 -4.8 0.2C-4.8 2 -6.2 2.6 -7.5 1.9C-9.4 0.8 -9.8 -2.9 -8 -3.4ZM-3.1 -8.6C-1.3 -8.6 -0.5 -6.2 -0.7 -4C-0.9 -2.2 -2.6 -1.6 -3.8 -2.6C-5.5 -4.2 -5 -8.6 -3.1 -8.6ZM3.1 -8.6C5 -8.6 5.5 -4.2 3.8 -2.6C2.6 -1.6 0.9 -2.2 0.7 -4C0.5 -6.2 1.3 -8.6 3.1 -8.6ZM8 -3.4C9.8 -2.9 9.4 0.8 7.5 1.9C6.2 2.6 4.8 2 4.8 0.2C4.8 -1.8 6.4 -3.8 8 -3.4Z", flat: true},
    vtbone: {d: "M-5 -2C-4.6 -4.8 -8.2 -6 -9.4 -3.4C-11.4 -2.7 -11.4 -0.3 -10 0C-11.4 0.3 -11.4 2.7 -9.4 3.4C-8.2 6 -4.6 4.8 -5 2H5C4.6 4.8 8.2 6 9.4 3.4C11.4 2.7 11.4 0.3 10 0C11.4 -0.3 11.4 -2.7 9.4 -3.4C8.2 -6 4.6 -4.8 5 -2Z", flat: true},
    vtfeather: {d: "M1.4 -11C5.8 -7.4 6 0.2 2.4 6.2L1.8 4L0.8 7.6L0.6 11H-0.4L-0.3 7.8C-2 7 -4.4 4.6 -5 1.4L-3 1.8C-5.4 -3 -3.6 -8.6 1.4 -11Z", detail: "M1 -8.4Q-0.6 0 0.2 9", dstroke: true}
  });

  MAJ_THEMES.push({
    skin: {id: "vetmed", name: "Vet Clinic", group: "majors", desc: "A sunny farm-and-pet clinic with a Bernese mountain dog on the exam table and a pony outside the window.",
      light: ["#F1F8E9", "rgba(63,138,52,.09)", "#FFFFFF", "#1F2F1C", "#536850", "#D2E3C5", "#E3F0D8", "#FAFDF7", "#3A7F30", "#DB5F4B", "#FFFFFF", "#2F6B28", "#2F6B28", "#F1F8E9", "#FFE08A"],
      dark: ["#101A33", "rgba(142,208,110,.07)", "#182546", "#EEF4FB", "#A9BAD2", "#2A3D66", "#203056", "#131E3C", "#8ED06E", "#F98B77", "#0F1C10", "#2F7550", "#0C1530", "#CFE0F4", "#6B5A1E"],
      glow: ["linear-gradient(180deg,#8FD0F4,#E4F5FC 45%,#9FD07C)", "linear-gradient(180deg,#131F4A,#24377A 50%,#1D4A54)"],
      spine: [lg("#3F8A34", "#2A6224"), lg("#1A2A52", "#0C1530")], btn: [lg2("#37792D", "#3F8434"), lg2("#8ED06E", "#72BD5A")]},
    kit: {motif: "vtpaw", card: ["#FFFFFF", "#EAF5E0"], ink: "#1F2F1C", bd: "#C6DDB5", mc: "#5FA646", r: 12, notes: ["#D9EFC6", "#FFE9A8", "#FFD5CB", "#CFEBF5", "#E6F4D6", "#FFF3CF"], shape: "folded", pin: "clip", fab: "16px", btn: "10px"},
    fx: {spawn: (W, H, d, n) => fxBurst(W, H, n(26), "vtpaw", d ? ["#8ED06E", "#5FA9C6", "#F98B77"] : ["#5FA646", "#4FA3C1", "#F9806A"], [[0.12, 1.02], [0.46, 1.04], [0.9, 1.02]], {smin: 10, smax: 17})
      .concat(fxFall(W, H, n(20), "vtfeather", d ? ["#EEF4FB", "#B9C8DE", "#56607E"] : ["#FFFFFF", "#D2DEE6", "#434659"], {sway: 2.4, flip: true, smin: 10, smax: 17, vmin: 0.8, vmax: 1.7}),
        fxBurst(W, H, n(16), "vtbone", d ? ["#F3C35A", "#E0A848"] : ["#FFC94D", "#E9A93A"], [[0.28, 1.03], [0.72, 1.03]], {smin: 11, smax: 17}))},
    tag: "Morning at a farm-and-pet clinic. A Bernese in a clear cone waits on the table, a hen stands on the windowsill, and when you finish a task the day's patients walk home across the floor"
  });
})();
