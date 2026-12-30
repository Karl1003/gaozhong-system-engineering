import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../../../../../../..');
const WB = path.join(ROOT, '学业工作台');
const BANK_PATH = path.join(WB, 'content/quiz/banks/gk2026-hb-SW.json');
const MANIFEST_PATH = path.join(WB, 'content/quiz/manifest.json');
const SOURCE_HTML = path.join(WB, '料/题库/2026湖北新高考I卷-A级打印版/2026高考湖北新高考I卷-生物-打印版.html');
const CARDS_PATH = path.join(HERE, 'data/method-cards-bio.json');
const TEMPLATE_PATH = path.join(HERE, 'template.html');
const QUESTIONS_PATH = path.join(HERE, 'questions.json');
const INDEX_PATH = path.join(HERE, 'index.html');

const BASE_DATE = '2026-12-30';
const EXAM_DATE = '2027-01-25';
const REVIEW_DUE = '2026-12-31';
const REVIEW_NEXT_DUE = '2027-01-02';
const TIME_LIMIT_SECONDS = 75 * 60;

const sha256File = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

const manifest = readJson(MANIFEST_PATH);
const sourceMeta = manifest.sources.find((s) => s.id === 'gk2026-hb');
if (!sourceMeta) throw new Error('manifest 缺少 gk2026-hb');
const swAudit = sourceMeta.sourceAudit.bySubject.find((s) => s.subject === 'SW');
if (!swAudit) throw new Error('manifest 缺少生物 sourceAudit');
const expectedSourceSha = String(swAudit.sha256).replace(/^sha256:/, '');
const actualSourceSha = sha256File(SOURCE_HTML);
if (actualSourceSha !== expectedSourceSha) throw new Error(`原卷 HTML sha 不一致：${actualSourceSha} !== ${expectedSourceSha}`);

const bank = readJson(BANK_PATH);
const cardPack = readJson(CARDS_PATH);
const cards = cardPack.cards || [];
if (cards.length !== 22) throw new Error('生物方法卡应为 22 张');
const cardByQid = new Map(cards.map((c) => [c.questionId, c]));

function parseScore(text) {
  const m = String(text || '').match(/\d+(?:\.\d+)?/);
  if (!m) throw new Error('无法解析分值：' + text);
  return Number(m[0]);
}

const repairedIds = [];
const repairedKinds = {};

function repairSplitOptionStem(q) {
  if (!q || !Array.isArray(q.options) || !q.options.length) return;
  const m = String(q.options[0].text || '').match(/^(.*?)\n\n(下列叙述[^\n]*)\nA\.\s*(.*)$/s);
  if (!m) return;
  q.stem = String(q.stem || '') + m[1] + '\n\n' + m[2];
  q.options = q.options.map((o, i) => (i === 0 ? { ...o, text: m[3] } : o));
  repairedIds.push(q.id);
  repairedKinds[q.id] = 'split-option-stem';
}

function repairSubjectiveOptions(q) {
  if (!q || !Array.isArray(q.options) || !q.options.length) return;
  const last = q.options[q.options.length - 1];
  const m = String(last.text || '').match(/^(.*?)\n(\(\d+\)[\s\S]+)$/);
  if (m) {
    last.text = m[1];
    const optLines = q.options.map((o) => `${o.key}. ${o.text}`).join('\n');
    q.stem = String(q.stem || '').replace(/\s+$/, '') + '\n' + optLines + '\n' + m[2];
    repairedIds.push(q.id);
    repairedKinds[q.id] = 'subjective-options-to-stem';
  } else if (q.type !== '单选题') {
    const optLines = q.options.map((o) => `${o.key}. ${o.text}`).join('\n');
    q.stem = String(q.stem || '').replace(/\s+$/, '') + '\n' + optLines;
    repairedIds.push(q.id);
    repairedKinds[q.id] = 'subjective-options-to-stem';
  }
  q.options = [];
}

function splitAnswerParts(answer) {
  const text = String(answer || '').trim();
  const re = /(?:^|\n)\s*[（(](\d+)[）)]\s*/g;
  const matches = Array.from(text.matchAll(re));
  if (!matches.length) return [{ n: 1, text }];
  const parts = [];
  matches.forEach((m, i) => {
    const start = m.index + m[0].length;
    const end = i + 1 < matches.length ? matches[i + 1].index : text.length;
    const body = text.slice(start, end).trim();
    if (body) parts.push({ n: Number(m[1]), text: body });
  });
  return parts.length ? parts : [{ n: 1, text }];
}

const rawQuestions = bank.items.map((raw) => {
  const q = JSON.parse(JSON.stringify(raw));
  repairSplitOptionStem(q);
  if (q.type !== '单选题') repairSubjectiveOptions(q);
  return q;
});

const questions = rawQuestions.map((raw) => {
  if (raw.source !== 'gk2026-hb' || raw.subject !== 'SW') throw new Error(raw.id + ' 来源或学科不符');
  if (!raw.hasAnswer || !raw.hasSolution || !raw.answer || !raw.solution) throw new Error(raw.id + ' 答案或解析不齐');
  if (/待核|待补|自解/.test(raw.solution)) throw new Error(raw.id + ' 解析带待核/自补标注');
  if (raw.quality !== '真题原卷解析版') throw new Error(raw.id + ' quality 不是真题原卷解析版');
  const card = cardByQid.get(raw.id);
  if (!card) throw new Error('缺少方法卡：' + raw.id);
  const isChoice = raw.type === '单选题';
  const scoringMode = isChoice ? 'single-exact' : 'self-eval';
  const maxScore = parseScore(raw.score);
  if (isChoice && maxScore !== 2) throw new Error(raw.id + ' 单选分值不是 2 分');
  if (!isChoice && maxScore !== 16) throw new Error(raw.id + ' 主观题分值不是 16 分');
  const q = {
    id: raw.id,
    n: raw.n,
    kind: isChoice ? 'choice' : 'subjective',
    type: raw.type,
    stem: raw.stem,
    options: raw.options || [],
    answer: raw.answer,
    solution: raw.solution,
    scoreText: raw.score,
    maxScore,
    page: raw.page,
    knowledge: raw.knowledge,
    source: raw.source,
    sourceTitle: raw.sourceTitle,
    sourceFile: raw.sourceFile,
    quality: raw.quality,
    scoringMode,
    figureDependent: card.figureDependent === true,
    method: {
      id: card.id,
      short: card.short,
      firstLook: card.firstLook,
      toolName: card.tool && card.tool.name,
      toolChoices: card.toolChoices,
      thinking: card.thinking,
      answerForm: card.answer && card.answer.form,
      answerCheck: card.answer && card.answer.check,
      pitfalls: card.pitfalls,
      methodLibrary: card.methodLibrary,
      review: card.review
    }
  };
  if (!isChoice) {
    const parts = splitAnswerParts(raw.answer);
    q.rubric = parts;
    q.selfEvalNote = '主观题不自动判分；交卷后对照官方答案逐问勾选“这问我能写出”，系统只做自评汇总，不计入客观分。';
  }
  return q;
});

const objective = questions.filter((q) => q.scoringMode === 'single-exact');
const subjective = questions.filter((q) => q.scoringMode === 'self-eval');
const objectiveScore = objective.reduce((s, q) => s + q.maxScore, 0);
const subjectiveScore = subjective.reduce((s, q) => s + q.maxScore, 0);

const data = {
  schema: 'p209-v11-bio-exam/v1',
  generatedAt: BASE_DATE + 'T00:00:00+08:00',
  baseDate: BASE_DATE,
  examDate: EXAM_DATE,
  reviewDueDate: REVIEW_DUE,
  reviewNextDueAfterPass: REVIEW_NEXT_DUE,
  subject: 'SW',
  subjectName: '生物',
  source: 'gk2026-hb',
  sourceTitle: '2026年湖北高考（新高考 I 卷）',
  sourceNote: 'A 级原卷打印版（原卷 + 参考答案与解析）；题干、答案、解析取自 content/quiz/banks/gk2026-hb-SW.json；仅在构建副本修复 14/17/22 题显示错位，不改源库、不新增题目内容。',
  sourceAudit: {
    sourceHtmlFile: '2026高考湖北新高考I卷-生物-打印版.html',
    sourceHtmlSha256: actualSourceSha,
    manifestSha256: expectedSourceSha,
    match: true
  },
  timeLimitSeconds: TIME_LIMIT_SECONDS,
  timeLimitNote: '75:00 按湖北新高考生物选考科目常规时长设置；原卷打印版未载明考试时长，待核。',
  selectionPolicy: '2026 湖北高考生物 A 级原卷全部 22 题整卷：18 道单选自动判分（每题 2 分，共 36 分）+ 4 道实验/填空主观题只给官方答案与自评（每题 16 分，共 64 分，不自动判分）。',
  questionCount: questions.length,
  objectiveCount: objective.length,
  subjectiveCount: subjective.length,
  totalScore: objectiveScore + subjectiveScore,
  objectiveScore,
  subjectiveScore,
  figureDependentCount: questions.filter((q) => q.figureDependent).length,
  repairedIds,
  repairedKinds,
  questions
};

const template = fs.readFileSync(TEMPLATE_PATH, 'utf8');
const embedded = JSON.stringify(data).replace(/</g, '\\u003c');
const html = template.replace('__P209_DATA_JSON__', embedded);
if (html === template) throw new Error('template.html 缺少 __P209_DATA_JSON__ 占位符');
fs.writeFileSync(QUESTIONS_PATH, JSON.stringify(data, null, 2) + '\n', 'utf8');
fs.writeFileSync(INDEX_PATH, html, 'utf8');

const checks = {
  sourceHtmlShaMatch: true,
  all22FromGk2026HbBio: questions.length === 22 && questions.every((q) => q.source === 'gk2026-hb' && q.sourceFile === '2026高考湖北新高考I卷-生物-打印版.html'),
  allHaveVerifiedAnswerAndSolution: questions.every((q) => q.source === 'gk2026-hb' && q.answer && q.solution && q.quality === '真题原卷解析版'),
  noPendingCaveats: questions.every((q) => !/待核|待补|自解/.test(q.solution)),
  eighteenChoices: objective.length === 18 && objective.every((q) => q.kind === 'choice' && q.maxScore === 2),
  fourSubjective: subjective.length === 4 && subjective.every((q) => q.kind === 'subjective' && q.maxScore === 16),
  fullPaperScore100: objectiveScore === 36 && subjectiveScore === 64 && data.totalScore === 100,
  everyChoiceHasFourOptions: objective.every((q) => Array.isArray(q.options) && q.options.length === 4 && q.options.every((o) => o.text)),
  everyChoiceAnswerInOptions: objective.every((q) => q.options.some((o) => o.key === q.answer)),
  everySubjectiveHasRawAnswerParts: subjective.every((q) => Array.isArray(q.rubric) && q.rubric.length >= 4 && q.rubric.every((p) => p.text && p.text.length >= 1)),
  everyQuestionHasMethodCard: questions.every((q) => q.method && Array.isArray(q.method.firstLook) && q.method.firstLook.length >= 3 && Array.isArray(q.method.toolChoices) && q.method.toolChoices.length === 4 && q.method.toolChoices.filter((t) => t.correct).length === 1 && Array.isArray(q.method.thinking) && q.method.thinking.length >= 3 && q.method.answerForm && Array.isArray(q.method.pitfalls) && q.method.pitfalls.length >= 2),
  figureDependentFlagged: data.figureDependentCount === 7,
  q14AndQ17SplitOptionRepaired: repairedKinds['GK2026-SW-14'] === 'split-option-stem' && repairedKinds['GK2026-SW-17'] === 'split-option-stem' && !questions[13].options[0].text.includes('下列叙述') && !questions[16].options[0].text.includes('下列叙述') && questions[13].stem.includes('下列叙述错误的是'),
  q22SubquestionsMovedToStem: repairedKinds['GK2026-SW-22'] === 'subjective-options-to-stem' && questions[21].stem.includes('(5)') && questions[21].stem.includes("5'-GUCUGUGCAUCAUGGAAGC-3'") && questions[21].options.length === 0,
  hasMethodReviewDraft: questions.every((q) => q.method.review && q.method.review.status === 'draft')
};

const report = {
  schema: 'p209-v11-build-report/v1',
  ok: Object.values(checks).every(Boolean),
  generatedAt: data.generatedAt,
  baseDate: BASE_DATE,
  examDate: EXAM_DATE,
  questionCount: data.questionCount,
  objectiveCount: data.objectiveCount,
  subjectiveCount: data.subjectiveCount,
  objectiveScore,
  subjectiveScore,
  totalScore: data.totalScore,
  timeLimitSeconds: TIME_LIMIT_SECONDS,
  figureDependentCount: data.figureDependentCount,
  repairedIds,
  repairedKinds,
  checks,
  hashes: {
    questionsJson: sha256File(QUESTIONS_PATH),
    indexHtml: sha256File(INDEX_PATH),
    cards: sha256File(CARDS_PATH),
    bank: sha256File(BANK_PATH),
    sourceHtml: actualSourceSha
  },
  sizes: {
    questionsJson: fs.statSync(QUESTIONS_PATH).size,
    indexHtml: fs.statSync(INDEX_PATH).size,
    cards: fs.statSync(CARDS_PATH).size
  }
};
if (!report.ok) {
  console.error(JSON.stringify({ ok: false, checks }, null, 2));
  process.exit(1);
}
fs.writeFileSync(path.join(HERE, 'build-report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({ ok: true, questionCount: data.questionCount, objectiveCount: data.objectiveCount, subjectiveCount: data.subjectiveCount, objectiveScore, subjectiveScore, totalScore: data.totalScore, figureDependentCount: data.figureDependentCount, repairedIds, checksPassed: Object.values(checks).filter(Boolean).length, checksTotal: Object.keys(checks).length, bytes: report.sizes.indexHtml, sha256: report.hashes.indexHtml }, null, 2));
