// A fourth set, written after every change to the checker and scored once, untouched: long rambling slides on topics the other sets
// don't cover. Its score is what tests/notes-check.test.js reports as the checker's honest accuracy.
const A = "so um the industrial revolution started in britain around seventeen sixty and the big thing was steam power james watt improved the steam engine and suddenly factories could be built anywhere not just next to rivers";
const B = "okay so our app is called study buddy and it matches you with someone in your class who's studying the same thing we tested it with forty students and like eighty percent said they'd use it again";
const C = "so the immune system has two main parts the innate part which is your first line of defence it reacts straight away and then the adaptive part which takes longer but it remembers the germ for next time";
const D = "um yeah so in the book the main character gatsby throws these huge parties because he wants daisy to notice him and the green light at the end of her dock is like a symbol of his dream";
const E = "for our budget we're asking for about two thousand pounds most of it goes on equipment and the rest on travel we think we can raise some of it ourselves with a bake sale";
module.exports = [
  {n: "Began in Britain around 1760", s: A, y: true},
  {n: "Steam power was the key invention", s: A, y: true},
  {n: "James Watt improved the steam engine", s: A, y: true},
  {n: "Factories no longer had to be near rivers", s: A, y: true},
  {n: "Child labour was common in factories", s: A, y: false},
  {n: "Cities grew rapidly as people moved for work", s: A, y: false},
  {n: "Study Buddy pairs students in the same class", s: B, y: true},
  {n: "Tested with 40 students", s: B, y: true},
  {n: "80% would use it again", s: B, y: true},
  {n: "It's free to download", s: B, y: false},
  {n: "Works on iPhone and Android", s: B, y: false},
  {n: "Two parts: innate and adaptive", s: C, y: true},
  {n: "Innate immunity responds immediately", s: C, y: true},
  {n: "Adaptive immunity is slower but has memory", s: C, y: true},
  {n: "White blood cells attack pathogens", s: C, y: false},
  {n: "Vaccines use the adaptive system", s: C, y: false},
  {n: "Gatsby throws parties to attract Daisy", s: D, y: true},
  {n: "The green light symbolises his dream", s: D, y: true},
  {n: "Nick Carraway is the narrator", s: D, y: false},
  {n: "The story is set in the 1920s", s: D, y: false},
  {n: "We need £2,000", s: E, y: true},
  {n: "Most of the money is for equipment", s: E, y: true},
  {n: "We'll fundraise part of it ourselves", s: E, y: true},
  {n: "The school has already agreed to help", s: E, y: false},
  {n: "Any money left over goes to charity", s: E, y: false},
];
