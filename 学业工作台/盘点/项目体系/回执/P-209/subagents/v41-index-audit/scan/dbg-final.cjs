const fs=require("fs");
const r=JSON.parse(fs.readFileSync("E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-209/互通/v4/reports/verify-report.json","utf8"));
console.log("REPORT",r.passed+"/"+r.total,"fail",r.failed,"mtime",fs.statSync("E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-209/互通/v4/reports/verify-report.json").mtime.toISOString());
for(const f of r.failures||[]) console.log(" -",f.id,f.name.slice(0,60),"::",JSON.stringify(f.detail).slice(0,160));
