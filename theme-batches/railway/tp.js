/* Theme Collections, Model Railway (Hobbies) */
(() => {
  const O = "#2B2233";
  const S2 = SOw(2);
  const lg = (id, a, b, x2 = 0, y2 = 1) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>`;
  const T = (t, x, y, sz, c, w) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Lexend,Arial Rounded MT Bold,Arial,sans-serif" font-weight="800" font-size="${sz}" fill="${c}"${w ? ` textLength="${w}" lengthAdjust="spacingAndGlyphs"` : ""}>${t}</text>`;
  const spark = (x, y, s, c) => `<path d="M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}z" fill="${c}"/>`;
  const wheel = (x, y, r, c, n) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${S2}/><path d="${Array.from({length: n}, (_, i) => { const a = i / n * Math.PI * 2; return `M${x} ${y}L${(x + Math.cos(a) * (r - 1.6)).toFixed(1)} ${(y + Math.sin(a) * (r - 1.6)).toFixed(1)}`; }).join("")}" stroke="#FFE3C8" stroke-width="1.2"/><circle cx="${x}" cy="${y}" r="${(r * .3).toFixed(1)}" fill="#F5C04A" ${SOw(1)}/>`;
  const tapeEdge = "M3 1.5H83L80 5.5L83 9.5L80 13.5L83 17.5L80 21.5L82 24.5H3L6 20.5L3 16.5L6 12.5L3 8.5L6 4.5z";
  const fir = (x, y, s, c, d) => `<path d="M${x} ${y - 15 * s}L${x + 4.4 * s} ${y - 8 * s}H${x + 2.4 * s}L${x + 6.6 * s} ${y - 2 * s}H${x - 6.6 * s}L${x - 2.4 * s} ${y - 8 * s}H${x - 4.4 * s}Z" fill="${c}"/><path d="M${x} ${y - 15 * s}L${x + 4.4 * s} ${y - 8 * s}H${x + 2.4 * s}L${x + 6.6 * s} ${y - 2 * s}H${x}Z" fill="${d}"/><rect x="${x - 1 * s}" y="${y - 2 * s}" width="${2 * s}" height="${2.4 * s}" fill="#7A4E2C"/>`;

  TP_DATA.push({
    theme: "railway",
    pack: {name: "All Aboard", items: {
      railway_engine: `${lg("railway-tp-en", "#35B585", "#137049")}
        <circle cx="50" cy="8" r="4.6" fill="#fff" ${S2}/><circle cx="42.6" cy="5.4" r="3.2" fill="#fff" ${SOw(1.6)}/>
        <path d="M45 26V17H43V13H55V17H53V26Z" fill="#3B4258" ${S2}/><path d="M43 13H55V16H43Z" fill="#E08A4E"/>
        <path d="M31 26Q31 18 36 18Q41 18 41 26Z" fill="#F5C04A" ${S2}/>
        <path d="M22 25H52Q59 25 59 33.5Q59 42 52 42H22Z" fill="url(#railway-tp-en)" ${SO}/><path d="M27 29H50" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>
        <path d="M45 26.4V41" stroke="#F5C04A" stroke-width="1.8"/><path d="M52 25Q59 25 59 33.5Q59 42 52 42Z" fill="#3B4258"/><circle cx="58.6" cy="32" r="2.6" fill="#FFE48A" ${SOw(1.4)}/>
        <path d="M7 16H25V44H7Z" fill="url(#railway-tp-en)" ${SO}/><rect x="11" y="21" width="10" height="9" rx="1.6" fill="#BFEAF8" ${SOw(1.8)}/><path d="M12.4 27L16.4 22.6" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/><path d="M4 16Q16 9 28 16Z" fill="#CF3F35" ${S2}/>
        <path d="M6 42H60L62 48H4Z" fill="#CF3F35" ${S2}/>
        ${wheel(16, 50, 9, "#CF3F35", 8)}${wheel(35, 50, 9, "#CF3F35", 8)}${wheel(52, 53.4, 5.6, "#CF3F35", 6)}<path d="M16 53H35" stroke="${O}" stroke-width="4.6" stroke-linecap="round"/><path d="M16 53H35" stroke="#E7EDF6" stroke-width="2.2" stroke-linecap="round"/>`,
      railway_coach: `${lg("railway-tp-co", "#EA5A4C", "#A92B2A")}
        <path d="M3 18Q32 9 61 18V22H3Z" fill="#5A6080" ${SO}/><path d="M12 15.6Q32 11.8 52 15.6" fill="none" stroke="#9AA3C4" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M5 21H59V46H5Z" fill="#FFF0D2" ${SO}/><path d="M5 34H59V46H5Z" fill="url(#railway-tp-co)"/><path d="M5 34H59" stroke="#F5C04A" stroke-width="1.8"/><path d="M5 21H59V46H5Z" fill="none" ${SO}/>
        ${[10, 24.5, 39].map(x => `<rect x="${x}" y="24.4" width="12" height="8.4" rx="2" fill="#8FD3F2" ${SOw(1.6)}/><path d="M${x + 1.8} 30.6L${x + 6.6} 25.8" stroke="#fff" stroke-width="1.5" stroke-linecap="round" opacity=".85"/>`).join("")}
        <path d="M53.6 25V44M55.8 36.4V38.4" stroke="${O}" stroke-width="1.4" stroke-linecap="round"/><path d="M11 40H48" stroke="#FFD9A8" stroke-width="1.4" stroke-linecap="round" opacity=".8"/>
        <path d="M8 46H56V50H8Z" fill="#3B4258" ${SOw(1.6)}/>${[14, 25, 40, 51].map(x => `<circle cx="${x}" cy="53" r="5" fill="#7C86A4" ${S2}/><circle cx="${x}" cy="53" r="1.6" fill="#E7EDF6"/>`).join("")}`,
      railway_signal: `<path d="M12 60Q12 54 20 54H34Q42 54 42 60Z" fill="#6FBF5A" ${SO}/>
        <path d="M24 56V10H30V56Z" fill="#F4F6FA" ${SO}/><path d="M24 34H30M24 46H30" stroke="#C3CBDA" stroke-width="2"/><path d="M27 2L31.4 9.6H22.6Z" fill="#CF3F35" ${S2}/>
        <path d="M36 20V52M41 20V52M36 26H41M36 32H41M36 38H41M36 44H41" stroke="${O}" stroke-width="1.8" stroke-linecap="round" opacity=".8"/>
        <g transform="rotate(-36 27 18)"><path d="M27 12.4H56L52 18L56 23.6H27Z" fill="#E8463A" ${SO}/><path d="M44 12.9H49L45.8 18L49 23.1H44L41 18Z" fill="#fff"/><path d="M31 15H40" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".5"/></g>
        <circle cx="18" cy="22" r="8" fill="#2F3648" ${SO}/><circle cx="18" cy="22" r="4.8" fill="#46E08C"/><circle cx="16.4" cy="20.4" r="1.5" fill="#fff"/>${spark(9, 10, 3.6, "#46E08C")}${spark(55, 40, 3.2, "#FFD35C")}`,
      railway_tunnel: `${lg("railway-tp-mt", "#A6B1D8", "#646F9E")}
        <path d="M2 54L24 8L33 24L40 14L62 54Z" fill="url(#railway-tp-mt)" ${SO}/><path d="M24 8L33 24L40 14L62 54H36L30 34L26 28Z" fill="#535E8E" opacity=".45"/>
        <path d="M24 8L31 21L27 25L24.6 20L21 26L16.6 23.6Z" fill="#fff"/><path d="M40 14L46 24.6L42 27L39.4 23L36.4 25L34.6 21.6Z" fill="#fff"/><path d="M2 54L24 8L33 24L40 14L62 54Z" fill="none" ${SO}/>
        <path d="M17 54V42A15 14 0 0 1 47 42V54Z" fill="#EBCB95" ${SO}/><path d="M20 42L24.6 43.6M22 35.6L26.4 38.4M27 31L29.4 35.4M32 29.4V34M37 31L34.6 35.4M42 35.6L37.6 38.4M44 42L39.4 43.6" stroke="#B98F56" stroke-width="1.5"/>
        <path d="M23 54V43A9 9 0 0 1 41 43V54Z" fill="#2A2745" ${S2}/><circle cx="32" cy="45" r="4" fill="#FFE48A"/><circle cx="32" cy="45" r="2" fill="#fff"/>
        <path d="M2 54H62V59Q62 61 60 61H4Q2 61 2 59Z" fill="#6FBF5A" ${SO}/><path d="M29 50L20 61M35 50L44 61" stroke="${O}" stroke-width="2.6"/><path d="M27 54H37M24 58H40" stroke="#8A5A38" stroke-width="2.2"/><path d="M29 50L20 61M35 50L44 61" stroke="#E7EDF6" stroke-width="1.2"/>`,
      railway_station: `${lg("railway-tp-st", "#F08A62", "#C6553C")}
        <path d="M5 34H59V57H5Z" fill="url(#railway-tp-st)" ${SO}/><path d="M2 35L10 25H54L62 35Z" fill="#2E8C88" ${SO}/><path d="M12 28.4H52" stroke="#7FD0C6" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M22 57V15H42V57Z" fill="url(#railway-tp-st)" ${SO}/><path d="M18.6 16L32 1.6L45.4 16Z" fill="#2E8C88" ${SO}/><path d="M32 4L41 14H32Z" fill="#1E6A6C"/>
        <circle cx="32" cy="24" r="7.2" fill="#FFF9E8" ${S2}/><path d="M32 24V19.4M32 24L35.4 26" stroke="${O}" stroke-width="1.9" stroke-linecap="round"/>
        <path d="M27 57V44A5 5 0 0 1 37 44V57Z" fill="#7A3E2A" ${S2}/><circle cx="34.6" cy="50" r="1" fill="#F5C04A"/>
        ${[8.4, 47.6].map(x => `<path d="M${x} 52V44A4 4 0 0 1 ${x + 8} 44V52Z" fill="#FFE48A" ${SOw(1.7)}/><path d="M${x + 4} 40.4V52M${x} 46H${x + 8}" stroke="${O}" stroke-width="1.1"/>`).join("")}<path d="M2 57H62V61H2Z" fill="#EBD3A6" ${S2}/>`,
      railway_whistle: `${lg("railway-tp-wh", "#FFDF7C", "#CF8F24")}
        <path d="M20 26Q8 22 10 11Q13 4 22 6Q28 9 25 16" fill="none" stroke="${O}" stroke-width="5.4" stroke-linecap="round"/><path d="M20 26Q8 22 10 11Q13 4 22 6Q28 9 25 16" fill="none" stroke="#CF3F35" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M26 24H60V37H46A17 17 0 1 1 26 24Z" fill="url(#railway-tp-wh)" ${SO}/><path d="M40 24H47V31H40Z" fill="#5A3B18" ${SOw(1.6)}/>
        <circle cx="28" cy="41" r="8" fill="#B87A1C" ${SOw(1.8)}/><circle cx="28" cy="41" r="4.4" fill="#FFF0B8"/><path d="M50 27.6H57" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".8"/><path d="M14.6 38Q16 31 22 28" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".7"/>
        <path d="M42 18L40 12M48 17L50 11M36 20L32 16" stroke="#3F9FE0" stroke-width="2.4" stroke-linecap="round"/>${spark(55, 52, 4, "#FFD35C")}`,
      railway_ticket: `${lg("railway-tp-tk", "#FFF3CF", "#F3D58E")}<g transform="rotate(-12 32 32)">
        <path d="M4 16H60V26A5.6 5.6 0 0 0 60 38V48H4V38A5.6 5.6 0 0 0 4 26Z" fill="url(#railway-tp-tk)" ${SO}/><path d="M12 20.6H52V43.4H12Z" fill="none" stroke="#18794F" stroke-width="1.8"/>
        <path d="M44 20.6V43.4" stroke="#18794F" stroke-width="1.6" stroke-dasharray="2 2"/>${T("ADMIT", 28, 30.4, 7.4, "#A6322A", 26)}${T("ONE", 28, 40.4, 9.6, "#18794F", 20)}
        <circle cx="48" cy="26.4" r="2.6" fill="#7A6A48" opacity=".75"/><path d="M48 32.4L49.4 35.4L52.6 35.8L50.2 38L50.9 41.2L48 39.6L45.1 41.2L45.8 38L43.4 35.8L46.6 35.4Z" fill="#F0A92E" ${SOw(.9)}/></g>`,
      railway_badge: `${lg("railway-tp-bd", "#2FA777", "#12603F")}
        <circle cx="32" cy="32" r="28" fill="#F5C04A" ${SO}/><circle cx="32" cy="32" r="23.6" fill="url(#railway-tp-bd)" ${SOw(1.6)}/><path d="M12.6 22A21 21 0 0 1 26 12" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>
        <path d="M1 24.6H63L58.6 32.4L63 40.2H1L5.4 32.4Z" fill="#E8463A" ${SO}/>${T("ALL ABOARD", 32, 36, 9.4, "#FFFFFF", 48)}
        <path d="M27 17H33V14H37V17Q40 17 40 21H24V15H27Z" fill="#FFE48A"/><circle cx="27" cy="21.6" r="2" fill="#FFE48A"/><circle cx="33" cy="21.6" r="1.7" fill="#FFE48A"/><circle cx="38" cy="21.6" r="1.7" fill="#FFE48A"/>${spark(32, 47.6, 5, "#FFE48A")}${spark(22.4, 46, 2.6, "#fff")}${spark(41.6, 46, 2.6, "#fff")}`
    }},
    pins: [
      {id: "tp-railway-wheel", name: "Driving Wheel Pin", kind: "badge", desc: "A shiny red driving wheel with a brass hub, polished before every run.",
        svg: `<svg viewBox="0 0 30 30"><defs><radialGradient id="railway-pin-w" cx=".36" cy=".3" r=".85"><stop offset="0" stop-color="#FF7A66"/><stop offset="1" stop-color="#A92420"/></radialGradient></defs>
          <circle cx="15" cy="15" r="14" fill="#39415A"/><circle cx="15" cy="15" r="13" fill="#E3E9F3"/><circle cx="15" cy="15" r="11.2" fill="url(#railway-pin-w)"/><circle cx="15" cy="15" r="9" fill="#5E1712"/>
          ${Array.from({length: 10}, (_, i) => `<path d="M15 15V5.6" stroke="#EE5546" stroke-width="1.7" transform="rotate(${i * 36} 15 15)"/>`).join("")}<path d="M9.4 21.6A9 9 0 0 0 20.6 21.6L18.8 18.6H11.2Z" fill="#D8402E"/>
          <circle cx="15" cy="15" r="3.6" fill="#F5C04A"/><circle cx="15" cy="15" r="1.5" fill="#8A5A12"/><path d="M5.6 11.6A10.4 10.4 0 0 1 11.6 5.6" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" opacity=".8"/></svg>`},
      {id: "tp-railway-track", name: "Branch Line Tape", kind: "tape", desc: "Grassy washi tape with a strip of model track running right along it.",
        svg: `<svg viewBox="0 0 86 26"><defs><clipPath id="railway-pin-tc"><path d="${tapeEdge}"/></clipPath></defs>
          <g clip-path="url(#railway-pin-tc)" opacity=".96"><rect width="86" height="26" fill="#7CC45E"/><path d="M0 0H86V4.4Q78 6.4 70 4.6T52 5T34 4.4T16 5.2T0 4.4Z" fill="#5FAF4E"/><rect y="8" width="86" height="11.6" fill="#D8C09A"/>
          ${Array.from({length: 15}, (_, i) => `<rect x="${i * 6 + .6}" y="7.4" width="3" height="12.8" rx=".6" fill="#8A5A38"/>`).join("")}<path d="M0 10.6H86M0 17H86" stroke="#5B6480" stroke-width="2"/><path d="M0 10.1H86M0 16.5H86" stroke="#F1F5FB" stroke-width=".9"/>
          ${[[10, "#FFFFFF"], [31, "#FFD84A"], [55, "#FF8FB0"], [76, "#FFFFFF"]].map(([x, c]) => `<circle cx="${x}" cy="23" r="1.3" fill="${c}"/><circle cx="${x + 5}" cy="3" r="1.1" fill="${c}"/>`).join("")}</g></svg>`}
    ],
    card: {id: "tp-railway", name: "Branch Line", desc: "A cream station card with a little green engine puffing along the bottom, past fir trees and a signal. In dark mode the headlamp and the carriage windows glow."}
  });
})();
