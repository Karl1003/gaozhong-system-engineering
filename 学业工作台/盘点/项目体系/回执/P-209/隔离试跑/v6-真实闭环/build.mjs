import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = process.env.P209_ROOT ? path.resolve(process.env.P209_ROOT) : path.resolve(HERE, '../../../../../../..');
const WB = path.join(ROOT, '学业工作台');
const BANK_DIR = path.join(WB, 'content/quiz/banks');
const MANIFEST_PATH = path.join(WB, 'content/quiz/manifest.json');
const SOURCE_DIR = path.join(WB, '料/题库/2026湖北新高考I卷-A级打印版');
const MATHJAX_SOURCE = path.join(SOURCE_DIR, 'mathjax/tex-svg.js');
const TEMPLATE_PATH = path.join(HERE, 'template.html');
const VENDOR_MATHJAX = path.join(HERE, 'vendor/tex-svg.js');

const BASE_DATE = '2026-12-30';
const EXAM_DATE = '2027-01-25';
const SELECTED_IDS = [
  'GK2026-SX-01',
  'GK2026-SX-02',
  'GK2026-SX-03',
  'GK2026-SX-04',
  'GK2026-SX-05',
  'GK2026-SX-06',
  'GK2026-SX-09',
  'GK2026-SX-12',
  'GK2026-SX-17'
];

const FILL_ALIASES = {
  'GK2026-SX-12': [
    '$\\dfrac{\\sqrt{66}}{6}$',
    '\\dfrac{\\sqrt{66}}{6}',
    '\\frac{\\sqrt{66}}{6}',
    '\\sqrt{66}/6',
    '√66/6',
    '√66÷6',
    'sqrt(66)/6',
    'sqrt66/6'
  ]
};

const SUBJECTIVE_RUBRIC = {
  'GK2026-SX-17': [
    '第(1)问：写出 X=1,2,3,4 的分布列（P(X=1)=1/3，P(X=2)=2/9，P(X=3)=4/27，P(X=4)=8/27）',
    '第(2)(i)问：写出 P(X>k)=(1-p)^k（k≤N−1，前 k 次均未投中）',
    '第(2)(ii)问：用条件概率公式证明 P(X>k+m | X>k)=P(X>m)'
  ]
};

function sha256File(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function parseScore(score) {
  const m = String(score || '').match(/\d+(?:\.\d+)?/);
  if (!m) throw new Error('无法从 score 解析分值：' + score);
  return Number(m[0]);
}

function addDays(dateStr, days) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

function main() {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  const sourceMeta = manifest.sources.find((s) => s.id === 'gk2026-hb');
  if (!sourceMeta) throw new Error('manifest 缺少 gk2026-hb');
  const sxAudit = sourceMeta.sourceAudit.bySubject.find((s) => s.subject === 'SX');
  if (!sxAudit) throw new Error('manifest 缺少数学 sourceAudit');
  const expectedSourceSha = String(sxAudit.sha256).replace(/^sha256:/, '');
  const sourceHtml = path.join(SOURCE_DIR, '2026高考湖北新高考I卷-数学-打印版.html');
  const actualSourceSha = sha256File(sourceHtml);
  if (actualSourceSha !== expectedSourceSha) {
    throw new Error(`原卷 HTML sha 不一致：${actualSourceSha} !== ${expectedSourceSha}`);
  }

  const bankFile = path.join(BANK_DIR, 'gk2026-hb-SX.json');
  const bank = JSON.parse(fs.readFileSync(bankFile, 'utf8'));
  const byId = new Map(bank.items.map((q) => [q.id, q]));
  const questions = SELECTED_IDS.map((id) => {
    const raw = byId.get(id);
    if (!raw) throw new Error('题库缺少题目：' + id);
    if (raw.source !== 'gk2026-hb' || raw.subject !== 'SX') throw new Error(id + ' 来源或学科不符');
    if (!raw.hasAnswer || !raw.hasSolution || !raw.answer || !raw.solution) throw new Error(id + ' 答案或解析不齐');
    if (/待核|待补|自解/.test(raw.solution)) throw new Error(id + ' 解析带待核/自解标注，不得用于本样板');
    if (raw.quality !== '真题原卷解析版') throw new Error(id + ' quality 不是真题原卷解析版');
    if (!/2026年湖北高考/.test(raw.sourceTitle || '')) throw new Error(id + ' sourceTitle 不符');
    const maxScore = parseScore(raw.score);
    let scoringMode = 'self-eval';
    if (raw.kind === 'choice') scoringMode = 'single-exact';
    else if (raw.kind === 'multi') scoringMode = 'multi-partial-v1';
    else if (raw.kind === 'fill') scoringMode = 'fill-normalized';
    else if (raw.kind === 'subjective') scoringMode = 'self-eval';
    else throw new Error(id + ' 未知题型：' + raw.kind);

    const q = {
      id: raw.id,
      n: raw.n,
      kind: raw.kind,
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
      sourceHtmlSha256: actualSourceSha,
      quality: raw.quality,
      hasAnswer: true,
      hasSolution: true,
      scoringMode
    };
    if (scoringMode === 'fill-normalized') {
      q.acceptedAnswers = FILL_ALIASES[raw.id];
      if (!q.acceptedAnswers || q.acceptedAnswers.length < 2) throw new Error(id + ' 缺少归一化可接受答案');
    }
    if (scoringMode === 'self-eval') {
      q.rubric = SUBJECTIVE_RUBRIC[raw.id];
      if (!q.rubric || q.rubric.length < 2) throw new Error(id + ' 缺少自评细则');
      q.selfEvalNote = '主观题只提供官方答案/解析与自评细则，不自动判分，不计入客观总分。';
    }
    return q;
  });

  const objective = questions.filter((q) => q.scoringMode !== 'self-eval');
  const subjective = questions.filter((q) => q.scoringMode === 'self-eval');
  const objectiveScore = objective.reduce((s, q) => s + q.maxScore, 0);
  const subjectiveScore = subjective.reduce((s, q) => s + q.maxScore, 0);

  const data = {
    schema: 'p209-v6-real-exam-sample/v1',
    generatedAt: BASE_DATE + 'T00:00:00+08:00',
    baseDate: BASE_DATE,
    examDate: EXAM_DATE,
    reviewDueDate: addDays(BASE_DATE, 1),
    reviewNextDueAfterPass: addDays(BASE_DATE, 3),
    subject: 'SX',
    subjectName: '数学',
    source: 'gk2026-hb',
    sourceTitle: '2026年湖北高考（新高考 I 卷）',
    sourceNote: 'A 级原卷打印版（原卷 + 参考答案与解析）；题目、答案、解析均取自 content/quiz/banks/gk2026-hb-SX.json，未改一字。',
    sourceAudit: {
      sourceHtmlFile: '2026高考湖北新高考I卷-数学-打印版.html',
      sourceHtmlSha256: actualSourceSha,
      manifestSha256: expectedSourceSha,
      match: true
    },
    timeLimitSeconds: 30 * 60,
    selectionPolicy: '只选 2026 湖北高考数学 A 级原卷中 hasAnswer=true、hasSolution=true 且解析不含待核/待补/自解的题；共 9 题，不凑数。',
    questionCount: questions.length,
    objectiveCount: objective.length,
    subjectiveCount: subjective.length,
    totalScore: objectiveScore + subjectiveScore,
    objectiveScore,
    subjectiveScore,
    questions
  };

  fs.mkdirSync(path.join(HERE, 'vendor'), { recursive: true });
  if (!fs.existsSync(VENDOR_MATHJAX)) fs.copyFileSync(MATHJAX_SOURCE, VENDOR_MATHJAX);

  const questionsPath = path.join(HERE, 'questions.json');
  fs.writeFileSync(questionsPath, JSON.stringify(data, null, 2) + '\n', 'utf8');

  const template = fs.readFileSync(TEMPLATE_PATH, 'utf8');
  const embedded = JSON.stringify(data).replace(/</g, '\\u003c');
  const html = template.replace('__P209_DATA_JSON__', embedded);
  if (html === template) throw new Error('template.html 缺少 __P209_DATA_JSON__ 占位符');
  const indexPath = path.join(HERE, 'index.html');
  fs.writeFileSync(indexPath, html, 'utf8');

  const report = {
    schema: 'p209-v6-build-report/v1',
    generatedAt: new Date().toISOString(),
    baseDate: BASE_DATE,
    examDate: EXAM_DATE,
    daysLeft: 26,
    sourceAudit: data.sourceAudit,
    selectedIds: SELECTED_IDS,
    questionCount: data.questionCount,
    objectiveCount: data.objectiveCount,
    subjectiveCount: data.subjectiveCount,
    objectiveScore,
    subjectiveScore,
    totalScore: data.totalScore,
    checks: {
      sourceHtmlShaMatch: true,
      allFromGk2026HbMath: questions.every((q) => q.source === 'gk2026-hb' && q.sourceFile === '2026高考湖北新高考I卷-数学-打印版.html'),
      allHaveVerifiedAnswerAndSolution: questions.every((q) => q.hasAnswer && q.hasSolution && q.answer && q.solution),
      noPendingCaveats: questions.every((q) => !/待核|待补|自解/.test(q.solution)),
      atLeastOneObjective: objective.length >= 1,
      atLeastOneSubjectiveSelfEval: subjective.length >= 1,
      noFigureOnlyQuestions: questions.every((q) => !/如图/.test(q.stem))
    },
    files: {
      'questions.json': { bytes: fs.statSync(questionsPath).size, sha256: sha256File(questionsPath) },
      'index.html': { bytes: fs.statSync(indexPath).size, sha256: sha256File(indexPath) },
      'vendor/tex-svg.js': { bytes: fs.statSync(VENDOR_MATHJAX).size, sha256: sha256File(VENDOR_MATHJAX) }
    }
  };
  if (!Object.values(report.checks).every(Boolean)) {
    throw new Error('构建检查未全通过：' + JSON.stringify(report.checks));
  }
  fs.writeFileSync(path.join(HERE, 'build-report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
  console.log(JSON.stringify({ ok: true, questionCount: data.questionCount, objectiveCount: data.objectiveCount, subjectiveCount: data.subjectiveCount, objectiveScore, subjectiveScore, totalScore: data.totalScore, bytes: report.files['index.html'].bytes, sha256: report.files['index.html'].sha256 }, null, 2));
}

main();
