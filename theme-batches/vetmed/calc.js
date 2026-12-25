  DESIGN.vetmed = {body: "#8fb0b2", fn: "#f6efd9", md: "#dfe6d6", nm: "#fffaf0", op: "#f2cf7e", dl: "#a8472a", eq: "#47693a", sh: "#f0b63c", lcd: "#f3f5dd", lcdink: "#2b2a1c", frame: "#3f2e20", alt: "#2a2219", brand: "#2a2219", brand2: "#5a2413", tone: "#33291f"};
  M.vettortoise = () => (t, a) => `<path d='M-9 3C-9.4-3-5-7 0-7S9.2-3.2 8.6 2.6C5 4.2-5 4.4-9 3Z' ${F(t, a)}/><path d='M8.8 1.4C10-1.4 14.2-1.2 14.2 1.4 14 3.6 11 4 8.6 3.4ZM-6.6 4.4-7.2 7.6H-3.6L-3.2 4.8ZM3.4 4.8 3.8 7.6H7.2L6.8 4.2ZM-9 2.2-11.8 3.8-8.6 3.8Z' ${F(t, a)}/>`;
  M.hentrack = () => (t, a) => `<path d='M0 5V-7M0 0-5.4-5.2M0 0 5.2-5.6' fill='none' ${ST(t, a)} stroke-width='1.8' stroke-linecap='round'/>`;
  MOTIFS.vetmed = [32, [[M.vettortoise(), 2, 1], [M.hentrack(), 3]]];
