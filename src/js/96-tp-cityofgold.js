/* ===== module: 96-tp-cityofgold.js ===== */
/* Theme Collection, Founders: City of Gold's stickers, pins and flashcard style. Like the theme, they're only for Founders:
   96-tp-zreg.js marks them `exclusive` (FOUNDER_EXCLUSIVE), so they're never sold and never part of Pro. */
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
  // sun rays round (cx, cy): n points between radius r1 and r2
  const rays = (cx, cy, n, r1, r2, rot = 0) => Array.from({length: n}, (_, i) => { const a = (i / n) * Math.PI * 2 + rot, h = Math.PI / n * .62;
    return `M${f1(cx + Math.cos(a - h) * r1)} ${f1(cy + Math.sin(a - h) * r1)}L${f1(cx + Math.cos(a) * r2)} ${f1(cy + Math.sin(a) * r2)}L${f1(cx + Math.cos(a + h) * r1)} ${f1(cy + Math.sin(a + h) * r1)}Z`; }).join("");
  const GOLD = ["#FFE48A", "#E2A232"], JADE = "#1FA27A";

  TP_DATA.push({
    theme: "cityofgold",
    pack: {name: "Lost Gold", items: {
      cog_pyramid: `${rg("cog-tp-sun", "#FFF6C8", "#F6B03A")}${lg("cog-tp-py", ...GOLD)}${lg("cog-tp-st", "#E6A83A", "#B97A16")}
        <circle cx="46" cy="14" r="10" fill="url(#cog-tp-sun)" ${S2}/>
        <path d="M4 58V49H10V40H16V31H23V21H41V31H48V40H54V49H60V58Z" fill="url(#cog-tp-py)" ${SO}/>
        <path d="M10 49H54M16 40H48M23 31H41" stroke="#B97A16" stroke-width="1.4" opacity=".7"/>
        <path d="M27 58V31H37V58Z" fill="url(#cog-tp-st)" ${S2}/>
        <path d="M27 54H37M27 50H37M27 46H37M27 42H37M27 38H37M27 34H37" stroke="#8E5A0C" stroke-width="1" opacity=".6"/>
        <path d="M23 21V18H41V21" fill="#1FA27A" ${SOw(1.6)}/>
        ${EYES(28, 36, 25.4, 1.9)}${smile(32, 28.2, 1.7, 1.5)}
        ${spark(10, 14, 3.4, "#FFE27A")}${spark(58, 32, 3, "#FFF3B0")}`,
      cog_jaguar: `${lg("cog-tp-jg", "#FFD86A", "#E09A2A")}
        <circle cx="15" cy="16" r="7.4" fill="url(#cog-tp-jg)" ${SO}/><circle cx="49" cy="16" r="7.4" fill="url(#cog-tp-jg)" ${SO}/>
        <circle cx="15" cy="16" r="3.6" fill="#F6A0A8"/><circle cx="49" cy="16" r="3.6" fill="#F6A0A8"/>
        <path d="M32 12C48 12 57 23 57 36C57 50 46 58 32 58C18 58 7 50 7 36C7 23 16 12 32 12Z" fill="url(#cog-tp-jg)" ${SO}/>
        <g fill="none" stroke="#7A4A14" stroke-width="1.5">${[[18, 29], [46, 29], [23, 20], [41, 20], [13, 41], [51, 41]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.3"/>`).join("")}</g>
        <path d="M32 18.4L34.6 21.4L32 24.4L29.4 21.4Z" fill="${JADE}" ${SOw(1.1)}/>
        <ellipse cx="32" cy="45" rx="10.5" ry="7.4" fill="#FFF4D6" ${S2}/>
        <path d="M28.8 39.6H35.2L32 43Z" fill="#6A3A20" ${SOw(1)}/>
        <path d="M32 43V45M32 45Q29.6 47.6 27 45.4M32 45Q34.4 47.6 37 45.4" fill="none" stroke="${O}" stroke-width="1.6" stroke-linecap="round"/>
        ${EYES(24, 40, 33, 2.6)}${blush(18.6, 45.4, 39.4, 2.4, 1.5)}`,
      cog_coins: `${lg("cog-tp-cn", ...GOLD)}${rg("cog-tp-cf", "#FFF2B0", "#F0B23E")}
        ${[50, 43, 36].map(y => `<path d="M12 ${y}V${y + 5}A20 6 0 0 0 52 ${y + 5}V${y}" fill="#C98E22" ${S2}/><ellipse cx="32" cy="${y}" rx="20" ry="6" fill="url(#cog-tp-cn)" ${S2}/>`).join("")}
        <circle cx="32" cy="21" r="13.4" fill="#C98E22" ${SO}/><circle cx="32" cy="21" r="10.8" fill="url(#cog-tp-cf)"/>
        <circle cx="32" cy="21" r="8.6" fill="none" stroke="#C98E22" stroke-width="1.1" stroke-dasharray="2 1.6"/>
        ${EYES(27.6, 36.4, 19.6, 2)}${blush(24.6, 39.4, 23.4, 1.8, 1.2)}${smile(32, 23.4, 1.8, 1.5)}
        ${spark(53, 10, 3.6, "#FFF3B0")}${spark(9, 30, 2.8, "#FFE27A")}`,
      cog_sun: `${rg("cog-tp-sf", "#FFF0A8", "#E8A02C")}
        <path d="${rays(32, 32, 12, 17, 29.5)}" fill="#F2B83A" ${S2}/>
        <path d="${rays(32, 32, 12, 16, 23, Math.PI / 12)}" fill="#FFD866" ${SOw(1.6)}/>
        <circle cx="32" cy="32" r="18" fill="url(#cog-tp-sf)" ${SO}/>
        <circle cx="32" cy="32" r="14.6" fill="none" stroke="#C98E22" stroke-width="1.3"/>
        <circle cx="32" cy="19.4" r="2.4" fill="${JADE}" ${SOw(1)}/>
        <path d="M23 27.4Q26 25.6 29 27.4M35 27.4Q38 25.6 41 27.4" fill="none" stroke="${O}" stroke-width="1.6" stroke-linecap="round"/>
        ${EYES(26, 38, 31.4, 2.3)}${blush(22.6, 41.4, 36, 2.2, 1.4)}${smile(32, 37, 2.6, 1.8)}`,
      cog_macaw: `${lg("cog-tp-mc", "#FF6A52", "#D22E26")}
        <path d="M22 46C14 48 9 54 9 61H30C29 54 27 49 22 46Z" fill="#FFD04A" ${S2}/>
        <path d="M11 61C12 55 16 51 22 49L25 53C21 55 19 58 18.6 61Z" fill="#2F7FD8" ${SOw(1.6)}/>
        <path d="M36 7C50 7 56 19 54 32C52 44 44 51 34 53L21 56C23 48 21 40 21 31C21 17 26 7 36 7Z" fill="url(#cog-tp-mc)" ${SO}/>
        <ellipse cx="40" cy="27" rx="8.4" ry="9.4" fill="#FFF6EE" ${S2}/>
        <path d="M34 21.6l2 1M34 25l2 .4M34 28.6l2 0" stroke="#C83A30" stroke-width="1" stroke-linecap="round"/>
        <circle cx="42" cy="26" r="3.2" fill="${O}"/><circle cx="43" cy="25" r="1.1" fill="#fff"/>
        <path d="M45 31C55 29 61 38 57 48C55 44 51 42 47 42Z" fill="#F4E6CC" ${SO}/>
        <path d="M47 42C51 42 54 44 55 47C51 50 47 48 45 45Z" fill="#3A3442" ${S2}/>
        <ellipse cx="36" cy="37" rx="2.6" ry="1.6" fill="#FF9FB0" opacity=".85"/>
        ${spark(10, 14, 3.2, "#FFE27A")}`,
      cog_chest: `${lg("cog-tp-ch", "#B8743A", "#82481E")}${lg("cog-tp-cg", ...GOLD)}
        <path d="M12 31L8 14Q30 3 52 12L54 31Z" fill="#9A5A2A" ${SO}/>
        <path d="M17 30L14 11M47 30L48 9" stroke="#F2C14E" stroke-width="3"/>
        <path d="M9 35Q12 22 21 24Q26 15 34 20Q42 13 48 22Q57 23 55 35Z" fill="url(#cog-tp-cg)" ${SO}/>
        <g fill="#FFE58A" ${SOw(1.1)}><ellipse cx="19" cy="29" rx="4" ry="2.4"/><ellipse cx="44" cy="27" rx="4" ry="2.4"/><ellipse cx="31" cy="25" rx="4" ry="2.4"/></g>
        <path d="M37 18.6L40 22L37 25.4L34 22Z" fill="#E0465A" ${SOw(1.1)}/>
        <rect x="9" y="33" width="46" height="24" rx="3" fill="url(#cog-tp-ch)" ${SO}/>
        <rect x="15" y="33" width="5" height="24" fill="#F2C14E" ${SOw(1.4)}/><rect x="44" y="33" width="5" height="24" fill="#F2C14E" ${SOw(1.4)}/>
        <rect x="27.6" y="37" width="8.8" height="10" rx="2" fill="#F2C14E" ${SOw(1.6)}/><path d="M32 40.4V44" stroke="${O}" stroke-width="1.8" stroke-linecap="round"/>
        ${spark(56, 12, 3.6, "#FFF3B0")}${spark(6, 22, 2.8, "#FFE27A")}`,
      cog_frog: `${lg("cog-tp-fr", ...GOLD)}
        <ellipse cx="18" cy="56.6" rx="7.6" ry="3.4" fill="url(#cog-tp-fr)" ${S2}/><ellipse cx="46" cy="56.6" rx="7.6" ry="3.4" fill="url(#cog-tp-fr)" ${S2}/>
        <path d="M32 22C46 22 57 31 57 43C57 53 47 58 32 58C17 58 7 53 7 43C7 31 18 22 32 22Z" fill="url(#cog-tp-fr)" ${SO}/>
        <circle cx="20" cy="22" r="8.4" fill="url(#cog-tp-fr)" ${SO}/><circle cx="44" cy="22" r="8.4" fill="url(#cog-tp-fr)" ${SO}/>
        <circle cx="20" cy="22" r="4.6" fill="#fff" ${SOw(1.2)}/><circle cx="44" cy="22" r="4.6" fill="#fff" ${SOw(1.2)}/>
        ${EYES(20.6, 44.6, 22.6, 2.8)}
        <circle cx="32" cy="31" r="2.8" fill="${JADE}" ${SOw(1.1)}/>
        <path d="M20 39Q32 48 44 39" fill="none" stroke="${O}" stroke-width="2.2" stroke-linecap="round"/>
        ${blush(15, 49, 39.6, 2.6, 1.6)}
        <path d="M17 51L21 47.6L25 51L29 47.6L33 51L37 47.6L41 51L45 47.6" fill="none" stroke="#B47A16" stroke-width="1.4" stroke-linejoin="round"/>
        ${spark(56, 10, 3.4, "#FFF3B0")}`,
      cog_badge: `${lg("cog-tp-bd", "#1E9A6A", "#0E5E42")}
        <rect x="3" y="14" width="58" height="36" rx="10" fill="url(#cog-tp-bd)" ${SO}/>
        <path d="M6 18H58M6 46H58" stroke="#F2C14E" stroke-width="1.6" stroke-dasharray="3 2"/>
        ${T("SOLID", 28, 30, 10, "#FFE08A", 28)}${T("GOLD!", 28, 42.5, 11, "#FFFFFF", 30)}
        <circle cx="50" cy="32" r="7" fill="#F2C14E" ${SOw(1.6)}/><circle cx="50" cy="32" r="4.4" fill="none" stroke="#B97A16" stroke-width="1.1"/>
        ${spark(9, 10, 3.4, "#FFE27A")}${spark(56, 56, 3, "#F6B42A")}`
    }},
    pins: [
      {id: "tp-cityofgold-sun", name: "Sun Idol Pin", kind: "badge", desc: "A little gold sun idol with a jade stone at its heart, like the one on the temple.",
        svg: `<svg viewBox="0 0 30 30"><defs><radialGradient id="cog-tpp-s" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#FFF0A8"/><stop offset="1" stop-color="#D8921E"/></radialGradient></defs>
          <path d="${rays(15, 15, 10, 8.6, 14.2)}" fill="#F2B83A" stroke="#5A3A0A" stroke-width=".8" stroke-linejoin="round"/>
          <circle cx="15" cy="15" r="9" fill="url(#cog-tpp-s)" stroke="#5A3A0A" stroke-width="1.1"/>
          <circle cx="15" cy="15" r="6.6" fill="none" stroke="#B97A16" stroke-width=".8"/>
          <path d="M15 11.6L17.6 15L15 18.4L12.4 15Z" fill="${JADE}" stroke="#0E4A36" stroke-width=".7"/>
          <ellipse cx="11.4" cy="10.6" rx="2" ry="1.1" fill="#fff" opacity=".6" transform="rotate(-30 11.4 10.6)"/></svg>`},
      {id: "tp-cityofgold-washi", name: "Jungle Gold Washi", kind: "tape", desc: "Jungle green washi tape with a gold step pattern from the temple walls and a few gold coins.",
        svg: `<svg viewBox="0 0 86 26"><path d="${tapeEdge}" fill="#2E8A5E" opacity=".94"/>
          <path d="M6 18H12V13H18V18H24V13H30V18H36V13H42V18H48V13H54V18H60V13H66V18H72V13H78V18" fill="none" stroke="#F2C14E" stroke-width="1.6" stroke-linejoin="round"/>
          ${[[14, 7.4], [38, 7.4], [62, 7.4]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#FFD866" stroke="#B97A16" stroke-width=".6"/>`).join("")}
          ${[[26, 7], [50, 7], [74, 7]].map(([x, y]) => `<path d="M${x - 3} ${y + 1.4}Q${x} ${y - 3} ${x + 3} ${y + 1.4}Q${x} ${y + .4} ${x - 3} ${y + 1.4}Z" fill="#8CD69A"/>`).join("")}
          <path d="M6 21.6H80" stroke="#F2C14E" stroke-width=".8" opacity=".7"/></svg>`}
    ],
    card: {id: "tp-cityofgold", name: "Golden Temple", desc: "A gold step pattern across the top, a stepped golden temple glowing in the sun and jungle leaves below. Deep jungle night with a gold-lit temple in dark mode."}
  });
})();
/* end of module 96-tp-cityofgold.js */
