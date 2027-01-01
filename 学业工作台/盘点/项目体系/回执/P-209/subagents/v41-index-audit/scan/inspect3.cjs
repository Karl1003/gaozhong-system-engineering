const fs=require('fs');
const base="E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-209/互通/";
function J(p){return JSON.parse(fs.readFileSync(base+p,'utf8'));}
const v2i=J("v2/data/互通扩展索引-v2.json");
console.log("V2 index top:",Object.keys(v2i));
const q=v2i.byQuestionId["GK2026-SX-06"];
console.log("v2 q SX-06:",JSON.stringify(q,null,1).slice(0,3000));
const rel=J("v2/data/回炉接口桥-v2.json");
console.log("RELEARN top:",Object.keys(rel));
const ev=J("v2/data/证据接口桥-v2.json");
console.log("EVIDENCE top:",Object.keys(ev));
const ex=J("v2/data/考法接口桥-v2.json");
console.log("EXAM top:",Object.keys(ex));
console.log("exam.p401 keys:",Object.keys(ex.p401||{}));
console.log("readiness[0]:",JSON.stringify((ex.p401.readiness||[])[0]));
console.log("p206 keys:",Object.keys(ex.p206||{}),"entries",(ex.p206.entries||[]).length);
