const fs=require("fs");
const p="E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-209/subagents/v41-index-audit/snapshot-1139/互通/v4/data/统一查询索引-v4.json";
const u=JSON.parse(fs.readFileSync(p,"utf8"));
for(const [uid,x] of Object.entries(u.byUnitId)){
 console.log(uid, JSON.stringify(x.stage), "avail.inStage=",x.availability.inStagePack, "p208.inScope=",x.p208&&x.p208.inScope);
}
console.log("gen",u.generatedAt);
