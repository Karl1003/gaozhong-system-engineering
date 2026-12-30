import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const V6 = path.resolve(HERE, '../v6-真实闭环');
const QUESTIONS_PATH = path.join(V6, 'questions.json');
const BANK_PATH = path.resolve(HERE, '../../../../../../content/quiz/banks/gk2026-hb-SX.json');
const CARDS_PATH = path.join(HERE, 'data/method-cards-math.json');
const TEMPLATE = path.join(HERE, 'template.html');
const OUT = path.join(HERE, 'index.html');
const VENDOR_SRC = path.join(V6, 'vendor/tex-svg.js');
const VENDOR_DST = path.join(HERE, 'vendor/tex-svg.js');

const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const sha256 = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const qpack = read(QUESTIONS_PATH);
const bank = read(BANK_PATH);
const cards = read(CARDS_PATH);
const qById = Object.fromEntries(qpack.questions.map(q => [q.id, q]));
for (const it of bank.items) if (!qById[it.id]) qById[it.id] = it;
const cardsSorted = [...cards.cards].sort((a, b) => a.questionId.localeCompare(b.questionId));
let html = fs.readFileSync(TEMPLATE, 'utf8');

const checks = {
  cardCount: cardsSorted.length === 19,
  uniqueQuestionIds: new Set(cardsSorted.map(c => c.questionId)).size === cardsSorted.length,
  allQuestionsExist: cardsSorted.every(c => Boolean(qById[c.questionId])),
  eachHasFourTools: cardsSorted.every(c => Array.isArray(c.toolChoices) && c.toolChoices.length === 4 && c.toolChoices.filter(t => t.correct).length === 1),
  eachHasFirstLook: cardsSorted.every(c => Array.isArray(c.firstLook) && c.firstLook.length >= 3),
  eachHasThinking: cardsSorted.every(c => Array.isArray(c.thinking) && c.thinking.length >= 3),
  eachHasAnswer: cardsSorted.every(c => c.answer && c.answer.form && c.answer.check),
  eachHasPitfalls: cardsSorted.every(c => Array.isArray(c.pitfalls) && c.pitfalls.length >= 2),
  eachShortAtMost8: cardsSorted.every(c => [...c.short].length <= 8),
  eachHasReviewStatus: cardsSorted.every(c => ['draft', 'verified', 'needs-repair'].includes(c.reviewStatus)),
  eachHasSourceRefs: cardsSorted.every(c => Array.isArray(c.sourceRefs) && c.sourceRefs.length >= 1),
  hasFifthStepReview: html.includes('id="stepReview"') && html.includes('id="reviewErrorType"') && html.includes('id="reviewQueue"') && html.includes('id="btnRetest"'),
};

const pack = {
  schema: 'p209/method-pack/v0.5',
  generatedAt: cards.baseDate + 'T00:00:00+08:00',
  title: cards.title,
  baseDate: cards.baseDate,
  examDate: cards.examDate,
  questions: Object.fromEntries(cardsSorted.map(c => [c.questionId, qById[c.questionId]])),
  cards: cardsSorted,
};
if (!checks.allQuestionsExist || !checks.cardCount || !checks.uniqueQuestionIds || !checks.eachHasFourTools || !checks.eachShortAtMost8 || !checks.eachHasReviewStatus || !checks.eachHasSourceRefs) {
  console.error(JSON.stringify({ ok: false, checks }, null, 2));
  process.exit(1);
}

fs.mkdirSync(path.dirname(VENDOR_DST), { recursive: true });
if (!fs.existsSync(VENDOR_DST)) fs.copyFileSync(VENDOR_SRC, VENDOR_DST);

html = html.replace('/*__PACK__*/null', JSON.stringify(pack));
fs.writeFileSync(OUT, html, 'utf8');

const report = {
  ok: Object.values(checks).every(Boolean),
  generatedAt: pack.generatedAt,
  checks,
  questions: cardsSorted.length,
  cards: cardsSorted.length,
  toolChoices: cardsSorted.reduce((n, c) => n + c.toolChoices.length, 0),
  hashes: {
    indexHtml: sha256(OUT),
    cards: sha256(CARDS_PATH),
    questions: sha256(QUESTIONS_PATH),
    vendor: sha256(VENDOR_DST),
  },
  sizes: { indexHtml: fs.statSync(OUT).size },
};
fs.writeFileSync(path.join(HERE, 'build-report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(report, null, 2));
