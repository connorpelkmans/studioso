/* ===== module: 20-scenes-maj-founders.js ===== */
/* The Founder and Early Supporter themes: City of Gold (Founders only), Dragon's Peak and Atlantis (Founders and Early
   Supporters). Never sold and never part of Pro: who gets each is `exclusive` ("founder" or "early"), checked by owns()
   (01-style-shop.js) and SBEARLY (99-early.js) here, and by the theme-pack function and studyboard_my_early on the server.
   Their scenes are in their packs (scripts/founder-scenes.js), with the member's own number on a plaque. */
// who each one is for: "founder" (the first 10 on Yearly) or "early" (Founders and the first 100 Pro members)
const FOUNDER_EXCLUSIVE = {cityofgold: "founder", dragonpeak: "early", atlantis: "early"};
(() => {
  // City of Gold's sidebar: polished gold, shaded like metal: a warm glow at the top, a soft yellow light down the middle and
  // warmer gold at both edges (smooth, no bands); the stops stay light enough for its dark text
  const GOLD_SPINE = (a, b, c, k, e) => `radial-gradient(130% 26% at 50% 0%,rgba(255,240,186,${k}),transparent 72%),linear-gradient(90deg,rgba(150,92,6,${e}),rgba(150,92,6,0) 26%,rgba(255,238,170,${(k * .55).toFixed(2)}) 50%,rgba(150,92,6,0) 74%,rgba(150,92,6,${(e * 1.15).toFixed(2)})),linear-gradient(180deg,${a},${b} 50%,${c})`;
  const lg = (a, b) => `linear-gradient(180deg,${a},${b})`, lg2 = (a, b) => `linear-gradient(135deg,${a},${b})`;
  const fillP = (g, c, d) => { g.fillStyle = c; g.fill(new Path2D(d)); };
  const disc = r => `M${-r} 0a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
  // completion shapes: a gold coin, a paper lantern and a pearl (drawn at about 20 across, like FX_SHAPES)
  Object.assign(FX_SHAPES, {
    fdcoin: {d: disc(9.5), paint: (g, c, dk) => { fillP(g, "#A8701A", disc(9.6)); fillP(g, "#F2C14E", disc(8.2)); fillP(g, "#FFE58A", "M-6 -2.6A6.6 6.6 0 0 1 2.6 -6L1.6 -4A4.6 4.6 0 0 0 -4.2 -1.6Z");
      g.strokeStyle = "#C98E22"; g.lineWidth = 1.1; g.stroke(new Path2D(disc(5.6))); fillP(g, "#C98E22", "M-1.2 -3.4H1.2V3.4H-1.2Z M-3 -1.2H3V1.2H-3Z"); }},
    fdlantern: {d: "M-6 -8H6L8 -4V5L6 8H-6L-8 5V-4Z", paint: (g, c, dk) => { if (dk) { const gr = g.createRadialGradient(0, 0, 1, 0, 0, 12); gr.addColorStop(0, "rgba(255,200,110,.55)"); gr.addColorStop(1, "rgba(255,200,110,0)"); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 12, 0, 6.3); g.fill(); }
      fillP(g, c, "M-6 -7.4C-9.6 -4 -9.6 4 -6 7.4H6C9.6 4 9.6 -4 6 -7.4Z"); fillP(g, "rgba(255,240,200,.45)", "M-2.4 -7.4C-4.2 -4 -4.2 4 -2.4 7.4H2.4C4.2 4 4.2 -4 2.4 -7.4Z");
      fillP(g, "#3A1A10", "M-4 -9.4H4V-7.2H-4Z M-4 7.2H4V9.4H-4Z"); fillP(g, "#F2C14E", "M-0.6 9.4H0.6V12.4H-0.6Z"); }},
    fdpearl: {d: disc(8), paint: (g, c, dk) => { const gr = g.createRadialGradient(-2.6, -2.8, 0.6, 0, 0, 8.4); gr.addColorStop(0, "#FFFFFF"); gr.addColorStop(0.55, c); gr.addColorStop(1, dk ? "#8FB8D0" : "#B9C9DA"); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 8, 0, 6.3); g.fill(); g.fillStyle = "rgba(255,255,255,.85)"; g.beginPath(); g.ellipse(-2.8, -3, 2, 1.2, -0.6, 0, 6.3); g.fill(); }}
  });
  const FX = {
    // a fountain of gold coins from the bottom corners, with a glint or two
    cityofgold: {spawn: (W, H, d, n) => fxBurst(W, H, n(46), "fdcoin", ["#F2C14E"], [[0.12, 1], [0.88, 1], [0.5, 1]], {g: 0.28, smin: 10, smax: 14, flip: true, bounce: true})
      .concat(fxTw(W, H, n(6), "sparkle", d ? ["#FFE58A", "#FFF6D0"] : ["#F2C14E", "#FFFFFF"], {smin: 5, smax: 9, spread: 140}))},
    // paper lanterns drift up while blossom falls
    dragonpeak: {spawn: (W, H, d, n) => fxRise(W, H, n(16), "fdlantern", ["#E2453A", "#F0703C", "#E8A33A"], {smin: 14, smax: 22, vmin: 1, vmax: 1.9, sway: 1.2, life: 260, spread: 90})
      .concat(fxFall(W, H, n(40), "petal", d ? ["#F6B8CC", "#FFD6E2"] : ["#F4A6BE", "#FFC4D6", "#FFFFFF"], {smin: 7, smax: 11, rock: 0.6, spread: 70}))},
    // bubbles and pearls rise from the sea floor
    atlantis: {spawn: (W, H, d, n) => fxRise(W, H, n(44), "bubble", d ? ["#9EE6EE", "#E2F8FA"] : ["#FFFFFF", "#D6F4F8"], {smin: 5, smax: 11, sway: 1, spread: 120})
      .concat(fxRise(W, H, n(14), "fdpearl", ["#F4F1EA", "#F6E7FF"], {smin: 9, smax: 13, vmin: 1, vmax: 2, sway: 0.6, spread: 90}))}
  };

  MAJ_THEMES.push({
    exclusive: "founder",
    skin: {id: "cityofgold", name: "City of Gold", group: "founders", exclusive: "founder", desc: "A lost golden city in the jungle: a great stepped pyramid, white stone roads through the streets, and your Founder number carved on a stela.",
      light: ["#FBF4E2", "rgba(201,142,34,.12)", "#FFFFFF", "#2A1D06", "#6E5A32", "#EADBB4", "#F6EBCF", "#FFFBF0", "#8F5C00", "#B07A0C", "#2A1D06", "#D6A234", "#D6A234", "#140C00", "#FFE58A"],
      dark: ["#16110A", "rgba(242,193,78,.08)", "#211A10", "#FFF6DE", "#D8C49A", "#3A2E1A", "#2A2214", "#1A140C", "#F2C14E", "#FFE58A", "#2A1D06", "#CA9732", "#C8962F", "#0B0700", "#6A4A16"],
      glow: ["linear-gradient(180deg,#F6E2B4,#FBF0D2 45%,#E8C77A)", "linear-gradient(180deg,#1A1430,#2A2010 55%,#4A3410)"],
      spine: [GOLD_SPINE("#E2AE40", "#D6A234", "#CC972C", .45, .2), GOLD_SPINE("#D1A23E", "#C8962F", "#C4912E", .36, .24)], selInk: ["#140C00", "#0B0700"], band: ["#D6A234", "#140C00", "#CA9832"], spineLight: true, btn: ["linear-gradient(180deg,#F0C95E,#D8A43A 52%,#C9922A)", "linear-gradient(180deg,#F2CB60,#DBA83C 52%,#CC962C)"]},
    kit: {motif: "fdcoin", card: ["#FFFBF0", "#F6EBCF"], ink: "#2A1D06", bd: "#E2CC92", mc: "#C98E22", r: 14, notes: ["#FFF0C2", "#FCE3B0", "#E6F0D2", "#D6E6FF", "#FFD9C8", "#EBD9FF"], shape: "classic", pin: "gold", fab: "999px", btn: "12px"},
    fx: FX.cityofgold,
    tag: "A lost golden city in the jungle: a stepped pyramid, golden falls, white stone roads that light up lamp by lamp, and your Founder number carved on a stela"
  });
  MAJ_THEMES.push({
    exclusive: "early",
    skin: {id: "dragonpeak", name: "Dragon's Peak", group: "founders", exclusive: "early", desc: "A mountain temple above the clouds, with a jade dragon asleep round the peak and your number on the gate.",
      light: ["#FBF2F2", "rgba(200,54,46,.09)", "#FFFFFF", "#2A1418", "#6E5458", "#EED8DA", "#F8E6E8", "#FFFAFA", "#C8362E", "#E25A48", "#FFFFFF", "#8E2A2A", "#3E8E6A", "#F4DCDC", "#FFE0A0"],
      dark: ["#141222", "rgba(127,224,180,.07)", "#1E1A30", "#F8EEF2", "#C8B4C8", "#342C48", "#28223A", "#18152A", "#7FE0B4", "#A6EED0", "#0E2A22", "#3E8E6A", "#100E1C", "#E2D2E0", "#5A3A4A"],
      glow: ["linear-gradient(180deg,#F4DDE6,#FBEFF2 50%,#E8D2E8)", "linear-gradient(180deg,#1C1A3A,#2A2448 55%,#3A2440)"],
      spine: [lg("#D2463C", "#8E2A2A"), lg("#3A2440", "#1A1228")], navHi: ["#FFD98A", "#7FE0B4"], btn: [lg2("#C8362E", "#E25A48"), lg2("#7FE0B4", "#A6EED0")]},
    kit: {motif: "petal", card: ["#FFFAFA", "#F8E6E8"], ink: "#2A1418", bd: "#E6C4C8", mc: "#C8362E", r: 12, notes: ["#FADCE2", "#FFF0C2", "#D6F2E4", "#D6E6FF", "#FFD9C8", "#EBD9FF"], shape: "classic", pin: "gold", fab: "999px", btn: "10px"},
    fx: FX.dragonpeak,
    tag: "A mountain temple above a sea of clouds: a three-tier pagoda, red gates up the stairs, lanterns and a jade dragon asleep round the peak"
  });
  MAJ_THEMES.push({
    exclusive: "early",
    skin: {id: "atlantis", name: "Atlantis", group: "founders", exclusive: "early", desc: "A sunken marble palace under a gold-ribbed dome, with coral reefs, a sea turtle and your number on a fallen piece of its frieze.",
      light: ["#EEF9FB", "rgba(31,143,166,.10)", "#FFFFFF", "#0E2A34", "#4A6A74", "#CFE8EE", "#DFF2F6", "#F6FCFD", "#1F8FA6", "#2BB6C8", "#FFFFFF", "#136A80", "#C98E22", "#D8F0F4", "#FFE7A0"],
      dark: ["#081826", "rgba(111,224,238,.07)", "#0E2638", "#E6F8FB", "#9CC4CE", "#1C3E52", "#143246", "#0A1E2E", "#6FE0EE", "#A6F0F6", "#06202A", "#2BB6C8", "#06121C", "#CFEAF0", "#5A4A1A"],
      glow: ["linear-gradient(180deg,#9FDDEA,#C8EEF4 45%,#7CC8D8)", "linear-gradient(180deg,#0B2A44,#0E3450 45%,#08182A)"],
      spine: [lg("#1F9AAE", "#136A80"), lg("#123A54", "#08182A")], navHi: ["#A8F2F4", "#6FE0EE"], btn: [lg2("#1F8FA6", "#2BB6C8"), lg2("#6FE0EE", "#A6F0F6")]},
    kit: {motif: "shell", card: ["#F6FCFD", "#DFF2F6"], ink: "#0E2A34", bd: "#A8D8E2", mc: "#1F8FA6", r: 18, notes: ["#D6F0F4", "#FFF3B8", "#FFE0CC", "#D6E6FF", "#E8DCFF", "#D9F2E4"], shape: "scallop", pin: "magnet", fab: "999px", btn: "999px"},
    fx: FX.atlantis,
    tag: "A sunken palace on the sea floor: a gold-ribbed dome with a glowing crystal, columns, coral reefs, a sea turtle, and your number on a fallen piece of its frieze"
  });
})();
/* end of module 20-scenes-maj-founders.js */
