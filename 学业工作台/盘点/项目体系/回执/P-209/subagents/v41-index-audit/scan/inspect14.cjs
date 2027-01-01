const fs=require("fs");
const H="E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-209/互通/";
const J=p=>JSON.parse(fs.readFileSync(H+p,"utf8"));
const v1=J("v1/data/数据互通索引.json");
const u=J("v4/data/统一查询索引-v4.json");
const mc=new Set(v1.modelCards.map(m=>m.id));
const meth=new Set(v1.methodCards.map(m=>m.id));
const kc=new Set(v1.knowledgeCards.map(k=>k.knowledgeCardId));
let bad=0; const ex=[];
for(const [qid,q] of Object.entries(u.byQuestionId)){
 const l=q.bank&&q.bank.links||{};
 for(const id of (l.modelCardIds||[])) if(!mc.has(id)){bad++;if(ex.length<5)ex.push(qid+":modelCardIds "+id);}
 if(l.methodCardId && !meth.has(l.methodCardId)){bad++;if(ex.length<5)ex.push(qid+":methodCardId "+l.methodCardId);}
 for(const id of (l.p206KnowledgeCards||[])) if(!kc.has(id) && !/^P206-EXAM-/.test(id)){bad++;if(ex.length<5)ex.push(qid+":p206KnowledgeCards "+id);}
}
console.log("bank.links bad:",bad,ex.join(" | "));
// nextAction top-level
const dir="E:/高中系统工程/学业工作台/盘点/项目体系/状态";
let n=0; for(const f of fs.readdirSync(dir).filter(x=>x.endsWith(".json"))){try{const j=JSON.parse(fs.readFileSync(dir+"/"+f,"utf8")); if(j.nextAction && String(j.nextAction).trim())n++;}catch(e){}}
console.log("top-level non-empty nextAction:",n);
// current v4 report + latest mtimes
const r=J("v4/reports/verify-report.json");
console.log("report:",r.passed+"/"+r.total,"fail",r.failed,"mtime",fs.statSync(H+"v4/reports/verify-report.json").mtime.toISOString());
console.log("newest v4 files:");
function walk(d){let out=[];for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=d+"/"+e.name;if(e.isDirectory())out=out.concat(walk(p));else out.push([fs.statSync(p).mtimeMs,p]);}return out;}
walk(H+"v4").sort((a,b)=>b[0]-a[0]).slice(0,5).forEach(([t,p])=>console.log(new Date(t).toISOString(),p.replace(H,"")));
