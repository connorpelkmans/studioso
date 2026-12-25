/* Study Companions, batch uk (Around the World) */
(() => {
  const {INK, O, OW, LG, RG} = COMP_KIT;
  const C = {
    // the colour each one's accessories start in
    wearCorgi: "#335968", wearCalf: "#2F7F78", wearPot: "#C8352B",
    // Crumpet
    cgHi: "#F7B76C", cgTop: "#F2A95C", cg: "#EA9A4A", cgEar: "#E08A3E", cgDk: "#D27C34", cgLow: "#D37B32", cgGl: "#FFDCA8", cgGl2: "#FFD9A4", cgPale: "#FFF3DE", cgFold: "#E3CBA4", cgEarIn: "#F6B9A2", cgToe: "#B0723A", cgEye: "#2A1C1A", cgBlush: "#FF9A94", nose: "#2B2233", white: "#fff",
    // Hamish
    hcHi: "#D9793E", hcTuft: "#D9753A", hcFringe: "#E48A4A", hcStrand: "#E08A4A", hcTop: "#C4632F", hc: "#C2622F", hcLeg: "#B4562A", hcTail: "#9C4824", hcDk: "#9A4824", hcLow: "#8E3F1F", hcEarIn: "#EFB49C", hcMuzzle: "#F2C4A6", hcNostril: "#7A3E30", hcMouth: "#6A3028", hcHoof: "#4A2C28", hcEye: "#2A1614", hcBlush: "#FF9A84", hornHi: "#FFF2D8", horn: "#E9CFA0", hornDk: "#B98F62",
    // Betty
    btFaceHi: "#F2B58A", btFace: "#DD8F62", btFaceDk: "#B5653F", btGl: "#D99A6A", btGl2: "#C98452", btFoot: "#9A4F2E", btGlazeHi: "#8E4A2A", btGlaze: "#6A321E", btGlazeDk: "#532517", btLid: "#7A3E24", btSpout: "#8A4526", btSpoutDk: "#5A2A1A", btHandle: "#6E3520", btMouth: "#4A2018", btEye: "#2B1712", btBlush: "#F2705C"
  };
  const O2 = OW(2.2);
  const both = (fn) => fn(1) + `<g transform="translate(120 0) scale(-1 1)">${fn(-1)}</g>`;

  COMP_DATA.push({
    theme: "uk",
    companions: [
      {
        id: "uk-crumpet", name: "Crumpet", kind: "Corgi Pup", pose: "stand", wearColor: C.wearCorgi, scarfOverArms: true,
        bio: "A corgi who has walked the same high street every morning of her life and still finds it exciting.",
        idle: ["earTwitch", "headTilt", "tailSwish"], cheer: "hop",
        neck: [60, 74],
        parts: {
          tail: {svg: `<path d="M84 82C88 74 96 71 101 74C104 76 103 80 100 81.4C102 85 99 88.6 95 88C93 91 88 92 85 90Z" fill="${C.cgEar}" ${O}/><path d="M94.6 76.4C97 75 99.8 75.4 100.4 77Q99.6 78.6 97.4 79.2" fill="none" stroke="${C.cgPale}" stroke-width="2.2" stroke-linecap="round"/>`, pivot: [86, 88]},
          feet: `<path d="M25.8 103.6Q25.8 98.6 32 98.6H39V109.6H30Q25.8 109.6 25.8 105.6ZM94.2 103.6Q94.2 98.6 88 98.6H81V109.6H90Q94.2 109.6 94.2 105.6Z" fill="${C.cgPale}" ${O}/>`,
          body: `${LG("uk-crumpet-b", [[0, C.cgTop], [1, C.cgLow]])}
            <path d="M60 66C80 66 92.6 76 93.4 90C94 101 84 106.6 60 106.6C36 106.6 26 101 26.6 90C27.4 76 40 66 60 66Z" fill="url(#uk-crumpet-b)" ${O}/>
            <path d="M60 68C71 68 78.6 78 79 89L76 93L77 98L71 100.4L68.6 105.2H51.4L49 100.4L43 98L44 93L41 89C41.4 78 49 68 60 68Z" fill="${C.cgPale}"/>
            <path d="M50 92.6L53.4 97M70 92.6L66.6 97M60 96.4V101" fill="none" stroke="${C.cgFold}" stroke-width="2" stroke-linecap="round"/>
            <path d="M31 89Q32 83 36.4 79.4" fill="none" stroke="${C.cgGl2}" stroke-width="2.6" stroke-linecap="round"/>`,
          armL: {svg: `<path d="M41.4 96Q41.4 91 47 91Q52.6 91 52.6 96V105.4Q52.6 110.4 47 110.4Q41.4 110.4 41.4 105.4Z" fill="${C.cgPale}" ${O}/><path d="M45.2 109v-2.4M48.8 109v-2.4" stroke="${C.cgToe}" stroke-width="1.3" stroke-linecap="round"/>`, pivot: [47, 93]},
          armR: {svg: `<path d="M67.4 96Q67.4 91 73 91Q78.6 91 78.6 96V105.4Q78.6 110.4 73 110.4Q67.4 110.4 67.4 105.4Z" fill="${C.cgPale}" ${O}/><path d="M71.2 109v-2.4M74.8 109v-2.4" stroke="${C.cgToe}" stroke-width="1.3" stroke-linecap="round"/>`, pivot: [73, 93]},
          earL: {svg: `<path d="M33.6 48C26 37 23 22 26.4 10.6C27.6 6.8 31.4 5.8 34.8 8.4C45.4 16.4 53.4 26 56 37.6Z" fill="${C.cgEar}" ${O}/><path d="M37 42.4C31.4 34 29.2 23.6 30.8 14.8C38.8 21 45.6 28 48.8 36Z" fill="${C.cgEarIn}"/><path d="M44.6 38.6L41.4 30.4M41 40.4L36.8 32.4" stroke="${C.cgPale}" stroke-width="1.8" stroke-linecap="round"/>`, pivot: [45, 43]},
          earR: {svg: `<path d="M86.4 48C94 37 97 22 93.6 10.6C92.4 6.8 88.6 5.8 85.2 8.4C74.6 16.4 66.6 26 64 37.6Z" fill="${C.cgEar}" ${O}/><path d="M83 42.4C88.6 34 90.8 23.6 89.2 14.8C81.2 21 74.4 28 71.2 36Z" fill="${C.cgEarIn}"/><path d="M75.4 38.6L78.6 30.4M79 40.4L83.2 32.4" stroke="${C.cgPale}" stroke-width="1.8" stroke-linecap="round"/>`, pivot: [75, 43]},
          head: `${RG("uk-crumpet-h", [[0, C.cgHi], [0.7, C.cg], [1, C.cgDk]], 0.42, 0.3, 0.8)}
            <path d="M60 31.4C73.6 31.4 83.4 37 87.6 47L92.4 55.4L89.4 58.6L90.6 63.6L85.4 65.8C79.6 74.6 71 78.8 60 78.8C49 78.8 40.4 74.6 34.6 65.8L29.4 63.6L30.6 58.6L27.6 55.4L32.4 47C36.6 37 46.4 31.4 60 31.4Z" fill="url(#uk-crumpet-h)" ${O}/>
            <path d="M57.4 32.8H62.6C62.4 41 63.4 48.4 68.6 53.4C74 57.6 81.6 57.4 86.6 61.6L84.4 65C78.8 73.4 70.6 77.3 60 77.3C49.4 77.3 41.2 73.4 35.6 65L33.4 61.6C38.4 57.4 46 57.6 51.4 53.4C56.6 48.4 57.6 41 57.4 32.8Z" fill="${C.cgPale}"/>
            <path d="M38.6 44.4Q42 38.8 48.4 36.2" fill="none" stroke="${C.cgGl}" stroke-width="2.6" stroke-linecap="round"/>`,
          face: `<path d="M55.4 60.4Q60 58 64.6 60.4Q64.2 64.4 60 65.6Q55.8 64.4 55.4 60.4Z" fill="${C.nose}"/><ellipse cx="58.4" cy="60.9" rx="1.5" ry=".8" fill="${C.white}" opacity=".75"/>`
        },
        eyes: {lx: 46.4, rx: 73.6, y: 53, r: 4.8, style: "sparkle", color: C.cgEye},
        mouth: {x: 60, y: 68.4, w: 3.4, color: C.nose, style: "cat"},
        cheeks: {lx: 39.6, rx: 80.4, y: 62.6, w: 4.2, h: 2.5, color: C.cgBlush},
        anchors: {top: [60, 31.4, 0.95, 0], neck: [60, 81.6, 1, 0, 60, 74], chest: [60, 88, 0.5], back: [86, 88, 0.8], hands: [60, 100, 0.84]},
        lines: {
          tap: ["I've done the whole high street twice this morning.", "The butcher waved. Good sign for your homework.", "Short legs, same number of steps. You'll get there.", "It might rain. We'll be inside with the books anyway.", "I can smell toast. Is that you or next door?", "Read me the next bit. I'm listening, look at the ears.", "The number 12 went past. Right on time for once.", "If you get stuck, walk round the block. It works for me."],
          pet: ["Oh, that's the spot. Bit to the left.", "You've got crumbs on your hand. Not anymore."],
          hello: ["There you are! I heard the gate.", "You're back. I kept your chair warm."],
          morning: ["Morning! Pavement's wet, sky's clearing.", "Up already? Me too. Let's have a look at today."],
          night: ["Street lamps are on. Nearly bedtime.", "One more page, then blankets."],
          focus: ["I'll sit by the door. Nobody's coming in.", "Head down, ears up."],
          done: ["That was a proper long one. Well done, you.", "Finished! Can I run in a circle now?"],
          task: ["That's one done!", "Tick it off. Good.", "Another one! I did a little spin.", "Lovely. What's next?"],
          break: ["Walk time. Even just to the kettle.", "Have a stretch. Front legs first."]
        }
      },
      {
        id: "uk-hamish", name: "Hamish", kind: "Highland Cow", pose: "stand", wearColor: C.wearCalf, scarfOverArms: true,
        bio: "A Highland cow with a great deal of hair, who has never once been cold.",
        idle: ["earTwitch", "tailSwish", "headTilt"], cheer: "bounce",
        neck: [60, 76],
        parts: {
          tail: {svg: `<path d="M84 86Q97 84 98 96" fill="none" stroke="${INK}" stroke-width="7.4" stroke-linecap="round"/><path d="M84 86Q97 84 98 96" fill="none" stroke="${C.hcTail}" stroke-width="2.8" stroke-linecap="round"/><path d="M95 94L100.6 93.6L103.4 101L101 106.4L98.4 103.4L95.4 107L93.4 101Z" fill="${C.hcTuft}" ${O2}/>`, pivot: [85, 87]},
          earL: {svg: `<path d="M41 47C31 42.6 19.6 45.6 10.4 54.6L15.4 55.6L12.6 60.4L18.8 60.2L18.4 65L24.2 63C31 62.4 37 60 41 56.6Z" fill="${C.hcLeg}" ${O}/><path d="M36.6 49.8C30.6 48 24.8 49.4 20.4 53.4C26 56.4 32.4 56.6 37 54.8Z" fill="${C.hcEarIn}"/>`, pivot: [40, 51]},
          earR: {svg: `<path d="M79 47C89 42.6 100.4 45.6 109.6 54.6L104.6 55.6L107.4 60.4L101.2 60.2L101.6 65L95.8 63C89 62.4 83 60 79 56.6Z" fill="${C.hcLeg}" ${O}/><path d="M83.4 49.8C89.4 48 95.2 49.4 99.6 53.4C94 56.4 87.6 56.6 83 54.8Z" fill="${C.hcEarIn}"/>`, pivot: [80, 51]},
          body: `${LG("uk-hamish-b", [[0, C.hcTop], [1, C.hcLow]])}
            <path d="M60 68C80 68 88 78 88.4 90L92 100.4L86.6 99.8L87 106L80.4 103.4L77.4 108.4L71 104.6L65.6 108.8L60 105L54.4 108.8L49 104.6L42.6 108.4L39.6 103.4L33 106L33.4 99.8L28 100.4L31.6 90C32 78 40 68 60 68Z" fill="url(#uk-hamish-b)" ${O}/>
            <path d="M38 84L35.4 93M82 84L84.6 93M60 88V98M53.6 85.4L52 94M66.4 85.4L68 94" fill="none" stroke="${C.hcStrand}" stroke-width="2.2" stroke-linecap="round"/>`,
          armL: {svg: `<path d="M40 93.4L51.4 93.4L52.4 104V107.4Q52.4 110.6 49 110.6H42.6Q39.2 110.6 39.2 107.4V104Z" fill="${C.hcLeg}" ${O}/><path d="M39.4 105.4H52.2V107.4Q52.2 110.4 49 110.4H42.6Q39.4 110.4 39.4 107.4Z" fill="${C.hcHoof}"/><path d="M45.8 106.6V110M38.6 104.6L41.8 101.4L44.4 104.8L47.2 101.6L50 104.6L53 102.6" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`, pivot: [46, 94]},
          armR: {svg: `<path d="M68.6 93.4L80 93.4L80.8 104V107.4Q80.8 110.6 77.4 110.6H71Q67.6 110.6 67.6 107.4V104Z" fill="${C.hcLeg}" ${O}/><path d="M67.8 105.4H80.6V107.4Q80.6 110.4 77.4 110.4H71Q67.8 110.4 67.8 107.4Z" fill="${C.hcHoof}"/><path d="M74.2 106.6V110M67 104.6L70.2 101.4L72.8 104.8L75.6 101.6L78.4 104.6L81.4 102.6" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`, pivot: [74, 94]},
          head: `${RG("uk-hamish-h", [[0, C.hcHi], [0.65, C.hc], [1, C.hcDk]], 0.42, 0.3, 0.8)}${LG("uk-hamish-n", [[0, C.hornHi], [0.62, C.horn], [1, C.hornDk]], 1, 0, 0, 0)}
            ${both(() => `<path d="M43 46.4C30 48.4 17 43.4 12 28.6C11.2 25.4 14.6 23.8 16.6 26.4C22 34 31 36.6 43 35.4Z" fill="url(#uk-hamish-n)" ${O}/>`)}
            <path d="M60 31C76 31 86 40 86 53.4C86 60.4 83.6 64.4 81 68.4C77 76.4 70 80.6 60 80.6C50 80.6 43 76.4 39 68.4C36.4 64.4 34 60.4 34 53.4C34 40 44 31 60 31Z" fill="url(#uk-hamish-h)" ${O}/>
            <path d="M60 60.4C71.6 60.4 78.6 63.8 78.6 69.4C78.6 76 70.6 79.2 60 79.2C49.4 79.2 41.4 76 41.4 69.4C41.4 63.8 48.4 60.4 60 60.4Z" fill="${C.hcMuzzle}" ${O2}/>
            <path d="M60.6 28.8C76 28.6 87.4 37.6 84.8 57Q81.6 54.6 81 49.4Q80 51.8 77.6 52.6Q77.4 48 75 44.6Q74 46.8 71.6 47.4Q70.6 43 67.6 40.4Q67.2 43 65.2 44.2Q63 40.4 60 38.2Q57.8 41.4 55 43.4Q53.6 42.4 53 40.2Q49.6 43.2 48.6 47.6Q46 47 45.2 44.8Q42.6 48.2 42.2 53Q39.8 52 39 49.8Q38.2 54.8 35 57C32.6 37.6 44.4 29 60.6 28.8Z" fill="${C.hcFringe}" ${OW(2.4)}/>
            <path d="M58.8 31.4Q52.8 33 49.6 38.6M62 31.4Q68 33 71.4 38.8M50.4 32.6Q43 36.6 40.4 44.4M70.4 32.6Q77.4 36.8 79.8 44.6" fill="none" stroke="${C.hcLeg}" stroke-width="1.8" stroke-linecap="round"/>`,
          face: `<path d="M52.6 65.4q2.2 -1.4 3 1.2M67.4 65.4q-2.2 -1.4 -3 1.2" fill="none" stroke="${C.hcNostril}" stroke-width="2.6" stroke-linecap="round"/>`
        },
        eyes: {lx: 46.6, rx: 73.4, y: 54.6, r: 4.7, style: "sparkle", color: C.hcEye},
        mouth: {x: 60, y: 71.4, w: 3.4, color: C.hcMouth},
        cheeks: {lx: 39.8, rx: 80.2, y: 61, w: 3.6, h: 2.3, color: C.hcBlush},
        anchors: {top: [60, 30.4, 1, 0], neck: [60, 83.6, 1, 0, 56, 68], chest: [60, 90, 0.5], back: [86, 90, 0.8], hands: [60, 101, 0.84]},
        lines: {
          tap: ["Can you see my eyes? Good. I can see your notes.", "It's only a wee bit of rain. Carry on.", "I ate a thistle by mistake. Learn from me.", "There's a view from up here. Finish this and look out the window.", "Steady walking gets you up any hill I know.", "I stood in a loch today. Very calming.", "What's this word? Read it out, I like the sound of it.", "The sheep say hello. All of them."],
          pet: ["Mind the horns. Aye, just there.", "You'll need a comb for that bit."],
          hello: ["Oh, it's you! Come in out of the wind.", "Hello again. I saved you the dry end of the field."],
          morning: ["Morning. There's mist on the hill and porridge on the stove.", "Up with the sheep, I see."],
          night: ["It's dark by teatime up here. Go to bed.", "The hills will still be there tomorrow. So will the homework."],
          focus: ["I'll stand here and chew. You read.", "Quiet as a glen."],
          done: ["That's you at the top! Sit down a minute.", "Grand work. I shook my hair about for you."],
          task: ["Aye, that's done.", "One less to carry.", "Good. On to the next gate.", "Done! I mooed a bit."],
          break: ["Get some air. It's free.", "Have a biscuit. Have two."]
        }
      },
      {
        id: "uk-betty", name: "Betty", kind: "Brown Teapot", pose: "stand", wearColor: C.wearPot, hatTop: true,
        bio: "A brown teapot who lives on the kitchen windowsill. There's a chip in her spout and she's proud of it.",
        idle: ["topBob", "sway", "waddle"], cheer: "bounce",
        parts: {
          feet: `<ellipse cx="46" cy="108" rx="8" ry="4.2" fill="${C.btFoot}" ${O}/><ellipse cx="74" cy="108" rx="8" ry="4.2" fill="${C.btFoot}" ${O}/>`,
          back: `${LG("uk-betty-s", [[0, C.btSpout], [1, C.btSpoutDk]])}<path d="M33 60Q11 55 11.6 75Q12.4 92 34 91" fill="none" stroke="${INK}" stroke-width="10.6" stroke-linecap="round"/><path d="M33 60Q11 55 11.6 75Q12.4 92 34 91" fill="none" stroke="${C.btHandle}" stroke-width="5" stroke-linecap="round"/><path d="M14.8 68Q16.6 61.4 24 61" fill="none" stroke="${C.btGl2}" stroke-width="1.8" stroke-linecap="round"/>
            <path d="M84 92Q100 88 102 66L101.4 56.6L105 57.6L106.6 54.6L112.6 57.4Q113.4 60 111.6 64Q111 90 88 99Z" fill="url(#uk-betty-s)" ${O}/><path d="M106.6 66Q105 80 97 87" fill="none" stroke="${C.btGl2}" stroke-width="2" stroke-linecap="round"/>`,
          body: `${RG("uk-betty-b", [[0, C.btFaceHi], [0.6, C.btFace], [1, C.btFaceDk]], 0.42, 0.42, 0.7)}${LG("uk-betty-g", [[0, C.btGlazeHi], [0.6, C.btGlaze], [1, C.btGlazeDk]])}
            <path d="M60 43C82 43 93 58 93 76C93 95 80 106 60 106C40 106 27 95 27 76C27 58 38 43 60 43Z" fill="url(#uk-betty-b)" ${O}/>
            <defs><clipPath id="uk-betty-c"><path d="M60 43C82 43 93 58 93 76C93 95 80 106 60 106C40 106 27 95 27 76C27 58 38 43 60 43Z"/></clipPath></defs>
            <g clip-path="url(#uk-betty-c)"><path d="M22 40H98V76C96 80 92.6 80 92 75C91.4 69 88.6 65.6 86.4 67.2C83.6 69.2 83 62.6 80 60C76.6 57.2 74.6 62 71.4 59C68 55.8 64 55.6 61 57C57 59 55 55.4 51 56.4C46.6 57.6 46 64 42.4 63.4C39 62.8 37.4 66 36.6 72C35.8 78 31.6 78.4 31 72.4C30.6 69 28 68.4 26 71Z" fill="url(#uk-betty-g)"/>
            <path d="M34 98Q60 111 86 98V110H34Z" fill="${C.btFaceDk}" opacity=".55"/><path d="M38.6 58.6Q41.6 53.4 46 51.2" fill="none" stroke="${C.btGl}" stroke-width="3.4" stroke-linecap="round"/><path d="M35.2 64.6L35.9 62.8" stroke="${C.btGl}" stroke-width="3.2" stroke-linecap="round"/></g>
            <path d="M60 43C82 43 93 58 93 76C93 95 80 106 60 106C40 106 27 95 27 76C27 58 38 43 60 43Z" fill="none" ${O}/>
            <path d="M39 46.4Q39 41.4 44 40Q60 34.6 76 40Q81 41.4 81 46.4Q60 52.4 39 46.4Z" fill="${C.btLid}" ${O}/><path d="M46.4 42.4Q52 40.2 58 39.8" fill="none" stroke="${C.btGl}" stroke-width="2.2" stroke-linecap="round"/>`,
          top: {svg: `<path d="M56.6 37.6Q56 33.4 53.6 31.4Q54 25.6 60 25.6Q66 25.6 66.4 31.4Q64 33.4 63.4 37.6Z" fill="${C.btLid}" ${O}/><path d="M57.4 29.6Q58.6 28.2 60.6 28.4" fill="none" stroke="${C.btGl}" stroke-width="1.8" stroke-linecap="round"/>`, pivot: [60, 38]}
        },
        eyes: {lx: 49, rx: 71, y: 69.6, r: 4.8, style: "sparkle", color: C.btEye},
        mouth: {x: 60, y: 78.4, w: 3.4, color: C.btMouth},
        cheeks: {lx: 40.6, rx: 79.4, y: 77.2, w: 4.2, h: 2.5, color: C.btBlush},
        anchors: {top: [60, 38.6, 0.92, 0], neck: [60, 89.6, 0.95, 0, 61, 66], chest: [72, 93.4, 0.52], back: [30, 80, 0.75], hands: [60, 100, 0.84]},
        lines: {
          tap: ["I hold six cups. Ask anyone.", "Give it four minutes. Tea, that is. Homework takes longer.", "The chip in my spout is from 1974. Long story.", "Milk first or last? I've heard every argument.", "You read, I'll keep warm.", "There's one scone left and it has your name on it.", "I've sat on this windowsill through a lot of rain.", "You've gone cold on that page. Start it again from the top."],
          pet: ["Careful, I'm hot on that side.", "That's nice. Nobody pats a teapot."],
          hello: ["Sit down, love. Kettle's just boiled.", "Hello! I've put the good cups out."],
          morning: ["Good morning. First pot of the day is always the best.", "Morning. Toast is on its way."],
          night: ["Last orders, I think. Off you go to bed.", "Rinse your cup and get some sleep."],
          focus: ["I'll brew. You work.", "Lid on. Not a word from me."],
          done: ["All done! That calls for the cake stand.", "Well, look at you. Finished before I went cold."],
          task: ["That's that one poured.", "Done, and not a drop spilled.", "Good. Next cup, please.", "Nicely done, dear."],
          break: ["Tea break. It's practically the law.", "Get up and put the kettle on."]
        }
      }
    ]
  });
})();
