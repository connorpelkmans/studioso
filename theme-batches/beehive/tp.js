/* Theme Collections, New Theme Ideas batch beehive (Scenes) */
(() => {
  const O = "#2B2233";
  const S2 = SOw(2), S16 = SOw(1.6), S12 = SOw(1.2);
  const lg = (id, a, b, x2 = 0, y2 = 1) => `<defs><linearGradient id="beehive-tp-${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>`;
  const G = id => `url(#beehive-tp-${id})`, clip = (id, d) => `<defs><clipPath id="beehive-tp-${id}"><path d="${d}"/></clipPath></defs>`;
  const blush = (a, b, y, rx = 2.6, ry = 1.7) => [a, b].map(x => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#E4694E" opacity=".6"/>`).join("");
  const smile = (x, y, w = 2.4, sw = 1.9) => `<path d="M${x - w} ${y}q${w} ${w * .8} ${w * 2} 0" fill="none" stroke="${O}" stroke-width="${sw}" stroke-linecap="round"/>`;
  const eyes = (a, b, y, r = 2.4) => [a, b].map(x => `<circle cx="${x}" cy="${y}" r="${r}" fill="${O}"/><circle cx="${x + r * .34}" cy="${y - r * .34}" r="${r * .36}" fill="#fff"/>`).join("");
  const shut = (a, b, y, w = 2.6) => `<path d="M${a - w} ${y}q${w} ${w * .9} ${w * 2} 0M${b - w} ${y}q${w} ${w * .9} ${w * 2} 0" fill="none" stroke="${O}" stroke-width="1.8" stroke-linecap="round"/>`;
  const gloss = (d, o = .6, w = 2.4, c = "#fff") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" opacity="${o}"/>`;
  const hex = (x, y, r, a = 0) => "M" + [0, 1, 2, 3, 4, 5].map(i => { const t = (i * 60 + a) * Math.PI / 180; return (x + r * Math.cos(t)).toFixed(1) + " " + (y + r * Math.sin(t)).toFixed(1); }).join("L") + "Z";
  const INK = "#3B2010", HON = "#EFA62C", DEEP = "#B96A17", WAX = "#F4DFA8", POP = "#CB4B32";

  /* a wellington boot, sole at (x, y), looking right; s flips it */
  const boot = (x, y, c, d, s = 1, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s} 1)"><path d="M-4.2 -17.4H3.4L3.8 -6.6Q9.2 -6.2 9.6 -1.8V0H-4.8Q-5 -8 -4.2 -17.4Z" fill="${c}" ${S2}/><path d="M-4.2 -17.4H3.4L3.5 -14.2H-4.4Z" fill="${d}" ${S12}/><path d="M-4.8 0H9.8" stroke="${O}" stroke-width="2.8" stroke-linecap="round"/><path d="M-1.8 -11.6V-5" stroke="#fff" stroke-width="1.5" stroke-linecap="round" opacity=".65"/></g>`;

  TP_DATA.push({
    theme: "beehive",
    pack: {name: "Hive Pantry", items: {
      beehive_worker: `${lg("wb", "#F8C95A", "#DF8F1F")}${clip("wc", "M27 39Q27 27 40 26Q55 26 59 38Q60 44 55 50Q46 56 35 52Q27 48 27 39Z")}
        <path d="M37 27Q30 10 38 5Q47 3 47 27ZM44 27Q46 9 55 8Q62 11 51 30Z" fill="#FFFCF0" ${S2}/><path d="M41 23Q38.4 14 40.4 9M49 24Q50.4 16 54.4 12.6" stroke="#C9B98E" stroke-width="1.3" fill="none" stroke-linecap="round"/>
        <path d="M32.4 49L33 56.6M38.6 50L41 57M51.6 49L55.6 54.4" stroke="${O}" stroke-width="2.2" stroke-linecap="round" fill="none"/><path d="M29.4 49.6L26.6 57.4M35.4 52L35.6 60M44.4 52L46.6 57" stroke="${O}" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M41 56.6a5.4 4.4 0 1 0 10.8 0a5.4 4.4 0 1 0 -10.8 0Z" fill="#D9822B" ${S16}/><circle cx="44.8" cy="55.4" r="1.1" fill="#F6C06A"/>
        <path d="M27 39Q27 27 40 26Q55 26 59 38Q60 44 55 50Q46 56 35 52Q27 48 27 39Z" fill="${G("wb")}"/><g clip-path="${G("wc")}"><path d="M39.6 24Q44.6 39 38.6 56H45.4Q51 39 46.8 24ZM52.6 25Q56.4 38 51.4 54H57Q62 40 58 27Z" fill="${INK}"/></g><path d="M27 39Q27 27 40 26Q55 26 59 38Q60 44 55 50Q46 56 35 52Q27 48 27 39Z" fill="none" ${SO}/><path d="M58.6 41.4L62.4 43.4L57 46Z" fill="${INK}"/>
        <path d="M14 23Q13 14 6.6 13.4M23 22Q25 13 21 10" fill="none" stroke="${O}" stroke-width="2.4" stroke-linecap="round"/><circle cx="6" cy="13.4" r="2.6" fill="${O}"/><circle cx="20.4" cy="9.4" r="2.6" fill="${O}"/>
        <path d="M4 36Q3 23 17 21Q32 20 33 34Q33 48 19 49Q5 49 4 36Z" fill="#F9D27C" ${SO}/>${eyes(12, 23, 35, 3)}${blush(8.6, 27.4, 40, 2.6, 1.8)}${smile(17.4, 40, 2.3)}${gloss("M9 28.4Q11.4 25 15 24.4", .8)}`,
      beehive_comb: (() => { const R = 7.2, at = (c, r) => [32 + c * R * 1.5, 26.6 + r * R * Math.sqrt(3) + (c % 2 ? R * Math.sqrt(3) / 2 : 0)];
        // h honey, l wax lid, e empty, b broken lid, p pollen: a piece torn off the edge of the comb, so the outline is the cells
        const C = [[0, -1, "l"], [0, 0, "h"], [0, 1, "b"], [0, 2, "h"], [-1, -1, "h"], [-1, 0, "h"], [-1, 1, "l"], [1, -1, "l"], [1, 0, "e"], [1, 1, "h"], [-2, 0, "l"], [-2, 1, "p"], [2, -1, "h"], [2, 0, "h"]].map(([c, r, k]) => [...at(c, r), k]);
        return `${lg("cb", "#F7C24E", "#CF7F1B")}<path d="${C.map(([x, y]) => hex(x, y, R + .5)).join("")}" fill="${O}" stroke="${O}" stroke-width="5" stroke-linejoin="round"/><path d="M40 50Q40.2 53 40 56.4Q39.9 61.8 43.4 61.6Q46.6 61.4 46.2 56.4Q46 53 46.2 50Z" fill="${HON}" ${SOw(4)}/><path d="${C.map(([x, y]) => hex(x, y, R + .5)).join("")}" fill="${WAX}"/>
        ${C.map(([x, y, k]) => `<path d="${hex(x, y, R - 1.5)}" fill="${k === "l" ? "#FFFAEC" : k === "e" ? "#6E4726" : k === "p" ? "#D9822B" : G("cb")}" stroke="${k === "l" ? "#C59A54" : "#8A4F14"}" stroke-width="1.3" stroke-linejoin="round"/>${k === "e" ? `<path d="M${x - 4.6} ${y + 1.4}H${x + 4.6}L${x + 2.7} ${y + 4.5}H${x - 2.7}Z" fill="${HON}"/>` : k === "b" ? `<path d="M${x - 2.7} ${y - 4.5}H${x + 2.7}L${x + 5} ${y - .4}L${x + 1.6} ${y + 1.4}L${x - 1.4} ${y - .8}L${x - 4.8} ${y + .2}Z" fill="#FFFAEC" stroke="#C59A54" stroke-width=".9" stroke-linejoin="round"/>` : k === "p" ? `<circle cx="${x - 1.4}" cy="${y + 1}" r="1" fill="#8E3A2A"/><circle cx="${x + 1.6}" cy="${y - 1.4}" r=".9" fill="#8E3A2A"/>` : k === "l" ? `<path d="M${x - .4} ${y + 3}l2.6 -2.4" stroke="#C59A54" stroke-width="1" stroke-linecap="round"/>` : `<path d="M${x - 3.3} ${y - .4}L${x - 1.6} ${y - 3.3}H${x + 1}" fill="none" stroke="#FFF1C4" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`}`).join("")}<path d="M39.6 45.4Q42.8 43.6 46.4 45.6Q46 51.6 46.2 56.4Q46.6 61.4 43.4 61.6Q39.9 61.8 40 56.4Q40.3 51 39.6 45.4Z" fill="${HON}"/><path d="M39.7 46.6Q40.2 50 40.1 52M46.3 46.8Q46 50 46.1 51.6" stroke="#8A4F14" stroke-width="1.2" fill="none" stroke-linecap="round"/>${gloss("M42 48.6Q42.4 53 42 57.6", .9, 1.6)}`; })(),
      beehive_pot: `${lg("po", "#E0634A", "#A23526", 1, 0)}
        <path d="M11 32Q12 22 20 20H45Q54 23 54 34Q55 50 46 57Q32 60.4 19 57Q10 49 11 32Z" fill="${G("po")}" ${SO}/>
        <path d="M46.6 24Q51.6 28 51.4 36Q51 48 44.6 54.8Q48.4 40 46.6 24Z" fill="#7C2114" opacity=".45"/>
        <path d="M20.6 34H42L43 49.4L20 50Z" fill="#FBEBC4" ${S16}/><path d="${hex(31.6, 42, 5.4)}" fill="${HON}" stroke="#8A4F14" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M12 17Q9 22 11.6 25.6Q15 22.8 18 26.6Q21 23.6 25 27.4Q28.6 23.8 33 27.2Q37 23.4 41 26.6Q45 22.8 49 25.4Q53.6 22 52.6 16.6Z" fill="#FFFAEC" ${S2}/>
        <path d="M14 17Q15 7.4 32 7Q50 7.4 51 17Q33 21.6 14 17Z" fill="#FFFAEC" ${SO}/><path d="M22 9.4L20 18.6M29 8L28.6 19.4M37 8L38 19.2M44 9.6L46.6 18M17.4 13.4Q32 10 48.4 13" stroke="#7F9FA8" stroke-width="1.5" fill="none" opacity=".85"/>
        <path d="M13.4 17.4Q33 23 52 16.8" fill="none" stroke="#8A5A2A" stroke-width="3" stroke-linecap="round"/><path d="M47 19Q53 20 54.4 26M46 19.4Q46.4 25 43.6 28" fill="none" stroke="#8A5A2A" stroke-width="2" stroke-linecap="round"/>${gloss("M15.6 33Q15.4 42 18 48", .5)}`,
      beehive_queen: `${lg("qc", "#FFD873", "#D98F1C")}${lg("qh", "#FADA90", "#E9A93A")}
        <path d="M19 47Q3 44 3 34Q5 26 20 37ZM45 47Q61 44 61 34Q59 26 44 37Z" fill="#FFFCF0" ${S2}/>
        <path d="M17 24Q11 19 7.4 20.6M47 24Q53 19 56.6 20.6" fill="none" stroke="${O}" stroke-width="2.4" stroke-linecap="round"/><circle cx="6.6" cy="21" r="2.6" fill="${O}"/><circle cx="57.4" cy="21" r="2.6" fill="${O}"/>
        <path d="M14 61Q14 49 32 49Q50 49 50 61Z" fill="${POP}" ${SO}/>
        <path d="M13 52Q12 46.6 18 47Q21 44 25 47Q28.6 44.6 32 47.4Q36 44.4 39.4 47Q43 44 46.4 47Q52 46.4 51 52Q50 56.6 45 54.6Q41 58 37 55Q32.4 58.6 28 55Q23 58 19.4 54.6Q14 56.4 13 52Z" fill="#FFFAEC" ${S2}/><path d="M22.6 50.6V53M32 51V53.6M41.6 50.4V52.6" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M14 33Q13 19 32 18.4Q51 19 50 33Q49 48 32 48Q15 48 14 33Z" fill="${G("qh")}" ${SO}/>${eyes(24.6, 39.4, 35, 3)}<path d="M22.4 33.2Q20.4 33 19.4 31.4M21.8 35.6Q19.8 36 18.4 35.2M41.6 33.2Q43.6 33 44.6 31.4M42.2 35.6Q44.2 36 45.6 35.2" stroke="${O}" stroke-width="1.6" stroke-linecap="round"/>${blush(20.4, 43.6, 40, 2.6, 1.8)}${smile(32, 40, 2.6)}
        <path d="M17.6 24.6L15.4 9.4L23.4 14.6L31.4 4L40 14L48 8.4L46.6 24.4Q32 19 17.6 24.6Z" fill="${G("qc")}" ${SO}/><path d="M19 20.6Q32 15.6 45.4 20.2" fill="none" stroke="#8A4F14" stroke-width="1.5"/><path d="${hex(31.8, 13.4, 3)}" fill="${POP}" ${S12}/>${gloss("M19 12.6L19.8 17", .8, 1.8)}`,
      beehive_grub: `${lg("gc", "#7A4B24", "#4A2A14")}${lg("gb", "#FFFDF4", "#EFDDB4")}
        <path d="${hex(32, 32, 29.4, 30)}" fill="${WAX}" ${SO}/><path d="${hex(32, 32, 23.4, 30)}" fill="${G("gc")}" stroke="#A67838" stroke-width="1.8" stroke-linejoin="round"/><path d="M52.3 20.3V43.7L48 41V23Z" fill="#8F5A2A"/>
        <path d="M31.4 14.6Q46 13.6 48.4 27.4Q50 43.4 35.6 48.6Q23.6 51 18.4 42.4Q17 37.4 21.4 36.2Q25.4 35.8 27.2 39.2Q33.4 41.6 37 35.8Q37.4 33.4 36.4 32.4Q31.4 36.6 25 33.4Q19.4 29.6 21 22.4Q23.6 15.4 31.4 14.6Z" fill="${G("gb")}" ${SO}/>
        <path d="M48 30.4Q43.4 32 41 31.4M46.4 38.4Q42.4 38.2 39.8 35.8M40.4 46Q38.4 43 37.6 39.6M31.4 49Q31.4 45 32 41.8M23.6 46.8Q25 43 26.6 40.6" fill="none" stroke="#C9A96C" stroke-width="1.7" stroke-linecap="round"/>
        ${shut(26.4, 35.4, 25, 2.2)}${blush(23.6, 38.2, 28.6, 2.2, 1.5)}${smile(31, 28.4, 1.7, 1.6)}${gloss("M26.4 19.4Q29.4 17.4 33.4 17.6", .95, 2.2)}<path d="M9 17.6L20.4 10.8M7.4 39.6V28" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/>`,
      beehive_trunk: `${lg("tr", "#8F5F34", "#4E2C15", 1, 0)}
        <path d="M46 20L57 9.6L60 12.6L49 27Z" fill="#6E4726" ${S2}/><path d="M56 12Q50 2.6 58.6 2.4Q64.6 6.6 58.6 12.4Z" fill="#74944C" ${S16}/>
        <path d="M15 10.6L21 6.6L26.4 10L33 5.4L38.6 10L47 7.6Q46 30 49.6 45Q52 54 58 60.4H5Q12.4 53 14 42Q16.4 26 15 10.6Z" fill="${G("tr")}" ${SO}/>
        <path d="M19.6 14Q20.6 24 18.8 33M42.8 13Q42.4 19 43.2 24M17 50Q14.6 55 12.4 57.4M46.4 47.6Q48 53 50.4 56.6M28 52.6Q27.4 56 28.6 60M37.6 52Q38.6 55 38 60" stroke="#3B2010" stroke-width="1.8" fill="none" stroke-linecap="round" opacity=".75"/>
        <path d="M17.6 34Q18 20.6 31.4 20.4Q45 20.8 45 34.4Q44.6 48 31 48Q17.6 47.4 17.6 34Z" fill="#A9472C" ${S2}/><path d="M21 34Q21.6 24 31.4 23.8Q41.6 24 41.6 34.4Q41 44.8 31 44.8Q21.4 44.4 21 34Z" fill="#2B1A10"/>
        <path d="M26.4 32Q24.4 27.6 22.6 27.4M36 32Q38.4 28 40.4 28" stroke="${O}" stroke-width="2" stroke-linecap="round"/><path d="M22 44.6Q20.6 31 31.4 31Q42 31 41 44.4Q36.6 49.6 31 49.6Q25.6 49.6 22 44.6Z" fill="#F9D27C" ${S2}/>${eyes(27.2, 35.8, 39, 2.3)}${blush(24.6, 38.4, 42.6, 1.9, 1.3)}${smile(31.5, 42.4, 1.8, 1.6)}<path d="M21.4 46.4q2.4 -2.6 4.6 .4M37 46.6q2.4 -2.6 4.4 0" stroke="${O}" stroke-width="3" stroke-linecap="round" fill="none"/>
        ${gloss("M19 11.6L21.4 10", .5, 2)}`,
      beehive_lamp: `${lg("lp", "#E0634A", "#A23526", 1, 0)}
        <path d="M27.6 33.4L6 57H54L43.6 33Z" fill="#FFE9AE" opacity=".75"/>
        <path d="M50 57Q55 36 52 19Q49.4 5.6 40.6 6Q34.8 7 35.4 13" fill="none" stroke="${O}" stroke-width="7" stroke-linecap="round"/><path d="M50 57Q55 36 52 19Q49.4 5.6 40.6 6Q34.8 7 35.4 13" fill="none" stroke="#74944C" stroke-width="3" stroke-linecap="round"/><path d="M53 34Q61 27 62 33Q61 40 53.4 39Z" fill="#74944C" ${S16}/>
        <path d="M30.6 33.4a5.2 5.6 0 1 0 10.4 0Z" fill="#FFF1C4" ${S2}/>
        <path d="M31 14.4Q35.4 10.8 40 14.2Q50 21 50.6 32.6Q46.4 36.4 42.4 33.2Q38.6 37.4 34.4 33.4Q29 37.4 25.6 33.6Q22 36 20 32Q22 19.6 31 14.4Z" fill="${G("lp")}" ${SO}/><path d="M42.4 33Q42.4 23 38.4 16.6M33.6 33.2Q32 24 33.6 17" stroke="#7C2114" stroke-width="1.6" fill="none" stroke-linecap="round"/>${gloss("M25.4 27Q26.8 21.4 30.4 18", .7)}
        <path d="M5 53Q14 48.4 23.4 52.6Q32 48 40.4 52L42 60Q32 57.4 24 61Q14 57.6 4 61Z" fill="#FFFAEC" ${S2}/><path d="M23.6 53V60.4M9 55Q14 53 19.6 55M28 55Q32 53 37 54.6" stroke="#9A7A4A" stroke-width="1.4" stroke-linecap="round" fill="none"/><path d="M44.6 61.4Q45 54.4 51.4 54.4Q57.6 54.4 58 61.4Z" fill="#6E4726" ${S2}/>`,
      beehive_boots: `${lg("bs", "#A9743F", "#7A4B24")}
        <path d="M6 5V61M58 4V61" stroke="${O}" stroke-width="6" stroke-linecap="round"/><path d="M6 5V61M58 4V61" stroke="#A9743F" stroke-width="2.4" stroke-linecap="round"/>
        ${boot(14.6, 26.2, "#CB4B32", "#F0B244")}${boot(31, 26.2, "#CB4B32", "#F0B244", 1, 0)}${boot(47, 26, "#7F9FA8", "#FFFAEC", 1, 0)}
        ${boot(15, 53, "#CB4B32", "#F0B244")}${boot(34.6, 52.8, "#CB4B32", "#F0B244", -1)}${boot(47.4, 53, "#CB4B32", "#F0B244", 1, 0)}
        <path d="M3 27.6H61V32.4H3ZM3 54.4H61V59.4H3Z" fill="${G("bs")}" ${S2}/><path d="M9 30H24M36 30.4H46M12 57H20M30 56.8H52" stroke="#5B3419" stroke-width="1.2" stroke-linecap="round" opacity=".7"/>`
    }},
    pins: [
      {id: "tp-beehive-lid", name: "Wax Lid Pin", kind: "badge", desc: "One cell of comb with its wax lid half on, and the honey still showing.",
        svg: `<svg viewBox="0 0 30 30"><defs><linearGradient id="beehive-pin-h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7C24E"/><stop offset="1" stop-color="#C87A1C"/></linearGradient><clipPath id="beehive-pin-c"><path d="${hex(15, 15, 10.4, 30)}"/></clipPath></defs>
          <path d="${hex(15, 15, 13.8, 30)}" fill="#F4DFA8" stroke="#5B3419" stroke-width="1.5" stroke-linejoin="round"/><path d="${hex(15, 15, 10.4, 30)}" fill="url(#beehive-pin-h)"/>
          <g clip-path="url(#beehive-pin-c)"><path d="M2 2H28V11Q23.4 14.6 20 12.4Q16 10.6 13.4 14.6Q9.6 19 2 16.4Z" fill="#FFFAEC"/><path d="M28 11Q23.4 14.6 20 12.4Q16 10.6 13.4 14.6Q9.6 19 2 16.4" fill="none" stroke="#B96A17" stroke-width="1.2"/><path d="M8 11.6L11 9M11 12.4L14.6 9.4" stroke="#C59A54" stroke-width="1" stroke-linecap="round"/></g>
          <path d="${hex(15, 15, 10.4, 30)}" fill="none" stroke="#8A4F14" stroke-width="1.1" stroke-linejoin="round"/><path d="M19.6 18.4L18.4 20.4" stroke="#FFF1C4" stroke-width="1.8" stroke-linecap="round"/><path d="M4.6 9.2L11.4 5" stroke="#fff" stroke-width="1.3" stroke-linecap="round"/></svg>`},
      {id: "tp-beehive-dipper", name: "Honey Dipper Clip", kind: "clip", desc: "A turned wooden dipper that hangs over the edge of the note with honey on the end.",
        svg: `<svg viewBox="0 0 20 46"><defs><linearGradient id="beehive-pin-d" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#C98F50"/><stop offset="1" stop-color="#7A4B24"/></linearGradient></defs>
          <path d="M8.6 3.4Q10 1.4 11.4 3.4L11.2 23H8.8Z" fill="url(#beehive-pin-d)" stroke="#3B2010" stroke-width="1"/><circle cx="10" cy="3.4" r="2.3" fill="url(#beehive-pin-d)" stroke="#3B2010" stroke-width="1"/>
          <path d="M5 34.6Q4.4 39 6.6 40.4Q7.6 41 7.8 42.6Q8.4 45.4 10 45.2Q11.8 45 11.8 42.4Q12 40.8 13.4 40Q15.6 38.4 15 34.4Z" fill="#EFA62C" stroke="#8A4F14" stroke-width="1"/>
          ${[[21.4, 4.6], [25, 6.4], [28.6, 7], [32.2, 6.6], [35.6, 5]].map(([y, w]) => `<rect x="${10 - w}" y="${y}" width="${w * 2}" height="2.7" rx="1.3" fill="url(#beehive-pin-d)" stroke="#3B2010" stroke-width=".9"/>`).join("")}
          <path d="M4.4 26.4H8M4 30H7.4" stroke="#F3D3A0" stroke-width=".9" stroke-linecap="round"/><path d="M8.2 39.4V41" stroke="#FFF1C4" stroke-width="1.2" stroke-linecap="round"/></svg>`}
    ],
    card: {id: "tp-beehive", name: "New Comb", desc: "Cream paper with a piece of comb growing down from the corner, ragged where the bees stopped, and honey along the bottom edge. In dark mode it is the same comb by lamplight, in tobacco brown."}
  });
})();
