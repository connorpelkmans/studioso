/* Theme Collections, Vet Clinic (Fields) */
(() => {
  const O = "#2B2233";
  const S2 = SOw(2), S1 = SOw(1.6);
  const lg = (id, a, b, x2 = 0, y2 = 1) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>`;
  const wrapEdge = "M2.4 2.2L20 1L46 2.4L70 1.2L83 2.6L81 6L84 9.6L81.6 13L84.2 17L81.4 20.6L83 24L62 25L40 23.8L18 25L4 23.8L5.6 20L2 16.4L5 12.6L1.8 8.6L4.6 5.4z";
  const bone = (x, y, s, a, c) => `<path transform="translate(${x} ${y}) rotate(${a}) scale(${s})" d="M-5 -2.2C-4.6 -5 -8.4 -6.2 -9.4 -3.4C-11.6 -2.6 -11.4 .6 -9.8 .9C-11 3.4 -8.6 5.6 -6.4 4.2C-5.2 3.6 -5.2 2.8 -4.8 2.1L5 1.9C5.2 4.6 7.6 5.8 9.2 4.2C10.8 2.8 10 1 9.6 .4C11.6 -.8 11 -3.8 8.8 -4.2C6.8 -4.8 5.2 -3.6 5 -2Z" fill="${c}"`;

  TP_DATA.push({
    theme: "vetmed",
    pack: {name: "Waiting Room", items: {
      // the big dog, cone and all
      vetmed_dog: `<path d="M13 63C13 54 18 50 25 46C27 44 27.5 41 27.5 36H44C44 41 45 44 47 46C54 49 58 54 58.5 63Z" fill="#37303A" ${SO}/><path d="M30.5 36H42L43.5 46C46 51 45 54 42.5 55.5L41.5 58.5L38.5 58L36 61.5L33.5 58L30.5 58.5L29.5 55C27 53 26.5 50 28.5 46Z" fill="#FBF4E2"/>
        <ellipse cx="30.5" cy="22.5" rx="28.3" ry="15.6" transform="rotate(-12 30.5 22.5)" fill="#DCE8E0"/><path d="M3.6 24.6A27.9 15.3 -12 0 1 9.4 16.4L21.4 34.9A16.5 9.1 -12 0 0 17.9 39.8Z" fill="#fff" opacity=".85"/><path d="M50.1 9.3A27.9 15.3 -12 0 1 57.9 20.6L50.7 36.3A17.3 9.5 -12 0 0 45.9 29.4Z" fill="#B9CDC3"/><ellipse cx="30.5" cy="22.5" rx="28.3" ry="15.6" transform="rotate(-12 30.5 22.5)" fill="none" ${SO}/>
        <g transform="translate(9.6 4) scale(.68)"><path d="M16 23C9 20 6 26 9 33C11 36 14 35 16 32Z" fill="#4A4247" ${SOw(3)}/><path d="M14.5 25C11 24 9.5 27.5 11 31.5C12.5 32 14 31 14.8 29Z" fill="#C9685A"/>
        <path d="M32 11C43 10 50 18 50 29C52 40 45 50 32 51C20 51 13 42 14 30C14 19 21 12 32 11Z" fill="#37303A" ${SOw(3.6)}/>
        <path d="M29 11.6C33 10.8 35.5 12 35 17C34.6 24 37 27 41 31C46 37 43 48 32 49.6C21 49.6 15.6 42 17.6 35C19 30.5 25 29 27.4 23C28.6 19 27.5 14 29 11.6Z" fill="#FBF4E2"/>
        <path d="M40 33C44 30.5 48.6 33 49.5 36C48.4 43 44 47 38.6 48.6C42.5 44 43 38 40 33Z" fill="#B9622F"/><path d="M19 20C20.5 17.5 23.5 18 24 20.5C22.5 22 20 22 19 20ZM38 19.5C40 17 43.5 18 44 21C42 22.5 39 22 38 19.5Z" fill="#B9622F"/>
        <path d="M45 15C54 16 58.5 27 55.5 38C54 42 50.5 41 49.5 37C48.5 30 47 22 45 15Z" fill="#4A4247" ${SOw(3)}/>
        <ellipse cx="22.5" cy="27" rx="3.3" ry="3.9" fill="#fff" ${SOw(1.9)}/><ellipse cx="40.5" cy="27" rx="3.7" ry="4.1" fill="#fff" ${SOw(1.9)}/><circle cx="21.8" cy="27.6" r="2.3" fill="${O}"/><circle cx="39.6" cy="27.6" r="2.5" fill="${O}"/><circle cx="22.6" cy="26.5" r=".8" fill="#fff"/><circle cx="40.5" cy="26.4" r=".9" fill="#fff"/>
        <path d="M23 34.5C25 32.5 31.5 32.5 33 34.5C33.5 37 30 39 28 39C26 39 22.5 37 23 34.5Z" fill="${O}"/><path d="M25.5 34.6Q28 33.6 30 34.6" stroke="#9A919E" stroke-width="1.3" fill="none" stroke-linecap="round"/>
        <path d="M25.6 43.4H30.8V46.4A2.6 2.6 0 0 1 25.6 46.4Z" fill="#E98A80" ${SOw(1.9)}/><path d="M21 42Q25 45 28 41.5Q32 45 37 41" fill="none" stroke="${O}" stroke-width="2.5" stroke-linecap="round"/></g>
        <path d="M57.3 22.9A28.3 15.6 -12 0 1 6.2 33.8L23.2 48.5A13.6 7.5 -12 0 0 47.7 43.2Z" fill="#DCE8E0" fill-opacity=".62"/><path d="M57.3 22.9A28.3 15.6 -12 0 1 48.7 31.8L43.6 47.5A13.6 7.5 -12 0 0 47.7 43.2Z" fill="#B9CDC3" fill-opacity=".7"/><path d="M29.1 39.1A27.6 15.2 -12 0 1 23.5 39.4L30.9 50.3A14.3 7.9 -12 0 0 33.8 50.1Z" fill="#fff" opacity=".8"/>
        <path d="M19.5 38.6L29.6 50.8" stroke="${O}" stroke-width="1.2" stroke-linecap="round"/><ellipse cx="17.5" cy="40.6" rx="1.3" ry="1.1" fill="#7E9486"/><ellipse cx="21.3" cy="44.4" rx="1.3" ry="1.1" fill="#7E9486"/><ellipse cx="24.8" cy="47.9" rx="1.3" ry="1.1" fill="#7E9486"/>
        <path d="M47.9 41.9A16.1 8.9 -12 0 1 22.5 47.3" fill="none" stroke="#4F7B8A" stroke-width="3"/><path d="M57.3 22.9A28.3 15.6 -12 0 1 6.2 33.8L23.2 48.5A13.6 7.5 -12 0 0 47.7 43.2Z" fill="none" ${S2}/><path d="M7.2 34.4A29.2 16.1 -12 0 1 2.7 30L7.4 34.2A25.4 13.9 -12 0 0 11.3 38Z" fill="#D9A24A" ${SOw(1.2)}/>`,
      // the speckled hen, asleep
      vetmed_hen: `${lg("vetmed-tp-hen", "#FFF7E3", "#E2D0A8")}<path d="M46 32L52 15L57 13L56 20L62 20L58 27L63 30L52 41Z" fill="#6A5A4A" ${SO}/>
        <path d="M20 11L22 5L26 9L30 4L33 9L37 8L35 15H21Z" fill="#C24A34" ${S2}/>
        <path d="M27 10C17 10 13 18 13 25C12 31 6 36 6 45C6 55 15 60 30 60C46 60 57 55 57 42C57 34 51 30 45 31C40 31.5 38 27 38 22C38 15 34 10 27 10Z" fill="url(#vetmed-tp-hen)" ${SO}/>
        <path d="M9 50C15 55 26 54.5 33 50C41 54 50 50 55.4 44C54 54 45 58.6 30 58.6C18 58.6 11 56 9 50Z" fill="#CDB78A"/>
        <path d="M28 38C35 34 47 36 52 44C45 44 47 50 40 49C41 53 32 52 28 46Z" fill="#CDB78A" ${S2}/><path d="M34 41Q40 41.5 45 44M33 45Q37 46 40 48" fill="none" stroke="#6A5A4A" stroke-width="1.5" stroke-linecap="round"/>
        <path d="M14 21L5 25.5L14 28.5Z" fill="#E39A34" ${S2}/><path d="M14.5 28.5C18 28 19 32 18 36C16.5 38.5 13 37 13 33Z" fill="#C24A34" ${S1}/>
        <path d="M20 21.5Q23.5 25 27 21" fill="none" stroke="${O}" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M22 33l2 3M29 30l1 3.4M17 42l2.4 2.4M24 43l1 3.4M14 48l2.6 1.6M31 31.5l2 2M21 50l2.8 1.2" stroke="#6A5A4A" stroke-width="2.4" stroke-linecap="round"/>`,
      // the lost tortoise with its bandage
      vetmed_tortoise: `${lg("vetmed-tp-sh", "#C79A55", "#8A6233")}<path d="M55 47L62 53L53 53Z" fill="#66704A" ${S2}/><path d="M23 48H34V57H22ZM43 47H53V57H43Z" fill="#66704A" ${S2}/>
        <path d="M22 50C14 52 11 45 10 41C5 41 2.5 36.5 3 32C4 26.5 9.5 24.5 14 26C19 28 19.5 34 21 38Z" fill="#94A267" ${SO}/><path d="M22 48C16 48 14 42 13.5 38.5L20 36L23 42Z" fill="#7A8753"/>
        <path d="M17 47C18 28 27 17 40 18C52 19 59 32 60 47C46 52 30 52 17 47Z" fill="url(#vetmed-tp-sh)" ${SO}/>
        <path d="M25 31L32 22.5L40 22L42 31L33 37ZM45 23L53 30L54.5 37L46 34ZM21 43L24 35L31 40L30 46ZM35 40L44 35L54 41L52 46.5L36 47Z" fill="#E0B870" opacity=".85"/>
        <path d="M15 45C28 51 48 51 61.5 44.5L61 50C48 55.5 28 55.5 16 50.5Z" fill="#6E4C28" ${S2}/>
        <path d="M38 17.5L43 14.5L55.5 29.5L51 33.5Z" fill="#EBC09C" ${S2}/><path d="M43 21.5L46.6 18.6L50.6 23.6L47 26.6Z" fill="#D09A74"/>
        <path d="M17 47L27 46L29 58H15Z" fill="#94A267" ${S2}/><path d="M46 47H56L58 58H45Z" fill="#94A267" ${S2}/><path d="M17 57v-2.3M19.5 57v-2.7M22 57v-2.8M24.5 57v-2.7M27 57v-2.3M47.6 57v-2.4M50.2 57v-2.8M52.8 57v-2.8M55.4 57v-2.4" stroke="#F4ECD2" stroke-width="1.35" stroke-linecap="round"/>
        <circle cx="9.8" cy="32" r="2.7" fill="${O}"/><circle cx="9" cy="31" r=".95" fill="#fff"/><path d="M4 36.5Q7 38.5 10 36.8" fill="none" stroke="${O}" stroke-width="1.6" stroke-linecap="round"/>`,
      // the treat jar that never closes
      vetmed_jar: `<path d="M15 19H49C49 23 54 25 54 31V55Q54 61 48 61H16Q10 61 10 55V31C10 25 15 23 15 19Z" fill="#D9E8DF" ${SO}/>
        ${bone(22, 53, 1.05, 12, "#CE9650")} ${S1}/>${bone(42, 54, 1.05, -16, "#B27C36")} ${S1}/>${bone(20, 41, 1.05, 78, "#CE9650")} ${S1}/>${bone(45, 42, 1.05, -64, "#DDAE6A")} ${S1}/>${bone(33, 32, 1.05, 18, "#CE9650")} ${S1}/>
        <path d="M19 37L46 35L47 51L20 52.5Z" fill="#FBF4E2" ${S2}/>${bone(33, 44, 1.02, -6, "#B9482F")}/>
        <path d="M14 31V53" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".85"/>
        <path d="M11 13L50 5L52.5 11.5L13 20Z" fill="#C08A4E" ${SO}/><path d="M13 14L49.5 6.7" stroke="#E2B47A" stroke-width="2" stroke-linecap="round"/><path d="M27 9C25 4 29 1.8 32 2C35.5 2 37 5 35.5 7.5" fill="#8E5E30" ${S2}/>`,
      // an X-ray with the bath duck in it
      vetmed_xray: `<rect x="4" y="7" width="56" height="50" rx="3" fill="#EAF1DF" ${SO}/><path d="M8 11.5L56.5 11L56 53L8.5 53.5Z" fill="#35565A"/>
        <path d="M8.2 24C20 15 40 14 50 21C54 24 56 28 56.2 31V53H46C47 45 44 42 38 42.5C31 43 25 44 21 46V53.2H8.4Z" fill="#5C8586"/>
        <path d="M9 24Q28 15 47 21Q53 24 55.5 31" fill="none" stroke="#EDF3DC" stroke-width="3.6" stroke-dasharray="2.8 1"/>
        <path d="M17 23Q21 32 17 40M21 22Q26 31 22 41M25 21.4Q31 31 27 41M29 21Q36 30 32 40M33 20.8Q39 28 37 36M37 21Q42 26 41 32" fill="none" stroke="#EDF3DC" stroke-width="1.7" stroke-linecap="round"/>
        <path d="M15 23L12 34L17 41L15 52M49 22L51 31L46 41L50 52" fill="none" stroke="#EDF3DC" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M27 42C26 37 30 35 33 36C31 32 33 27.5 38 27.5C42 27.5 43.6 31 43 33L47 34.5L43 36C44 38 46 37 48 35.5C48.5 42 45 46 38 46C32 46 28 45 27 42Z" fill="#F4F7E6" stroke="#35565A" stroke-width="1.8" stroke-linejoin="round"/><path d="M31 41.5Q36 43.5 40 40.5" fill="none" stroke="#9DB8B0" stroke-width="1.6" stroke-linecap="round"/><circle cx="39.5" cy="31.8" r="1.3" fill="#35565A"/>
        <path d="M14 4.5V11M50 4.5V11" stroke="${O}" stroke-width="6" stroke-linecap="round"/><path d="M14 4.5V11M50 4.5V11" stroke="#9AA89B" stroke-width="2.8" stroke-linecap="round"/>`,
      // first prize, somewhere
      vetmed_rosette: `<path d="M22 34L12 60L20 56L25 62L33 38Z" fill="#8E2F1E" ${SO}/><path d="M42 34L53 59L45 56L41 62L31 38Z" fill="#B9482F" ${SO}/>
        <path d="M32 2L37 5.6L43 4.3L45.6 9.7L51.5 11L51.5 17.2L56 21L53.5 26.5L55 32.5L49.8 35.6L48 41.5L42 41.6L37.8 46L32 43.6L26.2 46L22 41.6L16 41.5L14.2 35.6L9 32.5L10.5 26.5L8 21L12.5 17.2L12.5 11L18.4 9.7L21 4.3L27 5.6Z" fill="#C24A34" ${SO}/>
        <path d="M32 6V12M40 8L37.5 13M46.5 14L42 17M50 22H44.5M48 31L43 28.5M42 38L39 33.5M32 41V35M22 38L25 33.5M16 31L21 28.5M14 22H19.5M17.5 14L22 17M24 8L26.5 13" stroke="#8E2F1E" stroke-width="1.8" stroke-linecap="round"/>
        <circle cx="32" cy="23.5" r="12" fill="#FBF4E2" ${S2}/><path d="M32 23.4C35 23.4 38 26.4 37 29C36 31 34 30 32 30.2C30 30.4 28 31 27 29C26 26.4 29 23.4 32 23.4Z" fill="#8E2F1E"/><ellipse cx="25.6" cy="22.6" rx="1.9" ry="2.5" transform="rotate(-24 25.6 22.6)" fill="#8E2F1E"/><ellipse cx="29.8" cy="18.6" rx="1.9" ry="2.6" transform="rotate(-6 29.8 18.6)" fill="#8E2F1E"/><ellipse cx="34.6" cy="18.7" rx="1.9" ry="2.6" transform="rotate(8 34.6 18.7)" fill="#8E2F1E"/><ellipse cx="38.6" cy="22.8" rx="1.9" ry="2.5" transform="rotate(26 38.6 22.8)" fill="#8E2F1E"/>`,
      // one muddy rubber boot
      vetmed_boot: `${lg("vetmed-tp-bt", "#7DA65F", "#3F6233", 1, 0)}<path d="M14 5L36 3L37 27C38 36 43 39 51 41C59 43 61 49 60 55H12C11 38 14 22 14 5Z" fill="url(#vetmed-tp-bt)" ${SO}/>
        <path d="M12.5 45C17 42 20 49 25 46C31 42 34 49 40 46C46 43.5 53 49 59.5 48V55H12.5Z" fill="#7A5233"/><path d="M29 38l2 3M45 42.5l2.4 1.6M20 37l.6 3" stroke="#7A5233" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M10 54H61L60 61H11Z" fill="#2F3A26" ${SO}/><path d="M18 58h3M26 58h3M34 58h3M42 58h3M50 58h3" stroke="#66704A" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M12.5 4.5L37.5 2.2L38 9L13 11.5Z" fill="#2F4A2B" ${S2}/><path d="M19 16C18 24 17.6 30 17.5 38" stroke="#C4DBA6" stroke-width="3" stroke-linecap="round" opacity=".8" fill="none"/>
        `,
      // the leash that got chewed through
      vetmed_leash: `<path d="M20 12C6 16 3 33 13 41C22 48 36 43 37 33C38 24 27 21 22 28C17 36 26 48 41 47" fill="none" stroke="${O}" stroke-width="9.6" stroke-linecap="round"/><path d="M20 12C6 16 3 33 13 41C22 48 36 43 37 33C38 24 27 21 22 28C17 36 26 48 41 47" fill="none" stroke="#E3A62F" stroke-width="5.2" stroke-linecap="round"/>
        <path d="M18 14C8 18 6 31 14 38M24 27C21 34 28 45 40 46" fill="none" stroke="#FFE3A0" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="4 3"/>
        <path d="M39 42L46 41L51 37L50 42L57 41L52 45.5L58 49L50.5 49.5L52 55L45.5 51.5L39 52Z" fill="#E3A62F" ${S2}/><path d="M47 44l5-1.5M47.5 47.5l4.6.8M46 50l2.6 1.6" stroke="#B9801F" stroke-width="1.5" stroke-linecap="round"/>
        <path d="M18 7L27 5L30 13L21 17Z" fill="#8E3F24" ${S2}/><path d="M29 7L36 5.5Q39 5 40 8L41 11.5" fill="none" stroke="${O}" stroke-width="5.6" stroke-linecap="round"/><path d="M29 7L36 5.5Q39 5 40 8L41 11.5" fill="none" stroke="#C9D2CE" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M41 12C36 15 37 24 43 25.5C50 27 53 18 48.5 13.5" fill="none" stroke="${O}" stroke-width="6" stroke-linecap="round"/><path d="M41 12C36 15 37 24 43 25.5C50 27 53 18 48.5 13.5" fill="none" stroke="#C9D2CE" stroke-width="3" stroke-linecap="round"/><path d="M40 15C39 18 40 21 42 22.5" fill="none" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/>`
    }},
    pins: [
      {id: "tp-vetmed-paw", name: "Bandaged Paw Pin", kind: "badge", desc: "A white paw in yellow vet wrap, with a heart someone drew on in marker.",
        svg: `<svg viewBox="0 0 30 30"><path d="M9.4 2.4L21 1.4L20.6 15H9.8Z" fill="#37303A" stroke="#2B2233" stroke-width="1.2" stroke-linejoin="round"/>
          <path d="M9 18C5 19 3.6 23 4.4 26.4C5 28.6 8 28.8 15 28.8C22 28.8 24.8 28.6 25.4 26.4C26.2 23 25 19 21 18Z" fill="#FFF8E8" stroke="#2B2233" stroke-width="1.2" stroke-linejoin="round"/><path d="M10 24.5V28.2M15 24V28.4M20 24.5V28.2" stroke="#B9AB8C" stroke-width="1.3" stroke-linecap="round"/>
          <path d="M7.6 6.4L22 5.2L22.8 20L7.4 21Z" fill="#E9AE38" stroke="#2B2233" stroke-width="1.2" stroke-linejoin="round"/><path d="M8 10L22 8.4M8 18L22.3 16.6M20 5.6L20.7 19.8" stroke="#B9801F" stroke-width="1.2"/><path d="M22.4 8L27 5.4L25.8 8.4L28.4 9.6L24.5 11.6Z" fill="#E9AE38" stroke="#2B2233" stroke-width="1" stroke-linejoin="round"/>
          <path d="M14.6 16.6C10.6 14.2 10.8 11 13 10.8C14 10.7 14.5 11.4 14.8 12.2C15.2 11.2 16 10.5 17 10.7C19.2 11.2 18.6 14.4 14.6 16.6Z" fill="#B9482F"/></svg>`},
      {id: "tp-vetmed-wrap", name: "Vet Wrap Tape", kind: "tape", desc: "Crinkly yellow vet wrap torn off by hand, with dog treats drawn on in red marker.",
        svg: `<svg viewBox="0 0 86 26"><defs><clipPath id="vetmed-pin-tc"><path d="${wrapEdge}"/></clipPath></defs>
          <g clip-path="url(#vetmed-pin-tc)"><rect width="86" height="26" fill="#E9AE38"/>
          ${[7, 12.5, 20, 24, 31, 37.5, 41, 49, 55, 59.5, 67, 73, 77.5].map((x, i) => `<path d="M${x} 0Q${x + (i % 3 - 1) * 2.4} 13 ${x + (i % 2 ? 1.4 : -.8)} 26" fill="none" stroke="${i % 3 ? "#C98E25" : "#F7CF7A"}" stroke-width="${i % 3 ? 1 : 1.6}"/>`).join("")}
          <path d="M0 4.5Q40 3 86 5" stroke="#F7CF7A" stroke-width="1.4" fill="none"/>
          ${[[17, 13.5, -14], [42, 12, 9], [68, 14, -5]].map(([x, y, a]) => `<path transform="translate(${x} ${y}) rotate(${a}) scale(.78)" d="M-5 -2.2C-4.6 -5 -8.4 -6.2 -9.4 -3.4C-11.6 -2.6 -11.4 .6 -9.8 .9C-11 3.4 -8.6 5.6 -6.4 4.2C-5.2 3.6 -5.2 2.8 -4.8 2.1L5 1.9C5.2 4.6 7.6 5.8 9.2 4.2C10.8 2.8 10 1 9.6 .4C11.6 -.8 11 -3.8 8.8 -4.2C6.8 -4.8 5.2 -3.6 5 -2Z" fill="none" stroke="#A53B22" stroke-width="1.9" stroke-linejoin="round"/>`).join("")}</g></svg>`}
    ],
    card: {id: "tp-vetmed", name: "Patient Record", desc: "A cream record card above a row of terracotta tiles, with the lost tortoise walking off along the bottom. By lamplight in dark mode."}
  });
})();
