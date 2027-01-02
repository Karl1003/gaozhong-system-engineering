import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const REPO = path.resolve(HERE, '../../../../../../../..');
const SRC_BANK = path.join(REPO, '学业工作台/content/quiz/banks/gk2026-hb-YW.json');
const SRC_BANK_REL = '学业工作台/content/quiz/banks/gk2026-hb-YW.json';
const SRC_MD = path.join(REPO, '数据收集/题库与真题/真题Markdown库-2026-12-20/papers/HB/HB-002_2026年全国1卷语文高考真题含详解.md');
const SRC_MD_REL = '数据收集/题库与真题/真题Markdown库-2026-12-20/papers/HB/HB-002_2026年全国1卷语文高考真题含详解.md';
const OUT_DATA = path.join(ROOT, 'data/exam-model-v1.json');
const OUT_HTML = path.join(ROOT, 'index.html');
const OUT_REPORT = path.join(ROOT, 'reports/build-report.json');
const BASE_DATE = '2027-01-01';
const VERSION = 'v42-yuwen2026-exam-v1-q10align-candidate';
const STORAGE_KEY = 'p209-v42-yuwen2026-exam-v1-q10align-candidate';
const Q10_ALIGNMENT = {
  status: 'candidate-aligned-to-formal-v2-split-multi-exact',
  ruling: '用户 2027-01-02 裁定：v42 语文 Q10 口径统一以正式 v2-split 的 multi-exact 为准——答案 B、E、H 集合全等自动判分；语文客观 10 题 30 分、非选择 12 题 120 分。v42 隔离样板未对齐，不作为正式化依据，仅候选对齐；进入正式化评审时改齐题库/内容源。',
  formalRef: 'prototype/v2-split/源码/应试/判分.mjs normalizeLetters L13-17、gradeOne multi-exact L51-63、gradeAll 客观/主观聚合 L100-150；源码/应试/数据.mjs validateChinesePack objective10 L671、subjective12 L672、score150 L670、duanjuSemantics L679；验收-应试模块.mjs L273/L363/L367/L369/L370',
  sourceDefect: 'D2：题库 gk2026-hb-YW.json Q10 被误标 kind=subjective（A—H 标号内嵌题干，answer=B E H）；只读题库 pin 不改，候选在构建层归一化。'
};
const BANK_PIN = { bytes: 131043, sha256: 'd6698b3402a06a240904d13689564c65d74ad8617a078245e6ebd7a1179e8e65' };
const MD_PIN = { bytes: 57810, sha256: 'd739064f76107684410e2b5840503279131dd4a90336f2019e5eac9846a42442' };
const EXPECT = {
  answerKey: 'C,D,A,D,C,A,D,D,B',
  scores: [3, 3, 3, 4, 6, 3, 3, 6, 8, 3, 3, 3, 8, 3, 3, 6, 6, 4, 3, 4, 5, 60],
  kinds: ['choice', 'choice', 'choice', 'subjective', 'subjective', 'choice', 'choice', 'subjective', 'subjective', 'subjective', 'choice', 'choice', 'subjective', 'subjective', 'choice', 'subjective', 'fill', 'subjective', 'choice', 'subjective', 'subjective', 'subjective'],
  passageGroups: [[1, 2, 3, 4, 5], [6, 7, 8, 9], [10, 11, 12, 13, 14], [15, 16, 17], [18, 19, 20, 21]],
  passageChars: [1956, 2377, 801, 94, 768],
  sectionTitles: ['信息类文本阅读', '文学类文本阅读', '文言文阅读', '古代诗歌阅读', '名篇名句默写', '语言文字运用', '写作'],
  durationMinutes: 150,
  totalScore: 150,
  objectiveScore: 27,
  subjectiveScore: 123,
};

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };

fs.mkdirSync(path.join(ROOT, 'data'), { recursive: true });
fs.mkdirSync(path.join(ROOT, 'reports'), { recursive: true });

assert(fs.existsSync(SRC_BANK), '找不到语文题库 JSON：' + SRC_BANK);
const bankBuf = fs.readFileSync(SRC_BANK);
assert(bankBuf.length === BANK_PIN.bytes && sha256(bankBuf) === BANK_PIN.sha256, 'gk2026-hb-YW.json pin mismatch');
assert(fs.existsSync(SRC_MD), '找不到 HB-002 源 MD：' + SRC_MD);
const mdBuf = fs.readFileSync(SRC_MD);
assert(mdBuf.length === MD_PIN.bytes && sha256(mdBuf) === MD_PIN.sha256, 'HB-002 源 MD pin mismatch');

const bank = JSON.parse(bankBuf.toString('utf8'));
assert(bank.schema === 'quiz-bank/v1' && bank.source === 'gk2026-hb' && bank.subject === 'YW' && bank.count === 22 && bank.items.length === 22, '题库 schema/count 不符');
const items = bank.items.slice().sort((a, b) => a.n - b.n);
assert(items.every((q, i) => q.n === i + 1), '题库题号应连续 1—22');
assert(items.every((q) => q.source === 'gk2026-hb' && q.subject === 'YW' && q.id === 'GK2026-YW-' + String(q.n).padStart(2, '0')), '题库 id/source 不符');

const parseScore = (s) => {
  const m = String(s).match(/^(\d+)\s*分$/);
  assert(!!m, '分值字段无法解析：' + s);
  return Number(m[1]);
};
const stripNo = (s) => String(s).trim().replace(/^\d{1,2}[.．、]\s*/, '');
const paras = (s) => String(s).replace(/\r/g, '').split(/\n+/).map((t) => t.trim()).filter(Boolean).map((text) => ({ type: 'text', text }));

const scores = items.map((q) => parseScore(q.score));
assert(JSON.stringify(scores) === JSON.stringify(EXPECT.scores), `分值序列不符：${scores.join(',')}`);
assert(items.every((q, i) => q.kind === EXPECT.kinds[i]), 'kind 序列不符');

const questions = items.map((q) => {
  const isChoice = q.kind === 'choice';
  const n = q.n;
  const stemText = stripNo(q.stem);
  assert(stemText.length > 0, `Q${n} 题干为空`);
  const base = {
    question: n,
    kind: q.kind,
    type: q.kind === 'fill' ? '默写题' : q.type,
    answerKind: isChoice ? 'single-choice' : 'reference-answer',
    score: scores[n - 1],
    knowledge: q.knowledge,
    page: q.page,
    stemBlocks: paras(stemText),
    subQuestions: [],
  };
  if (isChoice) {
    assert(Array.isArray(q.options) && q.options.length === 4 && q.options.map((o) => o.key).join('') === 'ABCD', `Q${n} 选项应恰为 A—D`);
    assert(q.options.every((o) => String(o.text).trim().length > 0), `Q${n} 选项文本为空`);
    assert(/^[ABCD]$/.test(String(q.answer)) && String(q.answer) === q.answer.trim(), `Q${n} 答案应为一个字母：${q.answer}`);
    assert(String(q.solution).trim().length > 0, `Q${n} 缺解析`);
    assert(String(q.solution).includes('【答案】' + q.answer), `Q${n} 解析中的【答案】与 answer 字段不一致`);
    return {
      ...base,
      answer: q.answer,
      options: { kind: 'inline-options', items: q.options.map((o) => ({ label: o.key, blocks: [{ type: 'text', text: String(o.text).trim() }] })) },
      answerBlocks: [],
      analysisBlocks: paras(q.solution),
    };
  }
  assert(String(q.answer).trim().length > 0, `Q${n} 缺参考答案`);
  assert(String(q.solution).trim().length > 0, `Q${n} 缺解析`);
  assert(!q.options, `Q${n} 非选择题不应带 options`);
  return {
    ...base,
    answer: null,
    options: null,
    answerBlocks: paras(q.answer),
    analysisBlocks: paras(q.solution),
  };
});

const answerKey = questions.filter((q) => q.answerKind === 'single-choice').map((q) => q.answer).join(',');
assert(answerKey === EXPECT.answerKey, `答案序列不符：${answerKey}`);
// 原始题库口径留痕：9 单选 27 + 13 主观 123（Q10 被误标 subjective，即源瑕疵 D2）
const rawObjectiveScore = questions.filter((q) => q.answerKind === 'single-choice').reduce((a, q) => a + q.score, 0);
const rawSubjectiveScore = questions.filter((q) => q.answerKind === 'reference-answer').reduce((a, q) => a + q.score, 0);
assert(rawObjectiveScore === EXPECT.objectiveScore && rawSubjectiveScore === EXPECT.subjectiveScore, `原始题库分值口径不符：${rawObjectiveScore}/${rawSubjectiveScore}`);

// ===== 候选对齐（仅本候选构建层；只读题库不改、pin 不变）：Q10 断句题 subjective → multi-exact =====
const q10 = questions.find((q) => q.question === 10);
const q10Raw = items.find((q) => q.n === 10);
assert(q10 && q10Raw.kind === 'subjective' && /B\s*E\s*H/.test(String(q10Raw.answer)), 'Q10 源证据（kind=subjective, answer=B E H）不符');
assert(String(q10Raw.stem).includes('小人A实不才') && String(q10Raw.stem).includes('H岂唯'), 'Q10 题干内 A—H 断句标号证据缺失');
const Q10_ACCEPTED = ['B', 'E', 'H'];
q10.kind = 'duanju';
q10.type = '断句题';
q10.answerKind = 'multi-exact';
q10.scoringMode = 'multi-exact';
q10.answer = 'BEH';
q10.acceptedLetters = Q10_ACCEPTED;
q10.answerText = 'B、E、H（三处）';
q10.options = {
  kind: 'inline-letter-options',
  items: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map((k) => ({ label: k, blocks: [{ type: 'text', text: `题干字母 ${k} 标注的断句位置` }] })),
};
q10.candidateAlignment = { ...Q10_ALIGNMENT, sourceKind: q10Raw.kind, sourceAnswerRaw: q10Raw.answer, alignedAt: BASE_DATE };
const multiAnswerKey = questions.filter((q) => q.answerKind === 'multi-exact').map((q) => q.acceptedLetters.join('')).join(',');
assert(multiAnswerKey === 'BEH', `Q10 multi-exact 答案不符：${multiAnswerKey}`);

const OBJECTIVE_KINDS = ['single-choice', 'multi-exact'];
const objectiveScore = questions.filter((q) => OBJECTIVE_KINDS.includes(q.answerKind)).reduce((a, q) => a + q.score, 0);
const subjectiveScore = questions.filter((q) => q.answerKind === 'reference-answer').reduce((a, q) => a + q.score, 0);
const totalScore = objectiveScore + subjectiveScore;
const objectiveCount = questions.filter((q) => OBJECTIVE_KINDS.includes(q.answerKind)).length;
const subjectiveCount = questions.filter((q) => q.answerKind === 'reference-answer').length;
assert(objectiveScore === 30 && subjectiveScore === 120 && totalScore === 150 && objectiveCount === 10 && subjectiveCount === 12, `候选对齐分值口径不符：${objectiveScore}/${subjectiveScore}/${totalScore} counts=${objectiveCount}/${subjectiveCount}`);

// 阅读材料：同组题共用同一 passage，按首次出现顺序去重编号 m1..m5
const passages = [];
const passageByText = new Map();
for (const it of items) {
  const raw = String(it.passage || '').replace(/\r/g, '').trim();
  if (!raw) { questions[it.n - 1].passageId = null; continue; }
  let rec = passageByText.get(raw);
  if (!rec) {
    rec = { id: 'm' + (passages.length + 1), questionIds: [], chars: raw.length, blocks: paras(raw) };
    passageByText.set(raw, rec);
    passages.push(rec);
  }
  rec.questionIds.push(it.n);
  questions[it.n - 1].passageId = rec.id;
}
assert(passages.length === EXPECT.passageGroups.length, `材料组数应为 ${EXPECT.passageGroups.length}，实际 ${passages.length}`);
assert(passages.every((p, i) => JSON.stringify(p.questionIds) === JSON.stringify(EXPECT.passageGroups[i]) && p.chars === EXPECT.passageChars[i]), '材料分组/字数与预期不符：' + passages.map((p) => p.questionIds.join('-') + ':' + p.chars).join(' | '));
assert(questions[21].passageId === null, 'Q22 作文不应挂阅读材料');

// 分区：按 knowledge 前缀归并（同名前缀一节）
const sections = [];
for (const q of questions) {
  const title = String(q.knowledge).split('（')[0].trim();
  let sec = sections[sections.length - 1];
  if (!sec || sec.title !== title) { sec = { id: 's' + (sections.length + 1), title, questionIds: [] }; sections.push(sec); }
  sec.questionIds.push(q.question);
  q.sectionId = sec.id;
}
assert(sections.length === EXPECT.sectionTitles.length && sections.every((s, i) => s.title === EXPECT.sectionTitles[i]), '分区标题不符：' + sections.map((s) => s.title).join(' / '));
assert(sections.every((s) => s.questionIds.join(',') === sections[sections.indexOf(s)].questionIds.join(',')), '分区题号异常');

const exam = {
  id: 'HB-002-2026-yuwen',
  title: '2026 湖北语文 HB-002 · 限时模考 + 回炉复测',
  storageKey: STORAGE_KEY,
  durationMinutes: EXPECT.durationMinutes,
  durationMs: EXPECT.durationMinutes * 60 * 1000,
  totalScore,
  objectiveScore,
  subjectiveScore,
  objectiveCount,
  subjectiveCount,
  scoreNote: '候选对齐正式 v2-split multi-exact：客观题 10 题共 30 分（9 道单选 ×3=27 分 + Q10 断句多选 B/E/H 集合全等 3 分；少选/多选/错选/未答均 0 分）自动判分；非选择题 12 题共 120 分（简答/默写 11 题 60 分 + 作文 60 分）只做整题自评，逐题分值取自源文每题标分，不自动给分、不代表官方评分细则。',
  review: {
    rule: 'R2_RELEARN',
    label: '本地回炉复测',
    dueOffsetHours: 24,
    storage: 'localStorage-only',
    scope: 'objective-auto-only',
    retestKinds: ['single-choice', 'multi-exact'],
    note: '错题/未答的客观题（9 单选 + Q10 断句多选）可重做原题并记录每次选择与通过状态；简答题、默写题、作文只自评不进复测；只记本地，不写 P-204，不等于官方掌握。',
  },
  answerKey,
  multiAnswerKey,
  q10Alignment: Q10_ALIGNMENT,
};

const paper = {
  id: 'HB-002',
  subject: '语文',
  year: 2026,
  region: '湖北',
  sourceTitle: String(bank.sourceTitle),
  questionCount: 22,
  choiceCount: exam.objectiveCount,
  freeCount: exam.subjectiveCount,
  totalScore,
  scoreBreakdown: '候选对齐 v2-split：客观题 10 题共 30 分（9 单选 ×3=27；Q10 断句多选 B/E/H 集合全等 3 分，自动判分）；非选择题 12 题共 120 分（Q4 4 / Q5 6 / Q8 6 / Q9 8 / Q13 8 / Q14 3 / Q16 6 / Q17 6 / Q18 4 / Q20 4 / Q21 5 / Q22 作文 60），整题自评。原始题库口径为 9 单选 27 + 13 主观 123（Q10 误标 subjective，D2），本候选仅在构建层归一化。',
  durationMinutes: EXPECT.durationMinutes,
  durationNote: 'HB-002 源文 L31 原句「本试卷共10页,22小题,满分150分。考试用时150分钟。」；题库 JSON 无时长字段',
  passageCount: passages.length,
  sectionCount: sections.length,
};

const model = {
  schema: 'p209/exam-model/v1',
  version: VERSION,
  builtAt: BASE_DATE,
  exam,
  paper,
  sections,
  passages,
  source: {
    bankPath: SRC_BANK_REL,
    bankBytes: bankBuf.length,
    bankSha256: BANK_PIN.sha256,
    mdPath: SRC_MD_REL,
    mdBytes: mdBuf.length,
    mdSha256: MD_PIN.sha256,
    quality: items[0].quality,
    sourceFile: items[0].sourceFile,
    schema: bank.schema,
  },
  questions,
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const optionLetters = ['A', 'B', 'C', 'D'];

function renderBlocks(blocks) {
  return (blocks || []).map((b) => `<p class="txt">${esc(b.text).replace(/\n/g, '<br>')}</p>`).join('\n');
}

function renderPassage(q) {
  if (!q.passageId) return '';
  const p = passages.find((x) => x.id === q.passageId);
  const first = p.questionIds[0];
  const last = p.questionIds[p.questionIds.length - 1];
  const label = first === last ? `第 ${first} 题材料` : `第 ${first}—${last} 题共用材料`;
  return `<details class="material" open><summary>${label} · ${p.chars} 字</summary>\n${renderBlocks(p.blocks)}\n</details>`;
}

function renderExamOptions(q) {
  if (q.answerKind === 'multi-exact') {
    const items = q.options.items.map((it) => `<label class="opt choice-opt"><input type="checkbox" class="multi-input" name="q${q.question}" value="${esc(it.label)}" data-multi-q="${q.question}" data-choice-q="${q.question}" data-choice-value="${esc(it.label)}"><span class="opt-body"><b>${esc(it.label)}</b> · ${esc(it.blocks.map((b) => b.text).join(''))}</span></label>`).join('\n');
    return `<div class="options multi-options"><p class="multi-hint">断句多选（multi-exact）：本题共三处断句，请勾选三个字母位置；必须与正确答案 <b>B、E、H</b> 集合完全一致才得 ${q.score} 分，少选、多选、错选或未答均为 0 分。</p>${items}</div>`;
  }
  if (!q.options) return '';
  const items = q.options.items.map((it) => `<label class="opt choice-opt"><input type="radio" class="choice-input" name="q${q.question}" value="${esc(it.label)}" data-choice-q="${q.question}" data-choice-value="${esc(it.label)}"><span class="opt-body">${renderBlocks(it.blocks)}</span></label>`).join('\n');
  return `<div class="options">${items}</div>`;
}

function answerTag(q) {
  if (q.answerKind === 'single-choice') return '单选 · 自动判分';
  if (q.answerKind === 'multi-exact') return '断句多选 B/E/H · 集合全等自动判分';
  if (q.type === '作文') return '作文 · 整题自评';
  if (q.type === '默写题') return '默写 · 整题自评';
  return '简答 · 整题自评';
}

function renderExamQuestion(q) {
  const hidden = q.question === 1 ? '' : ' hidden';
  const textarea = q.answerKind === 'reference-answer' ? `<div class="ansbox"><label class="subq-label" for="ans-q${q.question}">作答区（本页只保存你的文字答案，不自动判分）</label><textarea id="ans-q${q.question}" class="ans-text" data-text-q="${q.question}" rows="${q.type === '作文' ? 12 : 5}" aria-label="第${q.question}题作答"></textarea></div>` : '';
  return `<article class="card exam-card" id="exam-q${q.question}" data-exam-q="${q.question}"${hidden}>
<div class="qhd"><span class="no">第 ${q.question} 题</span><span class="badge">${esc(q.type)}</span><span class="pts">${q.score} 分</span><span class="src-tag">${answerTag(q)}</span></div>
${renderPassage(q)}
<div class="stem">${renderBlocks(q.stemBlocks)}</div>
${renderExamOptions(q)}
${textarea}
</article>`;
}

function renderResultQuestion(q) {
  if (q.answerKind === 'single-choice' || q.answerKind === 'multi-exact') {
    const isMulti = q.answerKind === 'multi-exact';
    const reasons = `<option value="">未选择</option><option value="concept">概念不清</option><option value="reading">审题失误</option><option value="calculation">计算失误</option><option value="memory">记忆偏差</option><option value="method">方法不当</option><option value="other">其他</option>`;
    const correctAnswerText = isMulti ? 'B、E、H（集合全等，少选/多选/错选均 0 分）' : esc(q.answer);
    const kindTag = isMulti ? '<span class="src-tag">断句多选 · multi-exact 自动判分</span>' : '';
    return `<article class="card result-card" id="result-q${q.question}" data-result-q="${q.question}">
<div class="qhd"><span class="no">第 ${q.question} 题</span><span class="badge">${esc(q.type)}</span><span class="pts">${q.score} 分</span>${kindTag}</div>
<div class="verdict-row"><span class="verdict" data-verdict-q="${q.question}">—</span><span class="ansline">你的答案 <b data-your-q="${q.question}">—</b> · 正确答案 <b>${correctAnswerText}</b></span></div>
<div class="reason-box" data-reason-box-q="${q.question}"><label>错因归档 <select class="reason-select" data-reason-q="${q.question}">${reasons}</select></label><span class="meta">写入本地回炉清单（R2_RELEARN，未写 P-204）</span></div>
<details class="analysis" open><summary>解析</summary>${renderBlocks(q.analysisBlocks)}</details>
</article>`;
  }
  const ansNote = q.type === '作文' ? '参考答案为原卷解析口径（含命题解读、行文思路与原卷示例文），见下方解析。' : '';
  return `<article class="card result-card" id="result-q${q.question}" data-result-q="${q.question}">
<div class="qhd"><span class="no">第 ${q.question} 题</span><span class="badge">${esc(q.type)}</span><span class="pts">${q.score} 分</span><span class="src-tag">${answerTag(q)}</span></div>
<div class="self-score-box"><label>本题自评得分（0–${q.score}）：<input type="number" class="self-score" data-self-q="${q.question}" min="0" max="${q.score}" step="1" value="0"> / ${q.score}</label><span class="meta">主观题不自动判分；请对照参考答案与解析自评（整题自评，不拆小问分值）。</span></div>
<h3>参考答案</h3><div class="subsolutions"><div class="subsolution">${renderBlocks(q.answerBlocks)}${ansNote ? `<p class="meta">${esc(ansNote)}</p>` : ''}</div></div>
<h3>解析</h3><div class="subsolutions"><div class="subsolution">${renderBlocks(q.analysisBlocks)}</div></div>
</article>`;
}

const examCards = questions.map(renderExamQuestion).join('\n');
const resultCards = questions.map(renderResultQuestion).join('\n');
const qnav = questions.map((q) => `<button type="button" class="qnav-btn" data-goto="${q.question}" aria-label="跳到第${q.question}题">${q.question}</button>`).join('');
const sectionLegend = sections.map((s) => `${esc(s.title)} Q${s.questionIds[0]}—${s.questionIds[s.questionIds.length - 1]}`).join(' · ');
const sourceSummary = `2026年湖北高考（新高考 I 卷）语文 · 150 分钟 · 满分 150 分 · 7 个板块 · 5 份阅读材料`;

const css = `
:root{--bg:#07101f;--panel:#0e1a2e;--panel2:#111f36;--line:#22324e;--txt:#e8eefb;--dim:#93a7c4;--acc:#53d6ff;--ok:#5eead4;--warn:#ffd166;--bad:#ff7b8a;--radius:16px;}
*{box-sizing:border-box;}
html{scroll-behavior:smooth;}
body{margin:0;background:radial-gradient(1100px 620px at 15% -10%,#16325a 0%,var(--bg) 62%);color:var(--txt);font:16px/1.72 "Noto Sans SC","Microsoft YaHei","PingFang SC",system-ui,sans-serif;padding:20px 14px 80px;}
.wrap{max-width:1060px;margin:0 auto;}
.view[hidden],.exam-card[hidden],.modal[hidden],.reason-box[hidden]{display:none !important;}
.top{border:1px solid var(--line);background:linear-gradient(180deg,#111f38,#0b1528);border-radius:var(--radius);padding:20px 24px 16px;}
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
.notice{margin:14px 0;padding:12px 14px;border:1px dashed var(--line);border-radius:12px;color:var(--dim);font-size:13px;background:#0a1426;}
.primary,.ghost,.choice-pill,.qnav-btn,.review-done-btn{cursor:pointer;font:inherit;}
.primary{appearance:none;border:1px solid #58e0ff;background:linear-gradient(180deg,#1a6b86,#12455c);color:#fff;padding:11px 22px;border-radius:12px;font-weight:700;font-size:16px;min-height:44px;}
.primary:hover{filter:brightness(1.08);}
.ghost{appearance:none;border:1px solid var(--line);background:#0b1528;color:var(--txt);padding:9px 16px;border-radius:12px;min-height:40px;}
.ghost:hover{border-color:var(--acc);}
.primary:focus-visible,.ghost:focus-visible,.choice-pill:focus-within,.qnav-btn:focus-visible,.review-done-btn:focus-visible,.ans-text:focus-visible,.self-score:focus-visible,.reason-select:focus-visible{outline:2px solid var(--acc);outline-offset:2px;}
.entry-cta{margin:16px 0 10px;display:flex;gap:12px;flex-wrap:wrap;align-items:center;}
details.src,details.analysis{margin-top:12px;border-top:1px dashed var(--line);padding-top:8px;}
details summary{cursor:pointer;color:var(--dim);}
details.material{margin:8px 0 12px;border:1px solid var(--line);border-radius:12px;background:#08111f;padding:8px 14px 10px;}
details.material summary{color:var(--acc);font-size:13px;font-weight:700;}
.exambar{position:sticky;top:0;z-index:20;display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;border:1px solid var(--line);border-radius:14px;background:#0b1528ee;backdrop-filter:blur(8px);padding:10px 14px;margin-bottom:10px;}
.timer{font:700 20px/1.2 ui-monospace,Consolas,monospace;color:var(--warn);letter-spacing:.04em;}
.qnav{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 12px;}
.qnav-btn{width:38px;height:36px;border-radius:9px;border:1px solid var(--line);background:#0b1528;color:var(--dim);font-size:13px;}
.qnav-btn[data-current="true"]{border-color:var(--acc);color:#fff;background:#143657;}
.qnav-btn[data-answered="true"]{border-color:#2f8f89;color:var(--ok);}
.qnav-btn[data-current="true"][data-answered="true"]{background:#15505a;color:#fff;}
.card{margin-top:14px;border:1px solid var(--line);background:var(--panel);border-radius:var(--radius);padding:20px 24px 18px;}
.qhd{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;border-bottom:1px solid var(--line);padding-bottom:10px;margin-bottom:8px;}
.no{font-size:20px;font-weight:700;color:var(--acc);}
.badge{font-size:12px;border:1px solid var(--line);border-radius:999px;padding:2px 9px;color:var(--dim);}
.pts{color:var(--warn);font-size:14px;font-weight:700;}
.src-tag{margin-left:auto;color:var(--dim);font-size:12px;}
.txt{margin:8px 0;}
.options{border:1px dashed var(--line);border-radius:12px;padding:6px 14px 10px;margin:12px 0;}
.opt{display:flex;gap:10px;align-items:flex-start;padding:8px 4px;border-bottom:1px dashed #1b2942;cursor:pointer;}
.opt:last-child{border-bottom:0;}
.opt input{margin-top:6px;accent-color:#53d6ff;width:18px;height:18px;flex:none;}
.opt-body{flex:1;min-width:0;}
.opt-body .txt{margin:0 0 4px;}
.choice-opt:has(input:checked){background:#102c46;border-radius:8px;}
.multi-hint{margin:6px 2px 8px;color:var(--warn);font-size:13px;line-height:1.6;}
.multi-options input{accent-color:#ffd166;}
.ansbox{margin:14px 0 4px;border-left:3px solid var(--acc);padding-left:14px;}
.subq-label{color:var(--acc);font-weight:700;font-size:14px;margin:2px 0;display:block;}
.ans-text{width:100%;min-height:84px;resize:vertical;border:1px solid var(--line);border-radius:10px;background:#08111f;color:var(--txt);font:15px/1.6 inherit;padding:10px 12px;margin-top:6px;}
.bottom-actions{position:sticky;bottom:10px;z-index:15;display:flex;gap:10px;justify-content:space-between;align-items:center;flex-wrap:wrap;border:1px solid var(--line);border-radius:14px;background:#0b1528ee;backdrop-filter:blur(8px);padding:10px 14px;margin-top:16px;}
.bottom-actions .spacer{flex:1;}
.modal{position:fixed;inset:0;z-index:60;background:#02060db8;display:flex;align-items:center;justify-content:center;padding:18px;}
.modal[hidden]{display:none !important;}
.modal-card{max-width:520px;width:100%;border:1px solid var(--line);border-radius:16px;background:#0e1a2e;padding:20px 22px;}
.modal-card.wide{max-width:860px;max-height:90vh;overflow:auto;}
.modal-card h2{margin:0 0 8px;}
.modal-actions{display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;margin-top:16px;}
.summary{border:1px solid var(--line);border-radius:var(--radius);background:linear-gradient(180deg,#12233d,#0d182b);padding:18px 22px;}
.summary-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:12px 0;}
.summary-grid > div{border:1px solid var(--line);border-radius:12px;padding:10px 12px;background:#0a1426;}
.summary-grid span{display:block;color:var(--dim);font-size:12px;}
.summary-grid b{font-size:20px;color:var(--acc);}
#review-panel,.review-panel{margin-top:16px;border:1px solid var(--line);border-radius:var(--radius);background:#0e1a2e;padding:14px 20px;}
#review-list{margin:8px 0 0;padding-left:20px;}
#review-list li{margin:8px 0;}
.review-item{display:flex;gap:10px;align-items:center;flex-wrap:wrap;}
.r2tag{font-size:11px;color:var(--warn);border:1px solid #6b5a22;border-radius:999px;padding:1px 8px;}
.review-done{color:var(--ok);font-size:13px;}
.review-done-btn{border:1px solid var(--line);background:#0b1528;color:var(--txt);border-radius:9px;padding:5px 10px;font-size:13px;cursor:pointer;}
.review-fail{color:var(--bad);font-size:13px;}
.review-wait{color:var(--warn);font-size:13px;}
.review-summary{font-size:13px;font-weight:400;color:var(--acc);margin-left:8px;}
.retest-question{margin:12px 0;padding:12px 14px;border:1px solid var(--line);border-radius:12px;background:#08111f;}
.retest-question .stem,.retest-question .options{margin-top:0;}
.retest-feedback{margin:12px 0 0;padding:10px 12px;border-radius:10px;border:1px solid var(--line);font-size:14px;line-height:1.6;}
.retest-feedback[hidden]{display:none !important;}
.retest-feedback.pass{color:var(--ok);border-color:#246a63;background:#0b2a28;}
.retest-feedback.fail{color:var(--bad);border-color:#7a2c3b;background:#2b1119;}
.retest-feedback.warn{color:var(--warn);border-color:#6b5a22;background:#2a2410;}
.verdict-row{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin:10px 0;}
.verdict{font-weight:700;border-radius:999px;padding:2px 10px;font-size:13px;border:1px solid var(--line);}
.verdict.ok{color:var(--ok);border-color:#246a63;background:#0b2a28;}
.verdict.bad{color:var(--bad);border-color:#7a2c3b;background:#2b1119;}
.verdict.blank{color:var(--warn);border-color:#6b5a22;background:#2a2410;}
.reason-box{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin:10px 0;padding:10px 12px;border:1px dashed var(--line);border-radius:10px;background:#0b1528;}
.reason-select,.self-score{font:inherit;background:#08111f;color:var(--txt);border:1px solid var(--line);border-radius:8px;padding:5px 8px;}
.self-score{width:76px;}
.self-score-box{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin:10px 0 4px;padding:10px 12px;border:1px dashed var(--line);border-radius:10px;background:#0b1528;}
.subsolutions{border-left:2px solid #1b2942;padding-left:14px;}
.subsolution{padding:6px 0;border-bottom:1px dashed #1b2942;}
.subsolution:last-child{border-bottom:0;}
.result-card{margin-top:18px;}
footer{margin-top:24px;color:var(--dim);font-size:12px;text-align:center;line-height:1.7;}
@media (max-width:720px){body{padding:12px 8px 60px}.top,.card,.summary{padding:14px}.hero,.summary-grid{grid-template-columns:repeat(2,minmax(0,1fr))}h1{font-size:21px}.card{padding:14px 12px}.src-tag{margin-left:0;width:100%}.bottom-actions{position:sticky;bottom:6px}.qnav-btn{width:36px;height:34px}}
`;

const js = `
(function(){
  var STORAGE_KEY = "${STORAGE_KEY}";
  var STATE_VERSION = "${VERSION}";
  var DATA = JSON.parse(document.getElementById("exam-data").textContent);
  var QMAP = {};
  DATA.questions.forEach(function(q){ QMAP[q.question] = q; });
  var OBJECTIVE = DATA.questions.filter(function(q){ return q.answerKind === "single-choice" || q.answerKind === "multi-exact"; });
  var SUBJECTIVE = DATA.questions.filter(function(q){ return q.answerKind === "reference-answer"; });
  // 与正式 v2-split 源码/应试/判分.mjs normalizeLetters L13-17、gradeOne multi-exact L51-63 同口径：
  // 大写、仅留 A-Z、去重、排序；multi-exact 必须非空且集合完全相等，全对得满分，否则 0，无部分分。
  function normLetters(s){
    return String(s == null ? "" : s).toUpperCase().replace(/[^A-Z]/g, "").split("").filter(function(c, i, a){ return a.indexOf(c) === i; }).sort().join("");
  }
  function formatLetters(s){ return normLetters(s).split("").join("、"); }
  function objectiveAnswer(q){
    if (q.answerKind === "multi-exact") return normLetters((q.acceptedLetters && q.acceptedLetters.join("")) || q.answer);
    return normLetters(q.answer);
  }
  function isObjectiveCorrect(q, raw){
    var selected = normLetters(raw);
    var answer = objectiveAnswer(q);
    return Boolean(selected) && selected === answer;
  }
  function gradeObjective(q, raw){
    var selected = normLetters(raw);
    var answer = objectiveAnswer(q);
    var correct = Boolean(selected) && selected === answer;
    return { selected: selected, answer: answer, correct: correct, score: correct ? q.score : 0, verdict: !selected ? "blank" : (correct ? "correct" : "wrong") };
  }
  window.__v42Exam = { normLetters: normLetters, formatLetters: formatLetters, gradeObjective: gradeObjective, objectiveAnswer: objectiveAnswer, DATA: DATA };
  var REASONS = { concept: "概念不清", reading: "审题失误", calculation: "计算失误", memory: "记忆偏差", method: "方法不当", other: "其他" };
  var body = document.body;
  var views = { entry: document.getElementById("view-entry"), exam: document.getElementById("view-exam"), result: document.getElementById("view-result") };
  var timerEl = document.getElementById("exam-timer");
  var timerStateEl = document.getElementById("timer-state");
  var progressEl = document.getElementById("exam-progress");
  var qnavEl = document.getElementById("qnav");
  var submitModal = document.getElementById("submit-modal");
  var restartModal = document.getElementById("restart-modal");
  var retestModal = document.getElementById("retest-modal");
  var retestQuestion = document.getElementById("retest-question");
  var retestFeedback = document.getElementById("retest-feedback");
  var retestSubmit = document.getElementById("retest-submit");
  var retestActiveQ = null;

  function freshState(){
    return { version: STATE_VERSION, examId: DATA.exam.id, started: false, startedAt: null, deadlineAt: null, current: 1, choices: {}, texts: {}, submitted: false, submittedAt: null, selfScores: {}, reasons: {}, review: {} };
  }
  function loadState(){
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return freshState();
      var parsed = JSON.parse(raw);
      if (!parsed || parsed.version !== STATE_VERSION || parsed.examId !== DATA.exam.id) return freshState();
      var base = freshState();
      Object.keys(base).forEach(function(k){ if (parsed[k] === undefined) parsed[k] = base[k]; });
      if (!parsed.review || typeof parsed.review !== "object" || Array.isArray(parsed.review)) parsed.review = {};
      return parsed;
    } catch (e) { return freshState(); }
  }
  function saveState(){
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  }
  var state = loadState();

  function fmt(ms){
    var total = Math.max(0, Math.ceil(ms / 1000));
    var m = Math.floor(total / 60);
    var s = total % 60;
    return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
  }
  function remainingMs(){
    if (!state.started || !state.deadlineAt) return DATA.exam.durationMs;
    return Math.max(0, state.deadlineAt - Date.now());
  }
  function isAnswered(q){
    if (q.answerKind === "single-choice" || q.answerKind === "multi-exact") return !!state.choices[q.question];
    return String(state.texts[q.question] || "").trim() !== "";
  }
  function answeredCount(){
    return DATA.questions.filter(isAnswered).length;
  }
  function renderChrome(){
    progressEl.textContent = "已答 " + answeredCount() + "/" + DATA.questions.length;
    timerEl.textContent = state.submitted ? "已交卷" : fmt(remainingMs());
    timerStateEl.textContent = state.submitted ? "已交卷" : (state.started ? "计时中" : "未开始");
    Array.prototype.forEach.call(qnavEl.querySelectorAll(".qnav-btn"), function(btn){
      var n = Number(btn.getAttribute("data-goto"));
      var q = QMAP[n];
      btn.setAttribute("data-current", String(n === state.current));
      btn.setAttribute("data-answered", String(isAnswered(q)));
    });
  }
  function showExamCard(n){
    Array.prototype.forEach.call(document.querySelectorAll(".exam-card"), function(card){
      card.hidden = Number(card.getAttribute("data-exam-q")) !== n;
    });
    state.current = n;
    renderChrome();
  }
  function setView(name){
    Object.keys(views).forEach(function(k){ views[k].hidden = k !== name; });
    body.dataset.view = name;
  }
  function fillControlsFromState(){
    Array.prototype.forEach.call(document.querySelectorAll(".choice-input"), function(input){
      var q = Number(input.getAttribute("data-choice-q"));
      input.checked = state.choices[q] === input.value;
    });
    Array.prototype.forEach.call(document.querySelectorAll(".multi-input"), function(input){
      var q = Number(input.getAttribute("data-multi-q"));
      var cur = normLetters(state.choices[q] || "");
      input.checked = cur.indexOf(input.value) >= 0;
    });
    Array.prototype.forEach.call(document.querySelectorAll(".ans-text"), function(ta){
      var q = Number(ta.getAttribute("data-text-q"));
      ta.value = state.texts[q] ? String(state.texts[q]) : "";
    });
    Array.prototype.forEach.call(document.querySelectorAll(".self-score"), function(input){
      var q = Number(input.getAttribute("data-self-q"));
      input.value = Number(state.selfScores[q] || 0);
    });
    Array.prototype.forEach.call(document.querySelectorAll(".reason-select"), function(sel){
      var q = Number(sel.getAttribute("data-reason-q"));
      sel.value = state.reasons[q] || "";
    });
  }
  function objectiveStats(){
    var correct = 0, wrong = 0, blank = 0, score = 0;
    OBJECTIVE.forEach(function(q){
      var choice = state.choices[q.question];
      if (!choice) blank += 1;
      else if (isObjectiveCorrect(q, choice)) { correct += 1; score += q.score; }
      else wrong += 1;
    });
    return { correct: correct, wrong: wrong, blank: blank, score: score };
  }
  function subjectiveScore(){
    var sum = 0;
    SUBJECTIVE.forEach(function(q){
      var v = Number(state.selfScores[q.question] || 0);
      if (!isFinite(v) || v < 0) v = 0;
      if (v > q.score) v = q.score;
      sum += v;
    });
    return sum;
  }
  function reviewDueText(){
    var base = state.submittedAt ? new Date(state.submittedAt) : new Date();
    var due = new Date(base.getTime() + DATA.exam.review.dueOffsetHours * 60 * 60 * 1000);
    return due.getFullYear() + "-" + String(due.getMonth() + 1).padStart(2, "0") + "-" + String(due.getDate()).padStart(2, "0");
  }
  function reviewItems(){
    return OBJECTIVE.filter(function(q){ return !isObjectiveCorrect(q, state.choices[q.question]); });
  }
  function renderReview(){
    var list = document.getElementById("review-list");
    var items = reviewItems();
    var dueText = reviewDueText();
    var pending = 0, passed = 0;
    if (!items.length) {
      list.innerHTML = "<li>本次没有客观题（单选/断句多选）错题或未答题。</li>";
    } else {
      var html = "";
      items.forEach(function(q){
        var choice = state.choices[q.question];
        var kind = choice ? "错题" : "未答";
        var reason = state.reasons[q.question] ? REASONS[state.reasons[q.question]] : "未选错因";
        var rec = state.review[q.question] || { attempts: [], passed: false, passedAt: null };
        var n = rec.attempts ? rec.attempts.length : 0;
        var stateHtml;
        if (rec.passed) {
          passed += 1;
          stateHtml = '<span class="review-done">已通过 ✓ · 复测 ' + n + ' 次</span>';
        } else {
          pending += 1;
          var label = n ? "继续回炉复测" : "进入回炉复测";
          var statusTxt = n ? '<span class="review-fail">已复测 ' + n + ' 次 · 未通过</span>' : '<span class="review-wait">待回炉</span>';
          stateHtml = statusTxt + '<button type="button" class="review-done-btn" data-retest-open="' + q.question + '">' + label + '</button>';
        }
        html += '<li class="review-item" data-review-q="' + q.question + '"><b>Q' + q.question + ' ' + kind + '</b><span class="r2tag">R2_RELEARN</span><span>' + reason + ' · 原定复测 ' + dueText + '</span>' + stateHtml + '</li>';
      });
      list.innerHTML = html;
    }
    var summaryEl = document.getElementById("review-summary");
    if (summaryEl) summaryEl.textContent = "待回炉 " + pending + " · 已通过 " + passed;
    var lineEl = document.getElementById("res-review-line");
    if (lineEl) lineEl.textContent = "回炉复测：" + (items.length ? ("待回炉 " + pending + " 题 · 已通过 " + passed + " 题") : "本次无待回炉题") + "（本地隔离记录，不写 P-204，不等于官方掌握）";
  }
  function setRetestFeedback(kind, text){
    retestFeedback.hidden = false;
    retestFeedback.className = "retest-feedback " + kind;
    retestFeedback.textContent = text;
  }
  function closeRetest(){
    retestModal.hidden = true;
    retestActiveQ = null;
    retestQuestion.innerHTML = "";
    retestFeedback.hidden = true;
    retestFeedback.textContent = "";
    retestFeedback.className = "retest-feedback";
  }
  function openRetest(qNum){
    var src = document.getElementById("exam-q" + qNum);
    if (!src || !QMAP[qNum]) return;
    var rec = state.review[qNum] || { attempts: [], passed: false, passedAt: null };
    if (rec.passed) return;
    retestActiveQ = qNum;
    document.getElementById("retest-title").textContent = "回炉复测 · Q" + qNum + "（客观题 " + QMAP[qNum].score + " 分" + (QMAP[qNum].answerKind === "multi-exact" ? " · 断句多选集合全等" : " · 单选") + "）";
    var reason = state.reasons[qNum] ? REASONS[state.reasons[qNum]] : "未选错因";
    document.getElementById("retest-sub").textContent = "原定复测 " + reviewDueText() + " · 错因：" + reason + " · 隔离演练可随时重做；提交后显示正误并记录，点击「关闭」回到成绩页。";
    retestQuestion.innerHTML = "";
    var mat = src.querySelector(".material");
    if (mat) { var matClone = mat.cloneNode(true); matClone.open = true; retestQuestion.appendChild(matClone); }
    var stem = src.querySelector(".stem");
    var opts = src.querySelector(".options");
    if (stem) retestQuestion.appendChild(stem.cloneNode(true));
    if (opts) {
      var clonedOpts = opts.cloneNode(true);
      Array.prototype.forEach.call(clonedOpts.querySelectorAll("input"), function(inp){
        inp.checked = false;
        inp.name = "retest-q" + qNum;
        inp.removeAttribute("data-choice-q");
        inp.removeAttribute("data-choice-value");
        inp.removeAttribute("data-multi-q");
        inp.classList.remove("choice-input");
        inp.classList.remove("multi-input");
      });
      retestQuestion.appendChild(clonedOpts);
    }
    retestFeedback.hidden = true;
    retestFeedback.textContent = "";
    retestFeedback.className = "retest-feedback";
    retestSubmit.disabled = false;
    retestSubmit.textContent = "提交复测";
    retestModal.hidden = false;
  }
  function submitRetest(){
    if (retestActiveQ === null) return;
    var qNum = retestActiveQ;
    var obj = QMAP[qNum];
    var choice;
    if (obj.answerKind === "multi-exact") {
      var checkedBoxes = retestQuestion.querySelectorAll('input[type="checkbox"]:checked');
      if (!checkedBoxes.length) {
        setRetestFeedback("warn", "请先勾选至少一个断句位置，再提交复测。");
        return;
      }
      choice = normLetters(Array.prototype.map.call(checkedBoxes, function(i){ return i.value; }).join(""));
    } else {
      var selected = retestQuestion.querySelector('input[type="radio"]:checked');
      if (!selected) {
        setRetestFeedback("warn", "请先选择一个答案，再提交复测。");
        return;
      }
      choice = selected.value;
    }
    var correct = isObjectiveCorrect(obj, choice);
    var answerText = formatLetters(objectiveAnswer(obj));
    var choiceText = formatLetters(choice);
    var rec = state.review[qNum] || { attempts: [], passed: false, passedAt: null };
    if (!rec.attempts) rec.attempts = [];
    rec.attempts.push({ choice: choice, correct: correct, at: Date.now() });
    if (correct) { rec.passed = true; rec.passedAt = Date.now(); }
    state.review[qNum] = rec;
    saveState();
    Array.prototype.forEach.call(retestQuestion.querySelectorAll('input[type="radio"],input[type="checkbox"]'), function(inp){ inp.checked = false; });
    if (correct) {
      setRetestFeedback("pass", "通过：你的答案 " + choiceText + "，正确答案 " + answerText + "；第 " + rec.attempts.length + " 次复测通过，已记录本地回炉通过。");
      retestSubmit.disabled = true;
      retestSubmit.textContent = "已通过";
    } else {
      setRetestFeedback("fail", "未通过：你的答案 " + choiceText + "，正确答案 " + answerText + "（集合全等才得分）；第 " + rec.attempts.length + " 次复测未通过，建议回看解析后再次复测。");
      retestSubmit.disabled = false;
      retestSubmit.textContent = "再次提交复测";
    }
    renderReview();
  }
  function renderResult(){
    var stats = objectiveStats();
    var self = subjectiveScore();
    document.getElementById("res-objective").textContent = stats.score + " / " + DATA.exam.objectiveScore;
    document.getElementById("res-subjective").textContent = self + " / " + DATA.exam.subjectiveScore;
    document.getElementById("res-total").textContent = (stats.score + self) + " / " + DATA.exam.totalScore;
    document.getElementById("res-correct").textContent = "对 " + stats.correct + " · 错 " + stats.wrong + " · 未答 " + stats.blank;
    document.getElementById("res-status").textContent = "客观题自动判分口径（对齐正式 v2-split multi-exact）：共 " + DATA.exam.objectiveCount + " 题 " + DATA.exam.objectiveScore + " 分——9 道单选每题 3 分，Q10 断句多选 B/E/H 集合全等得 3 分（少选/多选/错选/未答均 0 分，无部分分）；非选择题 " + DATA.exam.subjectiveCount + " 题共 " + DATA.exam.subjectiveScore + " 分不自动判分，只按整题自评（逐题分值取自源文每题标分，作文 60 分）。";
    Array.prototype.forEach.call(document.querySelectorAll("[data-verdict-q]"), function(el){
      var q = Number(el.getAttribute("data-verdict-q"));
      var obj = QMAP[q];
      var choice = state.choices[q];
      var cls = "blank", txt = "未作答";
      if (choice) { if (isObjectiveCorrect(obj, choice)) { cls = "ok"; txt = "正确"; } else { cls = "bad"; txt = "错误"; } }
      el.className = "verdict " + cls;
      el.textContent = txt;
      var your = document.querySelector("[data-your-q=\\"" + q + "\\"]");
      if (your) your.textContent = choice ? formatLetters(choice) : "—";
      var box = document.querySelector("[data-reason-box-q=\\"" + q + "\\"]");
      if (box) box.hidden = cls === "ok";
    });
    Array.prototype.forEach.call(document.querySelectorAll(".self-score"), function(input){
      var q = Number(input.getAttribute("data-self-q"));
      input.value = Number(state.selfScores[q] || 0);
    });
    Array.prototype.forEach.call(document.querySelectorAll(".reason-select"), function(sel){
      var q = Number(sel.getAttribute("data-reason-q"));
      sel.value = state.reasons[q] || "";
    });
    renderReview();
  }
  function showResult(){
    setView("result");
    renderChrome();
    renderResult();
    window.scrollTo(0, 0);
  }
  function openSubmitModal(){
    var uObj = OBJECTIVE.filter(function(q){ return !state.choices[q.question]; }).length;
    var uSub = SUBJECTIVE.filter(function(q){ return !(state.texts[q.question] && String(state.texts[q.question]).trim()); }).length;
    document.getElementById("submit-modal-text").textContent = "客观题未答 " + uObj + " 题；主观题未填 " + uSub + " 题。主观题不自动判分，提交后对照参考答案自评；交卷后计时停止。";
    submitModal.hidden = false;
  }
  function closeSubmitModal(){ submitModal.hidden = true; }
  function submitExam(){
    if (state.submitted) return;
    state.submitted = true;
    state.submittedAt = Date.now();
    saveState();
    closeSubmitModal();
    showResult();
  }
  function startExam(){
    if (state.submitted) return;
    state.started = true;
    if (!state.startedAt) { state.startedAt = Date.now(); state.deadlineAt = state.startedAt + DATA.exam.durationMs; }
    saveState();
    setView("exam");
    showExamCard(state.current || 1);
    renderChrome();
    window.scrollTo(0, 0);
  }
  function tick(){
    if (state.started && !state.submitted) {
      if (remainingMs() <= 0) {
        state.submitted = true;
        state.submittedAt = Date.now();
        saveState();
        closeSubmitModal();
        showResult();
        return;
      }
      timerEl.textContent = fmt(remainingMs());
      timerStateEl.textContent = "计时中";
    }
  }
  function resetAll(){
    state = freshState();
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
    restartModal.hidden = true;
    closeRetest();
    fillControlsFromState();
    setView("entry");
    renderChrome();
    window.scrollTo(0, 0);
  }
  function showEntry(){
    setView("entry");
    renderChrome();
  }

  document.getElementById("btn-start").addEventListener("click", startExam);
  document.getElementById("btn-submit").addEventListener("click", openSubmitModal);
  document.getElementById("cancel-submit").addEventListener("click", closeSubmitModal);
  document.getElementById("confirm-submit").addEventListener("click", submitExam);
  document.getElementById("btn-restart").addEventListener("click", function(){ restartModal.hidden = false; });
  document.getElementById("cancel-restart").addEventListener("click", function(){ restartModal.hidden = true; });
  document.getElementById("confirm-restart").addEventListener("click", resetAll);
  document.getElementById("review-list").addEventListener("click", function(ev){
    var btn = ev.target.closest("[data-retest-open]");
    if (!btn) return;
    openRetest(Number(btn.getAttribute("data-retest-open")));
  });
  document.getElementById("retest-close").addEventListener("click", closeRetest);
  document.getElementById("retest-submit").addEventListener("click", submitRetest);
  document.getElementById("btn-prev").addEventListener("click", function(){
    var n = Math.max(1, (state.current || 1) - 1);
    showExamCard(n); saveState();
  });
  document.getElementById("btn-next").addEventListener("click", function(){
    var n = Math.min(DATA.questions.length, (state.current || 1) + 1);
    showExamCard(n); saveState();
  });
  qnavEl.addEventListener("click", function(ev){
    var btn = ev.target.closest(".qnav-btn");
    if (!btn) return;
    showExamCard(Number(btn.getAttribute("data-goto")));
    saveState();
  });
  document.getElementById("exam-card-list").addEventListener("change", function(ev){
    var input = ev.target.closest(".choice-input,.multi-input");
    if (!input) return;
    var q = Number(input.getAttribute("data-choice-q") || input.getAttribute("data-multi-q"));
    if (input.type === "checkbox") {
      var checked = Array.prototype.map.call(document.querySelectorAll('.multi-input[data-multi-q="' + q + '"]:checked'), function(i){ return i.value; });
      state.choices[q] = normLetters(checked.join(""));
    } else {
      state.choices[q] = input.value;
    }
    saveState();
    renderChrome();
  });
  document.getElementById("exam-card-list").addEventListener("input", function(ev){
    var ta = ev.target.closest(".ans-text");
    if (!ta) return;
    var q = Number(ta.getAttribute("data-text-q"));
    state.texts[q] = ta.value;
    saveState();
    renderChrome();
  });
  document.getElementById("result-list").addEventListener("input", function(ev){
    var input = ev.target.closest(".self-score");
    if (!input) return;
    var q = Number(input.getAttribute("data-self-q"));
    var max = QMAP[q].score;
    var v = Math.round(Number(input.value || 0));
    if (!isFinite(v) || v < 0) v = 0;
    if (v > max) { v = max; input.value = max; }
    state.selfScores[q] = v;
    saveState();
    renderResult();
  });
  document.getElementById("result-list").addEventListener("change", function(ev){
    var sel = ev.target.closest(".reason-select");
    if (!sel) return;
    var q = Number(sel.getAttribute("data-reason-q"));
    state.reasons[q] = sel.value;
    saveState();
    renderReview();
  });
  document.addEventListener("keydown", function(ev){
    if (ev.key === "Escape") { closeSubmitModal(); restartModal.hidden = true; closeRetest(); }
    if (!retestModal.hidden) return;
    if (body.dataset.view === "exam" && !submitModal.hidden) return;
    if (body.dataset.view === "exam" && ev.key === "ArrowLeft") { var l = Math.max(1, (state.current || 1) - 1); showExamCard(l); saveState(); }
    if (body.dataset.view === "exam" && ev.key === "ArrowRight") { var r = Math.min(DATA.questions.length, (state.current || 1) + 1); showExamCard(r); saveState(); }
  });

  fillControlsFromState();
  renderChrome();
  if (state.submitted) showResult();
  else if (state.started) { setView("exam"); showExamCard(state.current || 1); renderChrome(); }
  else showEntry();
  setInterval(tick, 250);
})();
`;

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>P-209 · 2026 湖北语文 · 限时模考与回炉复测闭环（v42 隔离样板）</title>
<style>${css}</style>
</head>
<body data-view="entry">
<div class="wrap">
<header class="top">
<p class="kicker">P-209 · v42 隔离试跑 · 2026 湖北语文 HB-002 · 限时模考与回炉复测闭环</p>
<p class="kicker" style="color:var(--warn)">Q10 口径对齐候选（2027-01-02 用户裁定）：Q10 断句已按正式 v2-split 的 multi-exact 改齐（B/E/H 集合全等自动判分）；本目录为隔离候选，v42 原样板不作为正式化依据，仅候选对齐，正式化评审时改齐题库/内容源（源瑕疵 D2）。</p>
<h1>2026 湖北语文 · 150 分钟限时模考与回炉复测</h1>
<p class="sub">${sourceSummary} · 客观题 10 题 30 分自动判分（9 单选 27 + Q10 断句多选 3）+ 非选择题 12 题 120 分对照参考答案整题自评 + 客观题错题回炉复测 · 题目数据来自 2026 湖北新高考 I 卷语文题库（只读）</p>
</header>

<section id="view-entry" class="view" aria-label="入口">
<div class="hero">
<div class="stat"><b>22</b><span>题（10 客观 + 12 非选择）</span></div>
<div class="stat"><b>150</b><span>分（30 自动 + 120 自评）</span></div>
<div class="stat"><b>150:00</b><span>限时，交卷即停</span></div>
<div class="stat"><b>5</b><span>份阅读材料（7 板块）</span></div>
</div>
<div class="notice">
真实题源：${esc(model.paper.sourceTitle)}（HB-002，2026 年湖北卷语文，${esc(model.source.quality)}）。本页为<b>Q10 口径对齐候选</b>：客观题 10 道共 30 分自动判分——9 道单选每题 3 分共 27 分，Q10 断句多选（multi-exact）勾选 B、E、H 集合完全一致得 3 分，少选/多选/错选/未答均 0 分；12 道非选择题（简答 10 题、默写 1 题、作文 1 题，共 120 分）只提供参考答案、解析与整题自评（不自动给分，逐题分值取自源文每题标分）；客观题错题/未答生成次日复测的本地回炉清单，并可在清单里<b>重做原题、提交复测、记录每次选择与是否通过</b>；非选择题只自评，不进复测。所有记录仅写浏览器 localStorage，<b>不写 P-204、不写正式产品，不等同于官方掌握</b>。未设置考试日期，本页不显示“离考试还有几天”。本页离线运行，不加载外部资源。
</div>
<div class="entry-cta">
<button id="btn-start" class="primary" type="button">开始考试（150:00）</button>
<span class="meta">开始后计时；刷新页面自动恢复进度与计时。</span>
</div>
<details class="src" open><summary>评分与数据口径（点开/收起）</summary>
<p class="meta">1. 单选：9 题 × 3 分 = 27 分（Q1/Q2/Q3/Q6/Q7/Q11/Q12/Q15/Q19），答对得 3 分，错答/未答 0 分；答案序列 ${EXPECT.answerKey}，逐题取自题库 answer 字段并与解析【答案】一致。</p>
<p class="meta">2. 断句多选 Q10（候选对齐正式 v2-split multi-exact）：题库原把 Q10 误标为 subjective（源瑕疵 D2，只读题库不改），本候选在构建层归一化为 multi-exact，答案 B、E、H，集合全等得 3 分，无部分分；正式口径见 prototype/v2-split 源码/应试/判分.mjs gradeOne L51-63。</p>
<p class="meta">3. 非选择题：12 题共 120 分（Q4 4 / Q5 6 / Q8 6 / Q9 8 / Q13 8 / Q14 3 / Q16 6 / Q17 6 / Q18 4 / Q20 4 / Q21 5 / Q22 作文 60），逐题分值取自源文每题标分；整题自评（0—该题分数），不拆小问分值，不把自评写成客观得分，也不代表官方评分细则。</p>
<p class="meta">4. 阅读材料：5 份材料（信息类文本阅读 Q1—Q5、文学类文本阅读 Q6—Q9、文言文阅读 Q10—Q14、古代诗歌阅读 Q15—Q17、语言文字运用 Q18—Q21）按源题库存一份并挂多题；Q22 作文材料为题干本身。源文标点、下划线与空行按源原样保留。</p>
<p class="meta">5. 回炉复测（v42 候选）：客观题（9 单选 + Q10 断句多选）错题/未答可点「进入回炉复测」重做原题；每次提交记录选择、正误与时间，答对即记本地回炉通过，答错可继续复测。原定复测日按交卷后 24 小时显示；隔离演练随时可做，通过记录只存本机 localStorage。</p>
<p class="meta">6. 数据：${esc(model.paper.id)} · ${esc(model.source.quality)}；本页由 scripts/build.mjs 从题库 JSON 只读解析（p209/exam-model/v1 · ${VERSION}），输出确定性可复跑。</p>
</details>
</section>

<section id="view-exam" class="view" aria-label="作答" hidden>
<div class="exambar">
<div><b id="exam-progress">已答 0/22</b> · <span id="timer-state">未开始</span></div>
<div class="timer" id="exam-timer">150:00</div>
</div>
<nav class="qnav" id="qnav" aria-label="题目导航">${qnav}</nav>
<div id="exam-card-list">
${examCards}
</div>
<div class="bottom-actions">
<button id="btn-prev" class="ghost" type="button">上一题</button>
<button id="btn-next" class="ghost" type="button">下一题</button>
<span class="spacer"></span>
<button id="btn-submit" class="primary" type="button">交卷</button>
</div>
</section>

<section id="view-result" class="view" aria-label="成绩与解析" hidden>
<div class="summary">
<h2>交卷结果</h2>
<div class="summary-grid">
<div><span>客观题自动判分（10 题 30 分）</span><b id="res-objective">0 / 30</b></div>
<div><span>非选择题自评（12 题 120 分）</span><b id="res-subjective">0 / 120</b></div>
<div><span>总分</span><b id="res-total">0 / 150</b></div>
<div><span>客观题统计</span><b id="res-correct">—</b></div>
</div>
<p class="meta" id="res-status"></p>
<p class="meta" id="res-review-line"></p>
</div>
<div class="review-panel" id="review-panel">
<h2>待回炉清单（本地隔离）<span class="review-summary" id="review-summary">待回炉 0 · 已通过 0</span></h2>
<p class="meta">规则：客观题（9 单选 + Q10 断句多选）错题/未答题 → R2_RELEARN，原定次日复测。点「进入回炉复测」重做原题，每次提交记录选择、正误与时间；答对记本地回炉通过，答错可继续复测。非选择题只自评，不进本清单。只写本机 localStorage，不写 P-204，不等于官方掌握。</p>
<ul id="review-list"></ul>
</div>
<h2>逐题结果与解析</h2>
<div id="result-list">
${resultCards}
</div>
<div class="entry-cta"><button id="btn-restart" class="ghost" type="button">重新作答（清空本机记录）</button></div>
</section>

<footer>
P-209 · v42 隔离试跑 · 2026 湖北语文 HB-002 · 数据只读解析自 2026 湖北新高考 I 卷语文题库（p209/exam-model/v1 · ${VERSION}）· Q10 口径对齐候选：multi-exact B/E/H 集合全等、客观 10 题 30 分/非选择 12 题 120 分（不作为 v42 正式化依据）· 页面离线自包含、不加载外部资源 · 第76棒
</footer>
</div>

<div class="modal" id="retest-modal" hidden role="dialog" aria-modal="true" aria-labelledby="retest-title">
<div class="modal-card wide">
<h2 id="retest-title">回炉复测</h2>
<p class="meta" id="retest-sub"></p>
<div class="retest-question" id="retest-question"></div>
<div class="retest-feedback" id="retest-feedback" hidden></div>
<div class="modal-actions"><button id="retest-close" class="ghost" type="button">关闭</button><button id="retest-submit" class="primary" type="button">提交复测</button></div>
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
<h2 id="restart-modal-title">重新作答？</h2>
<p class="meta">将清空本机的作答、自评、错因与回炉记录，计时从 150:00 重新开始。此操作不可撤销。</p>
<div class="modal-actions"><button id="cancel-restart" class="ghost" type="button">取消</button><button id="confirm-restart" class="primary" type="button">确认清空并重来</button></div>
</div>
</div>

<script id="exam-data" type="application/json">${JSON.stringify(model).replace(/</g, '\\u003c')}</script>
<script>${js}</script>
</body>
</html>
`;

fs.writeFileSync(OUT_DATA, JSON.stringify(model, null, 2) + '\n', 'utf8');
fs.writeFileSync(OUT_HTML, html, 'utf8');

const dataHash = sha256(fs.readFileSync(OUT_DATA));
const htmlHash = sha256(fs.readFileSync(OUT_HTML));
const report = {
  schema: 'p209/exam-build-report/v1',
  builtAt: BASE_DATE,
  result: 'PASS',
  input: {
    bank: { path: SRC_BANK_REL, bytes: bankBuf.length, sha256: BANK_PIN.sha256, schema: bank.schema, quality: items[0].quality },
    md: { path: SRC_MD_REL, bytes: mdBuf.length, sha256: MD_PIN.sha256, role: '对照 pin（只读，不参与生成）' },
  },
  output: {
    data: { path: 'data/exam-model-v1.json', bytes: fs.statSync(OUT_DATA).size, sha256: dataHash },
    html: { path: 'index.html', bytes: fs.statSync(OUT_HTML).size, sha256: htmlHash },
  },
  counts: {
    questions: questions.length,
    singleChoice: questions.filter((q) => q.answerKind === 'single-choice').length,
    multiExact: questions.filter((q) => q.answerKind === 'multi-exact').length,
    objectiveAuto: exam.objectiveCount,
    freeResponse: exam.subjectiveCount,
    essay: 1,
    fill: 1,
    passages: passages.length,
    sections: sections.length,
    totalScore,
    objectiveScore,
    subjectiveScore,
    rawBankObjectiveScore: rawObjectiveScore,
    rawBankSubjectiveScore: rawSubjectiveScore,
    durationMinutes: exam.durationMinutes,
    answerKey,
    multiAnswerKey,
  },
  q10Alignment: Q10_ALIGNMENT,
  assumptions: {
    durationNote: paper.durationNote,
    note: '题库未标考试时长，按新高考 I 卷语文通行 150 分钟；主观题为整题自评（逐题分值取自源文每题标分），不代表官方评分细则。Q10 为候选构建层归一化（D2 源瑕疵），对齐正式 v2-split multi-exact；只读题库 pin 未改，正式化须修内容源并走 v29 语文整卷 pack 口径。',
  },
  features: { examLoop: true, reviewRetest: true, passageShared: true },
};
fs.writeFileSync(OUT_REPORT, JSON.stringify(report, null, 2) + '\n', 'utf8');

console.log('P209_V42_YUWEN_EXAM_BUILD OK');
console.log('data   ', OUT_DATA, fs.statSync(OUT_DATA).size, dataHash.slice(0, 16));
console.log('html   ', OUT_HTML, fs.statSync(OUT_HTML).size, htmlHash.slice(0, 16));
console.log('counts ', JSON.stringify(report.counts));
