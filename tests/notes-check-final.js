// A third set, written after all tuning and never tuned on: long, rambling slides with fillers and several points each, the way a
// real rehearsal sounds. tests/notes-check.test.js reports its score separately as the honest measure.
const T1 = "okay so um this slide is about the causes of world war one so basically there were four main causes people remember them as main which stands for militarism alliances imperialism and nationalism and the spark was when archduke franz ferdinand got shot in sarajevo in nineteen fourteen";
const T2 = "so for our method we um we gave a survey to sixty students in year nine and we asked them how many hours they spent on screens each day and then we compared that with their grades from last term";
const T3 = "right so the water cycle starts when the sun heats up water in the oceans and it turns into vapour that rises and then it cools down and forms clouds";
const T4 = "so what does this all mean well um basically our results show that the more time students spend on their phones the lower their grades tend to be although we can't say one causes the other";
const T5 = "our business idea is a reusable coffee cup that you can fold up and keep in your bag we'd sell it for about twelve dollars mostly to university students";
module.exports = [
  {n: "Four main causes: militarism, alliances, imperialism, nationalism", s: T1, y: true},
  {n: "The assassination of Franz Ferdinand in 1914 triggered the war", s: T1, y: true},
  {n: "Germany invaded Belgium which brought Britain into the war", s: T1, y: false},
  {n: "Surveyed 60 Year 9 students", s: T2, y: true},
  {n: "Asked about daily screen time", s: T2, y: true},
  {n: "Compared screen time with last term's grades", s: T2, y: true},
  {n: "The survey was anonymous", s: T2, y: false},
  {n: "Got permission from parents first", s: T2, y: false},
  {n: "The sun heats water and it evaporates", s: T3, y: true},
  {n: "Vapour condenses into clouds as it cools", s: T3, y: true},
  {n: "Precipitation returns water to the ground as rain or snow", s: T3, y: false},
  {n: "Water collects in rivers, lakes and oceans", s: T3, y: false},
  {n: "More phone time is linked to lower grades", s: T4, y: true},
  {n: "Correlation is not causation", s: T4, y: true},
  {n: "Phones should be banned in class", s: T4, y: false},
  {n: "Our product is a foldable, reusable coffee cup", s: T5, y: true},
  {n: "It will cost $12", s: T5, y: true},
  {n: "Target market: university students", s: T5, y: true},
  {n: "Made from recycled silicone", s: T5, y: false},
  {n: "We'll sell it online and in campus shops", s: T5, y: false},
];
