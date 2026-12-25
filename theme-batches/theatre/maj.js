/* New Theme Ideas, batch theatre (Study Fields) */
(() => {
  const lg = (a, b) => `linear-gradient(180deg,${a},${b})`, lg2 = (a, b) => `linear-gradient(135deg,${a},${b})`;
  Object.assign(FX_SHAPES, {
    throse: {d: "M0 -11Q4.6 -11.6 6 -8Q9.4 -5.4 7.2 -1.8Q5.6 2 1 2.6V5.4Q4.6 1.8 8 2.8Q7 7 1 7.4V11.4H-1V9Q-6.4 8.6 -7.6 4.2Q-3.6 3.6 -1 6.8V2.6Q-5.6 2 -7.2 -1.8Q-9.4 -5.4 -6 -8Q-4.6 -11.6 0 -11Z"},
    thship: {d: "M-12 5L-10 -0.6H-5L-4 1.4H7L12.4 -1.8L8.4 10H-9ZM-7.6 -2.4V-10.4Q-1.4 -7.4 -2.4 -2.4ZM0 -0.4V-13Q8.6 -8.4 7.4 -0.4Z"},
    thticket: {d: "M-11 -6H11V-2A2.4 2.4 0 0 0 11 2.6V6H-11V2.6A2.4 2.4 0 0 0 -11 -2Z"}
  });

  MAJ_THEMES.push({
    skin: {id: "theatre", name: "Backstage", group: "majors", desc: "You're on stage behind the curtain, looking out at the seats. The ship is ready, the moon is on its ropes, and nobody has finished painting the back of the sea.",
      light: ["#F8EFDC", "rgba(168,37,45,.07)", "#FFFCF4", "#2B1A13", "#6B5140", "#E6D2B0", "#F3E3C6", "#FFFDF7", "#A8252D", "#1C6068", "#FFFFFF", "#7C1822", "#661421", "#FBE8C8", "#EFD08A"],
      dark: ["#170E0A", "rgba(224,172,88,.06)", "#2A1A12", "#F6E9CF", "#C6AB8B", "#4A3020", "#36221A", "#1E130D", "#E0AC58", "#E2705F", "#22140D", "#7A2026", "#120A07", "#F0DCB8", "#5E3A22"],
      glow: ["linear-gradient(180deg,#B8282F,#EBC062 55%,#2B7A7E)", "linear-gradient(180deg,#7D1A22,#E0AC58 55%,#1B565C)"],
      spine: [lg("#9A2029", "#5A111B"), lg("#3A2015", "#120A07")], btn: [lg2("#A8252D", "#C4412F"), lg2("#E0AC58", "#D08A35")]},
    kit: {motif: "thship", card: ["#FFFCF4", "#F8ECD4"], ink: "#2B1A13", bd: "#DCC29B", mc: "#A8252D", r: 9, notes: ["#F2C9B8", "#F3DDA0", "#BFD8D0", "#E9D7B0", "#EBC7A0", "#D3DDBB"], shape: "folded", pin: "pin", fab: "50%", btn: "9px"},
    fx: {spawn: (W, H, d, n) => fxBurst(W, H, n(16), "throse", d ? ["#C2403A", "#F6E6C0", "#93262A"] : ["#A8252D", "#C4412F", "#7C1822"], [[0.12, 1.02], [0.5, 1.04], [0.88, 1.02]], {smin: 13, smax: 20}).map(p => Object.assign(p, {vr: fxR(-0.05, 0.05)}))
      .concat(fxBurst(W, H, n(9), "thticket", d ? ["#EDC468", "#DB9C36"] : ["#D9992E", "#EBC062"], [[0.3, 1.02], [0.7, 1.02]], {smin: 12, smax: 17}).map(p => Object.assign(p, {vr: fxR(-0.06, 0.06)})),
        fxFall(W, H, n(28), "confetti", d ? ["#E0AC58", "#C2403A", "#4B9C98", "#F6E6C0"] : ["#B8282F", "#D9992E", "#2B7A7E", "#F4E9CC"], {sway: 1.6, flip: true, smin: 6, smax: 10, vmin: 1.2, vmax: 2.4}),
        fxTw(W, H, n(14), "thship", d ? ["#E0AC58", "#F6E6C0"] : ["#A8252D", "#1C6068"], {smin: 9, smax: 15, glow: 0}))},
    tag: "The stage of an old theater seen from behind the curtain: a painted ship on plywood waves, one of them still half bare, a taped paper moon, a costume rail, a mirror with a dead bulb, and the balconies beyond"
  });
})();
