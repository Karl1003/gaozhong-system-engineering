const fs=require("fs");
const base="E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-209/互通/";
function J(p){return JSON.parse(fs.readFileSync(base+p,"utf8"));}
const six=J("v3/data/六科运行桥-v3.json");
console.log("SIX entry SX-4-4:",JSON.stringify(six.byUnitId["SX-4-4"],null,1).slice(0,1800));
const dl=J("v3/data/深链接口桥-v3.json");
console.log("DL link[0]:",JSON.stringify(dl.byUnitId["SX-4-4"].links[0],null,1));
console.log("DL gap[0]:",JSON.stringify((dl.byUnitId["SX-4-4"].gaps||[])[0],null,1));
const tb=J("v3/data/工具实验桥-v3.json");
console.log("TOOL graph:",JSON.stringify(tb.targets.find(t=>t.targetId==="graph"),null,1));
console.log("TOOL null-id sample:",JSON.stringify(tb.targets.find(t=>t.targetId===null),null,1).slice(0,700));
const v3i=J("v3/data/互通扩展索引-v3.json");
console.log("v3 byTargetId keys n=",Object.keys(v3i.byTargetId||{}).length, Object.keys(v3i.byTargetId||{}).slice(0,8));
const qm=JSON.parse(fs.readFileSync("E:/高中系统工程/学业工作台/content/learning/question-map.json","utf8"));
console.log("QM counts:",JSON.stringify(qm.counts,null,1));
const gkEnt=qm.entries.filter(e=>/^GK2026-/.test(e.id));
console.log("GK entries:",gkEnt.length, "status dist:",gkEnt.reduce((a,e)=>{a[e.status]=(a[e.status]||0)+1;return a;},{}));
const gkUn=qm.unmapped.filter(u=>/^GK2026-/.test(u.id));
console.log("GK unmapped:",gkUn.length);
