const fs=require("fs");
const H="E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-209/互通/";
const J=p=>JSON.parse(fs.readFileSync(H+p,"utf8"));
const c5=J("v4/channels/content-resource/channel.json");
console.log("C5 generatedAt",c5.generatedAt,"proposals",c5.proposals.length,"gaps",c5.gaps.length,"sources",c5.sources.length,"entries",c5.entries.length);
console.log("C5 summary keys:",Object.keys(c5.summary));
const au=c5.summary.audits||{};
for(const [k,v] of Object.entries(au)){
 console.log("AUDIT",k, JSON.stringify(v).slice(0,700));
}
const c0=J("v4/channels/proposal-adoption/channel.json");
console.log("C0 at",c0.generatedAt,"entries",c0.entries.length,"sources",c0.sources.length,"gaps",c0.gaps.length,"proposals",c0.proposals.length,"summary",JSON.stringify(c0.summary).slice(0,500));
const u=J("v4/data/统一查询索引-v4.json");
const sx44=u.byUnitId["SX-4-4"];
console.log("unit.p205 keys:",Object.keys(sx44.p205||{}), "gapCount=",sx44.p205&&sx44.p205.gapCount);
console.log("unit.p210:",JSON.stringify(sx44.p210));
console.log("unit.deepLinks keys:",Object.keys(sx44.deepLinks));
const v1=J("v1/data/数据互通索引.json");
console.log("v1 knownSnapshot:",JSON.stringify(v1.knownSnapshot));
const ct=J("v4/data/接口契约-v4.json");
console.log("CT drafts ids n=",ct.drafts.ids.length, ct.drafts.ids.join(","));
console.log("CT adoption:",JSON.stringify(ct.adoptionAccount));
