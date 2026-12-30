import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BANK_PATH = path.resolve(HERE, '../../../../../../content/quiz/banks/gk2026-hb-SW.json');
const CARDS_PATH = path.join(HERE, 'data/method-cards-bio.json');
const TEMPLATE = path.join(HERE, 'template.html');
const OUT = path.join(HERE, 'index.html');
const VENDOR_DST = path.join(HERE, 'vendor/tex-svg-full.js');

const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const sha256 = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const bank = read(BANK_PATH);
const cards = read(CARDS_PATH);
const qById = Object.fromEntries(bank.items.map(q => [q.id, q]));

// 题库解析错位修复（只重排题库自身文本，不新增内容）：个别题把 A 项前的材料与设问并入了 A 项。
const repairedIds = [];
function repairSplitOptionStem(q) {
  if (!q || !Array.isArray(q.options) || !q.options.length) return;
  const m = String(q.options[0].text || '').match(/^(.*?)\n\n(下列叙述[^\n]*)\nA\.\s*(.*)$/s);
  if (!m) return;
  q.stem = String(q.stem || '') + m[1] + '\n\n' + m[2];
  q.options = q.options.map((o, i) => i === 0 ? { ...o, text: m[3] } : o);
  q.stemRepairedFromSplitOption = true;
  repairedIds.push(q.id);
}
Object.values(qById).forEach(repairSplitOptionStem);
const cardsSortedRaw = [...cards.cards].sort((a, b) => a.questionId.localeCompare(b.questionId));
const cardsSorted = cardsSortedRaw;
const figureDependentCount = cardsSorted.filter(c => c.figureDependent === true).length;
let html = fs.readFileSync(TEMPLATE, 'utf8');

const checks = {
  cardCount: cardsSorted.length === 22,
  uniqueQuestionIds: new Set(cardsSorted.map(c => c.questionId)).size === cardsSorted.length,
  allQuestionsExist: cardsSorted.every(c => Boolean(qById[c.questionId])),
  eachHasFourTools: cardsSorted.every(c => Array.isArray(c.toolChoices) && c.toolChoices.length === 4 && c.toolChoices.filter(t => t.correct).length === 1),
  eachHasFirstLook: cardsSorted.every(c => Array.isArray(c.firstLook) && c.firstLook.length >= 3),
  eachHasThinking: cardsSorted.every(c => Array.isArray(c.thinking) && c.thinking.length >= 3),
  eachHasAnswer: cardsSorted.every(c => c.answer && c.answer.form && c.answer.check),
  eachHasPitfalls: cardsSorted.every(c => Array.isArray(c.pitfalls) && c.pitfalls.length >= 2),
  eachShortAtMost8: cardsSorted.every(c => [...c.short].length <= 8),
  eachHasReviewStatus: cardsSorted.every(c => ['draft', 'verified', 'needs-repair'].includes(c.reviewStatus)),
  eachHasReviewObject: cardsSorted.every(c => c.review && c.review.status === 'draft' && c.review.methodLibrary === 'self-authored-bio-v0.1' && c.methodLibrary === 'self-authored-bio-v0.1'),
  eachHasSourceRefs: cardsSorted.every(c => Array.isArray(c.sourceRefs) && c.sourceRefs.length >= 1),
  allQuestionsHaveAnswers: cardsSorted.every(c => Boolean(qById[c.questionId].hasAnswer) && String(qById[c.questionId].answer || '').length > 0),
  hasFifthStepReview: html.includes('id="stepReview"') && html.includes('id="reviewErrorType"') && html.includes('id="reviewQueue"') && html.includes('id="btnRetest"'),
  hasMhchem: html.includes('vendor/tex-svg-full.js') && html.includes("'[+]': ['mhchem']") && fs.existsSync(VENDOR_DST),
  splitOptionStemRepaired: repairedIds.includes('GK2026-SW-14') && repairedIds.includes('GK2026-SW-17') && qById['GK2026-SW-14'].stem.includes('A、B 区段的染色体') && !qById['GK2026-SW-14'].options[0].text.includes('下列叙述') && qById['GK2026-SW-17'].stem.includes('圆粒与皱粒表型比') && !qById['GK2026-SW-17'].options[0].text.includes('下列叙述'),
  figureDependentFlagged: figureDependentCount === 7,
};

const pack = {
  schema: 'p209/method-pack/v0.5',
  generatedAt: cards.baseDate + 'T00:00:00+08:00',
  title: cards.title,
  subjectCode: cards.subjectCode,
  baseDate: cards.baseDate,
  examDate: cards.examDate,
  questions: Object.fromEntries(cardsSorted.map(c => [c.questionId, qById[c.questionId]])),
  cards: cardsSorted,
};
if (!checks.allQuestionsExist || !checks.cardCount || !checks.uniqueQuestionIds || !checks.eachHasFourTools || !checks.eachShortAtMost8 || !checks.eachHasReviewStatus || !checks.eachHasReviewObject || !checks.eachHasSourceRefs || !checks.allQuestionsHaveAnswers || !checks.hasMhchem) {
  console.error(JSON.stringify({ ok: false, checks }, null, 2));
  process.exit(1);
}

if (!fs.existsSync(VENDOR_DST)) { console.error('缺少 vendor/tex-svg-full.js'); process.exit(1); }

html = html.replace('/*__PACK__*/null', JSON.stringify(pack));
fs.writeFileSync(OUT, html, 'utf8');

const report = {
  ok: Object.values(checks).every(Boolean),
  generatedAt: pack.generatedAt,
  checks,
  questions: cardsSorted.length,
  cards: cardsSorted.length,
  toolChoices: cardsSorted.reduce((n, c) => n + c.toolChoices.length, 0),
  repairedIds,
  figureDependentCount,
  hashes: {
    indexHtml: sha256(OUT),
    cards: sha256(CARDS_PATH),
    questions: sha256(BANK_PATH),
    vendor: sha256(VENDOR_DST),
  },
  sizes: { indexHtml: fs.statSync(OUT).size },
};
fs.writeFileSync(path.join(HERE, 'build-report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(report, null, 2));
