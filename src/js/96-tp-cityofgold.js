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
  const tapeEdge = "M3 1.5H83L80 5.5L83 9.5L80 13.5L83 17.5L80 21.5L82 24.5H3L6 20.5L3 16.5L6 12.5L3 8.5L6 4.5z";
  // sun rays round (cx, cy): n points between radius r1 and r2
  const rays = (cx, cy, n, r1, r2, rot = 0) => Array.from({length: n}, (_, i) => { const a = (i / n) * Math.PI * 2 + rot, h = Math.PI / n * .62;
    return `M${f1(cx + Math.cos(a - h) * r1)} ${f1(cy + Math.sin(a - h) * r1)}L${f1(cx + Math.cos(a) * r2)} ${f1(cy + Math.sin(a) * r2)}L${f1(cx + Math.cos(a + h) * r1)} ${f1(cy + Math.sin(a + h) * r1)}Z`; }).join("");
  const GOLD = ["#FFE48A", "#E2A232"], JADE = "#1FA27A";

  TP_DATA.push({
    theme: "cityofgold",
    pack: {name: "Lost Gold", items: {
      cog_pyramid: `${rg("cog-tp-sun", "#FFF6C8", "#F6B03A")}${lg("cog-tp-py", ...GOLD)}
        <circle cx="32" cy="17" r="14" fill="url(#cog-tp-sun)" ${S2}/>
        <path d="M3 52V44H9V36H15V28H21V21H43V28H49V36H55V44H61V52Z" fill="url(#cog-tp-py)" ${SO}/>
        <path d="M43 22V28H49V36H55V44H61V52H52L41 22Z" fill="#B97A16" opacity=".45"/>
        <path d="M9 44H24M40 44H55M15 36H25M39 36H49M21 28H26M38 28H43" stroke="#FFF2B0" stroke-width="1.7"/>
        <path d="M7 48.6H20M44 48.6H57M13 40.6H22M42 40.6H51M19 32.4H23M41 32.4H45" stroke="#9A6212" stroke-width="1.5" stroke-dasharray="2.4 1.5"/>
        <path d="M24 21V12H28V8H36V12H40V21Z" fill="#FFE08A" ${S2}/><path d="M24.8 13.6H39.2V16.4H24.8Z" fill="${JADE}"/><path d="M29.8 21L30.4 17.4H33.6L34.2 21Z" fill="#5A3210"/>
        <path d="M27 21H37L40.6 52H23.4Z" fill="#FFE9A0" ${S2}/><path d="M27.4 25H36.6M27 29H37M26.4 33H37.6M26 37H38M25.6 41H38.4M25 45H39M24.6 49H39.4" stroke="#B97A16" stroke-width="1.3"/>
        <path d="M23 52H41C41 55 46 57 53 61H20C24 58 23.4 55 23 52Z" fill="#FFF6E0" ${S2}/><path d="M24 55.4H42M23 58.4H48M31 52.8V55.4M37 55.4V58.4M29 55.4V58.4M33 58.4V60.4" stroke="#C7A566" stroke-width="1.1"/>`,
      cog_jaguar: `${lg("cog-tp-jg", "#FFD86A", "#E09A2A")}
        <circle cx="15" cy="16" r="7.4" fill="url(#cog-tp-jg)" ${SO}/><circle cx="49" cy="16" r="7.4" fill="url(#cog-tp-jg)" ${SO}/>
        <circle cx="15" cy="16" r="3.6" fill="#F6A0A8"/><circle cx="49" cy="16" r="3.6" fill="#F6A0A8"/>
        <path d="M32 12C48 12 57 23 57 36C57 50 46 58 32 58C18 58 7 50 7 36C7 23 16 12 32 12Z" fill="url(#cog-tp-jg)" ${SO}/>
        <g fill="none" stroke="#6A3C10" stroke-width="1.9" stroke-linecap="round">${[[17, 28, 0], [47, 28, 90], [23.4, 19.6, 150], [40.6, 19.6, 30], [12.6, 40, 200], [51.4, 40, 320]].map(([x, y, a]) => `<path transform="translate(${x} ${y}) rotate(${a})" d="M-2.6 -.8Q-1.6 -3 .8 -2.6M2.4 -1.2Q3 1.4 1 2.4M-1 2.6Q-2.6 2.2 -2.8 1"/>`).join("")}</g><circle cx="17" cy="28" r=".9" fill="#6A3C10"/><circle cx="40.6" cy="19.6" r=".9" fill="#6A3C10"/><circle cx="51.4" cy="40" r=".9" fill="#6A3C10"/>
        <path d="M32 18.4L34.6 21.4L32 24.4L29.4 21.4Z" fill="${JADE}" ${SOw(1.1)}/>
        <ellipse cx="32" cy="45" rx="10.5" ry="7.4" fill="#FFF4D6" ${S2}/>
        <path d="M28.8 39.6H35.2L32 43Z" fill="#6A3A20" ${SOw(1)}/>
        <path d="M32 43V45M32 45Q29.6 47.6 27 45.4M32 45Q34.4 47.6 37 45.4" fill="none" stroke="${O}" stroke-width="1.6" stroke-linecap="round"/>
        ${EYES(24, 40, 33, 2.6)}${blush(18.6, 45.4, 39.4, 2.4, 1.5)}`,
      cog_coins: `${lg("cog-tp-cn", ...GOLD)}${rg("cog-tp-cf", "#FFF2B0", "#F0B23E")}
        ${[50, 43, 36].map(y => `<path d="M12 ${y}V${y + 5}A20 6 0 0 0 52 ${y + 5}V${y}" fill="#C98E22" ${S2}/><path d="M17 ${y + 7.4}v3M23 ${y + 9}v3M29 ${y + 9.8}v3M35 ${y + 9.8}v3M41 ${y + 9}v3M47 ${y + 7.4}v3" stroke="#8E5C10" stroke-width="1.2" opacity=".7"/><ellipse cx="32" cy="${y}" rx="20" ry="6" fill="url(#cog-tp-cn)" ${S2}/>`).join("")}
        <circle cx="32" cy="21" r="15" fill="#C98E22" ${SO}/><circle cx="32" cy="21" r="12.2" fill="url(#cog-tp-cf)"/>
        <circle cx="32" cy="21" r="10.4" fill="none" stroke="#B97A16" stroke-width="1.3" stroke-dasharray=".2 2.5" stroke-linecap="round"/>
        <path d="M23.4 26.4V23.4H25.8V20.4H28.2V17.4H29.6V14.6H34.4V17.4H35.8V20.4H38.2V23.4H40.6V26.4H33.8V19H30.2V26.4Z" fill="#A8701A"/><path d="M30.8 22.4H33.2M30.8 25H33.2" stroke="#A8701A" stroke-width="1"/>
        <path d="M22.4 14.6A11.6 11.6 0 0 1 28 10.4" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".85"/>`,
      cog_sun: `${rg("cog-tp-sf", "#FFF0A8", "#E8A02C")}${rg("cog-tp-sj", "#8CEBC6", "#12805C")}
        <path d="${rays(32, 32, 12, 17, 29.5)}" fill="#F2B83A" ${S2}/>
        <path d="${rays(32, 32, 12, 16, 23, Math.PI / 12)}" fill="#FFD866" ${SOw(1.6)}/>
        <circle cx="32" cy="32" r="18" fill="url(#cog-tp-sf)" ${SO}/>
        <circle cx="32" cy="32" r="14.8" fill="none" stroke="#B97A16" stroke-width="1.8" stroke-dasharray=".2 3.67" stroke-linecap="round"/>
        <circle cx="32" cy="32" r="12.4" fill="#D8941F"/><path d="M20 29A12.4 12.4 0 0 1 43.6 27.6" fill="none" stroke="#8E5C10" stroke-width="1.4" opacity=".7"/>
        <path d="${rays(32, 32, 8, 5, 11.8)}" fill="#FFE58A" stroke="#8E5C10" stroke-width=".9" stroke-linejoin="round"/>
        <circle cx="32" cy="32" r="6.4" fill="#FFE58A" ${SOw(1.2)}/><circle cx="32" cy="32" r="4.4" fill="url(#cog-tp-sj)" ${SOw(1)}/>
        <path d="M29.6 31A2.8 2.8 0 0 1 32.4 29" fill="none" stroke="#fff" stroke-width="1.2" stroke-linecap="round" opacity=".9"/>`,
      cog_macaw: `${lg("cog-tp-mc", "#FF6A52", "#D22E26")}${lg("cog-tp-mb", "#F8EEDC", "#D8C6A4")}
        <path d="M23 44L13 62H20L29 47Z" fill="#2F7FD8" ${S2}/><path d="M27 45L22 62H28L32 47Z" fill="#E8382E" ${S2}/>
        <path d="M30 9Q31 3 35 7Q38 2 40 9" fill="#E8382E" ${S2}/>
        <ellipse cx="30" cy="40" rx="13" ry="15" fill="url(#cog-tp-mc)" ${SO}/>
        <path d="M21 33C18 38 18 43 20 47L30 45C31 40 30 36 27 33Z" fill="#FFD04A" ${S2}/>
        <path d="M20 47C21 52 24 55 28 56C31 52 31 48 30 45Z" fill="#2F7FD8" ${S2}/>
        <circle cx="34" cy="20" r="12" fill="url(#cog-tp-mc)" ${SO}/>
        <ellipse cx="37.4" cy="20" rx="6" ry="6.8" fill="#FFF6EE" ${S2}/>
        <path d="M33.4 16.6l1.4.6M33 19.6l1.4.2M33.4 22.6l1.4-.2" stroke="#D83A30" stroke-width=".9" stroke-linecap="round"/>
        <circle cx="38.4" cy="19.2" r="2.5" fill="${O}"/><circle cx="39.2" cy="18.3" r=".9" fill="#fff"/>
        <path d="M43 16C50 15 55 20 53 28C51 26 47 24.6 43.6 24.6Z" fill="url(#cog-tp-mb)" ${SO}/>
        <path d="M43.6 24.6C46.6 24.6 49 26 49.4 28.4C46.6 30 44.4 28.6 43 27Z" fill="#3A3442" ${SOw(1.6)}/>
        <ellipse cx="33.6" cy="25.6" rx="2.4" ry="1.5" fill="#FF9FB0" opacity=".85"/>
        <path d="M5 57H59" stroke="${O}" stroke-width="6.4" stroke-linecap="round"/><path d="M5 57H59" stroke="#8A5A2E" stroke-width="3.2" stroke-linecap="round"/>
        <g fill="#7A7480" ${SOw(1.2)}><ellipse cx="25.6" cy="55.6" rx="2.6" ry="1.8"/><ellipse cx="33.6" cy="55.6" rx="2.6" ry="1.8"/></g>
        ${spark(10, 14, 3.2, "#FFE27A")}${spark(56, 40, 2.8, "#FFF3B0")}`,
      cog_chest: `${lg("cog-tp-ch", "#B8743A", "#82481E")}${lg("cog-tp-cg", ...GOLD)}
        <path d="M11 31L14 12Q32 4 50 12L53 31Z" fill="#8A4C22" ${SO}/>
        <path d="M16 29L17.6 15Q32 9 46.4 15L48 29Z" fill="#5A2E12"/>
        <path d="M14 12Q32 4 50 12" fill="none" stroke="#F2C14E" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M9 35Q12 22 21 24Q26 15 34 20Q42 13 48 22Q57 23 55 35Z" fill="url(#cog-tp-cg)" ${SO}/>
        <g fill="#FFE58A" ${SOw(1.1)}><ellipse cx="19" cy="29" rx="4" ry="2.4"/><ellipse cx="44" cy="27" rx="4" ry="2.4"/><ellipse cx="30" cy="25.6" rx="4" ry="2.4"/></g>
        <path d="M38 18.4L41 22L38 25.6L35 22Z" fill="#E0465A" ${SOw(1.1)}/>
        <rect x="8" y="33" width="48" height="24" rx="4" fill="url(#cog-tp-ch)" ${SO}/>
        <path d="M8.6 38H55.4" stroke="#F2C14E" stroke-width="2.6"/>
        <g fill="#F2C14E" ${SOw(1.3)}><path d="M8 47V53A4 4 0 0 0 12 57H17L8 47Z"/><path d="M56 47V53A4 4 0 0 1 52 57H47L56 47Z"/></g>
        <rect x="28" y="34.6" width="8" height="8.6" rx="2" fill="#F2C14E" ${SOw(1.5)}/><path d="M32 37.4V40.4" stroke="${O}" stroke-width="1.7" stroke-linecap="round"/>
        <path d="M13 47.6H17V44.4H21V47.6H25V44.4H27M37 44.4H39V47.6H43V44.4H47V47.6H51" fill="none" stroke="#F2C14E" stroke-width="1.7" stroke-linejoin="round"/>
        <path d="M19 52.8H45" stroke="#5A2E12" stroke-width="1.3" stroke-linecap="round" opacity=".6"/>
        ${spark(57, 10, 3.6, "#FFF3B0")}`,
      cog_frog: `${lg("cog-tp-fr", ...GOLD)}
        <ellipse cx="18" cy="56.6" rx="7.6" ry="3.4" fill="url(#cog-tp-fr)" ${S2}/><ellipse cx="46" cy="56.6" rx="7.6" ry="3.4" fill="url(#cog-tp-fr)" ${S2}/>
        <path d="M32 22C46 22 57 31 57 43C57 53 47 58 32 58C17 58 7 53 7 43C7 31 18 22 32 22Z" fill="url(#cog-tp-fr)" ${SO}/>
        <circle cx="20" cy="22" r="8.4" fill="url(#cog-tp-fr)" ${SO}/><circle cx="44" cy="22" r="8.4" fill="url(#cog-tp-fr)" ${SO}/>
        <circle cx="20" cy="22" r="4.6" fill="#fff" ${SOw(1.2)}/><circle cx="44" cy="22" r="4.6" fill="#fff" ${SOw(1.2)}/>
        ${EYES(20.6, 44.6, 22.6, 2.8)}
        <circle cx="32" cy="31" r="2.8" fill="${JADE}" ${SOw(1.1)}/>
        <path d="M20 39Q32 48 44 39" fill="none" stroke="${O}" stroke-width="2.2" stroke-linecap="round"/>
        ${blush(15, 49, 39.6, 2.6, 1.6)}
        <path d="M24 53.6Q32 56.4 40 53.6" fill="none" stroke="#B47A16" stroke-width="1.4" stroke-linecap="round"/>
        <path d="M13 57.6V55.6M18 58V56M23 57.6V55.6M41 57.6V55.6M46 58V56M51 57.6V55.6" stroke="#B47A16" stroke-width="1.2" stroke-linecap="round"/>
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
      {id: "tp-cityofgold-foil", name: "Gilded Fret Tape", kind: "tape", desc: "Shining gold foil tape with a jade band of the temple's step pattern, studded with little rubies and jade.",
        svg: `<svg viewBox="0 0 86 26"><defs><linearGradient id="cog-tpp-f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE48A"/><stop offset=".45" stop-color="#F2C14E"/><stop offset=".55" stop-color="#E0A83A"/><stop offset="1" stop-color="#C99228"/></linearGradient>
          <linearGradient id="cog-tpp-sh" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
          <path d="${tapeEdge}" fill="url(#cog-tpp-f)" opacity=".97"/>
          <path d="M5 8.6H81V17.4H5Z" fill="#147A58"/>
          <path d="M5 15.2H9V11.4H13V15.2H17V11.4H21V15.2H25V11.4H29V15.2H33V11.4H37V15.2H41V11.4H45V15.2H49V11.4H53V15.2H57V11.4H61V15.2H65V11.4H69V15.2H73V11.4H77V15.2H81" fill="none" stroke="#FFD866" stroke-width="1.1" stroke-linejoin="round"/>
          <path d="M5 8.6H81M5 17.4H81" stroke="#8E5C10" stroke-width=".7"/>
          ${[[11, 4.6, "#E0465A"], [27, 4.6, "#1FA27A"], [43, 4.6, "#E0465A"], [59, 4.6, "#1FA27A"], [75, 4.6, "#E0465A"], [19, 21.4, "#1FA27A"], [35, 21.4, "#E0465A"], [51, 21.4, "#1FA27A"], [67, 21.4, "#E0465A"]].map(([x, y, c]) => `<path d="M${x} ${y - 1.8}L${x + 1.8} ${y}L${x} ${y + 1.8}L${x - 1.8} ${y}Z" fill="${c}" stroke="#6A4208" stroke-width=".5"/>`).join("")}
          <path d="M16 2H34L30 24H12Z" fill="url(#cog-tpp-sh)" opacity=".7"/></svg>`}
    ],
    card: {id: "tp-cityofgold", name: "Gilded Stela", desc: "A carved gold tablet: a double gold frame, step-pattern corners set with jade and a carved sun disc pressed softly into the middle. Black stone and gold in dark mode."}
  });
})();
/* end of module 96-tp-cityofgold.js */
