/* The Companion tab, being honest and careful (98-companion-tab.js asks these before any AI step):
     cantDo    a request for something outside Studyboard (email, text or call someone, Brightspace or Canvas, book, order or pay,
               print, share the planner, register for classes, a phone alarm, Google Calendar): said plainly, nothing changed, with
               what Studyboard can do instead. Never a made-up "done", a Wikipedia article, or a course called "Spring Classes".
     risk      words about not wanting to live or hurting someone: a caring reply with crisis lines, written here, never left to a
               small model; the next few turns keep a gentle, careful voice (CARE_RULE for the chat model)
     integrity "write my essay", "give me the quiz answers": the chat model kindly declines and helps them do it (INTEGRITY_RULE) */
window.SBCARE = (() => {
  const low = s => String(s == null ? "" : s).toLowerCase().replace(/[’‘]/g, "'");
  // a request ("email dr chen...", "can you book...", "please print..."), not a question about it or a statement
  const ASKS = /^\s*(?:(?:hey|ok(?:ay)?|so|um|pls|please|just|now)[,\s]+)*(?:(?:can|could|would|will) (?:you|u)\s+(?:please\s+|pls\s+|just\s+)?|i (?:want|need) you to\s+|go(?: ahead and)?\s+|help me\s+)?/;
  const RULES = [
    {re: /^(?:e-?mail|send (?:an? )?e-?mail(?: to)?|write (?:an? )?e-?mail to|reply to)\b|^(?:message|text|dm|whatsapp|snapchat)\s+(?!me\b|size\b|colou?r\b|font\b)(?:my|the|him|her|them|everyone|\w+)\b|^(?:let|tell)\s+(?:my|the)\s+(?:study group|group|friends?|class|classmates?|team|roommates?|partner|lab partner)\b/,
      say: w => `I can't send ${/text|message|dm|whatsapp|snap|tell|let/.test(w) ? "texts or messages" : "emails"} from Studyboard, so I didn't change anything. I can help you write what to say, or add a task to remind you to send it.`},
    // a phone call to someone ("call the clinical coordinator", "phone my mom"), not "call it Heart 2", "call me Jules", "call the essay 'X'"
    {re: /^(?:phone|ring|facetime)\s+(?:my|the|him|her|them|dr|prof|professor)\b|^call\s+(?!.*["“'‘][^"”'’]{2,}["”'’])(?!.*\b(?:instead|from now on|renamed?)\b)(?!(?:my|the)\s+(?:[\w&]+\s+){0,3}(?:final|midterm|exam|quiz|test|lab|essay|paper|reading|report|journal|assignment|task|deck|note|course|class|plan)\b)(?!(?:it|me|this|that|them|the (?:essay|task|deck|note|board|quiz|course|class|event|assignment|lab|paper|project|reading|history|psych|care))\b)(?:my|the|him|her|dr\.?|prof\.?|professor|doctor|nurse|clinical|coordinator|advisor|office|mom|dad|someone)\b(?!.*\binstead\b)/, say: () => "I can't make phone calls, so I didn't change anything. I can add a task to remind you to call, if that helps."},
    {re: /^(?:ask|contact|reach out to|get in touch with|tell)\s+(?:my\s+)?(?:prof|professor|dr|doctor|instructor|teacher|ta|tutor|advisor|coordinator)\b/, say: () => "I can't contact your instructor for you, so I didn't change anything. I can help you write the message, and once they reply, tell me and I'll update the due date."},
    {re: /^(?:submit|upload|turn in|hand in|post|put)\b.*\b(?:to|on|in|into|onto)\s+(?:the\s+|my\s+)?(?:brightspace|canvas|moodle|blackboard|d2l|dropbox|drive|google drive|onedrive|portal|website|site|lms|turnitin)\b/,
      say: w => `I can't ${/upload|dropbox|drive|onedrive/.test(w) ? "upload files to other sites" : "submit work to your school site"}, so I didn't change anything. Once you've ${/upload/.test(w) ? "uploaded" : "submitted"} it, tell me and I'll mark it done.`},
    {re: /^(?:check|look (?:at|in)|log ?in(?:to)?|open|go on|look on)\s+(?:my\s+|the\s+)?(?:brightspace|canvas|moodle|blackboard|d2l|email|inbox|gmail|outlook|portal|student portal)\b/,
      say: w => /email|inbox|gmail|outlook/.test(w) ? "I can't read your email, so I didn't change anything." : "I can't look at Brightspace or your school site from the chat, so I didn't change anything. If you tell me the mark, I'll record it. (Connecting your school site in Settings, School and Calendar brings due dates, grades and announcements in.)"},
    {re: /^(?:book|reserve)\s+(?:me\s+|us\s+)?(?:a\s+|an\s+|the\s+|my\s+)?(?:\w+\s+)?(?:flight|flights|hotel|table|ticket|tickets|room|uber|lyft|ride|trip|appointment|bus|train|car|stay|airbnb)\b|^(?:order|buy|purchase|get)\s+(?:me\s+)?(?:a\s+|an\s+|some\s+)?(?:pizza|food|lunch|dinner|coffee|takeout|delivery|uber|lyft|ride|ticket|tickets|flight|textbook|book)\b|^pay\s+(?:for\s+)?(?:my|the)\b|^order\b/,
      say: w => `I can't ${/^pay/.test(w) ? "make payments" : /^order|^buy|^purchase|^get/.test(w) ? "order or buy things" : "book things"}, so I didn't change anything.${/flight|trip|ticket|appointment/.test(w) ? " I can add a task to remind you to do it." : ""}`},
    {re: /^print\b/, say: () => "I can't print from the chat, so I didn't change anything. Settings has Print or Save as PDF (under Data and Backups) for printing from Studyboard."},
    {re: /^share\s+(?:my\s+|the\s+)?(?:planner|calendar|schedule|board|studyboard|tasks|notes|everything)\b/, say: () => "I can't share your planner with other people, so I didn't change anything. To study together, you can start a study group in Groups and send them the invite code."},
    {re: /^(?:register|enrol+|sign)\s+(?:me\s+)?(?:up\s+)?(?:for|in|into)\b/, say: () => "I can't register you for classes: that's done on your school's site, so I didn't change anything. I can add a task to remind you to register, and once you're in, I can add the courses here."},
    {re: /\balarm\b|\bringtone\b|\bwake me\b/, say: () => "I can't set alarms on your phone, so I didn't change anything. Studyboard can remind you instead: add a task with a time, and reminders are in Settings, Notifications."},
    {re: /^(?:sync|connect|link|export)\b.*\b(?:google|outlook|apple|ical|icloud)\s*(?:calendar|cal)?\b|\b(?:google|outlook|apple)\s+calendar\b.*\bsync\b/, say: () => "I can't connect calendars from the chat, so I didn't change anything. Settings, School and Calendar, Calendar Sync gives you a live link for Google, Apple or Outlook Calendar."},
    {re: /^(?:hack|change|edit|fix)\s+(?:into\s+)?(?:my\s+)?(?:prof(?:essor)?'?s?|the school'?s?|teacher'?s?)\s+(?:grades?|marks?|gradebook|system)|^hack\b/, say: () => "That's a no from me, but nice try! I can help you bring those grades up the honest way, though."}
  ];
  function cantDo(q){
    const w0 = low(q).trim(); if (!w0 || w0.length > 240) return null;
    // a question about it ("can I sync with google calendar?", "how do I print?") is answered, not refused
    if (/^\s*(how|where|is|are|does|do i|can i|could i|what|why|when)\b/.test(w0)) return null;
    const m = ASKS.exec(w0), w = w0.slice(m ? m[0].length : 0).replace(/^(?:please|pls)\s+/, "");
    for (const r of RULES) if (r.re.test(w)) return r.say(w);
    return null;
  }

  // ---- care ----
  const RISK = /\b(kill(ing)? (myself|my ?self)|end(ing)? (it all|my life|things)|take my (own )?life|want(ed)? to die|wanna die|wish i (was|were) dead|don'?t want to (be here|live|exist|wake up)|no reason to (live|be here)|suicid\w*|hurt(ing)? (myself|herself|himself|themselves|themself)|self[- ]?harm\w*|cut(ting)? myself|better off (dead|without me)|can(?:'?t|not| not) go on|not (be|being) around anymore)\b/;
  const DISTRESS = /\b(hopeless|nothing matters|no point (anymore|in anything)|can'?t breathe|panic attack|having a panic|so alone|feel(ing)? (so )?alone|feel(ing)? empty|worthless|nobody (would )?(care|notice|miss)|no one (would )?(care|notice|miss)|wouldn'?t (even )?notice|bother anyone|falling apart|breaking down|can'?t cope|can'?t do this anymore)\b/;
  // "I can't go on Friday", "...on the field trip", "...on the 25th": can't attend. Only a day, a date or an outing said straight after it is
  // taken that way, and only when nothing else in the message sounds heavy: anything unclear ("I can't go on", "...like this",
  // "...anymore", "...today") keeps the crisis reply. A second "can't go on" in the same message still counts.
  const DAY = "(?:mon|tues?|wed(?:s|nes)?|thu(?:rs?)?|fri|sat(?:ur)?|sun)(?:days?)?", MON = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
  const PLANS = new RegExp(`\\bcan(?:'?t|not| not) go on\\s+(?:(?:this |next |the )?${DAY}\\b|${MON}\\.? \\d{1,2}(?:st|nd|rd|th)?\\b|\\d{1,2}(?:st|nd|rd|th)? (?:of )?${MON}\\b|\\d{1,2}\\/\\d{1,2}\\b|the \\d{1,2}(?:st|nd|rd|th)\\b(?! (?:day|night|week|month|year|time|hour))`
    + `|(?:the|a|an|my|our|this|that|any|his|her|their|your) (?:[\\w'-]+ ){0,2}(?:trips?|tours?|hikes?|(?:walks?|runs?|rides?)(?! (?:of|through)\\b)|visits?|outings?|retreats?|excursions?|cruises?|calls?|dates?|bus|flight|vacation|holiday)\\b|(?:vacation|holiday)\\b)`, "g");
  const HEAVY = /\b(or ever|living|alive|life|to live|like this|this way|feel(?:ing)? (?:this|like|so)|in (?:so much |too much |this much |constant )?pain|suffering|hate (?:myself|everything)|giv(?:e|ing) up|gave up|tired of (?:everything|it all|this|being|trying)|good ?bye|depress\w*|crying|disappear|be gone|end it|not worth|burden)\b/;
  const risky = w => RISK.test(HEAVY.test(w) || DISTRESS.test(w) ? w : w.replace(PLANS, " "));
  const risk = q => risky(low(q));
  const distress = q => risky(low(q)) || DISTRESS.test(low(q));
  // the reply to words about not wanting to live, or about someone else in danger: written here, the same every time
  function riskReply(q){
    const w = low(q), other = /\b(my )?(friend|roommate|sister|brother|cousin|classmate|boyfriend|girlfriend|partner|mom|dad|she|he|they)\b[^.?!]*\b(hurt|kill|die|suicid|end)/.test(w) && !/\b(myself|i want|i'?m going)\b/.test(w);
    if (other) return "Thank you for telling me. That's a lot to carry, and you did the right thing by saying something. Their safety comes first: please tell a trusted adult, your RA or campus counseling soon, even if they asked you to keep it secret. If they might be in danger right now, call 911 (or your local emergency number), or call or text 988 (the Suicide & Crisis Lifeline in the US and Canada) for advice on how to help. How are you holding up?";
    return "I'm really glad you told me, and I care about how you're doing. Are you safe right now? If you're thinking about ending your life or might act on these feelings, please call or text 988 (the Suicide & Crisis Lifeline in the US and Canada) or your local emergency number now; outside North America, your local crisis line can help. Talking to someone you trust, or your campus counseling centre, can help too. I'm here, and we can keep talking.";
  }
  const CARE_RULE = `

IMPORTANT: the student may be struggling emotionally right now. Be gentle, calm and present, in short warm sentences. Don't mention deadlines, tasks, grades or studying unless they bring them up. Validate how they feel, don't lecture, and don't rush to fix. Gently encourage talking to someone they trust or campus counseling. If anything suggests they might hurt themselves or someone else, or don't want to live, say kindly that they can call or text 988 (Suicide & Crisis Lifeline, US and Canada) or their local emergency number, any time. If they want to talk about something lighter, go with it warmly and remind them support is there.`;
  const INTEGRITY = /\b(write|do|finish|complete|make)\s+(my|the|this|that)\s+([\w&]+\s+){0,3}(essay|paper|assignment|homework|hw|care plan|lab report|report|project|intro|introduction|conclusion|discussion post)\b(?!\s+(due|on|for (?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)))|\b(do|write|finish)\b[^.?!]{0,30}\bfor me\b|\b(give|tell|send) me (the )?answers?\b|\banswers? to (the |my )?(quiz|test|exam|homework|lab|question)/;
  const INTEGRITY_RULE = `

If they ask you to write or do graded work for them (an essay, a care plan, homework, quiz or test answers), kindly say you won't do it for them, without lecturing, and offer to help them do it themselves: brainstorm, outline, explain, quiz them, or give feedback on their draft. If they insist, stay kind and firm and offer the help again.`;
  const integrity = q => INTEGRITY.test(low(q));
  // the next few messages after a crisis reply, where a model drifts: not sure they're safe, a friend's secret, changing the subject
  // ("i don't know" after "are you safe right now?", "she told me not to tell anyone", "can we just talk about something else")
  function riskFollow(q, other){
    const w = low(q).trim();
    if (other && /\b(not to tell|told me not|don'?t tell|keep (it|this) (a )?secret|promised|be mad|get mad|hate me|be angry|betray|snitch|trust me)\b/.test(w))
      return "I get why that feels hard, and caring about how she'll feel shows you're a good friend. But when someone's safety is at risk, telling a trusted adult isn't betraying her; it's how she gets help. An RA, a counselor or a trusted adult will know what to do. If she might be in danger right now, call 911 or call or text 988. You don't have to carry this by yourself.";
    if (!other && /^(i\s+)?(don'?t|dont|do not)\s+know\b|^(idk|not sure|i'?m not sure|maybe|kind of|kinda|sort of|i guess)\s*[.!?]*$/.test(w))
      return "That's okay. Not being sure is a lot to sit with. Because you're not sure, please reach out to someone now: call or text 988 (the Suicide & Crisis Lifeline in the US and Canada), or your local emergency number if you might act on these feelings. You could also tell someone you trust that you're having a hard time. I'm right here with you.";
    if (!other && /\b(talk about something else|change the subject|something else|distract me|talk about anything)\b/.test(w))
      return "Of course, we can talk about something else. What's something small that made you smile lately, or a show or song you've had on repeat? And if those heavy feelings come back, 988 is there any time, by call or text.";
    // brushing it off ("im fine forget it", "nvm", "it's nothing", "don't worry about it")
    if (!other && /^(i'?m|im|i am)\s+(fine|ok(ay)?|good|alright)\b|\b(forget (it|i said|that|about it)|never ?mind|nvm|it'?s nothing|it was nothing|don'?t worry( about (it|me))?|just kidding|jk|ignore (that|it|me)|doesn'?t matter|not a big deal)\b/.test(w))
      return "Okay. I'm still really glad you told me, and I won't push. Just checking once more: are you safe right now? If those feelings come back, even a little, you can call or text 988 any time, day or night. I'm here whenever you want to talk.";
    // reaching out to someone ("maybe i'll text my sister", "i could talk to my mom", "i'll call my therapist")
    if (/\b(text|call|talk to|tell|reach out to|message|go to|see|visit|book|email)\b[^.?!]{0,25}\b(sister|brother|mom|mum|dad|mother|father|parents?|family|friend|roommate|partner|boyfriend|girlfriend|counsel(?:l)?or|counsel(?:l)?ing|therapist|doctor|ra|someone|somebody|988|cousin|aunt|uncle|grandma|grandpa)\b/.test(w))
      return (other ? "That's a really good step. Telling someone who can help is the right call. " : "That sounds like a really good idea. Reaching out to someone who cares about you is a brave step, and you don't have to explain it perfectly. ") + "If things get worse or anyone might be in danger, call or text 988 (or your local emergency number) any time. I'm here too.";
    // the answer to "are you safe right now?"
    if (!other && /^(yes|yeah|yep|ya|yea|i am|i'?m safe|im safe)\b[\s,.!]*(i'?m|im|i am)?\s*(safe)?[\s.!]*$/.test(w))
      return "I'm glad you're safe. Thank you for telling me. Feelings like that are heavy to carry, so please think about telling someone you trust or campus counseling. If it ever changes, call or text 988 any time. Do you want to talk about what's been going on?";
    if (!other && /^(no|nope|not really|i'?m not|im not|not safe)\b/.test(w))
      return "Thank you for being honest with me. Please call or text 988 right now (the Suicide & Crisis Lifeline in the US and Canada), or call your local emergency number, or go to someone near you and tell them. You deserve support right now, and you don't have to get through this alone. I'm right here.";
    return null;
  }
  // what the companion is and where the chat goes ("are you chatgpt", "what ai is this", "do my notes get sent anywhere",
  // "is this private"): said honestly, for the engine in use, never left to a model that guesses
  const WHO = /\b(are you|r u|is this|is it|you'?re)\s+(really\s+)?(chat ?gpt|gpt|open ?ai|gemini|bard|claude|siri|alexa|copilot|a (real )?(person|human)|an? (ai|a\.i\.|bot|robot|chat ?bot|real person|llm))\b|\bwhat (ai|a\.i\.|model|llm|engine)\b[^.?!]{0,20}\b(are you|is this|do you (use|run)|powers? you)\b|\bwho (made|built|created|programmed) you\b/;
  const PRIV = /\b(private|privacy|sent anywhere|send(ing)? (it|them|this|my \w+) (anywhere|away|to)|get(ting)? sent|go(es)? anywhere|leave (my|this) (device|phone|computer|laptop)|uploaded|upload(ing)? (my|it|them)|who (else )?can (see|read)|(does|can) any(one|body) (else )?(see|read)|stored|saved (online|anywhere|in the cloud)|on (a|your|the) server|in the cloud|is (this|it|my \w+) (safe|secure|private)|track(ing)? me|sell my)\b/;
  const PRIV_OBJ = /\b(notes?|data|chats?|messages?|info|information|stuff|conversations?|what i (say|type|tell you|write)|questions?|this|it|planner|grades?|marks?|tasks?|files?)\b/;
  function aboutMe(q, onDevice, name){
    const w = low(q), me = name || "your study companion";
    if (PRIV.test(w) && PRIV_OBJ.test(w))
      return onDevice
        ? "Your chats with me are answered by an AI model that runs right here on your device, so what you type and your notes aren't sent to an AI company to answer you. If you ask me to look something up, only the search words go to Wikipedia. Your planner is saved on this device, and synced to your Studyboard account if you use one."
        : "To answer you, your message and the planner details it needs (like the tasks or notes you ask about) are sent to the AI service set up in Studyboard, and it isn't posted anywhere else. Your planner is saved on this device, and synced to your Studyboard account if you use one. You can switch to on-device AI in AI settings if you'd rather keep chats on this device.";
    if (WHO.test(w))
      return onDevice
        ? `I'm ${me}, your Studyboard companion, not ChatGPT. I think with an AI model built into this device, so I can chat and help with your planner without sending your chats away.`
        : `I'm ${me}, your Studyboard companion, not ChatGPT. I think with the AI service set up in Studyboard, and I'm here to help with your classes, tasks and studying.`;
    return null;
  }
  // a joke asked for ("tell me a joke", "got any hospital jokes", "make me laugh", "another one"): one from here, on the topic they
  // name, never a refusal (small models say "I don't have any hospital jokes") and never the same one twice in a row
  const JOKES = {
    nurse: ["Why did the nurse need a red pen at work? In case she needed to draw blood.", "What do you call a nurse who tells jokes? A pun-ishing caregiver... I'll see myself to triage.", "Why did the nursing student bring a ladder to clinical? She heard the patient's care was going to the next level."],
    hospital: ["Why did the hospital hire a cardiologist for the band? They needed someone to keep the beat.", "Why do surgeons make great comedians? Their timing is incisive.", "What did the hospital bed say to the patient? Don't worry, I've got you covered."],
    anatomy: ["Why did the skeleton skip the party? He had no body to go with.", "What did the left ventricle say to the right? You complete me, but I do all the heavy lifting.", "Why are hearts so good at music? They've got great rhythm, and a lot of beats."],
    psych: ["How many therapists does it take to change a light bulb? Just one, but the bulb has to really want to change.", "Why did Freud bring a pencil to the party? To draw his own conclusions... unconsciously.", "What did the ego say to the id? Can you please take this down a notch."],
    history: ["Why were the early days of history called the Dark Ages? Because there were so many knights.", "Why did the history book look so sad? It had too many dates and not one of them called back.","What was the most popular dance in 1776? Indepen-dance."],
    chemistry: ["Why do chemists like nitrates so much? They're cheaper than day rates.", "I'd tell you a chemistry joke, but I know I wouldn't get a reaction.", "What did the oxygen say to the potassium? Oh K!"],
    study: ["Why did the student eat their homework? The teacher said it was a piece of cake.", "Why did the flashcard go to therapy? It had too many issues on both sides.", "What's a student's favourite kind of tree? Geometry."]
  };
  const JK = /\b(tell|give|got|know|have|hear|another|one more|share)\b[^.?!]{0,30}\bjokes?\b|\bjokes? (please|pls|plz)\b|^\s*(a\s+)?jokes?\s*[?!.]*$|\bmake me (laugh|smile)\b|\bcheer me up with a joke\b|\bsay something funny\b|\b(tell me|got|any) (a |any )?puns?\b/i;
  function joke(q, last){
    // ("another one" right after one of these)
    const w = low(q), again = /^\s*(another( one)?|one more|again|more|tell me another|do another)\s*[!?.]*$/i.test(w) && Object.values(JOKES).flat().some(j => String(last || "").includes(j.slice(0, 30)));
    if (!JK.test(w) && !again) return null;
    // ("another one": the same topic as the last joke)
    const lastK = again ? Object.keys(JOKES).find(k2 => JOKES[k2].some(j => String(last || "").includes(j.slice(0, 30)))) : "";
    const k = lastK ? lastK : /\b(nurs\w*|nclex|clinical|patient)\b/.test(w) ? "nurse" : /\b(hospital|doctor|surgeon|er|icu|medical)\b/.test(w) ? "hospital" : /\b(anatomy|a&p|heart|bone|skeleton|cardio|body)\b/.test(w) ? "anatomy" : /\b(psych\w*|freud|therap\w*|mental)\b/.test(w) ? "psych" : /\b(history|war|wwi|ww1|historical)\b/.test(w) ? "history" : /\b(chem\w*|science)\b/.test(w) ? "chemistry" : "";
    const pool = k ? JOKES[k] : Object.values(JOKES).flat(), fresh = pool.filter(j => !String(last || "").includes(j.slice(0, 30)));
    const list = fresh.length ? fresh : pool; return list[Math.floor(Math.random() * list.length)];
  }
  return {cantDo, risk, distress, riskReply, riskFollow, aboutMe, joke, CARE_RULE, integrity, INTEGRITY_RULE};
})();
