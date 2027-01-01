const fs=require("fs"),path=require("path"),crypto=require("crypto");
const H="E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-209/互通/";
const J=p=>JSON.parse(fs.readFileSync(H+p,"utf8"));
const v3six=J("v3/data/六科运行桥-v3.json");
for(const [uid,s] of Object.entries(v3six.byUnitId)){
 const fp="E:/高中系统工程/"+s.cardPath;
 let disk=null; try{const b=fs.readFileSync(fp);disk={bytes:b.length,sha:crypto.createHash("sha256").update(b).digest("hex").slice(0,12),mtime:fs.statSync(fp).mtime.toISOString()};}catch(e){disk="MISSING";}
 console.log(uid,"data",s.bytes,s.sha256.slice(0,12),"disk",JSON.stringify(disk));
}
const v3tb=J("v3/data/工具实验桥-v3.json");
console.log("tools summary:",JSON.stringify(v3tb.summary,null,1));
const v3p=J("v3/data/提案-其他项目-v3.json");
console.log("v3 proposals:",v3p.proposals.length, JSON.stringify(v3p.summary.byPriority));
const v2p=J("v2/data/提案-其他项目-v2.json");
console.log("v2 proposals:",v2p.proposals.length);
const v2pins=J("v2/channels/_基线-pins.json");
console.log("v2 pins:",(v2pins.files||v2pins).length, Array.isArray(v2pins.files)?"files[]":"?");
const v3pins=J("v3/channels/_基线-pins-v3.json");
console.log("v3 pins:",v3pins.count||(v3pins.files||[]).length);
const fs2=require("fs");
for(const v of ["v2","v3","v4"]){const d=H+v+"/samples"; console.log(v,"samples files:",fs2.existsSync(d)?fs2.readdirSync(d).length:"no dir");}
const v2i=J("v2/data/互通扩展索引-v2.json");
console.log("v2 summary:",JSON.stringify(v2i.summary));
