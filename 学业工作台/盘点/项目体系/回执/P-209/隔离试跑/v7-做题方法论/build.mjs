import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const V6 = path.resolve(HERE, '../v6-真实闭环');
const QUESTIONS_PATH = path.join(V6, 'questions.json');
const CARDS_PATH = path.join(HERE, 'data/method-cards-math.json');
const TEMPLATE = path.join(HERE, 'template.html');
const OUT = path.join(HERE, 'index.html');
const VENDOR_SRC = path.join(V6, 'vendor/tex-svg.js');
const VENDOR_DST = path.join(HERE, 'vendor/tex-svg.js');

const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const sha256 = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const qpack = read(QUESTIONS_PATH);
const cards = read(CARDS_PATH);
const qById = Object.fromEntries(qpack.questions.map(q => [q.id, q]));

const checks = {
  questionCount: qpack.questions.length === 9,
  cardCount: cards.cards.length === 9,
  uniqueQuestionIds: new Set(cards.cards.map(c => c.questionId)).size === cards.cards.length,
  allQuestionsExist: cards.cards.every(c => Boolean(qById[c.questionId])),
  eachHasFourTools: cards.cards.every(c => Array.isArray(c.toolChoices) && c.toolChoices.length === 4 && c.toolChoices.filter(t => t.correct).length === 1),
  eachHasFirstLook: cards.cards.every(c => Array.isArray(c.firstLook) && c.firstLook.length >= 3),
  eachHasThinking: cards.cards.every(c => Array.isArray(c.thinking) && c.thinking.length >= 3),
  eachHasAnswer: cards.cards.every(c => c.answer && c.answer.form && c.answer.check),
  eachHasPitfalls: cards.cards.every(c => Array.isArray(c.pitfalls) && c.pitfalls.length >= 2),
};

const pack = {
  schema: 'p209/method-pack/v0.1',
  generatedAt: new Date().toISOString(),
  title: cards.title,
  baseDate: cards.baseDate,
  examDate: cards.examDate,
  questions: qById,
  cards: cards.cards,
};
if (!checks.allQuestionsExist || !checks.cardCount || !checks.uniqueQuestionIds || !checks.eachHasFourTools) {
  console.error(JSON.stringify({ ok: false, checks }, null, 2));
  process.exit(1);
}

fs.mkdirSync(path.dirname(VENDOR_DST), { recursive: true });
if (!fs.existsSync(VENDOR_DST)) fs.copyFileSync(VENDOR_SRC, VENDOR_DST);

let html = fs.readFileSync(TEMPLATE, 'utf8');
html = html.replace('/*__PACK__*/null', JSON.stringify(pack));
fs.writeFileSync(OUT, html, 'utf8');

const report = {
  ok: Object.values(checks).every(Boolean),
  generatedAt: pack.generatedAt,
  checks,
  questions: qpack.questions.length,
  cards: cards.cards.length,
  toolChoices: cards.cards.reduce((n, c) => n + c.toolChoices.length, 0),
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
