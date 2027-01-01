const fs=require("fs");
const base="E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-209/互通/";
const v3i=JSON.parse(fs.readFileSync(base+"v3/data/互通扩展索引-v3.json","utf8"));
for(const [uid,e] of Object.entries(v3i.byUnitId)){
 console.log(uid, "p208=", e.p208?JSON.stringify({inScope:e.p208.inScope,stageIds:e.p208.stageIds}):"MISSING", "avail.inStage=",e.availability&&e.availability.inStagePack);
}
