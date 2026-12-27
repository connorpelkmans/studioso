/* United Kingdom (World) */
(() => {
  const lg = (a, b) => `linear-gradient(180deg,${a},${b})`, lg2 = (a, b) => `linear-gradient(135deg,${a},${b})`;
  Object.assign(FX_SHAPES, {
    // an open umbrella, a cup of tea, a drop
    ukbrolly: {d: "M-11 0.6Q-10.4 -9.4 -0.6 -10.2L-0.3 -12.4H0.9L1 -10.2Q10.6 -9.2 11 0.8Q8.6 -1.6 5.6 0.4Q3.4 -1.4 0.9 -0.4V8.2Q0.9 11.4 -2 11.4Q-4.6 11.4 -4.6 8.6H-2.9Q-2.9 9.8 -1.9 9.8Q-0.7 9.8 -0.7 8.2V-0.4Q-3.2 -1.4 -5.4 0.4Q-8.4 -1.6 -11 0.6Z", detail: "M0 -10Q-5 -6.4 -5.4 0.2M0.4 -10Q5.2 -6.2 5.6 0.2", dstroke: true},
    ukcup: {d: "M-8.4 -6H6.6V-4.8Q11.4 -5.4 10.8 -1.4Q10.2 2.2 5.4 1.9Q4.2 5.2 1.4 6.2H7.8L6.2 8.4H-8L-9.6 6.2H-3.2Q-8.2 4 -8.4 -6ZM6.5 -3L6 0.2Q8.8 0.2 9 -1.8Q9 -3.2 6.5 -3Z", detail: "M-6.8 -4.4H5V-3H-6.8Z", dfill: true},
    ukdrop: {d: "M0.6 -11Q4.6 -2.4 4.2 2.4Q3.6 7 -0.2 7Q-4.2 6.8 -4.2 2.2Q-3.8 -3 0.6 -11Z", detail: "M-2 1.6Q-2 4.4 0.2 4.8", dstroke: true}
  });

  MAJ_THEMES.push({
    skin: {id: "uk", name: "United Kingdom", group: "world", desc: "A high street by the river just after the rain, with a red bus, a tea room and a telephone left off the hook.",
      light: ["#F4EDDC", "rgba(30,59,71,.08)", "#FFFDF6", "#1B2E37", "#51636A", "#DCD1B6", "#ECE3CC", "#FBF7EB", "#B8291F", "#335968", "#FFFFFF", "#8E1F24", "#1E3B47", "#EFE6CF", "#F6D791"],
      dark: ["#0B1E26", "rgba(242,179,82,.07)", "#122E38", "#F3EBD8", "#A8BDBA", "#274852", "#1A3B46", "#0F2730", "#F2B352", "#E2654A", "#2A1606", "#7E3524", "#071820", "#E8DEC6", "#6B4B1D"],
      glow: ["linear-gradient(180deg,#A9C3C6,#D6DDCF 48%,#F1E5CA)", "linear-gradient(180deg,#0A222B,#14404B 52%,#3A6C70)"],
      spine: [lg("#C8352B", "#96252A"), lg("#143641", "#071820")], btn: [lg2("#B8291F", "#96252A"), lg2("#F2B352", "#E08E3A")]},
    kit: {motif: "ukbrolly", card: ["#FFFDF6", "#F1E8D2"], ink: "#1B2E37", bd: "#D8CCAF", mc: "#B8291F", r: 8, notes: ["#F9E4B4", "#CFE0DC", "#F3CFC2", "#DCE3C4", "#EFE3CB"], shape: "folded", pin: "pin", fab: "14px", btn: "8px"},
    fx: {spawn: (W, H, d, n) => fxFall(W, H, n(46), "ukdrop", d ? ["#7FB0B0", "#4B8088", "#C9D8CC"] : ["#7F9BA0", "#4E7685", "#A9C3C6"], {sway: 0.15, smin: 4, smax: 8, vmin: 4.2, vmax: 7})
      .concat(fxBurst(W, H, n(16), "ukbrolly", d ? ["#D25A3E", "#F2B352", "#8FA596", "#4E8290"] : ["#C8352B", "#1E3B47", "#E3A73E", "#8B9C68"], [[0.14, 1.03], [0.5, 1.05], [0.86, 1.03]], {smin: 15, smax: 23}).map(p => Object.assign(p, {vr: fxR(-0.03, 0.03)})),
        fxBurst(W, H, n(9), "ukcup", d ? ["#E8DEC6", "#D25A3E"] : ["#B96A4E", "#4E7685"], [[0.3, 1.02], [0.7, 1.02]], {smin: 12, smax: 16}).map(p => Object.assign(p, {vr: fxR(-0.04, 0.04)})))},
    tag: "A British high street by the river just after rain, drawn like an old railway poster: a red telephone box, a red double-decker bus, tea rooms with a Union Jack flying above the roof, a corner pub, an old stone bridge with an opening span and green hills behind"
  });
})();
