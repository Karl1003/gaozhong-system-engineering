import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const P209 = path.resolve(HERE, '../..');
const QUESTIONS = path.join(P209, '隔离试跑/v12-化学19题整卷闭环/questions.json');
const METHODS = path.join(P209, '隔离试跑/v9-化学19题方法卡/data/method-cards-chem.json');
const JUDGMENT = path.join(P209, '隔离试跑/v19-应试判断逻辑库-v2.1/data/应试判断逻辑库.json');
const MODELS = path.join(P209, '隔离试跑/v26-统一题目模型层/data/unified-model-cards.json');
const PDF = path.join(HERE, 'source/gk2026-hb-HX.pdf');
const OUT_DATA = path.join(HERE, 'data/chemistry-exam-pack.json');
const OUT_REPORT = path.join(HERE, 'build-report.json');

const LOCKED = {
  questionsSha256: 'f5ac13609497596d69404db00ab2aa5b4ee4353380b783e251b0a323e9325c5f',
  methodsSha256: 'fd4b2014dc96c086614c639bda485ef7cb99e01b44fa3891caf2a7878ff061d5',
  judgmentSha256: '75b7389d3cc8c574083f27912f84abf3d482d5c53be5fb5e8577f7230ab57783',
  modelsSha256: '2b25423704f44debd73ba8fd0080a7990b69c602e01333f371be6dd45f1048b9',
  pdfSha256: 'e7ec049214094c425d3fafbdbe75b998da7743b0692d441bd437b73cb8118681'
};

const PDF_URL = 'https://static-gkcx.gaokao.cn/upload/zhenti/20260812/1786526710_5422.pdf';

const FIGURES = {
  4: [{ file: 'q04-apparatus.jpg', label: '实验表格（A—D 四项）', page: 2 }],
  6: [{ file: 'q06-crystal.jpg', label: '晶胞结构', page: 2 }],
  7: [
    { file: 'q07-ring.jpg', label: '[20]胶原烯结构', page: 3 },
    { file: 'q07-supramolecule.jpg', label: '超分子结合示意', page: 3 }
  ],
  9: [{ file: 'q09-mechanophore.jpg', label: '力致变色过程', page: 4 }],
  10: [{ file: 'q10-reaction.jpg', label: '物质转化关系', page: 4 }],
  11: [{ file: 'q11-catalytic-cycle.jpg', label: '催化循环机理', page: 5 }],
  12: [
    { file: 'q12-synthesis.jpg', label: '合成路线', page: 5 },
    { file: 'q12-apparatus.jpg', label: '实验装置', page: 5 }
  ],
  13: [{ file: 'q13-table.jpg', label: '事实与结构因素表（A—D 四项）', page: 6 }],
  14: [{ file: 'q14-pulse-cell.jpg', label: '脉冲电流与电解池', page: 6 }],
  15: [{ file: 'q15-distribution.jpg', label: '分布系数图', page: 7 }],
  16: [{ file: 'q16-flow.jpg', label: '工艺流程图', page: 7 }],
  17: [
    { file: 'q17-route-a.jpg', label: '合成路线 a', page: 8 },
    { file: 'q17-route-b.jpg', label: '合成路线 b', page: 9 },
    { file: 'q17-structure-i.jpg', label: '化合物 I 结构简式', page: 9 }
  ],
  18: [{ file: 'q18-apparatus.jpg', label: '实验装置', page: 9 }],
  19: [
    { file: 'q19-fig1.jpg', label: '图 1（球磨转速—H₂ 产量）', page: 10 },
    { file: 'q19-fig2.jpg', label: '图 2（反应历程能量变化）', page: 11 }
  ]
};

const TABLE_QUESTIONS = {
  4: '根据实验目的进行实验，下列实验示意图正确的是',
  13: '物质的性质与其结构密切相关。下列事实与结构因素不相符的是'
};

function sha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

function readLocked(file, expectedSha, parseJson = true) {
  const buffer = fs.readFileSync(file);
  const digest = sha256(buffer);
  if (digest !== expectedSha) throw new Error('源文件哈希不匹配：' + path.basename(file) + ' ' + digest);
  return { buffer, digest, json: parseJson ? JSON.parse(buffer.toString('utf8').replace(/^\uFEFF/, '')) : null };
}

function stripFigureNotes(text) {
  const value = String(text || '');
  const notes = [];
  let out = '';
  let cursor = 0;
  let index = value.indexOf('（见图');
  while (index !== -1) {
    const colonIndex = value.indexOf('：', index);
    const asciiColonIndex = value.indexOf(':', index);
    const start = colonIndex === -1 ? asciiColonIndex : (asciiColonIndex === -1 ? colonIndex : Math.min(colonIndex, asciiColonIndex));
    if (start === -1 || start - index > 6) {
      out += value.slice(cursor, index + 4);
      cursor = index + 4;
      index = value.indexOf('（见图', cursor);
      continue;
    }
    let depth = 0;
    let end = -1;
    for (let i = index; i < value.length; i += 1) {
      if (value[i] === '（') depth += 1;
      else if (value[i] === '）') {
        depth -= 1;
        if (depth === 0) {
          end = i;
          break;
        }
      }
    }
    if (end === -1) break;
    const note = value.slice(start + 1, end).trim();
    if (note) notes.push(note);
    out += value.slice(cursor, index);
    cursor = end + 1;
    index = value.indexOf('（见图', cursor);
  }
  out += value.slice(cursor);
  return { text: out, notes };
}

function figureOf(item) {
  if (TABLE_QUESTIONS[item.n]) {
    return { stemText: TABLE_QUESTIONS[item.n], notes: [] };
  }
  const { text, notes } = stripFigureNotes(item.stem);
  return { stemText: cleanStem(text, item.n), notes };
}

function cleanStem(text, n) {
  let value = String(text || '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  if (n === 17) value = value.replace('结构简式为。', '结构简式如图。').replace('结构简式为\n推测', '结构简式如图。推测');
  return value;
}

function buildFigure(item, question, pdfDigest) {
  const entries = FIGURES[item.n] || [];
  const items = entries.map((entry) => {
    const file = path.join(HERE, 'figures', entry.file);
    const buffer = fs.readFileSync(file);
    return {
      file: entry.file,
      label: entry.label,
      page: entry.page,
      bytes: buffer.length,
      sha256: sha256(buffer),
      dataUri: 'data:image/jpeg;base64,' + buffer.toString('base64')
    };
  });
  const { stemText: stem, notes } = figureOf(item);
  const figureDependent = items.length > 0;
  const options = TABLE_QUESTIONS[item.n]
    ? ['A', 'B', 'C', 'D'].map((key) => ({ key, text: key }))
    : (Array.isArray(item.options) ? item.options : []).map((opt) => ({
      ...opt,
      text: stripFigureNotes(opt.text).text.trim()
    }));
  return {
    stem,
    options,
    figureDependent,
    figure: {
      dependent: figureDependent,
      status: figureDependent ? 'embedded' : 'none',
      pdf: 'source/gk2026-hb-HX.pdf',
      pdfSha256: pdfDigest,
      items,
      notes
    }
  };
}

function normalizeMethodCards(methods) {
  const cards = Array.isArray(methods.cards) ? methods.cards : [];
  const map = {};
  for (const card of cards) {
    if (!card || !card.questionId) throw new Error('方法卡缺少 questionId');
    map[card.questionId] = {
      id: card.id,
      questionId: card.questionId,
      short: card.short,
      firstLook: card.firstLook || [],
      tool: card.tool || {},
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
  readLocked(PDF, LOCKED.pdfSha256, false);
  const rawQuestions = Array.isArray(source.json.questions) ? source.json.questions : [];
  if (rawQuestions.length !== 19) throw new Error('化学题数不是 19');
  const methodCards = normalizeMethodCards(methods.json);
  if (Object.keys(methodCards).length !== 19) throw new Error('化学方法卡不是 19');
  const chemistryJudgments = judgment.json.questionCards.filter((card) => card.subject === '化学' || card.subjectCode === 'HX');
  if (chemistryJudgments.length !== 19) throw new Error('化学真题判断卡不是 19');
  const chemistryModels = models.json.modelCards.filter((card) => card.subjectCode === 'HX');
  if (chemistryModels.length !== 19) throw new Error('化学模型卡不是 19');
  const questions = rawQuestions.map((item) => {
    const built = buildFigure(item, item, LOCKED.pdfSha256);
    const mode = item.scoringMode === 'self-eval' ? 'self-eval' : 'single-exact';
    const rubric = mode === 'self-eval' && Array.isArray(item.rubric)
      ? item.rubric.map((entry) => typeof entry === 'string' ? entry : String((entry && entry.text) || ''))
      : [];
    const card = methodCards[item.id];
    if (!card) throw new Error('缺少方法卡：' + item.id);
    if (card.reviewStatus !== 'draft') throw new Error('方法卡不是草案：' + item.id);
    return {
      id: item.id,
      n: item.n,
      kind: item.kind,
      type: item.type,
      stem: built.stem,
      options: built.options,
      answer: item.answer,
      solution: item.solution,
      scoreText: item.scoreText,
      maxScore: item.maxScore,
      page: item.page,
      knowledge: item.knowledge,
      source: item.source,
      sourceTitle: item.sourceTitle,
      sourceFile: item.sourceFile,
      quality: item.quality,
      hasAnswer: String(item.answer || '').length > 0,
      hasSolution: String(item.solution || '').length > 0,
      scoringMode: mode,
      rubric,
      methodCardId: card.id,
      figureDependent: built.figureDependent,
      figure: built.figure
    };
  });
  const objective = questions.filter((item) => item.scoringMode !== 'self-eval');
  const subjective = questions.filter((item) => item.scoringMode === 'self-eval');
  const pack = {
    schema: 'p209-chemistry-exam-pack/v1',
    generatedAt: '2026-12-31',
    baseDate: source.json.baseDate,
    examDate: source.json.examDate,
    reviewDueDate: source.json.reviewDueDate,
    reviewNextDueAfterPass: source.json.reviewNextDueAfterPass,
    subject: 'HX',
    subjectName: '化学',
    source: source.json.source,
    sourceTitle: source.json.sourceTitle,
    sourceNote: '题面、答案、解析、23 条自评细则取 v12 化学 19 题整卷；14 道图依赖题的 19 张原图从官方 PDF 提取并内嵌；Q4/Q13 的 Markdown 表格改为整张原卷表格图；方法卡取 v9 化学 19 张（全 draft）；判断卡取 v19 化学 19+5+8（全 draft）；模型卡取 v24 化学 19 张（全 draft）。',
    sourceAudit: {
      questionsPath: '盘点/项目体系/回执/P-209/隔离试跑/v12-化学19题整卷闭环/questions.json',
      questionsSha256: source.digest,
      methodPath: '盘点/项目体系/回执/P-209/隔离试跑/v9-化学19题方法卡/data/method-cards-chem.json',
      methodSha256: methods.digest,
      judgmentPath: '盘点/项目体系/回执/P-209/隔离试跑/v19-应试判断逻辑库-v2.1/data/应试判断逻辑库.json',
      judgmentSha256: judgment.digest,
      modelsPath: '盘点/项目体系/回执/P-209/隔离试跑/v26-统一题目模型层/data/unified-model-cards.json',
      modelsSha256: models.digest,
      pdfUrl: PDF_URL,
      pdfSha256: LOCKED.pdfSha256
    },
    timeLimitSeconds: source.json.timeLimitSeconds,
    timeLimitNote: '官方卷首标注考试用时 75 分钟；湖北省教育考试院 2026-05 公告同口径。',
    selectionPolicy: '2026 湖北卷化学全部 19 题（15 单选 + 4 解答），不编题、不改写官方答案；Q4/Q13 表格改用官方原卷表格图。',
    questionCount: questions.length,
    objectiveCount: objective.length,
    subjectiveCount: subjective.length,
    totalScore: questions.reduce((sum, item) => sum + item.maxScore, 0),
    objectiveScore: objective.reduce((sum, item) => sum + item.maxScore, 0),
    subjectiveScore: subjective.reduce((sum, item) => sum + item.maxScore, 0),
    figureDependentCount: questions.filter((item) => item.figure.dependent).length,
    figureImageCount: questions.reduce((sum, item) => sum + item.figure.items.length, 0),
    rubricCount: questions.reduce((sum, item) => sum + item.rubric.length, 0),
    methodCardCount: Object.keys(methodCards).length,
    methodCards,
    questions
  };
  if (pack.totalScore !== 100 || pack.objectiveScore !== 45 || pack.subjectiveScore !== 55) throw new Error('化学总分结构不是 100=45+55');
  if (pack.figureDependentCount !== 14 || pack.figureImageCount !== 19) throw new Error('化学图依赖或原图数量不符');
  if (pack.rubricCount !== 23) throw new Error('化学自评细则不是 23 条');
  const json = JSON.stringify(pack, null, 2) + '\n';
  fs.mkdirSync(path.dirname(OUT_DATA), { recursive: true });
  fs.writeFileSync(OUT_DATA, json);
  const report = {
    ok: true,
    generatedAt: pack.generatedAt,
    questions: pack.questionCount,
    objectiveCount: pack.objectiveCount,
    subjectiveCount: pack.subjectiveCount,
    totalScore: pack.totalScore,
    objectiveScore: pack.objectiveScore,
    subjectiveScore: pack.subjectiveScore,
    objectiveModes: [...new Set(objective.map((item) => item.scoringMode))],
    figureDependent: pack.figureDependentCount,
    figureImages: pack.figureImageCount,
    rubricCount: pack.rubricCount,
    methodCards: pack.methodCardCount,
    packBytes: Buffer.byteLength(json),
    packSha256: sha256(Buffer.from(json)),
    sources: pack.sourceAudit
  };
  fs.writeFileSync(OUT_REPORT, JSON.stringify(report, null, 2) + '\n');
  console.log('CHEMISTRY_EXAM_PACK_BUILD_PASS questions=' + report.questions + ' objective=' + report.objectiveCount + ' subjective=' + report.subjectiveCount + ' score=' + report.totalScore + ' figures=' + report.figureImages + ' sha=' + report.packSha256.slice(0, 12));
}

main();
