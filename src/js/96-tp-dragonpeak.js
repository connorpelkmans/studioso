/* ===== module: 96-tp-dragonpeak.js ===== */
/* Theme Collection, Early Supporters: Dragon's Peak's stickers, pins and flashcard style. Like the theme, they're only for Founders
   and Early Supporters: 96-tp-zreg.js marks them `exclusive` (FOUNDER_EXCLUSIVE), so they're never sold and never part of Pro. */
(() => {
  const O = "#2B2233";
  const S2 = SOw(2);
  const lg = (id, a, b, x2 = 0, y2 = 1) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>`;
  const rg = (id, a, b, cx = .35, cy = .3) => `<defs><radialGradient id="${id}" cx="${cx}" cy="${cy}" r=".8"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient></defs>`;
  const T = (t, x, y, sz, c, w) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Lexend,Arial Rounded MT Bold,Arial,sans-serif" font-weight="800" font-size="${sz}" fill="${c}"${w ? ` textLength="${w}" lengthAdjust="spacingAndGlyphs"` : ""}>${t}</text>`;
  const f1 = v => +v.toFixed(1);
  const spark = (x, y, s, c) => `<path d="M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}z" fill="${c}"/>`;
  const blush = (a, b, y, rx = 2.6, ry = 1.7) => `<ellipse cx="${a}" cy="${y}" rx="${rx}" ry="${ry}" fill="#FF8FA8" opacity=".8"/><ellipse cx="${b}" cy="${y}" rx="${rx}" ry="${ry}" fill="#FF8FA8" opacity=".8"/>`;
  const smile = (x, y, w = 2.4, sw = 1.9) => `<path d="M${x - w} ${y}q${w} ${w * .8} ${w * 2} 0" fill="none" stroke="${O}" stroke-width="${sw}" stroke-linecap="round"/>`;
  const tube = (d, c, w, ow = w + 3.6, cap = "round") => `<path d="${d}" fill="none" stroke="${O}" stroke-width="${ow}" stroke-linecap="${cap}" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="${cap}" stroke-linejoin="round"/>`;
  const tapeEdge = "M3 1.5H83L80 5.5L83 9.5L80 13.5L83 17.5L80 21.5L82 24.5H3L6 20.5L3 16.5L6 12.5L3 8.5L6 4.5z";
  // circles drawn as one shape: outlined, then filled again so only the outside edge keeps its line
  const blob = (cs, fill, w = 2.5) => cs.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${SOw(w)}/>`).join("") + cs.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`).join("");
  // a five-petal plum blossom
  const plum = (cx, cy, R, c, w = 2, face) => { const ps = [0, 1, 2, 3, 4].map(i => { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; return [f1(cx + Math.cos(a) * R * .52), f1(cy + Math.sin(a) * R * .52), f1(R * .5)]; });
    return blob(ps, c, w) + (face ? `<circle cx="${cx}" cy="${cy}" r="${f1(R * .3)}" fill="#FFE2EA"/>` : `<circle cx="${cx}" cy="${cy}" r="${f1(R * .24)}" fill="#FFD25A"/>` + [0, 1, 2, 3, 4].map(i => { const a = -Math.PI / 2 + (i + .5) * 2 * Math.PI / 5; return `<circle cx="${f1(cx + Math.cos(a) * R * .38)}" cy="${f1(cy + Math.sin(a) * R * .38)}" r="${f1(R * .06 + .3)}" fill="#C8362E"/>`; }).join("")); };
  // a curl, as on the lucky clouds (xiangyun)
  const curl = (cx, cy, r, turns = 1.25, dir = 1, a0 = 0) => "M" + Array.from({length: 25}, (_, i) => { const t = i / 24, a = a0 + dir * t * turns * Math.PI * 2, d = r * (1 - t * .82); return `${f1(cx + Math.cos(a) * d)} ${f1(cy + Math.sin(a) * d)}`; }).join("L");
  const JADE = ["#9FEBC6", "#3E9E74"], RED = ["#F0604E", "#C2302A"];

  TP_DATA.push({
    theme: "dragonpeak",
    pack: {name: "Dragon's Hoard", items: {
      dp_dragon: `${lg("dp-tp-dr", ...JADE)}${lg("dp-tp-bl", "#FFF6D8", "#F6DCA8")}${rg("dp-tp-pr", "#FFFFFF", "#E6D2A8")}
        <circle cx="14" cy="52" r="8.4" fill="#FFE58A" opacity=".55"/><circle cx="14" cy="52" r="7.2" fill="#F2B84A" ${SOw(1.4)}/>
        <circle cx="14" cy="52" r="5.6" fill="url(#dp-tp-pr)" ${S2}/><circle cx="12.4" cy="50.4" r="1.3" fill="#fff"/>
        <path d="M44 58.4L45.6 62L48 58.6M55.6 54.4L59.6 56.4L58.4 52.6M59.2 44.6L62.6 42.6L59 41" fill="#F2B84A" ${SOw(1.2)}/>
        <path d="M33 40C35 53 46 59 54 53C60 48 58 39 51 39C46 39 45 45 49 47" fill="none" stroke="${O}" stroke-width="12.4" stroke-linecap="round"/>
        <path d="M33 40C35 53 46 59 54 53C60 48 58 39 51 39C46 39 45 45 49 47" fill="none" stroke="#4FB585" stroke-width="8.8" stroke-linecap="round"/>
        <path d="M33 40C35 53 46 59 54 53C60 48 58 39 51 39C46 39 45 45 49 47" fill="none" stroke="#FFF0C4" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="3 2.2"/>
        <path d="M49 47Q53 50 52 54Q56 50 53 46Z" fill="#F2B84A" ${SOw(1.2)}/>
        <path d="M38.6 45.4Q36 50 31.6 50.6" fill="none" stroke="${O}" stroke-width="6" stroke-linecap="round"/><path d="M38.6 45.4Q36 50 31.6 50.6" fill="none" stroke="#4FB585" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M30.4 49L28 48.4M30.6 51.2L28.2 52.2" stroke="${O}" stroke-width="1.2" stroke-linecap="round"/>
        <path d="M40 15Q48 12 50 18Q46 18 48 23Q44 22 44 27Q40 24 40 15Z" fill="#E2453A" ${SOw(1.6)}/>
        <path d="M16 15Q8 12 6 18Q10 18 8 23Q12 22 12 27Q16 24 16 15Z" fill="#E2453A" ${SOw(1.6)}/>
        <path d="M18 13Q16 5 22 3Q20 8 23.6 10.6Q24 5 28.4 4.6Q25.6 9 26.4 12.6Z" fill="#F2B84A" ${SOw(1.4)}/>
                <path d="M36.4 12.6Q38 5 33.4 3Q35 8 31.6 10.4" fill="#F2B84A" ${SOw(1.4)}/>
        <circle cx="28" cy="25" r="14.4" fill="url(#dp-tp-dr)" ${SO}/>
        <path d="M24.6 11.4L26.2 8.4L28 11L29.8 8.4L31.4 11.4" fill="#F2B84A" ${SOw(1.1)}/>
        <ellipse cx="28" cy="32.6" rx="7.6" ry="5" fill="url(#dp-tp-bl)" ${S2}/>
        <circle cx="25.6" cy="31.4" r=".9" fill="${O}"/><circle cx="30.4" cy="31.4" r=".9" fill="${O}"/>
        <path d="M20.6 32Q14 31 11 35.4Q9.4 38 12 38.6M35.4 32Q41 30.4 44 33" fill="none" stroke="#E2A030" stroke-width="1.5" stroke-linecap="round"/>
        ${EYES(22.6, 33.4, 23.4, 2.6)}${blush(18.6, 37.4, 28, 2, 1.3)}${smile(28, 34.4, 1.6, 1.4)}
        ${spark(56, 10, 3.2, "#FFE27A")}${spark(6, 30, 2.4, "#FFF3B0")}${spark(24, 46, 2.4, "#FFE27A")}`,
      dp_pagoda: `${lg("dp-tp-wl", "#E8503E", "#B82C26")}${lg("dp-tp-rf", "#4FA880", "#2A7656")}
        <path d="M32 2.6V11" stroke="${O}" stroke-width="1.8"/><circle cx="32" cy="4" r="2" fill="#F2B84A" ${SOw(1.2)}/><circle cx="32" cy="8.4" r="1.6" fill="#F2B84A" ${SOw(1.1)}/>
        <rect x="23" y="19" width="18" height="9" fill="url(#dp-tp-wl)" ${S2}/><circle cx="32" cy="23.4" r="2" fill="#FFD25A" ${SOw(1)}/>
        <path d="M13 19.4Q23 19 32 11Q41 19 51 19.4Q48 22.4 44 21.4H20Q16 22.4 13 19.4Z" fill="url(#dp-tp-rf)" ${SO}/>
        <rect x="19" y="33" width="26" height="10" fill="url(#dp-tp-wl)" ${S2}/>
        <path d="M7 33.4Q21 33 32 25.6Q43 33 57 33.4Q54 36.6 49 35.4H15Q10 36.6 7 33.4Z" fill="url(#dp-tp-rf)" ${SO}/>
        <circle cx="32" cy="38.4" r="1.9" fill="#FFD25A" ${SOw(1)}/>
        <rect x="15" y="48" width="34" height="11" fill="url(#dp-tp-wl)" ${S2}/>
        <path d="M3 48.4Q19 48 32 40.6Q45 48 61 48.4Q58 51.6 53 50.4H11Q6 51.6 3 48.4Z" fill="url(#dp-tp-rf)" ${SO}/>
        <rect x="10" y="58.4" width="44" height="3.6" rx="1" fill="#C8BAB0" ${S2}/>
        ${EYES(27, 37, 53.6, 2)}${smile(32, 56, 1.8, 1.5)}<ellipse cx="23.4" cy="56.2" rx="1.8" ry="1.1" fill="#FF8FA8" opacity=".85"/><ellipse cx="40.6" cy="56.2" rx="1.8" ry="1.1" fill="#FF8FA8" opacity=".85"/>
        <path d="M13 19.4l-1.4 -2.2M51 19.4l1.4 -2.2M7 33.4l-1.4 -2.2M57 33.4l1.4 -2.2M3 48.4l-1.4 -2.2M61 48.4l1.4 -2.2" stroke="${O}" stroke-width="1.8" stroke-linecap="round"/>`,
      dp_lantern: `${rg("dp-tp-ln", "#FF8A6A", "#C82A24", .4, .36)}
        <path d="M32 1.6V9" stroke="${O}" stroke-width="1.8" stroke-linecap="round"/>
        <rect x="23.4" y="8" width="17.2" height="5.4" rx="1.6" fill="#F2B84A" ${SO}/>
        <ellipse cx="32" cy="32.4" rx="21.6" ry="19.4" fill="url(#dp-tp-ln)" ${SO}/>
        <path d="M32 13.4V51.4M22.4 15Q13.6 32.4 22.4 49.8M41.6 15Q50.4 32.4 41.6 49.8" fill="none" stroke="#9E2420" stroke-width="1.3" opacity=".55"/>
        <ellipse cx="20" cy="24" rx="3.4" ry="5.6" fill="#fff" opacity=".28" transform="rotate(24 20 24)"/>
        <rect x="23.4" y="50.6" width="17.2" height="5.4" rx="1.6" fill="#F2B84A" ${SO}/>
        <path d="M32 56V58" stroke="${O}" stroke-width="1.8"/><path d="M28.4 58H35.6L34.8 63H29.2Z" fill="#F2B84A" ${SOw(1.6)}/>
        <path d="M30.6 59.4V62.4M32 59.4V62.4M33.4 59.4V62.4" stroke="#C8862A" stroke-width=".8"/>
        ${EYES(25, 39, 31, 2.5)}${blush(20.4, 43.6, 36, 2.3, 1.5)}${smile(32, 36.2, 2.2, 1.7)}
        ${spark(56, 10, 3.2, "#FFE27A")}${spark(8, 50, 2.6, "#FFE27A")}`,
      dp_gate: `${lg("dp-tp-gt", "#E8503E", "#B82C26")}${lg("dp-tp-gr", "#4FA880", "#2A7656")}${lg("dp-tp-pl", "#FFE79A", "#E8A83A")}
        <rect x="14.6" y="22" width="7.4" height="35" fill="url(#dp-tp-gt)" ${SO}/><rect x="42" y="22" width="7.4" height="35" fill="url(#dp-tp-gt)" ${SO}/>
        <rect x="12" y="55" width="12.6" height="5.6" rx="1.2" fill="#5A4A48" ${S2}/><rect x="39.4" y="55" width="12.6" height="5.6" rx="1.2" fill="#5A4A48" ${S2}/>
        <rect x="9" y="34" width="46" height="5" rx="1" fill="url(#dp-tp-gt)" ${SO}/>
        <rect x="7" y="17.6" width="50" height="6.4" rx="1" fill="url(#dp-tp-gt)" ${SO}/>
        <path d="M3 15Q18 17 32 11.6Q46 17 61 15Q59 19.4 53 19.4H11Q5 19.4 3 15Z" fill="url(#dp-tp-gr)" ${SO}/>
        <path d="M3 15l-1 -2.6M61 15l1 -2.6" stroke="${O}" stroke-width="1.8" stroke-linecap="round"/>
        <rect x="25" y="21.4" width="14" height="15.6" rx="2" fill="url(#dp-tp-pl)" ${SOw(1.8)}/>
        ${EYES(28.8, 35.2, 27.6, 1.7)}${smile(32, 30.6, 1.5, 1.3)}
        ${plum(9, 46, 6, "#FFC4D6", 1.4)}${plum(56, 44, 5, "#FFE2EC", 1.3)}`,
      dp_plum: `${tube("M6 60Q18 48 28 41Q42 31 57 9", "#7A4A30", 4.2)}${tube("M29 41Q37 47 46 47", "#7A4A30", 2.6)}${tube("M44 24Q50 26 55 32", "#7A4A30", 2.2)}
        ${plum(55, 33, 9, "#FFD6E2", 1.6)}${plum(47, 48, 8, "#FFC4D6", 1.6)}
        <ellipse cx="57.4" cy="8.4" rx="3.4" ry="4" fill="#F48AA8" ${SOw(1.4)}/>
        ${plum(25, 28, 22, "#FFB8CC", 2.4, 1)}
        ${EYES(19.6, 30.4, 26.6, 2.1)}${blush(16.6, 33.4, 31, 1.9, 1.2)}${smile(25, 31.6, 1.7, 1.5)}`,
      dp_panda: `${lg("dp-tp-pd", "#EE7E40", "#C44E1E")}
        <path d="M9 24C6 14 9 6 14 5C19 5 24 10 25 15Z" fill="url(#dp-tp-pd)" ${SO}/><path d="M55 24C58 14 55 6 50 5C45 5 40 10 39 15Z" fill="url(#dp-tp-pd)" ${SO}/>
        <path d="M12 19C11 13 12 9.6 14.6 9.4C17 9.6 19.6 12 20.4 15Z" fill="#3A2220"/><path d="M52 19C53 13 52 9.6 49.4 9.4C47 9.6 44.4 12 43.6 15Z" fill="#3A2220"/>
        <path d="M32 12C47 12 57 22 57 34C57 47 46 55 32 55C18 55 7 47 7 34C7 22 17 12 32 12Z" fill="url(#dp-tp-pd)" ${SO}/>
        <ellipse cx="22.4" cy="23.6" rx="4.4" ry="2.6" fill="#FFF6EE"/><ellipse cx="41.6" cy="23.6" rx="4.4" ry="2.6" fill="#FFF6EE"/>
        <path d="M14 38C14 31 23 30 32 34C41 30 50 31 50 38C50 46 42 51 32 51C22 51 14 46 14 38Z" fill="#FFF6EE" ${S2}/>
        <path d="M23.4 34Q22.6 38.6 19.6 41.6M40.6 34Q41.4 38.6 44.4 41.6" fill="none" stroke="#8A3412" stroke-width="2.4" stroke-linecap="round"/>
        ${EYES(24, 40, 30.4, 2.6)}
        <ellipse cx="32" cy="38.6" rx="3" ry="2.1" fill="${O}"/>
        <path d="M32 40.6V42.2M32 42.2Q30 44.4 27.8 42.8M32 42.2Q34 44.4 36.2 42.8" fill="none" stroke="${O}" stroke-width="1.5" stroke-linecap="round"/>
        ${blush(18.6, 45.4, 44, 2.2, 1.4)}`,
      dp_cloud: `${lg("dp-tp-cl", "#FFFFFF", "#D8F4E8")}
        ${blob([[17, 39, 10], [29, 30, 13], [44, 31, 11.4], [53, 40, 7.4], [33, 42, 11]], "url(#dp-tp-cl)")}
        <path d="${curl(17, 39, 6, 1.2, -1, 0)}" fill="none" stroke="#E2A93A" stroke-width="1.6" stroke-linecap="round"/>
        <path d="${curl(46, 31.4, 6.6, 1.2, 1, Math.PI)}" fill="none" stroke="#E2A93A" stroke-width="1.6" stroke-linecap="round"/>
        <path d="${curl(53, 41, 4, 1.1, 1, Math.PI / 2)}" fill="none" stroke="#E2A93A" stroke-width="1.4" stroke-linecap="round"/>
        ${EYES(27, 36.4, 34, 2.3)}${blush(23.4, 40, 38.4, 2, 1.3)}${smile(31.7, 38.4, 2, 1.6)}
        ${spark(10, 14, 3.2, "#FFE27A")}${spark(56, 14, 2.6, "#9FEBC6")}`,
      dp_badge: `${lg("dp-tp-bd", "#E0483C", "#A62822")}${rg("dp-tp-pr", "#FFFFFF", "#F2B84A", .36, .3)}
        <rect x="3" y="14" width="58" height="36" rx="10" fill="url(#dp-tp-bd)" ${SO}/>
        <path d="M6 18H58M6 46H58" stroke="#F2C14E" stroke-width="1.6" stroke-dasharray="3 2"/>
        ${T("DRAGON", 26, 30, 9.6, "#FFE08A", 34)}${T("MODE!", 26, 42.4, 10.6, "#FFFFFF", 30)}
        <circle cx="50.4" cy="32" r="6.6" fill="url(#dp-tp-pr)" ${SOw(1.6)}/>${spark(50.4, 21.6, 2.6, "#FFE27A")}
        ${spark(9, 10, 3.4, "#FFE27A")}${spark(56, 56, 3, "#9FEBC6")}`
    }},
    pins: [
      {id: "tp-dragonpeak-jade", name: "Jade Disc Pin", kind: "badge", desc: "A round jade disc carved with a ring of clouds, tied with a little red knot.",
        svg: `<svg viewBox="0 0 30 30"><defs><radialGradient id="dp-tpp-j" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#B8F2D6"/><stop offset="1" stop-color="#2E8A62"/></radialGradient></defs>
          <path d="M15 1.6L17.4 4L15 6.4L12.6 4Z" fill="#D8362E" stroke="#5A1A14" stroke-width=".7"/><path d="M13.6 5.6L12 9M16.4 5.6L18 9" stroke="#D8362E" stroke-width="1.2" stroke-linecap="round"/>
          <circle cx="15" cy="17" r="11.4" fill="url(#dp-tpp-j)" stroke="#164A34" stroke-width="1.1"/>
          <circle cx="15" cy="17" r="3.8" fill="#1E5E44" stroke="#164A34" stroke-width=".8"/>
          <circle cx="15" cy="17" r="7.6" fill="none" stroke="#E6FFF2" stroke-width=".9" stroke-dasharray="2.2 1.6" opacity=".8"/>
          <ellipse cx="10.4" cy="11.6" rx="2.4" ry="1.2" fill="#fff" opacity=".55" transform="rotate(-34 10.4 11.6)"/></svg>`},
      {id: "tp-dragonpeak-washi", name: "Plum Blossom Washi", kind: "tape", desc: "Red washi tape with white plum blossoms and little gold lucky clouds.",
        svg: `<svg viewBox="0 0 86 26"><path d="${tapeEdge}" fill="#D23A30" opacity=".94"/>
          ${[[18, 13, 9], [46, 11, 8], [70, 14, 9]].map(([x, y, R]) => { const ps = [0, 1, 2, 3, 4].map(i => { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; return `<circle cx="${f1(x + Math.cos(a) * R * .5)}" cy="${f1(y + Math.sin(a) * R * .5)}" r="${f1(R * .45)}" fill="#FFF4F6"/>`; }).join(""); return ps + `<circle cx="${x}" cy="${y}" r="${f1(R * .2)}" fill="#F2B84A"/>`; }).join("")}
          ${[[32, 18], [58, 8]].map(([x, y]) => `<path d="${curl(x, y, 3.4, 1.15, 1, 0)}" fill="none" stroke="#F2C14E" stroke-width="1.1" stroke-linecap="round"/>`).join("")}
          <path d="M6 3.6H80M6 22.4H80" stroke="#F2C14E" stroke-width=".7" opacity=".7"/></svg>`}
    ],
    card: {id: "tp-dragonpeak", name: "Imperial Lacquer", desc: "Red lacquer and gold: a band of gold dragon scales with the flaming pearl at its centre, gold lucky clouds in the corners and rolling gold waves along the bottom. Red-black lacquer in dark mode."}
  });
})();
/* end of module 96-tp-dragonpeak.js */
