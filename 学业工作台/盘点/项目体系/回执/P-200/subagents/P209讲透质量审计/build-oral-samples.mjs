// 口播讲稿生成样例（只用原字段原文拼接，不新增知识）+ 冒号悬空/并行列表统计（只读）。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildEssence } from '../../../P-209/prototype/v2/essence.mjs';
const D = path.dirname(fileURLToPath(import.meta.url));
const EXAM = 'E:/高中系统工程/学业工作台/content/knowledge/exam-structured';
const raw = {};
for (const f of ['YW', 'SX', 'YY', 'WL', 'HX', 'SW', 'unassigned']) {
  for (const r of JSON.parse(fs.readFileSync(path.join(EXAM, f + '.json'), 'utf8')).records) raw[r.id] = r;
}
const C = (s) => [...s].length;

// 1) 冒号悬空的步骤（步骤以：结尾，被 → 串起来会出现「：→」）
const colonSteps = [];
for (const id of Object.keys(raw)) {
  const r = raw[id]; const e = buildEssence(r);
  if (e.path.some((s) => /[：:]$/.test(s))) colonSteps.push({ id, subject: r.subject, name: r.name, path: e.path });
}
// 2) 步骤多于 1 且第一步是「按…：」并行枚举（同一层并列被串成顺序链的疑似）
const enumChains = [];
for (const id of Object.keys(raw)) {
  const r = raw[id]; const e = buildEssence(r);
  if (e.path.length >= 3 && e.path.some((s) => /^(小说|戏剧|散文|物理|化学|生物|数学|语文|英语).{0,8}(抓|抓)/.test(s))) enumChains.push({ id, subject: r.subject, name: r.name, path: e.path });
}

function oral(id) {
  const r = raw[id]; const e = buildEssence(r);
  const parts = [];
  parts.push(`考「${r.name}」。本质就抓这条链：${e.path.map((s, i) => (e.path.length > 1 ? `${i + 1}）${s}` : s)).join('；')}。`);
  if (e.angles.length) parts.push(`题面怎么认：${e.angles[0]}。`);
  if (e.traps.length) parts.push(`哪里会丢分：${e.traps.slice(0, 2).join('；')}。`);
  if (e.mothers.length) parts.push(`母题怎么问：${e.mothers[0]}。`);
  const text = parts.join('');
  const long = [];
  long.push(`考「${r.name}」。本质就抓这条链：${e.path.map((s, i) => (e.path.length > 1 ? `${i + 1}）${s}` : s)).join('；')}。`);
  if (e.angles.length) long.push(`题面怎么认：${e.angles.join('；')}。`);
  if (e.traps.length) long.push(`哪里会丢分：${e.traps.join('；')}。`);
  if (e.mothers.length) long.push(`母题怎么问：${e.mothers.join('；')}。`);
  if (e.examples.length) long.push(`示例：${e.examples.join('；')}。`);
  return { id, subject: r.subject, name: r.name, chars: C(text), text, longChars: C(long.join('')), longText: long.join(''), sourceFields: { pathSource: e.pathSource, angles: e.angles.length, traps: e.traps.length, mothers: e.mothers.length, examples: e.examples.length } };
}
const oralSamples = ['P206-EXAM-0267', 'P206-EXAM-0008', 'P206-EXAM-0459', 'P206-EXAM-0218'].map(oral);
fs.writeFileSync(path.join(D, 'oral-script-samples.json'), JSON.stringify({ note: '全部由 essence.mjs 原字段（path/angles/traps/mothers/examples）原文拼接，无新增知识', samples: oralSamples }, null, 1), 'utf8');
console.log('colonSteps:', colonSteps.length, JSON.stringify(colonSteps.slice(0, 12), null, 0).slice(0, 2000));
console.log('enumChains:', enumChains.length, JSON.stringify(enumChains.slice(0, 8)).slice(0, 1500));
for (const s of oralSamples) console.log('\n---', s.id, s.subject, s.name, s.chars, '字\n' + s.text);