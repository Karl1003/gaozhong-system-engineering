const fs=require("fs");
const v4="E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-209/互通/v4/";
function J(p){return JSON.parse(fs.readFileSync(v4+p,"utf8"));}
const acc=J("data/提案采纳账-v4.json");
console.log("ACC summary:",JSON.stringify(acc.summary,null,1));
const pv=J("data/提案-其他项目-v4.json");
console.log("PROPOSALS summary:",JSON.stringify(pv.summary,null,1));
console.log("proposal ids:",pv.proposals.map(p=>p.id).join(", "));
const di=J("data/采用草案索引-v4.json");
console.log("DRAFTS summary:",JSON.stringify(di.summary,null,1));
for(const d of di.drafts) console.log(" ",d.draftId,d.check.state,d.check.passed+"/"+d.check.total,"exit",d.check.exit,"det",d.check.deterministic,"counts",JSON.stringify(d.counts),"last:",d.check.lastLine);
const c0=J("channels/proposal-adoption/channel.json");
console.log("C0 entries",c0.entries.length,"sources",(c0.sources||[]).length,"gaps",(c0.gaps||[]).length,"proposals",(c0.proposals||[]).length,"summary",JSON.stringify(c0.summary));
const c5=J("channels/content-resource/channel.json");
console.log("C5 entries",(c5.entries||[]).length,"sources",(c5.sources||[]).length,"gaps",(c5.gaps||[]).length,"proposals",(c5.proposals||[]).length);
console.log("C5 summary:",JSON.stringify(c5.summary,null,1).slice(0,1500));
const ct=J("data/接口契约-v4.json");
console.log("CONTRACT adoption:",JSON.stringify(ct.adoptionAccount),"drafts:",JSON.stringify(ct.drafts.states));
