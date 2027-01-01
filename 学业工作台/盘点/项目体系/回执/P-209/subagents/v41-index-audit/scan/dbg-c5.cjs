const fs=require("fs");
const p="E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-209/互通/v4/channels/content-resource/channel.json";
const c5=JSON.parse(fs.readFileSync(p,"utf8"));
console.log("c5.proposals.length=",c5.proposals.length);
console.log(c5.proposals.map(x=>x.id+" | "+(x.title||"").slice(0,40)).join("\n"));
console.log("gaps n=",c5.gaps.length, c5.gaps.map(g=>g.id||g.gapId||Object.keys(g).join(",")).join(" ; "));
