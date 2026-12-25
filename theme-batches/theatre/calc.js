  DESIGN.theatre = {body: "#9f222b", fn: "#7a1822", md: "#8c1d27", nm: "#f8edd2", op: "#e9b04a", dl: "#1c6068", eq: "#dda23a", sh: "#ebc062", lcd: "#22140d", lcdink: "#f0c36a", glow: "none", frame: "#4b0e18", alt: "#f0d28a", brand: "#f8edd2", brand2: "#ebc062"};
  M.galleon = s => (t, a) => `<path transform='scale(${s})' d='M-12 5L-10-1H-5L-4 1H7L12-2 8 9H-9ZM-7-2.6V-10Q-1-7-2-2.6ZM0-1V-13Q8-8 7-1Z' ${F(t, a)}/>`;
  MOTIFS.theatre = [34, [[M.galleon(1), 2], [M.dot(1.4), 2]]];
