const fs=require("fs");
const r=JSON.parse(fs.readFileSync("E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-209/互通/v4/reports/verify-report.json","utf8"));
console.log("REPORT at",r.at,"total",r.total,"pass",r.passed,"fail",r.failed);
for(const f of (r.failures||[])) console.log("FAIL",f.id,f.name,"::",JSON.stringify(f.detail).slice(0,360));
console.log("upstreamDrift:",JSON.stringify(r.upstreamDrift||r.volatile||null).slice(0,500));
