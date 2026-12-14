/* ===== module: 96-tp-pointgrey.js ===== */
/* Theme Collection, Around the World */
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
  const tapeEdge = "M3 1.5H83L80 5.5L83 9.5L80 13.5L83 17.5L80 21.5L82 24.5H3L6 20.5L3 16.5L6 12.5L3 8.5L6 4.5z";
  // a red oak leaf pointing up
  const LEAF = [[0, -1], [.16, -.62], [.5, -.72], [.3, -.36], [.62, -.22], [.3, -.02], [.48, .22], [.14, .3], [.05, .85], [-.05, .85], [-.14, .3], [-.48, .22], [-.3, -.02], [-.62, -.22], [-.3, -.36], [-.5, -.72], [-.16, -.62]];
  const oak = (x, y, s, fill, sw = 1.6, a = 0) => { const c = Math.cos(a * Math.PI / 180), n = Math.sin(a * Math.PI / 180);
    return `<path d="M${LEAF.map(([u, v]) => `${f1(x + (u * c - v * n) * s)} ${f1(y + (u * n + v * c) * s)}`).join("L")}Z" fill="${fill}" ${sw ? SOw(sw) : ""}/>`; };
  // a pointed arch, w wide and h tall, standing on (x, y)
  const arch = (x, y, w, h) => `M${f1(x - w / 2)} ${y}V${f1(y - h + w * .7)}Q${f1(x - w / 2)} ${f1(y - h + w * .2)} ${x} ${f1(y - h)}Q${f1(x + w / 2)} ${f1(y - h + w * .2)} ${f1(x + w / 2)} ${f1(y - h + w * .7)}V${y}Z`;

  TP_DATA.push({
    theme: "pointgrey",
    pack: {name: "Main Mall", items: {
      pointgrey_leaf: `${rg("pointgrey-tp-lf", "#F07A44", "#B8342A", .4, .3)}
        ${oak(32, 30, 27, "url(#pointgrey-tp-lf)", 2.4)}
        <path d="M32 52V60" stroke="${O}" stroke-width="3.6" stroke-linecap="round"/><path d="M32 52V60" stroke="#7A3A22" stroke-width="1.6" stroke-linecap="round"/>
        <circle cx="27" cy="31" r="2.4" fill="${O}"/><circle cx="37" cy="31" r="2.4" fill="${O}"/><circle cx="27.8" cy="30.2" r=".8" fill="#fff"/><circle cx="37.8" cy="30.2" r=".8" fill="#fff"/>
        ${blush(23, 41, 35.4, 2.4, 1.5)}${smile(32, 35.6, 2, 1.6)}${spark(55, 10, 3.6, "#F2B533")}${spark(9, 54, 2.8, "#F2B533")}`,
      pointgrey_tower: `${lg("pointgrey-tp-tw", "#D8D3C8", "#A8A398", 1, 0)}
        <path d="M6 60Q32 54 58 60Z" fill="#83AF5C" ${S2}/>
        <rect x="24" y="12" width="16" height="47" fill="url(#pointgrey-tp-tw)" ${SO}/>
        <rect x="21" y="5" width="22" height="5" fill="#C9C4BA" ${S2}/><rect x="22.5" y="10" width="19" height="13" fill="#C9C4BA" ${S2}/>
        <circle cx="32" cy="16.4" r="5" fill="#FFFDF4" ${SOw(1.6)}/><path d="M32 16.4V13M32 16.4L34.6 17.6" stroke="${O}" stroke-width="1.3" stroke-linecap="round"/>
        <rect x="27" y="24" width="10" height="5" fill="#5C5A56"/><path d="M29.4 28.6V26.4M32 28.6V26M34.6 28.6V26.4" stroke="#C9A24A" stroke-width="1.6" stroke-linecap="round"/>
        ${[32, 38, 44, 50].map(y => `<rect x="28.6" y="${y}" width="6.8" height="4.4" fill="#5C5A56"/>`).join("")}
        <path d="M14 18Q9 16 6 11M50 18Q55 16 58 11M12 24Q6 23 3 19M52 24Q58 23 61 19" fill="none" stroke="#F2B533" stroke-width="2" stroke-linecap="round"/>`,
      pointgrey_library: `${lg("pointgrey-tp-lb", "#E2DCCD", "#BDB5A2")}
        <rect x="4" y="30" width="56" height="28" fill="url(#pointgrey-tp-lb)" ${SO}/>
        <rect x="20" y="16" width="24" height="42" fill="url(#pointgrey-tp-lb)" ${SO}/>
        <path d="M4 30V27H8V30M12 30V27H16V30M48 30V27H52V30M56 30V27H60V30M22 16V12H26V16M30 16V12H34V16M38 16V12H42V16" fill="#DCD6C6" ${SOw(1.4)}/>
        <rect x="15" y="10" width="7" height="48" fill="#D2CBBB" ${SOw(1.8)}/><rect x="42" y="10" width="7" height="48" fill="#D2CBBB" ${SOw(1.8)}/>
        <path d="${arch(32, 44, 14, 22)}" fill="#435468" ${SOw(1.6)}/><path d="M27.4 44V31M36.6 44V31M25 37H39" stroke="#E8E2D4" stroke-width="1.2"/><circle cx="32" cy="27.6" r="2.4" fill="none" stroke="#E8E2D4" stroke-width="1.2"/>
        <path d="${arch(32, 58, 8, 11)}" fill="#6E675A" ${SOw(1.4)}/>
        ${[8, 54].map(x => `<path d="${arch(x, 46, 3.6, 10)}" fill="#435468"/><path d="${arch(x, 56, 3.6, 6)}" fill="#435468"/>`).join("")}
        ${spark(56, 12, 3.4, "#F2B533")}`,
      pointgrey_crow: `${rg("pointgrey-tp-cr", "#4A5070", "#1C1E28", .4, .3)}
        <path d="M24 50L18 60L26 57L32 61L38 57L46 60L40 50Z" fill="#23252F" ${S2}/>
        <ellipse cx="32" cy="40" rx="17" ry="15" fill="url(#pointgrey-tp-cr)" ${SO}/>
        <circle cx="32" cy="22" r="14" fill="url(#pointgrey-tp-cr)" ${SO}/>
        <ellipse cx="26" cy="21" rx="4.6" ry="4.4" fill="#8E97B8"/><ellipse cx="38" cy="21" rx="4.6" ry="4.4" fill="#8E97B8"/>
        <circle cx="26" cy="21" r="2.6" fill="#14151C"/><circle cx="38" cy="21" r="2.6" fill="#14151C"/><circle cx="26.8" cy="20.2" r=".8" fill="#fff"/><circle cx="38.8" cy="20.2" r=".8" fill="#fff"/>
        <path d="M27.6 27H36.4L32 35Z" fill="#3A3C48" ${SOw(1.6)}/>
        <path d="M40 46Q46 50 50 46" fill="none" stroke="#F2B533" stroke-width="2.2" stroke-linecap="round"/><circle cx="51.6" cy="45" r="3.4" fill="#F2C433" ${SOw(1.4)}/>`,
      pointgrey_cap: `${lg("pointgrey-tp-cp", "#2A3F6E", "#16233F")}
        <path d="M18 30V40Q32 48 46 40V30Z" fill="#1E2E52" ${SO}/>
        <path d="M4 26L32 14L60 26L32 38Z" fill="url(#pointgrey-tp-cp)" ${SO}/>
        <circle cx="32" cy="26" r="2.2" fill="#F2B533" ${SOw(1.2)}/><path d="M32 26Q46 30 48 38V48" fill="none" stroke="#F2B533" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M46 48H50L51 56H45Z" fill="#F2B533" ${SOw(1.4)}/>${spark(12, 50, 4, "#F2B533")}${spark(56, 10, 3, "#5E9BD6")}`,
      pointgrey_fountain: `${lg("pointgrey-tp-fw", "#9AD2EC", "#5EA8D0")}
        <ellipse cx="32" cy="50" rx="27" ry="8" fill="#CFC7B5" ${SO}/><ellipse cx="32" cy="49" rx="22" ry="5.4" fill="url(#pointgrey-tp-fw)"/>
        <rect x="29" y="34" width="6" height="15" fill="#CFC7B5" ${S2}/><ellipse cx="32" cy="34" rx="11" ry="3" fill="#CFC7B5" ${S2}/>
        <path d="M32 31V10M32 12Q22 12 20 30M32 12Q42 12 44 30M32 16Q26 18 25 30M32 16Q38 18 39 30" fill="none" stroke="#7FC2E6" stroke-width="2.4" stroke-linecap="round"/>
        <circle cx="16" cy="36" r="1.6" fill="#7FC2E6"/><circle cx="48" cy="38" r="1.6" fill="#7FC2E6"/>${spark(54, 12, 3.4, "#F2B533")}`,
      pointgrey_view: `${lg("pointgrey-tp-vs", "#9FCAEA", "#F1EEE2")}${lg("pointgrey-tp-vw", "#5E9AC0", "#3F7DA4")}
        <rect x="4" y="6" width="56" height="52" rx="12" fill="url(#pointgrey-tp-vs)" ${SO}/>
        <path d="M5.2 36L14 24L20 29L28 18L36 27L42 20L52 30L58.8 36Z" fill="#6E8C9C"/>
        <path d="M28 18L31 22.6L29 22L28 24L26.4 22Z M42 20L44.4 23.4L42.4 23L41 24.6L39.6 23Z" fill="#fff"/>
        <path d="M39.6 16L40.6 12.6L41.6 16M42.4 16L43.4 12L44.4 16" fill="#EEF3F9" ${SOw(.8)}/>
        <path d="M5.2 36H58.8V46Q58.8 56.8 48 56.8H16Q5.2 56.8 5.2 46Z" fill="url(#pointgrey-tp-vw)"/>
        <path d="M20 42H30V40.8H20ZM36 46H42" stroke="#3A4250" stroke-width="2"/><path d="M14 50H24M38 52H50" stroke="#fff" stroke-width="1.2" stroke-linecap="round" opacity=".7"/>
        <rect x="4" y="6" width="56" height="52" rx="12" fill="none" ${SO}/>`,
      pointgrey_badge: `${lg("pointgrey-tp-bd", "#1E4A8C", "#12264A")}
        <rect x="3" y="14" width="58" height="36" rx="10" fill="url(#pointgrey-tp-bd)" ${SO}/>
        <path d="M8 44H56" stroke="#F2B533" stroke-width="2" stroke-linecap="round"/>
        ${T("RAIN OR", 32, 29, 10, "#FFFFFF", 40)}${T("SHINE", 32, 41, 10, "#F2B533", 34)}
        <path d="M50 8Q56 2 62 8Q59 7.4 56 8Q53 7.4 50 8Z" fill="#5E9BD6" ${SOw(1.2)}/><path d="M56 8V14Q56 16 54 15" fill="none" stroke="${O}" stroke-width="1.2" stroke-linecap="round"/>
        ${oak(8, 52, 6, "#C2402C", 1.1, -24)}`
    }},
    pins: [
      {id: "tp-pointgrey-oak", name: "Red Oak Pin", kind: "badge", desc: "A glossy red oak leaf in its autumn colour.",
        svg: `<svg viewBox="0 0 30 30"><defs><radialGradient id="pointgrey-pin-o" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#F07A44"/><stop offset="1" stop-color="#B0302A"/></radialGradient></defs>
          ${oak(15, 13.6, 12.2, "url(#pointgrey-pin-o)", 1.1)}
          <path d="M15 24V28" stroke="#7A2A18" stroke-width="1.6" stroke-linecap="round"/>
          <path d="M15 22V6M15 12L19 9M15 12L11 9M15 17L18 16M15 17L12 16" fill="none" stroke="#8A2418" stroke-width=".8" stroke-linecap="round" opacity=".7"/>
          <ellipse cx="11" cy="8" rx="2.2" ry="1.1" fill="#fff" opacity=".45" transform="rotate(-35 11 8)"/></svg>`},
      {id: "tp-pointgrey-stripe", name: "Navy and Gold Stripe", kind: "tape", desc: "Navy washi tape with a gold stripe and little oak leaves.",
        svg: `<svg viewBox="0 0 86 26"><defs><clipPath id="pointgrey-pin-sc"><path d="${tapeEdge}"/></clipPath></defs>
          <g clip-path="url(#pointgrey-pin-sc)" opacity=".94"><rect x="0" y="0" width="86" height="26" fill="#1E3A68"/>
          <rect x="0" y="10.6" width="86" height="4.8" fill="#F2B533"/><rect x="0" y="9.4" width="86" height="1" fill="#FFFFFF" opacity=".6"/><rect x="0" y="15.6" width="86" height="1" fill="#FFFFFF" opacity=".6"/>
          ${[10, 30, 50, 70].map((x, i) => oak(x + 4, i % 2 ? 21 : 5, 3.6, i % 2 ? "#E06A3A" : "#C2402C", 0, i % 2 ? 30 : -30)).join("")}</g></svg>`}
    ],
    card: {id: "tp-pointgrey", name: "Main Mall", desc: "Soft sky-blue paper with snowy mountains over the water in the corner and a row of red oaks below. A starry night sky in dark mode."}
  });
})();
/* end of module 96-tp-pointgrey.js */


