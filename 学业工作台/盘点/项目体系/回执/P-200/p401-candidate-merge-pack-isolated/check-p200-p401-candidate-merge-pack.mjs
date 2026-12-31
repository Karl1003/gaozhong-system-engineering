import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WB = 'E:/高中系统工程/学业工作台';
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const sha256 = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
let pass = 0;
const failures = [];
function check(cond, name, detail = '') {
  if (cond) { pass += 1; console.log(`PASS ${pass} ${name}`); }
  else { failures.push(`${name}${detail ? ' — ' + detail : ''}`); console.log(`FAIL ${name}${detail ? ' — ' + detail : ''}`); }
}

const report = readJson(path.join(HERE, '20261231-P401候选合并包隔离试跑报告.json'));
const types = readJson(path.join(HERE, 'candidate-types.json'));
const map = readJson(path.join(HERE, 'candidate-map.json'));
const qmap = readJson(path.join(HERE, 'candidate-question-map.json'));
const rel163 = readJson(path.join(HERE, 'candidate-question-relations-163.json'));
const liveTypes = readJson(path.join(WB, 'content/learning/types.json'));
const liveMap = readJson(path.join(WB, 'content/knowledge/map.json'));
const liveQmap = readJson(path.join(WB, 'content/learning/question-map.json'));
const p15 = readJson(path.join(HERE, '20261231-P200-P401候选包-v15安全投影.json'));
const p16 = readJson(path.join(HERE, '20261231-P200-P401候选包-v16安全投影.json'));

check(report.status === 'ISOLATED_VERIFIED', '报告状态 ISOLATED_VERIFIED', report.status);
check(report.summary.targetQuestions === 160, '目标题数 160');
check(report.summary.targetMapped === 160 && report.summary.targetFailures === 0, '160/160 候选题映射成功且无失败');
check(report.summary.aliasRulesAdded === 104, '新增精确别名规则 104 条', String(report.summary.aliasRulesAdded));
check(Object.values(report.summary.aliasesAddedBySubject).reduce((a, b) => a + b, 0) === 104, '分学科别名规则数合计 104');

check(Object.keys(types.sections).length === 112, '候选 types 节数 112');
check(Object.values(types.sections).reduce((n, s) => n + s.types.length, 0) === 250, '候选 types 题型数 250');
check(Object.keys(liveTypes.sections).length === 58, 'live types 节数仍 58');
check(map.subjects.reduce((n, s) => n + s.chapters.length, 0) === 41, '候选 map 章数 41');
check(map.subjects.reduce((n, s) => n + s.chapters.reduce((m, c) => m + c.sections.length, 0), 0) === 212, '候选 map 节数 212');
const nodeCount = map.subjects.reduce((n, s) => n + s.chapters.reduce((m, c) => m + c.sections.reduce((k, sec) => k + sec.nodes.filter((x) => x && x.k).length, 0), 0), 0);
check(nodeCount === 1034 && map.counts.nodes === 1034, '候选 map 节点数 1034 且 counts 一致', String(nodeCount));
check(map.counts.chapters === 41 && map.counts.sections === 212 && map.counts.subjects === 6, '候选 map counts 章/节/科一致');

const liveSecIds = new Set(liveMap.subjects.flatMap((s) => s.chapters.flatMap((c) => c.sections.map((x) => x.id))));
for (const sub of ['SX', 'WL', 'HX', 'SW']) {
  const ch = map.subjects.find((s) => s.code === sub).chapters.find((c) => c.id === `${sub}-EXAM`);
  check(!!ch && ch.sections.length > 0, `${sub}-EXAM 候选章存在`);
}
for (const sub of ['YW', 'YY']) {
  const ch = map.subjects.find((s) => s.code === sub).chapters.find((c) => c.id === `${sub}-EXAM`);
  check(!!ch && ch.sections.length === (sub === 'YW' ? 7 : 5), `${sub}-EXAM 提案章存在且节数正确`);
}
const newSecIds = [...new Set(map.subjects.flatMap((s) => s.chapters.flatMap((c) => c.sections.map((x) => x.id))))].filter((id) => !liveSecIds.has(id));
check(newSecIds.length === 54, '候选新增 54 节且无与 live 冲突', String(newSecIds.length));

const liveEntries = Object.fromEntries(liveQmap.entries.map((e) => [e.id, e]));
const candEntries = Object.fromEntries(qmap.entries.map((e) => [e.id, e]));
check(qmap.counts.mapped === 975, '候选 question-map mapped=975');
check(qmap.counts.unmapped === 5, '候选 question-map unmapped=5');
check(qmap.counts.byStatus.active === 32 && qmap.counts.byStatus['needs-repair'] === 771 && qmap.counts.byStatus.quarantined === 12 && qmap.counts.byStatus.unmarked === 160, '候选准入状态分布 32/771/12/160');
check(qmap.counts.byLevel.A === 800 && qmap.counts.byLevel.B === 12 && qmap.counts.byLevel.C === 163, '候选层级分布 A800/B12/C163');

const gkLive = Object.keys(liveEntries).filter((id) => id.startsWith('GK2026-'));
const gkCand = Object.keys(candEntries).filter((id) => id.startsWith('GK2026-'));
check(gkLive.length === 3, 'live 仍仅 3 条 GK2026 关系');
check(gkCand.length === 163, '候选 163 条 GK2026 关系齐全');
const unmarkedTargets = gkCand.filter((id) => !liveEntries[id]);
check(unmarkedTargets.length === 160 && unmarkedTargets.every((id) => candEntries[id].status === undefined), '新增 160 条均 unmarked（无 status）');
const changedExisting = Object.keys(liveEntries).filter((id) => JSON.stringify(liveEntries[id]) !== JSON.stringify(candEntries[id]));
check(changedExisting.length === 0, '既有 815 条关系逐字节语义未变', changedExisting.slice(0, 3).join(','));
const extra = candEntries && Object.keys(candEntries).filter((id) => !liveEntries[id] && !id.startsWith('GK2026-'));
check(extra.length === 0, '无目标题之外的附带挂载', extra.slice(0, 3).join(','));
const gkUnmapped = qmap.unmapped.filter((u) => u.id.startsWith('GK2026-'));
check(gkUnmapped.length === 0, '候选 unmapped 中无 GK2026 残留');
check(report.summary.newUnmapped.length === 1 && report.summary.newUnmapped[0] === 'GK2025-YW-05', '新 unmapped 仅 GK2025-YW-05（YW/YY 首次扫描）');
check(report.summary.resolvedUnmappedCount === 71, '解决原 unmapped 中 71 条 GK2026');

check(Object.keys(rel163).length === 163, 'candidate-question-relations-163 共 163 条');
check(Object.values(rel163).every((r) => r.questionId && r.subject && r.secId && r.typeId && r.unitId === r.secId), '163 条关系字段完整且 unitId=secId');

const hx = types.sections['HX-4-3'];
check(hx.types.length === 5 && hx.types.some((t) => t.id === 'HX-4-3-T4') && hx.types.some((t) => t.id === 'HX-4-3-T5'), 'HX-4-3 新增 T4/T5 两题型');
check(types.aliases.SX.length === 8 + 16 && types.aliases.SX.slice(-8).every((r, i) => JSON.stringify(r) === JSON.stringify(liveTypes.aliases.SX[i])), 'SX 原 8 条别名保留在后且新增 16 条在前');
check(types.aliases.YW.some((r) => r.pattern === '^名篇名句默写（情境式默写）$'), 'YW 别名按 knowledge 精确锚定');
check(types.aliases.YY.length === 11, 'YY 去重后 11 条语篇/题组规则');
check(report.summary.aliasesAddedBySubject.SX === 16 && report.summary.aliasesAddedBySubject.WL === 14 && report.summary.aliasesAddedBySubject.HX === 19 && report.summary.aliasesAddedBySubject.SW === 22 && report.summary.aliasesAddedBySubject.YW === 22 && report.summary.aliasesAddedBySubject.YY === 11, '六科别名规则数 16/14/19/22/22/11');

check(report.isolatedBuild.exitCode === 0, '隔离 build-relations exit 0');
check(report.isolatedBuild.liveFilesUnchanged === true, '隔离构建前后 live 哈希一致');
check(report.isolatedBuild.stdout.includes('112 节 / 250 题型 / 挂题 975'), '隔离构建 stdout 命中 112/250/975');
check(report.isolatedBuild.stdout.includes('active 32 / needs-repair 771 / quarantined 12 / unmarked 160'), '隔离构建 stdout 命中准入 32/771/12/160');
check(report.isolatedBuild.stdout.includes('unmapped 5'), '隔离构建 stdout 命中 unmapped 5');

const liveNow = {
  types: sha256(path.join(WB, 'content/learning/types.json')),
  map: sha256(path.join(WB, 'content/knowledge/map.json')),
  qmap: sha256(path.join(WB, 'content/learning/question-map.json')),
  nodeCard: sha256(path.join(WB, 'content/learning/node-card.json')),
  index: sha256(path.join(WB, '应用/data/learning-index.js'))
};
check(liveNow.types === report.sourceHashes.liveTypes, 'live types.json 未被本包改动');
check(liveNow.map === report.sourceHashes.liveMap, 'live map.json 未被本包改动');
check(liveNow.qmap === report.sourceHashes.liveQuestionMap, 'live question-map.json 未被本包改动');
check(liveNow.nodeCard === report.isolatedBuild.liveHashesAfter['学业工作台/content/learning/node-card.json'], 'live node-card.json 未被本包改动');
check(liveNow.index === report.isolatedBuild.liveHashesAfter['学业工作台/应用/data/learning-index.js'], 'live learning-index.js 未被本包改动');
check(sha256(path.join(HERE, 'candidate-types.json')) === report.candidateHashes.types, 'candidate-types.json 哈希与报告一致');
check(sha256(path.join(HERE, 'candidate-map.json')) === report.candidateHashes.map, 'candidate-map.json 哈希与报告一致');
check(sha256(path.join(HERE, 'candidate-question-map.json')) === report.candidateHashes.questionMap, 'candidate-question-map.json 哈希与报告一致');
check(sha256(path.join(HERE, 'candidate-question-relations-163.json')) === report.candidateHashes.questionRelations163, 'candidate-question-relations-163.json 哈希与报告一致');

check(report.p209.v15.baseline.objectiveAdapted === 0 && report.p209.v15.baseline.verdict === 'BLOCKED_ON_P401_RELATIONS', 'v15 空关系基线 0 可适配且 BLOCKED_ON_P401_RELATIONS');
check(report.p209.v16.baseline.objectiveAdapted === 0 && report.p209.v16.baseline.verdict === 'BLOCKED_ON_P401_RELATIONS', 'v16 空关系基线 0 可适配且 BLOCKED_ON_P401_RELATIONS');
check(p15.verdict === 'OBJECTIVE_PROJECTION_OK' && p15.objective.attempted === 65 && p15.objective.adapted === 65 && p15.objective.rejected === 0, 'v15 候选关系投影 65/65 且 OBJECTIVE_PROJECTION_OK');
check(p16.verdict === 'OBJECTIVE_PROJECTION_OK' && p16.objective.attempted === 10 && p16.objective.adapted === 10 && p16.objective.rejected === 0, 'v16 候选关系投影 10/10 且 OBJECTIVE_PROJECTION_OK');
check(p15.review.held === 1 && p15.review.actionable === 0 && p15.review.projected === 0 && p15.review.heldReasons[0].status === 'passed', 'v15 passed 回炉仍 held=1 且不重投');
check(p16.review.held === 1 && p16.review.actionable === 0 && p16.review.projected === 0 && p16.review.heldReasons[0].status === 'passed', 'v16 passed 回炉仍 held=1 且不重投');
check(p15.subjectiveSelfEval.count === 2 && p15.subjectiveSelfEval.p203Eligible === 0 && p16.subjectiveSelfEval.count === 12 && p16.subjectiveSelfEval.p203Eligible === 0, '主观自评 v15=2 / v16=12 均 p203Eligible=0');
check(p15.objective.events.every((e) => e.questionId && e.event?.refs?.secId && e.event?.refs?.typeId), 'v15 65 条事件均含带 secId/typeId 的 p203 event');
check(p16.objective.events.every((e) => e.questionId && e.event?.refs?.secId && e.event?.refs?.typeId), 'v16 10 条事件均含带 secId/typeId 的 p203 event');

console.log(`\nSUMMARY pass=${pass} fail=${failures.length}`);
if (failures.length) {
  for (const f of failures) console.error(' - ' + f);
  process.exit(1);
}
