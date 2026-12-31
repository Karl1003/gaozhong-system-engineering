import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const P209 = path.resolve(HERE, '../..');
const VERIFIED = path.join(P209, '隔离试跑/物理答案复核-v1/data/gk2026-hb-WL.verified.json');
const JUDGMENT = path.join(P209, '隔离试跑/物理15题判断卡-v1/data/物理15题判断卡-v1.json');
const MODELS = path.join(P209, '隔离试跑/v26-统一题目模型层/data/unified-model-cards.json');
const PDF = path.join(HERE, 'source/gk2026-hb-WL.pdf');
const OUT_DATA = path.join(HERE, 'data/physics-exam-pack.json');
const OUT_REPORT = path.join(HERE, 'build-report.json');

const LOCKED = {
  verifiedSha256: '53ef3eb00ce2727644d21c9751a73bee563d34bbc886af7af5b0d0d1b5ad0903',
  judgmentSha256: '15769ed89f457fa0fa703597b0fcfc449e3b0671733beda49443061d05e919f2',
  modelsSha256: '2b25423704f44debd73ba8fd0080a7990b69c602e01333f371be6dd45f1048b9',
  pdfSha256: '22674a86ce1a120e8a9554de7a115228ce5b46ada1fb31cabb01db14a1dae80d'
};

const FIGURES = {
  4: [{ file: 'q04-vt.jpg', page: 2, xref: 68 }],
  5: [{ file: 'q05-ring.jpg', page: 2, xref: 81 }],
  7: [{ file: 'q07-rails.jpg', page: 3, xref: 146 }],
  8: [{ file: 'q08-transformer.jpg', page: 3, xref: 165 }],
  9: [{ file: 'q09-ring-two-balls.jpg', page: 3, xref: 174 }],
  10: [{ file: 'q10-cliff.jpg', page: 4, xref: 199 }],
  11: [{ file: 'q11-a-b.jpg', page: 4, xref: 220 }, { file: 'q11-c.jpg', page: 5, xref: 255 }],
  12: [{ file: 'q12-apparatus.jpg', page: 5, xref: 260 }],
  13: [{ file: 'q13-wave.jpg', page: 6, xref: 305 }],
  14: [{ file: 'q14-fields.jpg', page: 6, xref: 330 }],
  15: [{ file: 'q15-track.jpg', page: 7, xref: 353 }]
};

const RUBRICS = {
  11: [
    '第（1）问：螺旋测微器读数 0.500 mm',
    '第（2）问：写出 $\\rho=\\dfrac{\\pi Ud^2}{4IL}$',
    '第（3）问：由 $U$–$IL$ 图像算得 $\\rho=6.4\\times10^{-6}\\,\\Omega\\cdot\\mathrm{m}$（两位有效数字）',
    '第（4）问：填“无”'
  ],
  12: [
    '第（1）问：平衡摩擦力（补偿阻力，使小车沿导轨下滑时合外力为零）',
    '第（2）问：$a=\\dfrac{2nm_0g}{m+20m_0}$',
    '第（3）问：$a=\\dfrac{d^2}{2s}\\left(\\dfrac{1}{t_2^2}-\\dfrac{1}{t_1^2}\\right)$',
    '第（4）问：正比',
    '第（5）问：B'
  ],
  13: [
    '第（1）问：沿 $x$ 轴负方向传播，$\\lambda=12\\,\\mathrm{m}$，$T=6\\,\\mathrm{s}$',
    '第（2）问：$4\\,\\mathrm{s}$'
  ],
  14: [
    '第（1）问：第一次进入磁场时的速度 $\\sqrt{\\dfrac{25Eqr}{6m}}$',
    '第（2）问：磁感应强度大小 $\\sqrt{\\dfrac{8Em}{3qr}}$',
    '第（3）问：第二次射出磁场时的位置坐标 $(0,-r)$'
  ],
  15: [
    '第（1）问：$v_0=\\sqrt{2gh}$',
    '第（2）问：$I=\\dfrac{2km\\sqrt{2gh}}{1+k}$，方向水平向右',
    '第（3）问：写出 $0<k\\le1$、$1<k<3$、$k>3$ 三段的 $k$ 不等式'
  ]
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

function parseScore(scoreText) {
  const match = String(scoreText || '').match(/(\d+(?:\.\d+)?)/);
  if (!match) throw new Error('无法解析分值：' + scoreText);
  return Number(match[1]);
}

function scoringModeOf(item) {
  if (item.type === '多选题' || item.kind === 'multi') return 'multi-partial-v1';
  if (item.kind === 'choice') return 'single-exact';
  return 'self-eval';
}

function splitFigureNotes(stem) {
  const notes = [];
  const clean = String(stem || '').replace(/\n?（见图[：:]([^）]*)）/g, (_, note) => {
    notes.push(note.trim());
    return '';
  }).trim();
  return { stem: clean, notes };
}

function figureOf(item, verified) {
  const entries = FIGURES[item.n] || [];
  const { stem, notes } = splitFigureNotes(item.stem);
  const dataUris = entries.map((entry) => {
    const file = path.join(HERE, 'figures', entry.file);
    const buffer = fs.readFileSync(file);
    return {
      file: entry.file,
      bytes: buffer.length,
      sha256: sha256(buffer),
      page: entry.page,
      xref: entry.xref,
      dataUri: 'data:image/jpeg;base64,' + buffer.toString('base64')
    };
  });
  return {
    stem,
    figure: {
      dependent: entries.length > 0,
      status: entries.length ? 'embedded' : 'none',
      pdf: 'source/gk2026-hb-WL.pdf',
      pdfSha256: verified.digest,
      items: dataUris,
      notes
    }
  };
}

function main() {
  const verified = readLocked(VERIFIED, LOCKED.verifiedSha256);
  const judgment = readLocked(JUDGMENT, LOCKED.judgmentSha256);
  const models = readLocked(MODELS, LOCKED.modelsSha256);
  readLocked(PDF, LOCKED.pdfSha256, false);
  if (verified.json.count !== 15 || verified.json.items.length !== 15) throw new Error('物理题数不是 15');
  const modelWl = models.json.modelCards.filter((card) => card.subjectCode === 'WL');
  if (modelWl.length !== 15) throw new Error('物理模型卡不是 15');
  const questions = verified.json.items.map((item) => {
    const { stem, figure } = figureOf(item, verified);
    const mode = scoringModeOf(item);
    const maxScore = parseScore(item.score);
    const base = {
      id: item.id,
      n: item.n,
      kind: item.kind,
      type: item.type,
      stem,
      options: Array.isArray(item.options) ? item.options : [],
      answer: item.answer,
      solution: item.solution,
      scoreText: item.score,
      maxScore,
      page: item.page,
      knowledge: item.knowledge,
      source: item.source,
      sourceTitle: item.sourceTitle,
      sourceFile: item.sourceFile,
      quality: item.quality,
      hasAnswer: item.hasAnswer === true,
      hasSolution: item.hasSolution === true,
      scoringMode: mode,
      rubric: mode === 'self-eval' ? RUBRICS[item.n] || [] : [],
      figure
    };
    return base;
  });
  const objective = questions.filter((item) => item.scoringMode !== 'self-eval');
  const subjective = questions.filter((item) => item.scoringMode === 'self-eval');
  const pack = {
    schema: 'p209-physics-exam-pack/v1',
    generatedAt: '2026-12-31',
    baseDate: '2026-12-31',
    examDate: '2027-01-25',
    reviewDueDate: '2027-01-01',
    reviewNextDueAfterPass: '2027-01-03',
    subject: 'WL',
    subjectName: '物理',
    source: 'gk2026-hb',
    sourceTitle: '2026年湖北高考（新高考 I 卷）',
    sourceNote: '题面、答案、解析取物理答案复核 verified 候选；11 道图依赖题的 12 张原图从官方 PDF 按 xref 提取并内嵌；5 道主观题自评细则由专项按官方答案分问整理。',
    sourceAudit: {
      verifiedPath: '盘点/项目体系/回执/P-209/隔离试跑/物理答案复核-v1/data/gk2026-hb-WL.verified.json',
      verifiedSha256: verified.digest,
      pdfUrl: 'https://static-gkcx.gaokao.cn/upload/zhenti/20260811/1786439972_1253.pdf',
      pdfSha256: LOCKED.pdfSha256,
      judgmentPath: '盘点/项目体系/回执/P-209/隔离试跑/物理15题判断卡-v1/data/物理15题判断卡-v1.json',
      judgmentSha256: judgment.digest,
      modelsPath: '盘点/项目体系/回执/P-209/隔离试跑/v26-统一题目模型层/data/unified-model-cards.json',
      modelsSha256: models.digest
    },
    timeLimitSeconds: 4500,
    selectionPolicy: '2026 湖北卷物理全部 15 题（10 客观 + 5 主观），不编题、不改写官方答案',
    questionCount: questions.length,
    objectiveCount: objective.length,
    subjectiveCount: subjective.length,
    totalScore: questions.reduce((sum, item) => sum + item.maxScore, 0),
    objectiveScore: objective.reduce((sum, item) => sum + item.maxScore, 0),
    subjectiveScore: subjective.reduce((sum, item) => sum + item.maxScore, 0),
    questions
  };
  if (pack.totalScore !== 100 || pack.objectiveScore !== 40 || pack.subjectiveScore !== 60) throw new Error('物理总分结构不是 100=40+60');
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
    figureDependent: questions.filter((item) => item.figure.dependent).length,
    figureImages: questions.reduce((sum, item) => sum + item.figure.items.length, 0),
    rubricCount: questions.reduce((sum, item) => sum + item.rubric.length, 0),
    packBytes: Buffer.byteLength(json),
    packSha256: sha256(Buffer.from(json)),
    sources: pack.sourceAudit
  };
  fs.writeFileSync(OUT_REPORT, JSON.stringify(report, null, 2) + '\n');
  console.log('PHYSICS_EXAM_PACK_BUILD_PASS questions=' + report.questions + ' objective=' + report.objectiveCount + ' subjective=' + report.subjectiveCount + ' score=' + report.totalScore + ' figures=' + report.figureImages + ' sha=' + report.packSha256.slice(0, 12));
}

main();
