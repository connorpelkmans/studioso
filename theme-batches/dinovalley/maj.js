/* Batch dinovalley (Scenes) */
(() => {
  const lg = (a, b) => `linear-gradient(180deg,${a},${b})`, lg2 = (a, b) => `linear-gradient(135deg,${a},${b})`;
  Object.assign(FX_SHAPES, {
    dvginkgo: {d: "M0.4 9.6Q-0.2 5 -0.5 1.6Q-5.4 0.6 -9.8 -3.2Q-7.4 -8.4 -2.2 -9L-0.8 -5.2L0.6 -9.2Q6.6 -9 9.8 -4.6Q6 0.2 0.7 1.6Q0.8 5 1.6 9.4Z", detail: "M0 0.6L-6 -4.4M0 0.6L-2.6 -6.4M0.2 0.6L3 -6.6M0.2 0.6L6.6 -4.8", dstroke: true},
    dvpetal: {d: "M0 -10C5.4 -6.4 6.8 -0.6 3.8 5.4C2.8 7.6 1.4 9 0 10C-1.8 8.8 -3.4 7 -4.4 4.8C-6.8 -0.8 -4.8 -6.6 0 -10Z", detail: "M0 8Q-0.8 0 0.2 -6.6", dstroke: true},
    dvshell: {d: "M-9 2.6Q-8.6 -6.8 -0.4 -8.8Q7.6 -7.6 9.2 1.8L5.4 5L2.6 1.6L-0.8 6.2L-4 2.2L-6.8 5.4Z"}
  });

  MAJ_THEMES.push({
    skin: {id: "dinovalley", name: "Dino Valley", group: "newscenes", desc: "A long-neck eating from a ginkgo tree, her calf beside the nest and the herd wading in the lake behind.",
      light: ["#F8F1DE", "rgba(39,104,106,.09)", "#FFFDF6", "#1F3336", "#566460", "#E3D8BD", "#F0E7CF", "#FCF8EC", "#B04A30", "#DB6A48", "#FFFFFF", "#7E3222", "#1F5558", "#E6F0DC", "#F6DD94"],
      dark: ["#0E2023", "rgba(240,154,114,.07)", "#142B2D", "#F0EBD2", "#B0BFA9", "#24423F", "#1B3636", "#112629", "#F09A72", "#E0B252", "#23100A", "#8E4630", "#0A1A1D", "#D5E2C6", "#5E4A1C"],
      glow: ["linear-gradient(180deg,#9CC7BC,#DAD8B4 55%,#F1BE88)", "linear-gradient(180deg,#0B272D,#133B3E 55%,#2C5F56)"],
      spine: [lg("#27686A", "#1C4A4E"), lg("#12393B", "#08201F")], btn: [lg2("#B04A30", "#BB5430"), lg2("#F09A72", "#E0B252")]},
    kit: {motif: "dvginkgo", card: ["#FFFDF6", "#F6EED8"], ink: "#1F3336", bd: "#E3D8BD", mc: "#27686A", r: 12, notes: ["#F6DFA0", "#CFE3CF", "#F7CDB4", "#EFE4C4", "#BFDCD6", "#F3C9BF"], shape: "torn", pin: "pin", fab: "24px 20px 26px 18px", btn: "11px"},
    fx: {spawn: (W, H, d, n) => fxBurst(W, H, n(26), "dvginkgo", d ? ["#D9B565", "#B98E40", "#EBC574"] : ["#DDA63C", "#C08A2A", "#EBC574"], [[0.12, 1.03], [0.52, 1.05], [0.88, 1.03]], {smin: 12, smax: 19})
      .concat(fxBurst(W, H, n(16), "dvshell", d ? ["#DAD6AE", "#BFC29C"] : ["#F2E3BD", "#E0C894"], [[0.32, 1.03], [0.68, 1.03]], {smin: 8, smax: 13}),
        fxFall(W, H, n(18), "dvpetal", d ? ["#D08F80", "#A9766B"] : ["#E79A8C", "#D2694B"], {sway: 1.5, flip: true, smin: 8, smax: 12, vmin: 1.1, vmax: 2.1}))},
    tag: "A lake valley in the Late Cretaceous: a huge striped long-neck reaches over to a ginkgo tree, her calf stands beside a nest of speckled eggs, two triceratops walk on the shore and a herd wades past a waterfall, with a quiet volcano behind"
  });
})();
