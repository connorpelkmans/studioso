/* ===== module: 98-comp-pointgrey.js ===== */
/* Study Companions, Around the World */
(() => {
  const {INK, O, OW, LG, RG, puff} = COMP_KIT;
  const O2 = OW(2.2);
  const f1 = v => Math.round(v * 10) / 10;
  // the crow's beak, seen from the front: closed, or open a little
  const beak = open => open
    ? `<path d="M52.6 53.4L67.4 53.4L60 61.6Z" fill="#3A3C48" ${OW(2)}/><path d="M55 61L65 61L60 70Z" fill="#2E3038" ${OW(2)}/><path d="M56.6 61.2L63.4 61.2L60 65.4Z" fill="#E0566A"/><path d="M56 55.4L60 55.8" stroke="#8A8EA0" stroke-width="1.2" stroke-linecap="round"/>`
    : `<path d="M52.6 53.4L67.4 53.4L60 68Z" fill="#3A3C48" ${OW(2)}/><path d="M56 55.4L60 55.8" stroke="#8A8EA0" stroke-width="1.2" stroke-linecap="round"/><path d="M57.4 61.6L60 62.2" stroke="#1A1C22" stroke-width="1" stroke-linecap="round"/>`;
  // a red oak leaf pointing up, centred on (x, y), s its half-size
  const LEAF = [[0, -1], [.16, -.62], [.5, -.72], [.3, -.36], [.62, -.22], [.3, -.02], [.48, .22], [.14, .3], [.05, .85], [-.05, .85], [-.14, .3], [-.48, .22], [-.3, -.02], [-.62, -.22], [-.3, -.36], [-.5, -.72], [-.16, -.62]];
  const leafD = (x, y, s, a = 0) => { const c = Math.cos(a * Math.PI / 180), n = Math.sin(a * Math.PI / 180); return "M" + LEAF.map(([u, v]) => `${f1(x + (u * c - v * n) * s)} ${f1(y + (u * n + v * c) * s)}`).join("L") + "Z"; };

  COMP_DATA.push({
    theme: "pointgrey",
    companions: [
      {
        id: "pointgrey-kip", name: "Kip", kind: "Campus Crow", pose: "stand", wearColor: "#E3A92E",
        bio: "A clever campus crow who knows every shortcut between the library and your next class.",
        idle: ["headTilt", "wingFlutter", "topBob"], cheer: "wingFlutter", hatTop: true,
        neck: [60, 70],
        parts: {
          feet: `<path d="M48 104V110M44 111L48 108L52 111M72 104V110M68 111L72 108L76 111" fill="none" stroke="${INK}" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M48 104V110M44 111L48 108L52 111M72 104V110M68 111L72 108L76 111" fill="none" stroke="#4A4C58" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
          wingL: {svg: `${LG("pointgrey-kip-wl", [[0, "#3E4460"], [1, "#1C1E2A"]], 0, 0, 0.3, 1)}<path d="M41.4 74C32 77 27 88 28.6 101C30 102 33 101 35 98C34.6 102 37 103 39 100C40.6 94 43 86 44 78Z" fill="url(#pointgrey-kip-wl)" ${O}/><path d="M36 84L33 96M40 83L38 97" stroke="#5A6488" stroke-width="1.2" stroke-linecap="round" opacity=".8"/>`, pivot: [42, 77]},
          wingR: {svg: `${LG("pointgrey-kip-wr", [[0, "#3E4460"], [1, "#1C1E2A"]], 1, 0, 0.7, 1)}<path d="M78.6 74C88 77 93 88 91.4 101C90 102 87 101 85 98C85.4 102 83 103 81 100C79.4 94 77 86 76 78Z" fill="url(#pointgrey-kip-wr)" ${O}/><path d="M84 84L87 96M80 83L82 97" stroke="#5A6488" stroke-width="1.2" stroke-linecap="round" opacity=".8"/>`, pivot: [78, 77]},
          tail: {svg: `<path d="M54 100L48 116L56 113L60 118L64 113L72 116L66 100Z" fill="#23252F" ${O2}/>`, pivot: [60, 102]},
          body: `${RG("pointgrey-kip-b", [[0, "#4A5070"], [0.6, "#2C2F40"], [1, "#1A1B24"]], 0.4, 0.3, 0.8)}
            <ellipse cx="60" cy="88" rx="22" ry="19.5" fill="url(#pointgrey-kip-b)" ${O}/>
            <path d="M48 80Q60 74 72 80Q70 96 60 100Q50 96 48 80Z" fill="#3C4058" opacity=".9"/>
            <path d="M52 84Q55 86 58 84M62 84Q65 86 68 84M55 91Q58 93 61 91M59 91Q62 93 65 91" fill="none" stroke="#5E6684" stroke-width="1.2" stroke-linecap="round" opacity=".8"/>`,
          head: `${RG("pointgrey-kip-h", [[0, "#50587A"], [0.6, "#2C2F40"], [1, "#1A1B24"]], 0.4, 0.28, 0.8)}
            <circle cx="60" cy="46" r="24.5" fill="url(#pointgrey-kip-h)" ${O}/>
            <path d="M44 32Q50 25 59 24" fill="none" stroke="#7A86B4" stroke-width="2.8" stroke-linecap="round" opacity=".75"/>
            <path d="M40 40Q38 34 42 30" fill="none" stroke="#6A76A4" stroke-width="2" stroke-linecap="round" opacity=".5"/>`,
          face: `<ellipse cx="50" cy="44" rx="7.4" ry="7" fill="#8E97B8"/><ellipse cx="70" cy="44" rx="7.4" ry="7" fill="#8E97B8"/>`,
          top: {svg: `<path d="M55 24C52 16 54 10 58 7C58.6 12 60.6 15 61 22Z" fill="#2C2F40" ${O2}/><path d="M60 23C61 16 65 13 70 13C68.4 17 66.4 20 63.6 24Z" fill="#2C2F40" ${O2}/><path d="M56 22C51 18 46 18 44 20C47.4 22 50.6 23.4 55.6 24.4Z" fill="#2C2F40" ${O2}/>`, pivot: [60, 24]}
        },
        eyes: {lx: 50, rx: 70, y: 44, r: 4.4, style: "round", color: "#14151C"},
        mouth: {x: 60, y: 62, w: 3},
        mouths: {neutral: beak(false), smile: beak(false), open: beak(true), sleepy: beak(false)},
        cheeks: {lx: 41, rx: 79, y: 54, w: 3.6, h: 2.2, color: "#FF8FA8"},
        anchors: {top: [60, 23.5, 0.95, 0], neck: [60, 70.5, 0.95, 0, 40, 51], bow: [60, 80, 0.7], chest: [60, 78, 0.58], back: [84, 84, 0.8], hands: [60, 96, 0.85]},
        lines: {
          tap: ["Caw! I know a shortcut to your next class.", "I've been watching the library steps. You're my favourite.", "Shiny idea spotted! Go get it!", "Crows remember faces. I'll remember this win.", "Rain or shine, we fly on.", "Hop, hop, next task!", "I collect good grades. And bottle caps.", "You're smarter than the whole flock today!"],
          pet: ["Caw! Hehe, mind the feathers!", "Ooh, a head scratch. Very fancy."],
          hello: ["You're back! I saved you a spot on the oak branch.", "Caw caw! There you are!"],
          morning: ["Good morning! First crow on Main Mall today.", "Morning! The fountain's running and so are we."],
          night: ["The whole flock's heading home to roost. You too?", "Goodnight! See you at the clock tower tomorrow."],
          focus: ["Perched and quiet. Focus time.", "Not a single caw. Go get it."],
          done: ["CAW! What a session!", "Done! Victory lap around the clock tower!"],
          task: ["Caw! Done!", "Checked off! Shiny!", "Another one for the nest!", "Yes! Wings up!"],
          break: ["Break! Stretch your wings. I mean arms.", "Snack time? I accept fries."]
        }
      },
      {
        id: "pointgrey-oakley", name: "Oakley", kind: "Red Oak Acorn", pose: "sit", wearColor: "#C2402C",
        bio: "A round red oak acorn from Main Mall, saving up good study habits for the winter.",
        idle: ["topBob", "headTilt", "sway"], cheer: "hop",
        neck: [60, 66],
        parts: {
          top: {svg: `${LG("pointgrey-oakley-lf", [[0, "#E2683A"], [1, "#B8362A"]])}<path d="M60 22Q60 14 63 9" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M60 22Q60 14 63 9" fill="none" stroke="#6A4630" stroke-width="2.4" stroke-linecap="round"/>
            <path d="${leafD(72, 10, 11, 40)}" fill="url(#pointgrey-oakley-lf)" ${O2}/><path d="M64 15L79 4" stroke="#8A2418" stroke-width="1.1" stroke-linecap="round" opacity=".8"/>`, pivot: [60, 24]},
          feet: `<ellipse cx="48" cy="108" rx="8" ry="4.4" fill="#9A6234" ${O}/><ellipse cx="72" cy="108" rx="8" ry="4.4" fill="#9A6234" ${O}/>`,
          armL: {svg: `<ellipse cx="31" cy="78" rx="5.4" ry="8" transform="rotate(28 31 78)" fill="#C88A4A" ${O}/>`, pivot: [36, 72]},
          armR: {svg: `<ellipse cx="89" cy="78" rx="5.4" ry="8" transform="rotate(-28 89 78)" fill="#C88A4A" ${O}/>`, pivot: [84, 72]},
          body: `${RG("pointgrey-oakley-n", [[0, "#E8B070"], [0.55, "#C88A4A"], [1, "#9A6234"]], 0.4, 0.35, 0.8)}
            <path d="M60 110C44 110 33 98 33 80C33 64 40 52 60 52C80 52 87 64 87 80C87 98 76 110 60 110Z" fill="url(#pointgrey-oakley-n)" ${O}/>
            <path d="M42 70Q44 62 52 60" fill="none" stroke="#F6D2A0" stroke-width="3" stroke-linecap="round" opacity=".8"/>
            <path d="M60 104Q58 107 60 110" fill="none" stroke="#7A4A26" stroke-width="2" stroke-linecap="round"/>`,
          head: `${RG("pointgrey-oakley-c", [[0, "#9A6A44"], [0.7, "#74502E"], [1, "#5A3A20"]], 0.45, 0.3, 0.8)}
            <defs><clipPath id="pointgrey-oakley-cc"><path d="M30 58C30 36 44 22 60 22C76 22 90 36 90 58C80 62 70 63 60 63C50 63 40 62 30 58Z"/></clipPath></defs>
            <path d="M30 58C30 36 44 22 60 22C76 22 90 36 90 58C80 62 70 63 60 63C50 63 40 62 30 58Z" fill="url(#pointgrey-oakley-c)"/>
            <g clip-path="url(#pointgrey-oakley-cc)" fill="none" stroke="#4A2E18" stroke-width="1.3" opacity=".55">${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => `<path d="M${18 + i * 9} 64L${46 + i * 9} 18"/><path d="M${102 - i * 9} 64L${74 - i * 9} 18"/>`).join("")}</g>
            <path d="M30 58C30 36 44 22 60 22C76 22 90 36 90 58C80 62 70 63 60 63C50 63 40 62 30 58Z" fill="none" ${O}/>
            <path d="M40 40Q46 30 56 28" fill="none" stroke="#B8906A" stroke-width="2.6" stroke-linecap="round" opacity=".7"/>`
        },
        eyes: {lx: 50, rx: 70, y: 78, r: 4.2, style: "sparkle", color: "#2E1A0C"},
        mouth: {x: 60, y: 88, w: 3, color: "#2E1A0C"},
        cheeks: {lx: 43, rx: 77, y: 86, w: 3.8, h: 2.4, color: "#FF9A88"},
        anchors: {top: [60, 24, 0.85], neck: [60, 64, 0.9], chest: [60, 96, 0.6], back: [84, 84, 0.8], hands: [60, 96, 0.85]},
        lines: {
          tap: ["Hi! Little acorn, big plans.", "Every mighty oak started as a nut who kept going.", "I'm saving up good habits for exam season!", "Rain makes oaks grow. Study makes you grow!", "One leaf at a time, the whole mall turns red.", "Hold on to your cap! Here comes another task.", "Nutty about your progress!", "Roots down, head up. You've got this."],
          pet: ["Hehe! Mind my cap!", "Ooh, a shine for my shell!"],
          hello: ["You're back! I rolled all the way here.", "Hi! The oaks have been waiting for you."],
          morning: ["Good morning! Dew on the lawn, sun on the oaks.", "Morning! Let's grow a little today."],
          night: ["Time to tuck into the leaves for the night.", "Goodnight! Dream big, little sprout."],
          focus: ["Rooted right here with you.", "Quiet as an oak. Focus on."],
          done: ["Session done! I feel taller already!", "You did it! Acorn-tastic!"],
          task: ["Done! Into the stash!", "Checked off! Crunch!", "Another one! Growing!", "Yes! Top of the oak!"],
          break: ["Break! Go stand under a tree for a bit.", "Stretch tall like an oak!"]
        }
      },
      {
        id: "pointgrey-drizzle", name: "Drizzle", kind: "West Coast Rain Cloud", pose: "float", sleepy: true, wearColor: "#5E9BD6",
        bio: "A soft grey rain cloud who drifts in off the water and keeps everything green.",
        idle: ["sway", "topBob", "sparkle"], cheer: "spin",
        neck: [60, 86],
        parts: {
          top: {svg: `<path d="M48 30Q60 14 72 30" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M48 30Q60 14 72 30" fill="none" stroke="#F2B533" stroke-width="2.6" stroke-linecap="round"/><path d="M51 31Q60 19 69 31" fill="none" stroke="#5EB0E6" stroke-width="2.4" stroke-linecap="round"/><path d="M45 29Q60 9 75 29" fill="none" stroke="#E86A6A" stroke-width="2.4" stroke-linecap="round"/>`, pivot: [60, 32]},
          feet: `${[[44, 98, 0], [60, 104, 1], [76, 98, 0]].map(([x, y, k]) => `<path d="M${x} ${y}C${x - 3.4} ${y + 5} ${x - 3.4} ${y + 8} ${x} ${y + 8.6}C${x + 3.4} ${y + 8} ${x + 3.4} ${y + 5} ${x} ${y}Z" fill="${k ? "#7AC0EE" : "#9AD0F4"}" ${OW(2)}/>`).join("")}`,
          armL: {svg: `<ellipse cx="26" cy="70" rx="7" ry="5.6" fill="#D8E4F0" ${O}/>`, pivot: [32, 68]},
          armR: {svg: `<ellipse cx="94" cy="70" rx="7" ry="5.6" fill="#D8E4F0" ${O}/>`, pivot: [88, 68]},
          body: `${RG("pointgrey-drizzle-g", [[0, "#FFFFFF"], [0.55, "#E6EEF6"], [1, "#B4C6DA"]], 0.42, 0.32, 0.8)}
            <path d="${puff(60, 62, 30, 9, 1.18)}" fill="url(#pointgrey-drizzle-g)" ${O} transform="translate(0 0) scale(1 .86) translate(0 10)"/>
            <path d="M38 50Q44 40 54 40" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".9"/>
            <path d="M40 84Q60 90 80 84" fill="none" stroke="#9AAFC6" stroke-width="2" stroke-linecap="round" opacity=".7"/>`
        },
        eyes: {lx: 50, rx: 70, y: 64, r: 4.2, style: "sparkle", color: "#22303E"},
        mouth: {x: 60, y: 73, w: 3, color: "#22303E"},
        cheeks: {lx: 42, rx: 78, y: 71, w: 3.8, h: 2.4, color: "#FFA6B8"},
        anchors: {top: [60, 34, 0.8], neck: [60, 84, 0.9], chest: [70, 80, 0.6], back: [88, 62, 0.78], hands: [60, 82, 0.8]},
        lines: {
          tap: ["Pitter-patter! I'm here to keep your ideas fresh.", "A little rain never stopped a good study session.", "I make the oaks red and the lawns green. You do the rest!", "Cozy weather for reading, isn't it?", "Every drop counts. So does every page.", "Soft and steady, that's my style.", "After the rain, a rainbow. After the work, a win!", "Drizzle, drizzle, little progress, big results."],
          pet: ["Hehe, I'm all fluffy!", "Careful, you'll make me rain happy tears!"],
          hello: ["You're back! I drifted in to say hi.", "Hello! Bring an umbrella, or just bring yourself."],
          morning: ["Good morning! Misty mountains, fresh air.", "Morning! A grey sky is a great study sky."],
          night: ["Drifting off. You should too.", "Goodnight! I'll rain softly on the roof."],
          focus: ["Gentle rain sounds, on. Focus mode.", "Floating quietly beside you."],
          done: ["Session done! Rainbow time!", "You did it! Sunshine break!"],
          task: ["Done! Splash!", "Checked off! Drip drop!", "Another one! Rainbow!", "Yes! Puddle jump!"],
          break: ["Break! Go splash in a puddle.", "Stretch, sip some water, float a little."]
        }
      }
    ]
  });
})();
/* end of module 98-comp-pointgrey.js */


