/* New Theme Ideas, batch aviation (Study Fields) */
(() => {
  const lg = (a, b) => `linear-gradient(180deg,${a},${b})`, lg2 = (a, b) => `linear-gradient(135deg,${a},${b})`;
  Object.assign(FX_SHAPES, {
    avplane: {d: "M0 -11Q1.7 -9.6 1.7 -6V-2.6L11 2.6V5L1.7 2.4V6.6L4.6 9V10.8L0 9.6L-4.6 10.8V9L-1.7 6.6V2.4L-11 5V2.6L-1.7 -2.6V-6Q-1.7 -9.6 0 -11Z"},
    avwings: {d: "M0 -4.4A4.4 4.4 0 1 1 0 4.4A4.4 4.4 0 1 1 0 -4.4ZM4.8 -2.6Q9 -5 13 -4Q12 -2.6 12.6 -1.8Q10 -1.6 10.4 -0.4Q8 -0.2 8.4 1Q6.4 1.4 4.8 1.4ZM-4.8 -2.6Q-9 -5 -13 -4Q-12 -2.6 -12.6 -1.8Q-10 -1.6 -10.4 -0.4Q-8 -0.2 -8.4 1Q-6.4 1.4 -4.8 1.4Z"},
    avcloud: {d: "M-10 5C-13 3 -11 -1 -8 -0.6C-9 -5 -3 -7.6 -0.4 -5C2 -7 5.6 -5.4 5.4 -2.4C7 -3.4 9 -2 8.6 -0.4C12 -0.6 13 3.6 10 4.6Q0 6 -10 5Z"}
  });

  MAJ_THEMES.push({
    skin: {id: "aviation", name: "Flight Deck", group: "majors", desc: "You're in the left seat at 3,500 feet, just after sunrise, with runway 09 dead ahead. The checklist hangs on the other yoke, the engines are humming, and one instrument is out of order. Finish a task and you come in to land.",
      light: ["#F1EFE3", "rgba(47,90,100,.07)", "#FFFDF6", "#1C2A2C", "#51615F", "#D3D3C1", "#E6E6D8", "#FFFEFA", "#2F5A64", "#C9501A", "#FFFFFF", "#1F4049", "#21383C", "#E7EDE0", "#F5CFA2"],
      dark: ["#0A0F12", "rgba(255,182,80,.05)", "#151D21", "#F4EEDD", "#B3AE9C", "#2C383D", "#1D272C", "#0F1619", "#FFB650", "#7FC29A", "#1A1206", "#5A4420", "#080B0D", "#E4DCC6", "#5A3C16"],
      glow: ["linear-gradient(180deg,#8DBBD0,#F2C68C 60%,#7C958D)", "linear-gradient(180deg,#0E161C,#2C383D 60%,#FFB650)"],
      spine: [lg("#3B6A74", "#1C3A42"), lg("#1D272C", "#080B0D")], btn: [lg2("#2F5A64", "#437884"), lg2("#FFB650", "#F0893A")]},
    kit: {motif: "avplane", card: ["#FFFDF6", "#F0EEDF"], ink: "#1C2A2C", bd: "#CDCFBC", mc: "#2F5A64", r: 9, notes: ["#CFE0DC", "#F6D3AE", "#F0E2B2", "#D5DFBC", "#E4DCC6", "#EFC3AA"], shape: "folded", pin: "pin", fab: "50%", btn: "10px"},
    fx: {spawn: (W, H, d, n) => fxBurst(W, H, n(16), "avplane", d ? ["#FFB650", "#EE7329", "#8CA39A", "#F4EEDD"] : ["#2F5A64", "#EE7329", "#7C958D", "#C9501A"], [[0.12, 1.02], [0.5, 1.04], [0.88, 1.02]], {smin: 13, smax: 20}).map(p => Object.assign(p, {vr: fxR(-0.05, 0.05)}))
      .concat(fxBurst(W, H, n(10), "avwings", ["#D9A441", "#C68E2C"], [[0.3, 1.02], [0.7, 1.02]], {smin: 13, smax: 18}).map(p => Object.assign(p, {vr: fxR(-0.03, 0.03)})),
        fxFall(W, H, n(26), "confetti", d ? ["#EE7329", "#EDE3CA", "#4C7084", "#D9A441"] : ["#EE7329", "#FBF1D9", "#2F5A73", "#D9A441"], {sway: 1.6, flip: true, smin: 6, smax: 10, vmin: 1.2, vmax: 2.4}),
        fxTw(W, H, n(16), "avcloud", d ? ["#53656D", "#6C7E87"] : ["#FFF9EA", "#C3CDCB"], {smin: 9, smax: 17, glow: 0}))},
    tag: "A small airplane's cockpit seen from the left seat: round dials in a sage green panel, six levers, a checklist clipped to the second yoke, and outside the glass a runway with a control tower, fields, a river, morning clouds and a low sun"
  });
})();
