const fs=require('fs');
const base="E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-209/互通/";
function J(p){return JSON.parse(fs.readFileSync(base+p,'utf8'));}
const v2i=J("v2/data/互通扩展索引-v2.json");
const cnt={}; const byQ=v2i.byQuestionId;
let n=0; for(const [q,v] of Object.entries(byQ)){n++; const s=v.relation?.liveState||"(none)"; cnt[s]=(cnt[s]||0)+1;}
console.log("v2 byQuestionId n=",n,cnt);
console.log("v2 summary:",JSON.stringify(v2i.summary,null,1).slice(0,2500));
const v3i=J("v3/data/互通扩展索引-v3.json");
console.log("v3 summary:",JSON.stringify(v3i.summary,null,1).slice(0,2000));
const tb=J("v3/data/工具实验桥-v3.json");
console.log("tools summary:",JSON.stringify(tb.summary,null,1));
const dl=J("v3/data/深链接口桥-v3.json");
console.log("dl summary:",JSON.stringify(dl.summary,null,1));
const six=J("v3/data/六科运行桥-v3.json");
console.log("six summary:",JSON.stringify(six.summary,null,1));
const st=J("v3/data/阶段包接口桥-v3.json");
console.log("stage summary:",JSON.stringify(st.summary,null,1));
