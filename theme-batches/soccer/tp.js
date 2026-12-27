/* Theme Collections, batch soccer (Hobbies) */
(() => {
  const O = "#2B2233", S2 = SOw(2), S1 = SOw(1.4);
  const lg = (id, a, b, x2 = 0, y2 = 1) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>`;
  const L = (d, c, w) => `<path d="${d}" fill="none" stroke="${O}" stroke-width="${w + 2.4}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const ln = (d, c, w, o) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${o ? ` opacity="${o}"` : ""}/>`;

  TP_DATA.push({
    theme: "soccer",
    pack: {name: "Match Day", items: {
      // the old ball, just out of the goalmouth
      soccer_ball: `<path d="M4 55Q8 51 14 53L12 46L18 52L20 44L24 52Q34 54 42 52L45 45L47 52L53 47L52 53Q60 53 61 56Q50 60 32 60T4 55Z" fill="#5C9F48" ${S2}/>
        <g transform="translate(32 30)"><circle r="23" fill="#FFFFFF"/>
        <path d="M-4.1-2.3L-3 0.6L-1.8 3.5L-0.5 6.3M1.3-9.6L4.3-9.4L7.4-9L10.2-8.5M-12.3-12.4L-14.1-13.1L-15.6-13.7L-16.9-13.9M-3.8-15.9L-2.5-17.9L-1.2-19.6L0.2-21M-12.5-4L-14.4-1.7L-16 0.6L-17.3 2.9M8.4 7.5L10.4 5.1L12.3 2.6L13.8 0.1M0.7 18.6L-0.1 20.2L-0.9 21.4L-1.7 22.3M-5.3 13.1L-8.3 12.8L-11.1 12.2L-13.7 11.4M9.2 15.1L11.4 15.4L13.5 15.5L15.3 15.3M20.2-8.1L20.9-8.5L21.2-8.8M14.2-13.5L12.7-15.9L11-18L9.1-19.8M20 0.3L20.6 2.9L20.8 5.5L20.7 7.9M-10.1 20.6L-12.3 19.1L-14.3 17.3L-16.1 15.2M-10.3-20.6L-7.4-21.7L-4.4-22.5M-21.7-7.1L-22.1-4.4L-22.2-1.5L-21.9 1.3" fill="none" stroke="#AFC0CE" stroke-width="1.3"/><path d="M-3.8-15.9L-2.1-14.1L-0.4-11.9L1.3-9.6L-0.5-7.3L-2.4-4.8L-4.1-2.3L-7-2.9L-9.9-3.5L-12.5-4L-12.7-6.9L-12.6-9.8L-12.3-12.4L-9.6-13.8L-6.7-15ZM0.7 18.6L-1.4 17.1L-3.4 15.2L-5.3 13.1L-3.8 11.1L-2.2 8.7L-0.5 6.3L2.5 6.8L5.5 7.2L8.4 7.5L8.8 10.2L9.1 12.8L9.2 15.1L6.5 16.5L3.6 17.7ZM20 0.3L18.3 0.3L16.2 0.2L13.8 0.1L12.9-2.8L11.7-5.7L10.2-8.5L11.8-10.3L13.1-12L14.2-13.5L16.5-11.9L18.5-10.1L20.2-8.1L20.5-5.4L20.4-2.5ZM-9.6 20.9L-9.8 20.8L-10 20.7L-10.1 20.6L-7.4 21.6L-4.6 22.1L-1.7 22.3L0.3 22.8L2.4 22.9L4.4 22.6L3 22.8L1.5 23L-0.2 23L-3.5 22.7L-6.7 22ZM-16.3-16.2L-15.2-17.3L-14.1-18.2L-12.9-19L-14.5-17.6L-15.8-15.9L-16.9-13.9L-18.8-11.9L-20.4-9.5L-21.7-7.1L-21.7-7.5L-21.6-7.9L-21.5-8.2L-20.2-11.1L-18.4-13.8ZM10.1-20.7L9.9-20.7L9.6-20.4L9.1-19.8L6.3-20.5L3.2-20.9L0.2-21L-1.4-21.9L-3-22.4L-4.4-22.5L-2.4-22.9L-0.3-23L1.8-22.9L4.7-22.5L7.5-21.7ZM-21.1 8.9L-21.8 6.5L-22 3.9L-21.9 1.3L-20.7 1.9L-19.2 2.4L-17.3 2.9L-16.4 5.8L-15.2 8.8L-13.7 11.4L-14.8 12.9L-15.6 14.2L-16.1 15.2L-18.1 13.3L-19.8 11.2ZM17.7 14.7L16.2 16.3L14.6 17.8L12.9 19L14 18.1L14.8 16.8L15.3 15.3L17.4 13.1L19.3 10.6L20.7 7.9L21.4 7.8L21.7 7.5L21.9 7.2L20.8 9.7L19.4 12.3Z" fill="#22304A"/>
        <path d="M-23 0.6A23 23 0 0 0 21.6 8Q12 17 -1 14.6Q-15 12 -18 -8Q-20 -12 -17.6 -14.8A23 23 0 0 0 -23 0.6Z" fill="#22304A" opacity=".17"/>
        <path d="M-15.6 16.8L-12 12.4L-7.6 14.6L-4 11.8L1.4 15.2L6 13.4L9.4 17L14 17.8A23 23 0 0 1 -15.6 16.8Z" fill="#A07A55"/>
        <path d="M7 -18Q14 -15 17.4 -8" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".9"/><circle r="23" fill="none" ${SO}/></g>
        <path d="M17 58L15.6 50.4L21 56.4L24 49.6L26 57ZM40 57.6L43 51L44.6 57Z" fill="#387538" ${S1}/>`,
      // a soccer shoe, laced and ready
      soccer_boot: `${lg("soccer-tp-bt", "#E8585A", "#C42F38")}
        <path d="M10.4 50H17.4L16.4 58.4H12ZM21.6 50.6H28.4L27.4 58.6H23ZM41 50.6H48L47 58.6H42.6ZM52 50H58.6L57.4 57.8H53.4Z" fill="#BACCD8" ${S1}/>
        <path d="M28.6 27L31 14.6Q34.6 10.6 38.6 14L42.4 30Z" fill="#B52D39" ${S2}/>${ln("M34.4 15.6L35.6 21", "#F7A6A2", 1.8, .9)}
        <path d="M6.8 45.6Q3.8 33 7.6 21.6Q10 15.4 15.6 18.4Q20.6 23.6 28 22.6L33 20.4Q39.6 30.4 49.4 34Q61 37.6 61.6 46Q61.6 49.6 56 49.6H11Q7.4 49.6 6.8 45.6Z" fill="url(#soccer-tp-bt)" ${SO}/>
        <path d="M9.6 21.4Q11.4 17.6 15.2 20Q20.4 25 28.2 24.2L32.4 22.4Q30.6 27.8 23.4 28.4Q14 28.4 9.6 21.4Z" fill="#7C1E2B"/>
        <path d="M46.6 33Q51.4 38.4 50 46.4Q56 47.4 61 45Q60 37.8 49.4 34Z" fill="#B52D39"/>${ln("M46.8 33.2Q51.4 38.6 50.2 45.6", "#2B2233", 1.4)}${ln("M54 39.4L53.4 43.6M57.4 41.2L56.8 44.4", "#7C1E2B", 1.4)}
        <path d="M13.4 45.4Q19.6 41.6 21.6 33L29 32.4Q26.6 41.6 21.6 45.4Z" fill="#fff" ${S1}/>
        ${L("M33.4 27.4L40.2 23.2M37.4 31.8L44 27.8M42 35.2L47.6 31.6", "#FFFFFF", 2)}${L("M33.4 27.4Q26 21.6 24.4 27Q25 31.4 33.4 27.4Q33 34.6 36.4 38.4", "#FFFFFF", 1.6)}
        <path d="M6.9 45.2Q22 47.4 34 46.4Q50 45.6 61.5 45.8Q61.6 51.8 55.4 51.8H12Q7.6 51.8 6.9 45.2Z" fill="#FFFFFF" ${S2}/>${ln("M9.4 28Q9.4 24 10.4 22.6", "#FFC9C4", 2, .9)}`,
      // from the snack stand, on its paper tray, first bite gone
      soccer_pie: `${lg("soccer-tp-pi", "#E9B266", "#C07E36")}
        ${L("M22 14Q18 10.6 21.6 7.4T21 2.4M35.6 12Q31.6 8.8 35.2 5.6T35 1.8", "#FFFFFF", 2)}
        <path d="M4 43L60 41.6L54.4 58Q32 61.4 9.4 58.4Z" fill="#FFFFFF" ${SO}/><path d="M9.6 44.4L13.4 57.6M50.6 43.4L47.6 57.4" fill="none" stroke="#D5393F" stroke-width="3"/><path d="M20.4 45L22.4 58.6M40.6 44.6L39 58.4M30.6 45L30.6 59" fill="none" stroke="#D5393F" stroke-width="3"/>
        <path d="M4 43L60 41.6L54.4 58Q32 61.4 9.4 58.4Z" fill="none" ${SO}/>
        <path d="M9.6 28L13.4 47Q32 51.6 50.4 46.4L54 27.4Z" fill="#B5722F" ${S2}/><path d="M14.4 33L16.6 45.6M22 35L23 47M31.6 35.6L31.6 48M41 35L40.2 47" fill="none" stroke="#8E5524" stroke-width="1.5" stroke-linecap="round"/>
        <path d="M5 27Q4.6 22.6 9 21.6Q12 15.6 22 14.4Q31 13 40 14.6L41.8 18.6L38 21.4L41.4 25L38.6 29.4L43 33.4Q38 36 31 35.8Q14 35.8 8.4 31Q5 30.6 5 27Z" fill="url(#soccer-tp-pi)" ${SO}/>
        <path d="M40 14.6Q52 17 54.6 21.8Q59.4 23 58.8 27.4Q58.4 31 54.6 31.2Q50 33.4 43 33.4L38.6 29.4L41.4 25L38 21.4L41.8 18.6Z" fill="#6A3A22" ${S2}/><path d="M43.6 20.6L47.6 20L48.4 23.4L44.6 24ZM48.6 25.6L52.4 25.4L52 28.8L48.8 28.4Z" fill="#A5643A"/><circle cx="45.4" cy="28.6" r="1.7" fill="#5C8C4C"/><circle cx="51.4" cy="22" r="1.4" fill="#F08A3C"/>
        ${ln("M9 30.4Q8.6 27.4 11 27M13.6 33.2Q13.6 30 16.4 30M20 34.6Q20.6 31.6 23.6 32M27.4 35Q28.4 32.2 31.4 32.8", "#8E5524", 1.5)}${ln("M20 21.6L25.6 24M27.6 19.4L31.4 23M21 26.6L25.4 28", "#8E5524", 1.7)}${ln("M12.6 21.6Q17 17.8 23 17.4", "#FBE3B4", 2, .85)}`,
      // one bank of floodlights, switched on
      soccer_lights: `${lg("soccer-tp-fl", "#7E98AE", "#5F7B91")}
        <path d="M28.6 38H35.4L38 61H26Z" fill="#8DA6B8" ${SO}/><path d="M33 39H35L37 60H33.6Z" fill="#5F7B91"/>${ln("M28.4 45.4H35.6M27.6 52.4H36.6", "#2B2233", 1.6)}
        <path d="M12 38.4H52V43.4H12Z" fill="#BACCD8" ${S2}/>
        <path d="M6.6 6H57.4Q60 6 60 8.6V35.4Q60 38 57.4 38H6.6Q4 38 4 35.4V8.6Q4 6 6.6 6Z" fill="url(#soccer-tp-fl)" ${SO}/><path d="M7.4 9.4H56.6" fill="none" stroke="#C9D8E3" stroke-width="2" stroke-linecap="round"/>
        ${[13.4, 25.8, 38.2, 50.6].map(x => [16.4, 29.4].map(y => `<circle cx="${x}" cy="${y}" r="5.2" fill="#FFF6D2" ${S1}/><path d="M${x - 2.8} ${y - 1}Q${x - 1.8} ${y - 3} ${x + .4} ${y - 3.2}" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/>`).join("")).join("")}`,
      // the corner flag, on its line
      soccer_flag: `<path d="M3.4 55Q17 45.6 34 47.4Q52 47 61 52Q62.6 58 57 60Q30 63.4 5.4 60.6Q2.4 58.6 3.4 55Z" fill="#5C9F48" ${SO}/><path d="M5.8 60.2L15.4 55.6L60.6 54.6M34.6 55.2Q34 59 27 61.2" fill="none" stroke="#FFFFFF" stroke-width="2.6" stroke-linejoin="round"/>
        ${L("M15.4 56L23.4 4.6", "#FFFFFF", 3)}${ln("M16.4 49.4L17.6 41.8M19 33.6L20.2 25.8", "#D5393F", 3)}
        <path d="M23.4 5.4Q32 11 40 7.6Q50 4 59.6 9.6Q54 16 56 26.6Q46 21.6 37.6 25Q29 28.6 20.4 24.4Z" fill="#D5393F" ${SO}/><path d="M41.6 7Q50 4 59.6 9.6Q54 16 56 26.6Q48 22.4 40 24.2Q43.4 15.6 41.6 7Z" fill="#B52D39" stroke="none"/>
        <path d="M23.4 5.4Q32 11 40 7.6Q50 4 59.6 9.6Q54 16 56 26.6Q46 21.6 37.6 25Q29 28.6 20.4 24.4Z" fill="none" ${SO}/>${ln("M27 11.6Q32 13.6 36 12", "#F7A6A2", 2, .85)}${ln("M51.4 13.4Q50 17 50.6 21", "#8E1F2D", 1.6)}
        ${L("M42.6 51.4Q42.4 47.6 40.4 45M46 51.6Q46.2 46.6 48 43.8M49.4 52Q50.6 48.8 53.4 47.4", "#387538", 1.5)}`,
      // a keeper's glove
      soccer_glove: `${lg("soccer-tp-gl", "#FFFFFF", "#D3DFEA")}
        <path d="M15.6 41Q14 34 8.4 30.4Q3.4 26.8 6 22.6Q9 18.6 14.4 21.4L18.4 24L15.4 11.4Q14.6 5.6 19 4.8Q23.6 4.2 24.8 9.4L26.4 15.6L27.2 7.4Q27.8 2.4 32.4 2.8Q36.8 3.2 36.6 8.4L36.2 15.8L38.8 9.2Q41 4.8 45 6.4Q48.8 8.2 47.4 12.8L44.6 21L48.4 17.6Q52.4 14.6 55 17.8Q57.2 20.8 54.2 24.6Q48 32 47.4 42Z" fill="url(#soccer-tp-gl)" ${SO}/>
        <path d="M20.4 28Q24 23.8 32 23.8Q41 24 43 28.4Q43.4 35 41.4 39.4H21.6Q20 33 20.4 28Z" fill="#2F6CB4" ${S1}/>${ln("M24.6 31.6Q32 28.4 39.4 32M25.4 36Q32 33.4 38.6 36.4", "#1F4A82", 1.5)}
        ${ln("M20 9.8L22.4 18.6M32 8L31.6 17.6M43.2 11.6L40.6 19.4M11 24.6L16.4 28.6M51.4 20.4L47.4 25", "#D5393F", 2.6)}
        <path d="M14 41.4Q31 38.4 49 42L49.6 52Q32 48.6 14 52Z" fill="#22304A" ${SO}/><path d="M40 41L58.6 44.4Q61.4 46.6 59.8 50.2L57 53.4L40.4 50.2Z" fill="#D5393F" ${S2}/>${ln("M44.4 44.6L55.4 46.6", "#F7A6A2", 1.6, .9)}
        <path d="M15.4 52Q31 49 47.6 51.6L47 58.6Q31 56.4 16.4 59Z" fill="#FFFFFF" ${S2}/>${ln("M20.4 52.4V57.4M26 51.8V56.8M31.8 51.6V56.6M37.6 51.8V56.8M43 52.2V57.2", "#AFC0CE", 1.5)}${ln("M10.6 27.4L15 31", "#fff", 2, .7)}`,
      // halftime
      soccer_oranges: `${lg("soccer-tp-or", "#FFB04E", "#F18A2C")}
        <path d="M3 47Q32 40 61 47Q58 58.4 32 58.8Q6 58.4 3 47Z" fill="#D6E3EE" ${SO}/><path d="M9 48.4Q32 43 55 48.4Q50 54.4 32 54.4Q14 54.4 9 48.4Z" fill="#FFFFFF"/><path d="M6.4 50Q12 56 25 57" fill="none" stroke="#2F6CB4" stroke-width="2" stroke-linecap="round"/>
        <g transform="rotate(9 44 38)"><path d="M26.6 32.6Q28 48 43 48.4Q58 47.6 59.4 32Q43 28.4 26.6 32.6Z" fill="#EE8230" ${SO}/><path d="M29.4 33.6Q31 45.4 43 45.8Q55 45 56.6 33Q43 30.2 29.4 33.6Z" fill="#FFF1D6"/><path d="M31.4 34.4L41 32.8L36.4 42.8Q32.4 39.6 31.4 34.4ZM42.4 32.8L43.8 32.8L48.6 42.6Q43.6 45.2 38 43.6ZM45.4 32.8L54.6 34Q53.4 39.4 50 41.8Z" fill="url(#soccer-tp-or)"/></g>
        <g transform="rotate(-16 20 30)"><path d="M4 22Q6 39.4 21 40Q36.4 39 37.6 21.4Q21 17.4 4 22Z" fill="#EE8230" ${SO}/><path d="M7 23Q9 36.8 21 37.2Q33 36.4 34.8 22.4Q21 19.4 7 23Z" fill="#FFF1D6"/><path d="M9 23.8L19 22L14.4 33.6Q10 30 9 23.8ZM20.4 22L21.8 22L26.8 33.4Q21.4 36.4 16 34.6ZM23.4 22L32.8 23.2Q31.6 29.6 28.2 32.6Z" fill="url(#soccer-tp-or)"/></g>`,
      // the trainer's bucket and sponge
      soccer_sponge: `${lg("soccer-tp-bk", "#4C88CC", "#2F6CB4")}
        <path d="M7.6 26Q8 6 32 5.6Q56 6 56.6 26" fill="none" stroke="${O}" stroke-width="5" stroke-linecap="round"/><path d="M7.6 26Q8 6 32 5.6Q56 6 56.6 26" fill="none" stroke="#C9D8E3" stroke-width="2.2" stroke-linecap="round"/><path d="M26 3.4H38V8.6H26Z" fill="#D5393F" ${S1}/>
        <path d="M6 24.6H58L51.6 57Q50.6 60 47 60H17Q13.4 60 12.4 57Z" fill="url(#soccer-tp-bk)" ${SO}/><path d="M45.6 26L42 58.6H47Q50.4 58.6 51 56L56.6 26Z" fill="#16305C" opacity=".2"/>
        <path d="M6 24.6Q6 19.6 32 19.4Q58 19.6 58 24.6Q58 29.6 32 29.8Q6 29.6 6 24.6Z" fill="#BFE0EE" ${SO}/><path d="M13 25.2Q20 27.4 27 26.6" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/>
        <path d="M27.4 26.4L25.6 14.6Q26 11 30 11.6L47 13.4Q51 14.2 50.4 18L48.6 26.8Q38 29.6 27.4 26.4Z" fill="#F7C544" ${S2}/><path d="M47 13.4Q51 14.2 50.4 18L48.6 26.8L44.4 27.6L46 14.6Z" fill="#D89A2A" opacity=".7"/><ellipse cx="31.6" cy="16.6" rx="1.7" ry="1.3" fill="#C98A1E"/><ellipse cx="38.6" cy="18.6" rx="1.9" ry="1.4" fill="#C98A1E"/><ellipse cx="33.4" cy="22.6" rx="1.3" ry="1" fill="#C98A1E"/><ellipse cx="41.6" cy="23.6" rx="1.2" ry="1" fill="#C98A1E"/>
        ${ln("M12.4 34L15.4 50", "#A9CDF0", 2.6, .8)}<path d="M9.6 38.6L54.8 38.2" stroke="${O}" stroke-width="1.6" opacity=".55"/><path d="M27 48.4H37M32 43.4V53.4" stroke="#FFFFFF" stroke-width="4.4"/>`
    }},
    pins: [
      {id: "tp-soccer-whistle", name: "Brass Whistle Pin", kind: "badge", desc: "A brass referee's whistle with a cork pea inside.",
        svg: `<svg viewBox="0 0 30 30">${lg("soccer-tp-wh", "#FBD463", "#D29A2C")}<path d="M4.4 9.6Q1.6 8.8 1.6 6.4T4.2 4.2Q6.4 4.2 6.8 7" fill="none" stroke="${O}" stroke-width="3" stroke-linecap="round"/><path d="M4.4 9.6Q1.6 8.8 1.6 6.4T4.2 4.2Q6.4 4.2 6.8 7" fill="none" stroke="#C9D8E3" stroke-width="1.2" stroke-linecap="round"/>
          <path d="M12 7.4H28V14.4L20.6 15.2Q21 24.4 12 25Q3 24.4 3 16Q3.4 8 12 7.4Z" fill="url(#soccer-tp-wh)" ${SOw(1.6)}/><path d="M13.4 7.4H18L16.6 12H12.6Z" fill="#22304A" ${SOw(.8)}/><circle cx="12" cy="16.4" r="4.8" fill="none" stroke="#A87522" stroke-width="1"/><circle cx="12" cy="16.4" r="1.6" fill="#B0702E"/><path d="M6 14Q6.8 10.8 9.6 9.8M20.6 9.4H26" fill="none" stroke="#FFF3CF" stroke-width="1.3" stroke-linecap="round"/><path d="M25.4 7.6V14.4" stroke="#A87522" stroke-width="1"/></svg>`},
      {id: "tp-soccer-pitch", name: "Mown Stripes Tape", kind: "tape", desc: "A strip of mown field with its white lines and a ball.",
        svg: `<svg viewBox="0 0 86 26"><defs><clipPath id="soccer-tp-tp"><path d="M3 1.5H83L81 5.3L83 9.2L81 13L83 16.8L81 20.7L83 24.5H3L5 20.7L3 16.8L5 13L3 9.2L5 5.3Z"/></clipPath></defs><g clip-path="url(#soccer-tp-tp)"><rect width="86" height="26" fill="#8DC65E"/><path d="M0 0H9V26H0ZM18 0H27V26H18ZM36 0H45V26H36ZM54 0H63V26H54ZM72 0H81V26H72Z" fill="#7BB752"/>
          <g fill="none" stroke="#FFFFFF" stroke-width="1" opacity=".92"><path d="M45 0V26M8.4 0V26M20 0V26"/><circle cx="45" cy="13" r="6.4"/><path d="M8.4 6.5H12.3V19.5H8.4M20 7.9A6.4 6.4 0 0 1 20 18.1"/></g><circle cx="45" cy="13" r="1" fill="#FFFFFF"/><circle cx="16.1" cy="13" r=".9" fill="#FFFFFF"/>
          <g transform="translate(60 17.4)"><circle r="4.2" fill="#FFFFFF"/><path d="M-0.7-2.9L0.2-1.8L-0.8-0.4L-2.3-0.7L-2.2-2.3ZM0.1 3.4L-1 2.4L-0.1 1.1L1.5 1.4L1.7 2.8ZM3.6 0.1L2.5 0L1.9-1.5L2.6-2.5L3.7-1.5ZM-1.8 3.8L-0.3 4.1L0.8 4.1L0 4.2ZM-3-3L-2.4-3.5L-3.1-2.5L-4-1.3L-3.9-1.5ZM1.8-3.8L1.7-3.6L0-3.8L-0.8-4.1L0.3-4.2ZM-3.9 1.6L-4 0.2L-3.2 0.5L-2.5 2.1L-2.9 2.8ZM3.2 2.7L2.4 3.5L2.8 2.8L3.8 1.4L4 1.3Z" fill="#22304A"/><circle r="4.2" fill="none" stroke="#22304A" stroke-width=".7"/></g></g></svg>`}
    ],
    card: {id: "tp-soccer", name: "Behind the Goal", desc: "A goal net hangs in one corner and a ball sits on the mown grass below. In dark mode the field is under floodlights."}
  });
})();
