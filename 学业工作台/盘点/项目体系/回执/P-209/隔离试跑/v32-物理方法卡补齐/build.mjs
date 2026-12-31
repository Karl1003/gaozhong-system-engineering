#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECT = path.resolve(HERE, '../../../..');
const REPO = path.resolve(PROJECT, '../../..');
const SRC = path.join(PROJECT, '回执', 'P-209', '隔离试跑', 'v31-判断逻辑库-v19.1优先队列候选', 'data', '物理15题判断卡-v1.json');
const BANK = path.join(REPO, '学业工作台', 'content', 'quiz', 'banks', 'gk2026-hb-WL.json');
const OUT = path.join(HERE, 'data', '物理15题方法卡-v1.json');
const REPORT = path.join(HERE, 'reports', 'build-report.json');
const sha256 = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const rel = (p) => path.relative(REPO, p).replace(/\\/g, '/');

const src = JSON.parse(fs.readFileSync(SRC, 'utf8'));
const bank = JSON.parse(fs.readFileSync(BANK, 'utf8'));
const bankById = new Map((bank.items || []).map((x) => [x.id, x]));
const cards = [];
for (const q of [...src.questionCards].sort((a, b) => a.n - b.n)) {
  const item = bankById.get(q.id);
  if (!item) throw new Error(`bank missing ${q.id}`);
  if (!q.verifiedAnswer || !item.answer || q.verifiedAnswer !== item.answer) throw new Error(`answer mismatch ${q.id}`);
  if (!q.short || !q.see?.length || !q.toolChoices?.length || !q.steps?.length || !q.answerForm || !q.answerCheck || !q.pitfalls?.length) throw new Error(`incomplete physics card ${q.id}`);
  const id = `M-WL-${String(q.n).padStart(2, '0')}`;
  cards.push({
    id,
    questionId: q.id,
    short: q.short,
    firstLook: q.see,
    tool: { name: q.toolName, family: /实验/.test(q.type || '') ? '实验工具' : '模型工具' },
    toolChoices: q.toolChoices,
    thinking: q.steps,
    answer: { form: q.answerForm, check: q.answerCheck },
    pitfalls: q.pitfalls,
    reviewStatus: 'draft',
    sourceRefs: [
      { kind: 'question-bank', ref: 'content/quiz/banks/gk2026-hb-WL.json', itemId: q.id },
      { kind: 'question-judgment-card', ref: '学业工作台/盘点/项目体系/回执/P-209/隔离试跑/v31-判断逻辑库-v19.1优先队列候选/data/物理15题判断卡-v1.json', id: q.id },
    ],
  });
}
if (cards.length !== 15) throw new Error(`expected 15 cards, got ${cards.length}`);
const out = {
  schema: 'p209/method-card/v0.2',
  subjectCode: 'WL',
  title: '2026 湖北高考物理 A 级 · 15 题方法卡（补齐草案 v0.1）',
  baseDate: '2026-12-31',
  examDate: '2027-01-25',
  derivation: '由 v31 物理 15 题判断卡 v1.0.1 候选按 p209/method-card/v0.2 字段映射补齐；15/15 verifiedAnswer 与题库答案逐题一致；reviewStatus=draft，待逐题审定。',
  cards,
};
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.mkdirSync(path.dirname(REPORT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(out, null, 2) + '\n');
const report = {
  schema: 'p209/physics-method-build-report/v1',
  generatedAt: '2026-12-31T20:45:00+08:00',
  sources: [
    { path: rel(SRC), sha256: sha256(SRC) },
    { path: rel(BANK), sha256: sha256(BANK) },
  ],
  counts: { cards: cards.length, verifiedAnswerMatchedBank: cards.length, methodFamilies: [...new Set(cards.map((c) => c.tool.family))] },
  output: { path: rel(OUT), bytes: fs.statSync(OUT).size, sha256: sha256(OUT) },
};
fs.writeFileSync(REPORT, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
