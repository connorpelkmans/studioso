/* ===== module: 20-scenes-maj-snowriver.js ===== */
/* New Theme Ideas, batch snowriver */
(() => {
  const lg = (a, b) => `linear-gradient(180deg,${a},${b})`, lg2 = (a, b) => `linear-gradient(135deg,${a},${b})`;
  const NOTES = ["#FFF3B8", "#D9F0D8", "#D6E6FF", "#FFD9C8", "#EBD9FF"];
  Object.assign(FX_SHAPES, {
    srfir: {d: "M0 -11.5L3.4 -5.6L1.6 -5.4L5.6 0.4L3.2 0.6L7.6 6.6L1.4 6.6V11H-1.4V6.6L-7.6 6.6L-3.2 0.6L-5.6 0.4L-1.6 -5.4L-3.4 -5.6Z", detail: "M0 -11.5L-3.4 -5.6M-1.6 -5.4L-5.6 0.4M-3.2 0.6L-7.6 6.6", dstroke: true},
    srcabin: {d: "M-10 -1L0 -10.4L10 -1L8.4 -1V9H-8.4V-1Z", detail: "M-8.4 2.4H8.4M-8.4 5.6H8.4M-2.4 9V3.4H2.4V9", dstroke: true},
    srmitten: {d: "M-5.6 9V-3C-5.6 -8 -2.6 -10.6 1 -10.6C4.6 -10.6 6.6 -7.6 6.6 -3.6V3.4L9.4 0.4C10.6 -0.8 12.2 0.6 11 2L6.4 8V9Z", detail: "M-6.4 6.4H7.2", dstroke: true}
  });

  MAJ_THEMES.push({
    skin: {id: "snowriver", name: "Snowy River", group: "ideas", desc: "A lone log cabin on a quiet winter river, below a misty hill of snowy firs.",
      light: ["#EEF1F4", "rgba(60,110,92,.10)", "#FFFFFF", "#1C2630", "#56636E", "#D5DCE2", "#E3E8ED", "#F8FAFB", "#3C6E5C", "#5A8A74", "#FFFFFF", "#24483A", "#2E3A46", "#D6E6DE", "#F6D6A6"],
      dark: ["#0E141E", "rgba(242,194,122,.08)", "#172030", "#EEF2F6", "#A8B4C2", "#2A3648", "#202A3A", "#121A26", "#F2C27A", "#F7D49E", "#1A1610", "#8A6A3A", "#0E1524", "#D8E2EC", "#6A4E30"],
      glow: ["linear-gradient(180deg,#B4BFCB,#CDD5DE 46%,#E2E7EC)", "linear-gradient(180deg,#0E1524,#1B2537 48%,#2C3850)"],
      spine: [lg("#55626E", "#36414C"), lg("#222C3E", "#0E1524")], btn: [lg2("#3C6E5C", "#5A8A74"), lg2("#F2C27A", "#F7D49E")]},
    kit: {motif: "snow", card: ["#FBFCFD", "#E9EEF2"], ink: "#1C2630", bd: "#CBD4DC", mc: "#3C6E5C", r: 12, notes: ["#F6E0C4", "#DCE6EE"].concat(NOTES), shape: "folded", pin: "tape", fab: "18px 18px 6px 18px", btn: "12px"},
    fx: {spawn: (W, H, d, n) => fxFall(W, H, n(64), "snow", d ? ["#DCE6F8", "#FFFFFF", "#B8C8E6"] : ["#FFFFFF", "#DDE6EE", "#C4D2DE"], {sway: 1.6, smin: 8, smax: 14, vmin: 0.7, vmax: 1.6, glow: d ? 6 : 0})
      .concat(fxBurst(W, H, n(12), "srfir", d ? ["#6A7C98", "#4E6078"] : ["#46545D", "#3E4B4D", "#5A6871"], [[0.12, 1.02], [0.88, 1.02]], {smin: 11, smax: 15}),
        fxBurst(W, H, n(6), "srcabin", d ? ["#8A5A3A", "#F2C27A"] : ["#8A5234", "#3C6E5C"], [[0.5, 1.04]], {smin: 13, smax: 17}).map(p => Object.assign(p, {vr: fxR(-0.03, 0.03)})),
        fxTw(W, H, n(22), "sparkle", d ? ["#FFE2A8", "#FFFFFF", "#B8C8E6"] : ["#FFFFFF", "#F6D6A6", "#A9C4D8"], {smin: 3, smax: 7, top: 0.6, glow: d ? 10 : 4}))},
    tag: "A lone log cabin on a quiet grey winter river, with frosted bare cottonwoods along the bank and a misty hill of snow-dusted firs behind"
  });
})();
/* end of module 20-scenes-maj-snowriver.js */


