/* Theme Collections, Model Railway (Hobbies) */
(() => {
  const O = "#2B2233";
  const S2 = SOw(2);
  const lg = (id, a, b, x2 = 0, y2 = 1) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>`;
  const T = (t, x, y, sz, c, w) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Lexend,Arial Rounded MT Bold,Arial,sans-serif" font-weight="800" font-size="${sz}" fill="${c}"${w ? ` textLength="${w}" lengthAdjust="spacingAndGlyphs"` : ""}>${t}</text>`;
  const wheel = (x, y, r, n) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#8E2A30" ${S2}/><circle cx="${x}" cy="${y}" r="${r - 1.7}" fill="none" stroke="#DCE5F0" stroke-width="1.2"/><path d="${Array.from({length: n}, (_, i) => { const a = (i + .5) / n * Math.PI * 2; return `M${x} ${y}L${(x + Math.cos(a) * (r - 2.2)).toFixed(1)} ${(y + Math.sin(a) * (r - 2.2)).toFixed(1)}`; }).join("")}" stroke="#F0584A" stroke-width="1.5"/><circle cx="${x}" cy="${y}" r="${(r * .28).toFixed(1)}" fill="#DCE5F0" ${SOw(1)}/>`;
  const tapeEdge = "M3 1.5H83L80 5.5L83 9.5L80 13.5L83 17.5L80 21.5L82 24.5H3L6 20.5L3 16.5L6 12.5L3 8.5L6 4.5z";

  TP_DATA.push({
    theme: "railway",
    pack: {name: "All Aboard", items: {
      // engine 24, as it stands on the near line
      railway_engine: `${lg("railway-tp-en", "#3FBE8C", "#0F6B4C")}${lg("railway-tp-cu", "#F6A673", "#B3582F")}
        <path d="M48.6 12Q43.6 12.6 42.8 9.2Q37.4 10.8 35.8 7.2Q31 7.6 30.6 4.4Q34.6 1.2 39.4 3Q42.4 .8 46.2 2.6Q51.6 1.6 52 6.2Q54 10.4 48.6 12Z" fill="#fff" ${SOw(1.8)}/><path d="M34 5.4Q37.4 7.4 41 6.4M44.6 9.2Q47.6 9.8 49.4 8.2" fill="none" stroke="#B9CDE2" stroke-width="1.5" stroke-linecap="round"/>
        <path d="M45.4 27L44.4 16H54L53 27Z" fill="#3B4A6A" ${S2}/><path d="M43 13H55.4V17H43Z" fill="url(#railway-tp-cu)" ${SOw(1.6)}/>
        <path d="M31 27Q31 19 36 19Q41 19 41 27Z" fill="#FFCB45" ${S2}/><path d="M34 22.6Q34.4 21.4 35.4 21.2" stroke="#fff" stroke-width="1.6" stroke-linecap="round" fill="none"/>
        <path d="M22 26H52Q59 26 59 34Q59 42 52 42H22Z" fill="url(#railway-tp-en)" ${SO}/><path d="M28 30H49" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".6"/>
        <path d="M31 27.2V41M43.6 27.2V41" stroke="#FFD65A" stroke-width="1.6"/><path d="M51 26H52Q59 26 59 34Q59 42 52 42H51Z" fill="#3B4A6A"/><path d="M59 31H62V37H59Z" fill="#FFF3C4" ${SOw(1.5)}/>
        <path d="M7 17H25V44H7Z" fill="url(#railway-tp-en)" ${SO}/><rect x="11" y="20.4" width="10" height="8.6" rx="1.6" fill="#BFE6F6" ${SOw(1.7)}/><path d="M12.6 26.4L16.4 22.4" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/><path d="M9.4 31.4H22.6V40H9.4Z" fill="none" stroke="#FFD65A" stroke-width="1.1"/>${T("24", 16, 38.8, 7.4, "#FFE48A", 9.4)}<path d="M3.6 17.4Q16 10.4 28.4 17.4Z" fill="#3B4A6A" ${S2}/>
        <path d="M5 42H59.6L61.4 47H3.6Z" fill="#0F6B4C" ${S2}/><path d="M7 43.8H58" stroke="#FFD65A" stroke-width="1.1"/>
        ${wheel(15.4, 50.6, 9, 9)}${wheel(35, 50.6, 9, 9)}${wheel(53, 54, 5.4, 6)}<path d="M15.4 53.8H35" stroke="${O}" stroke-width="4.8" stroke-linecap="round"/><path d="M15.4 53.8H35" stroke="#DCE5F0" stroke-width="2.4" stroke-linecap="round"/>`,
      // its coach: white above, red below, a lamp in one window
      railway_coach: `${lg("railway-tp-co", "#F06A5A", "#B3302E")}
        <path d="M3 19Q5 11 14 11H50Q59 11 61 19V22H3Z" fill="#74819E" ${SO}/><path d="M12 14.4H50" fill="none" stroke="#B4BED2" stroke-width="2" stroke-linecap="round"/><path d="M18 8H25V11H18ZM39 8H46V11H39Z" fill="#74819E" ${SOw(1.6)}/>
        <path d="M5 21H59V46H5Z" fill="#fff" ${SO}/><path d="M5 21H59V24H5Z" fill="#CBD7E5"/><path d="M5 35H59V46H5Z" fill="url(#railway-tp-co)"/><path d="M5 35H59M5 43.4H59" stroke="#FFD65A" stroke-width="1.4"/><path d="M5 21H59V46H5Z" fill="none" ${SO}/>
        ${[9, 21, 33].map((x, i) => `<rect x="${x}" y="24.6" width="9.6" height="8.6" rx="1.8" fill="#78B4DC" ${SOw(1.6)}/>${i === 1 ? `<path d="M${x + 2.4} 29.2L${x + 3.6} 26.4H${x + 6.2}L${x + 7.4} 29.2Z" fill="#FFD27A"/><path d="M${x + 4.9} 29.2V32.4" stroke="#FFE9B8" stroke-width="1.3"/>` : `<path d="M${x + 1.6} 30.4L${x + 5.4} 26.4" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/>`}`).join("")}
        <path d="M46 23.6H55.4V44.6H46Z" fill="none" stroke="${O}" stroke-width="1.5"/><rect x="48.4" y="25.6" width="4.6" height="7.4" rx="1.2" fill="#78B4DC" ${SOw(1.3)}/><circle cx="53.4" cy="38.4" r="1.1" fill="#FFD65A"/>
        <path d="M8 46H56V50H8Z" fill="#334059" ${SOw(1.6)}/>${[14, 25.6, 39, 50.6].map(x => `<circle cx="${x}" cy="53.4" r="5" fill="#52617D" ${S2}/><circle cx="${x}" cy="53.4" r="1.7" fill="#DCE5F0"/>`).join("")}`,
      // the signal by the crossing, its arm up: the line is clear
      railway_signal: `<path d="M10 60Q11 53 20 53.6Q28 50.6 35 53.4Q43 53.4 44 60Z" fill="#5DB25B" ${SO}/>
        <path d="M24 56V13H31V56Z" fill="#fff" ${SO}/><path d="M28.6 14V55H30V14Z" fill="#B4C3D8"/><path d="M27.5 3L32.4 12.6H22.6Z" fill="#D8403A" ${S2}/>
        <path d="M37 24V54M42.6 24V54M37 29.6H42.6M37 36H42.6M37 42.4H42.6M37 48.6H42.6" stroke="${O}" stroke-width="1.9" stroke-linecap="round"/>
        <g transform="rotate(-38 27.5 21)"><path d="M26 15.6H60V26.4H26Z" fill="#E5473D" ${SO}/><path d="M48 15.6H54V26.4H48Z" fill="#fff"/><path d="M31 18.4H44" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".5"/></g>
        <circle cx="17" cy="27" r="8.4" fill="#26365A" ${SO}/><circle cx="17" cy="27" r="5" fill="#38C878"/><circle cx="15.2" cy="25.2" r="1.6" fill="#fff"/>`,
      // the tunnel in the mountain's foot
      railway_tunnel: `${lg("railway-tp-st", "#FFFFFF", "#C3D0E2")}
        <path d="M2 55L10 30L19 24L27 5L37 19L44 17L55 38L62 55Z" fill="#7C99C1" ${SO}/><path d="M27 5L37 19L44 17L55 38L62 55H44L38 32L30 24Z" fill="#5F7EAA"/><path d="M10 30L19 24L23 14.6L22 34L13 44Z" fill="#A3BBD9"/>
        <path d="M27 5L37 19L33.6 24L30 19.6L26 25.6L21.4 19Z" fill="#fff"/><path d="M27 5L37 19L33.6 24L30 19.6Z" fill="#D3E4F6"/><path d="M2 55L10 30L19 24L27 5L37 19L44 17L55 38L62 55Z" fill="none" ${SO}/>
        <path d="M15 55V33H49V55Z" fill="url(#railway-tp-st)" ${S2}/><path d="M12.6 28.6H51.4V34H12.6Z" fill="#fff" ${S2}/><path d="M15 41H20M15 48H20M44 41H49M44 48H49" stroke="#8398B6" stroke-width="1.4"/>
        <path d="M19.6 55V47A12.4 11.6 0 0 1 44.4 47V55Z" fill="#fff" ${SOw(1.6)}/><path d="M23.2 39.4L26 42.4M28 36L29.4 40M36 36L34.6 40M40.8 39.4L38 42.4" stroke="#8398B6" stroke-width="1.5"/><path d="M23.6 55V47.4A8.4 7.8 0 0 1 40.4 47.4V55Z" fill="#26344F" ${SOw(1.6)}/>
        <path d="M2 55H62V59.4Q62 61.4 60 61.4H4Q2 61.4 2 59.4Z" fill="#7FCB68" ${SO}/><path d="M25 56.4H39M22 59.6H42" stroke="#8F7F84" stroke-width="2"/><path d="M29 52L24.6 61M35 52L39.4 61" stroke="${O}" stroke-width="2.8"/><path d="M29 52L24.6 61M35 52L39.4 61" stroke="#E4EBF4" stroke-width="1.3"/>`,
      // the brick station with its clock tower and blue slates
      railway_station: `${lg("railway-tp-br", "#F08E78", "#C2543F")}
        <path d="M5 35H59V57H5Z" fill="url(#railway-tp-br)" ${SO}/><path d="M2 36L10 26H54L62 36Z" fill="#3F78B4" ${SO}/><path d="M12 29H20M44 29H52M8 32.6H20M44 32.6H56" stroke="#2C5A92" stroke-width="1.5" stroke-linecap="round"/><path d="M5 37.6H59" stroke="#fff" stroke-width="2.2"/>
        <path d="M22 57V17H42V57Z" fill="url(#railway-tp-br)" ${SO}/><path d="M23.6 18V56M40.4 18V56" stroke="#fff" stroke-width="2"/><path d="M19 18L32 3L45 18Z" fill="#3F78B4" ${SO}/><path d="M32 5L42.4 16.6H33.6Z" fill="#2C5A92"/><path d="M32 3V.8" stroke="${O}" stroke-width="2.4" stroke-linecap="round"/>
        <circle cx="32" cy="26" r="7" fill="#FFC93F" ${S2}/><circle cx="32" cy="26" r="4.9" fill="#fff"/><path d="M32 26V22.6M32 26L34.6 27.4" stroke="${O}" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M26.6 57V45.4A5.4 5.4 0 0 1 37.4 45.4V57Z" fill="#fff" ${S2}/><path d="M28.8 57V45.8A3.2 3.2 0 0 1 35.2 45.8V57Z" fill="#B5483C"/><circle cx="33.8" cy="50.6" r=".9" fill="#FFC93F"/>
        ${[8.6, 47.4].map(x => `<path d="M${x} 53V45.4A4 4 0 0 1 ${x + 8} 45.4V53Z" fill="#BFE6F6" ${SOw(1.7)}/><path d="M${x + 4} 41.6V53M${x} 47.4H${x + 8}" stroke="#fff" stroke-width="1.2"/>`).join("")}<path d="M2 57H62V61H2Z" fill="#E4EBF4" ${S2}/>`,
      // the guard's brass whistle on its blue cord
      railway_whistle: `${lg("railway-tp-wh", "#FFE38A", "#D9962A")}
        <path d="M20 26Q8 22 10 12Q13 4 22 6.4Q30 9.4 34.6 5.4Q39 2 43 5" fill="none" stroke="${O}" stroke-width="5.6" stroke-linecap="round"/><path d="M20 26Q8 22 10 12Q13 4 22 6.4Q30 9.4 34.6 5.4Q39 2 43 5" fill="none" stroke="#3F7FC4" stroke-width="2.8" stroke-linecap="round"/>
        <circle cx="21.6" cy="26.4" r="3.6" fill="none" stroke="${O}" stroke-width="4"/><circle cx="21.6" cy="26.4" r="3.6" fill="none" stroke="#DCE5F0" stroke-width="1.6"/>
        <path d="M26 25H60V38H46A17 17 0 1 1 26 25Z" fill="url(#railway-tp-wh)" ${SO}/><path d="M39 25H47V32H39Z" fill="#5A3B18" ${SOw(1.6)}/><path d="M54 25V38" stroke="${O}" stroke-width="1.6"/>
        <circle cx="28" cy="42" r="8" fill="#BC7C20" ${SOw(1.8)}/><circle cx="29" cy="44" r="4.6" fill="#C98A58" ${SOw(1.4)}/><path d="M49.4 28.6H51.4M15 39Q16.4 32 22.4 29.6" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".85"/>`,
      // a round trip ticket, punched once
      railway_ticket: `<g transform="rotate(-11 32 32)"><path d="M4 16H60V26A5.6 5.6 0 0 0 60 38V48H4V38A5.6 5.6 0 0 0 4 26Z" fill="#fff" ${SO}/><path d="M5.4 17.4H16V46.6H5.4V38.8A6.8 6.8 0 0 0 5.4 25.2Z" fill="#14825A"/><path d="M16 17.4H18.6V46.6H16Z" fill="#FFC93F"/>
        ${T("ROUND", 36, 29.4, 8.6, "#1E2C44", 29)}${T("TRIP", 32.4, 39.6, 9.6, "#D8403A", 22)}<path d="M22 43.4H40" stroke="#A3BBD9" stroke-width="1.6" stroke-linecap="round"/><circle cx="50.4" cy="42.6" r="2.9" fill="#BFE0F2" ${SOw(1.5)}/></g>`,
      // the control box on the table: a dial, a lever and two bulbs
      railway_controls: `${lg("railway-tp-cb", "#5E76A6", "#2B3C66")}
        <path d="M56 40Q63 40 61.4 32Q60.6 27.4 62.6 24" fill="none" stroke="${O}" stroke-width="4.4" stroke-linecap="round"/><path d="M8 24L13 17H51L56 24Z" fill="#8296C4" ${SO}/><path d="M4 28Q4 23 9 23H55Q60 23 60 28V54H4Z" fill="url(#railway-tp-cb)" ${SO}/><path d="M9 26.6H54" stroke="#A9BADF" stroke-width="1.6" stroke-linecap="round"/>
        <circle cx="18.6" cy="40" r="10" fill="#FFC93F" ${S2}/><circle cx="18.6" cy="40" r="7.4" fill="#fff"/><path d="M13.4 42.4A5.6 5.6 0 0 1 15.4 35.4" fill="none" stroke="#38C878" stroke-width="2"/><path d="M22 35.4A5.6 5.6 0 0 1 23.8 42" fill="none" stroke="#E5473D" stroke-width="2"/><path d="M18.6 40.6L21 35.6" stroke="${O}" stroke-width="1.9" stroke-linecap="round"/>
        <rect x="33" y="28" width="8" height="21" rx="3.6" fill="#1A2440" ${SOw(1.6)}/><path d="M37 41L41.4 15" stroke="${O}" stroke-width="5.2" stroke-linecap="round"/><path d="M37 41L41.4 15" stroke="#DCE5F0" stroke-width="2.4" stroke-linecap="round"/><circle cx="42" cy="11" r="6" fill="#E5473D" ${S2}/><circle cx="40.2" cy="9.2" r="1.7" fill="#fff"/>
        <circle cx="50.6" cy="33" r="4" fill="#E5473D" ${SOw(1.7)}/><circle cx="50.6" cy="44" r="4" fill="#38C878" ${SOw(1.7)}/><circle cx="49.4" cy="31.8" r="1.1" fill="#fff"/><circle cx="49.4" cy="42.8" r="1.1" fill="#fff"/><path d="M9 54H17V58H9ZM47 54H55V58H47Z" fill="#1A2440" ${SOw(1.6)}/>`
    }},
    pins: [
      {id: "tp-railway-wheel", name: "Driving Wheel Pin", kind: "badge", desc: "One of engine 24's red driving wheels, with a steel rim and a brass hub.",
        svg: `<svg viewBox="0 0 30 30"><defs><radialGradient id="railway-pin-w" cx=".36" cy=".3" r=".85"><stop offset="0" stop-color="#FA7B68"/><stop offset="1" stop-color="#A52A2E"/></radialGradient></defs>
          <circle cx="15" cy="15" r="14" fill="#334059"/><circle cx="15" cy="15" r="13" fill="#DCE5F0"/><circle cx="15" cy="15" r="11.2" fill="url(#railway-pin-w)"/><circle cx="15" cy="15" r="9" fill="#6A2230"/>
          ${Array.from({length: 10}, (_, i) => `<path d="M15 15V5.6" stroke="#E0443A" stroke-width="1.7" transform="rotate(${i * 36} 15 15)"/>`).join("")}<path d="M9.4 21.6A9 9 0 0 0 20.6 21.6L18.8 18.6H11.2Z" fill="#C93A34"/>
          <circle cx="15" cy="15" r="3.6" fill="#FFCB45"/><circle cx="15" cy="15" r="1.5" fill="#94621A"/><path d="M5.6 11.6A10.4 10.4 0 0 1 11.6 5.6" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" opacity=".8"/></svg>`},
      {id: "tp-railway-track", name: "Branch Line Tape", kind: "tape", desc: "Green tape with a strip of model track along the middle and a few flowers beside it.",
        svg: `<svg viewBox="0 0 86 26"><defs><clipPath id="railway-pin-tc"><path d="${tapeEdge}"/></clipPath></defs>
          <g clip-path="url(#railway-pin-tc)" opacity=".96"><rect width="86" height="26" fill="#7FCB68"/><path d="M0 0H86V4.4Q78 6.4 70 4.6T52 5T34 4.4T16 5.2T0 4.4Z" fill="#5DB25B"/><rect y="8" width="86" height="11.6" fill="#C3CDDA"/>
          ${Array.from({length: 15}, (_, i) => `<rect x="${i * 6 + .6}" y="7.4" width="3" height="12.8" rx=".6" fill="#8F7F84"/>`).join("")}<path d="M0 10.6H86M0 17H86" stroke="#52617D" stroke-width="2"/><path d="M0 10.1H86M0 16.5H86" stroke="#F1F6FB" stroke-width=".9"/>
          ${[[10, 23, "#FFFFFF"], [14.6, 22.2, "#FFFFFF"], [31, 23, "#FFD34E"], [55, 22.4, "#F58BA0"], [58.4, 23.6, "#F58BA0"], [76, 23, "#FFFFFF"], [22, 3, "#FFD34E"], [47, 2.8, "#FFFFFF"], [71, 3.2, "#F58BA0"]].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="1.2" fill="${c}"/>`).join("")}</g></svg>`}
    ],
    card: {id: "tp-railway", name: "Branch Line", desc: "A pale blue card with green engine 24 and its red and white coaches along the bottom, fir trees and a signal. In dark mode the headlamp and the coach windows are lit."}
  });
})();
