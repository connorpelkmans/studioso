// What the simulated student actually remembers: a memory model the scheduler doesn't see. It is FSRS-6 with its published
// default weights (fitted on ~10k people's reviews), a newer and different model from the FSRS-4.5 the app schedules with, made
// personal: each student learns faster or slower (grow), forgets on their own curve (decay), and each card has its own true
// difficulty. So the app's scheduler is never told the truth and has to work from ratings, as in real life.
"use strict";
const W = [0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194, 0.001, 1.8722, 0.1666, 0.796, 1.4835, 0.0614, 0.2629, 1.6483, 0.6014, 1.8729, 0.5425, 0.0912, 0.0658, 0.1542];
function model(student){
  const decay = -(student.decay || W[20]), factor = Math.pow(0.9, 1 / decay) - 1, grow = student.grow || 1;
  const R = (t, s) => Math.pow(1 + factor * Math.max(0, t) / s, decay);
  const clampD = d => Math.min(10, Math.max(1, d));
  // g: the true quality of the recall (1 forgot, 2 effortful, 3 fine, 4 effortless); m: the card's memory {s, d, last}
  function first(card, g){ return {s: W[g - 1] * grow, d: clampD(card.hard + W[4] - Math.exp(W[5] * (g - 1)) + 1)}; }
  function review(m, g, t){
    const d0 = m.d - W[6] * (g - 3) * (10 - m.d) / 9, d = clampD(W[7] * (W[4] - Math.exp(W[5] * 3) + 1) + (1 - W[7]) * d0);
    if (t === 0) { const f = Math.exp(W[17] * (g - 3 + W[18])) * Math.pow(m.s, -W[19]); return {s: Math.max(0.05, m.s * (g >= 3 ? Math.max(1, f) : f)), d}; }
    const r = R(t, m.s);
    let s;
    if (g === 1) s = Math.min(m.s, W[11] * Math.pow(m.d, -W[12]) * (Math.pow(m.s + 1, W[13]) - 1) * Math.exp(W[14] * (1 - r)));
    else s = m.s * (1 + grow * Math.exp(W[8]) * (11 - m.d) * Math.pow(m.s, -W[9]) * (Math.exp(W[10] * (1 - r)) - 1) * (g === 2 ? W[15] : 1) * (g === 4 ? W[16] : 1));
    return {s: Math.max(0.05, s), d};
  }
  return {R, first, review};
}
module.exports = {model};
