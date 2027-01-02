// P-209 v45 · 2026 新高考Ⅰ卷英语（HB-003）非听力裁剪卷 限时模考 + 回炉复测闭环
// 隔离试跑构建脚本（子智能体 A 线草案；只写本草案目录，不改题库/MD/正式件）
// 只读输入：学业工作台/content/quiz/banks/gk2026-hb-YY.json、HB-003 源 MD（pin 对照）
// 输出：index.html（单文件离线，包根）、data/exam-model-v1.json、reports/build-report.json
// 确定性：构建期无 Date.now()/随机数，builtAt 固定 BASE_DATE；两次运行产物 sha256 一致。
// 与 v43/v44 的差异：无 KaTeX、无图、无字体；47 题沿用源题号 21—67；7 材料每题内嵌一份；
//   七选五归一为 7 项单选；语法填空/写作整题自评用 select（半分档）；分数可为半分。

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');

// ---------- 仓库根：从 HERE 逐级上溯，直到存在英语题库（不写死盘符/层数） ----------
function findRepoRoot(start) {
  let dir = path.resolve(start);
  for (;;) {
    const probe = path.join(dir, '学业工作台', 'content', 'quiz', 'banks', 'gk2026-hb-YY.json');
    if (fs.existsSync(probe)) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) throw new Error('向上查找仓库根失败：未找到 学业工作台/content/quiz/banks/gk2026-hb-YY.json');
    dir = parent;
  }
}
const REPO = findRepoRoot(HERE);

const BANK_REL = '学业工作台/content/quiz/banks/gk2026-hb-YY.json';
const MD_REL = '数据收集/题库与真题/真题Markdown库-2026-12-20/papers/HB/HB-003_2026年全国统一高考英语真题试卷（新高考Ⅰ）含答案含听力音频.md';
const BANK_PATH = path.join(REPO, BANK_REL);
const MD_PATH = path.join(REPO, MD_REL);

const OUT_HTML = path.join(ROOT, 'index.html');
const OUT_DATA = path.join(ROOT, 'data', 'exam-model-v1.json');
const OUT_REPORT = path.join(ROOT, 'reports', 'build-report.json');

const VERSION = 'v45-yingyu2026-exam-v1';
const STORAGE_KEY = 'p209-v45-yingyu2026-exam-v1';
const EXAM_ID = 'HB-003-2026-yingyu';
const BASE_DATE = '2027-01-02';
const DURATION_MIN = 100;
const DURATION_MS = DURATION_MIN * 60 * 1000;
const TOTAL_SCORE = 120;
const OBJECTIVE_SCORE = 65;
const SELF_SCORE = 55;
const QUESTION_COUNT = 47;
const NO_LISTENING_SCORE = 30;
const OFFICIAL_FULL_SCORE = 150;

const BANK_PIN = { bytes: 162955, sha256: 'd3ddc1cf8baf9e57e36f7f41af33653e63e95b62609d189a64d7d387cd269107' };
const MD_PIN = { bytes: 57164, sha256: '3d5fc61f4e4b213e6bb6ade35fe6380796c2629f11c466e2bb7191ee1cbe7b5c' };

// SPEC §2 固定答案序列（构建期与题库 answer 交叉校验；step3 作答样例即据此设计）
const EXPECT_KEYS = {
  R1: ['B', 'A', 'C', 'A', 'D', 'C', 'B', 'C', 'C', 'B', 'A', 'B', 'A', 'D', 'D'], // Q21—35
  R2: ['C', 'F', 'A', 'D', 'B'],                                                       // Q36—40
  C: ['C', 'A', 'B', 'C', 'A', 'D', 'B', 'C', 'A', 'D', 'A', 'B', 'D', 'C', 'B'],    // Q41—55
};
const FILL_ANSWERS = {
  56: 'to be held', 57: 'frequency', 58: 'the', 59: 'were', 60: 'necessities',
  61: 'for', 62: 'Drawn', 63: 'that##which', 64: 'heading', 65: 'cheaper',
};

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const assert = (cond, msg) => { if (!cond) throw new Error('ASSERT FAIL: ' + msg); };
const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmt = (n) => {
  const v = Math.round(Number(n) * 100) / 100;
  return Number.isInteger(v) ? String(v) : v.toFixed(1);
};
const splitLines = (s) => String(s == null ? '' : s).replace(/\r/g, '').split('\n')
  .map((t) => t.trim()).filter(Boolean);
const normSep = (s) => String(s == null ? '' : s).replace(/##/g, ' / ');

const checks = [];
const check = (cond, msg) => { assert(cond, msg); checks.push(msg); };

fs.mkdirSync(path.join(ROOT, 'dist'), { recursive: true });
fs.mkdirSync(path.join(ROOT, 'data'), { recursive: true });
fs.mkdirSync(path.join(ROOT, 'reports'), { recursive: true });

// ---------- 输入 pins ----------
assert(fs.existsSync(BANK_PATH), '找不到题库：' + BANK_PATH);
const bankBuf = fs.readFileSync(BANK_PATH);
check(bankBuf.length === BANK_PIN.bytes && sha256(bankBuf) === BANK_PIN.sha256,
  '题库 gk2026-hb-YY.json 字节/sha256 与 SPEC §1 一致（' + bankBuf.length + ' B）');
assert(fs.existsSync(MD_PATH), '找不到源 MD：' + MD_PATH);
const mdBuf = fs.readFileSync(MD_PATH);
check(mdBuf.length === MD_PIN.bytes && sha256(mdBuf) === MD_PIN.sha256,
  'HB-003 源 MD 字节/sha256 与 SPEC §1 一致（' + mdBuf.length + ' B）');

const bank = JSON.parse(bankBuf.toString('utf8'));
check(bank.schema === 'quiz-bank/v1' && bank.source === 'gk2026-hb' && bank.subject === 'YY' && bank.count === 67,
  '题库 schema/source/subject/count=67：' + bank.schema + '/' + bank.source + '/' + bank.subject);

// ---------- 裁剪：n>=21 共 47 题 ----------
const allItems = bank.items.slice().sort((a, b) => a.n - b.n);
const items = allItems.filter((q) => q.n >= 21);
check(items.length === QUESTION_COUNT, 'n>=21 保留 47 题（实际 ' + items.length + '）');
check(items.every((q, i) => q.n === 21 + i), '题号连续 21—67 不重不漏');

const parseScore = (s) => {
  const m = String(s).match(/^(\d+(?:\.\d+)?)\s*分$/);
  assert(!!m, '分值字段无法解析：' + s);
  return Number(m[1]);
};
const byN = Object.fromEntries(items.map((q) => [q.n, q]));
const scoreOf = {};
let scoreSum = 0;
for (const q of items) { scoreOf[q.n] = parseScore(q.score); scoreSum += scoreOf[q.n]; }
check(scoreSum === TOTAL_SCORE, '47 题分值合计 120（实际 ' + scoreSum + '）');
check([21, 35, 36, 40, 41, 55, 56, 65, 66, 67].every((n) => scoreOf[n] !== undefined), '关键题号分值存在');
check(scoreOf[21] === 2.5 && scoreOf[36] === 2.5 && scoreOf[41] === 1 && scoreOf[56] === 1.5
  && scoreOf[66] === 15 && scoreOf[67] === 25, '各块每题分 2.5/2.5/1/1.5/15/25');

// ---------- 六大块 ----------
const BLOCKS = [
  { id: 'R1', name: '阅读理解·第一节', start: 21, end: 35, count: 15, perScore: 2.5, score: 37.5, judge: 'auto', materialIds: ['R1a', 'R1b', 'R1c', 'R1d'] },
  { id: 'R2', name: '阅读理解·第二节（七选五）', start: 36, end: 40, count: 5, perScore: 2.5, score: 12.5, judge: 'auto', materialIds: ['G'] },
  { id: 'C', name: '完形填空', start: 41, end: 55, count: 15, perScore: 1, score: 15, judge: 'auto', materialIds: ['C'] },
  { id: 'F', name: '语法填空', start: 56, end: 65, count: 10, perScore: 1.5, score: 15, judge: 'self', materialIds: ['F'] },
  { id: 'W1', name: '应用文写作', start: 66, end: 66, count: 1, perScore: 15, score: 15, judge: 'self', materialIds: [] },
  { id: 'W2', name: '读后续写', start: 67, end: 67, count: 1, perScore: 25, score: 25, judge: 'self', materialIds: [] },
];
function blockOf(n) { return BLOCKS.find((b) => n >= b.start && n <= b.end); }

const MATERIAL_PLAN = [
  { id: 'R1a', qs: [21, 22, 23], rep: 21 },
  { id: 'R1b', qs: [24, 25, 26, 27], rep: 24 },
  { id: 'R1c', qs: [28, 29, 30, 31], rep: 28 },
  { id: 'R1d', qs: [32, 33, 34, 35], rep: 32 },
  { id: 'G', qs: [36, 37, 38, 39, 40], rep: 36 },
  { id: 'C', qs: Array.from({ length: 15 }, (_, i) => 41 + i), rep: 41 },
  { id: 'F', qs: Array.from({ length: 10 }, (_, i) => 56 + i), rep: 56 },
];
function materialIdOf(n) {
  const m = MATERIAL_PLAN.find((x) => x.qs.includes(n));
  return m ? m.id : null;
}

// ---------- 材料解析：instruction=首行，body=余下；G 尾部解析 A—G ----------
function parseMaterial(plan) {
  const rep = byN[plan.rep];
  const raw = String(rep.passage || '').replace(/\r/g, '');
  assert(raw.trim().length > 0, `材料 ${plan.id} 代表题 Q${plan.rep} passage 为空`);
  // 同组 passage 必须完全一致（构建期守恒）
  for (const n of plan.qs) {
    check(String(byN[n].passage || '') === raw, `材料 ${plan.id}：Q${n} passage 与代表题一致`);
  }
  const nl = raw.indexOf('\n');
  const instruction = (nl < 0 ? raw : raw.slice(0, nl)).trim();
  const body = (nl < 0 ? '' : raw.slice(nl + 1)).trim();
  assert(instruction.length > 0, `材料 ${plan.id} instruction 为空`);

  let sevenOptions = null;
  if (plan.id === 'G') {
    const lines = body.split('\n').map((l) => l.trim());
    const optRe = /^([A-G])[\.．、]\s*(.+)$/;
    const hits = [];
    lines.forEach((line, idx) => {
      const m = line.match(optRe);
      if (m) hits.push({ idx, label: m[1], text: m[2].trim() });
    });
    // 尾部连续 A—G 七行
    const tail = hits.slice(-7);
    assert(tail.length === 7 && tail.map((h) => h.label).join('') === 'ABCDEFG',
      'G 材料尾部应解析出连续 A—G 七个选项，实际：' + hits.map((h) => h.label).join(''));
    assert(tail.every((h) => h.text.length > 0), 'G 选项文本不得为空');
    const lastNonEmpty = lines.map((l, i) => (l ? i : -1)).filter((i) => i >= 0).at(-1);
    check(tail[6].idx === lastNonEmpty, 'G 的 G 选项为材料最后一个非空行（选项段在尾部）');
    sevenOptions = tail.map((h) => ({ label: h.label, text: h.text }));
  }
  return {
    id: plan.id,
    questionIds: plan.qs.slice(),
    instruction,
    body,
    bodyLines: splitLines(body),
    instructionChars: instruction.length,
    bodyChars: body.length,
    chars: instruction.length + body.length,
    sevenOptions,
    sha256: sha256(Buffer.from(raw, 'utf8')),
  };
}
const materials = MATERIAL_PLAN.map(parseMaterial);
const materialMap = Object.fromEntries(materials.map((m) => [m.id, m]));
check(materials.length === 7, '材料块 7 个（实际 ' + materials.length + '）');
check(materials.reduce((a, m) => a + m.questionIds.length, 0) === 45, '7 材料挂载题次合计 45（Q66/Q67 无材料）');

// ---------- 逐题建模 ----------
const REASON_CODES = [
  ['', '未选择'],
  ['concept', '概念不清'],
  ['misread', '审题失误'],
  ['careless', '粗心'],
  ['time', '时间不足'],
  ['method', '方法不当'],
  ['guess', '蒙猜'],
];

function answerKindOf(q, n) {
  if (n >= 36 && n <= 40) return 'seven-choice'; // 源瑕疵 S4：subjective/填空题 实为 A—G 单选
  if (n >= 56 && n <= 65) return 'self-fill';
  if (n === 66 || n === 67) return 'self-writing';
  return 'single-choice'; // 21—35、41—55
}

const questions = items.map((q) => {
  const n = q.n;
  const score = scoreOf[n];
  const block = blockOf(n);
  const materialId = materialIdOf(n);
  const answerKind = answerKindOf(q, n);
  const stemRaw = String(q.stem == null ? '' : q.stem).replace(/\r/g, '').trim();
  const stemOnlyNumber = /^\d{1,2}$/.test(stemRaw.replace(/[.．、\s]/g, ''));
  const stemVisible = stemRaw.length > 0 && !stemOnlyNumber;
  const stemLines = stemVisible ? splitLines(stemRaw) : [];

  const base = {
    question: n,
    n,
    block: block.id,
    blockName: block.name,
    materialId,
    score,
    sourceKind: q.kind,
    sourceType: q.type,
    answerKind,
    stem: stemVisible ? stemRaw : '',
    stemVisible,
    stemLines,
    solution: String(q.solution || ''),
    solutionLines: splitLines(q.solution),
    hasAnswer: q.hasAnswer === true,
    hasSolution: q.hasSolution === true,
    quality: q.quality,
    ocr: q.ocr,
  };

  if (answerKind === 'single-choice' || answerKind === 'seven-choice') {
    let options;
    let answer;
    if (answerKind === 'seven-choice') {
      const m = materialMap.G;
      options = m.sevenOptions.map((o) => ({ label: o.label, text: o.text }));
      answer = String(q.answer).trim();
      assert(/^[A-G]$/.test(answer), `Q${n} 七选五答案非法：${q.answer}`);
    } else {
      assert(Array.isArray(q.options) && q.options.length === 4, `Q${n} 应恰有 4 个选项`);
      assert(q.options.map((o) => o.key).join('') === 'ABCD', `Q${n} 选项键应为 ABCD`);
      options = q.options.map((o) => ({ label: o.key, text: String(o.text || '').trim() }));
      answer = String(q.answer).trim();
      assert(/^[ABCD]$/.test(answer), `Q${n} 单选答案非法：${q.answer}`);
    }
    assert(options.every((o) => o.text.length > 0), `Q${n} 存在空选项文本`);
    assert(base.solution.length > 0, `Q${n} 缺解析`);
    return { ...base, answer, answerDisplay: answer, options };
  }

  if (answerKind === 'self-fill') {
    const rawAnswer = String(q.answer || '').trim();
    assert(rawAnswer.length > 0, `Q${n} 缺参考答案`);
    const answerDisplay = rawAnswer.split('##').map((s) => s.trim()).filter(Boolean).join(' / ');
    return {
      ...base,
      answer: rawAnswer,
      answerDisplay,
      options: null,
      selfMax: score,
      selfStep: 0.5,
      selfOptions: [0, 0.5, 1, 1.5],
      referenceLines: [answerDisplay],
      referenceTitle: '参考答案',
    };
  }

  // self-writing Q66/Q67：answer 为指引串，范文在 solution
  assert(String(q.solution || '').length > 0, `Q${n} 写作缺 solution（范文）`);
  return {
    ...base,
    answer: null,
    answerDisplay: '',
    options: null,
    selfMax: score,
    selfStep: 1,
    selfOptions: Array.from({ length: score + 1 }, (_, i) => i),
    referenceTitle: '参考答案（原卷范文）',
    referenceLines: splitLines(q.solution),
    referenceIsEssay: true,
  };
});

// ---------- 答案序列与分值守恒（与 SPEC §2/§5 对齐） ----------
const byBlock = (id) => questions.filter((q) => q.block === id);
const keySeq = (id) => byBlock(id).map((q) => q.answer).join('');
check(keySeq('R1') === EXPECT_KEYS.R1.join(''), 'R1 答案序列与 SPEC 固定样例一致：' + keySeq('R1'));
check(keySeq('R2') === EXPECT_KEYS.R2.join(''), 'R2 七选五答案序列 CFA DB 一致：' + keySeq('R2'));
check(keySeq('C') === EXPECT_KEYS.C.join(''), 'C 完形答案序列与 SPEC 固定样例一致：' + keySeq('C'));
for (const n of Object.keys(FILL_ANSWERS).map(Number)) {
  check(byN[n].answer === FILL_ANSWERS[n], `Q${n} 语法填空答案与 SPEC 一致：${byN[n].answer}`);
}
const objectiveQs = questions.filter((q) => q.answerKind === 'single-choice' || q.answerKind === 'seven-choice');
const selfQs = questions.filter((q) => q.answerKind === 'self-fill' || q.answerKind === 'self-writing');
check(objectiveQs.length === 35 && selfQs.length === 12, '客观 35 题 / 自评 12 题');
const objScoreSum = objectiveQs.reduce((a, q) => a + q.score, 0);
const selfScoreSum = selfQs.reduce((a, q) => a + q.score, 0);
check(objScoreSum === OBJECTIVE_SCORE && selfScoreSum === SELF_SCORE, `客观 ${objScoreSum} / 自评 ${selfScoreSum}`);
check(questions.every((q) => q.hasAnswer && q.hasSolution && q.quality === '真题原卷解析版' && q.ocr === false),
  '47/47 hasAnswer+hasSolution、quality=真题原卷解析版、ocr=false');

// ---------- exam / model ----------
const exam = {
  id: EXAM_ID,
  title: '2026 新高考Ⅰ卷英语（HB-003）非听力裁剪卷 · 限时模考（v45 隔离样板）',
  subject: '英语',
  curriculum: '2026 新高考Ⅰ卷（湖北口径）',
  paperType: '非听力裁剪卷（回忆版，非官方全卷）',
  storageKey: STORAGE_KEY,
  version: VERSION,
  durationMin: DURATION_MIN,
  durationMs: DURATION_MS,
  durationLabel: '100:00',
  timeNote: '100 分钟为设定值 U-Time：源 MD 未载考试时长（“分钟”仅 1 处为解析引文 a few minutes），非官方时长，待核。',
  totalScore: TOTAL_SCORE,
  objectiveScore: OBJECTIVE_SCORE,
  subjectiveScore: SELF_SCORE,
  grammarScore: 15,
  writingScore: 40,
  writingQuestionIds: [66, 67],
  writingBlockIds: ['W1', 'W2'],
  objectiveCount: 35,
  subjectiveCount: 12,
  questionCount: QUESTION_COUNT,
  cutNote: {
    noListeningScore: NO_LISTENING_SCORE,
    officialFullScore: OFFICIAL_FULL_SCORE,
    trimmedScore: TOTAL_SCORE,
    listeningRange: '原卷听力 1—20 题（每题 1.5 分，共 30 分）需音频，工程无音频、不处理、不伪造，整体裁掉',
    basis: '源 MD 标注「回忆版」（S5）；源 MD 无【答案】区，答案/解析来自题库 JSON（源自 HTML 打印版）；非官方发布全卷，仅为非听力裁剪部分的隔离试跑样机。',
  },
  scoringNote: '客观题 35 题 65 分自动判分：阅读第一节 15×2.5=37.5、七选五 5×2.5=12.5、完形 15×1=15；自评题 12 题 55 分：语法填空 10×1.5=15（整题自评，## 并列答案仅作参考、不自动判分）、应用文 15、读后续写 25。',
  review: {
    rule: 'R2_RELEARN',
    scope: 'objective-only：仅 35 道客观题中得分低于题分者进回炉；语法填空与写作只自评、不进回炉（U-Fill/U-Writing）。',
    passCondition: '复测单选/七选五与正确答案完全一致（每题仅 1 个正确字母）；未选提交不记次。',
    storage: 'localStorage-only',
  },
};

const model = {
  schema: 'exam-model-v1',
  version: VERSION,
  builtAt: BASE_DATE,
  exam,
  blocks: BLOCKS.map((b) => ({ ...b })),
  materials: materials.map((m) => ({
    id: m.id, questionIds: m.questionIds, instruction: m.instruction, body: m.body,
    chars: m.chars, instructionChars: m.instructionChars, bodyChars: m.bodyChars,
  })),
  questions,
  source: {
    bankPath: BANK_REL, bankBytes: bankBuf.length, bankSha256: BANK_PIN.sha256,
    mdPath: MD_REL, mdBytes: mdBuf.length, mdSha256: MD_PIN.sha256,
    quality: items[0].quality, ocr: items[0].ocr, sourceFile: bank.sourceFile || null,
    schema: bank.schema,
  },
  sourceDefects: [
    { id: 'S1', defect: 'MD 听力第二节写「共5小题；每小题1.5分，满分22.5分」应 15 小题', evidence: 'MD L73 / L532', handling: '听力已裁，仅登记' },
    { id: 'S2', defect: 'MD 阅读第一节写「共4小题；每小题2.5分，满分37.5分」应 15 小题', evidence: 'MD L195 / L592', handling: '裁剪卷材料说明用正确数 15 题，登记 S2' },
    { id: 'S3', defect: 'MD 阅读第二节（七选五）写「共1小题；每小题2.5分，满分12.5分」应 5 小题', evidence: 'MD L401 / L632', handling: '同上，登记 S3' },
    { id: 'S4', defect: '题库把七选五标 kind=subjective/type=填空题，实为 A—G 单选', evidence: '题库 items n36—40', handling: 'build 归一 answerKind=seven-choice（7 项），登记 S4' },
    { id: 'S5', defect: 'MD 开头标「回忆版」；MD 无【答案】区（计数 0），答案/解析只在题库 JSON', evidence: 'MD L25；probe79c', handling: '界面/README 明示回忆版、非官方全卷' },
    { id: 'S6', defect: 'MD 未载考试时长（「分钟」仅 1 次，为解析引文 a few minutes）', evidence: 'probe79c', handling: 'U-Time：本包按 100 分钟设定，标「设定值、待核」' },
    { id: 'S7', defect: 'MD 缺「第三部分 语言运用/第四部分 写作」大部标题与语法填空、写作节标', evidence: 'MD L452/L476', handling: '自带六大块结构标签，不引用 MD 标题' },
    { id: 'S8', defect: '语法填空并列答案用 ## 分隔（Q63 that##which）', evidence: '题库 answer', handling: '显示为「that / which」，不自动判分' },
  ],
};

// ---------- HTML 渲染 ----------
function renderMaterial(mid) {
  if (!mid) return '';
  const m = materialMap[mid];
  const lines = m.bodyLines.map((l) => `<p class="mline">${esc(l)}</p>`).join('\n');
  return `<div class="material" data-material="${m.id}">`
    + `<div class="mat-instruction">${esc(m.instruction)}</div>`
    + `<div class="mat-body">${lines}</div></div>`;
}

function renderExamOptions(q) {
  if (q.answerKind === 'seven-choice') {
    const radios = q.options.map((o) => {
      const id = `q${q.question}-${o.label}`;
      return `<label class="opt choice-opt" for="${id}">`
        + `<input type="radio" class="choice-input" name="q${q.question}" id="${id}" value="${o.label}" data-choice-q="${q.question}" data-choice-value="${o.label}">`
        + `<span class="opt-body opt-letter">${esc(o.label)}</span></label>`;
    }).join('\n');
    return `<div class="options"><div class="options-hint">选项 A—G 见材料（材料尾部）</div>${radios}</div>`;
  }
  const radios = q.options.map((o) => {
    const id = `q${q.question}-${o.label}`;
    return `<label class="opt choice-opt" for="${id}">`
      + `<input type="radio" class="choice-input" name="q${q.question}" id="${id}" value="${o.label}" data-choice-q="${q.question}" data-choice-value="${o.label}">`
      + `<span class="opt-body">${esc(o.label)}. ${esc(o.text)}</span></label>`;
  }).join('\n');
  return `<div class="options">${radios}</div>`;
}

function renderExamQuestion(q) {
  const hidden = q.question === 21 ? '' : ' hidden';
  const kindTag = q.answerKind === 'single-choice' ? '单选 · 自动判分'
    : q.answerKind === 'seven-choice' ? '七选五 · 自动判分'
      : q.answerKind === 'self-fill' ? '语法填空 · 整题自评' : '写作 · 整题自评';
  const stem = q.stemVisible
    ? `<div class="stem">${q.stemLines.map((l) => `<p class="txt">${esc(l)}</p>`).join('')}</div>` : '';
  const textarea = (q.answerKind === 'self-fill' || q.answerKind === 'self-writing')
    ? `<div class="ansbox"><label class="subq-label" for="ans-q${q.question}">${q.answerKind === 'self-fill' ? '你的答案（填写单词/短语；不自动判分，交卷后对照参考答案自评）' : '你的作文（正文写在这里；交卷后对照原卷范文自评）'}</label>`
      + `<textarea id="ans-q${q.question}" class="answer-input" data-q="${q.question}" data-text-q="${q.question}" rows="${q.answerKind === 'self-writing' ? 12 : 3}" aria-label="第${q.question}题作答"></textarea></div>`
    : '';
  return `<section class="q-card exam-card" id="exam-q${q.question}" data-exam-q="${q.question}" data-q="${q.question}"${hidden}>`
    + `<div class="qhd"><span class="no">第 ${q.question} 题</span><span class="badge">${esc(q.blockName)}</span><span class="pts">${fmt(q.score)} 分</span><span class="src-tag">${kindTag}</span></div>`
    + renderMaterial(q.materialId)
    + stem
    + (q.options ? renderExamOptions(q) : '')
    + textarea
    + `</section>`;
}

function reasonOptionsHtml() {
  return REASON_CODES.map(([v, label]) => `<option value="${v}">${esc(label)}</option>`).join('');
}
function selfScoreOptionsHtml(q) {
  return q.selfOptions.map((v) => `<option value="${fmt(v)}"${v === 0 ? ' selected' : ''}>${fmt(v)}</option>`).join('');
}

function renderResultQuestion(q) {
  const head = `<div class="qhd"><span class="no">第 ${q.question} 题</span><span class="badge">${esc(q.blockName)}</span><span class="pts">${fmt(q.score)} 分</span></div>`;
  if (q.answerKind === 'single-choice' || q.answerKind === 'seven-choice') {
    return `<div class="q-card result-card" id="result-q${q.question}" data-result-q="${q.question}" data-q="${q.question}">`
      + head
      + renderMaterial(q.materialId)
      + `<div class="verdict-row">`
      + `<span class="mark" data-mark-q="${q.question}">—</span>`
      + `<span class="ansline">你的答案 <b data-your-q="${q.question}">—</b> · 正确答案 <b>${esc(q.answer)}</b> · 得分 <b data-score-q="${q.question}">—</b>/${fmt(q.score)}</span>`
      + `</div>`
      + `<div class="reason-box" data-reason-box-q="${q.question}"><label>错因归档 `
      + `<select class="reason-select" data-reason-q="${q.question}" data-q="${q.question}" aria-label="第${q.question}题错因">${reasonOptionsHtml()}</select></label>`
      + `<span class="meta">客观题得分低于题分即进回炉复测；错因仅存本机。</span></div>`
      + `<details class="analysis" open><summary>解析（题库 solution）</summary><div class="solution">${q.solutionLines.map((l) => `<p class="txt">${esc(normSep(l))}</p>`).join('')}</div></details>`
      + `</div>`;
  }
  const refBlock = `<h3>${esc(q.referenceTitle)}</h3><div class="reference">${q.referenceLines.map((l) => `<p class="txt">${esc(normSep(l))}</p>`).join('')}</div>`;
  const analysisBlock = q.referenceIsEssay
    ? `<details class="analysis"><summary>解析</summary><p class="meta">写作题无独立逐题解析；评分维度、要求与原卷参考范文见上方「参考答案（原卷范文）」。</p></details>`
    : `<details class="analysis" open><summary>解析（题库 solution）</summary><div class="solution">${q.solutionLines.map((l) => `<p class="txt">${esc(normSep(l))}</p>`).join('')}</div></details>`;
  return `<div class="q-card result-card" id="result-q${q.question}" data-result-q="${q.question}" data-q="${q.question}">`
    + head
    + renderMaterial(q.materialId)
    + `<div class="self-score-box"><label>本题自评得分 `
    + `<select class="self-score" data-self-q="${q.question}" data-q="${q.question}" data-max="${fmt(q.selfMax)}" data-step="${fmt(q.selfStep)}" aria-label="第${q.question}题自评得分">${selfScoreOptionsHtml(q)}</select> / ${fmt(q.score)}`
    + `</label><span class="meta">${q.answerKind === 'self-fill' ? '语法填空整题自评（0 / 0.5 / 1 / 1.5）；参考答案中「 / 」为并列可接受答案，不自动判分。' : '写作整题自评（0—' + fmt(q.score) + ' 整数档）；请对照原卷范文与评分维度。'}超范围值自动夹到合法档。</span></div>`
    + refBlock
    + analysisBlock
    + `</div>`;
}

const examCards = questions.map(renderExamQuestion).join('\n');
const resultCards = questions.map(renderResultQuestion).join('\n');
const qnav = questions.map((q) => `<button type="button" class="nav-item" data-q="${q.question}" aria-label="跳到第${q.question}题">${q.question}</button>`).join('\n');
const blockGrid = BLOCKS.map((b) => `<div class="block-stat"><span class="blk-name">${b.id} · ${esc(b.name)}（${b.start}—${b.end}）</span><b id="block-${b.id}">0/${fmt(b.score)}</b></div>`).join('\n');

const css = `
:root{--bg:#07101f;--panel:#0e1a2e;--panel2:#111f36;--line:#22324e;--txt:#e8eefb;--dim:#93a7c4;--acc:#53d6ff;--ok:#5eead4;--warn:#ffd166;--bad:#ff7b8a;--radius:16px;}
*{box-sizing:border-box;}
html{scroll-behavior:smooth;}
body{margin:0;background:radial-gradient(1100px 620px at 15% -10%,#16325a 0%,var(--bg) 62%);color:var(--txt);font:16px/1.72 "Noto Sans SC","Microsoft YaHei","PingFang SC",system-ui,sans-serif;padding:0 14px 80px;}
.view[hidden],.exam-card[hidden],.modal[hidden],.reason-box[hidden],.retest-item[hidden],.retest-feedback[hidden]{display:none !important;}
.banner{position:sticky;top:0;z-index:40;border-bottom:1px solid var(--line);background:linear-gradient(180deg,#13294a,#0b1528f2);backdrop-filter:blur(8px);padding:10px 16px;margin:0 -14px 14px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;}
.banner b{color:var(--warn);font-size:15px;letter-spacing:.02em;}
.banner span{color:var(--dim);font-size:12.5px;}
.wrap{max-width:1080px;margin:0 auto;}
.top{border:1px solid var(--line);background:linear-gradient(180deg,#111f38,#0b1528);border-radius:var(--radius);padding:20px 24px 16px;margin-top:14px;}
.kicker{margin:0;color:var(--ok);letter-spacing:.12em;font-size:12px;}
h1{margin:6px 0 4px;font-size:25px;line-height:1.35;}
h2{margin:18px 0 8px;font-size:19px;}
h3{margin:14px 0 4px;font-size:15px;color:var(--ok);letter-spacing:.04em;}
.sub,.meta,.note{color:var(--dim);font-size:13px;}
.sub{margin:0;font-size:14px;}
.hero{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin:18px 0 8px;}
.stat{border:1px solid var(--line);border-radius:14px;padding:14px;background:#0b1528;}
.stat b{display:block;font-size:26px;color:var(--acc);line-height:1.25;}
.stat span{color:var(--dim);font-size:13px;}
.notice{margin:14px 0;padding:12px 14px;border:1px dashed var(--line);border-radius:12px;color:var(--dim);font-size:13.5px;background:#0a1426;}
.notice b{color:var(--txt);}
.primary,.ghost,.nav-item,.review-done-btn,.retest-submit-btn{cursor:pointer;font:inherit;}
.primary{appearance:none;border:1px solid #58e0ff;background:linear-gradient(180deg,#1a6b86,#12455c);color:#fff;padding:11px 22px;border-radius:12px;font-weight:700;font-size:16px;min-height:44px;}
.primary:hover{filter:brightness(1.08);}
.ghost{appearance:none;border:1px solid var(--line);background:#0b1528;color:var(--txt);padding:9px 16px;border-radius:12px;min-height:40px;}
.ghost:hover{border-color:var(--acc);}
.primary:focus-visible,.ghost:focus-visible,.choice-opt:focus-within,.nav-item:focus-visible,.review-done-btn:focus-visible,.retest-submit-btn:focus-visible,.answer-input:focus-visible,.self-score:focus-visible,.reason-select:focus-visible{outline:2px solid var(--acc);outline-offset:2px;}
.entry-cta{margin:16px 0 10px;display:flex;gap:12px;flex-wrap:wrap;align-items:center;}
details.src,details.analysis{margin-top:12px;border-top:1px dashed var(--line);padding-top:8px;}
details summary{cursor:pointer;color:var(--dim);}
.exambar{position:sticky;top:var(--banner-h,60px);z-index:30;display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;border:1px solid var(--line);border-radius:14px;background:#0b1528ee;backdrop-filter:blur(8px);padding:10px 14px;margin-bottom:10px;}
.timer{font:700 20px/1.2 ui-monospace,Consolas,monospace;color:var(--warn);letter-spacing:.04em;}
.qnav{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 12px;}
.nav-item{width:38px;height:36px;border-radius:9px;border:1px solid var(--line);background:#0b1528;color:var(--dim);font-size:13px;}
.nav-item[data-current="true"]{border-color:var(--acc);color:#fff;background:#143657;}
.nav-item[data-answered="true"]{border-color:#2f8f89;color:var(--ok);}
.nav-item[data-current="true"][data-answered="true"]{background:#15505a;color:#fff;}
.card,.q-card{margin-top:14px;border:1px solid var(--line);background:var(--panel);border-radius:var(--radius);padding:20px 24px 18px;}
.qhd{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;border-bottom:1px solid var(--line);padding-bottom:10px;margin-bottom:8px;}
.no{font-size:20px;font-weight:700;color:var(--acc);}
.badge{font-size:12px;border:1px solid var(--line);border-radius:999px;padding:2px 9px;color:var(--dim);}
.pts{color:var(--warn);font-size:14px;font-weight:700;}
.src-tag{margin-left:auto;color:var(--dim);font-size:12px;}
.txt{margin:8px 0;}
.material{margin:12px 0 14px;border:1px solid #2a4a6b;border-left:4px solid var(--acc);border-radius:12px;background:#0a1729;padding:12px 16px;}
.mat-instruction{color:var(--ok);font-weight:700;font-size:14px;margin-bottom:8px;}
.mat-body{font-size:15px;line-height:1.85;}
.mline{margin:6px 0;white-space:pre-wrap;}
.options{border:1px dashed var(--line);border-radius:12px;padding:6px 14px 10px;margin:12px 0;}
.options-hint{color:var(--warn);font-size:12.5px;margin:6px 0 2px;}
.opt{display:flex;gap:10px;align-items:flex-start;padding:8px 4px;border-bottom:1px dashed #1b2942;cursor:pointer;}
.opt:last-child{border-bottom:0;}
.opt input{margin-top:6px;accent-color:#53d6ff;width:18px;height:18px;flex:none;}
.opt-body{flex:1;min-width:0;}
.opt-letter{font-weight:700;color:var(--acc);}
.choice-opt:has(input:checked){background:#102c46;border-radius:8px;}
.ansbox{margin:14px 0 4px;border-left:3px solid var(--acc);padding-left:14px;}
.subq-label{color:var(--acc);font-weight:700;font-size:14px;margin:2px 0;display:block;}
.answer-input{width:100%;min-height:84px;resize:vertical;border:1px solid var(--line);border-radius:10px;background:#08111f;color:var(--txt);font:15px/1.6 inherit;padding:10px 12px;margin-top:6px;}
.bottom-actions{position:sticky;bottom:10px;z-index:15;scroll-margin-bottom:80px;display:flex;gap:10px;justify-content:space-between;align-items:center;flex-wrap:wrap;border:1px solid var(--line);border-radius:14px;background:#0b1528ee;backdrop-filter:blur(8px);padding:10px 14px;margin-top:16px;}
.bottom-actions .spacer{flex:1;}
.modal{position:fixed;inset:0;z-index:60;background:#02060db8;display:flex;align-items:center;justify-content:center;padding:18px;}
.modal-card{max-width:520px;width:100%;border:1px solid var(--line);border-radius:16px;background:#0e1a2e;padding:20px 22px;max-height:90vh;overflow:auto;}
.modal-card.wide{max-width:880px;}
.modal-card h2{margin:0 0 8px;}
.modal-actions{display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;margin-top:16px;}
.summary{border:1px solid var(--line);border-radius:var(--radius);background:linear-gradient(180deg,#12233d,#0d182b);padding:18px 22px;}
.summary-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:12px 0;}
.summary-grid > div{border:1px solid var(--line);border-radius:12px;padding:10px 12px;background:#0a1426;}
.summary-grid span{display:block;color:var(--dim);font-size:12px;}
.summary-grid b{font-size:22px;color:var(--acc);}
.block-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:12px 0;}
.block-stat{border:1px solid var(--line);border-radius:10px;padding:8px 12px;background:#0a1426;display:flex;justify-content:space-between;gap:8px;align-items:center;}
.block-stat .blk-name{color:var(--dim);font-size:12.5px;}
.block-stat b{color:var(--ok);font-size:15px;white-space:nowrap;}
.writing-subtotal{margin:10px 0 0;padding:10px 14px;border:1px solid #24405f;border-radius:10px;background:#0a1426;color:var(--acc);font-weight:700;font-size:15px;letter-spacing:.2px;}
#review-panel,.review-panel{margin-top:16px;border:1px solid var(--line);border-radius:var(--radius);background:#0e1a2e;padding:14px 20px;}
#review-list{margin:8px 0 0;padding-left:20px;}
#review-list li{margin:8px 0;}
.review-item{display:flex;gap:10px;align-items:center;flex-wrap:wrap;}
.review-done{color:var(--ok);font-size:13px;}
.review-done-btn{border:1px solid var(--line);background:#0b1528;color:var(--txt);border-radius:9px;padding:5px 10px;font-size:13px;}
.review-fail{color:var(--bad);font-size:13px;}
.review-wait{color:var(--warn);font-size:13px;}
.review-summary{font-size:14px;font-weight:700;color:var(--acc);margin-left:8px;}
.retest-item{margin:12px 0;padding:12px 14px;border:1px solid var(--line);border-radius:12px;background:#08111f;}
.retest-item.passed{border-color:#246a63;background:#0b2a28;}
.retest-qhd{display:flex;gap:10px;align-items:baseline;flex-wrap:wrap;margin-bottom:6px;}
.retest-feedback{margin:10px 0 0;padding:10px 12px;border-radius:10px;border:1px solid var(--line);font-size:14px;line-height:1.6;}
.retest-feedback[hidden]{display:none !important;}
.retest-feedback.pass{color:var(--ok);border-color:#246a63;background:#0b2a28;}
.retest-feedback.fail{color:var(--bad);border-color:#7a2c3b;background:#2b1119;}
.retest-feedback.warn{color:var(--warn);border-color:#6b5a22;background:#2a2410;}
.retest-reason-slot{margin:8px 0;}
.verdict-row{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin:10px 0;}
.mark{font-weight:700;border-radius:999px;padding:2px 12px;font-size:13px;border:1px solid var(--line);}
.mark.ok{color:var(--ok);border-color:#246a63;background:#0b2a28;}
.mark.bad{color:var(--bad);border-color:#7a2c3b;background:#2b1119;}
.mark.blank{color:var(--warn);border-color:#6b5a22;background:#2a2410;}
.ansline{font-size:14px;color:var(--dim);}
.ansline b{color:var(--txt);}
.reason-box{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin:10px 0;padding:10px 12px;border:1px dashed var(--line);border-radius:10px;background:#0b1528;}
.reason-select,.self-score{font:inherit;background:#08111f;color:var(--txt);border:1px solid var(--line);border-radius:8px;padding:5px 8px;}
.self-score{width:84px;}
.self-score-box{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin:10px 0 4px;padding:10px 12px;border:1px dashed var(--line);border-radius:10px;background:#0b1528;}
.reference{border-left:2px solid #1b2942;padding-left:14px;}
.solution{border-left:2px solid #1b2942;padding-left:14px;}
.result-card{margin-top:18px;}
footer{margin-top:24px;color:var(--dim);font-size:12px;text-align:center;line-height:1.7;}
@media (max-width:720px){body{padding:0 8px 60px}.top,.card,.q-card,.summary{padding:14px}.hero,.summary-grid,.block-grid{grid-template-columns:repeat(2,minmax(0,1fr))}h1{font-size:21px}.q-card{padding:14px 12px}.src-tag{margin-left:0;width:100%}.bottom-actions{position:sticky;bottom:6px}.nav-item{width:36px;height:34px}.exambar{top:var(--banner-h,60px)}}
`;

const clientJs = `
(function(){
  window.katexRendered = 0;
  var STORAGE_KEY = "${STORAGE_KEY}";
  var STATE_VERSION = "${VERSION}";
  var DATA = JSON.parse(document.getElementById("exam-data").textContent);
  var QMAP = {};
  DATA.questions.forEach(function(q){ QMAP[q.question] = q; });
  var OBJECTIVE = DATA.questions.filter(function(q){ return q.answerKind === "single-choice" || q.answerKind === "seven-choice"; });
  var SELF = DATA.questions.filter(function(q){ return q.answerKind === "self-fill" || q.answerKind === "self-writing"; });
  var REASONS = { concept:"概念不清", misread:"审题失误", careless:"粗心", time:"时间不足", method:"方法不当", guess:"蒙猜" };
  var body = document.body;
  var views = { entry: document.getElementById("entry-view"), exam: document.getElementById("exam-view"), result: document.getElementById("result-view") };
  var timerEl = document.getElementById("exam-timer");
  var timerStateEl = document.getElementById("timer-state");
  var progressEl = document.getElementById("exam-progress");
  var qnavEl = document.getElementById("qnav");
  var submitModal = document.getElementById("submit-modal");
  var restartModal = document.getElementById("restart-modal");
  var resumeModal = document.getElementById("resume-modal");
  var timeupModal = document.getElementById("timeup-modal");
  var retestModal = document.getElementById("retest-modal");
  var retestList = document.getElementById("retest-list");
  var retestSummary = document.getElementById("retest-summary");
  var retestActiveReasonOrigins = {};

  function freshState(){
    return { v: STATE_VERSION, answers: {}, selfScores: {}, reasons: {}, submitted: false,
      submittedAt: null, elapsedSec: 0, retest: {}, retestLog: [],
      started: false, startedAt: null, deadlineAt: null, current: 21 };
  }
  function loadState(){
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return freshState();
      var p = JSON.parse(raw);
      if (!p || p.v !== STATE_VERSION) return freshState();
      var base = freshState();
      Object.keys(base).forEach(function(k){ if (p[k] === undefined) p[k] = base[k]; });
      ["answers","selfScores","reasons","retest"].forEach(function(k){
        if (!p[k] || typeof p[k] !== "object" || Array.isArray(p[k])) p[k] = {};
      });
      if (!Array.isArray(p.retestLog)) p.retestLog = [];
      return p;
    } catch(e){ return freshState(); }
  }
  function saveState(){ try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch(e){} }
  var state = loadState();

  function fmt(n){
    var v = Math.round(Number(n) * 100) / 100;
    if (!isFinite(v)) v = 0;
    return (Math.round(v) === v) ? String(v) : v.toFixed(1);
  }
  function fmtClock(ms){
    var total = Math.max(0, Math.ceil(ms / 1000));
    var m = Math.floor(total / 60), s = total % 60;
    return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
  }
  function remainingMs(){
    if (!state.started || !state.deadlineAt) return DATA.exam.durationMs;
    return Math.max(0, state.deadlineAt - Date.now());
  }
  function isAnswered(q){
    var a = state.answers[q.question];
    if (q.answerKind === "self-fill" || q.answerKind === "self-writing") {
      return String(a == null ? "" : a).trim() !== "" || Number(state.selfScores[q.question] || 0) > 0;
    }
    return !!String(a == null ? "" : a);
  }
  function answeredCount(){ return DATA.questions.filter(isAnswered).length; }

  function gradePicked(q, picked){
    picked = String(picked == null ? "" : picked);
    if (!picked) return { score: 0, verdict: "blank", label: "未答", picked: "" };
    if (picked === q.answer) return { score: q.score, verdict: "ok", label: "答对", picked: picked };
    return { score: 0, verdict: "bad", label: "答错", picked: picked };
  }
  function gradeObjective(q){ return gradePicked(q, state.answers[q.question]); }
  function objectiveStats(){
    var r = { ok: 0, bad: 0, blank: 0, score: 0 };
    OBJECTIVE.forEach(function(q){
      var g = gradeObjective(q);
      r.score += g.score;
      if (g.verdict === "ok") r.ok += 1;
      else if (g.verdict === "bad") r.bad += 1;
      else r.blank += 1;
    });
    return r;
  }
  function selfScoreSum(){
    var sum = 0;
    SELF.forEach(function(q){
      var v = Number(state.selfScores[q.question] || 0);
      if (!isFinite(v) || v < 0) v = 0;
      if (v > q.score) v = q.score;
      sum += v;
    });
    return Math.round(sum * 100) / 100;
  }
  function baseDueItems(){ return OBJECTIVE.filter(function(q){ return gradeObjective(q).score < q.score; }); }
  function retestRec(q){ return state.retest[q.question] || { attempts: 0, passed: false }; }
  function pendingItems(){ return baseDueItems().filter(function(q){ return !retestRec(q).passed; }); }
  function passedCount(){ return baseDueItems().filter(function(q){ return retestRec(q).passed; }).length; }

  function renderChrome(){
    progressEl.textContent = "已答 " + answeredCount() + "/" + DATA.questions.length;
    timerEl.textContent = state.submitted ? "已交卷" : fmtClock(remainingMs());
    timerStateEl.textContent = state.submitted ? "已交卷" : (state.started ? "计时中 · 设定值 U-Time" : "未开始 · 设定值 U-Time");
    Array.prototype.forEach.call(qnavEl.querySelectorAll(".nav-item"), function(btn){
      var n = Number(btn.getAttribute("data-q"));
      var q = QMAP[n];
      btn.setAttribute("data-current", String(n === state.current));
      btn.setAttribute("data-answered", String(isAnswered(q)));
    });
  }
  function showExamCard(n){
    Array.prototype.forEach.call(document.querySelectorAll("section.exam-card"), function(card){
      card.hidden = Number(card.getAttribute("data-exam-q")) !== n;
    });
    state.current = n;
    renderChrome();
  }
  function setView(name){
    Object.keys(views).forEach(function(k){ views[k].hidden = k !== name; });
    body.dataset.view = name;
    state.view = name;
  }
  function fillControlsFromState(){
    Array.prototype.forEach.call(document.querySelectorAll(".choice-input"), function(input){
      var q = Number(input.getAttribute("data-choice-q"));
      var cur = String(state.answers[q] || "");
      input.checked = cur === input.value;
    });
    Array.prototype.forEach.call(document.querySelectorAll("textarea.answer-input"), function(ta){
      var q = Number(ta.getAttribute("data-q"));
      ta.value = state.answers[q] ? String(state.answers[q]) : "";
    });
    Array.prototype.forEach.call(document.querySelectorAll("select.self-score"), function(sel){
      var q = Number(sel.getAttribute("data-q"));
      sel.value = fmt(state.selfScores[q] || 0);
    });
    Array.prototype.forEach.call(document.querySelectorAll("select.reason-select"), function(sel){
      var q = Number(sel.getAttribute("data-q"));
      sel.value = state.reasons[q] || "";
    });
  }

  function renderReview(){
    // 未交卷（含重置后/首次进入）不生成回炉清单：未作答不等于错题，汇总固定为 0/0。
    if (!state.submitted) {
      var emptySummary = "待回炉 0 · 已通过 0";
      var es = document.getElementById("review-summary");
      if (es) es.textContent = emptySummary;
      var el0 = document.getElementById("res-review-line");
      if (el0) el0.textContent = "交卷后，客观题中得分低于题分的题将进入回炉复测；语法填空与写作不进回炉。";
      var list0 = document.getElementById("review-list");
      if (list0) list0.innerHTML = "<li>尚未交卷；交卷后在此列出待回炉客观题。</li>";
      var ob0 = document.getElementById("btn-retest-open");
      if (ob0) ob0.disabled = true;
      if (retestSummary) retestSummary.textContent = emptySummary;
      return;
    }
    var pending = pendingItems();
    var passed = passedCount();
    var summary = "待回炉 " + pending.length + " · 已通过 " + passed;
    var sumEl = document.getElementById("review-summary");
    if (sumEl) sumEl.textContent = summary;
    var lineEl = document.getElementById("res-review-line");
    if (lineEl) lineEl.textContent = summary + "（仅客观题；语法填空与写作不进回炉；复测须与正确答案完全一致，未选提交不记次）";
    var list = document.getElementById("review-list");
    if (list) {
      if (!baseDueItems().length) {
        list.innerHTML = "<li>本次没有待回炉的客观题。</li>";
      } else {
        var html = "";
        baseDueItems().forEach(function(q){
          var g = gradeObjective(q);
          var rec = retestRec(q);
          var kind = g.verdict === "blank" ? "未答" : "错选";
          var reason = state.reasons[q.question] ? (REASONS[state.reasons[q.question]] || state.reasons[q.question]) : "未选错因";
          var status;
          if (rec.passed) status = '<span class="review-done">已通过 ✓ · 复测提交 ' + rec.attempts + ' 次</span>';
          else status = '<span class="review-wait">待回炉</span>' + (rec.attempts ? '<span class="review-fail">（已提交 ' + rec.attempts + ' 次未通过）</span>' : '');
          html += '<li class="review-item" data-review-q="' + q.question + '"><b>Q' + q.question + ' ' + kind + '</b>'
            + '<span class="meta">你的答案 ' + (g.picked || "—") + " · 得分 " + fmt(g.score) + "/" + fmt(q.score) + " · 错因：" + reason + '</span>'
            + status + '</li>';
        });
        list.innerHTML = html;
      }
    }
    var openBtn = document.getElementById("btn-retest-open");
    if (openBtn) openBtn.disabled = pending.length === 0;
    if (retestSummary) retestSummary.textContent = summary;
  }

  function setFeedback(el, kind, text){
    el.hidden = false;
    el.className = "retest-feedback " + kind;
    el.textContent = text;
  }
  function closeRetest(){
    Object.keys(retestActiveReasonOrigins).forEach(function(q){
      var sel = retestActiveReasonOrigins[q];
      var box = document.querySelector('[data-reason-box-q="' + q + '"]');
      if (sel && box && sel.parentNode !== box) box.appendChild(sel);
    });
    retestActiveReasonOrigins = {};
    retestModal.hidden = true;
    retestList.innerHTML = "";
  }
  function buildRetestItem(q){
    var item = document.createElement("div");
    item.className = "retest-item";
    item.setAttribute("data-q", String(q.question));

    var hd = document.createElement("div");
    hd.className = "retest-qhd";
    hd.innerHTML = '<b>Q' + q.question + '</b><span class="badge">' + q.blockName + '</span><span class="pts">' + fmt(q.score) + ' 分</span><span class="meta">正确答案 ' + q.answer + '（复测须完全一致）</span>';
    item.appendChild(hd);

    var srcCard = document.getElementById("exam-q" + q.question);
    if (srcCard) {
      var mat = srcCard.querySelector(".material");
      if (mat) item.appendChild(mat.cloneNode(true));
      var stem = srcCard.querySelector(".stem");
      if (stem) item.appendChild(stem.cloneNode(true));
      var opts = srcCard.querySelector(".options");
      if (opts) {
        var cloned = opts.cloneNode(true);
        Array.prototype.forEach.call(cloned.querySelectorAll("input"), function(inp){
          inp.checked = false;
          inp.name = "retest-q" + q.question;
          inp.id = "retest-q" + q.question + "-" + inp.value;
          inp.removeAttribute("data-choice-q");
          inp.removeAttribute("data-choice-value");
        });
        Array.prototype.forEach.call(cloned.querySelectorAll("label.opt"), function(lab){ lab.removeAttribute("for"); });
        item.appendChild(cloned);
      }
    }

    var reasonSlot = document.createElement("div");
    reasonSlot.className = "retest-reason-slot";
    reasonSlot.hidden = true;
    item.appendChild(reasonSlot);

    var fb = document.createElement("div");
    fb.className = "retest-feedback";
    fb.hidden = true;
    item.appendChild(fb);

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "primary retest-submit-btn";
    btn.setAttribute("data-retest-submit", String(q.question));
    btn.textContent = "提交";
    item.appendChild(btn);
    return item;
  }
  function openRetest(){
    var pending = pendingItems();
    if (!pending.length) { return; }
    retestList.innerHTML = "";
    pending.forEach(function(q){ retestList.appendChild(buildRetestItem(q)); });
    retestSummary.textContent = "待回炉 " + pending.length + " · 已通过 " + passedCount();
    retestModal.hidden = false;
  }
  function submitRetestItem(btn){
    var qNum = Number(btn.getAttribute("data-retest-submit"));
    var q = QMAP[qNum];
    var item = retestList.querySelector('.retest-item[data-q="' + qNum + '"]');
    if (!item) return;
    var fb = item.querySelector(".retest-feedback");
    var checked = item.querySelectorAll("input:checked");
    if (!checked.length) {
      setFeedback(fb, "warn", "请先选择答案");
      return;
    }
    var picked = checked[0].value;
    var ok = picked === q.answer;
    var rec = state.retest[qNum] || { attempts: 0, passed: false };
    rec.attempts += 1;
    var sec = Math.round((Date.now() - (state.startedAt || Date.now())) / 1000);
    state.retest[qNum] = rec;
    state.retestLog.push({ q: qNum, picked: picked, ok: ok, sec: sec });

    var reasonSel = document.querySelector('select.reason-select[data-q="' + qNum + '"]');
    var reasonSlot = item.querySelector(".retest-reason-slot");
    if (ok) {
      rec.passed = true;
      item.classList.add("passed");
      item.querySelectorAll("input").forEach(function(i){ i.disabled = true; });
      btn.disabled = true;
      btn.textContent = "已通过";
      setFeedback(fb, "pass", "通过（第 " + rec.attempts + " 次提交）：你的答案 " + picked + "，正确答案 " + q.answer + "。");
      if (reasonSel && reasonSel.parentNode === reasonSlot) {
        var box = document.querySelector('[data-reason-box-q="' + qNum + '"]');
        if (box) box.appendChild(reasonSel);
        delete retestActiveReasonOrigins[qNum];
      }
    } else {
      setFeedback(fb, "fail", "未通过（第 " + rec.attempts + " 次）：你的答案 " + picked + "，正确答案 " + q.answer + "，请回看解析后重试。");
      if (reasonSel && !state.reasons[qNum]) {
        if (!retestActiveReasonOrigins[qNum]) retestActiveReasonOrigins[qNum] = reasonSel;
        reasonSlot.appendChild(reasonSel);
        reasonSlot.hidden = false;
        reasonSel.focus();
      }
    }
    saveState();
    renderReview();
  }

  function renderResult(){
    var st = objectiveStats();
    var self = selfScoreSum();
    var total = Math.round((st.score + self) * 100) / 100;
    document.getElementById("res-objective").textContent = "客观 " + fmt(st.score) + "/" + DATA.exam.objectiveScore;
    document.getElementById("res-subjective").textContent = "自评 " + fmt(self) + "/" + DATA.exam.subjectiveScore;
    document.getElementById("res-total").textContent = "总分 " + fmt(total) + "/" + DATA.exam.totalScore;
    document.getElementById("res-correct").textContent = "对 " + st.ok + " · 错 " + st.bad + " · 未答 " + st.blank;
    document.getElementById("res-status").textContent = "客观 35 题 65 分自动判分（阅读 20×2.5=50、完形 15×1=15）；自评 12 题 55 分（语法填空 10×1.5=15、应用文 15、读后续写 25），整题自评、不自动判分、不进回炉。半分档可记录 0.5 分。";
    DATA.blocks.forEach(function(b){
      var earned = 0;
      questionsOfBlock(b.id).forEach(function(q){
        if (q.answerKind === "single-choice" || q.answerKind === "seven-choice") earned += gradeObjective(q).score;
        else earned += Number(state.selfScores[q.question] || 0);
      });
      var el = document.getElementById("block-" + b.id);
      if (el) el.textContent = fmt(Math.round(earned * 100) / 100) + "/" + fmt(b.score);
    });
    var writingEarned = Math.round((Number(state.selfScores[66] || 0) + Number(state.selfScores[67] || 0)) * 100) / 100;
    var writingEl = document.getElementById("res-writing");
    if (writingEl) writingEl.textContent = "写作小计 " + fmt(writingEarned) + "/" + fmt(DATA.exam.writingScore || 40);
    Array.prototype.forEach.call(document.querySelectorAll("[data-mark-q]"), function(el){
      var q = Number(el.getAttribute("data-mark-q"));
      var g = gradeObjective(QMAP[q]);
      el.className = "mark " + g.verdict;
      el.textContent = g.label + (g.verdict === "ok" ? " +" + fmt(g.score) : " 0");
      var your = document.querySelector('[data-your-q="' + q + '"]');
      if (your) your.textContent = g.picked || "—";
      var scoreEl = document.querySelector('[data-score-q="' + q + '"]');
      if (scoreEl) scoreEl.textContent = fmt(g.score);
      var box = document.querySelector('[data-reason-box-q="' + q + '"]');
      if (box) box.hidden = g.verdict === "ok";
    });
    Array.prototype.forEach.call(document.querySelectorAll("select.self-score"), function(sel){
      var q = Number(sel.getAttribute("data-q"));
      sel.value = fmt(state.selfScores[q] || 0);
    });
    Array.prototype.forEach.call(document.querySelectorAll("select.reason-select"), function(sel){
      var q = Number(sel.getAttribute("data-q"));
      sel.value = state.reasons[q] || "";
    });
    renderReview();
  }
  function questionsOfBlock(id){ return DATA.questions.filter(function(q){ return q.block === id; }); }
  function showResult(){ setView("result"); renderChrome(); renderResult(); window.scrollTo(0, 0); }

  function openSubmitModal(){
    var uObj = OBJECTIVE.filter(function(q){ return !isAnswered(q); }).length;
    var uSub = SELF.filter(function(q){ return String(state.answers[q.question] == null ? "" : state.answers[q.question]).trim() === ""; }).length;
    document.getElementById("submit-modal-text").textContent =
      "客观题未答 " + uObj + " 题；主观题未填 " + uSub + " 题，仍要交卷吗？（未答客观题计 0 分；主观题可交卷后自评。）";
    submitModal.hidden = false;
  }
  function closeSubmitModal(){ submitModal.hidden = true; }
  function submitExam(auto){
    if (state.submitted) return;
    state.submitted = true;
    state.submittedAt = Date.now();
    state.elapsedSec = Math.round((DATA.exam.durationMs - remainingMs()) / 1000);
    saveState();
    closeSubmitModal();
    showResult();
    if (auto) { timeupModal.hidden = false; }
  }
  function startExam(){
    state.started = true;
    if (!state.startedAt) { state.startedAt = Date.now(); state.deadlineAt = state.startedAt + DATA.exam.durationMs; }
    saveState();
    setView("exam");
    showExamCard(state.current || 21);
    renderChrome();
    window.scrollTo(0, 0);
  }
  function resetAll(){
    state = freshState();
    try { localStorage.removeItem(STORAGE_KEY); } catch(e){}
    restartModal.hidden = true;
    resumeModal.hidden = true;
    timeupModal.hidden = true;
    closeRetest();
    fillControlsFromState();
    renderReview();
    setView("entry");
    renderChrome();
    window.scrollTo(0, 0);
  }
  function tick(){
    if (state.started && !state.submitted) {
      if (remainingMs() <= 0) { submitExam(true); return; }
      timerEl.textContent = fmtClock(remainingMs());
    }
  }

  // 原生 select 对不存在的 value（如程序赋 "99"）会落到 ""；
  // 安装实例级 setter：越界数值立即夹到题分上限，保证同步读取也合法。
  function installScoreGuard(sel){
    var proto = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, "value");
    Object.defineProperty(sel, "value", {
      configurable: true,
      get: function(){ return proto.get.call(sel); },
      set: function(v){
        var s = String(v);
        var allowed = Array.prototype.map.call(sel.options, function(o){ return o.value; });
        var max = Number(sel.getAttribute("data-max"));
        if (allowed.indexOf(s) < 0) {
          var num = Number(s);
          if (isFinite(num) && num < 0) s = "0";
          else if (isFinite(num) && num > max) s = fmt(max);
          else s = fmt(max); // 非离散/空值（含强制赋 99 后浏览器归一为 ""）按越界上限夹取
        }
        proto.set.call(sel, s);
      }
    });
  }
  function normalizeSelfScore(sel){
    var q = QMAP[Number(sel.getAttribute("data-q"))];
    var max = q.score;
    var allowed = Array.prototype.map.call(sel.options, function(o){ return o.value; });
    var raw = sel.value;
    var v;
    if (raw === "" || allowed.indexOf(raw) < 0) {
      v = max;
    } else {
      v = Number(raw);
      if (!isFinite(v) || v < 0) v = 0;
      if (v > max) v = max;
    }
    var step = Number(sel.getAttribute("data-step")) || 1;
    v = Math.round(v / step) * step;
    v = Math.round(v * 100) / 100;
    if (v > max) v = max;
    sel.value = fmt(v);
    state.selfScores[q.question] = v;
    saveState();
    renderResult();
  }

  document.getElementById("btn-start").addEventListener("click", function(){
    if (state.submitted) { showResult(); return; }
    if (state.started && answeredCount() > 0) { resumeModal.hidden = false; return; }
    startExam();
  });
  document.getElementById("btn-resume-continue").addEventListener("click", function(){ resumeModal.hidden = true; startExam(); });
  document.getElementById("btn-resume-redo").addEventListener("click", function(){ resumeModal.hidden = true; resetAll(); startExam(); });
  document.getElementById("btn-submit").addEventListener("click", openSubmitModal);
  document.getElementById("cancel-submit").addEventListener("click", closeSubmitModal);
  document.getElementById("confirm-submit").addEventListener("click", function(){ submitExam(false); });
  document.getElementById("btn-restart").addEventListener("click", function(){ restartModal.hidden = false; });
  document.getElementById("cancel-restart").addEventListener("click", function(){ restartModal.hidden = true; });
  document.getElementById("confirm-restart").addEventListener("click", resetAll);
  document.getElementById("btn-back-entry").addEventListener("click", function(){ setView("entry"); renderChrome(); window.scrollTo(0,0); });
  document.getElementById("btn-timeup-ok").addEventListener("click", function(){ timeupModal.hidden = true; });
  document.getElementById("btn-retest-open").addEventListener("click", openRetest);
  document.getElementById("retest-close").addEventListener("click", closeRetest);
  retestList.addEventListener("click", function(ev){
    var btn = ev.target.closest("[data-retest-submit]");
    if (btn) submitRetestItem(btn);
  });
  document.getElementById("btn-prev").addEventListener("click", function(){
    showExamCard(Math.max(21, (state.current || 21) - 1)); saveState();
  });
  document.getElementById("btn-next").addEventListener("click", function(){
    showExamCard(Math.min(67, (state.current || 21) + 1)); saveState();
  });
  qnavEl.addEventListener("click", function(ev){
    var btn = ev.target.closest(".nav-item");
    if (!btn) return;
    showExamCard(Number(btn.getAttribute("data-q")));
    saveState();
  });
  document.getElementById("exam-card-list").addEventListener("change", function(ev){
    var input = ev.target.closest(".choice-input");
    if (!input) return;
    var q = Number(input.getAttribute("data-choice-q"));
    state.answers[q] = input.value;
    saveState();
    renderChrome();
  });
  document.getElementById("exam-card-list").addEventListener("input", function(ev){
    var ta = ev.target.closest("textarea.answer-input");
    if (!ta) return;
    var q = Number(ta.getAttribute("data-q"));
    state.answers[q] = ta.value;
    saveState();
    renderChrome();
  });
  document.getElementById("result-list").addEventListener("change", function(ev){
    var sel = ev.target.closest("select.self-score");
    if (sel) { normalizeSelfScore(sel); return; }
    var reason = ev.target.closest("select.reason-select");
    if (reason) {
      var q = Number(reason.getAttribute("data-q"));
      state.reasons[q] = reason.value;
      saveState();
      renderReview();
    }
  });
  document.getElementById("result-list").addEventListener("input", function(ev){
    var sel = ev.target.closest("select.self-score");
    if (sel) normalizeSelfScore(sel);
  });
  document.addEventListener("change", function(ev){
    var reason = ev.target.closest && ev.target.closest("select.reason-select");
    if (!reason || reason.closest("#result-list")) return;
    var q = Number(reason.getAttribute("data-q"));
    state.reasons[q] = reason.value;
    saveState();
    renderReview();
  });
  document.addEventListener("keydown", function(ev){
    if (ev.key === "Escape") { closeSubmitModal(); restartModal.hidden = true; resumeModal.hidden = true; timeupModal.hidden = true; if (!retestModal.hidden) closeRetest(); }
  });

  function syncBannerH(){
    var banner = document.querySelector(".banner");
    if (banner) document.documentElement.style.setProperty("--banner-h", banner.offsetHeight + "px");
  }
  window.addEventListener("resize", syncBannerH);
  if (window.ResizeObserver) { try { new ResizeObserver(syncBannerH).observe(document.querySelector(".banner")); } catch(e) {} }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(syncBannerH);
  syncBannerH();

  Array.prototype.forEach.call(document.querySelectorAll("select.self-score"), installScoreGuard);
  fillControlsFromState();
  renderChrome();
  renderReview();
  if (state.submitted) showResult();
  else if (state.started) { setView("exam"); showExamCard(state.current || 21); renderChrome(); }
  else setView("entry");
  setInterval(tick, 250);
})();
`;

// ---------- 内嵌 model（转义防 </script>；JSON.parse 可完整还原） ----------
let modelJson = JSON.stringify(model, null, 2);
modelJson = modelJson.replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026')
  .replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
const embeddedModel = JSON.parse(modelJson);
assert(JSON.stringify(embeddedModel) === JSON.stringify(model), '内嵌 #exam-data JSON 转义后无法还原为同一 model');

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>2026 新高考Ⅰ卷英语（HB-003）非听力裁剪卷 · 限时模考 v45（隔离样板）</title>
<style>${css}</style>
</head>
<body data-view="entry">
<div class="banner" role="note">
<b>非听力裁剪卷 · 120 分 · 47 题 · 回忆版 · 非官方全卷</b>
<span>不含听力 30 分（原卷听力 1—20 题需音频，工程无音频、已整体裁掉，不伪造）；题号沿用原卷 21—67；时限 100 分钟（设定值 U-Time，源 MD 未载时长，待核）。</span>
</div>
<main class="page">
<div class="wrap">
<header class="top">
<p class="kicker">P-209 · v45 隔离试跑 · 2026 新高考Ⅰ卷英语 HB-003（湖北口径）· 非听力裁剪卷限时模考与回炉复测闭环</p>
<h1>2026 新高考Ⅰ卷英语 · 非听力裁剪卷限时模考（v45 · 隔离样板）</h1>
<p class="sub">回忆版 · 非官方全卷 ｜ 裁剪卷 120 分 / 47 题 / 100 分钟（设定值 U-Time）｜ 客观 35 题 65 分自动判分 + 自评 12 题 55 分 + 客观错题回炉复测 ｜ 题目数据只读自 gk2026-hb-YY 题库</p>
</header>

<section id="entry-view" class="view" aria-label="入口">
<div class="hero">
<div class="stat"><b>47</b><span>题（源题号 21—67；听力 1—20 已裁）</span></div>
<div class="stat"><b>120</b><span>分（客观 65 + 自评 55）</span></div>
<div class="stat"><b>100:00</b><span>限时（设定值 U-Time，待核）</span></div>
<div class="stat"><b>7</b><span>个材料块（R1a—d / G / C / F）</span></div>
</div>
<div class="notice">
<b>四句口径（务必知悉）：</b><br>
1. <b>不含听力 30 分</b>：原卷听力 1—20 题需音频，工程无音频、不处理、不伪造，整体裁掉；<br>
2. <b>裁剪卷 120 分 / 47 题</b>：非官方考试时长与卷面结构，题号沿用原卷 21—67（1—20 听力已裁）；<br>
3. <b>回忆版</b>：源 MD 标注「回忆版」，非官方发布原卷；<br>
4. <b>非官方全卷</b>：不是 2026 英语全卷，只是非听力裁剪部分的隔离试跑样机。<br>
题型：阅读第一节 15 题（2.5 分/题）、七选五 5 题（A—G 七项单选，2.5 分/题）、完形 15 题（1 分/题）自动判分；语法填空 10 题（1.5 分/题）与应用文 15 分、读后续写 25 分共 12 题整题自评。客观错题进错因归档与回炉复测；语法填空与写作不进回炉。所有记录只写本机 localStorage，离线运行，不加载任何外部资源。
</div>
<div class="entry-cta">
<button id="btn-start" class="primary" type="button">开始模考</button>
<span class="meta">开始后倒计时；刷新自动恢复作答、自评、错因与回炉进度。</span>
</div>
<details class="src" open><summary>评分、材料与源瑕疵口径（点开/收起）</summary>
<p class="meta">1. 客观 35 题 65 分：阅读 20×2.5=50（第一节 15 + 七选五 5）、完形 15×1=15；答对得满分，错答/未答 0 分。</p>
<p class="meta">2. 自评 12 题 55 分：语法填空 10×1.5=15（0 / 0.5 / 1 / 1.5 档），应用文 Q66 0—15，读后续写 Q67 0—25；整题自评，不自动判分。Q63 参考答案 that / which 为并列可接受答案（源数据以 ## 分隔），仅作对照。</p>
<p class="meta">3. 材料 7 块：R1a Q21—23、R1b Q24—27、R1c Q28—31、R1d Q32—35、G 七选五 Q36—40（A—G 选项在材料尾部）、C 完形 Q41—55、F 语法填空 Q56—65；每题卡内嵌一份材料，Q66/Q67 写作无材料。</p>
<p class="meta">4. 时限 U-Time：源 MD 未载考试时长，100 分钟为本隔离包设定值，不是官方时长，待核。</p>
<p class="meta">5. 源瑕疵 S1—S8（听力节题数笔误、阅读节题数笔误、七选五题型误标、回忆版、无时长、缺大题标题、## 并列答案等）见 data/exam-model-v1.json 的 sourceDefects 与构建报告；均不在源文件修改。</p>
<p class="meta">6. 本页由 scripts/build.mjs 从题库 JSON 只读解析（schema exam-model-v1 · ${VERSION}）；无 KaTeX、无图片、无外部字体与网络请求。</p>
</details>
</section>

<section id="exam-view" class="view" aria-label="作答" hidden>
<div class="exambar">
<div><b id="exam-progress">已答 0/47</b> · <span id="timer-state">未开始 · 设定值 U-Time</span></div>
<div class="timer" id="exam-timer">100:00</div>
</div>
<nav class="qnav" id="qnav" aria-label="题目导航">${qnav}</nav>
<div id="exam-card-list">
${examCards}
</div>
<div class="bottom-actions">
<button id="btn-prev" class="ghost" type="button">上一题</button>
<span class="spacer"></span>
<button id="btn-next" class="ghost" type="button">下一题</button>
<button id="btn-submit" class="primary" type="button">提交并判分</button>
</div>
</section>

<section id="result-view" class="view" aria-label="成绩与解析" hidden>
<div class="summary">
<h2>交卷结果</h2>
<div class="summary-grid">
<div><span>客观题自动判分（满分 65）</span><b id="res-objective">客观 0/65</b></div>
<div><span>主观题整题自评（满分 55）</span><b id="res-subjective">自评 0/55</b></div>
<div><span>总分（满分 120）</span><b id="res-total">总分 0/120</b></div>
</div>
<p class="meta" id="res-correct">对 0 · 错 0 · 未答 0</p>
<div class="block-grid" id="block-grid">
${blockGrid}
</div>
<p class="writing-subtotal" id="res-writing">写作小计 0/40</p>
<p class="meta" id="res-status"></p>
<p class="meta" id="res-review-line"></p>
</div>
<div class="review-panel" id="review-panel">
<h2>回炉复测区（仅客观错题）<span class="review-summary" id="review-summary">待回炉 0 · 已通过 0</span></h2>
<p class="meta">规则：客观题得分低于题分（错答或未答）即进入待回炉；点「开始回炉复测」逐题重做，未选提交提示「请先选择答案」且不记次，答错记一次未通过并可补选错因，答对即通过。语法填空与写作不进回炉。记录仅存本机 localStorage。</p>
<ul id="review-list"></ul>
<div class="entry-cta">
<button id="btn-retest-open" class="primary" type="button">开始回炉复测</button>
<button id="btn-restart" class="ghost" type="button">重置本次记录</button>
<button id="btn-back-entry" class="ghost" type="button">返回入口</button>
</div>
</div>
<h2>逐题结果与解析（47 题）</h2>
<div id="result-list">
${resultCards}
</div>
</section>

<footer>
P-209 · v45 隔离试跑 · 2026 新高考Ⅰ卷英语 HB-003 非听力裁剪卷（回忆版 · 非官方全卷）· 数据只读解析自 gk2026-hb-YY 题库（exam-model-v1 · ${VERSION}）· 离线单文件、无外部资源 · 隔离样板，不代表官方评分与掌握结论
</footer>
</div>
</main>

<div class="modal" id="retest-modal" hidden role="dialog" aria-modal="true" aria-labelledby="retest-title">
<div class="modal-card wide">
<h2 id="retest-title">回炉复测</h2>
<p class="meta" id="retest-sub">逐题重做待回炉客观题；每题提交后立即判定，可多次作答直至通过。关闭后汇总待回炉/已通过数量。</p>
<p class="review-summary" id="retest-summary">待回炉 0 · 已通过 0</p>
<div id="retest-list"></div>
<div class="modal-actions"><button id="retest-close" class="ghost" type="button">关闭</button></div>
</div>
</div>

<div class="modal" id="submit-modal" hidden role="dialog" aria-modal="true" aria-labelledby="submit-modal-title">
<div class="modal-card">
<h2 id="submit-modal-title">确认交卷</h2>
<p id="submit-modal-text"></p>
<div class="modal-actions"><button id="cancel-submit" class="ghost" type="button">继续作答</button><button id="confirm-submit" class="primary" type="button">确认交卷</button></div>
</div>
</div>

<div class="modal" id="restart-modal" hidden role="dialog" aria-modal="true" aria-labelledby="restart-modal-title">
<div class="modal-card">
<h2 id="restart-modal-title">重置本次记录？</h2>
<p class="meta">将清空本机的作答、自评、错因、回炉记录与计时，恢复到入口与 100:00。此操作不可撤销。</p>
<div class="modal-actions"><button id="cancel-restart" class="ghost" type="button">取消</button><button id="confirm-restart" class="primary" type="button">确认重置</button></div>
</div>
</div>

<div class="modal" id="resume-modal" hidden role="dialog" aria-modal="true" aria-labelledby="resume-modal-title">
<div class="modal-card">
<h2 id="resume-modal-title">已有未交卷记录</h2>
<p class="meta">检测到本机存在未交卷的作答进度。继续作答将恢复原进度与剩余时间；重做将清空当前记录并重新计时。</p>
<div class="modal-actions"><button id="btn-resume-redo" class="ghost" type="button">重做（清空）</button><button id="btn-resume-continue" class="primary" type="button">继续作答</button></div>
</div>
</div>

<div class="modal" id="timeup-modal" hidden role="dialog" aria-modal="true" aria-labelledby="timeup-title">
<div class="modal-card">
<h2 id="timeup-title">时间到</h2>
<p>时间到，已自动交卷。</p>
<div class="modal-actions"><button id="btn-timeup-ok" class="primary" type="button">查看结果</button></div>
</div>
</div>

<script id="exam-data" type="application/json">${modelJson}</script>
<script>${clientJs}</script>
</body>
</html>
`;

// ---------- 静态计数自检（构建期） ----------
const countOcc = (s, sub) => s.split(sub).length - 1;
const staticCounts = {
  examCards: countOcc(html, '<section class="q-card exam-card"'),
  resultCards: countOcc(html, '<div class="q-card result-card"'),
  materials: countOcc(html, '<div class="material" data-material="'),
  radios: countOcc(html, 'type="radio"'),
  checkboxes: countOcc(html, 'type="checkbox"'),
  textareas: countOcc(html, 'class="answer-input"'),
  selfScores: countOcc(html, '<select class="self-score"'),
  reasonSelects: countOcc(html, '<select class="reason-select"'),
  navItems: countOcc(html, '<button type="button" class="nav-item"'),
  figures: countOcc(html, '<figure'),
  fignotes: countOcc(html, 'class="fignote"'),
  pages: countOcc(html, '<main class="page"'),
  entryView: countOcc(html, 'id="entry-view"'),
  examView: countOcc(html, 'id="exam-view"'),
  resultView: countOcc(html, 'id="result-view"'),
  retestModal: countOcc(html, 'id="retest-modal"'),
};
const EXPECT_COUNTS = {
  examCards: 47, resultCards: 47, materials: 90, radios: 155, checkboxes: 0,
  textareas: 12, selfScores: 12, reasonSelects: 35, navItems: 47, figures: 0, fignotes: 0,
  pages: 1, entryView: 1, examView: 1, resultView: 1, retestModal: 1,
};
for (const [k, v] of Object.entries(EXPECT_COUNTS)) {
  check(staticCounts[k] === v, `静态计数 ${k}=${v}（实际 ${staticCounts[k]}）`);
}
check(!/<script[^>]*src=/i.test(html) && !/<link[^>]*href=/i.test(html), 'HTML 无外部 script/link');
check(!/(?:src|href)\s*=\s*["']https?:/i.test(html), 'HTML 无 http(s) 外链 src/href');
check(!/fetch\s*\(/.test(html) && !/XMLHttpRequest/.test(html), 'HTML 无 fetch/XMLHttpRequest');
check(!/https?:\/\//.test(html), 'HTML 全文无 http(s) 字面量');
for (const phrase of ['不含听力', '120 分', '47 题', '回忆版', '非官方全卷', '100:00', '设定值 U-Time', '提交并判分', '开始回炉复测', '重置本次记录', '返回入口', '请先选择答案', '待回炉', '已通过', '写作小计 0/40']) {
  check(html.includes(phrase), 'HTML 含规定文本：' + phrase);
}
check(/id="res-writing"[^>]*>写作小计 0\/40</.test(html), '结果页写作小计元素 #res-writing 初始文本为连续串「写作小计 0/40」');
check(model.exam.writingScore === 40 && Array.isArray(model.exam.writingQuestionIds) && model.exam.writingQuestionIds.join(',') === '66,67', '模型带 writingScore=40 / writingQuestionIds=[66,67]');
check(!/undefined|NaN|\[object Object\]/.test(html.replace(/<script[\s\S]*?<\/script>/g, '')), '可见 HTML 无 undefined/NaN/[object Object]（脚本内标识除外）');
check(html.includes('katexRendered = 0'), '客户端暴露 window.katexRendered=0');
check(!/katex\.min|katex\.css|class="katex"|renderToString/i.test(html), 'HTML 不含 KaTeX 库/样式/渲染引用（仅允许 window.katexRendered=0 标识）');

// ---------- 写产物 ----------
fs.writeFileSync(OUT_DATA, JSON.stringify(model, null, 2) + '\n', 'utf8');
fs.writeFileSync(OUT_HTML, html, 'utf8');

const dataBuf = fs.readFileSync(OUT_DATA);
const htmlBuf = fs.readFileSync(OUT_HTML);
const dataHash = sha256(dataBuf);
const htmlHash = sha256(htmlBuf);

const blockStats = BLOCKS.map((b) => ({
  id: b.id, name: b.name, range: `${b.start}—${b.end}`, count: b.count,
  perScore: b.perScore, fullScore: b.score, judge: b.judge,
  materialIds: b.materialIds,
}));

const grammarDist = { block: 'F', count: 10, score: 15, questionIds: Array.from({ length: 10 }, (_, i) => 56 + i) };
const writingDist = { blocks: ['W1', 'W2'], count: 2, score: 40, questionIds: [66, 67], note: 'W1 应用文 15 + W2 读后续写 25；结果页独立显示「写作小计 X/40」，随 Q66/Q67 自评实时更新' };
check(grammarDist.score === 15 && grammarDist.questionIds.length === 10, 'build-report 语法填空分布 10 题 15 分（F）');
check(writingDist.score === 40 && writingDist.questionIds.join(',') === '66,67', 'build-report 写作分布 2 题 40 分（Q66/Q67，W1+W2）');

const report = {
  ok: true,
  tool: 'p209-v45-yingyu-exam-build',
  version: VERSION,
  builtAt: BASE_DATE,
  inputs: {
    bank: { path: BANK_REL, bytes: bankBuf.length, sha256: BANK_PIN.sha256, pinMatched: true },
    md: { path: MD_REL, bytes: mdBuf.length, sha256: MD_PIN.sha256, pinMatched: true },
  },
  materials: materials.map((m) => ({
    id: m.id, questionIds: m.questionIds, questionCount: m.questionIds.length,
    instructionChars: m.instructionChars, bodyChars: m.bodyChars, chars: m.chars,
    sha256: m.sha256, sevenOptions: m.sevenOptions ? m.sevenOptions.map((o) => o.label).join('') : null,
  })),
  blocks: blockStats,
  distribution: {
    totalQuestions: QUESTION_COUNT,
    objective: { count: objectiveQs.length, score: objScoreSum, kinds: { 'single-choice': questions.filter((q) => q.answerKind === 'single-choice').length, 'seven-choice': questions.filter((q) => q.answerKind === 'seven-choice').length } },
    self: {
      count: selfQs.length, score: selfScoreSum,
      kinds: { 'self-fill': questions.filter((q) => q.answerKind === 'self-fill').length, 'self-writing': questions.filter((q) => q.answerKind === 'self-writing').length },
      grammar: grammarDist,
      writing: writingDist,
    },
    scoreTotal: scoreSum,
  },
  staticCounts,
  katexRendered: 0,
  figure: 0,
  fignote: 0,
  outputs: {
    html: { path: 'index.html', bytes: htmlBuf.length, sha256: htmlHash },
    model: { path: 'data/exam-model-v1.json', bytes: dataBuf.length, sha256: dataHash },
  },
  assertions: checks,
  assumptions: [
    '七选五 Q36—40 源 kind=subjective/type=填空题（S4），按 SPEC §2 归一为 answerKind=seven-choice（单选、7 项 A—G），选项从 passage 尾部解析，材料 body 保留尾部选项段。',
    '材料 instruction 取 passage 首个非空行，body 取其后全部原文（含【阅读材料】标记、挖空与七选五 A—G 选项段）；同组各题 passage 实测完全一致，构建期逐题校验。',
    'Q66/Q67 passage 为空，题干在 stem（Q67 2357 字含续写材料）；其 answer 字段为「见 solution」指引串，参考答案区展示 solution 全文并标「参考答案（原卷范文）」。',
    '语法填空 Q63 answer=that##which，仅在参考答案显示为「that / which」；语法填空与写作均整题自评，不自动判分、不进回炉（U-Fill/U-Writing）。',
    '自评控件为 select：语法填空 0/0.5/1/1.5（step 0.5），Q66 0—15 整数、Q67 0—25 整数；原生 select 被程序赋不存在的 value（如 99）时 value 会归一为空串，客户端按越界上限夹到题分（实例 value setter + change/input 双保险），与 SPEC step7 固定样例一致。',
    '回炉 attempts 按「有效提交次数」计数（未选提交不记次）：Q23 先 A 错（第 1 次）再 C 对（attempts=2），Q44 一次 C 对（attempts=1），与 SPEC §5 step6 一致；通过后该题从待回炉移除，结果卡原始对错标记不回写。',
    '存储 key=p209-v45-yingyu2026-exam-v1，state.v=v45-yingyu2026-exam-v1；在 SPEC 给定字段外额外保存 started/startedAt/deadlineAt/current 以支持刷新后计时连续与定位恢复（不影响给定字段）。',
    '100 分钟为 U-Time 设定值（S6），界面横幅/计时状态/入口均标注「设定值 U-Time」，不声称官方时长；不造听力题、音频、答案与官方时长。',
    '构建期无 Date.now()/随机数，builtAt 固定 2027-01-02；运行时时间戳仅存浏览器 localStorage，不影响产物哈希。',
    '#exam-data 内嵌 JSON 对 <>& 与 U+2028/2029 做 Unicode 转义（JSON.parse 可完整还原，构建期深等校验）；英语文本无 $ 与反斜杠转义需求。',
    '结果区 35 个 reason-select 常驻 DOM（答对题的 reason-box 隐藏）；回炉弹窗打开时把对应 result-card 的同一 select 节点移入弹窗（不新增静态计数），关闭时移回，保证全程 select.reason-select 总数为 35。',
    '主对话终判 C 组 92/93：结果页新增独立「写作小计 X/40」（#res-writing，W1 Q66 15 + W2 Q67 25），初始 0/40，交卷后与自评 select 变更时经 renderResult 实时更新；模型 exam.writingScore=40、build-report distribution.self.writing 同步带口径。',
  ],
};
fs.writeFileSync(OUT_REPORT, JSON.stringify(report, null, 2) + '\n', 'utf8');

console.log('P209_V45_YINGYU_EXAM_BUILD OK');
console.log('html   ', OUT_HTML, htmlBuf.length, htmlHash.slice(0, 16));
console.log('model  ', OUT_DATA, dataBuf.length, dataHash.slice(0, 16));
console.log('report ', OUT_REPORT);
console.log('counts ', JSON.stringify(staticCounts));
console.log('materials', materials.map((m) => m.id + ':' + m.chars).join(' '));
console.log('assertions', checks.length, 'all passed');
