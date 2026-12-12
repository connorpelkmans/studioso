// node tests/dtn-sim/estimates.js <out dir>: how often the app's remaining time is under half (or over double) the true remaining time
const fs=require("fs"),D=process.argv[2];
for(const id of ["maya","jake","priya","marcus","sofia"]){
  const r=JSON.parse(fs.readFileSync(`${D}/${id}.json`));let n=0,under=0,over=0,big=[];
  for(const c of r.opens)for(const o of c.opens){const rk=(o.app.plan&&o.app.plan.ranked)||[];
    for(const x of rk){const tr=(o.truth||[]).find(t=>t.appId===x.id);if(!tr||tr.study||tr.rem<0.5||x.R==null)continue;n++;
      const q=x.R/tr.rem;if(q<0.5)under++;if(q>2)over++;if(q<0.34&&tr.TW>=5)big.push(`d${c.d} ${tr.title} TW${tr.TW} app ${x.R} true ${tr.rem}`)}}
  console.log(id,"pairs",n,"app<half",under,"app>double",over);[...new Set(big)].slice(0,8).forEach(b=>console.log("   ",b));
}
