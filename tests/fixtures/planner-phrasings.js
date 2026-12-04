// A student's planner and the ways students ask about it, for tests/planner-phrasings.e2e.js
const seed = (() => {
  return function(){
  const d = k => { const x = new Date(); x.setDate(x.getDate() + k); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };
  const T = (id, title, due, o) => Object.assign({id, title, due, status: "todo", type: "Assignment", priority: "med", created: 1}, o || {});
  return {v: 2, updated: 1, files: [], notes: [], settings: {},
    courses: [
      {id: "bio", name: "Anatomy & Physiology I", code: "BIOL 1200", color: "#2E9E6E", instructor: "Dr. Priya Raman",
        meetings: [{id: "m1", kind: "Lecture", days: [2, 4], start: "09:00", end: "10:20", where: "Room 214"}, {id: "m2", kind: "Lab", days: [4], start: "13:30", end: "16:20", where: "Science Lab B"}, {id: "m3", kind: "Office Hours", days: [3], start: "14:00", end: "15:00", where: "Office 5"}]},
      {id: "psy", name: "Intro to Psychology", code: "PSYC 1010", color: "#E0663B", instructor: "Prof. Alan Okafor",
        meetings: [{id: "m4", kind: "Lecture", days: [1, 3, 5], start: "11:30", end: "12:20", where: "Hall C 101"}]},
      {id: "eng", name: "English Composition", code: "ENGL 1101", color: "#3B6FE0", instructor: "Ms. Dana Wells",
        meetings: [{id: "m5", kind: "Lecture", days: [2, 4], start: "14:00", end: "15:15", where: "Humanities 310"}]},
      {id: "mat", name: "Calculus I", code: "MATH 1500", color: "#8A4FD8", meetings: [{id: "m6", kind: "Lecture", days: [1, 3, 5], start: "08:30", end: "09:20", where: "Math 120"}]}],
    tasks: [
      T("t1", "Lab 5: Special Senses", d(2), {courseId: "bio", type: "Lab", time: "23:59"}),
      T("t2", "A&P Midterm 2", d(9), {courseId: "bio", type: "Exam", time: "09:00", priority: "high"}),
      T("t3", "Chapter 12 Reading", d(1), {courseId: "bio", type: "Reading"}),
      T("t4", "Psych Quiz 3", d(4), {courseId: "psy", type: "Quiz"}),
      T("t5", "Research Paper Outline", d(-2), {courseId: "eng", type: "Assignment", priority: "high"}),
      T("t6", "Argumentative Essay Draft", d(6), {courseId: "eng", type: "Essay"}),
      T("t7", "Problem Set 7", d(0), {courseId: "mat", type: "Assignment", time: "17:00"}),
      T("t8", "Calc Final Exam", d(20), {courseId: "mat", type: "Exam"}),
      T("t9", "Psych Journal 4", d(3), {courseId: "psy", type: "Assignment"}),
      T("t10", "Buy lab coat", d(5), {type: "Personal"}),
      T("d1", "Psych Quiz 1", d(-20), {courseId: "psy", type: "Quiz", status: "done", mark: {got: 17, outOf: 20}}),
      T("d2", "Psych Quiz 2", d(-10), {courseId: "psy", type: "Quiz", status: "done", mark: {got: 14, outOf: 20}}),
      T("d3", "A&P Midterm 1", d(-15), {courseId: "bio", type: "Exam", status: "done", mark: {got: 61, outOf: 100}}),
      T("d4", "Lab 4: Nervous System", d(-6), {courseId: "bio", type: "Lab", status: "done", mark: {got: 9, outOf: 10}}),
      T("d5", "Problem Set 6", d(-7), {courseId: "mat", type: "Assignment", status: "done", mark: {got: 45, outOf: 50}}),
      T("d6", "Personal Narrative", d(-12), {courseId: "eng", type: "Essay", status: "done", mark: {got: 38, outOf: 50}}),
      T("d7", "Problem Set 5", d(-14), {courseId: "mat", type: "Assignment", status: "done"})],
    events: [{id: "e1", title: "Bookstore Shift", date: d(1), start: "16:00", end: "20:00", where: "Campus Bookstore"},
      {id: "e2", title: "Bio Study Group", date: d(3), start: "18:00", end: "19:30", where: "Library Room 2"},
      {id: "e3", title: "Dentist Appointment", date: d(5), start: "10:00", end: "11:00", where: ""}],
    decks: [{id: "k1", name: "Cranial Nerves", created: 1, cards: [{id: "c1", front: "CN I", back: "Olfactory", box: 0, due: "", seen: 0, right: 0, wrong: 0}, {id: "c2", front: "CN II", back: "Optic", box: 1, due: d(-1), seen: 3, right: 1, wrong: 2}]},
      {id: "k2", name: "Psych Terms", created: 2, cards: [{id: "c3", front: "Classical conditioning", back: "Learning by association", box: 2, due: d(10), seen: 4, right: 4, wrong: 0}]}]};
  };
})();
const asked = `
# due / deadlines
what's due today
whats due today
what do i have due today
anything due today?
is anything due tomorrow
what's due tomorrow
whats due this week
what do i have due this week
what's due next week
what's due on friday
what is due friday
due dates this week
upcoming deadlines
what are my upcoming deadlines
what deadlines do i have coming up
what's my next deadline
when is my next assignment due
what's due soonest
what's due first
what's the next thing due
anything overdue?
what's overdue
what am i behind on
did i miss anything
what did i miss
what's late
what do i still need to do
what's left to do
what do i have left this week
what homework do i have
do i have homework tonight
what homework is due tomorrow
what assignments do i have
list my assignments
show me my tasks
what's on my to do list
whats on my plate
what do i need to get done today
what should i get done today
what's due in psych
what's due for bio
what do i have for english
anything due in calc this week
what's left in a&p
what assignments are due in biol 1200
when is lab 5 due
when's the lab 5 due
when is the essay draft due
when is my research paper outline due
when is problem set 7 due
what time is problem set 7 due
is the psych journal due this week
how long do i have until the essay is due
how many days until lab 5 is due
due date for the argumentative essay
# exams
when is my next exam
when's my next test
when is the a&p midterm
when is my bio midterm
when is midterm 2
when is the calc final
when's my calc final
what exams do i have coming up
any exams this week
do i have any tests next week
how many exams do i have
how many days until my midterm
how long until the calc final
when is my next quiz
when is psych quiz 3
do i have a quiz this week
what's my next exam
what exam is next
when are my finals
# schedule / classes
what classes do i have today
what classes do i have tomorrow
do i have class today
do i have class tomorrow
do i have class on friday
what's my schedule today
what's my schedule for tomorrow
whats my schedule this week
what does my day look like
what does tomorrow look like
what does my week look like
what's on today
what's on tomorrow
what's happening today
what's on my calendar today
what's on my calendar this week
what do i have on thursday
what's on friday
am i free tonight
am i free tomorrow afternoon
am i busy on saturday
when is my next class
what's my next class
where is my next class
where is my bio lab
where is psych
what room is english in
what room is my calc class
what time is my psych lecture
when do i have lab
what time is lab on thursday
when does english meet
what days is calc
when is a&p lecture
what time does my first class start tomorrow
when am i done with class today
what time is my last class today
how many classes do i have today
who teaches psych
who's my bio professor
who is my english teacher
what's dr raman's office hours
when are office hours for bio
when is the study group
when is my dentist appointment
when do i work next
when is my next shift
what time is my shift tomorrow
# grades
what are my grades
how are my grades
what's my grade in psych
whats my bio grade
what's my average
what's my gpa
what's my overall grade
how am i doing in a&p
how am i doing in school
how am i doing
am i passing bio
am i failing anything
am i failing any classes
which class am i doing worst in
what's my lowest grade
what's my best class
what's my highest grade
what did i get on psych quiz 2
what did i get on the a&p midterm
what was my mark on lab 4
how did i do on the personal narrative
what do i need on the final to pass
what do i need to get an a in psych
what grade do i need on midterm 2
is my grade in english good
# counts and workload
how many assignments do i have
how many tasks do i have left
how many things are due this week
how much work do i have this week
what's my busiest day
which day is busiest this week
how busy is my week
how many classes am i taking
what classes am i taking
what courses am i in
list my courses
# flashcards
do i have cards to review
how many cards are due
what should i review
which deck should i study
how many flashcards do i have
what decks do i have
# priorities and planning
what should i work on first
what should i do first
what should i do now
what's most urgent
what's my top priority
what should i study tonight
what should i focus on this week
what's important this week
what am i working on
make me a plan for today
how should i plan my week
# misc planner
what's my next event
what events do i have this week
anything coming up
what's coming up
what's coming up this week
anything important this week
what's next
what's next for me
do i have anything tonight
do i have anything after class today
when is my next free day
when do i have time to study
what time do i have free tomorrow
yo whats due
what's due rn
what do i got due this week
whats due monday
what's due by sunday
is anything due this weekend
anything due before the midterm
do i have anything due tomorrow morning
when's lab 5
when's the essay due
when is the psych quiz
whens my next exam
when do i take the a&p midterm
how many days till the calc final
how much time do i have before midterm 2
is problem set 7 due today
is lab 5 due tomorrow
did i finish problem set 6
have i done the personal narrative
what's my psych grade rn
what's my grade in calc
what is my current grade in english
do i have an a in calc
what's my letter grade in bio
how did i do on quiz 1
what did i get on psych quiz 1
my score on problem set 6
what's my class schedule
my schedule tomorrow
what time is class tomorrow
what time do i have class on monday
what classes do i have monday
do i have bio today
is there class on saturday
when is my next lab
when's my next psych class
where's my english class
what building is bio in
what time does english start
what time does calc end
when does my last class end today
do i have time to study tonight
when can i study tomorrow
when am i free this weekend
what's on this weekend
what's my week look like
whats happening this week
what do i have going on tomorrow
anything on my calendar tomorrow
what do i have after my shift
when's my study group
when is my next appointment
what's my next thing
whats next on my calendar
how many cards do i have due
which deck needs work
how many decks do i have
how many tasks are overdue
what's overdue in english
what's left for psych
what else do i need to do this week
what's due for calc
show my assignments for bio
what assignments are left
what readings do i have
any labs due this week
what essays do i have due
what should i do next
what should i work on tonight
help me plan my week
what should i prioritize
`.split("\n").map(x => x.trim()).filter(x => x && !x.startsWith("#"));
const subject = `
how does the heart work
what is the schedule of reinforcement
what is free will
how long does it take light to reach earth
how many bones are in the human body
what's the difference between a lab and a lecture
what is a final exam
explain classical conditioning
what is the function of the cranial nerves
how does an essay outline work
what are office hours
how many days are in a year
what's the capital of france
who wrote the odyssey
what is the time complexity of quicksort
when did world war 2 end
when is the next solar eclipse
what does calculus study
what is the psych definition of schema
how do i write a good thesis statement
what is a midterm
what is homeostasis
how many chambers does the heart have
what events led to the french revolution
what is due process
when is a function continuous
what time zone is london in
how long is a light year
`.split("\n").map(x => x.trim()).filter(Boolean);
module.exports = {seed, asked, subject};
