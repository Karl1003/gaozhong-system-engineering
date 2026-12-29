import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const base = path.resolve(here, '../../../..'); // 学业工作台
const dataPath = path.join(here, '六科九面样板数据-v0.1.json');
const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));

const FACE_ORDER = ['核心考察', '考察方向', '处理路径', '核心判断依据', '高中语境', '涉及概念', '备考提示', '主导因素', '影响因素'];
const SECTIONS = ['YW-1-1', 'YY-0-2', 'SX-4-4', 'WL-3-4', 'HX-1-2', 'SW-1-2'];
const SUBJECT_OF = { 'YW-1-1': 'YW', 'YY-0-2': 'YY', 'SX-4-4': 'SX', 'WL-3-4': 'WL', 'HX-1-2': 'HX', 'SW-1-2': 'SW' };
const problems = [];
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(base, rel), 'utf8'));

const subjects = data.subjects || [];
if (subjects.length !== 6) problems.push(`科目记录数 ${subjects.length} ≠ 6`);
const ids = subjects.map((s) => s.sectionId);
for (const want of SECTIONS) if (!ids.includes(want)) problems.push(`缺节: ${want}`);
if (new Set(ids).size !== ids.length) problems.push('sectionId 重复');
if ((data.faceOrder || []).join('|') !== FACE_ORDER.join('|')) problems.push('faceOrder 与九面标准不一致');

const refsAll = new Set();
let filledTotal = 0;
let gapTotal = 0;

function checkRefs(refs, label) {
  for (const ref of refs || []) {
    refsAll.add(ref);
    const [clean, anchor] = ref.split('#');
    const full = path.join(base, clean);
    if (!fs.existsSync(full)) {
      problems.push(`${label} 引用文件不存在: ${ref}`);
      continue;
    }
    if (anchor) {
      const txt = fs.readFileSync(full, 'utf8');
      if (!txt.includes(anchor)) problems.push(`${label} 引用锚点不存在: ${ref}`);
    }
  }
}

const qm = readJson('content/learning/question-map.json');
const types = readJson('content/learning/types.json');
const nodeCard = readJson('content/learning/node-card.json');
const labs = readJson('content/learning/section-labs.json');
const kmap = readJson('content/knowledge/map.json');
const deepen = readJson('content/quarantine/quiz/deepen-KK.v1.json');
const quiz = readJson('content/quarantine/quiz/quiz.json');
const banksDir = path.join(base, 'content/quiz/banks');
const bankItems = {};
for (const f of fs.readdirSync(banksDir)) {
  if (!f.endsWith('.json')) continue;
  const j = JSON.parse(fs.readFileSync(path.join(banksDir, f), 'utf8'));
  for (const it of j.items || []) bankItems[it.id] = it;
}

function findSection(secId) {
  for (const subj of kmap.subjects) {
    for (const ch of subj.chapters || []) {
      for (const sec of ch.sections || []) if (sec.id === secId) return sec;
    }
  }
  return null;
}

for (const rec of subjects) {
  const sec = rec.sectionId;
  if (rec.subject !== SUBJECT_OF[sec]) problems.push(`${sec} subject 字段 ${rec.subject} 不符`);
  if (rec.schemaVersion !== 'exam-nine-face/v0') problems.push(`${sec} schemaVersion 不是 exam-nine-face/v0`);
  if (!Array.isArray(rec.sourceRefs) || rec.sourceRefs.length === 0) problems.push(`${sec} sourceRefs 为空`);
  checkRefs(rec.sourceRefs, `${sec}.sourceRefs`);

  const faceKeys = Object.keys(rec.faces || {});
  if (faceKeys.length !== 9) problems.push(`${sec} 九面数量 ${faceKeys.length} ≠ 9`);
  if (faceKeys.join('|') !== FACE_ORDER.join('|')) problems.push(`${sec} 九面键名或顺序不符`);

  let filled = 0;
  let gaps = 0;
  for (const f of FACE_ORDER) {
    const v = rec.faces?.[f];
    if (!v) { problems.push(`${sec} 缺面: ${f}`); continue; }
    if (v.status === 'filled') {
      filled++;
      if (typeof v.text !== 'string' || v.text.trim().length < 8) problems.push(`${sec}.${f} filled 但 text 过短`);
      if (!Array.isArray(v.refs) || v.refs.length === 0) problems.push(`${sec}.${f} filled 但缺 refs`);
      if (!['question', 'section', 'mixed'].includes(v.evidenceLevel)) problems.push(`${sec}.${f} evidenceLevel 非法: ${v.evidenceLevel}`);
      checkRefs(v.refs, `${sec}.${f}`);
    } else if (v.status === 'gap') {
      gaps++;
      if (v.text !== '') problems.push(`${sec}.${f} gap 但 text 不为空字符串`);
      if (Array.isArray(v.refs) && v.refs.length > 0) problems.push(`${sec}.${f} gap 但 refs 非空`);
      if (typeof v.gap !== 'string' || v.gap.trim().length < 8) problems.push(`${sec}.${f} gap 未写缺口说明`);
      if (v.evidenceLevel !== null) problems.push(`${sec}.${f} gap 但 evidenceLevel 非 null`);
    } else {
      problems.push(`${sec}.${f} status 非法: ${v.status}`);
    }
  }
  filledTotal += filled;
  gapTotal += gaps;
  if (rec.coverage?.filled !== filled || rec.coverage?.gap !== gaps) problems.push(`${sec} coverage 与九面计数不一致`);
  if (!Array.isArray(rec.gaps) || rec.gaps.length === 0) problems.push(`${sec} 未写缺口清单`);

  // 样板题存在性与答案/解析状态（与 gap 一致性）
  let hasAnswer = null;
  let hasSolution = null;
  const bid = rec.questionId || '';
  if (rec.questionIdKind === 'bank-id' && rec.questionSource.includes('quiz.json')) {
    const it = quiz.questions.find((q) => q.no === bid);
    if (!it) problems.push(`${sec} 样板题 ${bid} 不在 quiz.json`);
    else { hasAnswer = !!(it.ans && String(it.ans).trim()); hasSolution = !!(it.exp && String(it.exp).trim()); }
  } else if (rec.questionIdKind === 'bank-id') {
    const it = bankItems[bid];
    if (!it) problems.push(`${sec} 样板题 ${bid} 不在题库 banks`);
    else { hasAnswer = !!it.hasAnswer; hasSolution = !!it.hasSolution; }
  } else if (rec.questionIdKind === 'locator') {
    const m = /^deepen-KK\.v1\.json#items\[(\d+)\]$/.exec(bid);
    if (!m) problems.push(`${sec} locator 形如 deepen-KK.v1.json#items[N]: ${bid}`);
    else {
      const it = deepen.items[Number(m[1])];
      if (!it) problems.push(`${sec} deepen-KK items[${m[1]}] 不存在`);
      else {
        if (rec.questionTitle && it.title !== rec.questionTitle) problems.push(`${sec} questionTitle 与 items[${m[1]}].title 不符: ${it.title}`);
        if (!String(it.text || '').includes('stem:') || !String(it.ans || '').includes('解析')) problems.push(`${sec} deepen-KK items[${m[1]}] 缺 stem/解析`);
      }
    }
  } else {
    problems.push(`${sec} 未知 questionIdKind: ${rec.questionIdKind}`);
  }
  const needGapFaces = ['处理路径', '核心判断依据'];
  if (hasAnswer === false && hasSolution === false) {
    for (const f of needGapFaces) if (rec.faces?.[f]?.status !== 'gap') problems.push(`${sec}.${f} 应为 gap（样板题 hasAnswer=false、hasSolution=false）`);
  }
  if (hasAnswer === true && hasSolution === true) {
    for (const f of needGapFaces) if (rec.faces?.[f]?.status === 'gap') problems.push(`${sec}.${f} 不应 gap（样板题有答案与解析）`);
  }

  // 统计回算
  const st = rec.sectionStats || {};
  const entries = qm.entries.filter((e) => e.secId === sec);
  if (st.questionMap?.count !== entries.length) problems.push(`${sec} sectionStats.questionMap.count ${st.questionMap?.count} ≠ ${entries.length}`);
  const byStatus = {};
  const byType = {};
  for (const e of entries) { byStatus[e.status] = (byStatus[e.status] || 0) + 1; byType[e.typeId] = (byType[e.typeId] || 0) + 1; }
  if (JSON.stringify(st.questionMap?.byStatus || {}) !== JSON.stringify(byStatus)) problems.push(`${sec} byStatus 不符`);
  if (JSON.stringify(st.questionMap?.byType || {}) !== JSON.stringify(byType)) problems.push(`${sec} byType 不符`);
  const t = types.sections[sec];
  if ((st.types?.defined || false) !== !!t) problems.push(`${sec} types.defined 不符`);
  if ((st.types?.count || 0) !== (t ? t.types.length : 0)) problems.push(`${sec} types.count 不符`);
  const nc = nodeCard.sections[sec];
  if ((st.nodeCardNodes || 0) !== (nc ? Object.keys(nc.nodes || {}).length : 0)) problems.push(`${sec} nodeCardNodes 不符`);
  const expectLabs = (labs.links || []).filter((l) => l.secId === sec).map((l) => l.labId);
  if (JSON.stringify(st.labs || []) !== JSON.stringify(expectLabs)) problems.push(`${sec} labs 不符`);
  const ksec = findSection(sec);
  if ((st.knowledgeMap?.nodes || 0) !== (ksec ? (ksec.nodes || []).length : 0)) problems.push(`${sec} knowledgeMap.nodes 不符`);
  if ((st.knowledgeMap?.errors || 0) !== (ksec ? (ksec.errors || []).length : 0)) problems.push(`${sec} knowledgeMap.errors 不符`);
  if (!ksec) problems.push(`${sec} 不在 content/knowledge/map.json`);
}

if (data.summary?.subjects !== subjects.length) problems.push('summary.subjects 不符');
if (data.summary?.filledFaces !== filledTotal) problems.push('summary.filledFaces 不符');
if (data.summary?.gapFaces !== gapTotal) problems.push('summary.gapFaces 不符');

console.log(`check-p209-six: 科目=${subjects.length} 九面=${subjects.length * 9} 有据=${filledTotal} 缺口=${gapTotal} 引用=${refsAll.size} 问题=${problems.length}`);
if (problems.length) {
  console.error('FAIL:', problems.join(' ; '));
  process.exit(1);
}
console.log('check-p209-six: PASS');