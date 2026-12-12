#!/usr/bin/env node
/*
 * M5D3 · 28 道主观题参考答法
 * 只把题库原有 ref 拆成「关键一步 / 常见易错」，不引入外部答案。
 * 产物明确标为 ref-derived，不能冒充官方标准答案。
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../..');
const QUIZ = path.join(ROOT, 'content/knowledge/quiz.json');
const DEBT = path.join(ROOT, '应用-v2/contracts/content-debt-index.json');
const REV = 'm5d3-ref-derived-20261207';

const quiz = JSON.parse(fs.readFileSync(QUIZ, 'utf8'));
const subjective = quiz.questions.filter(q => q.type === '主观');
if (subjective.length !== 28) throw new Error(`expected 28 subjective, got ${subjective.length}`);

const clean = s => String(s || '').replace(/\s+/g, ' ').trim().replace(/[。；;]+$/, '');
let changed = 0;

for (const q of subjective) {
  const ref = clean(q.ref);
  if (!ref) throw new Error(`${q.no}: missing ref`);
  const parts = ref.split(/\s*[|｜]\s*/);
  let steps = clean(parts[0]);
  let errors = clean(parts.slice(1).join('；'));
  if (!errors) {
    const m = steps.match(/常见易错[：:]\s*(.+)$/);
    if (m) { errors = clean(m[1]); steps = clean(steps.slice(0, m.index)); }
  }
  errors = clean(errors.replace(/^常见易错[：:]\s*/, ''));
  if (!steps || !errors) throw new Error(`${q.no}: cannot split ref`);

  q.ans = `关键一步：${steps}。\n常见易错：${errors}。`;
  q.exp = `参考答法（据原 ref 整理，非官方标准答案）：先写本板块的关键一步，再列至少两条常见易错；自评时只看要点是否命中，不要求逐字一致。`;
  q.ansStatus = 'ref-derived';
  q.ansSource = 'quiz.json#ref';
  q.ansVersion = REV;
  q.ansNote = '由题库原有 ref 整理的参考答法，未经官方/教师核对；用于自评提示，不作为标准答案。';
  changed++;
}

quiz.answerPolicy = {
  subjective: 'ref-derived',
  official: 'pending',
  note: '28 道主观题已有据 ref 整理的参考答法与解析；官方标准答案仍待核对，不冒充官方答案。',
  rev: REV
};

fs.writeFileSync(QUIZ, JSON.stringify(quiz, null, 2) + '\n', 'utf8');

const debt = JSON.parse(fs.readFileSync(DEBT, 'utf8'));
const t = debt.totals || (debt.totals = {});
t.subjective = subjective.length;
t.subjectiveMissingAns = 0;
t.subjectiveMissingExp = 0;
t.subjectivePendingStatus = 0;
t.subjectiveRefDerived = subjective.length;
t.subjectiveOfficialPending = subjective.length;
debt.source = 'content/knowledge/quiz.json + content/knowledge/cards 源仓；主观题 28 道已按 ref 整理参考答法（ref-derived）';
debt.generated = new Date().toISOString();

for (const b of Object.values(debt.byBoard || {})) {
  if (b.subjective > 0) {
    b.subjectMissingAns = 0;
    b.subjectMissingExp = 0;
    b.subjectRefDerived = b.subjective;
    b.subjectOfficialPending = b.subjective;
  }
}

fs.writeFileSync(DEBT, JSON.stringify(debt, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({
  changed,
  quiz: QUIZ,
  debt: DEBT,
  policy: quiz.answerPolicy,
  totals: {
    subjectiveMissingAns: t.subjectiveMissingAns,
    subjectiveRefDerived: t.subjectiveRefDerived,
    subjectiveOfficialPending: t.subjectiveOfficialPending
  }
}, null, 2));
