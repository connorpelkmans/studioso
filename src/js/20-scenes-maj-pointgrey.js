/* ===== module: 20-scenes-maj-pointgrey.js ===== */
/* Around the World, batch pointgrey */
(() => {
  const lg = (a, b) => `linear-gradient(180deg,${a},${b})`, lg2 = (a, b) => `linear-gradient(135deg,${a},${b})`;
  const r1 = n => Math.round(n * 100) / 100;
  const pts = a => "M" + a.map(p => `${r1(p[0])} ${r1(p[1])}`).join("L") + "Z";
  const NOTES = ["#FFF3B8", "#D9F0D8", "#D6E6FF", "#FFD9C8", "#EBD9FF"];
  const LEAF = [[0, -1], [0.16, -0.62], [0.5, -0.72], [0.3, -0.36], [0.62, -0.22], [0.3, -0.02], [0.48, 0.22], [0.14, 0.3], [0.05, 0.85], [-0.05, 0.85], [-0.14, 0.3], [-0.48, 0.22], [-0.3, -0.02], [-0.62, -0.22], [-0.3, -0.36], [-0.5, -0.72], [-0.16, -0.62]];
  Object.assign(FX_SHAPES, {
    pgleaf: {d: pts(LEAF.map(p => [p[0] * 12, p[1] * 12])), detail: "M0 9V-10M0 -2L5 -6M0 -2L-5 -6M0 3L4 2M0 3L-4 2", dstroke: true},
    pgcap: {d: "M-11.5 -1L0 -6.5L11.5 -1L0 4.5Z M-6 1.6V6Q0 9 6 6V1.6L0 4.5Z", detail: "M0 -1L7.4 1.6V7.6", dstroke: true},
    pgtower: {d: "M-3 11V-6H-4.2V-9.6H4.2V-6H3V11Z", detail: "M0 -7.8m-1.6 0a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M-1.2 -3V9M1.2 -3V9", dstroke: true}
  });

  MAJ_THEMES.push({
    skin: {id: "pointgrey", name: "Point Grey", group: "world", desc: "A seaside campus of red oaks and stone halls, looking across the water to the mountains.",
      light: ["#F1F3F7", "rgba(30,74,140,.09)", "#FFFFFF", "#16233A", "#4E5B70", "#D6DCE6", "#E4E9F0", "#F8FAFC", "#1E4A8C", "#3E6AAE", "#FFFFFF", "#12305E", "#12264A", "#DCE6F4", "#F6D58A"],
      dark: ["#0B1226", "rgba(242,184,74,.08)", "#131C38", "#EEF2FA", "#A9B4CC", "#263256", "#1C2648", "#0F1830", "#F2B84A", "#F7CF7A", "#14182A", "#8A6A2E", "#0A1330", "#C9D4EE", "#7A5A2A"],
      glow: ["linear-gradient(180deg,#9FCAEA,#D6E8F3 50%,#F1EEE2)", "linear-gradient(180deg,#0A1330,#1B2652 50%,#3C3A66)"],
      spine: [lg("#1E3A68", "#12264A"), lg("#1B2652", "#0A1330")], btn: [lg2("#1E4A8C", "#C8901E"), lg2("#F2B84A", "#F7CF7A")]},
    kit: {motif: "pgleaf", card: ["#FBFCFE", "#E8EEF6"], ink: "#16233A", bd: "#C8D2E2", mc: "#1E4A8C", r: 10, notes: ["#FBE3B0", "#DCE6F4"].concat(NOTES), shape: "folded", pin: "tape", fab: "16px 16px 6px 16px", btn: "10px"},
    fx: {spawn: (W, H, d, n) => fxFall(W, H, n(54), "pgleaf", d ? ["#B04A3A", "#C8743A", "#C89A3A"] : ["#C2402C", "#DE7434", "#EDB040", "#A8341F"], {sway: 2, flip: true, smin: 9, smax: 15, vmin: 1, vmax: 2.2})
      .concat(fxBurst(W, H, n(18), "pgcap", d ? ["#3A4E80", "#2A3A66"] : ["#1E2E52", "#2A3F6E"], [[0.25, 1.02], [0.5, 1.04], [0.75, 1.02]], {smin: 12, smax: 18}).map(p => Object.assign(p, {vr: fxR(-0.08, 0.08)})),
        fxTw(W, H, n(26), "sparkle", d ? ["#F2B84A", "#FFFFFF", "#9FB4FF"] : ["#F2B533", "#FFFFFF", "#5E9BD6"], {smin: 3, smax: 7, top: 0.6, glow: d ? 12 : 4}))},
    tag: "A seaside university campus: a Gothic stone library, a slim concrete clock tower and a mall of red oaks with a fountain, looking over the water to snowy North Shore mountains"
  });
})();
/* end of module 20-scenes-maj-pointgrey.js */


