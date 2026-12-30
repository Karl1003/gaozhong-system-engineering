// P-209 已有试卷题目转化器（只读源数据 → 统一题卡数据 + 质检台账）
// 运行：node convert-existing-papers.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = 'E:/高中系统工程';
const OUT = path.dirname(fileURLToPath(import.meta.url));
const BANK_DIR = path.join(ROOT, '学业工作台/content/quiz/banks');
const MANIFEST = path.join(ROOT, '学业工作台/content/quiz/manifest.json');
const C_DIR = path.join(ROOT, '数据收集/信息库存/接收信息/豆包交接-2026-11-26/03-C级结构化');

const SUBJECTS = {
  SX: '数学', WL: '物理', HX: '化学', SW: '生物', YY: '英语', YW: '语文',
  数学: 'SX', 物理: 'WL', 化学: 'HX', 生物: 'SW', 英语: 'YY', 语文: 'YW',
};
const SUBJECT_LABEL = { SX: '数学', WL: '物理', HX: '化学', SW: '生物', YY: '英语', YW: '语文' };
const FIGURE_RE = /如图|图甲|图乙|图丙|图丁|图所示|图示|左图|右图|下图|上图|装置|流程图|结构图|曲线图|示意图/;
const INSTR_RE = /答题前|准考证号|考场号|座位号|姓名.{0,8}(填写|填)|选择题用2B|请按题号顺序|答题卡上/;
const OPTION_RE = /(?:^|\n|\s)[A-D][.．、]\s*/;

function readJson(p) { return JSON.parse(fs.readFileSync(p, 'utf8')); }
function writeJson(p, o) { fs.writeFileSync(p, JSON.stringify(o, null, 2) + '\n', 'utf8'); }
function clean(s) { return String(s || '').replace(/\r/g, '').replace(/高考直通车|武汉wh111|微信公众号[^\n]*/g, '').trim(); }
function stripLeadingNo(s) { return clean(s).replace(/^\s*\d+\s*[.．、]\s*/, ''); }
function countBy(arr, fn) {
  const out = {};
  for (const x of arr) { const k = fn(x) || '未标'; out[k] = (out[k] || 0) + 1; }
  return out;
}

const manifest = readJson(MANIFEST);
const sourceMeta = Object.fromEntries(manifest.sources.map(s => [s.id, s]));

// ---------- A. content/quiz 结构化题库（A 级真题、导引例题、教材题） ----------
const bankFiles = fs.readdirSync(BANK_DIR).filter(f => f.endsWith('.json')).sort();
const contentItems = [];
const paperIndex = [];

for (const file of bankFiles) {
  const j = readJson(path.join(BANK_DIR, file));
  const sourceId = j.source || file.replace(/-(SX|WL|HX|SW|YY|YW)\.json$/, '');
  const subjectCode = j.subject || (file.match(/-(SX|WL|HX|SW|YY|YW)\.json$/) || [])[1];
  const subject = j.subjectName || SUBJECT_LABEL[subjectCode] || subjectCode;
  const meta = sourceMeta[sourceId] || {};
  let paperId;
  if (sourceId === 'gk2026-hb') paperId = `GK2026-HB-${subjectCode}`;
  else if (sourceId === 'gk2025-hb') paperId = `GK2025-HB-${subjectCode}`;
  else if (sourceId === 'guide') paperId = `GUIDE-${subjectCode}`;
  else if (sourceId === 'textbook') paperId = `TEXTBOOK-A-${subjectCode}`;
  else if (sourceId === 'textbook-b') paperId = `TEXTBOOK-B-${subjectCode}`;
  else paperId = `${sourceId.toUpperCase()}-${subjectCode}`;

  const paperItems = [];
  for (const it of j.items) {
    const isExam = sourceId.startsWith('gk');
    const isGuide = sourceId === 'guide';
    const isTextbook = sourceId.startsWith('textbook');
    const pending = isExam && /待核|自解/.test(it.solution || '');
    const hasAnswer = Boolean(it.answer && String(it.answer).trim());
    const hasSolution = Boolean(it.solution && String(it.solution).trim());
    let answerStatus = 'missing';
    if (pending) answerStatus = 'pending-verification';
    else if (isExam && hasAnswer && (it.hasAnswer !== false)) answerStatus = 'source-verified';
    else if (isGuide) answerStatus = hasSolution ? 'example-solution' : 'missing';
    else if (hasAnswer && it.hasAnswer !== false) answerStatus = 'present';
    else if (hasSolution) answerStatus = 'solution-only';

    const kind = it.kind || 'unknown';
    const canAutoGrade = ['choice', 'multi', 'fill'].includes(kind) && ['source-verified', 'present'].includes(answerStatus);
    const canPractice = answerStatus !== 'missing' && answerStatus !== 'pending-verification' && Boolean(it.stem);
    const figureLikely = FIGURE_RE.test(it.stem || '');
    const flags = [];
    if (pending) flags.push('answer-pending-verification');
    if (!hasAnswer && !isGuide) flags.push('answer-missing');
    if (isTextbook && !hasAnswer) flags.push('textbook-no-answer');
    if (figureLikely) flags.push('figure-mentioned');
    if (it.ocr) flags.push('ocr-source');
    if (answerStatus === 'solution-only') flags.push('solution-only');

    const item = {
      id: it.id,
      library: isExam ? 'exam-paper' : isGuide ? 'method-example' : 'textbook-exercise',
      sourceId,
      sourceKind: meta.kind || (isExam ? 'exam' : isGuide ? 'example' : 'textbook'),
      sourceTitle: it.sourceTitle || j.sourceTitle || meta.title || '',
      paperId,
      paperTitle: j.sourceTitle || meta.title || sourceId,
      subjectCode,
      subject,
      year: isExam ? (sourceId.match(/gk(\d{4})/) || [])[1] || null : null,
      authority: meta.authority || null,
      kind,
      type: it.type || '',
      stem: it.stem || '',
      passage: it.passage || null,
      options: it.options || null,
      answer: it.answer || '',
      solution: it.solution || '',
      reflection: it.reflection || '',
      idea: it.idea || '',
      knowledge: it.knowledge || '',
      score: it.score || '',
      page: it.page || '',
      quality: it.quality || '',
      methodNo: it.methodNo || null,
      methodName: it.methodName || null,
      edition: it.edition || null,
      volume: it.volume || null,
      chapter: it.chapter || null,
      section: it.section || null,
      block: it.block || null,
      qNo: it.qNo || null,
      sourceFile: it.sourceFile || '',
      hasAnswer: Boolean(it.hasAnswer),
      hasSolution: Boolean(it.hasSolution),
      ocr: Boolean(it.ocr),
      answerStatus,
      canAutoGrade,
      canPractice,
      canSelfEval: Boolean(hasSolution) && ['subjective','fill','example','exercise'].includes(kind),
      figureLikely,
      methodologyStatus: isGuide && it.methodName ? 'method-linked' : 'pending-deep-card',
      flags,
    };
    contentItems.push(item);
    paperItems.push(item);
  }

  paperIndex.push({
    paperId, library: paperItems[0]?.library || sourceId, sourceId, sourceKind: meta.kind || sourceId,
    title: j.sourceTitle || meta.title || sourceId, subjectCode, subject, year: paperItems[0]?.year || null,
    authority: meta.authority || null, sourceFile: file, total: paperItems.length,
    answerStatus: countBy(paperItems, x => x.answerStatus),
    kinds: countBy(paperItems, x => x.kind),
    canAutoGrade: paperItems.filter(x => x.canAutoGrade).length,
    canPractice: paperItems.filter(x => x.canPractice).length,
    figureLikely: paperItems.filter(x => x.figureLikely).length,
  });
}

// ---------- B. 豆包交接 C 级 32 卷（OCR 题级，全部入账并标质量） ----------
const cFiles = fs.existsSync(C_DIR) ? fs.readdirSync(C_DIR).filter(f => f.endsWith('.题级.json')).sort() : [];
const cItems = [];
const cPapers = [];
let cIdx = 0;
for (const file of cFiles) {
  cIdx++;
  const j = readJson(path.join(C_DIR, file));
  const title = j.paper || file.replace(/\.题级\.json$/, '');
  const subjectName = j.subject && j.subject !== '-' ? j.subject : (title.match(/(数学|物理|化学|生物|英语|语文)/) || [])[1] || '';
  const subjectCode = SUBJECTS[subjectName] || 'UNK';
  const paperId = `CL-${String(cIdx).padStart(2, '0')}-${subjectCode}`;
  const rawQs = Array.isArray(j.questions) ? j.questions : [];
  const paperFlags = {};
  const items = [];
  for (const q of rawQs) {
    const rawStem = clean(q.stem);
    const rawAnswer = clean(q.answer).replace(/^\s*\d+\s*[.．、]\s*/, '');
    const minConf = Number(q.min_conf || 0);
    const instruction = INSTR_RE.test(rawStem) && rawStem.length < 300 && !OPTION_RE.test(rawStem);
    const answerMissing = !rawAnswer;
    const answerInstructions = !answerMissing && INSTR_RE.test(rawAnswer) && !/【答案】/.test(rawAnswer);
    const answerKeyList = !answerMissing && /(?:^|\s)[1-9]\d?\s*[.．、]\s*[A-D](?:\s|$)/.test(rawAnswer) && !/【答案】|答案[:：]/.test(rawAnswer);
    const answerQuestionLike = !answerMissing && !/【答案】|答案[:：]/.test(rawAnswer) && rawAnswer.length > 50 &&
      (/[（(]\s*[）)]/.test(rawAnswer) || /(?:^|\n|\s)[A-D][.．、]/.test(rawAnswer) || /如图|下列说法|下列|正确的是|不正确的是|求：|分）/.test(rawAnswer));
    let answerStatus = 'has-answer';
    if (answerMissing) answerStatus = 'missing';
    else if (answerInstructions) answerStatus = 'instructions';
    else if (answerKeyList) answerStatus = 'key-list';
    else if (answerQuestionLike) answerStatus = 'question-like';
    const figureLikely = FIGURE_RE.test(rawStem) || FIGURE_RE.test(rawAnswer);
    const flags = [];
    if (instruction) flags.push('instructions-in-stem');
    if (minConf && minConf < 0.65) flags.push('low-confidence');
    if (answerMissing) flags.push('answer-missing');
    if (answerInstructions) flags.push('answer-instructions');
    if (answerKeyList) flags.push('answer-key-list');
    if (answerQuestionLike) flags.push('answer-question-like');
    if (figureLikely) flags.push('figure-mentioned');
    if (q.pair_score != null && q.pair_score < 0.8) flags.push('pair-score-low');
    const usable = !instruction && answerStatus === 'has-answer' && minConf >= 0.65 && rawStem.length >= 15 && rawAnswer.length <= 300;
    for (const f of flags) paperFlags[f] = (paperFlags[f] || 0) + 1;
    items.push({
      id: `${paperId}-Q${q.qid ?? items.length + 1}`,
      library: 'c-level-paper',
      sourceId: 'c-level-2026-handoff',
      sourceKind: 'exam-c',
      sourceTitle: title,
      paperId,
      paperTitle: title,
      subjectCode,
      subject: subjectName || '未标',
      year: (title.match(/(20\d{2})/) || [])[1] || null,
      authority: 'C',
      kind: OPTION_RE.test(rawStem) ? 'choice' : 'unknown',
      type: OPTION_RE.test(rawStem) ? '选择题（OCR 推测）' : '未定（OCR 原样）',
      stem: rawStem,
      passage: null,
      options: null,
      answer: rawAnswer,
      solution: '',
      reflection: '',
      idea: '',
      knowledge: '',
      score: '',
      page: q.page ? `p.${q.page}` : '',
      quality: 'C级 OCR 题级（待人工复核）',
      methodNo: null,
      methodName: null,
      sourceFile: file,
      hasAnswer: Boolean(rawAnswer),
      hasSolution: false,
      ocr: true,
      qid: q.qid,
      minConf,
      recallPct: j.recall_pct ?? null,
      answerStatus,
      canAutoGrade: false,
      canPractice: false,
      provisionalCandidate: usable,
      canSelfEval: false,
      figureLikely,
      methodologyStatus: 'pending-clean-and-method-card',
      flags,
    });
  }
  cItems.push(...items);
  cPapers.push({
    paperId, library: 'c-level-paper', sourceId: 'c-level-2026-handoff', title, subjectCode, subject: subjectName || '未标',
    expected: j.expected ?? null, rawCount: rawQs.length, answerPresent: items.filter(x => x.hasAnswer).length,
    usableCount: 0, provisionalCandidates: items.filter(x => x.provisionalCandidate).length, recallPct: j.recall_pct ?? null,
    instructionItems: items.filter(x => x.flags.includes('instructions-in-stem')).length,
    lowConfidence: items.filter(x => x.flags.includes('low-confidence')).length,
    answerQuestionLike: items.filter(x => x.flags.includes('answer-question-like')).length,
    pairScore: j.pair_score ?? null, flags: paperFlags, sourceFile: file,
  });
}

// ---------- C. 方法工具库（从导引例题实证抽取；不是自造方法名） ----------
const guideItems = contentItems.filter(x => x.sourceId === 'guide');
const methodMap = {};
for (const x of guideItems) {
  const key = `${x.subjectCode}::${x.methodName || '未标'}`;
  if (!methodMap[key]) methodMap[key] = { subjectCode: x.subjectCode, subject: x.subject, methodName: x.methodName || '未标', count: 0, sampleIds: [], sampleReflection: '' };
  const m = methodMap[key];
  m.count++;
  if (m.sampleIds.length < 3) m.sampleIds.push(x.id);
  if (!m.sampleReflection && x.reflection) m.sampleReflection = x.reflection.slice(0, 160);
}
const methodTools = Object.values(methodMap).sort((a, b) => a.subjectCode.localeCompare(b.subjectCode) || b.count - a.count);

// ---------- D. 汇总与写盘 ----------
const allItems = [...contentItems, ...cItems];
const report = {
  schema: 'p209/question-conversion/v1',
  generatedAt: new Date().toISOString(),
  policy: '只读源数据；不修改 content/、应用/、数据收集/；C 级 OCR 原样入账并标质量，不伪装四核真题；不编题、不补答案。',
  totals: {
    allNormalized: allItems.length,
    contentBanks: contentItems.length,
    cLevelRaw: cItems.length,
    examPaperItems: contentItems.filter(x => x.library === 'exam-paper').length,
    methodExamples: contentItems.filter(x => x.library === 'method-example').length,
    textbookExercises: contentItems.filter(x => x.library === 'textbook-exercise').length,
    cLevelUsable: 0,
    cLevelProvisionalCandidates: cItems.filter(x => x.provisionalCandidate).length,
    contentCanAutoGrade: contentItems.filter(x => x.canAutoGrade).length,
    contentCanPractice: contentItems.filter(x => x.canPractice).length,
    contentFigureMentioned: contentItems.filter(x => x.figureLikely).length,
    cLevelFigureMentioned: cItems.filter(x => x.figureLikely).length,
  },
  bySource: countBy(allItems, x => x.sourceId),
  bySubject: countBy(allItems, x => x.subjectCode),
  byLibrary: countBy(allItems, x => x.library),
  byAnswerStatus: countBy(allItems, x => `${x.library}:${x.answerStatus}`),
  examPaperBySubject: countBy(contentItems.filter(x => x.library === 'exam-paper'), x => `${x.subjectCode}:${x.kind}`),
  methodTools: {
    totalMethods: methodTools.length,
    bySubject: countBy(methodTools, x => x.subjectCode),
    note: '来自 guide-*.json 的 methodName 实证；中文/生物无导引例题，待从 2026 真题与知识卡补方法名。',
  },
  cLevel: {
    papers: cPapers.length,
    rawQuestions: cItems.length,
    usableCount: 0,
    provisionalCandidates: cItems.filter(x => x.provisionalCandidate).length,
    papersWithInstructionProblem: cPapers.filter(p => p.instructionItems > 0).length,
    papersWithAnswerQuestionLike: cPapers.filter(p => p.answerQuestionLike > 0).length,
    papersFullRecall: cPapers.filter(p => p.recallPct === 100).length,
  },
};

writeJson(path.join(OUT, 'converted-questions.json'), {
  schema: 'p209/question-library/v1',
  generatedAt: report.generatedAt,
  counts: report.totals,
  items: allItems,
});
writeJson(path.join(OUT, 'converted-papers.json'), { schema: 'p209/paper-index/v1', generatedAt: report.generatedAt, papers: [...paperIndex, ...cPapers] });
writeJson(path.join(OUT, 'conversion-report.json'), report);
writeJson(path.join(OUT, 'method-tool-library.json'), {
  schema: 'p209/method-tool-library/v1',
  generatedAt: report.generatedAt,
  source: 'content/quiz/banks/guide-*.json（919 条方法例题的 methodName）',
  note: '方法名与频次均来自现有导引题库，未自造；仅数学/物理/化学/英语四科有导引例题，语文/生物待补。',
  methods: methodTools,
});

// 质检清单 CSV（C 级卷级）
const csvEsc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
const header = ['paperId', 'subject', 'title', 'expected', 'rawCount', 'answerPresent', 'usableCount', 'provisionalCandidates', 'recallPct', 'instructionItems', 'lowConfidence', 'answerQuestionLike', 'pairScore', 'flags'];
const rows = cPapers.map(p => [p.paperId, p.subject, p.title, p.expected, p.rawCount, p.answerPresent, p.usableCount, p.provisionalCandidates, p.recallPct, p.instructionItems, p.lowConfidence, p.answerQuestionLike, p.pairScore, Object.entries(p.flags).map(([k, v]) => `${k}:${v}`).join('; ')]);
fs.writeFileSync(path.join(OUT, 'C级转化质检清单.csv'), '\ufeff' + [header, ...rows].map(r => r.map(csvEsc).join(',')).join('\n') + '\n', 'utf8');

console.log(JSON.stringify({ ok: true, out: OUT, totals: report.totals, cLevel: report.cLevel, methodBySubject: report.methodTools.bySubject }, null, 2));
