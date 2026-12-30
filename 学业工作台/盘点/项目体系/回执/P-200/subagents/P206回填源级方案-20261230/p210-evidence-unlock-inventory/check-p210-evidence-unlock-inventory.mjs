import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJ = path.resolve(HERE, '../../../../..');
const WS = path.resolve(PROJ, '../..');
const INV_JSON = path.join(HERE, 'p210-evidence-unlock-inventory.json');
const INV_MD = path.join(HERE, 'p210-evidence-unlock-inventory.md');
const sha256 = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const readText = (p) => fs.readFileSync(p, 'utf8');

let total = 0;
let passed = 0;
const failures = [];
function check(cond, msg) {
  total += 1;
  if (cond) passed += 1;
  else failures.push(msg);
}
function eq(actual, expected, msg) {
  check(JSON.stringify(actual) === JSON.stringify(expected), `${msg}: actual=${JSON.stringify(actual)} expected=${JSON.stringify(expected)}`);
}
const sortIds = (ids) => [...(ids || [])].sort((a, b) => String(a).localeCompare(String(b)));
const sortObj = (o) => Object.fromEntries(Object.keys(o || {}).sort().map((k) => [k, o[k]]));

const inv = readJson(INV_JSON);
const md = readText(INV_MD);
const q = readJson(path.join(WS, 'content/learning/question-map.json'));
const admission = readJson(path.join(WS, 'content/learning/admission-status.json'));
const types = readJson(path.join(WS, 'content/learning/types.json'));
const closeout = readJson(path.join(PROJ, '回执/P-200/subagents/P206回填源级方案-20261230/p210-six-subject-interface-gap-closeout/p210-six-subject-interface-gap-closeout.json'));

const OBJECTIVE_KINDS = new Set(['choice', 'multi']);
const banks = new Map();
const bankDir = path.join(WS, 'content/quiz/banks');
for (const f of fs.readdirSync(bankDir).filter((x) => x.endsWith('.json')).sort()) {
  const j = readJson(path.join(bankDir, f));
  for (const item of j.items || []) if (!banks.has(item.id)) banks.set(item.id, { bankFile: f, ...item });
}
function bankKindGroups(entries) {
  const m = new Map();
  for (const e of entries) {
    const b = banks.get(e.id);
    const key = b ? `${b.kind}|${b.type || ''}|${!!b.hasAnswer}|${!!b.hasSolution}` : 'NOT_IN_BANK||||';
    if (!m.has(key)) m.set(key, { kind: b ? b.kind : 'NOT_IN_BANK', type: b ? (b.type || '') : '', hasAnswer: b ? !!b.hasAnswer : null, hasSolution: b ? !!b.hasSolution : null, count: 0 });
    m.get(key).count += 1;
  }
  return [...m.values()].sort((a, b) => `${a.kind}|${a.type}`.localeCompare(`${b.kind}|${b.type}`));
}

const EXPECT_META = {
  'YW-1-1': { projectId: 'P-211', subjectCode: 'YW', subjectName: '语文' },
  'YY-0-2': { projectId: 'P-213', subjectCode: 'YY', subjectName: '英语' },
  'SX-4-4': { projectId: 'P-212', subjectCode: 'SX', subjectName: '数学' },
  'WL-3-4': { projectId: 'P-214', subjectCode: 'WL', subjectName: '物理' },
  'HX-1-2': { projectId: 'P-215', subjectCode: 'HX', subjectName: '化学' },
  'SW-1-2': { projectId: 'P-216', subjectCode: 'SW', subjectName: '生物' },
};
const SECTION_ORDER = ['YW-1-1', 'YY-0-2', 'SX-4-4', 'WL-3-4', 'HX-1-2', 'SW-1-2'];

// 1) 顶层与来源哈希
eq(inv.schema, 'shouzhong/p200/p210-evidence-unlock-inventory/v1', 'schema');
check(String(inv.nature || '').includes('只读清单') && String(inv.nature || '').includes('不关闭任何格'), 'nature 必须为只读清单且不关闭任何格');
check(inv.closure?.readonlyInventory === true, 'closure.readonlyInventory 应为 true');
check(inv.closure?.closesAnyCell === false, 'closure.closesAnyCell 应为 false');
eq(inv.closure?.closedCells, [], 'closure.closedCells 应为空数组');
check(String(inv.closure?.note || '').includes('不关闭任何格'), 'closure.note 应写明不关闭任何格');
eq(inv.summary?.closedCells, 0, 'summary.closedCells 应为 0');
check(inv.summary?.allCellsClosed === false, 'summary.allCellsClosed 应为 false');

const sourceAbs = {
  questionMap: path.join(WS, 'content/learning/question-map.json'),
  admissionStatus: path.join(WS, 'content/learning/admission-status.json'),
  types: path.join(WS, 'content/learning/types.json'),
  quizBanksDir: path.join(WS, 'content/quiz/banks'),
  closeoutProposal: path.join(PROJ, '回执/P-200/proposals/20261230-P210六科接口缺口关闭清单.md'),
  closeoutJson: path.join(PROJ, '回执/P-200/subagents/P206回填源级方案-20261230/p210-six-subject-interface-gap-closeout/p210-six-subject-interface-gap-closeout.json'),
};
for (const [k, p] of Object.entries(sourceAbs)) check(fs.existsSync(p), `source 存在: ${k} -> ${p}`);
const allowAppendedCloseout = process.argv.includes('--allow-appended-closeout');
for (const [k, p] of Object.entries(sourceAbs)) {
  if (['questionMap', 'admissionStatus', 'types', 'closeoutProposal', 'closeoutJson'].includes(k)) {
    if (k === 'closeoutProposal' && allowAppendedCloseout) {
      check(inv.sourceHashes?.[k] === sha256(p) || readText(p).includes('## 11. 18:44 冲刺追加'), `sourceHashes.${k}`);
    } else {
      eq(inv.sourceHashes?.[k], sha256(p), `sourceHashes.${k}`);
    }
  }
}
eq(inv.globalFacts?.questionMapCounts, q.counts, 'globalFacts.questionMapCounts 与源一致');
eq(inv.globalFacts?.admissionStatusCounts, admission.counts, 'globalFacts.admissionStatusCounts 与源一致');
eq(inv.globalFacts?.entriesCount, q.entries.length, 'globalFacts.entriesCount');
const unmappedBySubject = {};
for (const e of q.unmapped || []) unmappedBySubject[e.subject || '?'] = (unmappedBySubject[e.subject || '?'] || 0) + 1;
eq(sortObj(inv.globalFacts?.unmappedBySubject), sortObj(unmappedBySubject), 'globalFacts.unmappedBySubject');
const qcmExists = fs.existsSync(path.join(WS, 'content/knowledge/exam-structured/question-card-map.json'));
eq(inv.globalFacts?.questionCardMapExists, qcmExists, 'globalFacts.questionCardMapExists 与真实文件一致');
check(String(inv.globalFacts?.examChainConclusion || '').includes('0/6') && String(inv.globalFacts?.examChainConclusion || '').includes('未通'), 'globalFacts.examChainConclusion 应明确 0/6 未通');
check(String(inv.globalFacts?.examChainConclusion || '').includes('12') && String(inv.globalFacts?.examChainConclusion || '').includes('待核'), 'globalFacts.examChainConclusion 应写明 12 候选待核');

// 2) 六节齐全与顺序
eq(inv.subjects?.length, 6, 'subjects 应为 6 节');
eq(inv.subjects?.map((s) => s.sectionId), SECTION_ORDER, '六节顺序/集合');
const seenSec = new Set();
const recomputed = {};

for (const s of inv.subjects || []) {
  const sec = s.sectionId;
  const meta = EXPECT_META[sec];
  const closeSubj = closeout.subjects.find((x) => x.sectionId === sec);
  check(!seenSec.has(sec), `${sec} 不重复`);
  seenSec.add(sec);
  check(!!meta, `${sec} 是六节之一`);
  if (!meta) continue;
  eq(s.projectId, meta.projectId, `${sec} projectId`);
  eq(s.subjectCode, meta.subjectCode, `${sec} subjectCode`);
  eq(s.subjectName, meta.subjectName, `${sec} subjectName`);
  check(!!closeSubj, `${sec} closeout 有对应节`);
  eq(s.sectionTitle, closeSubj.sectionTitle, `${sec} sectionTitle 与 closeout 一致`);
  eq(s.book, closeSubj.book, `${sec} book 与 closeout 一致`);

  const entries = q.entries.filter((e) => e.secId === sec).sort((a, b) => a.id.localeCompare(b.id));
  const active = entries.filter((e) => e.status === 'active');
  const nr = entries.filter((e) => e.status === 'needs-repair');
  const qu = entries.filter((e) => e.status === 'quarantined');
  const other = entries.filter((e) => !['active', 'needs-repair', 'quarantined'].includes(e.status));
  recomputed[sec] = { total: entries.length, active: active.length, needsRepair: nr.length, quarantined: qu.length, activeObjective: active.filter((e) => { const b = banks.get(e.id); return !!b && OBJECTIVE_KINDS.has(b.kind); }).length };
  check(other.length === 0, `${sec} 不应有未枚举状态（实得 ${other.length}）`);

  const qm = s.questionMap || {};
  eq(qm.source, 'content/learning/question-map.json', `${sec} questionMap.source`);
  eq(qm.secIdKeyPresentInCountsBySection, Object.prototype.hasOwnProperty.call(q.counts.bySection || {}, sec), `${sec} bySection 键存在性`);
  eq(qm.total, entries.length, `${sec} 挂题总数与 question-map 一致`);
  eq(qm.active, active.length, `${sec} active 数与 question-map 一致`);
  eq(qm.needsRepair, nr.length, `${sec} needs-repair 数与 question-map 一致`);
  eq(qm.quarantined, qu.length, `${sec} quarantined 数与 question-map 一致`);
  eq(qm.statusCounts, { active: active.length, 'needs-repair': nr.length, quarantined: qu.length }, `${sec} statusCounts 一致`);
  eq(qm.activeIds, active.map((e) => e.id), `${sec} activeIds 与 question-map 一致`);
  eq(qm.needsRepairIds, nr.map((e) => e.id), `${sec} needsRepairIds 与 question-map 一致`);
  eq(qm.quarantinedIds, qu.map((e) => e.id), `${sec} quarantinedIds 与 question-map 一致`);
  check(new Set(qm.activeIds || []).size === (qm.activeIds || []).length, `${sec} activeIds 无重复`);
  check(new Set(qm.needsRepairIds || []).size === (qm.needsRepairIds || []).length, `${sec} needsRepairIds 无重复`);
  for (const id of qm.activeIds || []) {
    const e = q.entries.find((x) => x.id === id);
    check(!!e && e.secId === sec && e.status === 'active', `${sec} active 题号 ${id} 必须确实属于本节且 status=active`);
  }
  for (const id of qm.needsRepairIds || []) {
    const e = q.entries.find((x) => x.id === id);
    check(!!e && e.secId === sec && e.status === 'needs-repair', `${sec} needs-repair 题号 ${id} 必须确实属于本节且 status=needs-repair`);
  }
  for (const id of qm.quarantinedIds || []) {
    const e = q.entries.find((x) => x.id === id);
    check(!!e && e.secId === sec && e.status === 'quarantined', `${sec} quarantined 题号 ${id} 必须确实属于本节且 status=quarantined`);
  }

  // needs-repair 缺陷分布与题号
  const defectMap = new Map();
  for (const e of nr) {
    const defects = [...new Set(e.statusDefects || [])].sort();
    const key = defects.length ? defects.join('+') : '(none)';
    if (!defectMap.has(key)) defectMap.set(key, { defectKey: key, defects, count: 0, questionIds: [] });
    const g = defectMap.get(key);
    g.count += 1;
    g.questionIds.push(e.id);
  }
  const expDefects = [...defectMap.values()].sort((a, b) => a.defectKey.localeCompare(b.defectKey));
  eq(qm.needsRepairDefects, expDefects, `${sec} needsRepairDefects 与 question-map 一致`);
  check(qm.needsRepairDefects.every((d) => d.count === d.questionIds.length), `${sec} 每个缺陷组 count 应等于题号数`);
  check(qm.needsRepairDefects.reduce((n, d) => n + d.count, 0) === nr.length, `${sec} 缺陷计数合计应等于 needs-repair 总数`);
  const coveredIds = qm.needsRepairDefects.flatMap((d) => d.questionIds).sort((a, b) => a.localeCompare(b));
  eq(coveredIds, sortIds(qm.needsRepairIds), `${sec} 缺陷组题号并集应等于 needs-repair 题号集合`);
  for (const d of qm.needsRepairDefects) {
    for (const id of d.questionIds) {
      const e = q.entries.find((x) => x.id === id);
      check(!!e && e.secId === sec && e.status === 'needs-repair', `${sec} 缺陷题号 ${id} 应属于本节 needs-repair`);
      check(e && [...new Set(e.statusDefects || [])].sort().join('+') === d.defectKey, `${sec} 缺陷题号 ${id} 的 defects 与分组一致`);
    }
  }
  if (nr.length > 0) {
    eq(expDefects.map((d) => d.defectKey), ['missing-answer+missing-solution'], `${sec} needs-repair 缺陷应全为 missing-answer+missing-solution`);
    eq(expDefects[0].defects, ['missing-answer', 'missing-solution'], `${sec} 缺陷明细`);
  }

  // 题库 evidence
  eq(qm.needsRepairBankEvidence, bankKindGroups(nr), `${sec} needsRepairBankEvidence 与 banks 一致`);
  for (const e of entries) check(banks.has(e.id), `${sec} 题号 ${e.id} 应能在 content/quiz/banks/* 找到（否则须显式标待核）`);
  for (const e of nr) {
    const b = banks.get(e.id);
    if (b) {
      if ((e.statusDefects || []).includes('missing-answer')) check(b.hasAnswer === false, `${sec} ${e.id} bank hasAnswer 应为 false`);
      if ((e.statusDefects || []).includes('missing-solution')) check(b.hasSolution === false, `${sec} ${e.id} bank hasSolution 应为 false`);
    }
  }

  // admission-status 一致性
  for (const e of entries) {
    const st = admission.statuses[e.id];
    check(!!st, `${sec} admission-status 应含 ${e.id}`);
    if (st) {
      eq(st.status, e.status, `${sec} admission-status 状态一致: ${e.id}`);
      eq([...(st.statusDefects || [])].sort(), [...(e.statusDefects || [])].sort(), `${sec} admission-status 缺陷一致: ${e.id}`);
    }
  }
  check(qm.admissionStatusConsistent === true && qm.admissionMismatchCount === 0, `${sec} admissionStatusConsistent 应为 true/0`);

  // active 客观题
  const oa = s.objectiveActive || {};
  const recomputedObjective = active.filter((e) => { const b = banks.get(e.id); return !!b && OBJECTIVE_KINDS.has(b.kind); }).length;
  eq(oa.count, recomputedObjective, `${sec} active 客观数（按 banks kind ∈ choice/multi）`);
  eq(oa.count, 0, `${sec} 当前 active 客观数应为 0`);
  eq(oa.activeTotal, active.length, `${sec} activeTotal`);
  eq(oa.nonObjectiveActiveCount, active.length - recomputedObjective, `${sec} nonObjectiveActiveCount`);
  eq(oa.objectiveEligibleKinds, ['choice', 'multi'], `${sec} objectiveEligibleKinds`);
  eq(oa.mapHasKindField, false, `${sec} mapHasKindField 应为 false（question-map 无 kind）`);
  eq(oa.bankKinds, bankKindGroups(active), `${sec} active bankKinds 与 banks 一致`);
  check(String(oa.reviewStatus || '').length > 0, `${sec} objectiveActive.reviewStatus 必填`);
  if (sec === 'SX-4-4') {
    eq(active.length, 29, 'SX-4-4 active 数应为 29');
    check(oa.bankKinds.every((g) => g.kind === 'exercise'), 'SX-4-4 active 29 条 bank kind 应全为 exercise（教材习题非客观）');
    check(String(oa.reviewStatus).includes('待核') && String(oa.closeoutFact).includes('主观'), 'SX-4-4 须引用既有 closeout 结论标明 active 客观=0 且 kind 口径待核');
  } else if (active.length === 0) {
    eq(oa.bankKinds, [], `${sec} 无 active 时 bankKinds 应为空`);
  }

  // types / sample / closeout gaps
  eq(s.typesDefined, !!types.sections[sec], `${sec} typesDefined 与 types.json 一致`);
  eq(s.typesCount, types.sections[sec] ? (types.sections[sec].types || []).length : 0, `${sec} typesCount`);
  eq(s.sample, closeSubj.sample, `${sec} sample 与 closeout 一致`);
  eq(s.closeoutGaps, closeSubj.gaps, `${sec} closeoutGaps 与 closeout 一致`);

  // examChain 口径
  const ec = s.examChain || {};
  check(String(ec.status || '').includes('外部待闭') && String(ec.status || '').includes('未通') && !String(ec.status || '').includes('已通'), `${sec} examChain.status 必须为未通/外部待闭`);
  eq(ec.confirmed, false, `${sec} examChain.confirmed=false`);
  eq(ec.usableAfterBackfill, false, `${sec} examChain.usableAfterBackfill=false`);
  eq(ec.directHitNow, false, `${sec} examChain.directHitNow=false`);
  eq(ec.questionIdMapping, false, `${sec} examChain.questionIdMapping=false`);
  eq(ec.reviewStatus, '待核', `${sec} examChain.reviewStatus=待核`);
  eq(ec.primary, closeSubj.examChain.primary, `${sec} examChain.primary 与 closeout 一致`);
  eq(ec.candidates, closeSubj.examChain.candidates, `${sec} examChain.candidates 与 closeout 一致`);
  eq(ec.questionCardMapPath, 'content/knowledge/exam-structured/question-card-map.json', `${sec} questionCardMapPath`);
  eq(ec.questionCardMapExists, qcmExists, `${sec} questionCardMapExists 与真实文件一致`);
  check(ec.candidates.includes(ec.primary), `${sec} primary 应在 candidates 中`);

  // unlock path 口径
  const up = s.unlockPath || {};
  for (const k of ['repairOrAdmit', 'objectiveAdmission', 'questionCardMap', 'runtimeAttempt', 'relearnDependency']) {
    const it = up[k];
    check(!!it, `${sec} unlockPath 缺 ${k}`);
    if (it) {
      check(String(it.owner || '').length > 0, `${sec} unlockPath.${k}.owner 必填`);
      check(String(it.request || '').length > 0, `${sec} unlockPath.${k}.request 必填`);
      check(String(it.acceptance || '').length > 0, `${sec} unlockPath.${k}.acceptance 必填`);
      const st = String(it.status || '');
      check((st.includes('待核') || st.includes('待闭')) && !st.includes('已闭') && !st.includes('已完成') && !st.includes('已通'), `${sec} unlockPath.${k}.status 必须是待核/待闭且不得写已闭/已完成/已通（实际：${st}）`);
    }
  }
  check(/P-400|P-402/.test(up.repairOrAdmit?.owner || ''), `${sec} repairOrAdmit.owner 应含 P-400 或 P-402`);
  if (nr.length > 0) check(/P-402/.test(up.repairOrAdmit?.owner || ''), `${sec} 有 needs-repair 时 repairOrAdmit.owner 应含 P-402`);
  check(/P-401/.test(up.objectiveAdmission?.owner || ''), `${sec} objectiveAdmission.owner 应含 P-401`);
  if (sec === 'SX-4-4') {
    check(/P-203/.test(up.objectiveAdmission?.owner || '') && String(up.objectiveAdmission?.request || '').includes('25'), 'SX-4-4 objectiveAdmission 应指向 P-203 25 道候选');
    check(String(up.objectiveAdmission?.request || '').includes('sx44-objective-samples-20plus.json'), 'SX-4-4 objectiveAdmission 应引用候选文件');
  }
  if (nr.length > 0) {
    check(String(up.repairOrAdmit?.request || '').includes('missing-answer') && String(up.repairOrAdmit?.request || '').includes('missing-solution'), `${sec} repairOrAdmit 应写明缺 missing-answer+missing-solution`);
  }
  check(/P-206/.test(up.questionCardMap?.owner || '') && /P-300/.test(up.questionCardMap?.owner || ''), `${sec} questionCardMap.owner 应含 P-206/P-300`);
  eq(up.questionCardMap?.primaryCandidate, ec.primary, `${sec} questionCardMap.primaryCandidate 与 examChain.primary 一致`);
  eq(up.questionCardMap?.candidates, ec.candidates, `${sec} questionCardMap.candidates 与 examChain 一致`);
  check(/P-401/.test(up.runtimeAttempt?.owner || ''), `${sec} runtimeAttempt.owner 应含 P-401`);
  check(/P-201/.test(up.relearnDependency?.owner || '') && /P-204/.test(up.relearnDependency?.owner || ''), `${sec} relearnDependency.owner 应含 P-201/P-204`);
  check(String(s.closureEffect || '').includes('不关闭任何格'), `${sec} closureEffect 应写明不关闭任何格`);

  // MD 逐科一致性
  const headingRe = new RegExp(`^###\\s+\\d+\\.\\d+\\s+${sec}\\s+`, 'm');
  check(headingRe.test(md), `MD 缺 ${sec} 小节标题`);
  const hm = md.match(new RegExp(`^###\\s+\\d+\\.\\d+\\s+${sec}\\s+[\\s\\S]*?(?=^###\\s+|^##\\s+|\\z)`, 'm'));
  const block = hm ? hm[0] : '';
  check(block.length > 0, `MD ${sec} 小节能定位`);
  if (block) {
    const m = block.match(/- question-map：total=(\d+)｜active=(\d+)｜needs-repair=(\d+)｜quarantined=(\d+)/);
    check(!!m, `MD ${sec} 缺 question-map 计数行`);
    if (m) eq([Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])], [qm.total, qm.active, qm.needsRepair, qm.quarantined], `MD ${sec} question-map 计数与 JSON 一致`);
    const expDefectLine = qm.needsRepairDefects.length ? qm.needsRepairDefects.map((d) => `\`${d.defectKey}\` × ${d.count}`).join('；') : '无（0 条）';
    check(block.includes(`- needs-repair 缺陷分布：${expDefectLine}`), `MD ${sec} 缺陷分布与 JSON 一致`);
    const idLineM = block.match(/- needs-repair 具体题号（全部 (\d+) 条）：(.+)/);
    check(!!idLineM, `MD ${sec} 缺 needs-repair 题号行`);
    if (idLineM) {
      eq(Number(idLineM[1]), qm.needsRepairIds.length, `MD ${sec} 题号条数`);
      const mdIds = [...idLineM[2].matchAll(/`([^`]+)`/g)].map((x) => x[1]);
      if (qm.needsRepairIds.length === 0) check(idLineM[2].trim() === '无', `MD ${sec} 无 needs-repair 时应写“无”`);
      else eq(mdIds, qm.needsRepairIds, `MD ${sec} needs-repair 题号与 JSON 一致`);
    }
    const objM = block.match(/- 可判客观题 active：(\d+)/);
    check(!!objM, `MD ${sec} 缺可判客观题 active 行`);
    if (objM) eq(Number(objM[1]), oa.count, `MD ${sec} active 客观数与 JSON 一致`);
    check(block.includes('待核'), `MD ${sec} 应含待核口径`);
    check(block.includes('不关闭任何格'), `MD ${sec} 应写明不关闭任何格`);
    check(block.includes('P-206') && block.includes('P-300') && block.includes('P-201') && block.includes('P-204'), `MD ${sec} 应列出 P-206/P-300/P-201/P-204 owner`);
  }
}

// 3) 总结与 MD 总表
const calc = {
  sections: 6,
  totalQuestions: Object.values(recomputed).reduce((n, x) => n + x.total, 0),
  active: Object.values(recomputed).reduce((n, x) => n + x.active, 0),
  needsRepair: Object.values(recomputed).reduce((n, x) => n + x.needsRepair, 0),
  quarantined: Object.values(recomputed).reduce((n, x) => n + x.quarantined, 0),
  activeObjective: Object.values(recomputed).reduce((n, x) => n + x.activeObjective, 0),
  activeNonObjective: Object.values(recomputed).reduce((n, x) => n + x.active - x.activeObjective, 0),
};
eq(inv.summary, { ...calc, closedCells: 0, allCellsClosed: false }, 'summary 与逐科重算合计一致');
eq(calc.totalQuestions, 59, '六节挂题合计应为 59');
eq(calc.active, 29, '六节 active 合计应为 29');
eq(calc.needsRepair, 30, '六节 needs-repair 合计应为 30');
eq(calc.quarantined, 0, '六节 quarantined 合计应为 0');
eq(calc.activeObjective, 0, '六节 active 客观合计应为 0');
eq(calc.activeNonObjective, 29, '六节 active 非客观合计应为 29');

const tableRows = md.split(/\r?\n/).filter((l) => /^\|\s*(YW-1-1|YY-0-2|SX-4-4|WL-3-4|HX-1-2|SW-1-2)\s*\|/.test(l));
eq(tableRows.length, 6, 'MD 总盘应有 6 行逐科数据');
for (const row of tableRows) {
  const cells = row.split('|').slice(1, -1).map((c) => c.trim());
  const sec = cells[0];
  const s = inv.subjects.find((x) => x.sectionId === sec);
  check(!!s, `MD 总表行 ${sec} 对应 JSON 节`);
  if (s) {
    eq(cells.slice(0, 3), [s.sectionId, s.subjectName, s.projectId], `MD 总表 ${sec} 身份列`);
    eq(cells.slice(3, 9).map(Number), [s.questionMap.total, s.questionMap.active, s.questionMap.needsRepair, s.questionMap.quarantined, s.objectiveActive.count, s.objectiveActive.nonObjectiveActiveCount], `MD 总表 ${sec} 计数与 JSON 一致`);
  }
}
const totalRow = md.split(/\r?\n/).find((l) => l.startsWith('| **合计** |'));
check(!!totalRow, 'MD 总盘应有合计行');
if (totalRow) {
  const cells = totalRow.split('|').slice(1, -1).map((c) => c.replace(/\*/g, '').trim());
  eq(cells.slice(3, 9).map(Number), [calc.totalQuestions, calc.active, calc.needsRepair, calc.quarantined, calc.activeObjective, calc.activeNonObjective], 'MD 合计行与 JSON 合计一致');
}
check(md.includes('只读清单，不关闭任何格') || md.includes('**只读清单，不关闭任何格**'), 'MD 应写明只读清单不关闭任何格');
check(md.includes('exam chain') && md.includes('未通'), 'MD 应写明 exam chain 未通');
check(md.includes('active 客观=0') || md.includes('active 客观=0'), 'MD 应写明 active 客观=0 口径');

// 输出
const summary = inv.summary;
console.log(`check-p210-evidence-unlock-inventory: ${failures.length === 0 ? 'PASS' : 'FAIL'} ${passed}/${total}${failures.length ? `（失败 ${failures.length}）` : ''}`);
for (const s of inv.subjects) {
  console.log(` - ${s.sectionId} → ${s.projectId}（${s.subjectName}）：total=${s.questionMap.total} active=${s.questionMap.active} needs-repair=${s.questionMap.needsRepair} quarantined=${s.questionMap.quarantined}｜active 客观=${s.objectiveActive.count}｜needs-repair 缺陷=${s.questionMap.needsRepairDefects.map((d) => `${d.defectKey}×${d.count}`).join('；') || '无'}｜examChain=${s.examChain.status}`);
}
console.log(` - 合计：total=${summary.totalQuestions} active=${summary.active} needs-repair=${summary.needsRepair} quarantined=${summary.quarantined} active 客观=${summary.activeObjective} active 非客观=${summary.activeNonObjective}｜closedCells=${summary.closedCells}｜allCellsClosed=${summary.allCellsClosed}`);
if (failures.length) {
  for (const f of failures) console.log(' - FAIL: ' + f);
  process.exit(1);
}
process.exit(0);
