import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const P209 = path.resolve(HERE, '../..');
const QUESTIONS = path.join(P209, '隔离试跑/v11-生物22题整卷闭环/questions.json');
const METHODS = path.join(P209, '隔离试跑/v10-生物22题方法卡/data/method-cards-bio.json');
const JUDGMENT = path.join(P209, '隔离试跑/v19-应试判断逻辑库-v2.1/data/应试判断逻辑库.json');
const MODELS = path.join(P209, '隔离试跑/v26-统一题目模型层/data/unified-model-cards.json');
const PDF = path.join(HERE, 'source/gk2026-hb-SW.pdf');
const OUT_DATA = path.join(HERE, 'data/biology-exam-pack.json');
const OUT_REPORT = path.join(HERE, 'build-report.json');

const LOCKED = {
  questionsSha256: '41f52ea2f7b8a199feab2d485f364860e027a1f49c6c19122cf58cbe59f72191',
  methodsSha256: '742fcf1bf12868e355eadc3b58e0fde1061b3d029677b88b20113584a4fb4975',
  judgmentSha256: '75b7389d3cc8c574083f27912f84abf3d482d5c53be5fb5e8577f7230ab57783',
  modelsSha256: '2b25423704f44debd73ba8fd0080a7990b69c602e01333f371be6dd45f1048b9',
  pdfSha256: '1390a3931b05d38a37546f819f1e51b1a7c1b1212dfd7b0faf3ee97cd04d9583'
};

const PDF_URL = 'https://img.gaokaozhitongche.com/resource/pdf/paper/202609/20260911095130_0VL28S.pdf';
const SOURCE_PAGE = 'https://app.gaokaozhitongche.com/newsexam/h/aDBvqV5D';

const FIGURES = {
  7: [{ file: 'q07.jpg', label: '酶活性实验数据表', page: 2 }],
  10: [{ file: 'q10.jpg', label: '芒萁光合特性双柱图（含图注）', page: 3 }],
  14: [{ file: 'q14.jpg', label: '染色体移接与分裂时期示意', page: 4 }],
  15: [{ file: 'q15.jpg', label: '嫁接示意与实验结果表', page: 5 }],
  17: [{ file: 'q17.jpg', label: '种子基因型与表型比表', page: 6 }],
  18: [{ file: 'q18.jpg', label: '基因 A 与质粒 P 酶切图谱', page: 6 }],
  19: [
    { file: 'q19-fig1.jpg', label: '图 1 PCR 电泳结果', page: 7 },
    { file: 'q19-fig2.jpg', label: '图 2 融合细胞人染色体表', page: 7 },
    { file: 'q19-fig3.jpg', label: '图 3 荧光原位杂交信号', page: 7 }
  ],
  21: [{ file: 'q21.jpg', label: '玉米低温响应与磷吸收四组柱图', page: 8 }],
  22: [
    { file: 'q22-fig1.jpg', label: '图 1 sgRNA 与靶 DNA 配对', page: 9 },
    { file: 'q22-fig2.jpg', label: '图 2 两种 ABE 编辑效率', page: 9 }
  ]
};

const TABLE_QUESTIONS = new Set([7, 15, 17]);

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
    const note = value.slice(index + 3, end).replace(/^[:：]\s*/, '').trim();
    if (note) notes.push(note);
    out += value.slice(cursor, index);
    cursor = end + 1;
    index = value.indexOf('（见图', cursor);
  }
  out += value.slice(cursor);
  return { text: out, notes };
}

function cleanStem(text, item) {
  let value = stripFigureNotes(text).text;
  if (TABLE_QUESTIONS.has(item.n)) {
    value = value.split(/\r?\n/).filter((line) => !/^\s*\|/.test(line)).join('\n');
  }
  if (item.n === 10) value = value.replace(/注：净光合速率[\s\S]*?最小光照强度。?/g, '');
  value = value
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/\n*下列叙述(错误|正确)的是/g, '\n\n下列叙述$1的是')
    .trim();
  return value;
}

function buildFigure(item, pdfDigest) {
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
  const { notes } = stripFigureNotes(item.stem);
  const figureDependent = items.length > 0;
  const options = Array.isArray(item.options) ? item.options.map((opt) => ({ ...opt, text: String(opt.text || '').trim() })) : [];
  return {
    stem: cleanStem(item.stem, item),
    options,
    figureDependent,
    figure: {
      dependent: figureDependent,
      status: figureDependent ? 'embedded' : 'none',
      pdf: 'source/gk2026-hb-SW.pdf',
      pdfUrl: PDF_URL,
      pdfSha256: pdfDigest,
      extraction: '200dpi grayscale crop; white-point 200; six missing-image questions plus Q7/Q15/Q17 table material converted to source images',
      items,
      notes
    }
  };
}

function normalizeMethodCards(rawQuestions) {
  const map = {};
  for (const item of rawQuestions) {
    const card = item.method;
    if (!card || !card.id) throw new Error('方法卡缺少 id：' + item.id);
    map[item.id] = {
      id: card.id,
      questionId: item.id,
      short: card.short || '',
      firstLook: card.firstLook || [],
      toolName: card.toolName || '',
      toolChoices: card.toolChoices || [],
      thinking: card.thinking || [],
      answer: { form: card.answerForm || '', check: card.answerCheck || '' },
      pitfalls: card.pitfalls || [],
      reviewStatus: 'draft',
      methodLibrary: card.methodLibrary || {},
      sourceRefs: []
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
  if (rawQuestions.length !== 22) throw new Error('生物题数不是 22');
  const methodCards = normalizeMethodCards(rawQuestions);
  if (Object.keys(methodCards).length !== 22) throw new Error('生物方法卡不是 22');
  const v10Ids = new Set((methods.json.cards || []).map((card) => card.id));
  if (v10Ids.size !== 22 || Object.values(methodCards).some((card) => !v10Ids.has(card.id))) throw new Error('v10 方法卡与 v11 内嵌方法卡未对齐');
  const bioJudgments = judgment.json.questionCards.filter((card) => card.subject === '生物' || card.subjectCode === 'SW');
  if (bioJudgments.length !== 22) throw new Error('生物真题判断卡不是 22');
  const bioModels = models.json.modelCards.filter((card) => card.subjectCode === 'SW');
  if (bioModels.length !== 22) throw new Error('生物模型卡不是 22');
  const questions = rawQuestions.map((item) => {
    const built = buildFigure(item, LOCKED.pdfSha256);
    const mode = item.scoringMode === 'self-eval' ? 'self-eval' : 'single-exact';
    const rubric = mode === 'self-eval' && Array.isArray(item.rubric)
      ? item.rubric.map((entry) => typeof entry === 'string' ? entry : String((entry && entry.text) || '').trim())
      : [];
    const card = methodCards[item.id];
    if (!card) throw new Error('缺少方法卡：' + item.id);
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
      hasAnswer: String(item.answer || '').trim().length > 0,
      hasSolution: String(item.solution || '').trim().length > 0,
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
    schema: 'p209-biology-exam-pack/v1',
    generatedAt: '2026-12-31',
    baseDate: source.json.baseDate,
    examDate: source.json.examDate,
    reviewDueDate: source.json.reviewDueDate,
    reviewNextDueAfterPass: source.json.reviewNextDueAfterPass,
    subject: 'SW',
    subjectName: '生物',
    source: source.json.source,
    sourceTitle: source.json.sourceTitle,
    sourceNote: '题面、答案、解析、18 条自评细则取 v11 生物 22 题整卷；22 张方法卡取 v11 内嵌并核对 v10（全 draft）；判断卡取 v19 生物 22 真题/3 题型/14 复合（全 draft）；模型卡取 v24 生物 22 张（全 draft）。图材料从高考直通车 2026 湖北生物原卷扫描 PDF（27 页含答案）裁切，覆盖 7 道原图依赖题与 Q7/Q15/Q17 三张表格，共 9 题 12 图；裁切后做灰度白点提清，删除题干内“（见图：…）”占位描述与 Markdown 表格。',
    sourceAudit: {
      questionsPath: '盘点/项目体系/回执/P-209/隔离试跑/v11-生物22题整卷闭环/questions.json',
      questionsSha256: source.digest,
      methodPath: '盘点/项目体系/回执/P-209/隔离试跑/v10-生物22题方法卡/data/method-cards-bio.json',
      methodSha256: methods.digest,
      judgmentPath: '盘点/项目体系/回执/P-209/隔离试跑/v19-应试判断逻辑库-v2.1/data/应试判断逻辑库.json',
      judgmentSha256: judgment.digest,
      modelsPath: '盘点/项目体系/回执/P-209/隔离试跑/v26-统一题目模型层/data/unified-model-cards.json',
      modelsSha256: models.digest,
      pdfUrl: PDF_URL,
      pdfPage: SOURCE_PAGE,
      pdfSha256: LOCKED.pdfSha256,
      figureManifestSha256: sha256(fs.readFileSync(path.join(HERE, 'figures/manifest.json')))
    },
    timeLimitSeconds: source.json.timeLimitSeconds,
    timeLimitNote: '官方卷首标注考试用时 75 分钟；湖北省教育考试院 2026-05 公告同口径。',
    selectionPolicy: '2026 湖北卷生物全部 22 题（18 单选 + 4 非选择），不编题、不改写官方答案；Q7/Q15/Q17 的 Markdown 表格与 7 道图依赖题改内嵌原卷图。',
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
  if (pack.totalScore !== 100 || pack.objectiveScore !== 36 || pack.subjectiveScore !== 64) throw new Error('生物总分结构不是 100=36+64');
  if (pack.figureDependentCount !== 9 || pack.figureImageCount !== 12) throw new Error('生物图依赖或原图数量不符：' + pack.figureDependentCount + '/' + pack.figureImageCount);
  if (pack.rubricCount !== 18) throw new Error('生物自评细则不是 18 条：' + pack.rubricCount);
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
  console.log('BIOLOGY_EXAM_PACK_BUILD_PASS questions=' + report.questions + ' objective=' + report.objectiveCount + ' subjective=' + report.subjectiveCount + ' score=' + report.totalScore + ' figures=' + report.figureImages + ' sha=' + report.packSha256.slice(0, 12));
}

main();
