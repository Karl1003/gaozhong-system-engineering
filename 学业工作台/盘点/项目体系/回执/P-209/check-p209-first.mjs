import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const base = path.resolve(here, '../../../..'); // 学业工作台

const cardPath = path.join(here, 'qj-sx-fx-031-37-nine-faces.v0.json');
const card = JSON.parse(fs.readFileSync(cardPath, 'utf8'));

const expectedFaces = ['核心考察', '考察方向', '处理路径', '核心判断依据', '高中语境', '涉及概念', '备考提示', '主导因素', '影响因素'];
const problems = [];
if (card.questionId !== 'QJ-SX-FX-031-37') problems.push('questionId 不是 QJ-SX-FX-031-37');
for (const f of expectedFaces) {
  const v = card.faces?.[f];
  if (!v || typeof v.text !== 'string' || v.text.trim().length < 8) problems.push(`九面缺内容: ${f}`);
  if (!v || !Array.isArray(v.refs) || v.refs.length === 0) problems.push(`九面缺 refs: ${f}`);
}
const faceCount = Object.keys(card.faces || {}).length;
if (faceCount !== 9) problems.push(`九面数量 ${faceCount} ≠ 9`);

const refs = new Set(card.sourceRefs || []);
for (const f of expectedFaces) for (const r of card.faces?.[f]?.refs || []) refs.add(r);
const missing = [];
for (const ref of refs) {
  const clean = ref.split('#')[0];
  const full = path.join(base, clean);
  if (!fs.existsSync(full)) missing.push(ref);
  else if (ref.includes('#')) {
    const needle = ref.split('#')[1];
    const txt = fs.readFileSync(full, 'utf8');
    if (!txt.includes(needle)) missing.push(`${ref}（文件内无此号）`);
  }
}

const planPath = path.join(here, '20261229-P209首棒-应试板块方案与九面样板.md');
const plan = fs.readFileSync(planPath, 'utf8');
const needPlan = ['四问答', '一题九面', '模块树', '开源借鉴卡', 'MathInsight', 'gaokao-physics-workbench', '五原则对照'];
for (const k of needPlan) if (!plan.includes(k)) problems.push(`方案缺: ${k}`);

console.log(`check-p209-first: 九面=${faceCount}/9 引用=${refs.size} 缺失引用=${missing.length}`);
if (missing.length) problems.push(`引用缺失: ${missing.join(' | ')}`);
if (problems.length) {
  console.error('FAIL:', problems.join(' ; '));
  process.exit(1);
}
console.log('check-p209-first: PASS');