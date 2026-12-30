import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BANK_PATH = path.resolve(HERE, '../../../../../../content/quiz/banks/gk2026-hb-YW.json');
const CARDS_PATH = path.join(HERE, 'data/method-cards-yw.json');
const TEMPLATE = path.join(HERE, 'template.html');
const APP = path.join(HERE, 'app.js');
const STYLES = path.join(HERE, 'styles.css');
const OUT = path.join(HERE, 'index.html');

const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const sha256 = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const bank = read(BANK_PATH);
const cards = read(CARDS_PATH);
const qById = Object.fromEntries(bank.items.map(q => [q.id, q]));
const cardsSorted = [...cards.cards].sort((a, b) => a.questionId.localeCompare(b.questionId));
const html = fs.readFileSync(TEMPLATE, 'utf8');
const appText = fs.readFileSync(APP, 'utf8');
const stylesText = fs.readFileSync(STYLES, 'utf8');

const toolPositions = cardsSorted.map(c => c.toolChoices.findIndex(t => t.correct));
const checks = {
  cardCount: cardsSorted.length === 22,
  uniqueQuestionIds: new Set(cardsSorted.map(c => c.questionId)).size === cardsSorted.length,
  allQuestionsExist: cardsSorted.every(c => Boolean(qById[c.questionId])),
  eachHasFourTools: cardsSorted.every(c => Array.isArray(c.toolChoices) && c.toolChoices.length === 4 && c.toolChoices.filter(t => t.correct).length === 1),
  toolPositionsVaried: toolPositions.filter(x => x === 0).length === 6 && toolPositions.filter(x => x === 1).length === 6 && toolPositions.filter(x => x === 2).length === 5 && toolPositions.filter(x => x === 3).length === 5,
  eachHasFirstLook: cardsSorted.every(c => Array.isArray(c.firstLook) && c.firstLook.length >= 3),
  eachHasThinking: cardsSorted.every(c => Array.isArray(c.thinking) && c.thinking.length >= 3),
  eachHasAnswer: cardsSorted.every(c => c.answer && c.answer.form && c.answer.check),
  eachHasPitfalls: cardsSorted.every(c => Array.isArray(c.pitfalls) && c.pitfalls.length >= 2),
  eachShortAtMost8: cardsSorted.every(c => [...c.short].length <= 8),
  eachHasReviewStatus: cardsSorted.every(c => c.reviewStatus === 'draft'),
  eachHasReviewObject: cardsSorted.every(c => c.review && c.review.status === 'draft' && c.review.methodLibrary === 'self-authored-yw-v0.1' && c.methodLibrary === 'self-authored-yw-v0.1'),
  eachHasSourceRefs: cardsSorted.every(c => Array.isArray(c.sourceRefs) && c.sourceRefs.length >= 2),
  allQuestionsHaveAnswers: cardsSorted.every(c => Boolean(qById[c.questionId].hasAnswer) && String(qById[c.questionId].answer || '').length > 0),
  hasFifthStepReview: html.includes('id="stepReview"') && html.includes('id="reviewErrorType"') && html.includes('id="reviewQueue"') && html.includes('id="btnRetest"'),
  hasPassageSupport: appText.includes('passageBox') && stylesText.includes('.passageBox') && html.includes('语文做题方法论教练'),
  noExternalRuntime: !html.includes('tex-svg-full') && !/https?:\/\//.test(html),
  passageCount21: bank.items.filter(q => String(q.passage || '').trim().length > 0).length === 21,
};

const pack = {
  schema: 'p209/method-pack-yw/v0.1',
  generatedAt: cards.baseDate + 'T00:00:00+08:00',
  title: cards.title,
  subjectCode: cards.subjectCode,
  baseDate: cards.baseDate,
  examDate: cards.examDate,
  questions: Object.fromEntries(cardsSorted.map(c => [c.questionId, qById[c.questionId]])),
  cards: cardsSorted,
};

const required = ['allQuestionsExist', 'cardCount', 'uniqueQuestionIds', 'eachHasFourTools', 'toolPositionsVaried', 'eachHasFirstLook', 'eachHasThinking', 'eachHasAnswer', 'eachHasPitfalls', 'eachShortAtMost8', 'eachHasReviewStatus', 'eachHasReviewObject', 'eachHasSourceRefs', 'allQuestionsHaveAnswers', 'hasFifthStepReview', 'hasPassageSupport', 'noExternalRuntime', 'passageCount21'];
if (!required.every(k => checks[k])) {
  console.error(JSON.stringify({ ok: false, checks }, null, 2));
  process.exit(1);
}

fs.writeFileSync(OUT, html.replace('/*__PACK__*/null', JSON.stringify(pack)), 'utf8');

const report = {
  ok: Object.values(checks).every(Boolean),
  generatedAt: pack.generatedAt,
  checks,
  questions: cardsSorted.length,
  cards: cardsSorted.length,
  toolChoices: cardsSorted.reduce((n, c) => n + c.toolChoices.length, 0),
  toolPositions,
  passageDependentCount: 21,
  hashes: {
    indexHtml: sha256(OUT),
    cards: sha256(CARDS_PATH),
    questions: sha256(BANK_PATH),
  },
  sizes: { indexHtml: fs.statSync(OUT).size },
};
fs.writeFileSync(path.join(HERE, 'build-report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(report, null, 2));
