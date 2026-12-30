import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BANK_PATH = path.resolve(HERE, '../../../../../../content/quiz/banks/gk2026-hb-YY.json');
const SOURCE_HTML = path.resolve(HERE, '../../../../../../料/题库/2026湖北新高考I卷-A级打印版/2026高考湖北新高考I卷-英语-打印版.html');
const CARDS_PATH = path.join(HERE, 'data/method-cards-yy.json');
const TEMPLATE = path.join(HERE, 'template.html');
const APP = path.join(HERE, 'app.js');
const STYLES = path.join(HERE, 'styles.css');
const OUT = path.join(HERE, 'index.html');

const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const sha256 = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const bank = read(BANK_PATH);
const cards = read(CARDS_PATH);
const qById = Object.fromEntries(bank.items.map(q => [q.id, q]));

const transformed = {};
let transcriptCount = 0;
for (const q of bank.items) {
  const copy = { ...q };
  const n = Number(copy.n);
  if (n <= 20) {
    const m = String(copy.solution || '').match(/【录音原文】\s*(?:原文：)?\s*([\s\S]+)$/);
    if (!m || m[1].trim().length < 30) throw new Error(`listening transcript missing for ${copy.id}`);
    copy.audioDependent = true;
    copy.passage = m[1].trim();
    copy.displayStem = String(copy.stem || '').replace(/^听录音，回答以下小题。\s*/, '').trim();
    transcriptCount += 1;
  } else if (n >= 36 && n <= 40) {
    copy.displayStem = `${n}. 从短文后 A—G 选项中选出最佳选项，填入第 ${n} 空。`;
  } else if (n >= 41 && n <= 55) {
    copy.displayStem = `${n}. 根据短文，选择最佳选项填入第 ${n} 空。`;
  } else if (n >= 56 && n <= 65) {
    copy.displayStem = `${n}. 在空白处填入 1 个适当的单词或括号内单词的正确形式。`;
  }
  transformed[copy.id] = copy;
}
const qForCards = Object.fromEntries(cards.cards.map(c => [c.questionId, transformed[c.questionId]]));
const cardsSorted = [...cards.cards].sort((a, b) => a.questionId.localeCompare(b.questionId));
const html = fs.readFileSync(TEMPLATE, 'utf8');
const appText = fs.readFileSync(APP, 'utf8');
const stylesText = fs.readFileSync(STYLES, 'utf8');

const toolPositions = cardsSorted.map(c => c.toolChoices.findIndex(t => t.correct));
const checks = {
  cardCount: cardsSorted.length === 67,
  uniqueQuestionIds: new Set(cardsSorted.map(c => c.questionId)).size === cardsSorted.length,
  allQuestionsExist: cardsSorted.every(c => Boolean(transformed[c.questionId])),
  cardIdsSequential: cardsSorted.every((c, i) => c.id === `M-YY-${String(i + 1).padStart(2, '0')}` && c.questionId === `GK2026-YY-${String(i + 1).padStart(2, '0')}`),
  eachHasFourTools: cardsSorted.every(c => Array.isArray(c.toolChoices) && c.toolChoices.length === 4 && c.toolChoices.filter(t => t.correct).length === 1),
  toolNamesUniquePerCard: cardsSorted.every(c => new Set(c.toolChoices.map(t => t.name)).size === 4),
  toolPositionsVaried: toolPositions.filter(x => x === 0).length === 17 && toolPositions.filter(x => x === 1).length === 17 && toolPositions.filter(x => x === 2).length === 17 && toolPositions.filter(x => x === 3).length === 16,
  eachHasFirstLook: cardsSorted.every(c => Array.isArray(c.firstLook) && c.firstLook.length >= 3),
  eachHasThinking: cardsSorted.every(c => Array.isArray(c.thinking) && c.thinking.length >= 3),
  eachHasAnswer: cardsSorted.every(c => c.answer && c.answer.form && c.answer.check),
  eachHasPitfalls: cardsSorted.every(c => Array.isArray(c.pitfalls) && c.pitfalls.length >= 2),
  eachShortAtMost8: cardsSorted.every(c => [...c.short].length <= 8),
  eachHasReviewStatus: cardsSorted.every(c => c.reviewStatus === 'draft'),
  eachHasReviewObject: cardsSorted.every(c => c.review && c.review.status === 'draft' && c.review.methodLibrary === 'self-authored-en-v0.1' && c.methodLibrary === 'self-authored-en-v0.1'),
  eachHasSourceRefs: cardsSorted.every(c => Array.isArray(c.sourceRefs) && c.sourceRefs.length >= 2),
  allQuestionsHaveAnswers: cardsSorted.every(c => Boolean(qById[c.questionId].hasAnswer) && String(qById[c.questionId].answer || '').length > 0),
  allQuestionsHaveSolutions: cardsSorted.every(c => Boolean(qById[c.questionId].hasSolution) && String(qById[c.questionId].solution || '').length > 0),
  hasFifthStepReview: html.includes('id="stepReview"') && html.includes('id="reviewErrorType"') && html.includes('id="reviewQueue"') && html.includes('id="btnRetest"'),
  hasPassageSupport: appText.includes('passageBox') && stylesText.includes('.passageBox') && html.includes('英语做题方法论教练'),
  hasAudioSupport: appText.includes('audioDependent') && appText.includes('录音原文（题库解析所附）') && html.includes('听力 1—20 无音频'),
  audioCount20: transcriptCount === 20 && Object.values(transformed).filter(q => q.audioDependent).length === 20 && Object.values(transformed).filter(q => q.audioDependent).every(q => String(q.passage || '').length >= 30),
  hasDisplayStemForSharedPassage: [36, 41, 56, 66, 67].every(n => {
    const q = transformed[`GK2026-YY-${String(n).padStart(2, '0')}`];
    if (n === 36) return /A—G/.test(q.displayStem || '');
    if (n === 41) return /第 41 空/.test(q.displayStem || '');
    if (n === 56) return /空白处/.test(q.displayStem || '');
    return !q.displayStem && (n === 66 ? q.stem.includes('Ranking My College Life Essentials') : q.stem.includes('续写两段'));
  }),
  noExternalRuntime: !html.includes('tex-svg-full') && !/https?:\/\//.test(html),
  passageCount65: Object.values(transformed).filter(q => String(q.passage || '').trim().length > 0).length === 65,
  optionCount180: Object.values(transformed).reduce((n, q) => n + (q.options ? q.options.length : 0), 0) === 180,
  sourceHtmlExists: fs.existsSync(SOURCE_HTML),
};

const pack = {
  schema: 'p209/method-pack-yy/v0.1',
  generatedAt: cards.baseDate + 'T00:00:00+08:00',
  title: cards.title,
  subjectCode: cards.subjectCode,
  baseDate: cards.baseDate,
  examDate: cards.examDate,
  questions: qForCards,
  cards: cardsSorted,
};

const required = ['allQuestionsExist', 'cardCount', 'cardIdsSequential', 'uniqueQuestionIds', 'eachHasFourTools', 'toolNamesUniquePerCard', 'toolPositionsVaried', 'eachHasFirstLook', 'eachHasThinking', 'eachHasAnswer', 'eachHasPitfalls', 'eachShortAtMost8', 'eachHasReviewStatus', 'eachHasReviewObject', 'eachHasSourceRefs', 'allQuestionsHaveAnswers', 'allQuestionsHaveSolutions', 'hasFifthStepReview', 'hasPassageSupport', 'hasAudioSupport', 'audioCount20', 'hasDisplayStemForSharedPassage', 'noExternalRuntime', 'passageCount65', 'optionCount180', 'sourceHtmlExists'];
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
  passageDependentCount: 65,
  audioDependentCount: 20,
  hashes: {
    indexHtml: sha256(OUT),
    cards: sha256(CARDS_PATH),
    questions: sha256(BANK_PATH),
    sourceHtml: sha256(SOURCE_HTML),
  },
  sizes: { indexHtml: fs.statSync(OUT).size, cardsJson: fs.statSync(CARDS_PATH).size, bankJson: fs.statSync(BANK_PATH).size },
};
fs.writeFileSync(path.join(HERE, 'build-report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(report, null, 2));
