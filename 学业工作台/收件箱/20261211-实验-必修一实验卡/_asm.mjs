// 装配数据同步：生成 装配-必修一.md 与 装配预览.html，并校验图标/卡片引用
// 用法: node _asm.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const asm = JSON.parse(readFileSync(path.join(DIR, '装配-必修一.json'), 'utf8'));
const icons = JSON.parse(readFileSync(path.join(DIR, 'icons', '_icons.json'), 'utf8'));
const cards = JSON.parse(readFileSync(path.join(DIR, '实验卡-必修一.json'), 'utf8'));
const iconIds = new Set(icons.map(i => i.id));
const cardIds = new Set(cards.cards.map(c => c.id));

const errs = [];
for (const a of asm.assemblies) {
  if (!a.id || !a.name || !a.segments.length) errs.push('装配缺字段: ' + a.id);
  a.segments.forEach((s, i) => {
    if (!s.seg || !s.apparatus || !s.why) errs.push(`${a.id} 第${i + 1}段缺 seg/apparatus/why`);
    if (!Array.isArray(s.icons) || !s.icons.length) errs.push(`${a.id} 第${i + 1}段无器材`);
    (s.icons || []).forEach(id => { if (!iconIds.has(id)) errs.push(`${a.id} 引用不存在的图标 ${id}`); });
  });
  (a.cards || []).forEach(id => { if (!cardIds.has(id)) errs.push(`${a.id} 关联了不存在的卡片 ${id}`); });
  if (!a.sequenceRules?.length) errs.push(a.id + ' 缺顺序规则');
}

const iconName = new Map(icons.map(i => [i.id, i.name]));
const svgOf = id => readFileSync(path.join(DIR, 'icons', id + '.svg'), 'utf8');

// ---------- Markdown ----------
const L = [];
L.push('# 必修第一册 气体装配');
L.push('');
L.push(`教材：人教版 化学 必修第一册　｜　装配：${asm.assemblies.length} 套　｜　判据：${asm.criteria.length} 条`);
L.push('');
L.push('每套按「发生 → 净化 → 干燥 → 收集 → 尾气/检验」串，每段必答三问：装什么、为什么是这件、换一件会怎样。');
L.push('');
L.push('## 一、判据表（选装置的依据）');
L.push('');
L.push('| 编号 | 判据 | 装置要求 | 为什么 | 例子 |');
L.push('| --- | --- | --- | --- | --- |');
for (const c of asm.criteria) L.push(`| ${c.id} | ${c.name} | ${c.rule} | ${c.because} | ${c.examples} |`);
L.push('');
for (const a of asm.assemblies) {
  L.push('---');
  L.push('');
  L.push(`## ${a.name}`);
  L.push('');
  L.push(`**气体**：${a.gas}　**用途**：${a.purpose}`);
  L.push('');
  L.push(`**性质**：${a.props.color}；密度${a.props.density}；${a.props.solubility}；${a.props.toxic}`);
  L.push('');
  L.push('| 段 | 装置 | 试剂 | 方程式/作用 | 为什么是这件 |');
  L.push('| --- | --- | --- | --- | --- |');
  for (const s of a.segments) {
    L.push(`| ${s.seg} | ${s.apparatus} | ${s.reagent} | ${s.equation} | ${s.why} |`);
  }
  L.push('');
  L.push('**顺序规则**');
  L.push('');
  for (const r of a.sequenceRules) L.push(`- ${r}`);
  L.push('');
  L.push('**易错**');
  L.push('');
  for (const t of a.traps) L.push(`- ${t}`);
  L.push('');
  L.push(`**关联实验卡**：${(a.cards || []).join('、') || '—'}　**出处**：${a.source}`);
  L.push('');
}
writeFileSync(path.join(DIR, '装配-必修一.md'), L.join('\n'), 'utf8');

// ---------- HTML 预览 ----------
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
let h = `<!doctype html><meta charset="utf-8"><title>必修一 气体装配</title>
<body style="margin:0;padding:24px 20px 40px;background:#f4f6f9;color:#26303d;font-family:system-ui,'Microsoft YaHei',sans-serif">
<h1 style="font-size:19px;margin:0 0 4px">必修一 气体装配 · ${asm.assemblies.length} 套</h1>
<p style="font-size:12px;color:#67717e;margin:0 0 18px">每套按 发生 → 净化 → 干燥 → 收集 → 尾气/检验 串接，段与段之间不能换位。图标取自同一器材库，与实验卡一一对应。</p>
<div style="background:#fff;border:1px solid #dfe4ea;border-radius:10px;padding:14px 16px;margin-bottom:22px">
<div style="font-size:13px;font-weight:600;margin-bottom:10px">判据速查 · ${asm.criteria.length} 条</div>
<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px">`;
for (const c of asm.criteria) {
  h += `<div style="border-left:3px solid #c8d2de;padding:2px 0 2px 9px"><div style="font-size:12px;font-weight:600">${c.id}　${esc(c.name)}</div><div style="font-size:11px;color:#5a6673;line-height:1.55">${esc(c.because)}</div><div style="font-size:11px;color:#8a939f">例：${esc(c.examples)}</div></div>`;
}
h += `</div></div>`;
for (const a of asm.assemblies) {
  h += `<section id="${a.id}" style="background:#fff;border:1px solid #dfe4ea;border-radius:10px;padding:16px 16px 14px;margin-bottom:18px">
<div style="display:flex;align-items:baseline;gap:10px;flex-wrap:wrap"><div style="font-size:15px;font-weight:600">${esc(a.name)}</div>
<span style="font-size:11px;background:#eef3f8;color:#3a5a78;border-radius:999px;padding:2px 8px">${esc(a.gas)}</span>
<span style="font-size:11px;color:#7b8492">${esc(a.props.color)} · 密度${esc(a.props.density)} · ${esc(a.props.toxic)}</span></div>
<div style="display:flex;align-items:stretch;gap:6px;flex-wrap:wrap;margin-top:14px">`;
  a.segments.forEach((s, i) => {
    const svgs = s.icons.map(id => `<span title="${esc(iconName.get(id))}" style="display:inline-block;color:#3d6a94">${svgOf(id).replace(/width="64" height="64"/, 'width="34" height="34"')}</span>`).join('');
    h += `<div style="flex:1 1 168px;min-width:150px;border:1px solid #e3e8ee;border-radius:9px;padding:10px;background:#fbfcfe">
<div style="font-size:11px;color:#8a939f">第 ${i + 1} 段</div>
<div style="font-size:13px;font-weight:600;margin:1px 0 6px">${esc(s.seg)}</div>
<div style="display:flex;gap:2px;align-items:flex-end;min-height:40px;margin-bottom:6px">${svgs}</div>
<div style="font-size:11.5px;color:#2f3a47;line-height:1.5">${esc(s.apparatus)}</div>
<div style="font-size:11px;color:#0f6b52;line-height:1.5;margin-top:3px">${esc(s.reagent)}</div>
<div style="font-size:11px;color:#6b7480;line-height:1.55;margin-top:6px;border-top:1px dashed #e3e8ee;padding-top:6px">${esc(s.why)}</div>
</div>`;
    if (i < a.segments.length - 1) h += `<div style="align-self:center;color:#b6c0cc;font-size:16px;padding:0 1px">→</div>`;
  });
  h += `</div><div style="margin-top:10px;font-size:11.5px;color:#5a6673;line-height:1.6"><b style="color:#26303d">顺序规则：</b>${a.sequenceRules.map(esc).join('　|　')}</div>`;
  h += `<div style="margin-top:5px;font-size:11px;color:#a0682f;line-height:1.6"><b>易错：</b>${a.traps.map(esc).join('；')}</div></section>`;
}
h += `</body>`;
writeFileSync(path.join(DIR, '装配预览.html'), h, 'utf8');

console.log('assemblies=' + asm.assemblies.length + ' criteria=' + asm.criteria.length);
console.log(errs.length ? 'ERRORS:\n' + errs.join('\n') : 'NO ERROR');

