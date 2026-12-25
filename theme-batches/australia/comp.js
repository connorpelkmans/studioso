/* Study Companions, New Theme Ideas batch australia (Around the World) */
(() => {
  const {INK, O, OW, LG, RG} = COMP_KIT;
  const O2 = OW(2.2);

  COMP_DATA.push({
    theme: "australia",
    companions: [
      {
        id: "australia-gumbo", name: "Gumbo", kind: "Sleepy Koala", pose: "sit", wearColor: "#A9442A",
        bio: "Sleeps about twenty hours a day and is glad to spend the other four with you.",
        idle: ["earTwitch", "headTilt"], cheer: "wave",
        neck: [60, 74],
        parts: {
          body: `${RG("australia-gumbo-b", [[0, "#C9C3BB"], [0.6, "#A9A29B"], [1, "#7F7A78"]], 0.42, 0.3, 0.85)}
            <path d="M60 62C80 62 88.6 77 88.6 92C88.6 105 79 111 60 111C41 111 31.4 105 31.4 92C31.4 77 40 62 60 62Z" fill="url(#australia-gumbo-b)" ${O}/>
            <path d="M60 72C70 72 75.400 81 75.400 91C75.400 101 69.600 107 60 107C50.400 107 44.600 101 44.600 91C44.600 81 50 72 60 72Z" fill="#F4ECDD"/>
            <path d="M52 95l2.400 3.400M60 97.400l.6 3.600M67.600 95l-2 3.400" stroke="#D3C6B2" stroke-width="1.900" stroke-linecap="round"/>
            <path d="M33 104.600Q33 98.600 41 98.600Q51.600 98.600 52.600 111H37Q33 111 33 104.600ZM87 104.600Q87 98.600 79 98.600Q68.400 98.600 67.400 111H83Q87 111 87 104.600Z" fill="#B3ACA5" ${O}/><path d="M37.600 111v-3.400M42.400 111v-4M47.200 111v-3.400M72.800 111v-3.400M77.600 111v-4M82.400 111v-3.400" stroke="${INK}" stroke-width="1.900" stroke-linecap="round"/>`,
          armL: {svg: `<path d="M37.600 77Q28.600 84 28 94.600Q28.200 101 34.200 100.600Q39.600 99.800 40.400 93Q41.200 87 45 82.600Z" fill="#B3ACA5" ${O}/><path d="M30.600 100.400v-3.200M34.600 101v-3.600" stroke="${INK}" stroke-width="1.700" stroke-linecap="round"/>`, pivot: [41, 80]},
          armR: {svg: `<path d="M82.400 77Q91.400 84 92 94.600Q91.800 101 85.800 100.600Q80.400 99.800 79.600 93Q78.800 87 75 82.600Z" fill="#B3ACA5" ${O}/><path d="M89.400 100.400v-3.200M85.400 101v-3.600" stroke="${INK}" stroke-width="1.700" stroke-linecap="round"/>`, pivot: [79, 80]},
          earL: {svg: `<path d="M41.600 35.600C39.600 25 31.600 18.800 23.600 21C21.600 18.600 18.200 20.200 18.600 23.400C15.400 23.800 14.600 27.400 16.600 29.400C13.400 31.400 14 35.200 16.800 36.200C15 39.400 17 42.600 20.200 42.200C20.600 46 24.600 47.600 27.200 45.400C30 48.600 34.600 48.200 36.400 45.600Z" fill="#A9A29B" ${O}/><path d="M36.600 35C34 28.600 28.600 25.600 24 27.200C20.400 29.400 20 35.600 23.600 39.200C24.600 37.200 26.400 37 27.200 38.400C27.600 40.800 29 42 31.400 42C32 40.200 33.600 39.800 34.800 40.800Z" fill="#F4ECDD"/>`, pivot: [38, 38]},
          earR: {svg: `<path d="M78.400 35.600C80.400 25 88.400 18.800 96.400 21C98.400 18.600 101.800 20.200 101.400 23.400C104.600 23.800 105.400 27.400 103.400 29.400C106.600 31.400 106 35.200 103.200 36.200C105 39.400 103 42.600 99.800 42.200C99.400 46 95.400 47.600 92.800 45.400C90 48.600 85.400 48.200 83.600 45.600Z" fill="#A9A29B" ${O}/><path d="M83.400 35C86 28.600 91.400 25.600 96 27.200C99.600 29.400 100 35.600 96.400 39.200C95.400 37.200 93.600 37 92.800 38.400C92.400 40.800 91 42 88.600 42C88 40.200 86.400 39.800 85.200 40.800Z" fill="#F4ECDD"/>`, pivot: [82, 38]},
          head: `${RG("australia-gumbo-h", [[0, "#D6D0C8"], [0.6, "#B7B0A9"], [1, "#8E8886"]], 0.42, 0.28, 0.82)}
            <path d="M60 25.600C74.600 25.600 85.400 33.600 87.400 45C89.400 57 84.600 66 77.600 70C72.600 73 66.600 74 60 74C53.400 74 47.400 73 42.400 70C35.400 66 30.600 57 32.600 45C34.600 33.600 45.400 25.600 60 25.600Z" fill="url(#australia-gumbo-h)" ${O}/>
            <path d="M45.600 67.400C47.400 62 53 60.600 60 60.600C67 60.600 72.600 62 74.400 67.400C70.600 71 65.400 72.200 60 72.200C54.600 72.200 49.400 71 45.600 67.400Z" fill="#F4ECDD"/>
            <path d="M54.600 31q2 2.600 4.600.4M61.800 30q2.200 2.600 4.800.2" fill="none" stroke="#8E8886" stroke-width="1.800" stroke-linecap="round"/>`,
          face: `<path d="M60 41.600C65.400 41.600 67.400 46.600 67.200 53C67 59.400 64.400 62.400 60 62.400C55.600 62.400 53 59.400 52.800 53C52.600 46.600 54.600 41.600 60 41.600Z" fill="#3B3236" ${OW(1.8)}/><path d="M56.200 50Q56.400 45.600 59.200 44.800" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round" opacity=".55"/><path d="M57.600 59.200h.1M62.400 59.200h.1" stroke="#17100F" stroke-width="2" stroke-linecap="round"/>`
        },
        eyes: {lx: 44.6, rx: 75.4, y: 50, r: 4.2, style: "round", color: "#2A1C16"},
        mouth: {x: 60, y: 66.2, w: 3, color: "#3A2620"},
        cheeks: {lx: 40.6, rx: 79.4, y: 59.6, w: 4.2, h: 2.5, color: "#F2A08E"},
        anchors: {top: [60, 29.4, 1, 0], neck: [60, 76, 1, 0, 50, 56], chest: [60, 89, 0.62], back: [86, 82, 0.85], hands: [60, 98, 0.9]},
        lines: {
          tap: ["Mm? I'm up. I was up the whole time.", "I had gum leaves for breakfast. And lunch.", "You do the next one, I'll hold the branch.", "This is my third nap spot today.", "I don't rush. I haven't fallen off yet.", "Is it question four already? You're quick.", "It's cooler in the shade. Scoot over."],
          pet: ["Ears are good. Ears are very good.", "Keep that up and I'll nod off."],
          hello: ["Oh, you're here. I kept some shade for you.", "Hello. I only just woke up."],
          morning: ["Morning. The magpies started without us.", "Morning. I'll be awake in a minute."],
          night: ["This is when I'm meant to be awake. Your turn to sleep.", "Off to bed. I'll mind the tree."],
          focus: ["I'll sit here and not say anything.", "Quiet as a tree up here."],
          done: ["That's all of it? I'd clap, but I'm holding on.", "All done. Now we both get a nap."],
          task: ["One less thing.", "Checked off. Good on you.", "That one's done. Next branch.", "I saw that. Well done."],
          break: ["Have a drink. It's hot out there.", "Ten minutes. I'll use all of them."]
        }
      },
      {
        id: "australia-billie", name: "Billie", kind: "Baby Platypus", pose: "stand", wearColor: "#2B62AC",
        bio: "Lives in the creek bank below the house. Finds breakfast with her eyes shut.",
        idle: ["tailSwish", "waddle"], cheer: "hop",
        neck: [60, 75],
        parts: {
          tail: {svg: `<path d="M80 99C84 90 92 82.600 101 80.600C108.600 79.400 111.800 86 109.600 93C106.600 101.600 95.600 107.600 84 107.600Z" fill="#6E4A34" ${O}/><path d="M90.600 101.600L104.600 86M96.600 103L108 91.600M88 96L99 85" stroke="#4C3024" stroke-width="1.800" stroke-linecap="round"/>`, pivot: [84, 102]},
          body: `${RG("australia-billie-b", [[0, "#A97C58"], [0.6, "#85593C"], [1, "#5F3E2C"]], 0.42, 0.3, 0.85)}
            <path d="M60 62C78 62 86.600 76 86.600 90C86.600 103.600 77 109.400 60 109.400C43 109.400 33.400 103.600 33.400 90C33.400 76 42 62 60 62Z" fill="url(#australia-billie-b)" ${O}/>
            <path d="M60 73C69.400 73 74.600 82 74.600 91.400C74.600 101 69 106 60 106C51 106 45.400 101 45.400 91.400C45.400 82 50.600 73 60 73Z" fill="#E6C79C"/>
            <path d="M52.600 95l2 3.200M60 97.600l.4 3.200M67 95l-1.800 3.200" stroke="#C49E70" stroke-width="1.900" stroke-linecap="round"/>
            <path d="M31.600 114.600L34.600 108.400Q41 103.600 48.600 106.600L54 114.600L48.400 113.400L43.600 116L38 113.400ZM88.400 114.600L85.400 108.400Q79 103.600 71.400 106.600L66 114.600L71.600 113.400L76.400 116L82 113.400Z" fill="#5B4A48" ${O}/><path d="M38.600 109.400l-.8 3M44 108.800l-.4 5M81.400 109.400l.8 3M76 108.800l.4 5" stroke="#8C7770" stroke-width="1.700" stroke-linecap="round"/>`,
          armL: {svg: `<path d="M38 80C31.600 82.600 26 88 23.600 94.600L28.400 95L29.600 99.600L34 97.600L37.600 100.400C41.600 95.600 44.600 90 45 84.600Z" fill="#85593C" ${O}/><path d="M29.400 93.600l3.600-4M35 95l2.600-4.600" stroke="#4C3024" stroke-width="1.700" stroke-linecap="round"/>`, pivot: [42, 82]},
          armR: {svg: `<path d="M82 80C88.400 82.600 94 88 96.400 94.600L91.600 95L90.400 99.600L86 97.600L82.400 100.400C78.400 95.600 75.400 90 75 84.600Z" fill="#85593C" ${O}/><path d="M90.600 93.600l-3.600-4M85 95l-2.600-4.600" stroke="#4C3024" stroke-width="1.700" stroke-linecap="round"/>`, pivot: [78, 82]},
          head: `${RG("australia-billie-h", [[0, "#B88A64"], [0.6, "#8F6244"], [1, "#664330"]], 0.42, 0.28, 0.82)}
            <path d="M60 23.600C75 23.600 85.400 34 86 47.600C86.400 62 75.600 71.600 60 71.600C44.400 71.600 33.600 62 34 47.600C34.600 34 45 23.600 60 23.600Z" fill="url(#australia-billie-h)" ${O}/>
            <path d="M43.400 33.600Q48.400 28.400 55 27.400" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" opacity=".28"/>
            <path d="M39.600 36.400C43 33.400 47.400 33.600 49.600 36C47.600 38.600 42.400 39.600 39.600 36.400ZM80.400 36.400C77 33.400 72.600 33.600 70.400 36C72.400 38.600 77.600 39.600 80.400 36.400Z" fill="#E6C79C"/>`,
          face: `<path d="M60 50.600C70 49.400 80.600 52 83.600 57.200C86.600 63 78 68.600 60 68.600C42 68.600 33.400 63 36.400 57.200C39.400 52 50 49.400 60 50.600Z" fill="#46545F" ${O}/><path d="M60 52.800C69 51.800 78 53.800 80.600 57.200C76 61.400 68.600 62.200 60 62.200C51.400 62.200 44 61.400 39.400 57.200C42 53.800 51 51.800 60 52.800Z" fill="#6F808B"/><path d="M55.400 54.800h.1M64.600 54.800h.1" stroke="${INK}" stroke-width="2.600" stroke-linecap="round"/>`
        },
        eyes: {lx: 48.4, rx: 71.6, y: 43.6, r: 4.2, style: "round", color: "#22140F"},
        mouth: {x: 60, y: 63.4, w: 3.2, color: "#1C2830"},
        cheeks: {lx: 41, rx: 79, y: 49, w: 3.6, h: 2.1, color: "#E58A74"},
        anchors: {top: [60, 25.2, 0.88, 0], neck: [60, 77, 1, 0, 48, 52], chest: [60, 91, 0.6], back: [84, 84, 0.85], hands: [60, 98, 0.9]},
        lines: {
          tap: ["I found eleven yabbies this morning. Eleven!", "I'm not a duck. People keep asking.", "Do you want to see my tail? It's flat.", "I shut my eyes to dive. I still find things.", "My burrow goes four meters into the bank.", "Read that one again, I had water in my ears.", "I left bubbles so you'd know where I was."],
          pet: ["Careful, I'm still a bit wet.", "That's my bill. It tickles."],
          hello: ["You came back! I came up to look.", "Hi! Mind the puddle, that's from me."],
          morning: ["Morning! The creek's cold. I've been in twice.", "Good morning. There's mist on the water."],
          night: ["I go out at night. You should go in.", "Goodnight. I'll be down by the reeds."],
          focus: ["I can hold my breath for two minutes. Go.", "I'll paddle about quietly."],
          done: ["You did the whole thing! I'm going to splash.", "Finished! I'm telling the frogs."],
          task: ["Got one!", "That's in the bag.", "Done! Same again?", "Another one up to the surface."],
          break: ["Come and put your feet in.", "Break time. I'm going for a swim."]
        }
      },
      {
        id: "australia-lammie", name: "Lammie", kind: "Lamington", pose: "stand", wearColor: "#C24A5A",
        bio: "Baked on a Saturday for the school fair and never got sold. Fine with that.",
        idle: ["bounce", "headTilt"], cheer: "bounce",
        parts: {
          armL: {svg: `<path d="M33.600 77Q23.600 79 21.600 87Q21.400 92.600 26.800 92.400Q31.600 91.600 36 85.600Z" fill="#6B4030" ${O}/>`, pivot: [34, 81]},
          armR: {svg: `<path d="M90.400 73Q100.400 74.600 102.600 82.600Q103 88.200 97.600 88.200Q92.600 87.600 88 81.600Z" fill="#54301F" ${O}/>`, pivot: [90, 77]},
          body: `${LG("australia-lammie-f", [[0, "#7E4C36"], [1, "#5F3826"]])}
            <path d="M43 98v8.600q-8 .4-8 5.600h15.600V98ZM69 98v14.200h15.600q0-5.200-8-5.600V98Z" fill="#4A2A1C" ${O}/>
            <path d="M81.600 36.600L93.600 26.400Q95.400 27 95.400 29.600V86.600Q95.400 88.600 94 90L82.400 101Z" fill="#4C2A1B" ${O}/>
            <path d="M30.600 36.800L43.200 26.200Q44.400 25.200 46.400 25.200H92Q94.600 25.400 93.600 27L82.600 37.400Z" fill="#94604A" ${O}/>
            <path d="M34.600 35.800H79.600Q83.200 35.800 83.200 39.600V97.400Q83.200 101.400 79.400 101.400H33.600Q29.600 101.400 29.600 97.400V40Q29.600 35.800 34.600 35.800Z" fill="url(#australia-lammie-f)" ${O}/>
            <path d="M30.800 84.400Q44 82.800 56 84.600T82 84V90.800Q70 92.600 56 91.200T30.800 91.600Z" fill="#FBF0DC"/><path d="M30.800 91Q46 89.400 58 91.200T82 90.600V94.200Q70 96 56 94.600T30.800 95Z" fill="#C23A4A"/><path d="M83.600 83.600L94.200 73.600V79.600L83.600 90Z" fill="#E3D2B6"/><path d="M83.600 90L94.200 79.600V83L83.600 93.600Z" fill="#942A38"/>
            <path d="M34 42.600l3.600 1.400M43.600 40l1 3.600M52.600 41.800l4-1.200M65 40.400l2.400 2.800M75.600 41.600l3.800-.8M33.800 53.600l1-3.600M78.400 50.600l1.800 3.200M33 66l3.600.8M35 77.600l2.800-2.400M44 79.600l3.600.6M54.600 77.800l2.400 2M66 80l3.200-1.800M76.600 77.200l3 1.600M78.800 66.200l1.400-3.400M36 98.400l3.400-.8M50 97.600l3.600 1M64 98.600l3.400-1M75 97.400l3.400 1" stroke="#FBF0DC" stroke-width="2.200" stroke-linecap="round"/>
            <path d="M46 30.600l3.600-1.200M58 28.200l3.400 1.200M69.600 30.800l3.400-1.400M82.600 28.400l2.600 1.400M52 33.600l3 .4M75.600 33.800l3-1.200M87 41.600l2.600-3M90.800 51.600l.4-3.600M86.200 58.600l3 .8M91 66l-2.400 2" stroke="#FBF0DC" stroke-width="2" stroke-linecap="round"/>`
        },
        eyes: {lx: 45.4, rx: 67.8, y: 50.4, r: 4.6, style: "round", color: "#1C0F0A"},
        mouth: {x: 56.6, y: 64.4, w: 3.2, color: "#1C0F0A"},
        cheeks: {lx: 39.6, rx: 73.6, y: 59.4, w: 4, h: 2.4, color: "#E58A74"},
        anchors: {top: [62, 30, 1, 0], neck: [57, 74, 1, 0, 54, 54], chest: [57, 87, 0.6], back: [90, 70, 0.8], hands: [57, 90, 0.85]},
        lines: {
          tap: ["Mind the coconut. It gets everywhere.", "I'm sponge all the way through, except the jam and cream.", "Someone cut me square. Nearly.", "The tin I came in had a picture of a horse on it.", "I was two dollars. Three for five.", "Don't lean on me, I'm soft in the middle.", "I've been on this plate since Saturday."],
          pet: ["That's chocolate on your hand now.", "Oh. I lost a bit of coconut there."],
          hello: ["There you are. I saved you a plate.", "Hello! Come in, the kettle's on."],
          morning: ["Morning. Cake for breakfast is allowed today.", "Good morning. I sat out overnight. I'm fine."],
          night: ["Put a dish towel over me, will you?", "Goodnight. Mind the ants."],
          focus: ["I'll stay on the plate. You get on with it.", "No crumbs from me."],
          done: ["That's a full tray. Good work.", "Done! Now you can have morning tea."],
          task: ["One more off the tray.", "Neat edges on that one.", "That'll do nicely.", "Done. Next slice."],
          break: ["Cup of tea?", "Break. Not that kind, I crumble."]
        }
      }
    ]
  });
})();
