const fs=require("fs");
const base="E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-209/互通/";
for(const v of ["v2","v3","v4"]){
 const r=JSON.parse(fs.readFileSync(base+v+"/reports/verify-report.json","utf8"));
 console.log(v,"verify:",r.total+" checks pass="+r.passed+" fail="+r.failed,"at",r.at||r.generatedAt);
 if(r.failures&&r.failures.length) console.log("  FAILS:",JSON.stringify(r.failures.slice(0,8),null,1).slice(0,2000));
 if(r.volatile) console.log("  volatile:",r.volatile.count, JSON.stringify(r.volatile.drifted?.slice(0,5)));
}
const pins=JSON.parse(fs.readFileSync(base+"v4/channels/_基线-pins-v4.json","utf8"));
console.log("v4 pins count",pins.count,"files",pins.files.length);
const qm=pins.files.filter(f=>/question-map/.test(f.path));
console.log("pins question-map:",JSON.stringify(qm,null,1));
const v2pins=JSON.parse(fs.readFileSync(base+"v2/channels/_基线-pins.json","utf8"));
console.log("v2 pins type:",Array.isArray(v2pins.files)?"files[]":Object.keys(v2pins));
const v2qm=(v2pins.files||[]).filter(f=>/question-map/.test(f.path));
console.log("v2 pins question-map:",JSON.stringify(v2qm));
