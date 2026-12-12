// 实验考点层生成器：合并两册数据 → 校验 → 生成 json / md / html
// 用法：node _kp.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DATA as D1 } from "./_kp-data.mjs";
import { DATA as D2 } from "./_kp-data-2.mjs";
import { DATA as D3 } from "./_kp-data-3.mjs";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const CARDS = JSON.parse(fs.readFileSync(path.join(DIR, "实验卡-必修一.json"), "utf8")).cards;
const ASM = JSON.parse(fs.readFileSync(path.join(DIR, "装配-必修一.json"), "utf8"));

const CATS = [
  ["EQ", "方程式", "化学方程式书写与配平"],
  ["IO", "离子方程式", "拆分规则与电荷守恒"],
  ["RD", "氧化还原", "价态、剂产物、电子转移、部分/完全"],
  ["TY", "反应类型", "基本类型、是否氧化还原、特殊类型"],
  ["CD", "反应条件", "温度、浓度、催化剂、条件改变产物改变"],
  ["PH", "现象", "颜色、状态、气味、发光发热的规范描述"],
  ["AP", "装置", "发生/净化/干燥/收集/尾气与仪器选择"],
  ["OR", "操作顺序", "先后次序及其原因"],
  ["RG", "试剂与除杂", "试剂作用、除杂原则、检验干扰"],
  ["PR", "性质与概念", "体现氧化性/还原性/酸性/稳定性等"],
  ["VR", "变式与对比", "换物质、换条件、换目的后的变化"],
  ["ER", "计算与误差", "物质的量、产气量、差量、浓度误差"],
  ["SF", "安全", "防爆、防毒、防倒吸、防腐蚀"]
];
const CAT = Object.fromEntries(CATS.map(([c, n]) => [c, n]));
const cardOrder = CARDS.map(c => c.id);
const cardById = Object.fromEntries(CARDS.map(c => [c.id, c]));
const critIds = new Set(ASM.criteria.map(c => c.id));

const errors = [];
const warns = [];
const out = [];
const seen = new Set();

const seq = {};
for (const [card, code, items] of [...D1, ...D2, ...D3]) {
  for (const [cat, q, a, trap] of items) {
    seq[card] = (seq[card] || 0) + 1;
    const id = `kp-${card}-${String(seq[card]).padStart(2, "0")}`;
    if (seen.has(id)) errors.push(`重复 id ${id}`);
    seen.add(id);
    if (!CAT[cat]) errors.push(`${id} 考点类不存在：${cat}`);
    if (!q || q.length < 6) errors.push(`${id} 问法过短`);
    if (!a || a.length < 15) errors.push(`${id} 答案过短`);
    if (!trap) warns.push(`${id} 缺易错`);
    if (/[?]$/.test(a)) warns.push(`${id} 答案以问号结尾`);
    if (a.includes("->")) errors.push(`${id} 出现 ASCII 箭头`);
    if (cat === "EQ" || cat === "IO") {
      if (!/[=⇌]/.test(a)) errors.push(`${id} 方程式类缺等号/可逆号`);
    }
    for (const m of (q + a).matchAll(/\b([A-F][1-4])\b/g)) {
      if (!critIds.has(m[1])) errors.push(`${id} 引用了不存在的判据 ${m[1]}`);
    }
    if (card !== "common" && !cardById[card]) errors.push(`${id} 卡片不存在：${card}`);
    out.push({ id, card, cat, q, a, trap });
  }
}

// 每张卡至少 5 条
for (const c of CARDS) {
  const n = out.filter(p => p.card === c.id).length;
  if (n < 5) errors.push(`${c.id} 考点不足 5 条（${n}）`);
}

const byCard = {};
for (const p of out) (byCard[p.card] ||= []).push(p);

const meta = {
  title: "必修第一册 实验考点层",
  book: "人教版 化学 必修第一册",
  updated: "2026-12-12",
  source: "以 实验卡-必修一.json 的 23 张卡为骨架，逐卡展开常考问法；装置类判据引用 装配-必修一.json 的 A1–F1",
  cards: CARDS.length,
  points: out.length,
  common: (byCard.common || []).length,
  cats: Object.fromEntries(CATS.map(([c]) => [c, out.filter(p => p.cat === c).length])),
  note: "考点按“问法—答案要点—易错”三段式；答案给的是可直书写进卷面的表述，不是提纲。不出题、不写页码。"
};

const json = { meta, cats: CATS.map(([code, name, desc]) => ({ code, name, desc })), points: out };
fs.writeFileSync(path.join(DIR, "考点-必修一.json"), JSON.stringify(json, null, 2), "utf8");

// ---------- Markdown ----------
const chOf = s => (s.match(/第[一二三四五六]章/) || ["未分章"])[0];
const secOf = s => {
  const m = s.match(/第[一二三四五六]章\s*(第[一二三四五六七八九十]+节\s*[^·]*)/);
  return m ? m[1].trim() : "";
};
let md = `# 必修第一册 实验考点层\n\n教材：${meta.book}　｜　卡片：${meta.cards} 张　｜　考点：${meta.points} 条（含通用 ${meta.common} 条）\n\n`;
md += `每条形如「问法 → 答案要点 → 易错」。答案要点按可直接写进卷面的表述给，不是提纲。装置类结论引用 \`装配-必修一.json\` 的判据编号（A1–F1）。\n\n`;
md += `## 考点类分布\n\n| 类 | 名称 | 条数 |\n| --- | --- | --- |\n`;
for (const [code, name] of CATS) md += `| ${code} | ${name} | ${meta.cats[code] || 0} |\n`;

md += `\n## 通用考点（跨实验·${meta.common} 条）\n\n`;
(byCard.common || []).forEach((p, i) => {
  md += `**${i + 1}. [${CAT[p.cat]}]** ${p.q}\n\n${p.a}\n\n> 易错：${p.trap}\n\n`;
});

const chapters = [...new Set(CARDS.map(c => chOf(c.source)))];
for (const ch of chapters) {
  md += `\n## ${ch}\n`;
  for (const c of CARDS.filter(c => chOf(c.source) === ch)) {
    const ps = byCard[c.id] || [];
    md += `\n### ${c.code}　${c.name}\n\n\`${secOf(c.source)}\`　${c.kind}　考点 ${ps.length} 条\n\n`;
    ps.forEach((p, i) => {
      md += `**${i + 1}. [${CAT[p.cat]}]** ${p.q}\n\n${p.a}\n\n> 易错：${p.trap}\n\n`;
    });
  }
}
fs.writeFileSync(path.join(DIR, "考点-必修一.md"), md, "utf8");

// ---------- HTML ----------
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const chip = ([c, n]) => `<button data-cat="${c}" style="font:inherit;font-size:12px;padding:4px 10px;border-radius:999px;border:1px solid #dfe4ea;background:#fff;color:#3a5a78;cursor:pointer">${n} <span style="color:#8a939f">${meta.cats[c] || 0}</span></button>`;

let html = `<!doctype html><meta charset="utf-8"><title>必修一 实验考点速查</title>
<body style="margin:0;padding:24px 20px 40px;background:#f4f6f9;color:#26303d;font-family:system-ui,'Microsoft YaHei',sans-serif">
<h1 style="font-size:19px;margin:0 0 4px">必修一 实验考点速查 · ${meta.points} 条</h1>
<p style="font-size:12px;color:#67717e;margin:0 0 14px">按 23 张实验卡铺开：每条形如「问法 → 答案要点 → 易错」。点类别筛选，输入关键词可搜全部考点。</p>
<div style="background:#fff;border:1px solid #dfe4ea;border-radius:10px;padding:12px 14px;margin-bottom:16px;position:sticky;top:0;z-index:5">
<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:9px" id="chips">${CATS.map(chip).join("")}</div>
<input id="kw" placeholder="搜：除杂 / 电子转移 / 倒吸 / 5.85 / 漂白" style="width:100%;box-sizing:border-box;font:inherit;font-size:13px;padding:7px 10px;border:1px solid #dfe4ea;border-radius:8px;background:#fbfcfe">
</div>`;

html += `<section data-catsec="common" style="background:#fff;border:1px solid #dfe4ea;border-radius:10px;padding:14px 16px;margin-bottom:16px"><div style="font-size:14px;font-weight:600;margin-bottom:10px">通用考点 <span style="font-weight:400;color:#8a939f;font-size:12px">跨实验 ${meta.common} 条</span></div>`;
(byCard.common || []).forEach(p => { html += pointHtml(p); });
html += `</section>`;

for (const ch of chapters) {
  html += `<div data-chapter="${ch}" style="font-size:13px;font-weight:600;color:#67717e;margin:18px 0 8px">${ch}</div>`;
  for (const c of CARDS.filter(c => chOf(c.source) === ch)) {
    const ps = byCard[c.id] || [];
    html += `<section data-card="${c.id}" data-ch="${ch}" style="background:#fff;border:1px solid #dfe4ea;border-radius:10px;padding:14px 16px;margin-bottom:12px"><div style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap"><div style="font-size:14px;font-weight:600">${esc(c.code)}　${esc(c.name)}</div><span style="font-size:11px;background:#eef3f8;color:#3a5a78;border-radius:999px;padding:2px 8px">${c.kind}</span><span style="font-size:11px;color:#8a939f">${esc(secOf(c.source))} · ${ps.length} 条</span></div>`;
    html += `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:10px;margin-top:10px">`;
    ps.forEach(p => { html += `<div data-point data-cat="${p.cat}" style="border-left:3px solid #c8d2de;padding:2px 0 2px 9px">${innerHtml(p)}</div>`; });
    html += `</div></section>`;
  }
}

function innerHtml(p) {
  return `<div style="font-size:11px;color:#8a939f">${CAT[p.cat]}</div><div style="font-size:12.5px;font-weight:600;line-height:1.5">${esc(p.q)}</div><div style="font-size:11.5px;color:#2f3a47;line-height:1.6;margin-top:3px">${esc(p.a)}</div><div style="font-size:11px;color:#a0682f;line-height:1.55;margin-top:4px">易错：${esc(p.trap)}</div>`;
}
function pointHtml(p) {
  return `<div data-point data-cat="${p.cat}" style="border-left:3px solid #c8d2de;padding:2px 0 4px 9px;margin-bottom:9px">${innerHtml(p)}</div>`;
}

html += `<script>
const chips=document.getElementById('chips'),kw=document.getElementById('kw');
let cur='all';
function apply(){
  const k=kw.value.trim();
  document.querySelectorAll('[data-point]').forEach(el=>{
    const okCat = cur==='all' || el.dataset.cat===cur;
    const okKw = !k || el.textContent.includes(k);
    el.style.display = (okCat&&okKw)?'':'none';
  });
  document.querySelectorAll('section[data-card]').forEach(s=>{
    const vis=[...s.querySelectorAll('[data-point]')].some(e=>e.style.display!=='none');
    s.style.display=vis?'':'none';
  });
  const cm=document.querySelector('section[data-catsec="common"]');
  if(cm){const vis=[...cm.querySelectorAll('[data-point]')].some(e=>e.style.display!=='none');cm.style.display=vis?'':'none';}
  document.querySelectorAll('[data-chapter]').forEach(h=>{
    const ch=h.dataset.chapter;
    const vis=[...document.querySelectorAll('section[data-card]')].some(s=>s.dataset.ch===ch && s.style.display!=='none');
    h.style.display=vis?'':'none';
  });
}
chips.addEventListener('click',e=>{
  const b=e.target.closest('button'); if(!b) return;
  cur = b.dataset.cat===cur?'all':b.dataset.cat;
  chips.querySelectorAll('button').forEach(x=>{const on=(cur==='all')||(x.dataset.cat===cur);x.style.background=on?'#eef3f8':'#fff';x.style.borderColor=on?'#b9c8d8':'#dfe4ea';});
  apply();
});
let t;kw.addEventListener('input',()=>{clearTimeout(t);t=setTimeout(apply,120);});
</script>`;
fs.writeFileSync(path.join(DIR, "考点速查.html"), html, "utf8");

console.log(`cards=${CARDS.length} points=${out.length} common=${meta.common}`);
console.log(Object.entries(meta.cats).map(([k, v]) => `${k}:${v}`).join(" "));
if (warns.length) console.log("WARN\n" + warns.join("\n"));
if (errors.length) { console.log("ERROR\n" + errors.join("\n")); process.exit(1); }
console.log("NO ERROR");
