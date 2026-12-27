/* New Theme Ideas, batch theatre (Study Fields) */
(() => {
  const lg = (a, b) => `linear-gradient(180deg,${a},${b})`, lg2 = (a, b) => `linear-gradient(135deg,${a},${b})`;
  Object.assign(FX_SHAPES, {
    thstar: {d: "M0 -11L3.2 -4.4L10.5 -3.4L5.2 1.7L6.5 8.9L0 5.4L-6.5 8.9L-5.2 1.7L-10.5 -3.4L-3.2 -4.4Z"},
    thship: {d: "M-12 5L-10 -0.6H-5L-4 1.4H7L12.4 -1.8L8.4 10H-9ZM-7.6 -2.4V-10.4Q-1.4 -7.4 -2.4 -2.4ZM0 -0.4V-13Q8.6 -8.4 7.4 -0.4Z"},
    thticket: {d: "M-11 -6H11V-2A2.4 2.4 0 0 0 11 2.6V6H-11V2.6A2.4 2.4 0 0 0 -11 -2Z"}
  });

  MAJ_THEMES.push({
    skin: {id: "theatre", name: "Backstage", group: "majors", desc: "You're on stage behind the velvet, looking out at the balconies and the rows of seats. A striped ship sails between plywood waves, and the moon and stars hang on ropes. In dark mode the lamps are on and the seats are full.",
      light: ["#F3FAFB", "rgba(198,43,87,.06)", "#FFFFFF", "#2E1B2C", "#6C5262", "#E4D9E0", "#FBE9EF", "#FFFFFF", "#C22853", "#1F98AD", "#FFFFFF", "#8A1B3E", "#7E1838", "#FFEFF3", "#FBDC92"],
      dark: ["#0F1A2F", "rgba(242,188,72,.05)", "#18263F", "#F2EEF6", "#B4B8CE", "#2F4263", "#22334F", "#121F36", "#F2BC48", "#EE6E92", "#1D1826", "#7A1C42", "#0B1426", "#E9E4F0", "#5C4722"],
      glow: ["linear-gradient(180deg,#C62B57,#F2BC48 55%,#2FA6BB)", "linear-gradient(180deg,#7A1C42,#F2BC48 55%,#12556C)"],
      spine: [lg("#A01D45", "#6A1330"), lg("#1B2B49", "#0B1426")], btn: [lg2("#C22853", "#D23A64"), lg2("#F2BC48", "#DDA035")]},
    kit: {motif: "thship", card: ["#FFFFFF", "#F1F9FB"], ink: "#2E1B2C", bd: "#D5DEE6", mc: "#C22853", r: 9, notes: ["#FBD0DB", "#FCE4A6", "#C4EAF0", "#E3DAF4", "#FFD9C2", "#D2EFDC"], shape: "folded", pin: "pin", fab: "50%", btn: "9px"},
    fx: {spawn: (W, H, d, n) => fxBurst(W, H, n(12), "thship", d ? ["#EE6E92", "#F2EEF6", "#2A93AA"] : ["#C62B57", "#14798D", "#C57B43"], [[0.14, 1.02], [0.86, 1.02]], {smin: 14, smax: 20}).map(p => Object.assign(p, {rot: fxR(-0.3, 0.3), vr: fxR(-0.008, 0.008)}))
      .concat(fxBurst(W, H, n(10), "thticket", d ? ["#F2BC48", "#EE6E92"] : ["#EFB845", "#D23A64"], [[0.34, 1.03], [0.66, 1.03]], {smin: 12, smax: 17}).map(p => Object.assign(p, {vr: fxR(-0.05, 0.05)})),
        fxFall(W, H, n(26), "thstar", d ? ["#F2BC48", "#FFE39A"] : ["#EFB845", "#F7CE74", "#D8A03E"], {sway: 1.2, smin: 7, smax: 12, vmin: 1.1, vmax: 2.1}))},
    tag: "The stage of an old theater seen from behind the curtain: a ship with red and white striped sails between rows of plywood waves, a moon, clouds and stars on ropes, a trunk of props, a rail of costumes, and the balconies and seats beyond"
  });
})();
