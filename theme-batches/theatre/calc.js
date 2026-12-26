  DESIGN.theatre = {body: "#c62b57", fn: "#8a1b3e", md: "#a8214a", nm: "#ffffff", op: "#f2bc48", dl: "#14798d", eq: "#efb845", sh: "#f7ce74", lcd: "#1b2b49", lcdink: "#ffe39a", glow: "none", frame: "#6a1330", alt: "#ffe0a0", brand: "#ffffff", brand2: "#ffdf93"};
  M.galleon = s => (t, a) => `<path transform='scale(${s})' d='M-12 5L-10-1H-5L-4 1H7L12-2 8 9H-9ZM-7-2.6V-10Q-1-7-2-2.6ZM0-1V-13Q8-8 7-1Z' ${F(t, a)}/>`;
  MOTIFS.theatre = [34, [[M.galleon(1), 2], [M.dot(1.4), 2]]];
