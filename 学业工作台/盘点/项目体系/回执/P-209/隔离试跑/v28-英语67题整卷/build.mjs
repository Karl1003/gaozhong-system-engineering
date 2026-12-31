import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const P209 = path.resolve(HERE, '../..');
const QUESTIONS = path.join(P209, '隔离试跑/v15-英语67题整卷闭环/questions.json');
const METHODS = path.join(P209, '隔离试跑/v14-英语67题方法卡/data/method-cards-yy.json');
const JUDGMENT = path.join(P209, '隔离试跑/v19-应试判断逻辑库-v2.1/data/应试判断逻辑库.json');
const MODELS = path.join(P209, '隔离试跑/v26-统一题目模型层/data/unified-model-cards.json');
const OUT_DATA = path.join(HERE, 'data/english-exam-pack.json');
const OUT_REPORT = path.join(HERE, 'build-report.json');

const LOCKED = {
  questionsSha256: '41768ccdf4dc6bf4786bf15089c94e495bebeb023ecc89f1dc706eac8b34f0f5',
  methodsSha256: '765731c2311dcdaa2c4efdfd12c04888fa25dba368c078eed4675454bc47d4a7',
  judgmentSha256: '75b7389d3cc8c574083f27912f84abf3d482d5c53be5fb5e8577f7230ab57783',
  modelsSha256: '2b25423704f44debd73ba8fd0080a7990b69c602e01333f371be6dd45f1048b9'
};

const SECTION_EXPECT = Object.freeze({
  listening: { count: 20, score: 30 },
  reading: { count: 15, score: 37.5 },
  'seven-five': { count: 5, score: 12.5 },
  cloze: { count: 15, score: 15 },
  grammar: { count: 10, score: 15 },
  writing: { count: 2, score: 40 }
});

function sha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

function readLocked(file, expectedSha) {
  const buffer = fs.readFileSync(file);
  const digest = sha256(buffer);
  if (digest !== expectedSha) throw new Error('源文件哈希不匹配：' + path.basename(file) + ' ' + digest);
  return { buffer, digest, json: JSON.parse(buffer.toString('utf8').replace(/^\uFEFF/, '')) };
}

function normalizeMode(mode) {
  if (mode === 'exact-choice') return 'single-exact';
  if (mode === 'exact-fill') return 'fill-normalized';
  if (mode === 'self-eval') return 'self-eval';
  throw new Error('未知英语评分模式：' + mode);
}

function cleanDisplayStem(item) {
  if (item.kind === 'essay') return String(item.stem || '').trim();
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

function main() {
  const source = readLocked(QUESTIONS, LOCKED.questionsSha256);
  const methods = readLocked(METHODS, LOCKED.methodsSha256);
  const judgment = readLocked(JUDGMENT, LOCKED.judgmentSha256);
  const models = readLocked(MODELS, LOCKED.modelsSha256);
  const raw = source.json;
  const rawQuestions = Array.isArray(raw.questions) ? raw.questions : [];
  if (rawQuestions.length !== 67) throw new Error('英语题数不是 67');
  if (!Array.isArray(raw.groups)) throw new Error('缺少英语材料组');
  const methodCards = normalizeMethodCards(methods.json.cards || []);
  if (Object.keys(methodCards).length !== 67) throw new Error('英语方法卡不是 67');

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
      label: group.id === 'seven-five' ? '七选五（含 36—40 空）' : (group.id === 'cloze' ? '完形填空短文（含 41—55 空）' : (group.id === 'grammar' ? '语法填空短文（含 56—65 空）' : (group.passageLabel || '阅读材料'))),
      kind: group.passageKind || 'reading',
      questionIds,
      passage
    });
  }
  if (materialGroups.length !== 27) throw new Error('英语材料组不是 27：' + materialGroups.length);

  const judgmentQuestions = (judgment.json.questionCards || []).filter((card) => card.subject === '英语' || card.subjectCode === 'YY');
  const judgmentTypes = (judgment.json.typeCards || []).filter((card) => card.subject === '英语' || card.subjectCode === 'YY');
  const judgmentComposites = (judgment.json.compositeCards || []).filter((card) => card.subject === '英语' || card.subjectCode === 'YY');
  const modelCards = (models.json.modelCards || []).filter((card) => card.subjectCode === 'YY');
  if (judgmentQuestions.length !== 67 || judgmentTypes.length !== 7 || judgmentComposites.length !== 6 || modelCards.length !== 67) throw new Error('英语判断卡或模型卡数量不符');

  const questions = rawQuestions.map((item) => {
    const mode = normalizeMode(item.scoringMode);
    const rubric = mode === 'self-eval' && Array.isArray(item.rubric)
      ? item.rubric.map((entry) => typeof entry === 'string' ? entry.trim() : String((entry && entry.text) || '').trim())
      : [];
    const card = methodCards[item.id];
    if (!card) throw new Error('缺少方法卡：' + item.id);
    const groupId = groupByQuestion.get(item.id) || '';
    const materialFirst = Boolean(groupId && materialGroups.find((group) => group.id === groupId).questionIds[0] === item.id);
    const answerRaw = String(item.answer == null ? '' : item.answer).trim();
    const answer = String(item.answerDisplay || item.answer || '').trim();
    const solution = String(item.solution == null ? '' : item.solution).trim();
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
      answer,
      acceptedAnswers: mode === 'fill-normalized' ? (Array.isArray(item.acceptedAnswers) ? item.acceptedAnswers.slice() : [answerRaw]) : null,
      options: Array.isArray(item.options) ? item.options.map((opt) => ({ key: opt.key, text: String(opt.text || '').trim() })) : [],
      stem: cleanDisplayStem(item),
      sourcePassage: String(item.passage || '').trim(),
      passageGroup: groupId,
      materialFirst,
      audioDependent: item.audioDependent === true,
      solution,
      rubric,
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
  const fill = objective.filter((item) => item.scoringMode === 'fill-normalized');
  const essay = subjective;

  for (const [section, expect] of Object.entries(SECTION_EXPECT)) {
    const list = questions.filter((item) => item.section === section);
    const score = list.reduce((sum, item) => sum + item.maxScore, 0);
    if (list.length !== expect.count || Math.abs(score - expect.score) > 1e-9) throw new Error('英语分节不符：' + section + ' ' + list.length + '/' + score);
  }

  const pack = {
    schema: 'p209-english-exam-pack/v1',
    generatedAt: '2026-12-31',
    baseDate: raw.baseDate,
    examDate: raw.examDate,
    reviewDueDate: raw.reviewDueDate,
    reviewNextDueAfterPass: raw.reviewNextDueAfterPass,
    subject: 'YY',
    subjectName: '英语',
    source: raw.source,
    sourceTitle: raw.sourceTitle,
    sourceNote: raw.sourceNote,
    audioNote: raw.audioNote,
    writingNote: raw.writingNote,
    timeLimitSeconds: raw.timeLimitSeconds,
    timeLimitNote: raw.timeLimitNote,
    selectionPolicy: raw.selectionPolicy,
    sections: raw.sections,
    sourceAudit: {
      questionsPath: '盘点/项目体系/回执/P-209/隔离试跑/v15-英语67题整卷闭环/questions.json',
      questionsSha256: source.digest,
      sourceHtmlSha256: raw.sourceAudit && raw.sourceAudit.sourceHtmlSha256 || '',
      methodPath: '盘点/项目体系/回执/P-209/隔离试跑/v14-英语67题方法卡/data/method-cards-yy.json',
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
    fillCount: fill.length,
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
  if (pack.totalScore !== 150 || pack.objectiveScore !== 110 || pack.subjectiveScore !== 40) throw new Error('英语总分结构不是 150=110+40');
  if (pack.singleCount !== 55 || pack.fillCount !== 10 || pack.essayCount !== 2) throw new Error('英语题型结构不符：' + pack.singleCount + '/' + pack.fillCount + '/' + pack.essayCount);
  if (pack.rubricCount !== 8) throw new Error('英语自评细则不是 8 条：' + pack.rubricCount);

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
    fillCount: pack.fillCount,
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
  console.log('ENGLISH_EXAM_PACK_BUILD_PASS questions=' + report.questions + ' objective=' + report.objectiveCount + ' subjective=' + report.subjectiveCount + ' score=' + report.totalScore + ' groups=' + report.materialGroups + ' sha=' + report.packSha256.slice(0, 12));
}

main();
