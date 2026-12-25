  // a dialling-in-the-rain calculator: pillar-box red, cream number keys, petrol for the sums
  DESIGN.uk = {body: "#b42c26", fn: "#8c1f24", md: "#1e4553", nm: "#fff6e2", op: "#f4cf8a", dl: "#1e4553", eq: "#1e3b47", sh: "#f4cf8a", lcd: "#f3ead2", lcdink: "#1b2e37", frame: "#5c141c", alt: "#ffe2a8", brand: "#fff6e2", brand2: "#ffd98a"};
  M.ukbrolly = () => (t, a) => `<path fill-rule='evenodd' d='M-11 .6Q-10.4 -9.4 -.6 -10.2L-.4 -12.4H.8L1 -10.2Q10.6 -9.2 11 .8Q8.6 -1.6 5.6 .4Q3.4 -1.4 1 -.4V8.2Q1 11.4 -2 11.4Q-4.8 11.4 -4.8 8.4H-3Q-3 9.6 -1.9 9.6Q-.8 9.6 -.8 8.2V-.4Q-3.2 -1.4 -5.4 .4Q-8.4 -1.6 -11 .6Z' ${F(t, a)}/>`;
  M.ukrain = () => (t, a) => `<path d='M2 -6L-1 1M7 0L4.6 6M-5 1L-7.6 7' ${ST(t, a)} fill='none' stroke-width='1.7' stroke-linecap='round'/>`;
  MOTIFS.uk = [34, [[M.ukbrolly(), 2, true], [M.ukrain(), 3], [M.dot(1.5), 1]]];
