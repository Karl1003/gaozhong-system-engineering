const fs=require('fs');
const base="E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-209/互通/";
function J(p){return JSON.parse(fs.readFileSync(base+p,'utf8'));}
const v3i=J("v3/data/互通扩展索引-v3.json");
console.log("V3 index top:",Object.keys(v3i));
console.log("v3 byUnitId keys:",Object.keys(v3i.byUnitId||{}));
const u=v3i.byUnitId["SX-4-4"];
console.log("v3 unit SX-4-4:",JSON.stringify(u,null,1).slice(0,2600));
const dl=J("v3/data/深链接口桥-v3.json");
console.log("DL top:",Object.keys(dl));
console.log("dl.byUnitId SX-4-4 keys:",Object.keys((dl.byUnitId||{})["SX-4-4"]||{}));
const st=J("v3/data/阶段包接口桥-v3.json");
console.log("STAGE top:",Object.keys(st));
console.log("stage.example:",JSON.stringify(st.example));
if(st.byUnitId) console.log("stage.byUnitId keys:",Object.keys(st.byUnitId));
const six=J("v3/data/六科运行桥-v3.json");
console.log("SIX top:",Object.keys(six),"byUnitId:",Object.keys(six.byUnitId||{}));
const tb=J("v3/data/工具实验桥-v3.json");
console.log("TOOLS top:",Object.keys(tb));
for(const k of Object.keys(tb)){const v=tb[k]; if(Array.isArray(v)) console.log(" array",k,v.length, JSON.stringify(v[0]).slice(0,300)); else if(v&&typeof v==="object") console.log(" obj",k,Object.keys(v).slice(0,10)); else console.log(" scalar",k,v);}
