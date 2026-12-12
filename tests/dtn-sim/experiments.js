// node tests/dtn-sim/experiments.js: one-course repros of each Do This Next root cause (DO-THIS-NEXT-REVIEW.md, section 5)
const http=require("http"),fs=require("fs"),path=require("path");
const root=path.join(__dirname,"..","..");const {chromium}=require(path.join(root,"tests","pw"));
const server=http.createServer((q,s)=>{let p=decodeURIComponent(new URL(q.url,"http://x").pathname);if(p==="/")p="/index.html";const f=path.join(root,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){s.writeHead(404);s.end();return}s.writeHead(200,{"content-type":f.endsWith(".js")?"text/javascript":f.endsWith(".html")?"text/html":f.endsWith(".css")?"text/css":"application/octet-stream"});fs.createReadStream(f).pipe(s)});
const TODAY="2027-03-10",NOW=new Date("2027-03-10T15:00:00Z");
const add=(d,n)=>new Date(Date.parse(d+"T00:00:00Z")+n*864e5).toISOString().slice(0,10);
const T=(id,o)=>Object.assign({id,title:id,courseId:"c1",type:"Assignment",due:add(TODAY,5),time:"23:59",start:"",priority:"med",status:"todo",notes:"",hours:null,weight:null,checklist:[],pct:0,dependsOn:[],history:[],created:1,order:1},o);
const course=(o)=>Object.assign({id:"c1",name:"Course One",code:"C 101",color:"#3B6FE0",meetings:[{id:"m1",kind:"Lecture",days:[1,3],start:"09:00",end:"10:15"}],links:[],classDates:{from:"2027-01-11",until:"2027-04-30"}},o);
const exps={
  estimate:{courses:[course()],tasks:[T("Worksheet A",{status:"done",focusMin:60,doneAt:1,due:add(TODAY,-20)}),T("Worksheet B",{status:"done",focusMin:50,doneAt:1,due:add(TODAY,-13)}),T("Worksheet C",{status:"done",focusMin:70,doneAt:1,due:add(TODAY,-6)}),T("Research Essay (25%)",{weight:25,due:add(TODAY,10)}),T("Worksheet D",{weight:1,due:add(TODAY,4)})]},
  estimateNoHistory:{courses:[course()],tasks:[T("Research Essay (25%)",{weight:25,due:add(TODAY,10)})]},
  catShare:{courses:[course({grading:{cats:[{cat:"Exam",w:40,by:"eq"},{cat:"Assignment",w:60,by:"eq"}]}})],tasks:[T("Unit 4 Test",{type:"Exam",due:add(TODAY,3),time:"09:00"}),T("HW 1",{due:add(TODAY,2)}),T("HW 2",{due:add(TODAY,6)})]},
  catShareSchoolSite:{courses:[course({grading:{cats:[{cat:"Exam",w:40,by:"eq"},{cat:"Assignment",w:60,by:"eq"}]}})],tasks:[T("Unit 4 Test",{type:"Exam",due:add(TODAY,3),time:"09:00",cv:{id:"91"}}),T("HW 1",{due:add(TODAY,2),cv:{id:"92"}}),T("HW 2",{due:add(TODAY,6),cv:{id:"93"}})]},
  takeHome:{courses:[course()],tasks:[T("Online Exam 2",{type:"Exam",weight:15,due:add(TODAY,2),remote:"yes",remoteSrc:"user",remoteWhy:"You set this",remoteAt:1,focusMin:300,workLog:[{id:"w1",d:add(TODAY,-1),m:300,k:"focus",at:1}]})]},
  termOver:{courses:[course({classDates:{from:"2027-01-11",until:add(TODAY,-2)}})],tasks:[T("Final Portfolio",{weight:40,due:add(TODAY,-1),late:"penalty",latePen:5}),T("Reflection",{weight:2,due:add(TODAY,1)})]},
  tierVsExam:{courses:[course()],tasks:[T("Workbook p.40",{weight:0.5,due:add(TODAY,-1),late:"penalty",latePen:10,hours:0.75}),T("Chem Unit Test",{type:"Exam",weight:20,due:add(TODAY,1),time:"09:00"})]},
  bigDueVsExam:{courses:[course()],tasks:[T("Final Portfolio",{weight:40,due:add(TODAY,0),late:"penalty",latePen:5,hours:9}),T("Calc Final Exam",{type:"Exam",weight:25,due:add(TODAY,1),time:"08:00"}),T("Reflection 9",{weight:1,due:add(TODAY,3),hours:1})]},
  bigDueSqueezed:{courses:[course()],tasks:[T("Final Portfolio",{weight:40,due:add(TODAY,0),late:"penalty",latePen:5,hours:9}),T("Calc Final Exam",{type:"Exam",weight:25,due:add(TODAY,1),time:"08:00"}),T("Psych Exam 4",{type:"Exam",weight:22,due:add(TODAY,2),time:"10:00"}),T("Bio Lab Final",{weight:15,due:add(TODAY,4),hours:6}),T("Stats Project",{weight:20,due:add(TODAY,5),hours:8})]},
  lateOpener:{at:"22:10",courses:[course()],tasks:[T("Reading Check",{weight:0.5,due:add(TODAY,0),hours:0.5}),T("History Unit Test",{type:"Exam",weight:15,due:add(TODAY,1),time:"10:00"})]},
};
(async()=>{
  await new Promise(r=>server.listen(0,r));const base=`http://127.0.0.1:${server.address().port}/`;
  const b=await chromium.launch();
  for(const [name,e] of Object.entries(exps)){
    const seed={v:2,updated:1,notes:[],decks:[],files:[],events:[],settings:{dailyHours:3,grades:{prompt:true}},courses:e.courses,tasks:e.tasks};
    const ctx=await b.newContext({timezoneId:"UTC",serviceWorkers:"block"});
    await ctx.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()),r=>r.fulfill({status:503,body:""}));
    await ctx.addInitScript(s=>{window.__SB_TEST=true;localStorage.setItem("coursework:v2",s);localStorage.setItem("sb:onboarded","1");localStorage.setItem("studioso:welcomed","1");localStorage.setItem("studyboard:tour","done");localStorage.setItem("studioso:sb",JSON.stringify("local"));},JSON.stringify(seed));
    const pg=await ctx.newPage();const when=e.at?new Date(TODAY+"T"+e.at+":00Z"):NOW;await pg.clock.install({time:when});await pg.goto(base);
    await pg.waitForFunction(()=>window.__sbPlan&&document.querySelector(".focus, #view"),null,{timeout:30000});await pg.waitForTimeout(500);
    const out=await pg.evaluate(()=>{const P=window.__sbPlan();const nu=document.querySelector(".focus .next-up");return {th:P.th,next:P.next&&(P.next.title||P.next),ranked:P.ranked.slice(0,6).map(x=>`${x.title} R=${Math.round(x.R*100)/100} W=${Math.round(x.W*100)/100} a=${x.alloc} s=${Math.round(x.score)}${x.tier?" TIER":""} | ${(x.reasons||[]).slice(0,2).join(" / ")}`),nu:nu?nu.innerText.replace(/\s+/g," ").slice(0,220):null}});
    console.log("\n### "+name+"  th="+out.th);console.log("DTN:",out.nu);out.ranked.forEach(r=>console.log("  ",r));
    await ctx.close();
  }
  await b.close();server.close();
})();
