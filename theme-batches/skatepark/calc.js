  DESIGN.skatepark = {body: "#b54a33", fn: "#34324a", md: "#454361", nm: "#fbf0da", op: "#93cdc6", dl: "#7f2a1b", eq: "#e9b24a", sh: "#ffd98a", lcd: "#e6e3c6", lcdink: "#2b2a3c", frame: "#6f2718", alt: "#ffeec4", brand: "#fff6e4", brand2: "#ffe0a0"};
  M.skdeck = () => (t, a) => `<path d='M-13.4 -4.6Q-10.6 -1.4 -7.6 -1.4H7.6Q10.6 -1.4 13.4 -4.6L14.2 -2.8Q11.4 1.6 7.6 1.6H-7.6Q-11.4 1.6 -14.2 -2.8Z' ${F(t, a)}/><g ${F(t, a)}><circle cx='-6.6' cy='4.6' r='2.9'/><circle cx='6.6' cy='4.6' r='2.9'/></g>`;
  M.skwave = () => (t, a) => `<path d='M-13 6Q-9 -7 0 -7Q8 -7 9 -1Q9 3 5 3Q2 3 2.4 .4Q-3 1 -4 6Z' ${F(t, a)}/>`;
  MOTIFS.skatepark = [36, [[M.skdeck(), 3, true], [M.skwave(), 2, true], [M.dot(2), 2]]];
