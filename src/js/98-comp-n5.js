/* ===== module: 98-comp-n5.js ===== */
/* Study Companions, batch n5 */
(() => {
  const {INK, O, OW, LG, RG, puff, LINE} = COMP_KIT;
  const O2 = OW(2.2);
  const twinkle = (x, y, s, c) => `<path d="M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}Z" fill="${c || "#fff"}"/>`;
  const RB = ["#F0606A", "#F7A04A", "#F8D54E", "#66C46C", "#5498E0", "#9466D0"];
  const arms = (lx, rx, y, c, rot = 26, rx2 = 4.8, ry = 6.6) => ({armL: {svg: `<ellipse cx="${lx}" cy="${y}" rx="${rx2}" ry="${ry}" transform="rotate(${rot} ${lx} ${y})" fill="${c}" ${O}/>`, pivot: [lx + 6, y - 3]}, armR: {svg: `<ellipse cx="${rx}" cy="${y}" rx="${rx2}" ry="${ry}" transform="rotate(${-rot} ${rx} ${y})" fill="${c}" ${O}/>`, pivot: [rx - 6, y - 3]}});
  const feet = (c, a = 48, b = 72, y = 109.5) => `<ellipse cx="${a}" cy="${y}" rx="7" ry="4" fill="${c}" ${O}/><ellipse cx="${b}" cy="${y}" rx="7" ry="4" fill="${c}" ${O}/>`;

  /* Pride Parade */
  COMP_DATA.push({
    theme: "pride",
    companions: [
      {
        id: "pride-prism", name: "Prism", kind: "Rainbow Prism", pose: "stand", wearColor: "#9466D0", hatTop: true,
        bio: "A bright little prism who turns plain light into a rainbow for you.",
        idle: ["sparkle", "spin", "topBob"], cheer: "spin",
        parts: {
          back: `${RB.map((c, i) => `<path d="M76 70L114 ${50 + i * 7}V${57 + i * 7}Z" fill="${c}"/>`).join("")}<path d="M76 70L114 50V92Z" fill="none" ${O2}/>${LINE("M4 58L40 68", "#FFFFFF", 4)}`,
          feet: feet("#B9D8F0", 46, 74),
          body: `${LG("pride-prism-pride-prism-g", [[0, "#FFFFFF"], [0.5, "#E6F4FF"], [1, "#B8DDF4"]], 0.2, 0, 0.8, 1)}
            <path d="M60 24C62 24 63.5 25 64.6 27L97 100C98.4 103.4 96.6 106.5 93 106.5H27C23.4 106.5 21.6 103.4 23 100L55.4 27C56.5 25 58 24 60 24Z" fill="url(#pride-prism-pride-prism-g)" ${O}/>
            <path d="M56 36L34 92" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M64 34L82 76" stroke="#C8B4F0" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>
            <path d="M32 98H88" stroke="#A8CCE8" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>${twinkle(70, 92, 3, "#F8D54E")}`,
          ...arms(27, 93, 84, "#D6ECFA"),
          top: {svg: `${LINE("M60 24V15", "#F8D54E", 2.4)}<path d="M60 4L62.6 11.4L70 12L64.2 16.6L66.2 24L60 19.8L53.8 24L55.8 16.6L50 12L57.4 11.4Z" fill="#F8D54E" ${O2}/>`, pivot: [60, 24]}
        },
        eyes: {lx: 51, rx: 69, y: 72, r: 5, style: "sparkle", color: "#2A2048"},
        mouth: {x: 60, y: 81, w: 3.1, color: "#2A2048"},
        cheeks: {lx: 44, rx: 76, y: 79, w: 4.2, h: 2.6, color: "#FF9FC0"},
        anchors: {top: [60, 37, 0.85, 0], neck: [60, 90, 1, 0, 79, 80], chest: [72, 96, 0.61], back: [30, 70, 0.85], hands: [60, 96, 0.9]},
        lines: {
          tap: ["Hi! You make me shine in every color!", "Every bit of you is bright today!", "Bend the light, find the answer, ace the quiz!", "You've got a whole rainbow of ideas!", "Proud of you, every single shade!", "Sparkle mode: on. Let's go!", "Light in, rainbow out. That's you studying!"],
          pet: ["Hehe! You made me sparkle!", "Aww! Now I'm glowing all over!"],
          hello: ["You're back! The light just got brighter!", "Hi hi! Ready to make some rainbows?"],
          morning: ["Good morning! Fresh light, fresh colors!"], night: ["Dimming my sparkle now. Rest soon?"],
          focus: ["Focused like a beam of light. You've got this.", "Shining quietly right beside you."],
          done: ["WOW! That session was full spectrum!", "Done! Every color of awesome!"],
          task: ["DONE! Rainbow burst!", "Checked off! That sparkles!", "Yes! Another shade of amazing!"],
          break: ["Break time! Go find some sunshine!"]
        }
      },
      {
        id: "pride-flamingo", name: "Fifi", kind: "Flamingo Chick", pose: "stand", wearOnHead: true, wearColor: "#5498E0",
        bio: "A fluffy pink flamingo chick who's still practicing its one-legged stand.",
        idle: ["headTilt", "wingFlutter", "sway"], cheer: "wingFlutter",
        parts: {
          feet: `${LINE("M60 98V110", "#F28AA0", 3)}<path d="M53 111.5H67" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M53 111.5H67" stroke="#F28AA0" stroke-width="2.4" stroke-linecap="round"/>${LINE("M66 97L74 104L68 106", "#F28AA0", 2.6)}`,
          body: `${RG("pride-flamingo-pride-fla-g", [[0, "#FFF0F4"], [0.6, "#FFC4D4"], [1, "#F59AB4"]], 0.42, 0.35, 0.75)}
            <path d="M46 78C36 74 28 70 25 76C27 82 34 87 44 90Z" fill="#F59AB4" ${O}/><path d="M34 77L42 83" stroke="#FFD2DE" stroke-width="1.8" stroke-linecap="round"/>
            <path d="${puff(60, 84, 20, 11, 1.2)}" fill="url(#pride-flamingo-pride-fla-g)" ${O}/><path d="M48 92Q60 99 72 92" fill="none" stroke="#F59AB4" stroke-width="2.2" stroke-linecap="round" opacity=".7"/><ellipse cx="51" cy="73" rx="4.6" ry="2.6" transform="rotate(-30 51 73)" fill="#fff" opacity=".65"/>`,
          wingL: {svg: `<path d="M41 76C30 78 26 90 32 96C38 94 44 86 43 78Z" fill="#FFB0C6" ${O}/>`, pivot: [42, 78]},
          wingR: {svg: `<path d="M79 76C90 78 94 90 88 96C82 94 76 86 77 78Z" fill="#FFB0C6" ${O}/>`, pivot: [78, 78]},
          head: `${RG("pride-flamingo-pride-flh-g", [[0, "#FFF4F7"], [0.7, "#FFCADA"], [1, "#F7A4BE"]], 0.4, 0.35, 0.8)}
            ${LINE("M58 74C51 66 51 58 58 51", "#FFC4D4", 7)}<ellipse cx="58.5" cy="74.5" rx="6.5" ry="4.6" fill="#FFE6EC"/>
            <circle cx="61" cy="37" r="15" fill="url(#pride-flamingo-pride-flh-g)" ${O}/><ellipse cx="54" cy="29.5" rx="4.4" ry="2.4" transform="rotate(-35 54 29.5)" fill="#fff" opacity=".7"/>
            <path d="M73 38C85 34 93 40 92 50C90 57 86 59 85 54C85 49 81 46 75 47Z" fill="#FFF4E6" ${O2}/><path d="M86 44C90 45 92 48 91.6 52C90.6 56 87 58 86 54Z" fill="${INK}"/>
            ${LINE("M59 22C57 17 61 14 63 17", "#F59AB4", 2.2)}`
        },
        eyes: {lx: 54, rx: 68, y: 37, r: 3.6, style: "sparkle", color: "#3A1E30"},
        mouth: {x: 61, y: 45, w: 2, color: "#3A1E30"},
        cheeks: {lx: 49, rx: 72.5, y: 43, w: 3.4, h: 2.2, color: "#FF7FA0"},
        neck: [58, 73],
        anchors: {top: [61, 26, 0.75, 0], neck: [54, 60, 0.55, 0, 14, 44, 14], chest: [70, 79, 0.6], back: [82, 72, 0.75], hands: [60, 94, 0.8]},
        lines: {
          tap: ["Hi! Watch me stand on one leg! ...Almost!", "You're doing fab-ulous today!", "Pink, proud and cheering for you!", "Balance is tricky, but you've got it!", "Fluff up! We're on a roll!", "Strike a pose, then strike that task!", "Every wobble counts as practice!"],
          pet: ["Eee! My fluff is all puffed up!", "Hehe! That tickles my feathers!"],
          hello: ["You're here! I'm flapping with joy!", "Hello! Ready to strut through today?"],
          morning: ["Good morning! Stretch those legs, both of them!"], night: ["Tucking my head in soon. You too?"],
          focus: ["Standing very still for you. Focus mode!", "Quiet feathers, busy brain. Go go!"],
          done: ["WOW! That session was flamazing!", "Session done! Big fluffy cheers!"],
          task: ["Done! Flap flap flap!", "YES! Strut-worthy work!", "Checked off! I'm so proud!"],
          break: ["Break time! Wiggle and stretch!"]
        }
      },
      {
        id: "pride-ribbon", name: "Swirl", kind: "Parade Ribbon", pose: "float", wearColor: "#F0606A",
        bio: "A twirly parade ribbon who dances through the air in every color.",
        idle: ["sway", "wave", "spin"], cheer: "spin",
        parts: {
          back: `${(() => { const A = i => `M${18 + i * 1.4} ${40 + i * 3.6}C${30 + i} ${20 + i * 2} ${50} ${26 + i * 3} ${60} ${50 + i * 2}`, B = i => `M${60} ${70 + i * 2}C${72} ${96 + i * 2} ${90 - i} ${106 - i} ${104 - i * 1.4} ${88 - i * 3.6}`;
              return RB.map((c, i) => `<path d="${A(i)}${B(i)}" fill="none" stroke="${INK}" stroke-width="6.6" stroke-linecap="round"/>`).join("") + RB.map((c, i) => `<path d="${A(i)}${B(i)}" fill="none" stroke="${c}" stroke-width="4.3" stroke-linecap="round"/>`).join(""); })()}
`,
          body: `${RG("pride-ribbon-pride-rib-g", [[0, "#FFFFFF"], [0.5, "#FFE6F2"], [1, "#F4B0D2"]], 0.4, 0.35, 0.75)}
            <defs><clipPath id="pride-ribbon-sash-c"><circle cx="60" cy="62" r="22"/></clipPath></defs>
            <circle cx="60" cy="62" r="23" fill="url(#pride-ribbon-pride-rib-g)"/>
            <g clip-path="url(#pride-ribbon-sash-c)">${RB.map((c, i) => `<path d="M34 ${72 + i * 2.2}Q60 ${80 + i * 2} 86 ${72 + i * 2.2}" fill="none" stroke="${c}" stroke-width="2.4"/>`).join("")}</g>
            <circle cx="60" cy="62" r="23" fill="none" ${O}/>
            <ellipse cx="47" cy="51" rx="5" ry="3" transform="rotate(-38 47 51)" fill="#fff"/>${twinkle(84, 40, 3, "#F8D54E")}${twinkle(34, 86, 2.6, "#5498E0")}`,
          ...arms(34, 86, 70, "#F7C4DC", 25, 4.4, 5.8)
        },
        eyes: {lx: 51, rx: 69, y: 60, r: 4.8, style: "sparkle", color: "#3A1E40"},
        mouth: {x: 60, y: 69, w: 3, color: "#3A1E40"},
        cheeks: {lx: 44, rx: 76, y: 67, w: 4.2, h: 2.6, color: "#FF8FB8"},
        anchors: {top: [60, 40.5, 0.85, 0], neck: [60, 78, 0.95, 0, 41, 45], chest: [72, 84, 0.6], back: [86, 54, 0.8], hands: [60, 84, 0.85]},
        lines: {
          tap: ["Wheee! Twirling just for you!", "Every color of you is welcome here!", "Loop de loop, you're doing great!", "Let's make today a parade!", "You bring the color to this whole board!", "Swish! Another idea caught!", "Proud of you, swirl to swirl!"],
          pet: ["Hehe! I'm all tangled with happiness!", "Wheee! Spin me again!"],
          hello: ["You're back! Cue the parade!", "Hi hi! I saved you a spot on the float!"],
          morning: ["Good morning! Let's twirl into the day!"], night: ["Curling up in a soft loop. Rest soon?"],
          focus: ["Floating quietly beside you. You've got this.", "Slow swirls, steady focus."],
          done: ["WOW! That session deserves a parade!", "Done! Confetti and ribbons for you!"],
          task: ["DONE! Big rainbow twirl!", "Yes! Swish, checked off!", "Woohoo! Another float in the parade!"],
          break: ["Break time! Twirl around the room!"]
        }
      }
    ]
  });

  /* Saved for the Pride theme: Rory, the rainbow foal, who was in St. Patrick's Day. Kept unchanged, with the same id so
     anyone who owned it keeps it once it is back. Not registered (Pride has no free slot yet), so it is not shown anywhere. */
  // eslint-disable-next-line no-unused-vars
  const SAVED_PRIDE_FOAL = {
    id: "stpatricks-foal", name: "Rory", kind: "Rainbow Foal", pose: "stand",
    bio: "A little foal with a pastel rainbow mane who gallops after good luck.",
    idle: ["earTwitch", "tailSwish", "headTilt"], cheer: "hop",
    neck: [60, 72],
    parts: {
      back: `<path d="M63 31C78 28 89.5 39 88 54C87.5 61 89 67 92.5 71.5C82 72.5 76.5 64 77 55Z" fill="#FFB8C8" ${O2}/><path d="M77 55C77.5 62 80.5 68 86 71C80 75.5 73 70 72 63Z" fill="#FFE08A" ${O2}/><path d="M85 44C88.5 49 88 55 87.5 60" fill="none" stroke="#FFD3DE" stroke-width="2" stroke-linecap="round"/>`,
      tail: {svg: `<path d="M79 87C91 83 100.5 91 98.5 103C94.5 97 88.5 95 80 96Z" fill="#FFB8C8" ${O2}/><path d="M80 94C88.5 93.5 94 99 93.5 107C89.5 102.5 85 100.5 80 100.5Z" fill="#AEE6C0" ${O2}/>`, pivot: [79, 92]},
      earL: {svg: `<path d="M45.5 40L41.5 21L56 33.5Z" fill="#FBF3EA" ${O}/><path d="M46 35L44 25.5L51.5 32.5Z" fill="#FFC1D2"/>`, pivot: [48, 37]},
      earR: {svg: `<path d="M74.5 40L78.5 21L64 33.5Z" fill="#FBF3EA" ${O}/><path d="M74 35L76 25.5L68.5 32.5Z" fill="#FFC1D2"/>`, pivot: [72, 37]},
      feet: `<rect x="44.5" y="90" width="11" height="20" rx="5.5" fill="#F8EFE6" ${O}/><rect x="64.5" y="90" width="11" height="20" rx="5.5" fill="#F8EFE6" ${O}/>
        <path d="M44.5 103.5H55.5V104.5Q55.5 110 50 110Q44.5 110 44.5 104.5Z" fill="#C7B3F2" ${O2}/><path d="M64.5 103.5H75.5V104.5Q75.5 110 70 110Q64.5 110 64.5 104.5Z" fill="#C7B3F2" ${O2}/>`,
      body: `${LG("stpatricks-foal-b", [[0, "#FFFFFF"], [1, "#EADCCD"]])}
        <path d="M60 70C75 70 81 81 81 91C81 99 75 102 60 102C45 102 39 99 39 91C39 81 45 70 60 70Z" fill="url(#stpatricks-foal-b)" ${O}/>
        <path d="M43.5 88Q44 80 49 76" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/>`,
      head: `${LG("stpatricks-foal-h", [[0, "#FFFFFF"], [0.7, "#FBF4EC"], [1, "#EEDFCF"]])}
        <ellipse cx="60" cy="54.5" rx="22.5" ry="21" fill="url(#stpatricks-foal-h)" ${O}/>
        <path d="M40.5 53Q41 45 46 40.5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
      face: `<ellipse cx="60" cy="66.5" rx="13" ry="8.6" fill="#F4DFCB"/><ellipse cx="54.6" cy="64.2" rx="1.2" ry="1.7" transform="rotate(-18 54.6 64.2)" fill="#B98A72"/><ellipse cx="65.4" cy="64.2" rx="1.2" ry="1.7" transform="rotate(18 65.4 64.2)" fill="#B98A72"/>`,
      top: {svg: `<path d="M48 39C45 30 51 24 58.5 25.5C55 28.5 54 32.5 55.5 38.5Z" fill="#FFB8C8" ${O2}/><path d="M54.5 37C54 28 62 23 68.5 27C63.5 28.5 61.5 32 62 37.5Z" fill="#FFE08A" ${O2}/><path d="M61 37.5C62 30.5 69 27.5 74 31C70 32.5 68 35.5 68.5 40Z" fill="#AEE6C0" ${O2}/><path d="M66.5 40C68.5 35 73 33.5 76.5 36C74 37.5 72.5 39.5 72.5 42Z" fill="#AFCFFF" ${O2}/>`, pivot: [60, 37]}
    },
    eyes: {lx: 49.5, rx: 70.5, y: 51.5, r: 4.6, style: "dot", color: "#2B2233"},
    mouth: {x: 60, y: 69.2, w: 2.6},
    cheeks: {lx: 42, rx: 78, y: 60, w: 4.2, h: 2.6, color: "#FF9FB7"},
    anchors: {top: [60, 35, 0.95], neck: [60, 74, 1.0], chest: [70, 89, 0.66], back: [82, 84, 0.85], hands: [60, 92, 0.88]},
    lines: {
      tap: ["Neigh! Hi friend! So glad you're here!", "Chasing rainbows with you!", "You're galloping along beautifully!", "Look at you, showing up again!", "Lucky me, I found you!", "Trot, trot! You're doing great!", "Every step is a lucky one!"],
      pet: ["Hehe! My mane is all fluffy!", "Hehe! Rainbow cuddles!"],
      hello: ["Hi! Welcome back! Hooray!", "Hi! I galloped right over!"],
      morning: ["Good morning! Green hills await!", "Morning, lucky one! Let's gallop!"],
      night: ["Sleepy hooves now... rest soon?", "Stars over the hills. Bedtime?"],
      focus: ["Steady trot! You've got this!", "Quiet hooves! Heads down, let's go."],
      done: ["What a gallop! Amazing!", "Session done! You were fantastic!"],
      task: ["Neigh! DONE!", "Over that hurdle! Woohoo!", "Galloped right through! Yes!", "Lucky and checked off! Hooray!"],
      break: ["Stretch those legs! Big stretch!", "Water and a snack break! Yum!"]
    }
  };

  /* Graduation Day */
  COMP_DATA.push({
    theme: "graduation",
    companions: [
      {
        id: "graduation-cap", name: "Tassel", kind: "Grad Cap", pose: "stand", wearColor: "#F2B83A", scarfOverArms: true,
        bio: "A proud little grad cap who's been waiting all year for your big day.",
        idle: ["topBob", "sway", "headTilt"], cheer: "spin", hatTop: true,
        parts: {
          feet: feet("#1E3366", 48, 72),
          body: `${LG("graduation-cap-grad-cap-b", [[0, "#4A6AB0"], [1, "#24386E"]])}
            <path d="M38 80Q38 106 60 107Q82 106 82 80Z" fill="url(#graduation-cap-grad-cap-b)" ${O}/><path d="M52 82L60 94L68 82" fill="none" stroke="#F2B83A" stroke-width="3" stroke-linejoin="round"/>`,
          ...arms(36, 84, 92, "#3A5AA0"),
          head: `${LG("graduation-cap-grad-cap-h", [[0, "#5A7ACC"], [1, "#2E4A8A"]])}${RG("graduation-cap-grad-cap-f", [[0, "#FFF6EC"], [1, "#F6DCC4"]], 0.42, 0.35, 0.8)}
            <path d="M33 58C33 42 45 36 60 36C75 36 87 42 87 58C87 74 75 84 60 84C45 84 33 74 33 58Z" fill="url(#graduation-cap-grad-cap-f)" ${O}/>
            <path d="M36 44Q38 34 60 33Q82 34 84 44Q72 40 60 40Q48 40 36 44Z" fill="url(#graduation-cap-grad-cap-h)" ${O}/>
            <path d="M60 14L104 30L60 46L16 30Z" fill="#2E4A8A" ${O}/><path d="M26 29L58 17.6" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".35"/><circle cx="60" cy="30" r="3.6" fill="#F2B83A" ${O2}/>`,
          top: {svg: `${LINE("M60 30L92 38V58", "#F2B83A", 2.6)}<path d="M88 56H96L98 70H86Z" fill="#F2B83A" ${O2}/><path d="M89 60V68M92 60V68M95 60V68" stroke="#C88A1A" stroke-width="1.2"/>`, pivot: [60, 30]}
        },
        eyes: {lx: 51, rx: 69, y: 60, r: 4.8, style: "sparkle", color: "#1E2A4A"},
        mouth: {x: 60, y: 69, w: 3, color: "#1E2A4A"},
        cheeks: {lx: 43.5, rx: 76.5, y: 67, w: 4.2, h: 2.6, color: "#FF9FB0"},
        neck: [60, 82],
        anchors: {top: [60, 17, 0.9, 0], neck: [60, 84.5, 0.85, 0, 38, 64, 46], chest: [70, 90.5, 0.6], back: [86, 74, 0.8], hands: [60, 98, 0.85]},
        lines: {
          tap: ["Hi! One step closer to the big day!", "Every task is a step across the stage!", "Tassel's on the right side of awesome!", "You're going to make it. I just know!", "Caps off to you today!", "Study now, celebrate later!", "Class of AMAZING, that's you!"],
          pet: ["Hehe! My tassel is swinging!", "Aww! Careful, don't knock my cap off!"],
          hello: ["You're back! Let's earn that diploma!", "Hi hi! Ready for another step?"],
          morning: ["Good morning, future graduate!"], night: ["Even grads need sleep. Rest soon?"],
          focus: ["Eyes on the stage. You've got this.", "Quiet cap, steady focus."],
          done: ["WOW! Throw your cap! That was great!", "Session done! Top of the class!"],
          task: ["DONE! Caps in the air!", "Checked off! Honor roll stuff!", "YES! One step closer!"],
          break: ["Break time! Stretch like a victory pose!"]
        }
      },
      {
        id: "graduation-diploma", name: "Dippy", kind: "Rolled Diploma", pose: "stand", wearColor: "#9A2E4A", hatTop: true,
        bio: "A rolled-up diploma with a ribbon who unrolls when you finish big things.",
        idle: ["topBob", "wave", "sparkle"], cheer: "bounce",
        parts: {
          feet: feet("#C9A866", 49, 71),
          body: `${LG("graduation-diploma-grad-dip-g", [[0, "#FFFBEE"], [0.55, "#F6E6C0"], [1, "#E2C890"]], 0, 0, 1, 0)}
            <rect x="38" y="26" width="44" height="80" rx="20" fill="url(#graduation-diploma-grad-dip-g)" ${O}/><ellipse cx="60" cy="31" rx="20" ry="6" fill="#FFF8E6" ${O2}/><ellipse cx="60" cy="31" rx="8" ry="2.6" fill="#E2C890"/>
            <path d="M45 40V96" stroke="#fff" stroke-width="3.4" stroke-linecap="round" opacity=".8"/>
            <rect x="38" y="84" width="44" height="8" fill="#9A2E4A" ${O2}/><circle cx="72" cy="88" r="6" fill="#F2B83A" ${O2}/><circle cx="72" cy="88" r="2.6" fill="#FFE7A0"/>`,
          ...arms(33, 87, 72, "#F6E6C0"),
          top: {svg: `<path d="M60 28C50 14 38 18 44 27Z M60 28C70 14 82 18 76 27Z" fill="#9A2E4A" ${O2}/><circle cx="60" cy="27" r="4" fill="#C84A6A" ${O2}/>`, pivot: [60, 28]}
        },
        eyes: {lx: 52, rx: 68, y: 56, r: 4.6, style: "dot", color: "#3A2A1A"},
        mouth: {x: 60, y: 65, w: 3, color: "#3A2A1A"},
        cheeks: {lx: 46, rx: 74, y: 63, w: 4, h: 2.5, color: "#FF9FB0"},
        anchors: {top: [60, 24.5, 0.9, 0], neck: [60, 73, 0.8, 0, 55, 70], chest: [70, 79, 0.55], back: [86, 60, 0.8], hands: [60, 92, 0.85]},
        lines: {
          tap: ["Hi! I'm all rolled up and ready!", "Big things ahead, I can feel it!", "Your name looks great in fancy letters!", "Every page you study counts!", "You're writing your own success story!", "Ribbon-worthy work today!", "I'll unroll the moment you finish!"],
          pet: ["Hehe! You'll crinkle my paper!", "Aww! My ribbon is blushing!"],
          hello: ["You're back! Let's earn some ribbons!", "Hello! Fresh paper, fresh start!"],
          morning: ["Good morning! Today's a ribbon kind of day!"], night: ["Rolling up for the night. Sleep soon?"],
          focus: ["Rolled up and quiet. Focus time!", "Right here, cheering in cursive."],
          done: ["WOW! I'm unrolling with pride!", "Session done! That's certificate level!"],
          task: ["DONE! Signed, sealed, finished!", "Yes! Official awesome!", "Checked off with a gold seal!"],
          break: ["Break time! Unroll those shoulders!"]
        }
      },
      {
        id: "graduation-laurel", name: "Laurel", kind: "Laurel Wreath Sprite", pose: "float", wearColor: "#F2B83A",
        bio: "A little laurel wreath who adds a leaf for every win, big or small.",
        idle: ["sparkle", "sway", "spin"], cheer: "spin",
        parts: {
          back: `<path d="M34 89A36 36 0 0 0 86 89" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="M34 89A36 36 0 0 0 86 89" fill="none" stroke="#8A6A3E" stroke-width="2.6" stroke-linecap="round"/>
            ${[...Array(11)].map((_, i) => { const a = (120 + i * 30) * Math.PI / 180, x = +(60 + Math.cos(a) * 36).toFixed(1), y = +(64 + Math.sin(a) * 36).toFixed(1); return `<ellipse cx="${x}" cy="${y}" rx="10" ry="5" transform="rotate(${+(a * 57.3 + 115).toFixed(1)} ${x} ${y})" fill="${i % 2 ? "#8CCB7E" : "#6CB070"}" ${O2}/>`; }).join("")}
            ${[...Array(11)].map((_, i) => { const a = (60 - i * 30) * Math.PI / 180, x = +(60 + Math.cos(a) * 36).toFixed(1), y = +(64 + Math.sin(a) * 36).toFixed(1); return `<ellipse cx="${x}" cy="${y}" rx="10" ry="5" transform="rotate(${+(a * 57.3 + 65).toFixed(1)} ${x} ${y})" fill="${i % 2 ? "#8CCB7E" : "#6CB070"}" ${O2}/>`; }).join("")}
            <path d="M58.6 101L49 111.6L54.4 111.8L57 115.6L62 103ZM61.4 101L71 111.6L65.6 111.8L63 115.6L58 103Z" fill="#8A2742" ${O2}/><path d="M60 100C54 92 44 92.4 44.4 99.6C44.8 106.6 54 107 60 100ZM60 100C66 92 76 92.4 75.6 99.6C75.2 106.6 66 107 60 100Z" fill="#B23A58" ${O2}/><ellipse cx="60" cy="100" rx="3.8" ry="4.2" fill="#9A2E4A" ${O2}/>`,
          body: `${RG("graduation-laurel-grad-lau-g", [[0, "#FFFCE8"], [0.55, "#FFE490"], [1, "#F2B83A"]], 0.42, 0.35, 0.75)}
            <circle cx="60" cy="64" r="22" fill="url(#graduation-laurel-grad-lau-g)" ${O}/><ellipse cx="48" cy="54" rx="5" ry="3" transform="rotate(-38 48 54)" fill="#fff"/>
            ${twinkle(60, 22, 5, "#F2B83A")}${twinkle(20, 40, 3, "#FFE490")}${twinkle(100, 44, 3, "#FFE490")}`,
          ...arms(36, 84, 75, "#FFD86B", 25, 4.4, 5.8)
        },
        eyes: {lx: 52, rx: 68, y: 62, r: 4.6, style: "sparkle", color: "#3A2A10"},
        mouth: {x: 60, y: 71, w: 2.9, color: "#3A2A10"},
        cheeks: {lx: 45, rx: 75, y: 69, w: 4, h: 2.5, color: "#FF9F8F"},
        anchors: {top: [60, 32.5, 0.85, 0], neck: [60, 79.5, 0.9, 0, 36, 37], chest: [72, 86, 0.6], back: [88, 54, 0.8], hands: [60, 84, 0.85]},
        lines: {
          tap: ["Hi! A leaf for you, and another!", "Every win counts, even the tiny ones!", "You're a champion of showing up!", "Victory is made of little steps!", "Crowning you with leaves today!", "Big win, small win, all wins!", "Glowing with pride for you!"],
          pet: ["Hehe! My leaves are rustling!", "Aww! That's a golden pat!"],
          hello: ["You're back! Ready to collect some wins?", "Hi hi! Your wreath is waiting!"],
          morning: ["Good morning, champion!"], night: ["Leaves folding in. Rest well, winner."],
          focus: ["Quietly growing a leaf for this session.", "Glowing softly beside you. Keep going."],
          done: ["WOW! That earns the golden wreath!", "Session done! A whole new leaf!"],
          task: ["DONE! Another leaf on the wreath!", "Yes! Victory lap!", "Checked off! Champion move!"],
          break: ["Break time! Take a victory stretch!"]
        }
      }
    ]
  });

  /* Birthday Bash */
  COMP_DATA.push({
    theme: "birthday",
    companions: [
      {
        id: "birthday-popper", name: "Pop", kind: "Party Popper", pose: "stand", wearColor: "#FF7FA8",
        bio: "A cheerful party popper who saves its confetti for your big moments.",
        idle: ["topBob", "bounce", "sparkle"], cheer: "bounce",
        parts: {
          feet: feet("#E89A3A", 52, 68),
          body: `${LG("birthday-popper-bday-pop-g", [[0, "#FFE890"], [1, "#F29A3A"]], 0, 0, 1, 1)}
            <path d="M28 40H92L64 106Q60 110 56 106Z" fill="url(#birthday-popper-bday-pop-g)" ${O}/>
            <path d="M31.5 48L88.5 48M45 80L75 80M51.4 94L68.6 94" stroke="#FF7FA8" stroke-width="5"/><path d="M28 40H92L64 106Q60 110 56 106Z" fill="none" ${O}/>
            <ellipse cx="60" cy="40" rx="32" ry="7" fill="#FFF6E0" ${O}/><path d="M36 48L52 98" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/>`,
          ...arms(33, 87, 64, "#FFD86B"),
          top: {svg: `${LINE("M50 38Q44 24 50 14", "#7FC8F0", 2.6)}${LINE("M70 38Q78 26 74 14", "#B58CF2", 2.6)}${LINE("M60 36V20", "#FF7FA8", 2.6)}
            <rect x="40" y="22" width="7" height="4" rx="1" fill="#7FD8C0" ${OW(1.4)} transform="rotate(-25 43 24)"/><rect x="76" y="26" width="7" height="4" rx="1" fill="#FFD45A" ${OW(1.4)} transform="rotate(30 79 28)"/><circle cx="60" cy="14" r="3.6" fill="#FFD45A" ${OW(1.6)}/>${twinkle(36, 12, 3.4, "#FF7FA8")}${twinkle(86, 10, 3, "#7FC8F0")}`, pivot: [60, 38]}
        },
        eyes: {lx: 51, rx: 69, y: 60, r: 4.8, style: "sparkle", color: "#3A2010"},
        mouth: {x: 60, y: 69, w: 3, color: "#3A2010"},
        cheeks: {lx: 44, rx: 76, y: 67, w: 4.2, h: 2.6, color: "#FF8F9F"},
        anchors: {top: [60, 19.5, 1.06, 0], neck: [60, 78, 0.8, 0, 37, 37], chest: [68, 84, 0.55], back: [86, 58, 0.8], hands: [60, 84, 0.85]},
        lines: {
          tap: ["Hi! I'm full of confetti for you!", "Saving my biggest pop for your big win!", "You're the life of this study party!", "Every finished task deserves a pop!", "Ready, set, celebrate soon!", "Party mode starts after this page!", "You make every day feel special!"],
          pet: ["Eep! Careful, I might pop!", "Hehe! A little confetti slipped out!"],
          hello: ["You're back! Party time can begin!", "Hi hi! Let's earn some confetti!"],
          morning: ["Good morning! Today's worth celebrating!"], night: ["Saving my pop for tomorrow. Sleep well!"],
          focus: ["Holding my confetti very still. Go go!", "Quiet popper, big cheers inside."],
          done: ["POP! That session was a party!", "Done! Confetti everywhere!"],
          task: ["POP! DONE!", "Yes! Confetti for that one!", "Checked off! Party time!"],
          break: ["Break time! Do a little party dance!"]
        }
      },
      {
        id: "birthday-pinata", name: "Piña", kind: "Llama Piñata", pose: "stand", wearOnHead: true, wearColor: "#B58CF2",
        bio: "A colorful, fringed llama piñata who throws a little party for every win.",
        idle: ["earTwitch", "sway", "headTilt"], cheer: "hop",
        parts: {
          feet: `${[44, 54, 66, 76].map((x, i) => `<rect x="${x - 4.5}" y="92" width="9" height="18" rx="3" fill="${["#5CCFC0", "#FF8FB8", "#B58CF2", "#FFD45A"][i]}" ${O}/>`).join("")}`,
          body: `<rect x="34" y="70" width="52" height="28" rx="8" fill="#FF8FB8" ${O}/>
            <path d="M35 78H85M35 85H85M35 92H85" stroke="${INK}" stroke-width="0"/><rect x="35.5" y="77" width="49" height="7" fill="#FFD45A"/><rect x="35.5" y="84" width="49" height="7" fill="#5CCFC0"/><rect x="36" y="91" width="48" height="5.5" rx="2" fill="#B58CF2"/>
            <rect x="34" y="70" width="52" height="28" rx="8" fill="none" ${O}/><path d="M38 73Q44 71 50 73" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".6"/>
            ${LINE("M34 76Q22 74 22 62", "#B58CF2", 4)}`,
          head: `${RG("birthday-pinata-bday-pin-h", [[0, "#FFFFFF"], [1, "#FFEEDC"]], 0.4, 0.35, 0.8)}
            <rect x="48" y="50" width="24" height="24" fill="#FFD45A" ${O}/><rect x="48.5" y="56" width="23" height="6" fill="#5CCFC0"/><rect x="48.5" y="62" width="23" height="6" fill="#FF8FB8"/><rect x="48" y="50" width="24" height="24" fill="none" ${O}/>
            <path d="M60 22C76 22 82 32 82 40C82 50 74 56 60 56C46 56 38 50 38 40C38 32 44 22 60 22Z" fill="url(#birthday-pinata-bday-pin-h)" ${O}/>
            <ellipse cx="60" cy="49" rx="10" ry="6" fill="#FFF8F0" ${O2}/><path d="M57 48q3 2.4 6 0" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>
            <path d="M48 24Q60 18 72 24" fill="none" stroke="#FF8FB8" stroke-width="4" stroke-linecap="round"/>`,
          earL: {svg: `<path d="M44 30L38 10L52 24Z" fill="#FFF4E6" ${O}/><path d="M44 26L41 15L48.5 23Z" fill="#FFB3C6"/>`, pivot: [46, 27]},
          earR: {svg: `<path d="M76 30L82 10L68 24Z" fill="#FFF4E6" ${O}/><path d="M76 26L79 15L71.5 23Z" fill="#FFB3C6"/>`, pivot: [74, 27]}
        },
        eyes: {lx: 51, rx: 69, y: 38, r: 4.2, style: "sparkle", color: "#2E2033"},
        mouth: {x: 60, y: 46, w: 0.1},
        mouths: {
          neutral: `<path d="M57 48q3 2.4 6 0" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`,
          smile: `<path d="M56 47.6q4 4 8 0" fill="none" stroke="${INK}" stroke-width="1.9" stroke-linecap="round"/>`,
          open: `<path d="M56.6 47.4q3.4 5 6.8 0z" fill="${INK}" ${OW(1.4)}/><path d="M58 49.6q2 -1.2 4 0q-2 1.6 -4 0z" fill="#FF8FA8"/>`,
          sleepy: `<ellipse cx="60" cy="49" rx="1.6" ry="1.9" fill="${INK}"/>`
        },
        cheeks: {lx: 44, rx: 76, y: 45, w: 3.8, h: 2.4, color: "#FF8FB8"},
        neck: [60, 72],
        anchors: {top: [60, 22, 0.85, 0], neck: [60, 62, 0.75, 0, 26, 63.5, 26], chest: [74, 76, 0.55], back: [40, 64, 0.8], hands: [60, 90, 0.8]},
        lines: {
          tap: ["Hi! Admire my fringe, gently please!", "No bats, just high fives, okay?", "You make me feel extra colorful!", "Every stripe of me is cheering for you!", "Party look, study brain. Love it!", "Let's fill today with sweet wins!", "Looking good, studying better!"],
          pet: ["Hehe! Gentle pats only, thank you!", "Aww! My fringe is fluttering!"],
          hello: ["You're back! I fluffed my fringe for you!", "Hi hi! Ready to party study?"],
          morning: ["Good morning! Fresh fringe, fresh day!"], night: ["Hanging up for the night. Sleep tight!"],
          focus: ["Hanging very still for you. Focus!", "Quiet llama, busy brain. You've got this."],
          done: ["WOW! That session was sweeter than candy!", "Done! I'm wiggling all my fringe!"],
          task: ["DONE! Sweet success!", "Yes! Candy-level win!", "Checked off! Fringe shimmy!"],
          break: ["Break time! Shake your fringe!"]
        }
      },
      {
        id: "birthday-cake", name: "Layla", kind: "Cake Slice", pose: "stand", wearColor: "#7FD8C0", hatTop: true,
        bio: "A tall slice of birthday cake with extra frosting and one bright candle.",
        idle: ["topBob", "sparkle", "bounce"], cheer: "spin",
        parts: {
          feet: feet("#E8A0B8", 48, 72),
          body: `${LG("birthday-cake-bday-cak-g", [[0, "#FFF0D8"], [1, "#F2CC98"]])}
            <path d="M24 50L96 50L92 104Q92 107 89 107H31Q28 107 28 104Z" fill="url(#birthday-cake-bday-cak-g)" ${O}/>
            <path d="M26.5 68H94M27.4 86H93" stroke="#F49AB8" stroke-width="6"/><path d="M26.5 68H94M27.4 86H93" stroke="#FFD0E2" stroke-width="2.4"/>
            <path d="M24 50L96 50L92 104Q92 107 89 107H31Q28 107 28 104Z" fill="none" ${O}/>
            <path d="M22 50C22 42 30 38 60 38C90 38 98 42 98 50C98 56 92 54 90 60C88 56 84 55 82 60C80 55 74 55 72 59C70 55 64 55 62 60C60 55 54 55 52 59C50 55 44 55 42 60C40 55 34 55 32 60C30 55 22 56 22 50Z" fill="#FFF6FA" ${O}/>
            <rect x="34" y="44" width="4" height="2" rx="1" fill="#FF5A7A" transform="rotate(30 36 45)"/><rect x="78" y="44" width="4" height="2" rx="1" fill="#5AB8F0" transform="rotate(-30 80 45)"/><rect x="48" y="42" width="4" height="2" rx="1" fill="#FFD45A"/><rect x="70" y="41" width="4" height="2" rx="1" fill="#B58CF2"/>
            <path d="M34 72V98" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".5"/>`,
          ...arms(23, 97, 78, "#FFE0C0"),
          top: {svg: `<rect x="56" y="18" width="8" height="22" rx="3" fill="#7FD8C0" ${O2}/><path d="M56.5 24L63.5 21M56.5 31L63.5 28" stroke="#fff" stroke-width="2"/>${LINE("M60 18V15", "#5A4A40", 1.6)}<path d="M60 3C55 9 56 14 60 14C64 14 65 9 60 3Z" fill="#FFB53A" ${O2}/><path d="M60 8C58.6 10.4 58.8 12 60 12C61.2 12 61.4 10.4 60 8Z" fill="#FFF4C0"/>`, pivot: [60, 40]}
        },
        eyes: {lx: 50, rx: 70, y: 76, r: 4.8, style: "sparkle", color: "#3A2418"},
        mouth: {x: 60, y: 83, w: 3, color: "#3A2418"},
        cheeks: {lx: 42, rx: 78, y: 82, w: 4.2, h: 2.6, color: "#FF8FA8"},
        anchors: {top: [60, 34.5, 0.9, 0], neck: [60, 92.5, 1.05, 0, 69, 71], chest: [74, 98.5, 0.6], back: [94, 66, 0.85], hands: [60, 98, 0.9]},
        lines: {
          tap: ["Hi! Extra frosting on your day today!", "You're the icing on this study cake!", "Make a wish, then make it happen!", "Layer by layer, you're getting there!", "Sweet work, keep it coming!", "One candle, one goal, all you!", "You deserve a celebration slice!"],
          pet: ["Hehe! Careful, frosting smudge!", "Aww! My candle is flickering happily!"],
          hello: ["You're back! Cake o'clock!", "Hi hi! I saved you the biggest slice!"],
          morning: ["Good morning! Today's a sweet one!"], night: ["Blowing my candle out soon. Sleep well!"],
          focus: ["Candle steady, focus steady. Go!", "Quiet as a cake cooling. You've got this."],
          done: ["WOW! That session takes the cake!", "Done! Make a wish, you earned it!"],
          task: ["DONE! Sweet!", "Yes! Extra sprinkles for that!", "Checked off! Piece of cake!"],
          break: ["Break time! Grab a snack, cake friend's orders!"]
        }
      }
    ]
  });

  /* Crystal Cave */
  COMP_DATA.push({
    theme: "geology",
    companions: [
      {
        id: "geology-geode", name: "Geo", kind: "Geode", pose: "sit", wearColor: "#9A62D8", hatTop: true,
        bio: "A humble little geode who hides sparkly crystals inside, just like you.",
        idle: ["topBob", "sparkle", "bounce"], cheer: "spin",
        parts: {
          body: `${RG("geology-geode-geo-geo-r", [[0, "#D2C4B4"], [0.6, "#A8988A"], [1, "#7E6E62"]], 0.38, 0.3, 0.8)}${RG("geology-geode-geo-geo-i", [[0, "#FFF0FF"], [0.45, "#C890F4"], [1, "#7A3EC8"]], 0.5, 0.5, 0.6)}
            <path d="M60 30C84 30 98 50 98 72C98 96 82 109 60 109C38 109 22 96 22 72C22 50 36 30 60 30Z" fill="url(#geology-geode-geo-geo-r)" ${O}/>
            <circle cx="36" cy="54" r="3" fill="#8A7A6C"/><circle cx="86" cy="60" r="2.4" fill="#8A7A6C"/><circle cx="80" cy="44" r="1.8" fill="#8A7A6C"/>
            <path d="M34 90L40 84L46 88L54 82L62 88L70 82L78 88L86 84L88 92Q78 104 60 104Q42 104 33 94Z" fill="#F4F0FA" ${O2}/>
            <path d="M38 92L45 89L53 85L61 90L70 85L78 90L84 88Q76 100 60 100Q46 100 38 92Z" fill="url(#geology-geode-geo-geo-i)"/>
            ${[[44, 94], [52, 92], [60, 95], [68, 92], [76, 94]].map(([x, y]) => `<path d="M${x - 3} ${y + 4}L${x} ${y - 5}L${x + 3} ${y + 4}Z" fill="#E8C8FF" opacity=".9"/>`).join("")}
            <ellipse cx="44" cy="44" rx="6" ry="3.4" transform="rotate(-38 44 44)" fill="#fff" opacity=".6"/>`,
          ...arms(23, 97, 76, "#B4A496"),
          top: {svg: `<path d="M54 32L56 18L60 12L64 18L66 32Z" fill="#B58CF2" ${O2}/><path d="M60 12V32" stroke="${INK}" stroke-width="1" opacity=".4"/><path d="M57 20L59 15" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>${`<path d="M70 18Q70 22 74 22Q70 22 70 26Q70 22 66 22Q70 22 70 18Z" fill="#E8C8FF"/>`}`, pivot: [60, 32]}
        },
        eyes: {lx: 50, rx: 70, y: 64, r: 5, style: "sparkle", color: "#2E2024"},
        mouth: {x: 60, y: 73, w: 3, color: "#2E2024"},
        cheeks: {lx: 42.5, rx: 77.5, y: 71, w: 4.2, h: 2.6, color: "#FF9FB4"},
        anchors: {top: [60, 30, 0.9, 0], neck: [60, 82, 1, 0, 84, 86], chest: [76, 88, 0.6], back: [92, 60, 0.85], hands: [60, 88, 0.9]},
        lines: {
          tap: ["Hi! Don't judge a rock by its crust!", "You've got sparkles inside too!", "Crack open that chapter! I believe in you!", "Rock solid work today!", "Every layer you learn makes you shine!", "You're a gem, truly!", "Pressure makes crystals. You're doing great!"],
          pet: ["Hehe! My crystals are tingling!", "Aww! That's a rock-star pat!"],
          hello: ["You're back! My inside sparkles just lit up!", "Hi hi! Ready to dig in?"],
          morning: ["Good morning! Let's uncover something shiny!"], night: ["Going rock-still for the night. Rest soon?"],
          focus: ["Steady as stone. You've got this.", "Quietly sparkling beside you."],
          done: ["WOW! That session cracked me wide open!", "Done! Pure amethyst energy!"],
          task: ["DONE! Sparkle crack!", "Yes! Gem of a job!", "Checked off! Rock on!"],
          break: ["Break time! Stretch, then dig back in!"]
        }
      },
      {
        id: "geology-trilobite", name: "Trilo", kind: "Trilobite", pose: "stand", wearColor: "#3EB4C0", hatTop: true,
        bio: "An ancient little trilobite who has been studying for 500 million years.",
        idle: ["waddle", "headTilt", "topBob"], cheer: "hop",
        parts: {
          feet: `${[36, 46, 56, 64, 74, 84].map((x, i) => `<path d="M${x} 98L${x + (i < 3 ? -4 : 4)} 110" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M${x} 98L${x + (i < 3 ? -4 : 4)} 110" stroke="#C8956A" stroke-width="2.4" stroke-linecap="round"/>`).join("")}`,
          body: `${LG("geology-trilobite-geo-tri-b", [[0, "#F2D2AC"], [1, "#C08A5E"]])}
            <path d="M39 61Q60 58 81 61L84 98Q72 108 60 108Q48 108 36 98Z" fill="url(#geology-trilobite-geo-tri-b)" ${O}/>
            ${[70, 78, 86, 94].map(y => `<path d="M${39 - (y - 62) * 0.08} ${y}Q60 ${y + 4} ${81 + (y - 62) * 0.08} ${y}" fill="none" stroke="${INK}" stroke-width="1.8" opacity=".45"/>`).join("")}
            <path d="M50 64V104M70 64V104" stroke="${INK}" stroke-width="1.8" opacity=".4"/><path d="M38 70Q38 88 44 98" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".5"/>`,
          head: `${RG("geology-trilobite-geo-tri-h", [[0, "#FAE4C6"], [1, "#D2A070"]], 0.4, 0.35, 0.8)}
            <path d="M22 66C22 44 38 32 60 32C82 32 98 44 98 66Q60 72 22 66Z" fill="url(#geology-trilobite-geo-tri-h)" ${O}/>
            <path d="M22 66L14 82M98 66L106 82" stroke="${INK}" stroke-width="5.4" stroke-linecap="round"/><path d="M22 66L14 82M98 66L106 82" stroke="#D2A070" stroke-width="2.6" stroke-linecap="round"/>
            <ellipse cx="44" cy="44" rx="6" ry="3.2" transform="rotate(-30 44 44)" fill="#fff" opacity=".6"/>`,
          top: {svg: `${LINE("M52 34Q46 18 36 14", "#C08A5E", 2.4)}${LINE("M68 34Q74 18 84 14", "#C08A5E", 2.4)}<circle cx="36" cy="14" r="3" fill="#F2D2AC" ${OW(1.6)}/><circle cx="84" cy="14" r="3" fill="#F2D2AC" ${OW(1.6)}/>`, pivot: [60, 34]}
        },
        eyes: {lx: 48, rx: 72, y: 52, r: 5, style: "round", color: "#2A1E18"},
        mouth: {x: 60, y: 61, w: 3, color: "#2A1E18"},
        cheeks: {lx: 38, rx: 82, y: 58, w: 4.2, h: 2.6, color: "#FF9F9F"},
        neck: [60, 66],
        anchors: {top: [60, 30.5, 0.9, 0], neck: [60, 71.5, 1.05, 0, 47, 57], chest: [72, 72, 0.6], back: [88, 76, 0.85], hands: [60, 92, 0.9]},
        lines: {
          tap: ["Hi! I've been studying since the Cambrian!", "Slow and steady, like sediment!", "Half a billion years of experience says: you've got this!", "Every layer you learn is a new rock record!", "You're making history. Literal history!", "Tiny legs, big dreams!", "Fossils are proof that showing up lasts!"],
          pet: ["Hehe! My segments are wiggling!", "Aww! A pat worth fossilizing!"],
          hello: ["You're back! Hello from the Cambrian!", "Hello! Ready to dig into some learning?"],
          morning: ["Good morning! A fresh layer of today!"], night: ["Curling up like a fossil. Sleep well!"],
          focus: ["Scuttling quietly beside you. Focus!", "Patient as stone. You've got this."],
          done: ["WOW! That session will be in the rock record!", "Done! Prehistoric levels of focus!"],
          task: ["DONE! Scuttle of joy!", "Yes! That one's set in stone!", "Checked off! Ancient wisdom approves!"],
          break: ["Break time! Stretch all those little legs!"]
        }
      },
      {
        id: "geology-sprite", name: "Glint", kind: "Crystal Sprite", pose: "float", wearColor: "#C29AFF", hatTop: true,
        bio: "A purple crystal sprite who hums softly while you focus.",
        idle: ["sparkle", "spin", "topBob"], cheer: "spin",
        parts: {
          back: `<path d="M38 70C22 60 14 74 22 82C28 86 36 82 40 76Z" fill="#C8FAFF" fill-opacity=".85" ${O2}/><path d="M82 70C98 60 106 74 98 82C92 86 84 82 80 76Z" fill="#C8FAFF" fill-opacity=".85" ${O2}/>`,
          body: `${LG("geology-sprite-geo-spr-a", [[0, "#F2E2FF"], [0.5, "#C29AFF"], [1, "#8A52E0"]], 0, 0, 1, 1)}
            <path d="M60 22L84 52L78 100L60 110L42 100L36 52Z" fill="url(#geology-sprite-geo-spr-a)" ${O}/>
            <path d="M60 22L60 110M36 52L60 60L84 52" fill="none" stroke="${INK}" stroke-width="1.6" opacity=".35"/><path d="M46 52L58 30" stroke="#fff" stroke-width="3.4" stroke-linecap="round" opacity=".8"/>
            ${twinkle(30, 40, 3.4, "#FFD8EE")}${twinkle(92, 98, 3, "#C8FAFF")}`,
          ...arms(34, 86, 80, "#D6BEFF", 25, 4.6, 5.8),
          top: {svg: `${twinkle(60, 12, 8, "#FFF4B0")}<path d="M60 4Q60 12 68 12Q60 12 60 20Q60 12 52 12Q60 12 60 4Z" fill="none" ${OW(1.6)}/>`, pivot: [60, 22]}
        },
        eyes: {lx: 51, rx: 69, y: 68, r: 4.8, style: "sparkle", color: "#2A1648"},
        mouth: {x: 60, y: 77, w: 3, color: "#2A1648"},
        cheeks: {lx: 44, rx: 76, y: 75, w: 4.2, h: 2.6, color: "#FF9FD8"},
        anchors: {top: [60, 34.5, 0.8, 0], neck: [60, 85, 0.85, 0, 45, 45], chest: [70, 90.5, 0.55], back: [86, 62, 0.8], hands: [60, 92, 0.85]},
        lines: {
          tap: ["Hmmmm! That's my happy hum!", "You make me glow brighter!", "Focus makes crystals grow. Let's grow!", "Bright mind, bright day!", "I'll light the way, you take the steps!", "Little light, big belief in you!", "Shine on, study star!"],
          pet: ["Hehe! I'm humming all over!", "Aww! Now I'm extra sparkly!"],
          hello: ["You're back! My glow just turned on!", "Hi hi! Let's light up some learning!"],
          morning: ["Good morning! Catch the first light!"], night: ["Dimming to a soft glow. Rest soon?"],
          focus: ["Hmmmm... humming along while you focus.", "Glowing steady. You've got this."],
          done: ["WOW! I'm glowing at full brightness!", "Done! What a shimmering session!"],
          task: ["DONE! Flash of light!", "Yes! Crystal clear win!", "Checked off! Sparkle sparkle!"],
          break: ["Break time! Rest your eyes from the glow!"]
        }
      }
    ]
  });

})();
/* end of module 98-comp-n5.js */






