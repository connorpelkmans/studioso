/* Theme Collections, New Theme Ideas batch peru (Around the World) */
(() => {
  const O = "#2B2233";
  const S2 = SOw(2);
  const lg = (id, a, b, x2 = 0, y2 = 1) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>`;
  const rg = (id, a, b, cx = .35, cy = .3) => `<defs><radialGradient id="${id}" cx="${cx}" cy="${cy}" r=".8"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient></defs>`;
  const blush = (a, b, y, rx = 2.6, ry = 1.7) => `<ellipse cx="${a}" cy="${y}" rx="${rx}" ry="${ry}" fill="#E9909A" opacity=".8"/><ellipse cx="${b}" cy="${y}" rx="${rx}" ry="${ry}" fill="#E9909A" opacity=".8"/>`;
  const smile = (x, y, w = 2.4, sw = 1.9) => `<path d="M${x - w} ${y}q${w} ${w * .8} ${w * 2} 0" fill="none" stroke="${O}" stroke-width="${sw}" stroke-linecap="round"/>`;
  const eyes = (a, b, y, r = 2.4) => `<circle cx="${a}" cy="${y}" r="${r}" fill="${O}"/><circle cx="${b}" cy="${y}" r="${r}" fill="${O}"/><circle cx="${a + .8}" cy="${y - .8}" r=".8" fill="#fff"/><circle cx="${b + .8}" cy="${y - .8}" r=".8" fill="#fff"/>`;
  const f = n => Math.round(n * 100) / 100;
  const tapeEdge = "M3 1.5H83L80 5.5L83 9.5L80 13.5L83 17.5L80 21.5L82 24.5H3L6 20.5L3 16.5L6 12.5L3 8.5L6 4.5z";
  // a stepped diamond, r half its height; a ball of yarn; a circle of fleece
  const dia = (x, y, u, c, c2) => `<path d="M${f(x - u)} ${f(y - 5 * u)}h${f(2 * u)}v${f(2 * u)}h${f(2 * u)}v${f(2 * u)}h${f(2 * u)}v${f(2 * u)}h${f(-2 * u)}v${f(2 * u)}h${f(-2 * u)}v${f(2 * u)}h${f(-2 * u)}v${f(-2 * u)}h${f(-2 * u)}v${f(-2 * u)}h${f(-2 * u)}v${f(-2 * u)}h${f(2 * u)}v${f(-2 * u)}h${f(2 * u)}z" fill="${c}"/>${c2 ? `<path d="M${f(x - u)} ${f(y - u)}h${f(2 * u)}v${f(2 * u)}h${f(-2 * u)}z" fill="${c2}"/>` : ""}`;
  const pom = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${SOw(1.6)}/><circle cx="${f(x - r * .3)}" cy="${f(y - r * .35)}" r="${f(r * .32)}" fill="#fff" opacity=".55"/>`;
  const fluff = (cx, cy, rx, ry, n, k = 1.1) => { let p = "", q = null; for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / n, x = f(cx + rx * Math.cos(a)), y = f(cy + ry * Math.sin(a)); if (!q) p = `M${x} ${y}`; else { const r = f(Math.hypot(x - q[0], y - q[1]) / 2 * k); p += `A${r} ${r} 0 0 1 ${x} ${y}`; } q = [x, y]; } return p + "Z"; };

  TP_DATA.push({
    theme: "peru",
    pack: {name: "Highland Keepsakes", items: {
      peru_llama: `${lg("peru-tp-ll", "#FFFFFF", "#EBD8B8")}
        <path d="M17 20Q11 9 15 3Q22 6 24 16Z" fill="#F6E9D2" ${SO}/><path d="M47 20Q53 9 49 3Q42 6 40 16Z" fill="#F6E9D2" ${SO}/><path d="M18 15Q16 9 17 7Q20 10 21.4 14.6ZM46 15Q48 9 47 7Q44 10 42.6 14.6Z" fill="#F2A3A0"/>
        <path d="${fluff(32, 33, 18, 20, 13)}" fill="url(#peru-tp-ll)" ${SO}/>
        <path d="${fluff(32, 17.5, 11, 6.5, 9, 1.05)}" fill="#FFFFFF" ${S2}/>
        <path d="M32 24.5Q41 25 41.4 34Q42.4 40 41.6 44.6Q40 51.6 32 51.6Q24 51.6 22.4 44.6Q21.6 40 22.6 34Q23 25 32 24.5Z" fill="#F1DAB2"/><ellipse cx="32" cy="43.6" rx="8.8" ry="7" fill="#FFF8EA"/><path d="M28.6 39.4Q32 37.4 35.4 39.4Q34.6 42.6 32 42.8Q29.4 42.6 28.6 39.4Z" fill="#5A3A3A"/><path d="M32 42.8V45M32 45Q30 47.4 28.2 46M32 45Q34 47.4 35.8 46" fill="none" stroke="${O}" stroke-width="1.7" stroke-linecap="round"/>
        ${eyes(22.6, 41.4, 32, 3)}${blush(18.6, 45.4, 38, 2.8, 1.8)}
        ${pom(12, 23, 3.8, "#B5285C")}${pom(9.6, 30.4, 3.2, "#2F8F88")}${pom(52, 23, 3.8, "#D9783A")}${pom(54.4, 30.4, 3.2, "#B5285C")}
        <path d="M17 54Q32 62 47 54L46 59Q32 66 18 59Z" fill="#B5285C" ${S2}/>${dia(25, 59, .62, "#F0D48A")}${dia(32, 60.4, .62, "#F0D48A")}${dia(39, 59, .62, "#F0D48A")}`,
      peru_citadel: `<circle cx="32" cy="32" r="28.5" fill="#CFE0D4" ${SO}/>
        <clipPath id="peru-tp-cc"><circle cx="32" cy="32" r="27.2"/></clipPath><g clip-path="url(#peru-tp-cc)">
        <path d="M0 0H64V22Q40 14 0 20Z" fill="#7FB0BA"/><path d="M40 40L50 24L54 27L60 18L66 26V44H40Z" fill="#9DB9B0"/><path d="M10 49Q19 38 22 27L25 21Q26 9 30 7Q34 6 36 11L39 14Q41 26 46 34Q48 43 56 49Z" fill="#6A8245" ${S2}/><path d="M31 7Q29 15 32 21L28 29L31 37L27 49H11Q19 38 22 27L25 21Q26 9 31 7Z" fill="#3F5C3A"/><path d="M36 11L39 14Q41 26 46 34Q48 43 56 49H47Q43 38 38 30Q37 20 36 11Z" fill="#A9A757"/><path d="M33 12Q35 18 34 23L37 30L35 35L32 27Z" fill="#C6BA9E"/>
        <path d="M-2 36Q8 32 14 35L20 33Q26 36 21 39L12 40Q4 43 -2 41ZM66 31Q56 28 51 32L45 32Q42 35 49 37L56 40L66 38Z" fill="#F5F1E4"/>
        <path d="M0 46Q32 37 64 46V64H0Z" fill="#8F9A4C" ${S2}/><path d="M0 50Q32 42 64 50V52.800Q32 45 0 52.800ZM0 56Q32 49 64 55.600V58.200Q32 52 0 58.600Z" fill="#B7A98C"/><path d="M0 52.800Q32 45 64 52.800V55.600Q32 49 0 56Z" fill="#B5AC5E"/>
        <path d="M13 45.600V39L17.600 34.400L22 38.600V45ZM40 44V41.600L43 38.600L46 36.400L48.600 38.800V45Z" fill="#E4D6B6" ${SOw(1.5)}/><path d="M25.600 43.600V37.600L30 37L31.400 39.200L35.600 38.800V43.400Z" fill="#CDBE9E" ${SOw(1.5)}/><path d="M16.200 45.200V41H18.800V45ZM27.600 43.400V40H30V43.400ZM43.400 44.400V41.400H45.600V44.600Z" fill="${O}"/></g>
        <circle cx="32" cy="32" r="28.5" fill="none" ${SO}/>`,
      peru_condor: `${lg("peru-tp-cw", "#4A4660", "#221E30")}
        <path d="M31 26Q22 12 8 9L3 5L4 11L0 12L4 16L0.5 18L6 21L4 24L11 25.5L10 28.5Q20 32 28 36ZM33 26Q42 12 56 9L61 5L60 11L64 12L60 16L63.5 18L58 21L60 24L53 25.5L54 28.5Q44 32 36 36Z" fill="url(#peru-tp-cw)" ${SO}/>
        <path d="M27 27Q19 18 11 15.5L13 19.5L16 20L16.5 23L20 23.5L21 26.5L25 27L27 31ZM37 27Q45 18 53 15.5L51 19.5L48 20L47.5 23L44 23.5L43 26.5L39 27L37 31Z" fill="#FFFFFF"/>
        <path d="M26 50L22 60L28 57L32 62L36 57L42 60L38 50Z" fill="#3A364E" ${S2}/>
        <path d="M23 34Q23 24 32 24Q41 24 41 34Q41 54 32 55Q23 54 23 34Z" fill="url(#peru-tp-cw)" ${SO}/>
        <path d="${fluff(32, 29, 8.6, 4, 11)}" fill="#FFFFFF" ${S2}/>
        <path d="M24.5 20Q24.5 10.5 32 10.5Q39.5 10.5 39.5 20Q39.5 28 32 28Q24.5 28 24.5 20Z" fill="#F0A48E" ${SO}/><path d="M28 11.5Q29 5.5 32 7Q35 5 36 11.5Q32 13.5 28 11.5Z" fill="#B84A46" ${SOw(1.6)}/>
        <path d="M28.8 21Q32 18.5 35.2 21L32.6 27.5Q32 28.5 31.4 27.5Z" fill="#FFF0C8" ${SOw(1.6)}/>${eyes(28, 36, 17.6, 1.9)}`,
      peru_chullo: `${lg("peru-tp-ch", "#C93A6C", "#8E1D48")}
        <path d="M14 38L10 55Q9.5 60 13 60Q18 58 21 46L22 38ZM50 38L54 55Q54.5 60 51 60Q46 58 43 46L42 38Z" fill="#2F8F88" ${SO}/><path d="M13 51L18.6 51M12.2 55L16 55M51 51L45.4 51M51.8 55L48 55" stroke="#F0D48A" stroke-width="1.8"/>
        <path d="M10 40Q10 20 26 13L32 9L38 13Q54 20 54 40Q32 47 10 40Z" fill="url(#peru-tp-ch)" ${SO}/>
        <clipPath id="peru-tp-cp"><path d="M10 40Q10 20 26 13L32 9L38 13Q54 20 54 40Q32 47 10 40Z"/></clipPath><g clip-path="url(#peru-tp-cp)"><path d="M8 34Q32 41 56 34V44Q32 50 8 44Z" fill="#D9783A"/><path d="M11 25Q32 31 53 25L55 33Q32 40 9 33Z" fill="#54305F"/><path d="M11 25Q32 31 53 25M9 33Q32 40 55 33" fill="none" stroke="#FFF6E6" stroke-width="1.5"/>${[[16, 31], [24, 33], [32, 33.6], [40, 33], [48, 31]].map(([x, y], i) => dia(x, y - .8, .66, i % 2 ? "#2F8F88" : "#F0D48A")).join("")}<path d="M9 40L14 37.5L18 42L23 39L28 43.5L32 40L36 43.5L41 39L46 42L50 37.5L55 40" fill="none" stroke="#FFF6E6" stroke-width="1.8" stroke-linejoin="round"/></g>
        <path d="M10 40Q10 20 26 13L32 9L38 13Q54 20 54 40Q32 47 10 40Z" fill="none" ${SO}/><path d="M17 26Q19 20 25 17" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".7"/>
        ${pom(32, 8, 5.6, "#E0B045")}${pom(11, 60, 3.4, "#B5285C")}${pom(53, 60, 3.4, "#B5285C")}`,
      peru_panpipe: `${lg("peru-tp-pp", "#F8DC96", "#C98F3E", 1, 0)}
        <g transform="rotate(-8 32 34)">${[[8, 50], [15, 45], [22, 40], [29, 35], [36, 30], [43, 25], [50, 20]].map(([x, h]) => `<rect x="${x}" y="8" width="7" height="${h}" rx="2.2" fill="url(#peru-tp-pp)" ${S2}/><ellipse cx="${x + 3.5}" cy="10.5" rx="2" ry="1.2" fill="#6A4214"/>`).join("")}
        <path d="M6.5 16.5H58.5V24.5H6.5Z" fill="#B5285C" ${S2}/><path d="M7.5 17.8H57.5M7.5 23.2H57.5" stroke="#F0D48A" stroke-width="1.3"/>${[13, 22.5, 32, 41.5, 51].map((x, i) => dia(x, 20.5, .44, i % 2 ? "#A8D8CE" : "#FFF6E6")).join("")}</g>
        <path d="M6 24Q1 32 6 40" fill="none" stroke="${O}" stroke-width="4" stroke-linecap="round"/><path d="M6 24Q1 32 6 40" fill="none" stroke="#2F8F88" stroke-width="1.9" stroke-linecap="round"/>${pom(6.5, 42, 3.2, "#D9783A")}`,
      peru_cantuta: `${lg("peru-tp-cf", "#E08A3C", "#BF2A4E")}
        <path d="M10 6Q26 4 34 14" fill="none" stroke="${O}" stroke-width="5.2" stroke-linecap="round"/><path d="M10 6Q26 4 34 14" fill="none" stroke="#55703A" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M30 12Q34 2 48 4Q44 14 32 14ZM28 14Q14 10 6 18Q14 26 28 18Z" fill="#6F8B45" ${S2}/><path d="M33 12Q38 7 44 6M25 15.5Q17 15 11 18" fill="none" stroke="#3E5A30" stroke-width="1.3" stroke-linecap="round"/>
        <path d="M22 18L27 17L26 38Q34 38 34 45Q29 43.5 27 49Q22 45 17 49.5Q16 44 10 45Q11 38 19 38Z" fill="url(#peru-tp-cf)" ${SO}/><path d="M36 15L41 14.5L45.5 34Q53 32 54.5 39Q49 39 48.5 45Q42.5 42.5 38.5 48Q36.5 42.5 31 44.5" fill="url(#peru-tp-cf)" ${SO}/>
        <path d="M36 15L41 14.5L45.5 34Q53 32 54.5 39Q49 39 48.5 45Q42.5 42.5 38.5 48Q36.5 42.5 34 44Q34 38 37.5 36Z" fill="url(#peru-tp-cf)"/><path d="M36 15L37.8 36M22 18L20.5 36" stroke="#FFD0A0" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>
        <path d="M21 17Q24.5 21 28 17M35 15Q38.5 18.5 42 14.5" fill="none" stroke="#55703A" stroke-width="3" stroke-linecap="round"/><path d="M20 48L18.5 55M23 47V56M42 45.5L41 53M45 44.5L46.5 52" stroke="${O}" stroke-width="1.5" stroke-linecap="round"/><g fill="#F0D48A" ${SOw(1)}><circle cx="18.5" cy="56" r="1.7"/><circle cx="23" cy="57" r="1.7"/><circle cx="41" cy="54" r="1.7"/><circle cx="46.5" cy="53" r="1.7"/></g>`,
      peru_potato: `${rg("peru-tp-pt", "#8A62A0", "#53305F")}
        <path d="M8 36Q6 18 24 13Q44 7 54 24Q61 40 48 51Q34 60 18 53Q9 48 8 36Z" fill="url(#peru-tp-pt)" ${SO}/>
        <path d="M16 27Q20 20 28 18.5" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".6"/>
        <path d="M42 17.5q2 1.6 4 .6M50 36q1.8 -1 3 .6M15 45q2 .4 2.6 2.2M34 53q1.8 -1 3.4 0M10.5 34q1.4 -1 2.6 0" fill="none" stroke="#38203F" stroke-width="1.8" stroke-linecap="round"/>
        ${eyes(25, 39, 33, 3)}${blush(20, 44, 39, 3, 2)}${smile(32, 38.6, 2.8, 1.9)}
        <path d="M46 14Q46 5 54 3Q58 9 49 15Z" fill="#6F8B45" ${S2}/><path d="M45 14Q38 8 40 3Q46 4 47 13Z" fill="#94A455" ${S2}/>`,
      peru_chuno: `<path d="M20 25Q8 31 7 45Q7 59 24 60.600Q43 61.600 47 50Q50 36 36 25Z" fill="#C8A574" ${SO}/><path d="M36 25Q50 36 47 50Q43 61.600 24 60.600Q38 56 39 44Q39 33 31 25Z" fill="#9C7A4E"/><path d="M13 36l5 3M11 45l5.600 1.400M14 53.600l5-1.600M24 33l1 5M31 36l-1.600 5M26 46l5 1M23 55l5-1.600M36 48l4 2M34 55l4 1" stroke="#7E5E38" stroke-width="1.700" stroke-linecap="round"/>
        <path d="M19 26Q12 17 9 15Q17 13 22 16Q25 9 30 8Q31 14 34 15Q40 12 46 14Q40 19 37 26Q28 30 19 26Z" fill="#DDBE8C" ${SO}/><path d="M22 18Q24 22 23 25M31 16Q30 21 31 25.400" fill="none" stroke="#9C7A4E" stroke-width="1.700" stroke-linecap="round"/><path d="M18.600 24Q28 28.600 37.600 24.400L37 28.600Q28 32.400 19 28.200Z" fill="#B5285C" ${SOw(1.8)}/><path d="M37 26.600Q45 24 46 31" fill="none" stroke="${O}" stroke-width="4.200" stroke-linecap="round"/><path d="M37 26.600Q45 24 46 31" fill="none" stroke="#D98A3E" stroke-width="1.800" stroke-linecap="round"/>
        <path d="M43 50.600Q44 44.600 50.600 45Q58.600 45.400 59 51.600Q58.600 58.600 51.600 59.600Q43 60 43 50.600Z" fill="#4A3F48" ${SO}/><path d="M47 49.600l3 1.400M52.600 48.600l-.6 3M47.600 55.600l3.400-1M54.600 54l1.600 1.600" stroke="#8A7C82" stroke-width="1.700" stroke-linecap="round"/><path d="M38 57Q41 54.600 44.600 56.600Q47 60 43.400 62Q38 62.600 37.200 60Q37 58 38 57Z" fill="#6A5C62" ${S2}/>`
    }},
    pins: [
      {id: "tp-peru-llama", name: "Llama Pin", kind: "badge", desc: "An enamel llama on its way uphill, cloth on its back and a tassel in its ear.",
        svg: `<svg viewBox="0 0 30 30"><defs><linearGradient id="peru-pin-l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFDF6"/><stop offset="1" stop-color="#E6CFA6"/></linearGradient></defs>
          <path d="M5.4 3L6.8 5.6L8.6 3L9.4 6.4Q11.2 7.8 11 10.6L11.4 14Q15.4 12.2 20.6 13Q25.6 13.2 26.6 16.4Q27 19 25.4 20.4V27.6H22.2V22H14.6V27.6H11.4V21.4Q7 20.4 6.6 16L6.4 11.2L2.8 10.6Q2 7.8 4.6 6.8Z" fill="url(#peru-pin-l)" stroke="#5A4030" stroke-width="1.1" stroke-linejoin="round"/>
          <path d="M14 12.6H21.4V19.6H14Z" fill="#B5285C"/><path d="M15.6 12.6V19.6M19.8 12.6V19.6" stroke="#2F8F88" stroke-width="1.2"/><path d="M17.7 14L19 16.1L17.7 18.2L16.4 16.1Z" fill="#F0D48A"/><path d="M14 19.6V21M15.8 19.6V21M17.7 19.6V21M19.6 19.6V21M21.4 19.6V21" stroke="#D9783A" stroke-width="1"/>
          <circle cx="6.2" cy="8.6" r=".9" fill="#2B2233"/><circle cx="9.8" cy="7" r="1.3" fill="#B5285C"/><circle cx="10.2" cy="9.4" r="1.1" fill="#D9783A"/><path d="M7 14Q9.2 15.6 11.4 14.2" fill="none" stroke="#B5285C" stroke-width="1.4"/></svg>`},
      {id: "tp-peru-weave", name: "Woven Band Tape", kind: "tape", desc: "Tape woven like the strap of a carrying cloth, in cochineal red, with one row of stepped diamonds.",
        svg: `<svg viewBox="0 0 86 26"><defs><clipPath id="peru-pin-tc"><path d="${tapeEdge}"/></clipPath></defs>
          <g clip-path="url(#peru-pin-tc)" opacity=".96"><rect width="86" height="26" fill="#B5285C"/><rect width="86" height="4.4" fill="#54305F"/><rect y="21.6" width="86" height="4.4" fill="#54305F"/><rect y="4.4" width="86" height="1.5" fill="#E0B045"/><rect y="20.1" width="86" height="1.5" fill="#E0B045"/>
          ${Array.from({length: 8}, (_, i) => dia(f(5 + i * 11), 13, 1.16, i % 2 ? "#2F8F88" : "#FFF6E6", i % 2 ? "#F0D48A" : "#B5285C")).join("")}
          ${Array.from({length: 15}, (_, i) => `<path d="M${i * 6} 3.4l3 -2.2l3 2.2M${i * 6} 24.6l3 -2.2l3 2.2" fill="none" stroke="#D9783A" stroke-width="1.2"/>`).join("")}</g></svg>`}
    ],
    card: {id: "tp-peru", name: "Highland Keepsakes", desc: "Cream card with cantuta flowers hanging in from the corner, a llama on the top terrace and a strip of weaving along the edge. After dark the hill goes blue-green."}
  });
})();
