/* Study Companions, New Theme Ideas batch peru (Around the World) */
(() => {
  const {INK, O, OW, LG, RG} = COMP_KIT;
  const O2 = OW(2.2), f = n => Math.round(n * 100) / 100;
  const shine = (x, y, rx, ry, a) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${a} ${x} ${y})" fill="#fff" opacity=".75"/>`;
  // fleece: an ellipse with a bumpy edge; a ball of yarn; a stepped diamond, as it is woven
  const fleece = (cx, cy, rx, ry, n, k = 1.12, t = 0) => { let p = "", q = null; for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + t + i * 2 * Math.PI / n, x = f(cx + rx * Math.cos(a)), y = f(cy + ry * Math.sin(a)); if (!q) p = `M${x} ${y}`; else { const r = f(Math.hypot(x - q[0], y - q[1]) / 2 * k); p += `A${r} ${r} 0 0 1 ${x} ${y}`; } q = [x, y]; } return p + "Z"; };
  const pom = (x, y, r, c, sw = 2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${OW(sw)}/><circle cx="${f(x - r * .3)}" cy="${f(y - r * .35)}" r="${f(r * .3)}" fill="#fff" opacity=".6"/>`;
  const dia = (x, y, u, c) => { u *= .68; return `<path d="M${f(x - u)} ${f(y - 5 * u)}h${f(2 * u)}v${f(2 * u)}h${f(2 * u)}v${f(2 * u)}h${f(2 * u)}v${f(2 * u)}h${f(-2 * u)}v${f(2 * u)}h${f(-2 * u)}v${f(2 * u)}h${f(-2 * u)}v${f(-2 * u)}h${f(-2 * u)}v${f(-2 * u)}h${f(-2 * u)}v${f(-2 * u)}h${f(2 * u)}v${f(-2 * u)}h${f(2 * u)}z" fill="${c}"/>`; };

  // the panpipe: seven cane pipes, level at the top, each a little shorter than the one before
  const PIPES = [[27, 109], [36.4, 106], [45.8, 103], [55.2, 99.6], [64.6, 96.4], [74, 93.2], [83.4, 90]];

  COMP_DATA.push({
    theme: "peru",
    companions: [
      {
        id: "peru-wayra", name: "Wayra", kind: "Fluffy Llama", pose: "sit", wearColor: "#B5285C",
        bio: "Carries the potatoes up on Mondays. The tassels are so her owner can spot her.",
        idle: ["earTwitch", "headTilt", "tailSwish"], cheer: "hop",
        neck: [60, 70],
        parts: {
          tail: {svg: `<path d="${fleece(91, 91, 8.4, 8, 8)}" fill="#F0DDBC" ${O}/>`, pivot: [85, 95]},
          body: `${RG("peru-wayra-b", [[0, "#FFFDF6"], [0.6, "#F9EBD0"], [1, "#E2C79A"]], 0.42, 0.3, 0.8)}
            <path d="${fleece(60, 93, 27, 16.4, 13)}" fill="url(#peru-wayra-b)" ${O}/>
            <path d="M45.4 88V66H74.6V88Z" fill="#FBF0DA"/><path d="M45 84Q40.6 81 44 77.4Q40 74 43.6 70.4Q40.6 66.6 44.4 63M75 84Q79.4 81 76 77.4Q80 74 76.4 70.4Q79.4 66.6 75.6 63" fill="#FBF0DA" ${O}/>
            <path d="M35 92q3 3 6.4 .8M78.6 92q3 3 6.4 .8M37 101q3 2.6 5.6 .4M77.4 101q3 2.6 5.6 .4" fill="none" stroke="#D9BC8C" stroke-width="2" stroke-linecap="round"/>
            <path d="M44.6 99Q44.6 94 50.4 94Q56.2 94 56.2 99V106H44.6ZM63.8 99Q63.8 94 69.6 94Q75.4 94 75.4 99V106H63.8Z" fill="#FBF0DA" ${O}/>
            <path d="M43.2 108.6Q43.2 104.4 46.6 104.4H54.2Q57.6 104.4 57.6 108.6Q57.6 111 54.2 111H46.6Q43.2 111 43.2 108.6ZM62.4 108.6Q62.4 104.4 65.8 104.4H73.4Q76.8 104.4 76.8 108.6Q76.8 111 73.4 111H65.8Q62.4 111 62.4 108.6Z" fill="#6A4640" ${OW(2.4)}/><path d="M50.4 105.8V110M69.6 105.8V110" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>
            <path d="M53 83.6q3.4 2.6 6.4.4M62 88q3 2.4 6 .4M50.4 76.4q2.8 2.2 5.4.4" fill="none" stroke="#D9BC8C" stroke-width="2" stroke-linecap="round"/>`,
          earL: {svg: `<path d="M50 27C40.6 24.6 34 15 36 1.6C37.4 -1.6 40.4 -1.2 42.4 1C48.6 7 54.4 14.6 55.4 24Z" fill="#F6E6C8" ${O}/><path d="M48.6 21.6C43 18.6 38.8 11.6 39.4 4.4C45 8.6 50 14.6 51.4 21Z" fill="#F4A6A4"/>${pom(37.4, 24.8, 4.2, "#B5285C")}${pom(34.6, 32.2, 3.5, "#D9783A")}`, pivot: [52, 24]},
          earR: {svg: `<path d="M70 27C79.4 24.6 86 15 84 1.6C82.6 -1.6 79.6 -1.2 77.6 1C71.4 7 65.6 14.6 64.6 24Z" fill="#F6E6C8" ${O}/><path d="M71.4 21.6C77 18.6 81.2 11.6 80.6 4.4C75 8.6 70 14.6 68.6 21Z" fill="#F4A6A4"/>${pom(82.6, 24.8, 4.2, "#2F8F88")}${pom(85.4, 32.2, 3.5, "#B5285C")}`, pivot: [68, 24]},
          head: `${RG("peru-wayra-h", [[0, "#FFFDF8"], [0.62, "#FAECD2"], [1, "#E6CDA2"]], 0.42, 0.3, 0.78)}
            <path d="${fleece(60, 44, 25, 23, 15)}" fill="url(#peru-wayra-h)" ${O}/>
            <path d="M60 29C69 29 74 35 74.4 42C74.6 47 72.6 50.6 72.4 56C72 63.4 67 68.4 60 68.4C53 68.4 48 63.4 47.6 56C47.4 50.6 45.4 47 45.6 42C46 35 51 29 60 29Z" fill="#F3DDB8" stroke="#DDBE8C" stroke-width="1.6"/>
            <path d="M60 30.4C62.6 34 63.6 44 63 51H57C56.4 44 57.4 34 60 30.4Z" fill="#FFF7E6" opacity=".75"/>
            <path d="M60 49.6C66.6 49.6 71 53 71 57.8C71 63.6 66.4 67.2 60 67.2C53.6 67.2 49 63.6 49 57.8C49 53 53.4 49.6 60 49.6Z" fill="#FFF7E8"/>
            <path d="${fleece(60, 25.6, 15, 8.4, 10, 1.06)}" fill="#FFFDF8" ${OW(2.4)}/><path d="M50.4 26q2.6 3 5.6 .6M62.4 23.4q2.6 3 5.6 .6M56.4 31q2.6 2.6 5 .4" fill="none" stroke="#DFC394" stroke-width="1.8" stroke-linecap="round"/>`,
          face: `<path d="M55.4 53.6Q60 51 64.6 53.6Q64.4 56.6 60.8 58.2H59.2Q55.6 56.6 55.4 53.6Z" fill="#6A4640" ${OW(1.2)}/><ellipse cx="57.8" cy="53.8" rx="1.2" ry=".6" fill="#fff" opacity=".8"/><path d="M60 58.4V60.6" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`
        },
        eyes: {lx: 46.8, rx: 73.2, y: 42.6, r: 5, style: "sparkle", color: "#2E1A1A"},
        mouth: {x: 60, y: 60.8, w: 2.6, style: "cat", color: "#3A2020"},
        cheeks: {lx: 43, rx: 77, y: 51.6, w: 4, h: 2.5, color: "#FF9AA8"},
        anchors: {top: [60, 22, 0.95, 0], neck: [60, 74, 1, 0, 42, 56], chest: [60, 86.5, 0.56], back: [88, 84, 0.85], hands: [60, 101, 0.9]},
        lines: {
          tap: ["I walked down from the top terrace to see you.", "Four hundred steps this morning. I counted.", "That's my ear tassel. The pink one's new.", "Hm. Hmmm. That's how llamas talk.", "I only spit at my cousin. You're safe.", "You carry the book, I'll carry the potatoes.", "Stop at the wall there and look back. See?"],
          pet: ["Under the chin. There.", "My wool's still damp from the mist."],
          hello: ["You're back. The mist only just lifted.", "Hello! I left you the sunny end of the wall."],
          morning: ["Morning. The sun gets to our side first.", "Morning! The grass is still frosty."],
          night: ["It gets cold up here at night. Go in.", "Goodnight. I sleep with my legs tucked under."],
          focus: ["I'll chew quietly.", "Go on, I'm only looking at the view."],
          done: ["That's the top step. Turn around and look!", "Done! I'd carry that down for you."],
          task: ["Up one terrace.", "That one's done. Same pace, next one.", "Good. Watch the loose stone.", "Another step."],
          break: ["Sit on the wall a minute.", "Have some water. You're high up here."]
        }
      },
      {
        id: "peru-antaro", name: "Antaro", kind: "Panpipe", pose: "float", wearColor: "#2F8F88",
        bio: "Seven canes cut from the same patch by the river. The third one's a bit flat.",
        idle: ["sway", "bounce"], cheer: "bounce",
        parts: {
          armL: {svg: `<ellipse cx="22" cy="80" rx="5.4" ry="7.8" transform="rotate(30 22 80)" fill="#E9BE6A" ${O}/>`, pivot: [27, 75]},
          armR: {svg: `<ellipse cx="98" cy="78" rx="5.4" ry="7.8" transform="rotate(-30 98 78)" fill="#E9BE6A" ${O}/>`, pivot: [93, 73]},
          body: `${LG("peru-antaro-p", [[0, "#D9A24C"], [0.28, "#FBE3A2"], [0.62, "#F0C772"], [1, "#C28A38"]], 0, 0, 1, 0)}
            ${PIPES.map(([x, y]) => `<rect x="${x}" y="24" width="9.4" height="${f(y - 24)}" rx="3.6" fill="url(#peru-antaro-p)" ${OW(2.4)}/><path d="M${f(x + 1.6)} ${f(y - 9)}h6.2" stroke="#A87430" stroke-width="1.5" stroke-linecap="round" opacity=".8"/>`).join("")}
            <path d="M32 47Q60 43 88 47V67Q60 73 32 71Z" fill="#F7D68C" opacity=".96"/>
            ${PIPES.slice(0, 7).map(([x]) => `<ellipse cx="${f(x + 4.7)}" cy="26.4" rx="3.1" ry="1.7" fill="#6A4214"/>`).join("")}
            <path d="M25.4 31.6H94.4V42H25.4Z" fill="#B5285C" ${O2}/><path d="M26.6 33.6H93.2M26.6 40H93.2" stroke="#E0B045" stroke-width="1.5"/>${[32, 41.4, 50.6, 60, 69.4, 78.6, 88].map((x, i) => dia(x, 36.8, .72, i % 2 ? "#A8D8CE" : "#FFF6E6")).join("")}
            <path d="M29.4 45.6V70M38.8 45.6V52" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".55"/>`
        },
        eyes: {lx: 49.5, rx: 71.5, y: 55.4, r: 4.8, style: "sparkle", color: "#3A2010"},
        mouth: {x: 60.5, y: 63.4, w: 2.8, color: "#3A2010"},
        cheeks: {lx: 42.6, rx: 78.4, y: 63, w: 4, h: 2.4, color: "#FF8A7A"},
        anchors: {top: [60, 27, 1], neck: [60, 74, 1, 0, 60, 62], chest: [58, 88, 0.55], back: [90, 62, 0.8], hands: [60, 88, 0.8]},
        lines: {
          tap: ["The long one's the low note. That's all you need to know.", "Blow across the top, not into it.", "It takes two of us to play a whole scale.", "I got left in the rain once. Never again.", "Seven pipes. One of them's a bit flat.", "I'll play while you read.", "From the top?"],
          pet: ["Careful, that's my low D.", "You made it whistle."],
          hello: ["You're back. I'd just dried out in the sun.", "Hello! That was me you heard from the road."],
          morning: ["Morning. My cane's still cold, give it a minute.", "Good morning. The low notes wake up last."],
          night: ["One slow one and then bed.", "Goodnight. Hang me on the nail by the door."],
          focus: ["I'll keep it very low.", "No tune, just a bit of breath."],
          done: ["That's the end of the tune.", "Finished! They'd be clapping in the square."],
          task: ["That's one verse.", "Good. Next verse.", "Right on the note.", "Done. Breathe in."],
          break: ["Rest your lips. Well, your eyes.", "Break. Stand up and take a proper breath."]
        }
      },
      {
        id: "peru-viska", name: "Viska", kind: "Mountain Viscacha", pose: "sit", wearColor: "#D9783A",
        bio: "Not a rabbit, a cousin of the chinchilla. Sits on the same warm stone every day.",
        idle: ["earTwitch", "tailSwish", "headTilt"], cheer: "hop",
        neck: [60, 75],
        parts: {
          tail: {svg: `<path d="M82 100C100 104 112 92 107 78C103.5 68.5 91 70.5 92.4 79.6C93.4 86 101 86.4 101.6 81" fill="none" stroke="${INK}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/><path d="M82 100C100 104 112 92 107 78C103.5 68.5 91 70.5 92.4 79.6C93.4 86 101 86.4 101.6 81" fill="none" stroke="#A8794E" stroke-width="7.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M88 99.5C100 99.5 107 90 104.6 80" fill="none" stroke="#D4A777" stroke-width="2.4" stroke-linecap="round"/>`, pivot: [84, 99]},
          body: `${RG("peru-viska-b", [[0, "#DDCFBB"], [0.6, "#BDAA91"], [1, "#94806A"]], 0.45, 0.3, 0.8)}
            <path d="M60 62C81 62 89 78 89 92C89 105 79 110.5 60 110.5C41 110.5 31 105 31 92C31 78 39 62 60 62Z" fill="url(#peru-viska-b)" ${O}/>
            <path d="M60 74C71 74 76 84 76 93C76 102 70 107 60 107C50 107 44 102 44 93C44 84 49 74 60 74Z" fill="#FFF0D4"/>
            <path d="M51 82l2.6 3M58.6 80l1.4 3.4M67.6 82l-2 3M54 92l2 3M65 92l-1.6 3" stroke="#E4CCA4" stroke-width="1.8" stroke-linecap="round"/>
            <path d="M36 110.5Q31.4 110.5 31.4 106.6Q31.4 102 40 102Q52 102 53 110.5ZM84 110.5Q88.6 110.5 88.6 106.6Q88.6 102 80 102Q68 102 67 110.5Z" fill="#CDBCA4" ${O}/><path d="M36.4 106.4v3M41.4 106v3.4M83.6 106.4v3M78.6 106v3.4" stroke="${INK}" stroke-width="1.5" stroke-linecap="round" opacity=".6"/>`,
          armL: {svg: `<path d="M38 80Q33 90 43 95.4Q50 97.6 50.4 92.6Q46 90 47 82.6Z" fill="#BDAA91" ${O}/>`, pivot: [42, 82]},
          armR: {svg: `<path d="M82 80Q87 90 77 95.4Q70 97.6 69.6 92.6Q74 90 73 82.6Z" fill="#BDAA91" ${O}/>`, pivot: [78, 82]},
          earL: {svg: `<path d="M53 35C42 30 32 16 32 4.6C32.2 -1.4 38 -2 42 1.6C50 9 57 20 58.6 32Z" fill="#B7A58F" ${O}/><path d="M50 28C43 22 37 12.6 36.6 5.4C38 2.4 41 5 43.4 8C48 14 52 21 53.6 28Z" fill="#F4B4AC"/>`, pivot: [54, 31]},
          earR: {svg: `<path d="M67 35C78 30 88 16 88 4.6C87.8 -1.4 82 -2 78 1.6C70 9 63 20 61.4 32Z" fill="#B7A58F" ${O}/><path d="M70 28C77 22 83 12.6 83.4 5.4C82 2.4 79 5 76.6 8C72 14 68 21 66.4 28Z" fill="#F4B4AC"/>`, pivot: [66, 31]},
          head: `${RG("peru-viska-h", [[0, "#EADFCF"], [0.6, "#CBBAA3"], [1, "#A08D76"]], 0.42, 0.28, 0.8)}
            <path d="M60 28C74 28 83.4 35.6 86 46C91 50.6 92.6 58 89 64.6C84.6 72.6 73 76 60 76C47 76 35.4 72.6 31 64.6C27.4 58 29 50.6 34 46C36.6 35.6 46 28 60 28Z" fill="url(#peru-viska-h)" ${O}/>
            <path d="M52 31.4Q60 26.4 68 31.4Q66 39 60 41Q54 39 52 31.4Z" fill="#9C8870" opacity=".55"/>
            <path d="M60 56C68.6 56 75.4 60 75.4 65C75.4 70.4 68.6 73.4 60 73.4C51.4 73.4 44.6 70.4 44.6 65C44.6 60 51.4 56 60 56Z" fill="#FFF6E6"/>
            <path d="M44 63.6Q32 62 22.6 67.6M44 66.6Q34 67.6 25.6 75M76 63.6Q88 62 97.4 67.6M76 66.6Q86 67.6 94.4 75" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`,
          face: `<path d="M56.2 58.6Q60 56.4 63.8 58.6Q63 61.8 60 62.2Q57 61.8 56.2 58.6Z" fill="#E8788A" ${OW(1.4)}/><path d="M41 41.8Q45.6 37.6 51 38.2M79 41.8Q74.4 37.6 69 38.2" fill="none" stroke="#F6EEE0" stroke-width="3.2" stroke-linecap="round"/><path d="M42.4 50.4Q40.6 51.4 39.2 53.4M77.6 50.4Q79.4 51.4 80.8 53.4" fill="none" stroke="${INK}" stroke-width="1.7" stroke-linecap="round"/>`
        },
        eyes: {lx: 47.6, rx: 72.4, y: 50.4, r: 5, style: "sparkle", color: "#2A1C16"},
        mouth: {x: 60, y: 64.8, w: 2.4, style: "cat", color: "#3A2620"},
        cheeks: {lx: 38, rx: 82, y: 60, w: 4.4, h: 2.7, color: "#FF9A8E"},
        anchors: {top: [60, 29.8, 0.95, 0], neck: [60, 79.6, 1, 0, 50, 58], chest: [60, 90, 0.6], back: [86, 82, 0.85], hands: [60, 97, 0.9]},
        lines: {
          tap: ["I wasn't asleep. I was facing the sun.", "This stone's warm until about four.", "I'm not a rabbit, by the way.", "I can jump that gap. I just don't feel like it.", "There were tourists on my rock this morning.", "My tail curls up when I sit. I don't do it on purpose.", "You're still on that page? No rush."],
          pet: ["Behind the ears, please.", "You got the whiskers."],
          hello: ["Oh, you. There's room on the stone.", "Hello. You missed the sunny bit, but come up."],
          morning: ["Morning. I'm waiting for the sun to reach us.", "Morning. The rock's still freezing."],
          night: ["I've got a crack in the wall to sleep in. You?", "Goodnight. It's cold, take a blanket."],
          focus: ["I can sit still for hours.", "I'll watch the path. You read."],
          done: ["All of it? I only sat here.", "Done. Now you can lie on a rock."],
          task: ["One jump.", "That's done, then.", "Good. Next stone.", "Got across that one."],
          break: ["Find somewhere sunny.", "Stretch your back legs."]
        }
      }
    ]
  });
})();
