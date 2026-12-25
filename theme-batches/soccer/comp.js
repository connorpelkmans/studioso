/* Study Companions, batch soccer (Hobbies) */
(() => {
  const {INK, O, OW, LG, RG} = COMP_KIT;
  const O2 = OW(2.2);
  const shine = (x, y, rx, ry, a, o) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${a} ${x} ${y})" fill="#fff" opacity="${o || .8}"/>`;
  // the keeper's right arm and glove, held out ready; the left one is the same, turned over (three fingers and a thumb, as frogs have)
  const GLOVE = "M-7 2L7 2Q9.8 6 9.8 10L10 17Q9.8 20.6 7 20.6Q4.2 20.6 4 17.4L3.8 15.4L3.6 19.4Q3.2 22.8 .4 22.8Q-2.4 22.6 -2.6 19.2L-2.7 15.4L-3 17.6Q-3.6 20.6 -6.2 20Q-8.6 19.2 -8.4 16.4L-8.6 13L-10.6 15.4Q-13 17.2 -14.6 15.2Q-15.8 13.4 -14 11.2L-9.6 5.6Q-8.6 3.4 -7 2Z";
  const glove = (id, flip) => `${LG("soccer-webster-g" + id, [[0, "#FFFBEE"], [1, "#E2D3AC"]])}<g${flip ? ` transform="translate(120 0) scale(-1 1)"` : ""}>
    <path d="M80.4 81.4Q89 80.2 93 86.4" fill="none" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M80.4 81.4Q89 80.2 93 86.4" fill="none" stroke="#6FA85C" stroke-width="7" stroke-linecap="round"/>
    <g transform="translate(93.4 86) rotate(-35) scale(-.94 .94)"><path d="${GLOVE}" fill="url(#soccer-webster-g${id})" ${O}/><path d="M-5 7.4Q.6 5.4 6.4 7.4Q7.4 11 5.6 13.4Q.6 14.8 -4.6 13Q-6 10 -5 7.4Z" fill="#6D9DB2"/><path d="M-3 10.2Q.8 8.8 4.6 10.2" fill="none" stroke="#4A7B92" stroke-width="1.3" stroke-linecap="round"/>
      <path d="M7 17.6V18.6M.4 19.6V20.6M-5.6 17V17.8M-12.6 13.6L-13 14" stroke="#C9B98F" stroke-width="1.8" stroke-linecap="round"/><path d="M-7.6 -2.4H7.6V4H-7.6Z" fill="#C9472F" ${O2}/><path d="M-4.6 -.4H3.6" stroke="#F0A890" stroke-width="1.4" stroke-linecap="round"/></g></g>`;

  COMP_DATA.push({
    theme: "soccer",
    companions: [
      {
        id: "soccer-dribbles", name: "Dribbles", kind: "Old Match Ball", pose: "stand", wearColor: "#C9472F",
        bio: "The spare match ball, borrowed so often that nobody remembers whose it was. Would like to be kept out of the creek.",
        idle: ["bounce", "sway", "finWiggle"], cheer: "spin",
        parts: {
          feet: `${LG("soccer-dribbles-f", [[0, "#56697A"], [1, "#2F3F4D"]])}<ellipse cx="46.6" cy="103.4" rx="10.4" ry="7.2" transform="rotate(-6 46.6 103.4)" fill="url(#soccer-dribbles-f)" ${O}/><ellipse cx="73.4" cy="103.4" rx="10.4" ry="7.2" transform="rotate(6 73.4 103.4)" fill="url(#soccer-dribbles-f)" ${O}/>${shine(42, 100.4, 3, 1.5, -14, .5)}${shine(69.4, 100.4, 3, 1.5, -4, .5)}`,
          armL: {svg: `<ellipse cx="21.6" cy="75" rx="5.6" ry="8.4" transform="rotate(34 21.6 75)" fill="#F6ECD2" ${O}/>`, pivot: [28, 69]},
          armR: {svg: `<ellipse cx="98.4" cy="75" rx="5.6" ry="8.4" transform="rotate(-34 98.4 75)" fill="#F6ECD2" ${O}/>`, pivot: [92, 69]},
          body: `${RG("soccer-dribbles-b", [[0, "#FFFFFF"], [0.6, "#FBF5E4"], [1, "#DCCFAE"]], 0.4, 0.32, 0.78)}${LG("soccer-dribbles-p", [[0, "#51657A"], [1, "#26343F"]])}${RG("soccer-dribbles-s", [[0, "#20303C", 0], [0.72, "#20303C", 0], [1, "#20303C", 0.3]], 0.42, 0.36, 0.66)}
            <circle cx="60" cy="62" r="35" fill="url(#soccer-dribbles-b)"/>
            <g transform="translate(60 62)"><path d="M-7.1-7.6L-9.6-3.7L-12 0.4L-14.1 4.5M7.1-7.6L9.6-3.7L12 0.4L14.1 4.5M0-26.6L0-29.4L0-31.7L0-33.4M11.4-19.4L15.5-19.6L19.4-19.4L22.9-18.9M-11.4-19.4L-15.5-19.6L-19.4-19.4L-22.9-18.9M-7.1 16.6L-2.4 16.9L2.4 16.9L7.1 16.6M-25.6 17.2L-27.5 17.8L-29 18L-29.9 17.9M-25.6 4.9L-27.5 1L-29-3L-29.9-6.8M-14.1 24.5L-12 27.6L-9.6 30.3L-7.1 32.4M25.6 17.2L27.5 17.8L29 18L29.9 17.9M25.6 4.9L27.5 1L29-3L29.9-6.8M14.1 24.5L12 27.6L9.6 30.3L7.1 32.4M-34.9-2.1L-34.3-6.2M34.9-2.1L34.3-6.2M11.4-33L15.5-31.2L19.4-28.7L22.9-25.8M-11.4-33L-15.5-31.2L-19.4-28.7L-22.9-25.8" fill="none" stroke="#CFC19C" stroke-width="1.7" stroke-linecap="round"/><path d="M11.4-19.4L10.2-15.7L8.7-11.8L7.1-7.6L2.4-7.8L-2.4-7.8L-7.1-7.6L-8.7-11.8L-10.2-15.7L-11.4-19.4L-7.8-22.2L-3.9-24.6L0-26.6L3.9-24.6L7.8-22.2ZM-25.6 17.2L-26 13.4L-26 9.2L-25.6 4.9L-22.1 4.8L-18.3 4.7L-14.1 4.5L-12 8.7L-9.6 12.8L-7.1 16.6L-9.6 19.6L-12 22.2L-14.1 24.5L-18.3 22.5L-22.1 20ZM14.1 24.5L12 22.2L9.6 19.6L7.1 16.6L9.6 12.8L12 8.7L14.1 4.5L18.3 4.7L22.1 4.8L25.6 4.9L26 9.2L26 13.4L25.6 17.2L22.1 20L18.3 22.5ZM-34.1 7.8L-34.2 7.2L-34.4 6.7L-34.4 6.2L-33.5 10.3L-32 14.2L-29.9 17.9L-28.1 20.9L-25.8 23.7L-23.2 26.2L-24.4 25.1L-25.6 23.8L-26.9 22.3L-30.1 17.8L-32.6 12.8ZM26.9 22.3L25.6 23.8L24.4 25.1L23.2 26.2L25.8 23.7L28.1 20.9L29.9 17.9L32 14.2L33.5 10.3L34.4 6.2L34.4 6.7L34.2 7.2L34.1 7.8L32.6 12.8L30.1 17.8ZM7.5-34.2L8.9-33.9L10.2-33.5L11.4-33L7.8-33.8L3.9-33.9L0-33.4L-3.9-33.9L-7.8-33.8L-11.4-33L-10.2-33.5L-8.9-33.9L-7.5-34.2L-2.5-34.9L2.5-34.9ZM34.3-6.2L33.4-6.5L32-6.7L29.9-6.8L28.1-11.1L25.7-15.2L22.9-18.9L23.3-21.6L23.3-23.9L22.9-25.8L25.7-23.6L28.1-20.9L30-18L32-14.3L33.4-10.3ZM-30-18L-28.1-20.9L-25.7-23.6L-22.9-25.8L-23.3-23.9L-23.3-21.6L-22.9-18.9L-25.7-15.2L-28.1-11.1L-29.9-6.8L-32-6.7L-33.4-6.5L-34.3-6.2L-33.4-10.3L-32-14.3ZM0 35L-4 34.8L-7.8 34.1L-11.4 33.1L-10.2 33.4L-8.7 33.2L-7.1 32.4L-2.4 33L2.4 33L7.1 32.4L8.7 33.2L10.2 33.4L11.4 33.1L7.8 34.1L4 34.8Z" fill="url(#soccer-dribbles-p)" stroke="#26343F" stroke-width="1" stroke-linejoin="round"/></g>
            <path d="M36 87Q38 83 41.6 85.4Q44 85 45.4 88.6Q48.6 87.4 51 90.6Q55 89.4 57.6 92.4Q63 91.6 66.6 95.8A35 35 0 0 1 36 87Z" fill="#9A7550" opacity=".8"/>
            <circle cx="60" cy="62" r="35" fill="url(#soccer-dribbles-s)"/><circle cx="60" cy="62" r="35" fill="none" ${O}/>
            <path d="M31 56Q33.4 44.4 42 37.4" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".9"/>${shine(30.6, 63.4, 2, 2.3, 0)}`
        },
        eyes: {lx: 50.2, rx: 69.8, y: 59, r: 5.2, style: "sparkle", color: "#22222E"},
        mouth: {x: 60, y: 68.3, w: 3},
        cheeks: {lx: 41.6, rx: 78.4, y: 63, w: 3.6, h: 2.2, color: "#FF8A8A"},
        anchors: {top: [60, 29, 1, 0], neck: [60, 76.2, 0.82, 0, 60, 60], chest: [69, 84, 0.56], back: [89, 48, 0.85], hands: [60, 92, 0.85]},
        lines: {
          tap: ["Boing! Easy, I'm still soft from the last match.", "Pass me something. A chapter will do.", "I've been in the creek twice this season.", "Keep it on the ground and look up.", "One touch, then the next one.", "Somebody pumped me up this morning. Can you tell?", "The robin says you've been working hard.", "Kickoff is whenever you like."],
          pet: ["Ha! Watch the valve, it's ticklish.", "That's nicer than a cleat."],
          hello: ["There you are. I saved us the good end.", "You made it! Snacks are on me."],
          morning: ["Morning! The grass is still wet.", "Early kickoff today? I'm in."],
          night: ["The lights go off soon. Bed?", "Put me in the bag and get some sleep."],
          focus: ["Head down, eyes on this one.", "I'll sit here by the post. Go on."],
          done: ["That's the game! It was a good one.", "And there's the whistle. Well played."],
          task: ["Off the post and in! It still counts.", "Top corner!", "One more on the board.", "Beautiful finish."],
          break: ["Halftime. Have an orange slice.", "Take five and stretch your legs."]
        }
      },
      {
        id: "soccer-webster", name: "Webster", kind: "Frog Goalkeeper", pose: "stand", wearColor: "#DDA23A", neck: [60, 78], scarfOverArms: true,
        bio: "Goalkeeper, groundskeeper on Sundays. Webbed feet, big gloves and a very long throw.",
        idle: ["finWiggle", "headTilt", "bounce"], cheer: "hop",
        parts: {
          feet: `${LG("soccer-webster-f", [[0, "#8CC072"], [1, "#4E8B4C"]])}<path d="M47.4 98Q41.6 101 40.6 106.6Q34 107 31.4 110.6Q30.4 113.6 34.4 113.4L38.6 112.6Q40.6 115.2 44 113.4Q48 115.4 51 112.6Q56 109 54 101Z" fill="url(#soccer-webster-f)" ${O}/><path d="M72.6 98Q78.4 101 79.4 106.6Q86 107 88.6 110.6Q89.6 113.6 85.6 113.4L81.4 112.6Q79.4 115.2 76 113.4Q72 115.4 69 112.6Q64 109 66 101Z" fill="url(#soccer-webster-f)" ${O}/>`,
          armL: {svg: glove("l", true), pivot: [33.4, 81.6]},
          armR: {svg: glove("r"), pivot: [86.6, 81.6]},
          body: `${LG("soccer-webster-b", [[0, "#8CC072"], [1, "#4E8B4C"]])}<path d="M60 68C73 68 80.6 77 82 88C83.4 99 74 105.4 60 105.4C46 105.4 36.6 99 38 88C39.4 77 47 68 60 68Z" fill="url(#soccer-webster-b)" ${O}/>
            <path d="M60 76C69 76 73.4 83 73.4 90.6C73.4 98.6 67 102 60 102C53 102 46.6 98.6 46.6 90.6C46.6 83 51 76 60 76Z" fill="#FFF6DC"/><path d="M41.6 97.4L45 95.6L47 99L50.6 98.2L50 102.6Q44.6 101 41.6 97.4ZM72.6 100.6L74.6 97L77.4 98.4Q75.6 100.4 72.6 101.8Z" fill="#8A6545"/>`,
          head: `${LG("soccer-webster-h", [[0, "#B4DB8C"], [0.55, "#84BC6C"], [1, "#5C9E58"]])}
            <g stroke="${INK}" stroke-width="6" stroke-linejoin="round"><circle cx="44.6" cy="45" r="13"/><circle cx="75.4" cy="45" r="13"/><path d="M60 38C80 38 91.6 49 91.6 60.6C91.6 72.6 78 79.4 60 79.4C42 79.4 28.4 72.6 28.4 60.6C28.4 49 40 38 60 38Z"/></g>
            <g fill="url(#soccer-webster-h)"><circle cx="44.6" cy="45" r="13"/><circle cx="75.4" cy="45" r="13"/><path d="M60 38C80 38 91.6 49 91.6 60.6C91.6 72.6 78 79.4 60 79.4C42 79.4 28.4 72.6 28.4 60.6C28.4 49 40 38 60 38Z"/></g>
            <path d="M30.6 65.6Q40 72.6 60 72.6T89.4 65.6Q85 77.6 60 78Q35 77.6 30.6 65.6Z" fill="#E9F0B8" opacity=".85"/><path d="M84.6 53.4a2.4 1.8 20 1 0 .2 .1ZM88 58a1.5 1.2 20 1 0 .2 .1ZM36.6 54a1.8 1.4 -20 1 0 .2 .1Z" fill="#4E8B4C" opacity=".7"/>
            <path d="M32.6 61Q32.4 55.6 36 52" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>`,
          face: `<circle cx="45.6" cy="48.2" r="9.2" fill="#FFFDF2" ${OW(2)}/><circle cx="74.4" cy="48.2" r="9.2" fill="#FFFDF2" ${OW(2)}/><circle cx="57.6" cy="59.4" r="1.1" fill="#3E6E3E"/><circle cx="62.4" cy="59.4" r="1.1" fill="#3E6E3E"/>`
        },
        eyes: {lx: 46.4, rx: 73.6, y: 48.7, r: 5.8, style: "sparkle", color: "#1E2B22"},
        mouth: {x: 60, y: 65, w: 4.2},
        cheeks: {lx: 38, rx: 82, y: 65, w: 4.6, h: 2.8, color: "#FF8D93"},
        anchors: {top: [60, 31.4, 0.86, 0], neck: [60, 83, 0.95, 0, 42, 84], chest: [66, 90.4, 0.56], back: [84, 84, 0.8], hands: [60, 99, 0.8]},
        lines: {
          tap: ["Mine! Mine! Sorry, force of habit.", "These gloves are new. The mud isn't.", "I hung the net myself. Go on, test it.", "Bounce on your toes. It helps.", "I've got this end covered.", "You take the next one. I'll shout.", "It rained all week. Best field in the league.", "Watch the ball, not the crowd."],
          pet: ["Heh. Careful, I'm a bit muddy.", "Ribbit. I mean, thank you."],
          hello: ["Good, you're here. That's the whole team.", "Hello! I kept your spot by the post."],
          morning: ["Morning. I've already chalked the lines.", "Up early? So are the worms. Perfect."],
          night: ["I'll lock the gate. You get to bed.", "Gloves off. Goodnight!"],
          focus: ["Quiet behind the goal, please.", "Set, and watch this one all the way in."],
          done: ["A shutout! Great work.", "That's the game. Shake hands."],
          task: ["Got it with both hands!", "Saved! Well, you did.", "That one's safe with us.", "Good hold!"],
          break: ["Drink some water. I like a pond, myself.", "Go for a walk. I'll watch the goal."]
        }
      },
      {
        id: "soccer-peep", name: "Peep", kind: "Brass Whistle", pose: "stand", wearColor: "#40708A",
        bio: "The referee's whistle. Has a cork pea inside, hums when nobody is listening and is always fair.",
        idle: ["tailSwish", "sway", "wave"], cheer: "hop",
        parts: {
          tail: {svg: `<path d="M24.4 55Q8 57 9.4 71Q10.6 82 15.6 88.4Q18 93 12.6 96.6" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M24.4 55Q8 57 9.4 71Q10.6 82 15.6 88.4Q18 93 12.6 96.6" fill="none" stroke="#C9472F" stroke-width="3" stroke-linecap="round"/><path d="M10.4 66.6L9.8 72M12 80.4L14.4 85.6" fill="none" stroke="#F0A890" stroke-width="1.2" stroke-linecap="round"/><circle cx="23.6" cy="56" r="6.4" fill="none" stroke="${INK}" stroke-width="6.4"/><circle cx="23.6" cy="56" r="6.4" fill="none" stroke="#D5DAD6" stroke-width="2.6"/>`, pivot: [27, 56]},
          feet: `<ellipse cx="42.6" cy="104" rx="9.6" ry="6.8" fill="#C08A30" ${O}/><ellipse cx="67.4" cy="104" rx="9.6" ry="6.8" fill="#C08A30" ${O}/>${shine(38.6, 101.4, 2.8, 1.4, -14, .6)}${shine(63.6, 101.4, 2.8, 1.4, -8, .6)}`,
          armL: {svg: `<ellipse cx="21.4" cy="81" rx="5.2" ry="7.8" transform="rotate(32 21.4 81)" fill="#E3B24C" ${O}/>`, pivot: [27, 76]},
          armR: {svg: `<ellipse cx="88.6" cy="80" rx="5.2" ry="7.8" transform="rotate(-34 88.6 80)" fill="#E3B24C" ${O}/>`, pivot: [83, 75]},
          body: `${LG("soccer-peep-b", [[0, "#FBE09A"], [0.45, "#EBBE58"], [1, "#BE8630"]])}${LG("soccer-peep-m", [[0, "#FFE9AE"], [0.5, "#E8B850"], [1, "#B47C2A"]])}
            <path d="M55 36H108Q110.4 36 110.4 38.4V51.4Q110.4 54 107.6 54.4L85 58A31.4 31.4 0 1 1 55 36Z" fill="url(#soccer-peep-b)"/>
            <path d="M80 36H108Q110.4 36 110.4 38.4V51.4Q110.4 54 107.6 54.4L85 58Q79.6 50 74 47Z" fill="url(#soccer-peep-m)"/>
            <path d="M73 36.6H86.4L80 47.4Q76.6 45 72.6 44Z" fill="#3A2A20" ${O2}/><circle cx="77.6" cy="42.8" r="3" fill="#C58A58"/>
            <path d="M101 37.8V53.4" fill="none" stroke="#A87522" stroke-width="2.2" stroke-linecap="round"/><path d="M89 40H97.6" fill="none" stroke="#FFF7DC" stroke-width="2.8" stroke-linecap="round"/>
            <circle cx="55" cy="67.4" r="26" fill="none" stroke="#B47C2A" stroke-width="1.8" opacity=".75"/><path d="M70.6 89.6Q79.4 83 81.2 72" fill="none" stroke="#FFE9AE" stroke-width="2.2" stroke-linecap="round" opacity=".7"/>
            <path d="M55 36H108Q110.4 36 110.4 38.4V51.4Q110.4 54 107.6 54.4L85 58A31.4 31.4 0 1 1 55 36Z" fill="none" ${O}/>
            <path d="M31.8 59Q35 49.4 43.4 44.8" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round" opacity=".85"/>${shine(30.8, 65.6, 1.8, 2, 0)}`
        },
        eyes: {lx: 45, rx: 66, y: 61.4, r: 5.4, style: "sparkle", color: "#3A2414"},
        mouth: {x: 55.5, y: 70.4, w: 3.3, color: "#3A2414"},
        cheeks: {lx: 38, rx: 73, y: 69.4, w: 4.2, h: 2.7, color: "#F4795E"},
        anchors: {top: [52, 38, 0.88, -3], neck: [55, 80.4, 0.9, 0, 55, 56], chest: [65, 87, 0.54], back: [86, 74, 0.8], hands: [55, 95, 0.85]},
        lines: {
          tap: ["Peep! Play on.", "No whistle needed. That was a fair try.", "I've got a cork pea in here. Listen.", "Advantage! Keep going.", "I've seen it. It's a goal.", "Start when you're ready. I keep the time.", "Nobody's offside in here.", "I'll add on a minute for the dog."],
          pet: ["Prrrp! That made me rattle.", "Ooh, warm hands."],
          hello: ["Good afternoon! The field looks great.", "Hello! Coin toss? You go first."],
          morning: ["Peep! Morning. Cleats on.", "Good morning. The lines are dry."],
          night: ["That's time, everyone. Goodnight.", "Game off till tomorrow. Sleep well."],
          focus: ["The clock's running. I'll watch it for you.", "No talking to the ref. Eyes down."],
          done: ["Peep, peep, peeeep! That's the game.", "Time! You played the full ninety."],
          task: ["Peep! It's in the book.", "Goal given!", "All fair. Next one!", "That's a yes from the ref."],
          break: ["Halftime. Fifteen minutes.", "Water break. Take the full minute."]
        }
      }
    ]
  });
})();
