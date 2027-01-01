const fs=require("fs");
const dir="E:/高中系统工程/学业工作台/盘点/项目体系/状态";
let str=0,obj=0,arr=0,empty=0,other=0; const ex=[];
for(const f of fs.readdirSync(dir).filter(x=>x.endsWith(".json"))){const j=JSON.parse(fs.readFileSync(dir+"/"+f,"utf8")); const v=j.nextAction;
 if(v==null||v===""||(Array.isArray(v)&&!v.length)||(typeof v==="object"&&!Array.isArray(v)&&!Object.keys(v).length))empty++;
 else if(typeof v==="string"){str++; if(/无|暂|归档|待命/.test(v)&&ex.length<6)ex.push(f+": "+v.slice(0,60));}
 else if(Array.isArray(v))arr++; else if(typeof v==="object")obj++; else other++;}
console.log({str,obj,arr,empty,other}); console.log(ex.join("\n"));
