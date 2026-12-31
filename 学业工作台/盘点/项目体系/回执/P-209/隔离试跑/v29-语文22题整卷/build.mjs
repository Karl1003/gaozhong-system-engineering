import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const P209 = path.resolve(HERE, '../..');
const QUESTIONS = path.join(P209, '隔离试跑/v16-语文22题整卷闭环/questions.json');
const METHODS = path.join(P209, '隔离试跑/v16-语文22题整卷闭环/data/method-cards-yw.json');
const JUDGMENT = path.join(P209, '隔离试跑/v19-应试判断逻辑库-v2.1/data/应试判断逻辑库.json');
const MODELS = path.join(P209, '隔离试跑/v26-统一题目模型层/data/unified-model-cards.json');
const OUT_DATA = path.join(HERE, 'data/chinese-exam-pack.json');
const OUT_REPORT = path.join(HERE, 'build-report.json');

const LOCKED = {
  questionsSha256: 'ae647e93fd8e0d6b36adbcf6013f8032e7d3d3404da08dc03a0b12c9225c4440',
  methodsSha256: '58ca1d9c966846ed68e8a84981b8fc86208c3fea00f66808ce58fda878903416',
  judgmentSha256: '75b7389d3cc8c574083f27912f84abf3d482d5c53be5fb5e8577f7230ab57783',
  modelsSha256: '2b25423704f44debd73ba8fd0080a7990b69c602e01333f371be6dd45f1048b9'
};

const SECTION_EXPECT = Object.freeze({
  'info-reading': { count: 5, score: 19 },
  'literary-reading': { count: 4, score: 20 },
  'classical-reading': { count: 5, score: 20 },
  poetry: { count: 3, score: 15 },
  language: { count: 4, score: 16 },
  writing: { count: 1, score: 60 }
});

const DUANJU_POSITIONS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

function sha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

function readLocked(file, expectedSha) {
  const buffer = fs.readFileSync(file);
  const digest = sha256(buffer);
  if (digest !== expectedSha) throw new Error('源文件哈希不匹配：' + path.basename(file) + ' ' + digest);
  return { buffer, digest, json: JSON.parse(buffer.toString('utf8').replace(/^\uFEFF/, '')) };
}

function normalizeMode(item) {
  if (item.kind === 'choice') return 'single-exact';
  if (item.kind === 'duanju') return 'multi-exact';
  if (item.kind === 'short' || item.kind === 'essay') return 'self-eval';
  throw new Error('未知语文题型：' + item.kind);
}

function cleanDisplayStem(item) {
  const source = String(item.displayStem || item.stem || '');
  return source.replace(/^\s*\d+\s*[.．、]\s*/, '').trim();
}

function normalizeMethodCards(cards) {
  const map = {};
  for (const card of cards) {
    if (!card || !card.id || !card.questionId) throw new Error('方法卡缺少 id/questionId');
    map[card.questionId] = {
      id: card.id,
      questionId: card.questionId,
      short: card.short || '',
      firstLook: card.firstLook || [],
      toolName: (card.tool && card.tool.name) || '',
      toolFamily: (card.tool && card.tool.family) || '',
      toolChoices: card.toolChoices || [],
      thinking: card.thinking || [],
      answer: card.answer || { form: '', check: '' },
      pitfalls: card.pitfalls || [],
      reviewStatus: card.reviewStatus || 'draft',
      sourceRefs: card.sourceRefs || []
    };
  }
  return map;
}

function normalizeRubric(item) {
  if (!Array.isArray(item.rubric)) return [];
  return item.rubric.map((entry) => typeof entry === 'string' ? entry.trim() : String((entry && entry.text) || '').trim()).filter(Boolean);
}

function main() {
  const source = readLocked(QUESTIONS, LOCKED.questionsSha256);
  const methods = readLocked(METHODS, LOCKED.methodsSha256);
  const judgment = readLocked(JUDGMENT, LOCKED.judgmentSha256);
  const models = readLocked(MODELS, LOCKED.modelsSha256);
  const raw = source.json;
  const rawQuestions = Array.isArray(raw.questions) ? raw.questions : [];
  if (rawQuestions.length !== 22) throw new Error('语文题数不是 22');
  if (!Array.isArray(raw.groups)) throw new Error('缺少语文材料组');
  const methodCards = normalizeMethodCards(methods.json.cards || []);
  if (Object.keys(methodCards).length !== 22) throw new Error('语文方法卡不是 22');

  const groupByQuestion = new Map();
  const materialGroups = [];
  for (const group of raw.groups) {
    const passage = String(group.passage || '').trim();
    if (!passage) continue;
    const questionIds = Array.isArray(group.questionIds) ? group.questionIds.slice() : [];
    if (!questionIds.length) throw new Error('材料组无题号：' + group.id);
    for (const id of questionIds) {
      if (groupByQuestion.has(id)) throw new Error('材料组重复覆盖题号：' + id);
      groupByQuestion.set(id, group.id);
    }
    materialGroups.push({
      id: group.id,
      section: group.section || '',
      label: group.label || group.passageLabel || '阅读材料',
      kind: group.passageKind || 'reading',
      questionIds,
      passage
    });
  }
  if (materialGroups.length !== 5) throw new Error('语文有文材料组不是 5：' + materialGroups.length);

  const judgmentQuestions = (judgment.json.questionCards || []).filter((card) => card.subject === '语文' || card.subjectCode === 'YW');
  const judgmentTypes = (judgment.json.typeCards || []).filter((card) => card.subject === '语文' || card.subjectCode === 'YW');
  const judgmentComposites = (judgment.json.compositeCards || []).filter((card) => card.subject === '语文' || card.subjectCode === 'YW');
  const modelCards = (models.json.modelCards || []).filter((card) => card.subjectCode === 'YW');
  if (judgmentQuestions.length !== 22 || judgmentTypes.length !== 7 || judgmentComposites.length !== 6 || modelCards.length !== 22) throw new Error('语文判断卡或模型卡数量不符');

  const questions = rawQuestions.map((item) => {
    const mode = normalizeMode(item);
    const groupId = groupByQuestion.get(item.id) || '';
    const group = groupId ? materialGroups.find((entry) => entry.id === groupId) : null;
    const materialFirst = Boolean(group && group.questionIds[0] === item.id);
    const answerRaw = String(item.answer == null ? '' : item.answer).trim();
    const answerDisplay = String(item.answerDisplay || item.answer || '').trim();
    const solution = String(item.solution == null ? '' : item.solution).trim();
    const card = methodCards[item.id];
    if (!card) throw new Error('缺少方法卡：' + item.id);
    let options = [];
    if (mode === 'single-exact') {
      options = (item.options || []).map((opt) => ({ key: opt.key, text: String(opt.text || '').trim() }));
    } else if (mode === 'multi-exact') {
      options = DUANJU_POSITIONS.map((key) => ({ key, text: '断此处' }));
    }
    return {
      id: item.id,
      n: item.n,
      kind: item.kind,
      type: item.type,
      section: item.section,
      sectionName: item.sectionName,
      scoringMode: mode,
      maxScore: item.maxScore,
      scoreText: item.scoreText,
      answer: answerDisplay,
      acceptedLetters: mode === 'multi-exact' && Array.isArray(item.acceptedLetters) ? item.acceptedLetters.slice() : null,
      options,
      stem: cleanDisplayStem(item),
      sourcePassage: String(item.passage || '').trim(),
      passageGroup: groupId,
      materialFirst,
      solution,
      rubric: mode === 'self-eval' ? normalizeRubric(item) : [],
      knowledge: item.knowledge,
      page: item.page,
      source: item.source,
      sourceTitle: item.sourceTitle,
      sourceFile: item.sourceFile,
      quality: item.quality,
      hasAnswer: answerRaw.length > 0,
      hasSolution: solution.length > 20,
      methodCardId: card.id,
      figureDependent: false
    };
  });

  const objective = questions.filter((item) => item.scoringMode !== 'self-eval');
  const subjective = questions.filter((item) => item.scoringMode === 'self-eval');
  const single = objective.filter((item) => item.scoringMode === 'single-exact');
  const duanju = objective.filter((item) => item.scoringMode === 'multi-exact');
  const short = subjective.filter((item) => item.kind === 'short');
  const essay = subjective.filter((item) => item.kind === 'essay');

  for (const [section, expect] of Object.entries(SECTION_EXPECT)) {
    const list = questions.filter((item) => item.section === section);
    const score = list.reduce((sum, item) => sum + item.maxScore, 0);
    if (list.length !== expect.count || Math.abs(score - expect.score) > 1e-9) throw new Error('语文分节不符：' + section + ' ' + list.length + '/' + score);
  }

  const audit = raw.sourceAudit || {};
  const pack = {
    schema: 'p209-chinese-exam-pack/v1',
    generatedAt: '2026-12-31',
    baseDate: raw.baseDate,
    examDate: raw.examDate,
    reviewDueDate: raw.reviewDueDate,
    reviewNextDueAfterPass: raw.reviewNextDueAfterPass,
    subject: 'YW',
    subjectName: '语文',
    source: raw.source,
    sourceTitle: raw.sourceTitle,
    sourceNote: raw.sourceNote,
    timeLimitSeconds: raw.timeLimitSeconds,
    timeLimitNote: raw.timeLimitNote,
    selectionPolicy: raw.selectionPolicy,
    scoringNote: raw.scoringNote,
    sections: raw.sections,
    sourceAudit: {
      questionsPath: '盘点/项目体系/回执/P-209/隔离试跑/v16-语文22题整卷闭环/questions.json',
      questionsSha256: source.digest,
      sourceHtmlSha256: audit.sourceHtmlSha256 || '',
      methodPath: '盘点/项目体系/回执/P-209/隔离试跑/v16-语文22题整卷闭环/data/method-cards-yw.json',
      methodSha256: methods.digest,
      judgmentPath: '盘点/项目体系/回执/P-209/隔离试跑/v19-应试判断逻辑库-v2.1/data/应试判断逻辑库.json',
      judgmentSha256: judgment.digest,
      modelsPath: '盘点/项目体系/回执/P-209/隔离试跑/v26-统一题目模型层/data/unified-model-cards.json',
      modelsSha256: models.digest
    },
    questionCount: questions.length,
    objectiveCount: objective.length,
    subjectiveCount: subjective.length,
    singleCount: single.length,
    duanjuCount: duanju.length,
    shortCount: short.length,
    essayCount: essay.length,
    totalScore: questions.reduce((sum, item) => sum + item.maxScore, 0),
    objectiveScore: objective.reduce((sum, item) => sum + item.maxScore, 0),
    subjectiveScore: subjective.reduce((sum, item) => sum + item.maxScore, 0),
    materialGroupCount: materialGroups.length,
    methodCardCount: Object.keys(methodCards).length,
    rubricCount: questions.reduce((sum, item) => sum + item.rubric.length, 0),
    materialGroups,
    methodCards,
    questions
  };
  if (pack.totalScore !== 150 || pack.objectiveScore !== 30 || pack.subjectiveScore !== 120) throw new Error('语文总分结构不是 150=30+120');
  if (pack.singleCount !== 9 || pack.duanjuCount !== 1 || pack.shortCount !== 11 || pack.essayCount !== 1) throw new Error('语文题型结构不符：' + pack.singleCount + '/' + pack.duanjuCount + '/' + pack.shortCount + '/' + pack.essayCount);
  if (pack.rubricCount !== 43) throw new Error('语文自评细则不是 43 条：' + pack.rubricCount);

  const json = JSON.stringify(pack, null, 2) + '\n';
  fs.mkdirSync(path.dirname(OUT_DATA), { recursive: true });
  fs.writeFileSync(OUT_DATA, json);
  const report = {
    ok: true,
    generatedAt: pack.generatedAt,
    questions: pack.questionCount,
    objectiveCount: pack.objectiveCount,
    subjectiveCount: pack.subjectiveCount,
    singleCount: pack.singleCount,
    duanjuCount: pack.duanjuCount,
    shortCount: pack.shortCount,
    essayCount: pack.essayCount,
    totalScore: pack.totalScore,
    objectiveScore: pack.objectiveScore,
    subjectiveScore: pack.subjectiveScore,
    materialGroups: pack.materialGroupCount,
    methodCards: pack.methodCardCount,
    rubricCount: pack.rubricCount,
    packBytes: Buffer.byteLength(json),
    packSha256: sha256(Buffer.from(json)),
    sources: pack.sourceAudit
  };
  fs.writeFileSync(OUT_REPORT, JSON.stringify(report, null, 2) + '\n');
  console.log('CHINESE_EXAM_PACK_BUILD_PASS questions=' + report.questions + ' objective=' + report.objectiveCount + ' subjective=' + report.subjectiveCount + ' score=' + report.totalScore + ' groups=' + report.materialGroups + ' sha=' + report.packSha256.slice(0, 12));
}

main();
