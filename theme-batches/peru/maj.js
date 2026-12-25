/* New Theme Ideas, batch peru (Around the World) */
(() => {
  const lg = (a, b) => `linear-gradient(180deg,${a},${b})`, lg2 = (a, b) => `linear-gradient(135deg,${a},${b})`;
  Object.assign(FX_SHAPES, {
    // a stepped diamond, as it is woven
    peruweave: {d: "M-1.2 -11H1.2V-8.6H3.6V-6.2H6V-3.8H8.4V-1.4H11V1.4H8.4V3.8H6V6.2H3.6V8.6H1.2V11H-1.2V8.6H-3.6V6.2H-6V3.8H-8.4V1.4H-11V-1.4H-8.4V-3.8H-6V-6.2H-3.6V-8.6H-1.2Z", detail: "M-1.2 -5H1.2V-2.6H3.4V2.6H1.2V5H-1.2V2.6H-3.4V-2.6H-1.2Z", dfill: true},
    // a little llama with a cloth on its back
    perullama: {d: "M-8.6 -11.4L-7.4 -9.4L-6 -11.4L-5.2 -8.6Q-4 -7.6 -4.2 -5.4L-3.6 -1.8Q0 -3.4 5 -2.4Q8.4 -2.2 9.4 0Q10 2.4 8.4 3.6V10H6V5H-0.8V10H-3.2V4.8Q-7.2 3.8 -7.6 0L-7.8 -4.6L-11 -5.2Q-11.8 -7.2 -9.2 -8.2Z", detail: "M-0.6 -3H4.4V2.4H-0.6Z", dfill: true},
    // a cantuta flower, hanging
    perubell: {d: "M-1.8 -11H1.8L2.8 -7.6L3.4 3Q8.4 3.4 8 8Q4.6 7.4 3.4 10.6Q0 8 -3.4 10.6Q-4.6 7.4 -8 8Q-8.4 3.4 -3.4 3L-2.8 -7.6Z", detail: "M-1 -4.6L-1.4 3M1.2 -4.6L1.4 3", dstroke: true}
  });

  MAJ_THEMES.push({
    skin: {id: "peru", name: "Peru", group: "world", desc: "The view from the top terrace just after the mist lifts, with the llama who lives there.",
      light: ["#F7F6EA", "rgba(168,36,83,.07)", "#FFFFFF", "#26281C", "#5C5F4C", "#DBDDC2", "#ECEDD8", "#FCFBF3", "#A82453", "#C98334", "#FFFFFF", "#6E1638", "#2B4430", "#EEF0DC", "#EBCB82"],
      dark: ["#081A21", "rgba(240,137,158,.07)", "#0F2830", "#EFF1E5", "#A8BBB3", "#24444A", "#1A363D", "#0B2129", "#F0899E", "#8FC2B2", "#2A0A14", "#7E3348", "#061419", "#DDE6DA", "#54492A"],
      glow: ["linear-gradient(180deg,#A9CBCD,#E4EBDD 50%,#F1E8CF)", "linear-gradient(180deg,#051620,#0E333C 55%,#2A5A5B)"],
      spine: [lg("#38563A", "#223829"), lg("#123039", "#061419")], btn: [lg2("#A82453", "#B8502C"), lg2("#F0899E", "#E3A968")]},
    kit: {motif: "peruweave", card: ["#FFFFFF", "#F0F0DE"], ink: "#26281C", bd: "#CFD2B0", mc: "#A82453", r: 14, notes: ["#F6D3DA", "#CFE4DD", "#F5E6B4", "#F6D8BF", "#DFE5BE", "#E3D6E2"], shape: "folded", pin: "pins", fab: "18px", btn: "12px"},
    fx: {spawn: (W, H, d, n) => fxFall(W, H, n(34), "perubell", d ? ["#D9546E", "#B83A58", "#D99A4C"] : ["#BF2A4E", "#A82453", "#CE6D36"], {sway: 1.5, smin: 8, smax: 12, vmin: 1.1, vmax: 2.1})
      .concat(fxBurst(W, H, n(20), "peruweave", d ? ["#E0708C", "#6FB5A8", "#D9A84C", "#C9D0BE"] : ["#B5285C", "#2B8781", "#CE6D36", "#54305F", "#DDAC40"], [[0.15, 1.02], [0.5, 1.04], [0.85, 1.02]], {smin: 9, smax: 14}),
        fxBurst(W, H, n(9), "perullama", d ? ["#CFD9CE", "#CDB284"] : ["#D9B884", "#A9794A", "#EAD5AE"], [[0.25, 1.02], [0.75, 1.02]], {smin: 14, smax: 19}).map(p => Object.assign(p, {vr: fxR(-0.03, 0.03)})))},
    tag: "A mountaintop Inca citadel in the morning mist: stone terraces, roofless houses, a steep green peak, a llama in woven tassels, a viscacha on the wall and a condor"
  });
})();
