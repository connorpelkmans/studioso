  DESIGN.peru = {body: "#46643f", fn: "#38533a", md: "#3f5c3c", nm: "#f6eed9", op: "#dba94a", dl: "#54305f", eq: "#a82453", sh: "#dba94a", lcd: "#e6ead2", frame: "#22352a", alt: "#ecd9a0", brand: "#f6eed9", brand2: "#ecd9a0"};
  M.weave = () => (t, a) => `<path fill-rule='evenodd' d='M-1-9H1V-7H3V-5H5V-3H7V-1H9V1H7V3H5V5H3V7H1V9H-1V7H-3V5H-5V3H-7V1H-9V-1H-7V-3H-5V-5H-3V-7H-1ZM-1-4V-2H-3V2H-1V4H1V2H3V-2H1V-4Z' ${F(t, a)}/>`;
  MOTIFS.peru = [32, [[M.weave(), 3, 1], [M.dot(1.8), 2]]];
