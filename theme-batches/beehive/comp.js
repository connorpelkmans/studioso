/* Study Companions, New Theme Ideas batch beehive (Scenes) */
(() => {
  const {INK, O, OW, LG, RG} = COMP_KIT;
  const f1 = v => Math.round(v * 10) / 10;
  const line = (d, c, w, o = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${o < 1 ? ` opacity="${o}"` : ""}/>`;
  const shine = (x, y, rx, ry, a, o = .75) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${a} ${x} ${y})" fill="#fff" opacity="${o}"/>`;
  const DK = "#4A2D18";

  // Tansy: her abdomen is a part of its own, so she can waggle it
  const abdD = "M58 84C68 71 90 68 103 77C113 84 116 95 111 101C104 109 80 111 66 104C57 99 54 91 58 84Z";
  const thoD = "M34.6 76Q33 64 57 64Q81 64 79.6 76Q82 79 80 83Q83 87 79.4 91Q80 97 74 99Q70 104 62 102Q56 106 50 102Q42 104 39 98Q33 96 34.6 90Q31 86 34.4 82Q32 79 34.6 76Z";

  // Thatch: seven turns of straw rope, each [middle, half as wide, half as high], a little uneven
  const COIL = [[25, 17, 6.6], [35.6, 27.4, 6.9], [47, 35, 7], [58.6, 40.2, 7.1], [70.2, 43.4, 7], [81.6, 44.6, 7.1], [93, 44, 7]];
  const coil = ([y, w, h], i, g = 0) => { const x = 60 + [0.4, -.5, .6, -.3, .4, -.6, .2][i]; return `M${f1(x - w + h * .7)} ${f1(y - h - g)}H${f1(x + w - h * .7)}Q${f1(x + w + 1.6 + g)} ${f1(y - h - g)} ${f1(x + w + 1.6 + g)} ${y}Q${f1(x + w + 1.6 + g)} ${f1(y + h + g)} ${f1(x + w - h * .7)} ${f1(y + h + g)}H${f1(x - w + h * .7)}Q${f1(x - w - 1.6 - g)} ${f1(y + h + g)} ${f1(x - w - 1.6 - g)} ${y}Q${f1(x - w - 1.6 - g)} ${f1(y - h - g)} ${f1(x - w + h * .7)} ${f1(y - h - g)}Z`; };
  const skep = COIL.map((c, i) => coil(c, i)).join("");
  // the bramble binding: slanting stitches along every turn, left out round the face
  const stitch = COIL.map(([y, w, h], i) => { const n = Math.round(w * 2 / 11.5); return Array.from({length: n}, (_, k) => { const x = 60 - w + 5.5 + (k + (i % 2 ? .5 : 0)) * (w * 2 - 9) / n; return x > 33 && x < 87 && y > 41 && y < 72 || x > 60 + w - 3 ? "" : `M${f1(x - 1.6)} ${f1(y - h * .62)}L${f1(x + 1.8)} ${f1(y + h * .62)}`; }).join(""); }).join("");

  // Smidge's piece of comb: upright six-sided cells, two rows and a bit, [across, down, what's in it]
  const hx = (x, y, r) => "M" + [30, 90, 150, 210, 270, 330].map(a => f1(x + r * Math.cos(a * Math.PI / 180)) + " " + f1(y + r * Math.sin(a * Math.PI / 180))).join("L") + "Z";
  const R = 10.5, CELLS = [[-2, 0, "h"], [-1, 0, "l"], [0, 0, "h"], [1, 0, "l"], [2, 0, "e"], [-1.5, 1, "p"], [-.5, 1, "h"], [.5, 1, "b"], [1.5, 1, "h"]].map(([c, r, k]) => [59 + c * R * Math.sqrt(3), 87.8 + r * R * 1.5, k]);
  const slab = CELLS.map(([x, y]) => hx(x, y, R + .4)).join("");
  const cellArt = ([x, y, k]) => { const r = R - 2, at = d => `<g transform="translate(${f1(x)} ${f1(y)})">${d}</g>`;
    return `<path d="${hx(x, y, r)}" fill="${{h: "url(#beehive-smidge-h1)", b: "url(#beehive-smidge-h1)", l: "#FFF6DC", e: "#7A4B24", p: "#D9822B"}[k]}" stroke="${k === "l" ? "#C59A54" : "#8A4F14"}" stroke-width="1.5" stroke-linejoin="round"/>` + at(k === "h" ? line("M-5.4 2V-3L-1.6 -5.4", "#FFF1C4", 2) : k === "l" ? line("M1 5.4l4 -3.2M-1.6 5l1.4 -1", "#C59A54", 1.4) : k === "e" ? `<path d="M-8.2 1.4H8.2V4.8L0 9.5L-8.2 4.8Z" fill="#EFA62C"/>` : k === "p" ? `<circle cx="-2.6" cy="2" r="1.4" fill="#8E3A2A"/><circle cx="3" cy="-2" r="1.2" fill="#8E3A2A"/><circle cx="1.6" cy="4.6" r="1" fill="#8E3A2A"/>` : `<path d="M-8.3 -4.8L0 -9.6L8.3 -4.8V1L4 -1.4L1 1.6L-3 -.6L-8.3 1.8Z" fill="#FFF6DC" stroke="#C59A54" stroke-width="1.2" stroke-linejoin="round"/>`); };

  COMP_DATA.push({
    theme: "beehive",
    companions: [
      {
        id: "beehive-tansy", name: "Tansy", kind: "Honeybee", pose: "stand", wearColor: "#6E97A3",
        bio: "A forager who comes home with her back legs packed with orange pollen, then tells everyone exactly where she found it.",
        idle: ["tailSwish", "wingFlutter", "headTilt"], cheer: "waddle",
        neck: [57, 72],
        parts: {
          tail: {svg: `${LG("beehive-tansy-a", [[0, "#FBCB5E"], [0.55, "#EFA62C"], [1, "#C87A1C"]])}<defs><clipPath id="beehive-tansy-ac"><path d="${abdD}"/></clipPath></defs>
            <g transform="rotate(-20 68 92)"><path d="M110 92L117.4 97.6L108.6 101.6Z" fill="${DK}" ${OW(2.2)}/><path d="${abdD}" fill="url(#beehive-tansy-a)"/>
            <g clip-path="url(#beehive-tansy-ac)"><path d="M76 66Q86 88 76 110H84.6Q95 88 85.4 66ZM93.4 68Q103.4 88 95 110H102.4Q112 90 102.6 68Z" fill="${DK}"/><path d="M86.6 66Q96 88 86 110H88.4Q98 88 89 66ZM104 68Q113 90 104 110H106.4Q115 90 106.4 70Z" fill="#FFE9B4" opacity=".8"/></g>
            <path d="${abdD}" fill="none" ${O}/>${line("M66 79.4Q71 76 75 75", "#FFF3CF", 3, .85)}</g>`, pivot: [66, 92]},
          wingL: {svg: `<path d="M41 80Q29 90 19 87Q12 82 20 76Q30 71 41 74Z" fill="#E9EEE4" ${OW(2.4)}/><path d="M42 78C30 80 10 74 6 61C4 51 14 48 24 53C34 58 42 68 42 78Z" fill="#FBFCF4" ${O}/>${line("M36 71Q26 61 13 58M28 72Q21 70 15 66", "#C4CDB8", 1.8)}`, pivot: [41, 77]},
          wingR: {svg: `<path d="M73 80Q84 88 93 83Q99 78 91 73Q82 70 73 74Z" fill="#E9EEE4" ${OW(2.4)}/><path d="M72 78C84 79 103 71 107 58C108 48 98 45 89 51C79 57 72 68 72 78Z" fill="#FBFCF4" ${O}/>${line("M78 70Q87 60 100 55M86 71Q93 68 99 63", "#C4CDB8", 1.8)}`, pivot: [73, 77]},
          earL: {svg: `${line("M37 33Q33 18 22 15", INK, 5.4)}${line("M37 33Q33 18 22 15", DK, 2.2)}<ellipse cx="19.4" cy="15" rx="5" ry="4.2" transform="rotate(12 19.4 15)" fill="${DK}" ${OW(2.4)}/><circle cx="18" cy="13.6" r="1.2" fill="#fff" opacity=".7"/>`, pivot: [37, 33]},
          earR: {svg: `${line("M77 33Q81 17 92 13", INK, 5.4)}${line("M77 33Q81 17 92 13", DK, 2.2)}<ellipse cx="94.6" cy="12.8" rx="5" ry="4.2" transform="rotate(-14 94.6 12.8)" fill="${DK}" ${OW(2.4)}/><circle cx="93" cy="11.4" r="1.2" fill="#fff" opacity=".7"/>`, pivot: [77, 33]},
          feet: `${line("M51 100V107.6M64 100V107.6", INK, 7)}${line("M51 100V107M64 100V107", DK, 2.6)}
            ${line("M42 96Q35 101 37 108.4M73 96Q80 101 78 108.4", INK, 8.4)}${line("M42 96Q35 101 37 108M73 96Q80 101 78 108", DK, 3.6)}
            ${RG("beehive-tansy-p", [[0, "#F9A94C"], [1, "#D06A1C"]], .38, .3)}<path d="M26 101Q26 94.6 32.6 94.4Q39.4 95 39 101.6Q38 107.6 32 107.4Q26 107 26 101ZM76 101.6Q76 95 82.6 94.4Q89 94.8 89 101Q89 107.2 83 107.4Q77 107.4 76 101.6Z" fill="url(#beehive-tansy-p)" ${OW(2.6)}/><g fill="#FFD08A"><circle cx="30.4" cy="98.6" r="1.4"/><circle cx="35" cy="101.6" r="1.1"/><circle cx="31.6" cy="103.6" r="1"/><circle cx="81" cy="98.6" r="1.4"/><circle cx="85.4" cy="101.4" r="1.1"/><circle cx="81.4" cy="103.6" r="1"/></g>`,
          body: `${RG("beehive-tansy-b", [[0, "#FCE3A6"], [0.6, "#EDBE68"], [1, "#CC8E38"]], .42, .3, .75)}<path d="${thoD}" fill="url(#beehive-tansy-b)" ${O}/>${line("M42 90q2.6 3.4 6 1.4M49 97q3 2.6 6 .6M66 96.6q3.4 1.6 5.6 -1.4", "#B87A2C", 2)}`,
          armL: {svg: `${line("M37 80Q29 84 29.4 91", INK, 8.4)}${line("M37 80Q29 84 29.4 91", DK, 3.6)}`, pivot: [38, 79]},
          armR: {svg: `${line("M77 80Q85 84 84.6 91", INK, 8.4)}${line("M77 80Q85 84 84.6 91", DK, 3.6)}`, pivot: [76, 79]},
          head: `${RG("beehive-tansy-h", [[0, "#FFE9B2"], [0.6, "#F9D27C"], [1, "#E5A544"]], .42, .28, .8)}<defs><clipPath id="beehive-tansy-hc"><path d="M57 16C76 16 87 28 87 44C87 61 75 70 57 70C39 70 27 61 27 44C27 28 38 16 57 16Z"/></clipPath></defs>
            <path d="M57 16C76 16 87 28 87 44C87 61 75 70 57 70C39 70 27 61 27 44C27 28 38 16 57 16Z" fill="url(#beehive-tansy-h)"/><g clip-path="url(#beehive-tansy-hc)"><path d="M36 10Q57 34 78 10Z" fill="#D08C35"/><path d="M42.6 21l1.8 4M50 25l1 3.6M57 26.6v3.4M64 25l-1 3.6M71.4 21l-1.8 4" stroke="#D08C35" stroke-width="3.4" stroke-linecap="round"/></g>
            <path d="M57 16C76 16 87 28 87 44C87 61 75 70 57 70C39 70 27 61 27 44C27 28 38 16 57 16Z" fill="none" ${O}/>${line("M33 38Q34.6 31 39 27.4", "#fff", 3, .85)}`
        },
        eyes: {lx: 44.6, rx: 69.4, y: 46, r: 6, style: "sparkle", color: "#33200F"},
        mouth: {x: 57, y: 56, w: 3.2, color: "#33200F"},
        cheeks: {lx: 36.4, rx: 77.6, y: 55, w: 4.6, h: 3, color: "#F08A62"},
        anchors: {top: [57, 18, 0.95, 0], neck: [57, 74, 0.95, 0, 42, 96], chest: [64, 90, 0.55], back: [82, 78, 0.8], hands: [57, 95, 0.86]},
        lines: {
          tap: ["Whole bank of clover behind the bus stop. Come see!", "One second of waggle is about a kilometer.", "I've been to four hundred flowers since breakfast.", "Smell my knees. That's dandelion.", "You look like you know where the good stuff is.", "Two legs full, then I go back for more.", "It clouded over, so I'm staying in with you.", "What are you working on? I like directions."],
          pet: ["Oh! Mind the pollen, it gets everywhere.", "Right there, between the wings."],
          hello: ["You're home! I was just telling them about you.", "There you are. Come in, come in."],
          morning: ["Sun's up. The dandelions are already open.", "Morning! It's warm enough to fly."],
          night: ["All the flowers have shut. We can stop too.", "Goodnight. I sleep with my feet tucked in."],
          focus: ["One flower, then the next one.", "I'll fly quietly."],
          done: ["That's a full load. Set it down!", "Look at that! I'm going to dance about it."],
          task: ["Got that one. Next flower!", "Into the comb it goes.", "Done! Waggle, waggle.", "That's another cell filled."],
          break: ["Have some water. We fetch it by the drop.", "Go and stand in the sun for a minute."]
        }
      },
      {
        id: "beehive-thatch", name: "Thatch", kind: "Straw Skep", pose: "stand", wearColor: "#CB4B32", hatTop: true,
        bio: "A straw basket hive, the sort people kept before wooden ones. Stands on a milking stool and has one lodger by the door.",
        idle: ["sway", "topBob", "bounce"], cheer: "bounce",
        parts: {
          feet: `${LG("beehive-thatch-s", [[0, "#D9A462"], [1, "#9A6631"]])}<path d="M29 104L23.4 115H32.4L37 105ZM91 104L96.6 115H87.6L83 105ZM55 105H65L64.4 116H55.6Z" fill="#8A5A2E" ${O}/><path d="M11 100Q11 97 15 97H105Q109 97 109 100V105.4Q109 109.4 104 109.4H16Q11 109.4 11 105.4Z" fill="url(#beehive-thatch-s)" ${O}/>${line("M19 105.4H41M50 106H57M78 105.2H99", "#5B3419", 1.6, .6)}`,
          armL: {svg: `<path d="M17 73Q7 75 6.6 84Q9 91.4 16 88.4Q21.6 84 21 76Z" fill="#E9BE67" ${O}/>${line("M11.4 80.6l4.4 3.8M14.4 77.4l3.6 3.6", "#B07A34", 1.8)}`, pivot: [18, 76]},
          armR: {svg: `<path d="M103 73Q113 75 113.4 84Q111 91.4 104 88.4Q98.4 84 99 76Z" fill="#D9A34A" ${O}/>${line("M108.6 80.6l-4.4 3.8M105.6 77.4l-3.6 3.6", "#9A6527", 1.8)}`, pivot: [102, 76]},
          body: `${LG("beehive-thatch-b", [[0, "#F8DD97"], [0.5, "#EBC06A"], [1, "#C48B3A"]], .1, 0, .95, .6)}<defs><clipPath id="beehive-thatch-c"><path d="${skep}"/></clipPath></defs>
            <path d="${skep}" fill="${INK}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="${skep}" fill="url(#beehive-thatch-b)"/>
            <g clip-path="url(#beehive-thatch-c)">${COIL.slice(1).map(([y, w, h], i) => `<path d="M${f1(60 - w - 3)} ${f1(y - h + .2)}Q60 ${f1(y - h + 1.6)} ${f1(60 + w + 3)} ${f1(y - h + .2)}" stroke="#B07A34" stroke-width="2.2" fill="none"/><path d="M${f1(60 - w + 3)} ${f1(y - h + 3)}Q${f1(60 - w * .3)} ${f1(y - h + 4.2)} ${f1(60 + w * .2)} ${f1(y - h + 3.8)}" stroke="#FFF0C2" stroke-width="1.7" fill="none" stroke-linecap="round" opacity=".75"/>`).join("")}
            <path d="${stitch}" stroke="#A56F2C" stroke-width="2" stroke-linecap="round" fill="none"/><path d="M89 14Q112 50 98 104H116V14Z" fill="#8A5A22" opacity=".26"/></g>
            <path d="M25.6 100V94Q26 87.2 33 87Q40 87.2 40.4 94V100Z" fill="#33200F" ${OW(2.4)}/><path d="M28.4 100Q27.6 92.2 33 92Q38.4 92.2 37.6 100Z" fill="#F9D27C" ${OW(1.6)}/><circle cx="31.2" cy="96" r="1.1" fill="${INK}"/><circle cx="34.8" cy="96" r="1.1" fill="${INK}"/>${line("M31.4 92.4Q30.4 90.2 29.4 90.2M34.6 92.4Q35.6 90.2 36.6 90.2", INK, 1.3)}
            <path d="M21.6 99.6Q33 96.4 44.4 99.6L43.4 103H22.6Z" fill="#C98F50" ${OW(2.2)}/>${line("M91.4 38L103.4 31.8M93.6 41L105.4 39.2M25 48.6L15.4 45.4", INK, 4.4)}${line("M90 38.7L102.8 32.1M92 41.2L104.8 39.3M27 49.2L16 45.6", "#E9BE67", 1.8)}`,
          top: {svg: `<path d="M50.6 19Q49 5.4 60 5.2Q71 5.4 69.4 19" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M50.6 19Q49 5.4 60 5.2Q71 5.4 69.4 19" fill="none" stroke="#EBC06A" stroke-width="4" stroke-linecap="round"/>${line("M49 12.6l3.8 -1M53.4 6.4l2.6 3M61.4 3.8l-1 3.4M68 7.6l-3 2M71 14l-3.8 -.6", "#A56F2C", 1.6)}`, pivot: [60, 19]}
        },
        eyes: {lx: 47, rx: 73, y: 54.4, r: 5.8, style: "sparkle", color: "#33200F"},
        mouth: {x: 60, y: 63.8, w: 3.4, color: "#33200F"},
        cheeks: {lx: 37.6, rx: 82.4, y: 62.6, w: 4.8, h: 3, color: "#E9785A"},
        anchors: {top: [60, 20, 0.92, 0], neck: [60, 74.6, 1, 0, 88, 104], chest: [78, 89.4, 0.6], back: [98, 74, 0.85], hands: [60, 92, 0.92]},
        lines: {
          tap: ["I'm wheat straw and bramble, mostly.", "My lodger says hello. She's shy before noon.", "I was wound round and round, from the top down.", "Good and dry in here. Sit down.", "I've got a stool. You get the good chair.", "People used to tell the bees their news. Any news?", "One of my ends is loose. It's been years. It's fine.", "Listen. It hums in here all day."],
          pet: ["Careful, I shed.", "That's nice. Mind the loose end."],
          hello: ["Door's open. It's always open.", "Oh good, you're here. We've had a bit of rain."],
          morning: ["Morning. I face southeast, so I get the sun first.", "Everyone's out already. It's just us."],
          night: ["They're all back in. Off you go to bed.", "Goodnight. It stays warm in here."],
          focus: ["I'll keep the draft off you.", "Round we go, one turn at a time."],
          done: ["That's a heavy one. Well made, that.", "Finished! Even the lodger came out to look."],
          task: ["That's one more turn on the basket.", "Tucked in. It'll hold.", "Done, and it won't come undone.", "In it goes. Shut the door."],
          break: ["Go and see what the weather's doing.", "Put your feet up. I would, but it's a stool."]
        }
      },
      {
        id: "beehive-smidge", name: "Smidge", kind: "Baby Bee Grub", pose: "sit", wearColor: "#74944C",
        bio: "Four days old and still in the cell. No legs yet, no wings yet, and a very good appetite.",
        idle: ["headTilt", "tailSwish", "bounce"], cheer: "bounce",
        neck: [59, 68],
        parts: {
          tail: {svg: `${LG("beehive-smidge-t", [[0, "#FFFDF4"], [1, "#EAD3A2"]], 0, 0, 1, .6)}<path d="M78 90Q80 76 87 69Q89 58 98 58.6Q108 61.4 105.4 72Q104 82 94 94Z" fill="url(#beehive-smidge-t)" ${O}/>${line("M88.4 69Q95 69 100 73.6M83.6 77Q90 77.4 96 82.6", "#CFAE72", 2)}`, pivot: [87, 88]},
          body: `${LG("beehive-smidge-c", [[0, "#FBEBC4"], [1, "#DDB267"]])}${LG("beehive-smidge-h1", [[0, "#F9CB5C"], [1, "#D98A1E"]])}${LG("beehive-smidge-b", [[0, "#FFFDF4"], [1, "#EAD3A2"]])}
            <path d="M34 94Q29 79 37 68Q46 61 59 61Q73 61 82 68Q89 79 84.6 94Z" fill="url(#beehive-smidge-b)" ${O}/>${line("M35 79Q59 86 84.6 78.8", "#CFAE72", 2.2)}
            <path d="${slab}" transform="translate(0 2.4)" fill="${INK}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="${slab}" fill="${INK}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="${slab}" transform="translate(0 2.6)" fill="#B9853A"/><path d="${slab}" fill="url(#beehive-smidge-c)"/>
            ${CELLS.map(cellArt).join("")}<path d="M45.4 106.6Q46.6 109.6 46.6 112.4Q46.8 116.4 49.9 116.4Q53 116.4 53.2 112.4Q53.2 109.6 54.4 106.6Q49.9 104.6 45.4 106.6Z" fill="#EFA62C"/>${line("M45.9 110Q46.6 111.4 46.6 112.6Q46.8 116.4 49.9 116.4Q53 116.4 53.2 112.6Q53.2 111.4 53.9 110", "#8A4F14", 1.5)}${line("M49 108.6V112.4", "#FFF1C4", 1.6)}`,
          head: `${RG("beehive-smidge-h", [[0, "#FFFFFF"], [0.6, "#FFF9E8"], [1, "#EBD6A8"]], .42, .3, .75)}
            <path d="M59 16C78 16 89 27.5 89 43C89 60 77 69 59 69C41 69 29 60 29 43C29 27.5 40 16 59 16Z" fill="url(#beehive-smidge-h)" ${O}/>${line("M36 37Q38 29 45 25", "#fff", 3.4)}${line("M80.6 58Q84.4 53 84.8 47M51 22.4Q59 25 67 22.4", "#DFC48C", 2.2)}`,
          face: `<path d="M65.6 57Q69 54.8 71 57.4Q73.4 60 70.6 61.8Q68.4 62.4 67.4 60.8Q64.4 60 65.6 57Z" fill="#F2B23E" ${OW(1)}/>`
        },
        eyes: {lx: 46.6, rx: 71.4, y: 45.6, r: 5.8, style: "sparkle", color: "#33200F"},
        mouth: {x: 59, y: 55, w: 3, color: "#33200F"},
        cheeks: {lx: 37.6, rx: 80.4, y: 54.2, w: 5, h: 3.3, color: "#F39A7C"},
        anchors: {top: [59, 18, 0.95, 0], neck: [59, 72.4, 0.95, 0, 50, 106], chest: [77.4, 88, 0.55], back: [88, 78, 0.85], hands: [59, 90, 0.84]},
        lines: {
          tap: ["Is it dinner? It's usually dinner.", "I'm getting wings in about two weeks. I was told.", "I have six walls. I counted.", "Someone checks on me about a thousand times a day.", "What's outside? Is it big?", "I'm growing. You can nearly see it.", "When my lid goes on, I'll be busy changing.", "I haven't got legs. You'll have to come here."],
          pet: ["Squish! Do that again.", "Hee. Your hand's bigger than my room."],
          hello: ["You came back! I couldn't go anywhere.", "Hello! I saved you the warm side."],
          morning: ["It's morning? How can you tell?", "Good morning! I had breakfast nine times."],
          night: ["I'm folded up already. Your turn.", "Goodnight. Leave the lid a bit open."],
          focus: ["I'll be very still. I'm good at that.", "You work. I'll grow."],
          done: ["You finished it! I watched the whole thing!", "Wow. I want to do that when I'm a bee."],
          task: ["You did one! I saw!", "Hooray! Is there cake?", "That one's gone now. Good.", "More! Again!"],
          break: ["Snack? I think snack.", "Curl up for a minute. Like this."]
        }
      }
    ]
  });
})();
