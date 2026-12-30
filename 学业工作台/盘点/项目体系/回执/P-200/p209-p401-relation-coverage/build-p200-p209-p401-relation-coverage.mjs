import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SCHEMA = 'shouzhong/p200/p209-p401-relation-coverage/v0.1';
const here = path.dirname(fileURLToPath(import.meta.url));
const P200 = path.resolve(here, '..');
const PT = path.resolve(P200, '..', '..');
const WB = path.resolve(PT, '..', '..');
const MATRIX = path.join(P200, 'p209-method-cards-bridge', '20261230-P200-P209方法卡回顾投影总桥.json');
const QUESTION_MAP = path.join(WB, 'content', 'learning', 'question-map.json');
const TYPES = path.join(WB, 'content', 'learning', 'types.json');
const ADAPTER = path.join(P200, 'p209-interface-adapter', 'adapter-p209-interface.mjs');
const PROJECTOR = path.join(P200, 'p209-v7-review-bridge', 'project-p209-v7-review.mjs');
const OUT_JSON = path.join(here, '20261230-P200-P209-P401题关系覆盖单.json');
const OUT_MD = path.join(here, '20261230-P200-P209-P401题关系覆盖单.md');
const OUT_CSV = path.join(here, '20261230-P200-P209-P401题关系覆盖单.csv');
const OUT_CSV_WL = path.join(here, '20261230-P200-P401题关系覆盖-物理剩余14题.csv');
const OUT_WORKLIST = path.join(here, '20261230-P401补关系工作表-160题.csv');
const WL_BANK_REF = 'content/quiz/banks/gk2026-hb-WL.json';
const TODAY = new Date();
const pad = (n) => String(n).padStart(2, '0');
const dateStr = `${TODAY.getFullYear()}-${pad(TODAY.getMonth() + 1)}-${pad(TODAY.getDate())}`;
const isoLocal = () => `${dateStr}T${pad(TODAY.getHours())}:${pad(TODAY.getMinutes())}:${pad(TODAY.getSeconds())}+08:00`;

const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const sha256 = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const fileMeta = (p) => ({ path: path.relative(PT, p).replaceAll('\\', '/'), bytes: fs.statSync(p).size, sha256: sha256(p) });
const wbMeta = (p) => ({ path: path.relative(WB, p).replaceAll('\\', '/'), bytes: fs.statSync(p).size, sha256: sha256(p) });
const sortBy = (arr, key) => arr.slice().sort((a, b) => String(a[key]).localeCompare(String(b[key]), 'en'));

const matrix = readJson(MATRIX);
const qm = readJson(QUESTION_MAP);
const types = readJson(TYPES);
const entryById = new Map((qm.entries || []).map((e) => [e.id, e]));
const unmappedById = new Map((qm.unmapped || []).map((e) => [e.id, e]));
const sections = Object.entries(types.sections || {});
const subjectNames = { SX: '数学', HX: '化学', SW: '生物', YW: '语文', YY: '英语', WL: '物理' };

const sectionCountsBySubject = {};
const sectionIdsBySubject = {};
const typeCountsBySubject = {};
for (const [id, s] of sections) {
  const code = s.subject;
  sectionCountsBySubject[code] = (sectionCountsBySubject[code] || 0) + 1;
  (sectionIdsBySubject[code] ||= []).push(id);
  typeCountsBySubject[code] = (typeCountsBySubject[code] || 0) + (Array.isArray(s.types) ? s.types.length : 0);
}
for (const arr of Object.values(sectionIdsBySubject)) arr.sort();
const aliasSubjects = Object.keys(types.aliases || {}).sort();

const rows = [];
const versionSummaries = [];
const cardFileMeta = [];
const questionBankCache = new Map();
const bankMeta = [];

function bankFor(refPath) {
  if (questionBankCache.has(refPath)) return questionBankCache.get(refPath);
  const full = path.join(WB, refPath);
  const bank = readJson(full);
  const map = new Map((bank.items || bank.questions || []).map((q) => [q.id, q]));
  questionBankCache.set(refPath, map);
  bankMeta.push(wbMeta(full));
  return map;
}

for (const v of matrix.versions) {
  const cardFile = path.join(PT, v.runtimes.cards.path);
  cardFileMeta.push(fileMeta(cardFile));
  const cardDoc = readJson(cardFile);
  const cards = cardDoc.cards || [];
  const summary = { version: v.version, subjectCode: v.subjectCode, subjectName: v.subjectName, total: cards.length, mappedActive: 0, unmappedAliasMiss: 0, absentNoSubjectSchema: 0 };
  for (const c of cards) {
    const bankRef = (c.sourceRefs || []).find((r) => r.kind === 'question-bank')?.ref || '';
    const sourceRef = (c.sourceRefs || []).find((r) => r.kind === 'question-source')?.ref || '';
    const qitem = bankRef ? bankFor(bankRef).get(c.questionId) : null;
    if (!qitem) throw new Error(`E_QUESTION_BANK_MISSING ${c.questionId} ${bankRef}`);
    const entry = entryById.get(c.questionId);
    const unmappedEntry = unmappedById.get(c.questionId);
    let p401Status = 'absent-no-subject-schema';
    let p401 = null;
    if (entry) {
      p401Status = 'mapped-active';
      p401 = {
        source: 'question-map.json:entries',
        status: entry.status,
        secId: entry.secId,
        typeId: entry.typeId,
        unitId: entry.secId,
        unitIdDerived: true,
        level: entry.level,
        reason: entry.reason,
        knowledge: entry.knowledge,
        statusReason: entry.statusReason,
        statusUpdatedAt: entry.statusUpdatedAt,
        statusEvidence: entry.statusEvidence,
      };
    } else if (unmappedEntry) {
      p401Status = 'unmapped-alias-miss';
      p401 = { source: 'question-map.json:unmapped', status: 'unmapped', reason: unmappedEntry.reason, knowledge: unmappedEntry.knowledge };
    } else {
      p401 = { source: 'question-map.json', status: 'absent', reason: `types.json 无 ${v.subjectCode} 节定义或 question-map 未收录 ${c.questionId}` };
    }
    const row = {
      cardId: c.id,
      questionId: c.questionId,
      version: v.version,
      subjectCode: v.subjectCode,
      subjectName: v.subjectName,
      short: c.short || '',
      kind: qitem.kind || '',
      questionType: qitem.type || '',
      knowledge: qitem.knowledge || '',
      questionBankRef: bankRef,
      questionSourceRef: sourceRef,
      p401Status,
      readyForProjection: p401Status === 'mapped-active' && !!p401?.secId && !!p401?.typeId,
      p401,
    };
    rows.push(row);
    summary[`${p401Status === 'mapped-active' ? 'mappedActive' : p401Status === 'unmapped-alias-miss' ? 'unmappedAliasMiss' : 'absentNoSubjectSchema'}`] += 1;
  }
  versionSummaries.push(summary);
}
rows.sort((a, b) => a.subjectCode.localeCompare(b.subjectCode) || a.questionId.localeCompare(b.questionId, 'en'));

const wlBankPath = path.join(WB, WL_BANK_REF);
const wlBank = readJson(wlBankPath);
const wlBankMeta = wbMeta(wlBankPath);
if (!bankMeta.some((m) => m.path === wlBankMeta.path)) bankMeta.push(wlBankMeta);
const remainingWlRows = (wlBank.items || []).map((q) => {
  const entry = entryById.get(q.id);
  const unmappedEntry = unmappedById.get(q.id);
  let p401Status = 'absent-no-subject-schema';
  let p401 = { source: 'question-map.json', status: 'absent', reason: `question-map 与 unmapped 均未收录 ${q.id}` };
  if (entry) {
    p401Status = 'mapped-active';
    p401 = { source: 'question-map.json:entries', status: entry.status, secId: entry.secId, typeId: entry.typeId, unitId: entry.secId, unitIdDerived: true, level: entry.level, reason: entry.reason, knowledge: entry.knowledge, statusReason: entry.statusReason, statusUpdatedAt: entry.statusUpdatedAt, statusEvidence: entry.statusEvidence };
  } else if (unmappedEntry) {
    p401Status = 'unmapped-alias-miss';
    p401 = { source: 'question-map.json:unmapped', status: 'unmapped', reason: unmappedEntry.reason, knowledge: unmappedEntry.knowledge };
  }
  return {
    cardId: '',
    questionId: q.id,
    version: 'wl-remaining',
    subjectCode: 'WL',
    subjectName: '物理',
    short: '',
    kind: q.kind || '',
    questionType: q.type || '',
    knowledge: q.knowledge || '',
    questionBankRef: WL_BANK_REF,
    questionSourceRef: q.sourceFile || q.source || '',
    p401Status,
    readyForProjection: p401Status === 'mapped-active' && !!p401.secId && !!p401.typeId,
    p401,
  };
}).sort((a, b) => a.questionId.localeCompare(b.questionId, 'en'));
const missingWlIds = [];
for (let i = 1; i <= 15; i += 1) {
  const id = `GK2026-WL-${String(i).padStart(2, '0')}`;
  if (!remainingWlRows.some((r) => r.questionId === id)) missingWlIds.push(id);
}

const subjectCodes = ['SX', 'HX', 'SW', 'YW', 'YY'];
const bySubject = {};
for (const code of subjectCodes) {
  const list = rows.filter((r) => r.subjectCode === code);
  bySubject[code] = {
    subjectName: subjectNames[code],
    total: list.length,
    mappedActive: list.filter((r) => r.p401Status === 'mapped-active').length,
    unmappedAliasMiss: list.filter((r) => r.p401Status === 'unmapped-alias-miss').length,
    absentNoSubjectSchema: list.filter((r) => r.p401Status === 'absent-no-subject-schema').length,
  };
}

const knowledgeClusters = {};
for (const code of subjectCodes) {
  const map = new Map();
  for (const r of rows.filter((x) => x.subjectCode === code)) {
    if (!map.has(r.knowledge)) map.set(r.knowledge, { knowledge: r.knowledge, count: 0, questionIds: [], kinds: new Set() });
    const c = map.get(r.knowledge);
    c.count += 1;
    c.questionIds.push(r.questionId);
    c.kinds.add(r.kind);
  }
  knowledgeClusters[code] = {
    subjectName: subjectNames[code],
    distinct: map.size,
    clusters: [...map.values()].map((c) => ({ ...c, kinds: [...c.kinds].sort(), questionIds: c.questionIds.sort() })).sort((a, b) => b.count - a.count || a.knowledge.localeCompare(b.knowledge, 'zh')),
  };
}

const examBridgeCoverage = [];
for (const spec of [
  { version: 'v11', subject: 'SW', examFile: '回执/P-209/隔离试跑/v11-生物22题整卷闭环/questions.json', cardVersion: 'v10' },
  { version: 'v12', subject: 'HX', examFile: '回执/P-209/隔离试跑/v12-化学19题整卷闭环/questions.json', cardVersion: 'v9' },
]) {
  const doc = readJson(path.join(PT, spec.examFile));
  const qs = doc.questions || doc.items || doc;
  const ids = qs.map((q) => q.id || q.questionId);
  const cardQs = new Set(rows.filter((r) => r.version === spec.cardVersion).map((r) => r.questionId));
  const matched = ids.filter((id) => cardQs.has(id)).length;
  const mapped = ids.filter((id) => byRowStatus(rows, id) === 'mapped-active').length;
  const unmapped = ids.filter((id) => byRowStatus(rows, id) === 'unmapped-alias-miss').length;
  const absent = ids.filter((id) => byRowStatus(rows, id) === 'absent-no-subject-schema').length;
  examBridgeCoverage.push({ version: spec.version, subjectCode: spec.subject, examQuestions: ids.length, matchedMethodCardVersion: spec.cardVersion, matched, mappedActive: mapped, unmappedAliasMiss: unmapped, absentNoSubjectSchema: absent, source: fileMeta(path.join(PT, spec.examFile)) });
}
function byRowStatus(list, qid) {
  return list.find((r) => r.questionId === qid)?.p401Status || 'missing';
}

const projectorModule = await import(pathToFileURL(PROJECTOR).href);
const liveRows = rows.filter((r) => r.readyForProjection);
const liveRelations = {};
for (const r of liveRows) {
  liveRelations[r.questionId] = {
    subject: r.p401.subject || r.subjectCode,
    secId: r.p401.secId,
    typeId: r.p401.typeId,
    level: r.p401.level,
    status: r.p401.status,
    source: 'content/learning/question-map.json',
  };
}
const v7 = matrix.versions.find((v) => v.version === 'v7');
const v7Cards = readJson(path.join(PT, v7.runtimes.cards.path)).cards;
const liveReviewRecords = {};
for (const r of liveRows) {
  liveReviewRecords[r.cardId] = { status: 'relearn', errorType: '关系映射实跑验证', thought: '使用 P-401 现有 active 关系验证投影链路', rule: '缺关系阻断、有真实关系可投影', nextAction: '回炉重做', at: dateStr };
}
const liveProjected = projectorModule.projectV7Review({ reviewRecords: liveReviewRecords, cards: v7Cards, questionRelations: liveRelations, today: dateStr, href: 'p200-live-p401-relation-coverage' });
const negativeCard = v7Cards.find((c) => c.questionId === 'GK2026-SX-01');
const negativeControl = { cardId: negativeCard.id, questionId: 'GK2026-SX-01', expected: 'E_QUESTION_RELATION', actual: null, passed: false };
try {
  projectorModule.projectV7Review({ reviewRecords: { [negativeCard.id]: { status: 'relearn', errorType: '缺关系负对照', thought: '', rule: '', nextAction: '', at: dateStr } }, cards: v7Cards, questionRelations: liveRelations, today: dateStr });
  negativeControl.actual = 'NO_ERROR';
} catch (e) {
  negativeControl.actual = e.code || 'E_UNKNOWN';
  negativeControl.detail = { missingQuestionIds: e.detail?.missingQuestionIds || [] };
  negativeControl.passed = negativeControl.actual === 'E_QUESTION_RELATION' && (e.detail?.missingQuestionIds || []).includes('GK2026-SX-01');
}

const summary = {
  versions: matrix.versions.length,
  cards: rows.length,
  uniqueQuestions: new Set(rows.map((r) => r.questionId)).size,
  mappedActive: rows.filter((r) => r.p401Status === 'mapped-active').length,
  unmappedAliasMiss: rows.filter((r) => r.p401Status === 'unmapped-alias-miss').length,
  absentNoSubjectSchema: rows.filter((r) => r.p401Status === 'absent-no-subject-schema').length,
  pendingRelations: rows.filter((r) => r.p401Status !== 'mapped-active').length,
  coverage: `${rows.filter((r) => r.p401Status === 'mapped-active').length}/${rows.length}`,
  liveProjectedTasks: liveProjected.tasks.length,
  examQuestionsCovered: examBridgeCoverage.reduce((n, x) => n + x.matched, 0),
};
const unmappedBySubject = {};
for (const e of qm.unmapped || []) unmappedBySubject[e.subject] = (unmappedBySubject[e.subject] || 0) + 1;
const allRows = [...rows, ...remainingWlRows];
const allSubjectCodes = ['SX', 'HX', 'SW', 'YW', 'YY', 'WL'];
const bankInventoryBySubject = [];
for (const code of allSubjectCodes) {
  const bankRef = `content/quiz/banks/gk2026-hb-${code}.json`;
  const bank = readJson(path.join(WB, bankRef));
  const bankIds = (bank.items || bank.questions || []).map((q) => q.id).sort();
  const rowIds = allRows.filter((r) => r.subjectCode === code).map((r) => r.questionId).sort();
  const missingFromRows = bankIds.filter((id) => !rowIds.includes(id));
  const rowsNotInBank = rowIds.filter((id) => !bankIds.includes(id));
  bankInventoryBySubject.push({ subjectCode: code, subjectName: subjectNames[code], bankRef, bankCount: bankIds.length, rowCount: rowIds.length, missingFromRows, rowsNotInBank, matches: missingFromRows.length === 0 && rowsNotInBank.length === 0 });
}
const bankInventory = {
  totalBankQuestions: bankInventoryBySubject.reduce((n, x) => n + x.bankCount, 0),
  coveredByRows: allRows.length,
  methodCardRows: rows.length,
  remainingRows: remainingWlRows.length,
  allMatch: bankInventoryBySubject.every((x) => x.matches),
  bySubject: bankInventoryBySubject,
};
const gk2026Set = new Set(allRows.map((r) => r.questionId));
const unmappedInSet = (qm.unmapped || []).filter((e) => gk2026Set.has(e.id));
const unmappedOutsideEntries = (qm.unmapped || []).filter((e) => !gk2026Set.has(e.id)).map((e) => ({ id: e.id, subject: e.subject, knowledge: e.knowledge, reason: e.reason }));
const questionMapUnmappedReconciliation = {
  questionMapUnmappedTotal: (qm.unmapped || []).length,
  inGk2026Set: unmappedInSet.length,
  outsideGk2026Set: unmappedOutsideEntries.length,
  outsideEntries: unmappedOutsideEntries,
  note: 'question-map.unmapped 共 75 条：71 条属于 2026 河北卷 163 题（方法卡 57 + 物理 14）；另 4 条是 GK2025-SW-19..22（去年生物题），不在 2026 卷 163 题内，不应计入 163 题待补。',
};
const allBySubject = {};
for (const code of allSubjectCodes) {
  const list = allRows.filter((r) => r.subjectCode === code);
  allBySubject[code] = {
    subjectName: subjectNames[code],
    total: list.length,
    mappedActive: list.filter((r) => r.p401Status === 'mapped-active').length,
    unmappedAliasMiss: list.filter((r) => r.p401Status === 'unmapped-alias-miss').length,
    absentNoSubjectSchema: list.filter((r) => r.p401Status === 'absent-no-subject-schema').length,
  };
}
const allGk2026Coverage = {
  totalQuestions: allRows.length,
  methodCards: rows.length,
  remainingNoMethodCard: remainingWlRows.length,
  missingQuestionNumbers: missingWlIds,
  mappedActive: allRows.filter((r) => r.p401Status === 'mapped-active').length,
  unmappedAliasMiss: allRows.filter((r) => r.p401Status === 'unmapped-alias-miss').length,
  absentNoSubjectSchema: allRows.filter((r) => r.p401Status === 'absent-no-subject-schema').length,
  pendingRelations: allRows.filter((r) => r.p401Status !== 'mapped-active').length,
  coverage: `${allRows.filter((r) => r.p401Status === 'mapped-active').length}/${allRows.length}`,
  bySubject: allBySubject,
  note: 'P-209 2026 河北卷六科题库共 163 题：五版方法卡 149 题 + 物理剩余 14 题（WL-01—06、WL-08—15；原库缺 WL-07；物理题答案待核、无方法卡）。物理 14 题在 question-map 全为 unmapped（knowledge 未命中别名表）。',
};

const out = {
  schema: SCHEMA,
  generatedAt: isoLocal(),
  title: `2026-12-30 P-200 × P-209 × P-401 题关系覆盖单（五版方法卡 149 卡已映射 ${summary.mappedActive}/149；含物理全量 163 题已映射 ${allGk2026Coverage.coverage}）`,
  boundary: '只读覆盖审计：读 P-209 五版方法卡、物理剩余 14 题、v11/v12 题号、P-401 content/learning/question-map.json 与 types.json 及六科题库；不写 P-401/P-209/content/应用，不伪造 secId/typeId/unitId；3 条 active 关系仅作现成覆盖证据与实跑投影，不改 P-209 卡片。',
  sources: {
    matrix: fileMeta(MATRIX),
    questionMap: wbMeta(QUESTION_MAP),
    types: wbMeta(TYPES),
    adapter: fileMeta(ADAPTER),
    projector: fileMeta(PROJECTOR),
    cardFiles: cardFileMeta,
    questionBanks: bankMeta.sort((a, b) => a.path.localeCompare(b.path)),
  },
  p401Inventory: {
    questionMapSchema: qm.schema,
    questionMapCounts: qm.counts,
    entries: (qm.entries || []).length,
    unmapped: (qm.unmapped || []).length,
    unmappedBySubject,
    gk2026MappedIds: (qm.entries || []).filter((e) => String(e.id).startsWith('GK2026')).map((e) => e.id).sort(),
    sectionCountsBySubject,
    typeCountsBySubject,
    sectionIdsBySubject,
    aliasSubjects,
  },
  summary,
  allGk2026Coverage,
  bankInventory,
  questionMapUnmappedReconciliation,
  remainingSubject: {
    subjectCode: 'WL',
    subjectName: '物理',
    bankRef: WL_BANK_REF,
    bankCount: (wlBank.items || []).length,
    expectedRange: 'GK2026-WL-01..15',
    missingQuestionNumbers: missingWlIds,
    note: '物理 14 题答案待核且原库缺第 7 题；无方法卡；P-401 question-map 全部为 unmapped。',
    rows: remainingWlRows,
  },
  bySubject,
  byVersion: versionSummaries,
  knowledgeClusters,
  examBridgeCoverage,
  liveProjection: {
    basis: 'P-401 question-map.json 现有 3 条 active 关系 + v7 数学方法卡；非 fixture、非新写题关系',
    today: dateStr,
    inputCardIds: liveRows.map((r) => r.cardId).sort(),
    inputQuestionIds: liveRows.map((r) => r.questionId).sort(),
    questionRelations: liveRelations,
    status: liveProjected.status,
    considered: liveProjected.considered,
    tasks: liveProjected.tasks,
    localOnlyNotes: liveProjected.droppedForP203,
    negativeControl,
  },
  gaps: {
    unmappedAliasMiss: rows.filter((r) => r.p401Status === 'unmapped-alias-miss').map((r) => ({ cardId: r.cardId, questionId: r.questionId, subjectCode: r.subjectCode, knowledge: r.knowledge, questionType: r.questionType, questionBankRef: r.questionBankRef })),
    absentNoSubjectSchema: rows.filter((r) => r.p401Status === 'absent-no-subject-schema').map((r) => ({ cardId: r.cardId, questionId: r.questionId, subjectCode: r.subjectCode, knowledge: r.knowledge, questionType: r.questionType, questionBankRef: r.questionBankRef })),
  },
  handoffToP401: [
    'P0：补齐 YW 22 / YY 67 共 89 题的 P-401 节—题型定义（types.json 当前 YW/YY 节数均为 0，question-map 未收录）。',
    'P0：为已收录但 knowledge 未命中别名的 57 题补贴关系（SX 16 / HX 19 / SW 22）；可复用现有 HX 11 节 / SW 3 节并补别名，SW 仅有 3 节，可能需先扩节定义。',
    'P1：现有 3 条 active 关系（SX-06 / SX-13 / SX-19）已能通过方法卡回顾投影桥真实产出 3 条 P-204 回炉任务 + P-201 dueQueue（本单 liveProjection 实跑）；补齐其余 146 题后按同一构建复跑即可全量解锁。',
    'P1：v11 生物 22 题与 v12 化学 19 题题号分别是 v10/v9 方法卡题子集（22/22、19/19）；为这 41 题补关系可同时解锁整卷适配器的客观回炉投影，不需要 P-200 侧改 schema。',
    `P1：物理剩余 14 题（WL-01—06、WL-08—15；原库缺 WL-07，答案待核）在 question-map 全为 unmapped；如后续给物理补方法卡/整卷，可复用同一套关系字段一并纳入（P-401 types.json 现有物理 ${sectionCountsBySubject.WL || 0} 节、${typeCountsBySubject.WL || 0} 题型可用）。`,
    'P2：adapter 允许 unitId 缺省时回退 secId；若 P-401 希望按更细单元分组回炉，请在题关系中显式给 unitId。',
  ],
  findings: [
    `149 张方法卡对应 149 个唯一题号；P-401 question-map 当前仅 3 条 active（SX-06/SX-13/SX-19），coverage 3/149。`,
    `57 题已在 question-map.unmapped（SX 16 / HX 19 / SW 22），原因是 knowledge 未命中别名；P-401 当前 aliases 仅定义 SX 学科。`,
    `89 题完全不在 question-map（YW 22 / YY 67），根因是 P-401 types.json 无 YW/YY 节定义（section 仅 SX 25/WL 19/HX 11/SW 3）。`,
    `liveProjection 使用 3 条现有 P-401 active 关系实跑 projectV7Review：PROJECTED，3 条 P-204 task + P-201 item；负对照 M-SX-01 仍被 E_QUESTION_RELATION 阻断。`,
    `v11 22 题与 v12 19 题均完全落在五版方法卡题号内（分别 v10/v9），其 P-401 关系为 0/41 已映射（v11 全部 SW unmapped，v12 全部 HX unmapped）。`,
    `P-209 2026 河北卷六科题库共 163 题（方法卡 149 + 物理剩余 14）：全量 P-401 已映射 3/163，unmapped 71（57+物理14），absent 89，待补 160；物理原库缺 GK2026-WL-07。`,
    `六科题库逐题对账：SX19/HX19/SW22/YW22/YY67/WL14 合计 163，与覆盖单 ${allRows.length} 行完全一致（missingFromRows=0、rowsNotInBank=0）；五科方法卡题号 149/149 全在对应题库。`,
    `question-map.unmapped 75 条对账：${questionMapUnmappedReconciliation.inGk2026Set} 条属于 2026 卷 163 题（57 方法卡 + 14 物理），${questionMapUnmappedReconciliation.outsideGk2026Set} 条为 ${unmappedOutsideEntries.map((e) => e.id).join('/')}（GK2025 生物，不在 163 题内，不计入 163 待补）。`,
  ],
  rows,
};

fs.writeFileSync(OUT_JSON, JSON.stringify(out, null, 2) + '\n', 'utf8');

const csvHead = ['subjectCode', 'subjectName', 'version', 'cardId', 'questionId', 'short', 'kind', 'questionType', 'knowledge', 'p401Status', 'p401SecId', 'p401TypeId', 'p401Level', 'p401Reason', 'questionBankRef', 'questionSourceRef'];
const esc = (v) => `"${String(v ?? '').replaceAll('"', '""').replaceAll('\r', ' ').replaceAll('\n', ' ')}"`;
const csvLines = [csvHead.join(',')];
for (const r of rows) {
  csvLines.push([r.subjectCode, r.subjectName, r.version, r.cardId, r.questionId, r.short, r.kind, r.questionType, r.knowledge, r.p401Status, r.p401.secId || '', r.p401.typeId || '', r.p401.level || '', r.p401.reason || '', r.questionBankRef, r.questionSourceRef].map(esc).join(','));
}
fs.writeFileSync(OUT_CSV, '\uFEFF' + csvLines.join('\r\n') + '\r\n', 'utf8');
const wlCsvLines = [csvHead.join(',')];
for (const r of remainingWlRows) {
  wlCsvLines.push([r.subjectCode, r.subjectName, r.version, r.cardId, r.questionId, r.short, r.kind, r.questionType, r.knowledge, r.p401Status, r.p401.secId || '', r.p401.typeId || '', r.p401.level || '', r.p401.reason || '', r.questionBankRef, r.questionSourceRef].map(esc).join(','));
}
fs.writeFileSync(OUT_CSV_WL, '\uFEFF' + wlCsvLines.join('\r\n') + '\r\n', 'utf8');
const pendingRows = allRows.filter((r) => r.p401Status !== 'mapped-active');
const workHead = ['subjectCode', 'subjectName', 'questionId', 'sourceVersion', 'cardId', 'knowledge', 'questionType', 'p401Status', 'existingSecId', 'existingTypeId', 'existingLevel', 'candidateSecId', 'candidateTypeId', 'candidateLevel', 'notes'];
const workNote = (r) => r.p401Status === 'unmapped-alias-miss' ? 'question-map.unmapped：knowledge 未命中别名；请填候选 secId/typeId/level 或补别名' : r.p401Status === 'absent-no-subject-schema' ? 'P-401 types.json 无该学科节定义；请先建节/题型再填' : '物理剩余 14 题：无方法卡、答案待核；relation 可先补，投影待方法卡';
const workLines = [workHead.join(',')];
for (const r of pendingRows) {
  workLines.push([r.subjectCode, r.subjectName, r.questionId, r.version, r.cardId, r.knowledge, r.questionType, r.p401Status, r.p401.secId || '', r.p401.typeId || '', r.p401.level || '', '', '', '', workNote(r)].map(esc).join(','));
}
fs.writeFileSync(OUT_WORKLIST, '\uFEFF' + workLines.join('\r\n') + '\r\n', 'utf8');

const md = [];
md.push('# 2026-12-30 P-200 × P-209 × P-401 题关系覆盖单');
md.push('');
md.push(`- 覆盖结论：五版 **${summary.cards} 张方法卡 / ${summary.uniqueQuestions} 个唯一题号**，P-401 现有 question-map 仅映射 **${summary.mappedActive}/149**（SX-06/SX-13/SX-19，全部 active）。`);
md.push(`- 未闭合：\`unmapped\`（已收录但 knowledge 未命中别名）**${summary.unmappedAliasMiss}** 题；\`absent\`（P-401 无该学科节定义/未收录）**${summary.absentNoSubjectSchema}** 题；待补关系合计 **${summary.pendingRelations}** 题。`);
md.push(`- 实跑验证：用 3 条现有 P-401 active 关系走 v7 回顾投影桥，\`${liveProjected.status}\`，产出 **${liveProjected.tasks.length}** 条 P-204 回炉任务 + P-201 dueQueue（非 fixture，非新写题关系）；缺关系负对照 GK2026-SX-01 仍 \`${negativeControl.actual}\`。`);
md.push(`- 整卷联动：v11 生物 22 题 ⊂ v10、v12 化学 19 题 ⊂ v9（matched 22/22、19/19）；这 41 题 P-401 映射为 0，补关系可同时解锁整卷闭环的客观回炉投影。`);
md.push(`- 全量补充：P-209 2026 河北卷题库共 **${allGk2026Coverage.totalQuestions} 题**（方法卡 149 + 物理剩余 ${allGk2026Coverage.remainingNoMethodCard}）；加上物理 14 题后 P-401 已映射 **${allGk2026Coverage.coverage}**，\`unmapped\` **${allGk2026Coverage.unmappedAliasMiss}**，\`absent\` **${allGk2026Coverage.absentNoSubjectSchema}**；物理 14 题全部 unmapped，且原库缺 GK2026-WL-07。`);
md.push('- 边界：只读 P-209/P-401 文件；未改 P-401 状态/回执/content，未改 P-209 卡片，未伪造 secId/typeId/unitId。');
md.push('');
md.push('## 一、按学科覆盖');
md.push('');
md.push('| 学科 | 方法卡/题号 | 已映射 active | unmapped（knowledge 未命中） | absent（无节定义/未收录） |');
md.push('| --- | ---: | ---: | ---: | ---: |');
for (const code of subjectCodes) {
  const s = bySubject[code];
  md.push(`| ${s.subjectName}（${code}） | ${s.total} | ${s.mappedActive} | ${s.unmappedAliasMiss} | ${s.absentNoSubjectSchema} |`);
}
md.push(`| 合计 | ${summary.cards} | ${summary.mappedActive} | ${summary.unmappedAliasMiss} | ${summary.absentNoSubjectSchema} |`);
md.push('');
md.push('## 二、按版本覆盖');
md.push('');
md.push('| 版本 | 学科 | 卡/题 | 已映射 active | unmapped | absent |');
md.push('| --- | --- | ---: | ---: | ---: | ---: |');
for (const s of versionSummaries) md.push(`| ${s.version} | ${s.subjectName} | ${s.total} | ${s.mappedActive} | ${s.unmappedAliasMiss} | ${s.absentNoSubjectSchema} |`);
md.push('');
md.push('## 三、按学科知识点聚类（供 P-401 建节/补别名参考，不冒充 secId）');
md.push('');
md.push('| 学科 | 题数 | 不同 knowledge 数 | 重复最多的 knowledge（题数） |');
md.push('| --- | ---: | ---: | --- |');
for (const code of subjectCodes) {
  const kc = knowledgeClusters[code];
  const repeated = kc.clusters.filter((c) => c.count > 1);
  md.push(`| ${kc.subjectName}（${code}） | ${bySubject[code].total} | ${kc.distinct} | ${repeated.length ? repeated.map((c) => `${c.knowledge}（${c.count}）`).join('；') : '无重复（一题一知识点，逐题见 CSV）'} |`);
}
md.push('');
md.push('## 四、P-209 全部 163 题总覆盖（含物理剩余 14 题）');
md.push('');
md.push(`- 题库对账：六科题库合计 **${bankInventory.totalBankQuestions} 题**，与覆盖单全部 ${bankInventory.coveredByRows} 行逐题一致=${bankInventory.allMatch}（方法卡 ${bankInventory.methodCardRows} + 物理剩余 ${bankInventory.remainingRows}）；分科：${bankInventory.bySubject.map((b) => `${b.subjectCode} ${b.bankCount}=${b.rowCount}`).join(' / ')}。`);
md.push('');
md.push('| 学科 | 总题数 | 已映射 active | unmapped | absent |');
md.push('| --- | ---: | ---: | ---: | ---: |');
for (const code of allSubjectCodes) {
  const s = allBySubject[code];
  md.push(`| ${s.subjectName}（${code}） | ${s.total} | ${s.mappedActive} | ${s.unmappedAliasMiss} | ${s.absentNoSubjectSchema} |`);
}
md.push(`| 全部 | ${allGk2026Coverage.totalQuestions} | ${allGk2026Coverage.mappedActive} | ${allGk2026Coverage.unmappedAliasMiss} | ${allGk2026Coverage.absentNoSubjectSchema} |`);
md.push('');
md.push(`物理剩余 ${remainingWlRows.length} 题（无方法卡；原库缺 ${missingWlIds.join('、') || '无'}；物理题答案待核；P-401 全部 unmapped）：`);
md.push('');
md.push('| 题号 | kind | 知识点 | P-401 状态 |');
md.push('| --- | --- | --- | --- |');
for (const r of remainingWlRows) md.push(`| ${r.questionId} | ${r.kind} | ${r.knowledge} | ${r.p401Status} |`);
md.push('');
md.push('## 五、P-401 现有库存与缺口');
md.push('');
md.push(`- question-map：entries **${out.p401Inventory.entries}**、unmapped **${out.p401Inventory.unmapped}**；counts：mapped ${qm.counts?.mapped}，unmapped ${qm.counts?.unmapped}，状态 ${JSON.stringify(qm.counts?.byStatus || {})}。`);
md.push(`- types.json 节数：SX ${sectionCountsBySubject.SX || 0} / WL ${sectionCountsBySubject.WL || 0} / HX ${sectionCountsBySubject.HX || 0} / SW ${sectionCountsBySubject.SW || 0} / **YW ${sectionCountsBySubject.YW || 0} / YY ${sectionCountsBySubject.YY || 0}**（共 ${sections.length} 节）；题型数：SX ${typeCountsBySubject.SX || 0} / WL ${typeCountsBySubject.WL || 0} / HX ${typeCountsBySubject.HX || 0} / SW ${typeCountsBySubject.SW || 0}（共 ${Object.values(typeCountsBySubject).reduce((a, b) => a + b, 0)} 题型）；aliases 学科键：**${aliasSubjects.join('、')}**（其他学科无别名规则）。`);
md.push(`- 全库 unmapped 分布：${Object.entries(unmappedBySubject).sort().map(([k, v]) => `${k} ${v}`).join(' / ')}。`);
md.push(`- unmapped 对账：question-map.unmapped 共 ${questionMapUnmappedReconciliation.questionMapUnmappedTotal} 条 = **${questionMapUnmappedReconciliation.inGk2026Set} 条在 2026 卷 163 题内**（方法卡 57 + 物理 14）+ **${questionMapUnmappedReconciliation.outsideGk2026Set} 条不在 163 题内**（${unmappedOutsideEntries.map((e) => e.id).join('、')}，GK2025 生物）；163 题待补按 71 计，不把去年 4 条算入。`);
md.push('- 3 条已映射明细：');
md.push('');
md.push('| 题号 | 方法卡 | secId | typeId | level | 状态 |');
md.push('| --- | --- | --- | --- | --- | --- |');
for (const r of liveRows) {
  md.push(`| ${r.questionId} | ${r.cardId}（v7） | ${r.p401.secId} | ${r.p401.typeId} | ${r.p401.level} | ${r.p401.status} |`);
}
md.push('');
md.push('## 六、3 条真实关系的实际投影结果（非 fixture）');
md.push('');
md.push('| P-204 taskId | unitId | questionIds | minutes | due | P-201 source/reason |');
md.push('| --- | --- | --- | ---: | --- | --- |');
for (const t of liveProjected.tasks) {
  md.push(`| ${t.p204Task.taskId} | ${t.p204Task.unitId} | ${t.p204Task.questionIds.join(',')} | ${t.p204Task.minutes} | ${t.p204Task.due} | ${t.p201Item.source} / ${t.p201Item.reasonCode} |`);
}
md.push('');
md.push(`- 负对照：${negativeControl.cardId}（${negativeControl.questionId}）→ \`${negativeControl.actual}\`，missing=${(negativeControl.detail?.missingQuestionIds || []).join(',')}；缺关系仍原子阻断。`);
md.push('');
md.push('## 七、给 P-401 的最小动作（交接）');
md.push('');
for (const h of out.handoffToP401) md.push(`- ${h}`);
md.push('');
md.push('## 八、产物与复跑');
md.push('');
md.push('- `20261230-P200-P209-P401题关系覆盖单.json`：完整 149 行、按学科/版本计数、缺口与实跑投影证据。');
md.push('- `20261230-P200-P209-P401题关系覆盖单.csv`：149 行（含 subjectCode/cardId/questionId/short/kind/questionType/knowledge/p401Status/secId/typeId/level/reason/题库引用），供 P-401 owner 直接补关系。');
md.push('- `20261230-P200-P401题关系覆盖-物理剩余14题.csv`：物理剩余 14 题（WL-01—06、WL-08—15），同样字段，全部 unmapped。');
md.push(`- \`20261230-P401补关系工作表-160题.csv\`：${pendingRows.length} 行待补题（146 方法卡 + 14 物理）的空白工作表，含 knowledge/questionType/p401Status/notes 与 3 个空白候选列（candidateSecId/candidateTypeId/candidateLevel），供 P-401 owner 直接填写后交预检器。`);
md.push('- `build-p200-p209-p401-relation-coverage.mjs` / `check-p200-p209-p401-relation-coverage.mjs`。');
md.push('- `preview-p200-p209-p401-relations.mjs`：候选题关系预检器（只读），支持对象/数组/`relations` 包装输入；缺 `subject/secId/typeId` 预检 `E_RELATION_FIELD` 阻断，不补默认值；另有现成 3 条 active 快照与预检基线（PROJECTED 3 / MISSING 146）。');
md.push('- `collect-p200-p401-relations-from-worklist.mjs`：把填好的补关系工作表 CSV 转成候选关系 JSON（`--worklist`/`--out`/`--json`/`--self-test` 5/5），再交预检器校验；不写 P-401。');
md.push('');
md.push('```powershell');
md.push('node 学业工作台/盘点/项目体系/回执/P-200/p209-p401-relation-coverage/build-p200-p209-p401-relation-coverage.mjs');
md.push('node 学业工作台/盘点/项目体系/回执/P-200/p209-p401-relation-coverage/check-p200-p209-p401-relation-coverage.mjs');
md.push('```');
md.push('');
md.push('## 九、边界');
md.push('');
md.push('只读 P-401 `content/learning/{question-map,types}.json` 与题库；不写 P-401/P-209/content/应用/正式 v2-split；3 条 active 关系只证明现有链路可投影，不代表其余 146 题可投影，不把候选 knowledge 当 secId/typeId。');
fs.writeFileSync(OUT_MD, md.join('\n') + '\n', 'utf8');

console.log(`WROTE ${path.basename(OUT_JSON)} (${fs.statSync(OUT_JSON).size} bytes) / ${path.basename(OUT_MD)} (${fs.statSync(OUT_MD).size} bytes) / ${path.basename(OUT_CSV)} (${fs.statSync(OUT_CSV).size} bytes) / ${path.basename(OUT_CSV_WL)} (${fs.statSync(OUT_CSV_WL).size} bytes) / ${path.basename(OUT_WORKLIST)} (${fs.statSync(OUT_WORKLIST).size} bytes)`);
console.log(`SNAPSHOT cards=${summary.cards} mapped=${summary.mappedActive}/149 unmapped=${summary.unmappedAliasMiss} absent=${summary.absentNoSubjectSchema} tasks=${liveProjected.tasks.length} negative=${negativeControl.actual}`);
