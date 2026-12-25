/* Study Companions, New Theme Ideas batch aviation (Study Fields) */
(() => {
  const {INK, O, OW, LG, RG} = COMP_KIT;
  const shine = (x, y, rx, ry, a, o = .75) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${a} ${x} ${y})" fill="#fff" opacity="${o}"/>`;
  const flip = s => `<g transform="translate(120 0) scale(-1 1)">${s}</g>`;

  /* Barnaby: a biplane sitting up on its tail like a dog, nose and propeller on top; two pairs of wings below the neck, wheels in front */
  const bWing = (y, c) => `<path d="M44 ${y}L13.4 ${y - 13}Q7.4 ${y - 14.6} 5.8 ${y - 8.6}Q4.8 ${y - 3} 10.4 ${y - 1}L44 ${y + 10}Z" fill="${c}" ${O}/>`, bBand = y => `<path d="M16.6 ${y - 10}L13.6 ${y - 1.6}M22.4 ${y - 7.6}L19.6 ${y + .4}" stroke="#2F6DB8" stroke-width="3"/>`,
    bStrut = `<path d="M15 74.6L14.4 86M29 79V91" stroke="${INK}" stroke-width="3.8"/><path d="M15 74.6L14.4 86M29 79V91" stroke="#C48A54" stroke-width="1.5"/>`;
  /* Swoop: a barn swallow's long wing, resting against the side */
  const sWing = `<path d="M37 66C27 68 20 80 17 100C27 98 38 92 42 80Z" fill="url(#aviation-swoop-w)" ${O}/><path d="M22.4 93Q28 84 36 79M25 85.6Q30 79 37 74.6" fill="none" stroke="#7FA2E8" stroke-width="1.8" stroke-linecap="round" opacity=".7"/>`;

  COMP_DATA.push({
    theme: "aviation",
    companions: [
      {
        id: "aviation-barnaby", name: "Barnaby", kind: "Little Biplane", pose: "sit", wearColor: "#2C5FA8", hatTop: true, scarfOverArms: true,
        bio: "A small orange biplane who sits up on his tail when he's waiting. He's never missed a runway, though a few landings had two parts.",
        idle: ["topBob", "wingFlutter", "headTilt"], cheer: "hop",
        neck: [60, 78],
        parts: {
          back: {svg: `<path d="M46 102L27 107.4Q21.6 109.4 22.4 113.6Q23.4 117.6 28.4 117.6H91.6Q96.6 117.6 97.6 113.6Q98.4 109.4 93 107.4L74 102Z" fill="#F0D8AE" ${O}/><path d="M30.4 109L29.4 116M89.6 109L90.6 116" stroke="#2F6DB8" stroke-width="3"/>`, pivot: [60, 96]},
          wingL: {svg: `${bWing(80, "#E4C894")}${bStrut}${bWing(93, "#FFF1D6")}${bBand(93)}`, pivot: [40, 96]},
          wingR: {svg: flip(`${bWing(80, "#E4C894")}${bStrut}${bWing(93, "#FFF1D6")}${bBand(93)}`), pivot: [80, 96]},
          body: `${LG("aviation-barnaby-b", [[0, "#F58A42"], [1, "#CC5A1C"]])}
            <path d="M60 68C74 68 82 76 82 87C82 98 77 107 72 111H48C43 107 38 98 38 87C38 76 46 68 60 68Z" fill="url(#aviation-barnaby-b)" ${O}/>
            <path d="M60 80C67 80 70 86 69.4 94C69 102 65 108.4 60 108.4C55 108.4 51 102 50.6 94C50 86 53 80 60 80Z" fill="#FFF1D6"/>`,
          feet: `<path d="M48 94L36 101M72 94L84 101" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="M48 94L36 101M72 94L84 101" stroke="#C9CDD2" stroke-width="2.4" stroke-linecap="round"/>${[35.4, 84.6].map(x => `<circle cx="${x}" cy="101.6" r="6.8" fill="#3A3835" ${O}/><circle cx="${x}" cy="101.6" r="2.5" fill="#F0D8AE"/>`).join("")}`,
          head: `${RG("aviation-barnaby-h", [[0, "#FFA761"], [0.65, "#F2803A"], [1, "#CC5A1C"]], 0.4, 0.3, 0.8)}
            <path d="M60 30C78 30 88 41 88 54.4C88 68 78 77.4 60 77.4C42 77.4 32 68 32 54.4C32 41 42 30 60 30Z" fill="url(#aviation-barnaby-h)" ${O}/>
            <path d="M60 46C74 46 81.4 52 81.4 60.4C81.4 69 73 74.6 60 74.6C47 74.6 38.6 69 38.6 60.4C38.6 52 46 46 60 46Z" fill="#FFF1D6"/>
            <path d="M38.6 41.4C43.4 34 51 30 60 30C69 30 76.6 34 81.4 41.4Q60 33.6 38.6 41.4Z" fill="#2F6DB8" ${OW(2.4)}/><path d="M39.6 47.4Q41 45.4 43 43.8" fill="none" stroke="#FFD9B4" stroke-width="3" stroke-linecap="round" opacity=".9"/>
            `,
          top: {svg: `<path d="M50 32Q51 23 60 22.6Q69 23 70 32Q60 28.6 50 32Z" fill="#2F6DB8" ${O}/><path d="M57 20Q44 11 31.6 14.6Q28.4 16.4 31.8 19.4Q43 24.6 57 22.4ZM63 20Q76 23.4 88 18.4Q91 15.8 87.4 13.6Q75 10.4 63 17.6Z" fill="#B87A44" ${O}/><path d="M34 16.4L38.6 15.2M85.6 16.4L81.4 17.8" stroke="#F5C542" stroke-width="3" stroke-linecap="round"/><circle cx="60" cy="19.8" r="4.6" fill="#F5C542" ${OW(2.6)}/>`, pivot: [60, 22]}
        },
        eyes: {lx: 49, rx: 71, y: 57.4, r: 4.8, style: "sparkle", color: "#3A1C0C"},
        mouth: {x: 60, y: 66.4, w: 3.6, color: "#3A1C0C"},
        cheeks: {lx: 42.6, rx: 77.4, y: 64.6, w: 3.6, h: 2.2, color: "#FF8A66"},
        anchors: {top: [60, 30.6, 0.98], neck: [60, 81, 0.92, 0, 43, 60], cape: [60, 80, 0.92, 40, 92], chest: [60, 93, 0.56], back: [82, 88, 0.8], hands: [60, 98, 0.85]},
        lines: {
          tap: ["Contact! Propeller's spinning, let's go!", "I count my wings every morning. Still four.", "I looked out the hangar door. It's fine out there.", "The first part's always bumpy. That's just the grass.", "Keep your nose up a little. There, that's level.", "That's a fine heading you're on!", "Loop the loop? Finish that page first, then yes!", "Watch the propeller. It's friendly, but it's still a propeller."],
          pet: ["Hoo hoo! That's my ticklish rivet!", "Ooh, that's my good wing!"],
          hello: ["You're back! The runway's all yours.", "Hello, Captain! I kept the engine warm."],
          morning: ["Good morning! There's dew on my wings. Give me a minute.", "You're up early! The air's nice and still."],
          night: ["Time to taxi to bed, Captain.", "Hangar lights are off. Sleep well!"],
          focus: ["Staying level. You just read.", "I'll hum quietly. It's the engine."],
          done: ["Touchdown! What a landing!", "Down safe! I didn't even bounce that time!"],
          task: ["Roger that! Done!", "That one's off the list!", "Another one! Loop the loop!", "Smooth landing!"],
          break: ["Fuel stop. Mine's gas, yours is water.", "Stretch those wings for five minutes."]
        }
      },
      {
        id: "aviation-swoop", name: "Swoop", kind: "Barn Swallow", pose: "stand", wearColor: "#F2762E", scarfOverArms: true,
        bio: "A barn swallow who flies to Argentina every fall and finds the same barn again in spring.",
        idle: ["wingFlutter", "tailSwish", "headTilt"], cheer: "hop",
        neck: [60, 74],
        parts: {
          tail: {svg: `<path d="M66 92Q82 98 96 114Q84 112 74 107Q82 113 86 118Q70 112 58 98Z" fill="#26407E" ${O}/><path d="M72 97.6Q82 102 89 109" fill="none" stroke="#7FA2E8" stroke-width="1.8" stroke-linecap="round" opacity=".7"/>`, pivot: [64, 94]},
          feet: `<path d="M51 104V109M69 104V109" stroke="${INK}" stroke-width="5.4" stroke-linecap="round"/><path d="M51 104V109M69 104V109" stroke="#F0A04A" stroke-width="2.4" stroke-linecap="round"/><path d="M44.6 111Q51 106.4 57.4 111M62.6 111Q69 106.4 75.4 111" fill="none" stroke="${INK}" stroke-width="5.8" stroke-linecap="round"/><path d="M44.6 111Q51 106.4 57.4 111M62.6 111Q69 106.4 75.4 111" fill="none" stroke="#F0A04A" stroke-width="2.8" stroke-linecap="round"/>`,
          body: `${LG("aviation-swoop-b", [[0, "#3E63B8"], [1, "#213A78"]])}${LG("aviation-swoop-v", [[0, "#FFF8EA"], [1, "#F6DDBC"]])}
            <path d="M60 60C78 60 87 74 86 88C85 100 75 106.4 60 106.4C45 106.4 35 100 34 88C33 74 42 60 60 60Z" fill="url(#aviation-swoop-b)" ${O}/>
            <path d="M60 68C72 68 78 78 77 89C76 99 69 103.6 60 103.6C51 103.6 44 99 43 89C42 78 48 68 60 68Z" fill="url(#aviation-swoop-v)"/>
            <path d="M44.6 78Q60 88 75.4 78Q74 69 60 67Q46 69 44.6 78Z" fill="#26407E"/><path d="M52 92Q54 94.4 56 92M60 96Q62 98.4 64 96M65 90Q67 92.4 69 90" fill="none" stroke="#E3BE92" stroke-width="1.6" stroke-linecap="round"/>`,
          wingL: {svg: `${LG("aviation-swoop-w", [[0, "#3E63B8"], [1, "#1B3066"]])}${sWing}`, pivot: [40, 68]},
          wingR: {svg: flip(sWing), pivot: [80, 68]},
          head: `${RG("aviation-swoop-h", [[0, "#5C84DA"], [0.6, "#34569F"], [1, "#223C7C"]], 0.4, 0.3, 0.8)}
            <path d="M60 25C79 25 89 38 89 51.6C89 66 78 77 60 77C42 77 31 66 31 51.6C31 38 41 25 60 25Z" fill="url(#aviation-swoop-h)" ${O}/>
            <path d="M34.6 62C36 50 46 47 54 52Q60 55.6 66 52C74 47 84 50 85.4 62C81 71 72 75.6 60 75.6C48 75.6 39 71 34.6 62Z" fill="#FFF3E0"/>
            <path d="M41 68.4Q49 62.6 60 62.6Q71 62.6 79 68.4Q72 75.6 60 75.6Q48 75.6 41 68.4Z" fill="#D9643A"/><path d="M52 41Q60 35.4 68 41Q64 46 60 50Q56 46 52 41Z" fill="#D9643A"/>`,
          face: `<path d="M53.4 60.6Q60 56.4 66.6 60.6Q64 67 60 68Q56 67 53.4 60.6Z" fill="#FFB23E" ${OW(2.4)}/><path d="M55.6 62.6Q60 64.4 64.4 62.6" fill="none" stroke="#B8701A" stroke-width="1.6" stroke-linecap="round"/>`,
        },
        eyes: {lx: 47.6, rx: 72.4, y: 54.6, r: 4.6, style: "sparkle", color: "#1E1A2E"},
        mouth: {x: 60, y: 71.4, w: 1.8, color: "#7A2C12"},
        cheeks: {lx: 40.6, rx: 79.4, y: 62.4, w: 3.8, h: 2.4, color: "#FF9A86"},
        anchors: {top: [60, 26, 0.96], neck: [60, 79.4, 0.95, 0, 52, 78], chest: [60, 92, 0.62], back: [84, 84, 0.8], hands: [60, 94, 0.85]},
        lines: {
          tap: ["I came in low over the barn. Did you see?", "I fly six thousand miles each way. One page? Easy.", "There's a nest above your door, by the way. It's mine.", "Low and fast over the to-do list!", "Follow me, I know a shortcut through the clouds.", "Bumpy up there today. Good for the wings.", "I crossed the whole Gulf in one go once. There's nowhere to sit.", "You've got a tailwind today. I can feel it!"],
          pet: ["Tweet! I just got those feathers straight.", "Hehe, not the tail! I steer with that."],
          hello: ["You're back! I circled twice, just waiting.", "Welcome aboard! Window seat, as always."],
          morning: ["Good morning! The early bird gets the best runway.", "Rise and climb! The air's nice up here."],
          night: ["Even swallows roost. Get some sleep!", "Stars are out. Time to fold those wings."],
          focus: ["Gliding quietly. Not a feather moves.", "I'm watching the wires. You watch the page."],
          done: ["What a flight! Barrel roll!", "You made it the whole way! Look back at that view!"],
          task: ["Swoosh! Done!", "Got it in one pass!", "Another one down! Higher!", "Nailed the landing!"],
          break: ["Perch for a minute. You've earned it.", "Water, stretch, then back on the wing!"]
        }
      },
      {
        id: "aviation-gus", name: "Gus", kind: "Windsock", pose: "float", wearColor: "#2C5FA8", hatTop: true,
        bio: "The airfield's windsock and its most relaxed employee. He always knows which way things are blowing.",
        idle: ["topBob", "sway", "bounce"], cheer: "bounce",
        parts: {
          armL: {svg: `<ellipse cx="29.6" cy="69" rx="5.6" ry="8" transform="rotate(30 29.6 69)" fill="#FF8A44" ${O}/>`, pivot: [35, 64]},
          armR: {svg: `<ellipse cx="88.6" cy="67" rx="5.6" ry="8" transform="rotate(-30 88.6 67)" fill="#FF8A44" ${O}/>`, pivot: [83, 62]},
          body: (() => { const D = "M31 39C32 56 34.4 74 41 88C46.4 99.6 58 107 74 109.6Q90 111.6 101.6 104.6Q104.6 102.4 101.8 100Q91 101.6 84.6 94.6C80 89 84 66 89 39Z"; return `${LG("aviation-gus-o", [[0, "#FF9A50"], [0.55, "#F2762E"], [1, "#CC5414"]], 0, 0, 1, 0.3)}<defs><clipPath id="aviation-gus-c"><path d="${D}"/></clipPath></defs>
            <path d="${D}" fill="url(#aviation-gus-o)"/><g clip-path="url(#aviation-gus-c)">
              <path d="M28 50Q60 62 92 50L90 73Q60 84 32 73Z" fill="#FFF8EC"/><path d="M36 87Q52 97 70 92L84 90L86 97Q80 104 78 114L60 112Q44 106 36 87Z" fill="#FFF8EC"/><path d="M90 98L104 98V108L94 112Q88 106 90 98Z" fill="#FFF8EC"/>
              <path d="M74 36C70 60 72 84 88 104L110 108V36Z" fill="#7A2C10" opacity=".13"/><path d="M39.6 48Q41 66 46 80" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round" opacity=".5"/></g>
            <path d="${D}" fill="none" ${O}/><ellipse cx="60" cy="39" rx="30" ry="8.6" fill="#8E3A12" ${O}/><path d="M33.6 41.6Q44 34.6 60 34.6Q76 34.6 86.4 41.6Q78 46 60 46Q42 46 33.6 41.6Z" fill="#B84E1C"/><ellipse cx="60" cy="39" rx="30" ry="8.6" fill="none" stroke="${INK}" stroke-width="6.4"/><ellipse cx="60" cy="39" rx="30" ry="8.6" fill="none" stroke="#D5DCE6" stroke-width="2.8"/><path d="M35 35.6Q42 32 51 31" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>`; })(),
          top: {svg: `<path d="M60 12L33 37M60 12L87 37M60 12V32" stroke="${INK}" stroke-width="4.4" stroke-linecap="round"/><path d="M60 12L33 37M60 12L87 37M60 12V32" stroke="#E9EEF5" stroke-width="1.6" stroke-linecap="round"/>
            
            <circle cx="60" cy="11.6" r="5" fill="#F5C542" ${OW(2.6)}/><circle cx="58.4" cy="10" r="1.4" fill="#fff" opacity=".9"/>`, pivot: [60, 40]}
        },
        eyes: {lx: 49, rx: 70, y: 61, r: 4.6, style: "sparkle", color: "#4A1C08"},
        mouth: {x: 59.6, y: 70, w: 3.2, color: "#4A1C08"},
        cheeks: {lx: 41.4, rx: 77.6, y: 68, w: 4, h: 2.4, color: "#FF9A7A"},
        anchors: {top: [60, 38, 1.12], neck: [60, 80, 0.82, 0, 48, 60], cape: [63, 80, 0.82, 50, 82], chest: [66, 92.6, 0.5], back: [86, 74, 0.8], hands: [60, 86, 0.8]},
        lines: {
          tap: ["Wind's behind you today. Trust me, it's my whole job.", "Just hanging out. Literally.", "Which way? That way! I'm always right about this.", "Light breeze from the left. Hold on to your papers.", "Puff yourself up a little. You've earned it!", "When things get gusty, I just go with the flow.", "Whoosh! That was one of your good ideas going by.", "Limp day yesterday? New wind today."],
          pet: ["Hehehe, you're ruffling my stripes!", "Ahh. Better than a warm breeze."],
          hello: ["You're back! I felt a change in the air.", "Hey there! I've been waving at you all day."],
          morning: ["Good morning! Gentle breeze from the west.", "Morning! There's a little draft in here. Perfect."],
          night: ["The wind died down. Time to go all floppy.", "Calm night, no gusts. Sleep tight!"],
          focus: ["Not a ripple. Perfect focus weather.", "I'm hanging straight down. That's how quiet it is."],
          done: ["Full sail! Look at you go!", "That session blew me away!"],
          task: ["Whoosh! Done!", "That one blew right by!", "Another one! Gusting now!", "Puff! Checked off!"],
          break: ["Go get some air. I recommend it highly.", "Let your sleeves flap a little, then come back."]
        }
      }
    ]
  });
})();
