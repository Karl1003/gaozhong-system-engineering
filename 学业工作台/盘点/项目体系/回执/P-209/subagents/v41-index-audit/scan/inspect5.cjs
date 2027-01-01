const fs=require('fs');
const base="E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-209/互通/";
function J(p){return JSON.parse(fs.readFileSync(base+p,'utf8'));}
const v1=J("v1/data/数据互通索引.json");
console.log("V1 index top:",Object.keys(v1));
for(const k of Object.keys(v1)){const v=v1[k]; if(Array.isArray(v))console.log(" ",k,"array",v.length); else if(v&&typeof v==="object")console.log(" ",k,"obj",Object.keys(v).slice(0,15)); else console.log(" ",k,"=",String(v).slice(0,100));}
const q0=v1.questions[0]; console.log("v1 q[0] keys:",Object.keys(q0));
console.log("v1 q[0].source:",JSON.stringify(q0.source));
console.log("v1 q[0].links:",JSON.stringify(q0.links).slice(0,500));
console.log("kc[0]:",JSON.stringify(v1.knowledgeCards[0]).slice(0,500));
console.log("mc[0]:",JSON.stringify(v1.modelCards[0]).slice(0,600));
console.log("methodCards n=",v1.methodCards?.length, JSON.stringify(v1.methodCards?.[0]).slice(0,300));
const layer=J("v1/data/学习吸收层.json");
console.log("LAYER top:",Object.keys(layer));
for(const k of Object.keys(layer)){const v=layer[k]; if(Array.isArray(v))console.log(" ",k,"array",v.length, JSON.stringify(v[0]).slice(0,220)); else if(v&&typeof v==="object")console.log(" ",k,"obj",Object.keys(v).slice(0,10)); else console.log(" ",k,"=",String(v).slice(0,80));}
