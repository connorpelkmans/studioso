// One letter per question, in the order the model wrote them, judged against the course's assignments and study guide
// (sample-data.js). Rated by reading each question; see docs/teach-back-question-quality.md for the rubric.
//   U  useful: makes the student explain or apply a specific idea the exam (or an assignment) will test, without giving it away
//   P  partly: right idea, but it hands over the answer, is vague ("how do X work together"), or only asks to restate a card
//   W  weak: a definition or recall prompt ("What is the functional unit…", "What is the first step…"), or a repeat
//   X  wrong: a false premise or garbled text that would mislead the student
// "-" marks a run where the app would show no questions (the mismatch box) - its questions are still rated.
module.exports = {
  haiku: {
    "bio-skeletal@3": "UPP", "bio-skeletal@10": "UUPUUUPUPU",
    "bio-muscular@3": "UUP", "bio-muscular@10": "UUPWPUUPUU",
    "bio-nervous@3": "PUP", "bio-nervous@10": "PUUUUUPUUU",
    "chem-limiting@3": "UUP", "chem-limiting@10": "UUWUUPUPUU",
    "chem-thermo@3": "UPU", "chem-thermo@10": "UPPUUUUPPU",
    "hist-progressive@3": "UUP", "hist-progressive@10": "UPPUUPPWUU",
    "hist-newdeal@3": "UPU", "hist-newdeal@10": "UPUUUPUUUU",
  },
  gemma: {
    "bio-skeletal@3": "PWP", "bio-skeletal@10": "PWWPPWWPWW",
    "bio-muscular@3": "UUU", "bio-muscular@10": "WPPPPWWPPU",
    "bio-nervous@3": "PPU", "bio-nervous@10": "PPUUPUPPUP",
    "chem-limiting@3": "UXU", "chem-limiting@10": "UPWUWWUUWW",
    "chem-thermo@3": "PPU", "chem-thermo@10": "PWWPUWUWUW",
    "hist-progressive@3": "PPU", "hist-progressive@10": "PPPUPPPPWU",
    "hist-newdeal@3": "PUP", "hist-newdeal@10": "PUPPPWUWPP",
  },
  haiku2: {
    "bio-skeletal@3": "UUU", "bio-skeletal@10": "UUUUUPUUUU",
    "bio-muscular@3": "UUU", "bio-muscular@10": "UUUUUUUUUU",
    "bio-nervous@3": "UUU", "bio-nervous@10": "UUUUUUUUPU",
    "chem-limiting@3": "UUU", "chem-limiting@10": "UUUUPUUU",
    "chem-thermo@3": "UUU", "chem-thermo@10": "UUUUUUUUUP",
    "hist-progressive@3": "UUU", "hist-progressive@10": "UUUUUUUPUU",
    "hist-newdeal@3": "UUU", "hist-newdeal@10": "UPUUUUUUUU",
  },
  gemma2: {
    "bio-skeletal@3": "PPU", "bio-skeletal@10": "PWWUPPWPPW",
    "bio-muscular@3": "UUP", "bio-muscular@10": "PPWPXWPPXU",
    "bio-nervous@3": "XPU", "bio-nervous@10": "PPUPUPUPUW",
    "chem-limiting@3": "UPP", "chem-limiting@10": "UWPPUWWUPP",
    "chem-thermo@3": "XUU", "chem-thermo@10": "PPWUPWPWW",
    "hist-progressive@3": "UUU", "hist-progressive@10": "UPUUUPPUPU",
    "hist-newdeal@3": "PPU", "hist-newdeal@10": "PUPUUUUUPU",
  },
};
