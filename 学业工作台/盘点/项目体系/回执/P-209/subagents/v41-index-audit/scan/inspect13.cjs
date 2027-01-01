const fs=require("fs");
const H="E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-209/互通/";
const J=p=>JSON.parse(fs.readFileSync(H+p,"utf8"));
const c5=J("v4/channels/content-resource/channel.json");
const au=c5.summary.audits;
const auRes=au.resourceSection,auReg=au.typesRegistry,auLab=au.sectionLabs,auUn=au.unassigned;
const auOk = !!auRes && typeof auRes.total==="number" && Array.isArray(auRes.wrongSection) && auRes.wrongSection.length===auRes.wrongSectionCount
 && !!auReg && Array.isArray(auReg.missingInTypes) && auReg.missingInTypes.length===auReg.missingCount && auReg.registeredCount+auReg.missingCount===auReg.mapSectionCount
 && !!auLab && typeof auLab.links==="number" && Array.isArray(auLab.unboundUnits) && Array.isArray(auLab.unindexedSecIds)
 && !!auUn && typeof auUn.recordCount==="number" && typeof auUn.staleSourceFileCount==="number";
console.log("1.14 auOk now =",auOk);
const r=J("v4/reports/verify-report.json");
console.log("report mtime check via fs:",fs.statSync(H+"v4/reports/verify-report.json").mtime.toISOString(),"at",r.at,"fail",r.failed);
// nextAction count
const dir="E:/高中系统工程/学业工作台/盘点/项目体系/状态";
let n=0,total=0; for(const f of fs.readdirSync(dir).filter(x=>x.endsWith(".json"))){total++; try{const j=JSON.parse(fs.readFileSync(dir+"/"+f,"utf8")); if(j.nextAction||(j.status&&j.status.nextAction))n++;}catch(e){}}
console.log("状态 total",total,"with nextAction(top-level or status.):",n);
// unused SRC keys in build
const b=fs.readFileSync(H+"v4/build.mjs","utf8");
for(const k of ["v2Contract","v2Proposals","v3Contract","v3Proposals","v3Stage"]){
 const uses=(b.match(new RegExp("SRC\\."+k+"\\b","g"))||[]).length;
 console.log("SRC."+k+" uses:",uses);
}
// listKinds usage
const {execSync}=require("child_process");
