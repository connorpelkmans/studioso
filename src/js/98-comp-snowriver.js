/* ===== module: 98-comp-snowriver.js ===== */
/* Study Companions, New Theme Ideas */
(() => {
  const {INK, O, OW, LG, RG} = COMP_KIT;
  const O2 = OW(2.2);
  const f1 = v => Math.round(v * 10) / 10;
  // a six-armed snowflake centred on (x, y), arms r long, each with two pairs of little branches
  const flakeD = (x, y, r) => Array.from({length: 6}, (_, i) => { const a = i * Math.PI / 3 - Math.PI / 2, c = Math.cos(a), s = Math.sin(a), P = (k, da, l) => { const bx = x + c * r * k, by = y + s * r * k; return `M${f1(bx)} ${f1(by)}L${f1(bx + Math.cos(a + da) * l)} ${f1(by + Math.sin(a + da) * l)}`; };
    return `M${f1(x + c * r * 0.3)} ${f1(y + s * r * 0.3)}L${f1(x + c * r)} ${f1(y + s * r)}` + P(0.55, 0.75, r * 0.28) + P(0.55, -0.75, r * 0.28) + P(0.78, 0.75, r * 0.18) + P(0.78, -0.75, r * 0.18); }).join("");
  // one round log lying across, from x0 to x1, its cut ends showing
  const log = (x0, x1, y, h) => `<rect x="${x0}" y="${f1(y - h / 2)}" width="${x1 - x0}" height="${h}" rx="${h / 2}" fill="#9A5E3A" ${OW(1.6)}/><path d="M${x0 + 3} ${f1(y - h * 0.18)}H${x1 - 3}" stroke="#C8895A" stroke-width="1.4" stroke-linecap="round" opacity=".8"/>`;
  const logEnd = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#E0B07A" ${OW(1.4)}/><circle cx="${x}" cy="${y}" r="${f1(r * 0.45)}" fill="none" stroke="#A8703E" stroke-width="1"/>`;

  COMP_DATA.push({
    theme: "snowriver",
    companions: [
      {
        id: "snowriver-pip", name: "Pip", kind: "River Otter Pup", pose: "sit", wearColor: "#3C6E5C",
        bio: "A river otter pup who slides through the to-do list belly first.",
        idle: ["headTilt", "earTwitch", "tailSwish"], cheer: "hop",
        neck: [60, 72],
        parts: {
          tail: {svg: `${LG("snowriver-pip-t", [[0, "#7A5640"], [1, "#4E3426"]], 0, 0, 1, 0)}<path d="M80 98C90 100 100 96 106 86C108 83 105 81 103 83C97 90 89 92 80 90Z" fill="url(#snowriver-pip-t)" ${O}/>`, pivot: [82, 94]},
          feet: `<ellipse cx="48" cy="108" rx="8.4" ry="4" fill="#5A3E2E" ${O}/><ellipse cx="72" cy="108" rx="8.4" ry="4" fill="#5A3E2E" ${O}/><path d="M44.4 106.6v-2M48 107v-2.2M51.6 106.6v-2M68.4 106.6v-2M72 107v-2.2M75.6 106.6v-2" stroke="#9A7A62" stroke-width="1.1" stroke-linecap="round"/>`,
          body: `${RG("snowriver-pip-b", [[0, "#9A6E50"], [0.65, "#7A5440"], [1, "#5E3E2E"]], 0.45, 0.35, 0.8)}
            <path d="M60 68C76 68 84 82 84 94C84 104 76 110.5 60 110.5C44 110.5 36 104 36 94C36 82 44 68 60 68Z" fill="url(#snowriver-pip-b)" ${O}/>
            <path d="M60 76C69 76 74 86 74 95C74 103 68 108 60 108C52 108 46 103 46 95C46 86 51 76 60 76Z" fill="#E4D0B2"/>
            <path d="M44 80Q47 74 53 72" fill="none" stroke="#B88A6A" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>`,
          armL: {svg: `<path d="M48 82Q41 88 44 96Q48 99 52 96Q52 90 54 85Z" fill="#7A5440" ${O}/>`, pivot: [50, 84]},
          armR: {svg: `<path d="M72 82Q79 88 76 96Q72 99 68 96Q68 90 66 85Z" fill="#7A5440" ${O}/>`, pivot: [70, 84]},
          earL: {svg: `<circle cx="39" cy="36" r="5.4" fill="#7A5440" ${O}/><circle cx="39.4" cy="36.6" r="2.4" fill="#4A3024"/>`, pivot: [43, 39]},
          earR: {svg: `<circle cx="81" cy="36" r="5.4" fill="#7A5440" ${O}/><circle cx="80.6" cy="36.6" r="2.4" fill="#4A3024"/>`, pivot: [77, 39]},
          head: `${RG("snowriver-pip-h", [[0, "#A27658"], [0.65, "#82593F"], [1, "#664430"]], 0.42, 0.3, 0.8)}
            <path d="M60 30C77 30 86 40 86 52C86 64 75 73 60 73C45 73 34 64 34 52C34 40 43 30 60 30Z" fill="url(#snowriver-pip-h)" ${O}/>
            <path d="M44 40Q50 34 58 33" fill="none" stroke="#C49A78" stroke-width="2.6" stroke-linecap="round" opacity=".8"/>
            <path d="M60 52C70 52 76 57 76 63C76 69 69 72 60 72C51 72 44 69 44 63C44 57 50 52 60 52Z" fill="#E8D6BA" ${OW(2)}/>
            <path d="M46 60H37M46 63.6L38 65.6M74 60H83M74 63.6L82 65.6" stroke="#5A3E2E" stroke-width="1.1" stroke-linecap="round" opacity=".7"/>`,
          face: `<path d="M55.4 56Q60 53.4 64.6 56Q63.6 59.6 60 60Q56.4 59.6 55.4 56Z" fill="#2E1E16" ${OW(1)}/><ellipse cx="58.4" cy="56" rx="1.2" ry=".6" fill="#fff" opacity=".6"/>`
        },
        eyes: {lx: 50, rx: 70, y: 46, r: 3.8, style: "sparkle", color: "#24140C"},
        mouth: {x: 60, y: 64, w: 2.8, color: "#2E1E16"},
        cheeks: {lx: 43.6, rx: 76.4, y: 54.4, w: 3.6, h: 2.3, color: "#FF9A88"},
        anchors: {top: [60, 31, 0.9], neck: [60, 72, 1], chest: [68, 92, 0.6], back: [82, 84, 0.8], hands: [60, 94, 0.85]},
        lines: {
          tap: ["Hi! I swam all the way upriver to say hello.", "Belly slide! Right through that task!", "Cold water, warm heart. Let's go!", "One stroke at a time gets you across.", "I float on my back when I think. Very helpful.", "You're doing so well. I did a little flip.", "Keep paddling! The other bank is close.", "Whiskers up, we've got this!"],
          pet: ["Hehe! My fur's all fluffy and dry now!", "Ooh, right behind the ears!"],
          hello: ["You're back! The river missed you.", "Hi! I saved you a smooth stone."],
          morning: ["Good morning! Frost on the bank, ripples on the water.", "Morning! First swim of the day?"],
          night: ["The cabin light's on. Time to rest soon?", "Goodnight! Float off to sleep."],
          focus: ["Swimming quietly beside you.", "Steady strokes. You've got this."],
          done: ["What a swim! All the way across!", "Session done! Splash of victory!"],
          task: ["Done! Splash!", "Checked off! Belly slide!", "Another one downstream!", "Yes! Whiskers up!"],
          break: ["Break! Have a stretch and a snack.", "Float for a minute. You've earned it."]
        }
      },
      {
        id: "snowriver-hearth", name: "Hearth", kind: "Little Log Cabin", pose: "sit", sleepy: true, wearColor: "#C8463A",
        bio: "A little log cabin who keeps one window lit until your last task is done.",
        idle: ["topBob", "sway", "sparkle"], cheer: "bounce",
        neck: [60, 76],
        parts: {
          top: {svg: `${LG("snowriver-hearth-r", [[0, "#4E8A72"], [1, "#2C5446"]])}
            <path d="M74 30V16H83V34Z" fill="#9A9CA2" ${O2}/><path d="M74 21H83M74 26.4H83" stroke="#6E7076" stroke-width="1.2"/>
            <rect x="72.4" y="12.4" width="12.2" height="5" rx="2.4" fill="#FFFFFF" ${OW(1.8)}/>
            <circle cx="80" cy="6.6" r="3.2" fill="#DDE2E8" opacity=".9"/><circle cx="85.4" cy="2.6" r="2.2" fill="#DDE2E8" opacity=".7"/>
            <path d="M24 50L60 18L96 50Z" fill="url(#snowriver-hearth-r)" ${O}/>
            <path d="M21 50Q22 44 27 44L60 15L93 44Q98 44 99 50Q94 47 90 48Q86 45 82 47L60 26L38 47Q34 45 30 48Q26 47 21 50Z" fill="#FFFFFF" ${O2}/>
            <path d="M36 49.6L35 55L34 49.6M48 49.6L47.2 54L46.4 49.6M72 49.6L71.2 54.6L70.4 49.6M84 49.6L83 55.6L82 49.6" fill="#DDEBF6" ${OW(1.2)}/>`, pivot: [60, 48]},
          body: `<rect x="31" y="46" width="58" height="60" rx="3" fill="#5A3424" ${O}/>
            ${[52, 60, 68, 76, 84, 92, 100].map(y => log(29, 91, y, 7.4)).join("")}
            ${[52, 60, 68, 76, 84, 92, 100].map(y => logEnd(29, y, 3.6) + logEnd(91, y, 3.6)).join("")}
            <path d="M52 108V88Q52 84 56 84H64Q68 84 68 88V108Z" fill="#6E3E26" ${O2}/><path d="M60 85V108" stroke="${INK}" stroke-width="1.2"/><circle cx="64.4" cy="97" r="1.2" fill="#F2C24A"/>
            <rect x="73" y="84" width="12" height="11" rx="1.4" fill="#F7C46E" ${OW(2)}/><path d="M79 84V95M73 89.5H85" stroke="#7A4A2A" stroke-width="1.4"/>
            <path d="M24 107Q42 103 60 106Q78 103 96 107Q96 111 92 111H28Q24 111 24 107Z" fill="#FFFFFF" ${O2}/>`
        },
        eyes: {lx: 50, rx: 70, y: 64, r: 4, style: "sparkle", color: "#2A140C"},
        mouth: {x: 60, y: 74, w: 2.8, color: "#2A140C"},
        cheeks: {lx: 43, rx: 77, y: 72, w: 3.6, h: 2.2, color: "#FF9A88"},
        anchors: {top: [60, 20, 0.85], neck: [60, 78, 0.95], chest: [79, 89, 0.5], back: [90, 62, 0.75], hands: [60, 86, 0.8]},
        lines: {
          tap: ["Hello! Come in out of the snow.", "I keep a light in the window, just for you.", "Quiet out here. Perfect for thinking.", "Stack your tasks like firewood. Neat and steady.", "The kettle's on. You've got this.", "Snow on the roof, warmth inside.", "One log at a time builds a whole cabin.", "Stay a while. There's no rush."],
          pet: ["Oh! That's warmer than the stove.", "Mmm. My logs are all cosy now."],
          hello: ["You're back! I kept the fire going.", "There you are. The window's lit."],
          morning: ["Good morning. Fresh snow on the porch.", "Morning! Smoke's up, let's begin."],
          night: ["The river's dark. Rest by the fire soon?", "Goodnight. I'll keep one light on."],
          focus: ["Quiet as falling snow. I'm here.", "Settle in. Nothing out here but you and the work."],
          done: ["Session done! Every window's glowing!", "You did it. Come warm up."],
          task: ["Done! Another log on the fire!", "Checked off! Cosy!", "Yes! Stacked neatly!", "Another one! Puff puff!"],
          break: ["Break! Make something warm to drink.", "Step out on the porch. Breathe the cold air."]
        }
      },
      {
        id: "snowriver-flurry", name: "Flurry", kind: "Snowflake Sprite", pose: "float", wearColor: "#3C6E5C",
        bio: "A snowflake sprite who drifts down from the grey sky to sit on your to-do list.",
        idle: ["sway", "sparkle", "topBob"], cheer: "spin",
        neck: [60, 78],
        parts: {
          top: {svg: `${LG("snowriver-flurry-k", [[0, "#5A8A74"], [1, "#2E5A48"]])}
            <path d="M44 34Q44 20 60 20Q76 20 76 34Z" fill="url(#snowriver-flurry-k)" ${O2}/>
            <path d="M50 22.6V33M56 20.6V33M62 20.4V33M68 21.4V33" stroke="#9AC4AE" stroke-width="1.2" stroke-linecap="round" opacity=".7"/>
            <rect x="41.4" y="31.6" width="37.2" height="6.4" rx="3.2" fill="#F2E8D6" ${O2}/>
            <circle cx="60" cy="17" r="5" fill="#F2E8D6" ${O2}/>`, pivot: [60, 36]},
          body: `${RG("snowriver-flurry-g", [[0, "#FFFFFF"], [0.6, "#E8F1F8"], [1, "#BCD2E4"]], 0.42, 0.35, 0.7)}
            <path d="${flakeD(60, 60, 44)}" fill="none" stroke="${INK}" stroke-width="7.6" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="${flakeD(60, 60, 44)}" fill="none" stroke="#DDEBF6" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="${flakeD(60, 60, 44)}" fill="none" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" opacity=".9"/>
            <circle cx="60" cy="60" r="21" fill="url(#snowriver-flurry-g)" ${O}/>
            <path d="M46 50Q50 44 57 43" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".9"/>`
        },
        eyes: {lx: 52, rx: 68, y: 59, r: 3.8, style: "sparkle", color: "#22303E"},
        mouth: {x: 60, y: 68, w: 2.6, color: "#22303E"},
        cheeks: {lx: 46, rx: 74, y: 66, w: 3.4, h: 2.2, color: "#FFB0BC"},
        anchors: {top: [60, 38, 0.8], neck: [60, 80, 0.8], chest: [68, 74, 0.55], back: [82, 58, 0.7], hands: [60, 78, 0.75]},
        lines: {
          tap: ["Hi! I drifted down just to see you.", "No two snowflakes alike. No two study days either!", "Soft and quiet. That's how snow gets everywhere.", "Little by little, the whole bank turns white.", "Shh. Listen. That's the sound of focus.", "I spin when I'm proud. Look!", "Keep going! The snow keeps falling, and so do your tasks.", "Stay cool. You've totally got this."],
          pet: ["Eep! Careful, I'm a little melty!", "Hehe, that tickles my arms!"],
          hello: ["You're back! It snowed while you were gone.", "Hi! The river's quiet today. Perfect."],
          morning: ["Good morning! Fresh snow everywhere!", "Morning! Let's settle in softly."],
          night: ["The cabin's lit. Drift off soon?", "Goodnight! Fall asleep like snowfall."],
          focus: ["Falling quietly beside you.", "Calm and still. You've got this."],
          done: ["Session done! A whole blizzard of work!", "All done! Twirl of triumph!"],
          task: ["Done! Swirl!", "Checked off! Sparkle!", "Another flake on the pile!", "Yes! Snow-tastic!"],
          break: ["Break! Go look out of a window.", "Stretch out all six arms. Well, two!"]
        }
      }
    ]
  });
})();
/* end of module 98-comp-snowriver.js */


