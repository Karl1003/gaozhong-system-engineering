const fs=require("fs");
const p="E:/高中系统工程/学业工作台/content/learning/question-map.json";
const j=JSON.parse(fs.readFileSync(p,"utf8"));
console.log("top:",Object.keys(j));
for(const k of Object.keys(j)){const v=j[k]; if(Array.isArray(v))console.log(k,"array",v.length, JSON.stringify(v[0]).slice(0,400)); else if(v&&typeof v==="object")console.log(k,"obj keys",Object.keys(v).slice(0,12)); else console.log(k,"=",v);}
