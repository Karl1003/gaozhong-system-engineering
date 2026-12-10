
import fs from "fs";
const ROOT = "E:/高中系统工程";
const TA = ROOT + "/产出物/台/学业工作台";
const D = JSON.parse(fs.readFileSync(TA + "/学业工作台-数据-v3.8.11.json", "utf8"));
const cards = D.cards;
function exState(ex){ if(!ex||!String(ex).trim())return "empty"; const s=String(ex).trim(); if(/^节标题/.test(s))return "index"; if(/（教材[^）]*）[ \t]*$/.test(s))return "index"; return "real";}
function parseCSV(txt){const rows=[];let f="",row=[],q=false;for(let i=0;i<txt.length;i++){const ch=txt[i];if(q){if(ch==='"'){if(txt[i+1]==='"'){f+='"';i++;}else q=false;}else f+=ch;}else{if(ch==='"')q=true;else if(ch===","){row.push(f);f="";}else if(ch==="\n"){row.push(f);f="";rows.push(row);row=[];}else if(ch==="\r"){}else f+=ch;}}if(f.length||row.length){row.push(f);rows.push(row);}return rows;}
const V = ROOT + "/外包交付/资料填充与纠错任务包-2026-11-27-V回填与残差/01-输入";
function ids(file){const r=parseCSV(fs.readFileSync(V+"/"+file,"utf8").replace(/^\uFEFF/,"")).filter(x=>x.length>1).slice(1);return r.map(x=>x[0].trim());}
const bfRaw = fs.readFileSync(TA + "/回填登记-实时.js", "utf8");
const bf = JSON.parse(bfRaw.slice(bfRaw.indexOf("{"), bfRaw.lastIndexOf("}")+1));
const pack = {};
for (const id of ids("OUT-14-141条-输入清单.csv")) pack[id] = "OUT-14";
for (const id of ids("OUT-15-109条-输入清单.csv")) pack[id] = "OUT-15";
for (const id of ids("OUT-16-49条-输入清单.csv")) pack[id] = "OUT-16";
const W = ROOT + "/外包交付/资料填充与纠错任务包-2026-11-27-W主干回填/01-输入";
function idsW(file){try{const r=parseCSV(fs.readFileSync(W+"/"+file,"utf8").replace(/^\uFEFF/,"")).filter(x=>x.length>1).slice(1);return r.map(x=>x[0].trim());}catch(e){return [];}}
for (const id of idsW("OUT-17-283条-术语卡清单.csv")) pack[id] = "OUT-17";
for (const id of idsW("OUT-18-92条-方法卡清单.csv")) pack[id] = "OUT-18";
for (const it of bf.items) if (it.p === "OUT-12" && (it.st === "cand" || it.st === "pending")) pack[it.id] = pack[it.id] || "OUT-12";

const SUF = /(测量|公式|计算|判断|求法|推论|测定|关系式|应用|判定|性质|图象|模型|结构|规律|步骤|方法|操作|实验|比较|换算|检验|鉴别|制备|概念图|示意图)$/;
function ctype(c){
  if (c.kind === "语文条目" || c.kind === "英语条目") return "考法卡";
  if (SUF.test(String(c.c || ""))) return "方法卡";
  return "术语卡";
}
const vis = Object.keys(cards).filter(k => !cards[k].noncon && cards[k].bid);
const items = [];
for (const k of vis){
  const c = cards[k], e = exState(c.ex), ct = ctype(c);
  if (e === "real" && !c.tcard) continue;
  const pk = pack[k] || "无";
  let grp, need, note;
  if (c.tcard) { grp = "教学主题"; need = "topic"; note = "教材没有该主题的单句定义（名是教学主题命名，非教材术语），已按「教材定位＋本节相关原文」建卡；不再按逐字定义句口径追欠账"; }
  else if (ct === "考法卡") { grp = "本不设正文"; need = "none"; note = "语文/英语条目由「考法＋价值定位＋典型题型」构成，教材无定义句可摘，不是缺口"; }
  else if (pk !== "无") { grp = "已出包"; need = "wait"; note = (ct === "方法卡" ? "方法卡，按 OUT-15 现口径（逐字摘定义句）大概率交空或硬凑，建议改口径" : "已进入 " + pk + "，等回稿"); }
  else { grp = "漏网"; need = "must"; note = "四包在途集合未覆盖，须并入补包"; }
  items.push({ id: k, s: c.s, c: c.c, st: e, ct: ct, pk: pk, grp: grp, need: need, bid: c.bid || "", board: c.board || "", note: note });
}
const GRP = { "漏网": 0, "已出包": 1, "教学主题": 2, "本不设正文": 3 };
items.sort((a,b) => (GRP[a.grp]-GRP[b.grp]) || a.s.localeCompare(b.s) || a.id.localeCompare(b.id));

const covRaw = fs.readFileSync(TA + "/覆盖核对-实时.js", "utf8");
const cov0 = JSON.parse(covRaw.slice(covRaw.indexOf("{"), covRaw.lastIndexOf("}")+1));
function gradeWord(subj, w){
  const same = Object.keys(cards).filter(k => cards[k].s === subj);
  const hits = [];
  for (const k of same){
    const c = cards[k], f = [];
    if (String(c.c||"").includes(w)) f.push("名");
    if (String(c.ex||"").includes(w)) f.push("正文");
    if (String((c.gsrc||{}).gaokao||"").includes(w)) f.push("考法");
    if (String((c.gsrc||{}).value||"").includes(w)) f.push("价值");
    if (f.length) hits.push([k, c.c, f.join("/")]);
  }
  const hasName = hits.some(h => h[2].indexOf("名") >= 0);
  const gr = hits.length === 0 ? "全无" : (hasName ? "有同名卡" : "仅被提及");
  return { s: subj, n: w, gr: gr, cnt: hits.length, hits: hits.slice(0, 8) };
}
const cov = cov0.items.filter(x => x.st === "none").map(x => gradeWord(x.s, x.n));
const G2 = { "全无": 0, "仅被提及": 1, "有同名卡": 2 };
cov.sort((a,b) => (G2[a.gr]-G2[b.gr]) || a.s.localeCompare(b.s));

const method = [];
for (const k of vis){
  const c = cards[k]; const e = exState(c.ex);
  if (ctype(c) !== "方法卡") continue;
  method.push({ id: k, s: c.s, c: c.c, st: e, pk: pack[k] || "无", bid: c.bid || "", board: c.board || "", base: c.base || "", gk: String((c.gsrc||{}).gaokao||"").slice(0,60) });
}
method.sort((a,b) => (a.st==="real"?1:0)-(b.st==="real"?1:0) || a.s.localeCompare(b.s));

const byS = {}, byG = {}, byP = {}, byCT = {}, byCTS = {};
for (const it of items){ byS[it.s]=(byS[it.s]||0)+1; byG[it.grp]=(byG[it.grp]||0)+1; byP[it.pk]=(byP[it.pk]||0)+1; byCT[it.ct]=(byCT[it.ct]||0)+1;
  byCTS[it.s] = byCTS[it.s] || {}; byCTS[it.s][it.ct] = (byCTS[it.s][it.ct]||0)+1; }
const out = {
  rev: "r3-缺口总账-20261128", ts: new Date().toLocaleString("zh-CN", {hour12:false}).replace(/\//g, "-"),
  note: "口径修正（r2）：把「正文非真实」与「正文缺口」分开。语文/英语条目本就不以教材定义句为骨架，不计入缺口；方法卡的卡名是方法名，教材也不会写它。真缺口只算「术语卡里 ex 为索引态占位或空、且尚未进入任何外包包」的条目。",
  stats: {
    visible: vis.length,
    real: vis.filter(k => exState(cards[k].ex) === "real").length,
    nonReal: items.length,
    needFill: items.filter(x=>x.need !== "none").length,
    waitPack: items.filter(x=>x.grp==="已出包").length,
    stranded: items.filter(x=>x.grp==="漏网").length,
    notApplicable: items.filter(x=>x.grp==="本不设正文").length,
    covNone: cov.length, covNoWord: cov.filter(x=>x.gr==="全无").length,
    method: method.length, methodNoBody: method.filter(x=>x.st!=="real").length
  },
  bySubject: byS, byGroup: byG, byPack: byP, byCtype: byCT, byCtypeSubject: byCTS,
  items: items, cov: cov, method: method
};
const f = TA + "/缺口总账-实时.js";
fs.writeFileSync(f, "window.GAPS_LIVE = " + JSON.stringify(out) + ";" + String.fromCharCode(10), "utf8");
console.log("bytes", fs.statSync(f).size);
console.log(JSON.stringify(out.stats, null, 1));
console.log("byGroup", byG, "byCtype", byCT);
console.log("byCtypeSubject", JSON.stringify(byCTS));
