import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { buildAll } from './build.mjs';
import {
  V1, V2, V3, V4, GENERATED_AT as AT, PACKAGE_ID, DRAFT_IDS, LOCK_FROZEN, LOCK_UPSTREAM,
  abs, sha256, readJsonAbs, readJson, exists, lockOf, norm
} from './lib/interop-v4.mjs';

const __dirname = abs(V4);
const eqSet = (a, b) => a.length === b.length && [...a].sort().join('|') === [...b].sort().join('|');
const ABS_RE = /(?:^|[^A-Za-z0-9_])[A-Za-z]:[\\/]/;
const upstreamDrift = { count: 0, drifted: [] };
// 基线双锁：lock=frozen（P-209 互通自有层）逐字节严锁；lock=upstream（其他项目活文件）只锁存在，漂移记 upstreamDrift。
function verifyPins(list, label) {
  const bad = [];
  let frozen = 0, upstream = 0;
  for (const f of list) {
    const p = norm(f.path);
    let b;
    try { b = fs.readFileSync(abs(p)); } catch (e) { bad.push(p + ':missing'); continue; }
    const lock = f.lock || lockOf(p);
    if (lock === LOCK_FROZEN) { frozen++; if (b.length !== f.bytes || sha256(b) !== f.sha256) bad.push(p); }
    else {
      upstream++; upstreamDrift.count++;
      if (b.length !== f.bytes || sha256(b) !== f.sha256) upstreamDrift.drifted.push({ path: p, label, snapshot: { bytes: f.bytes, sha256: f.sha256 }, disk: { bytes: b.length, sha256: sha256(b) } });
    }
  }
  return { bad, frozen, upstream };
}

const checks = [];
const ck = (id, name, pass, detail) => checks.push({ id, name, pass: !!pass, detail: detail === undefined ? null : detail });
const run = (args, cwd) => {
  try {
    const stdout = execFileSync(process.execPath, args, { encoding: 'utf8', cwd: cwd || __dirname, timeout: 180000 });
    return { code: 0, stdout, stderr: '' };
  } catch (e) {
    return { code: typeof e.status === 'number' ? e.status : 99, stdout: e.stdout || '', stderr: e.stderr || '' };
  }
};

/* ---------- 0. 基线 pins ---------- */
const pinsPath = abs(V4 + 'channels/_基线-pins-v4.json');
let pins = null;
try { pins = readJsonAbs(pinsPath); } catch (e) { pins = null; }
ck('0.1', '基线 pins 可解析、schema 正确、条目≥30', !!pins && pins.schema === 'p209/interop-v4/baseline-pins' && pins.count >= 30 && pins.files.length === pins.count, pins ? { count: pins.count } : null);
if (pins) {
  const vp = verifyPins(pins.files, 'pins');
  ck('0.2', 'pins 冻结层（P-209 互通自有）bytes+sha256 现算一致；上游活文件只锁存在（漂移记 upstreamDrift，不计 FAIL）', vp.bad.length === 0 && vp.frozen + vp.upstream === pins.files.length, { n: pins.files.length, frozen: vp.frozen, upstream: vp.upstream, bad: vp.bad });
  const has = (p) => pins.files.some((f) => f.path === p);
  ck('0.3', 'pins 含 v1 两主数据', has(V1 + 'data/数据互通索引.json') && has(V1 + 'data/学习吸收层.json'));
  ck('0.4', 'pins 含 v2 六文件（索引/回炉/证据/考法/契约/提案）', ['互通扩展索引-v2.json', '回炉接口桥-v2.json', '证据接口桥-v2.json', '考法接口桥-v2.json', '接口契约-v2.json', '提案-其他项目-v2.json'].every((f) => has(V2 + 'data/' + f)));
  ck('0.5', 'pins 含 v3 七数据文件', ['互通扩展索引-v3.json', '深链接口桥-v3.json', '阶段包接口桥-v3.json', '六科运行桥-v3.json', '工具实验桥-v3.json', '接口契约-v3.json', '提案-其他项目-v3.json'].every((f) => has(V3 + 'data/' + f)));
  ck('0.6', 'pins 含 v4 口径 + 通道规范 + 草案规范', has(V4 + '口径-互通扩展-v4.md') && has(V4 + 'channels/_通道输出规范-v4.md') && has(V4 + 'drafts/_采用草案规范-v4.md'));
  ck('0.7', 'pins 含 C0 通道 channel.json 且含 状态/P-*.json（upstream，≥1）', has(V4 + 'channels/proposal-adoption/channel.json') && pins.files.filter((f) => f.path.startsWith('学业工作台/盘点/项目体系/状态/')).length >= 1, pins.files.filter((f) => f.path.startsWith('学业工作台/盘点/项目体系/状态/')).length);
  const targetPins = pins.files.filter((f) => f.path.includes('P-201') || f.path.includes('P-208') || f.path.includes('question-map') || f.path.includes('stage-pack') || f.path.includes('toolbox') || f.path.includes('plugin.json'));
  ck('0.8', 'pins 含草案 target 文件（≥3）', targetPins.length >= 3, targetPins.length);
  const badLock = pins.files.filter((f) => (f.lock !== LOCK_FROZEN && f.lock !== LOCK_UPSTREAM) || f.lock !== lockOf(f.path)).map((f) => f.path);
  ck('0.9', 'pins 每条带 lock 且与路径归属一致（互通/ 下 → frozen，其余 → upstream）；summary 计数与条目一致', badLock.length === 0 && pins.summary && pins.summary.frozen === pins.files.filter((f) => f.lock === LOCK_FROZEN).length && pins.summary.upstream === pins.files.filter((f) => f.lock === LOCK_UPSTREAM).length && pins.summary.frozen + pins.summary.upstream === pins.count, { badLock: badLock.slice(0, 6), summary: pins.summary || null });
}

/* ---------- 1. 通道 ---------- */
const chDir = abs(V4 + 'channels');
const c0Path = path.join(chDir, 'proposal-adoption', 'channel.json');
const c5Path = path.join(chDir, 'content-resource', 'channel.json');
let c0 = null, c5 = null;
try { c0 = readJsonAbs(c0Path); } catch (e) { c0 = null; }
try { c5 = readJsonAbs(c5Path); } catch (e) { c5 = null; }
ck('1.1', 'C0 通道 channel.json 存在且 schema/channelId/generatedAt 正确', !!c0 && c0.schema === 'p209/interop-v4/channel-v1' && c0.channelId === 'proposal-adoption' && c0.generatedAt === AT && c0.status === 'available-for-consumption');
function verifySources(srcList, label) {
  return verifyPins(srcList || [], label || 'sources');
}
if (c0) {
  const vp0 = verifySources(c0.sources, 'C0 sources');
  ck('1.2', 'C0 sources：冻结层现场重算一致，上游活文件只锁存在（漂移记 upstreamDrift）', vp0.bad.length === 0 && (c0.sources || []).length >= 5, { n: (c0.sources || []).length, frozen: vp0.frozen, upstream: vp0.upstream, bad: vp0.bad });
  const pinSet = new Set(((pins && pins.files) || []).map((f) => f.path));
  const notInPins = (c0.sources || []).map((s) => String(s.path).replace(/\\/g, '/')).filter((p) => !pinSet.has(p));
  ck('1.3', 'C0 sources 全在 pins', notInPins.length === 0, { notInPins });
  const v2p = readJson(V2 + 'data/提案-其他项目-v2.json').proposals.map((p) => p.id);
  const v3p = readJson(V3 + 'data/提案-其他项目-v3.json').proposals.map((p) => p.id);
  const expectedIds = [...v2p, ...v3p];
  const gotIds = (c0.entries || []).map((e) => e.proposalId);
  ck('1.4', 'C0 entries=46 且顺序 = v2(21)+v3(25) 提案 id 原序', c0.entries.length === 46 && expectedIds.length === 46 && gotIds.join('|') === expectedIds.join('|'), { n: c0.entries.length, expected: expectedIds.length });
  const reqKeys = ['proposalId', 'fromVersion', 'to', 'priority', 'title', 'targetState', 'adoption', 'evidence', 'evidenceNote', 'needsFieldDraft', 'draftRef', 'draftWhy'];
  const missing = [];
  for (const e of c0.entries) for (const k of reqKeys) if (!(k in e)) missing.push(e.proposalId + ':' + k);
  ck('1.5', 'C0 每条提案含全部必需字段', missing.length === 0, missing.slice(0, 6));
  const enumOk = c0.entries.every((e) => ['adopted', 'partial', 'not-adopted', 'no-active-window'].includes(e.adoption));
  const cnt = {};
  for (const e of c0.entries) cnt[e.adoption] = (cnt[e.adoption] || 0) + 1;
  const sumOk = Object.values(cnt).reduce((a, b) => a + b, 0) === 46;
  ck('1.6', 'C0 adoption 枚举合法、计数合计=46 且与 summary 一致', enumOk && sumOk && JSON.stringify(cnt) === JSON.stringify(Object.fromEntries(Object.entries(c0.summary.byAdoption || {}).sort())), { cnt, summary: c0.summary.byAdoption });
  const draftSet = new Set(DRAFT_IDS);
  const badDraftRef = c0.entries.filter((e) => e.draftRef !== null && !draftSet.has(e.draftRef));
  const withDraft = c0.entries.filter((e) => e.draftRef).length;
  const needs = c0.entries.filter((e) => e.needsFieldDraft).length;
  ck('1.7', 'C0 draftRef 只指向已登记草案（DRAFT_IDS）、needsFieldDraft≥5、withDraft 与 summary 一致', badDraftRef.length === 0 && needs >= 5 && withDraft === c0.summary.withDraft && withDraft >= 5, { needs, withDraft, badDraftRef: badDraftRef.map((e) => e.proposalId) });
  const c0p = c0.proposals || [];
  ck('1.8', 'C0 gaps≥2、proposals≥2 且 id 以 p209-v4-c0- 开头', (c0.gaps || []).length >= 2 && c0p.length >= 2 && c0p.every((p) => String(p.id).startsWith('p209-v4-c0-')));
  ck('1.9', 'C0 channel.json 无绝对路径', !ABS_RE.test(JSON.stringify(c0)), null);
}
if (c5) {
  ck('1.10', 'C5 content-resource：schema/channelId/generatedAt 正确', c5.schema === 'p209/interop-v4/channel-v1' && c5.channelId === 'content-resource' && c5.generatedAt === AT);
  const vp5 = verifySources(c5.sources, 'C5 sources');
  const pinSet = new Set(((pins && pins.files) || []).map((f) => f.path));
  const notInPins5 = (c5.sources || []).map((s) => norm(s.path)).filter((p) => !pinSet.has(p));
  ck('1.11', 'C5 sources 冻结层现场一致 + 上游只锁存在，且全在 pins', vp5.bad.length === 0 && notInPins5.length === 0 && (c5.sources || []).length >= 3, { n: (c5.sources || []).length, frozen: vp5.frozen, upstream: vp5.upstream, bad: vp5.bad, notInPins5 });
  ck('1.12', 'C5 entries≥20、gaps≥1、proposals≥1（p209-v4-c5-*）', (c5.entries || []).length >= 20 && (c5.gaps || []).length >= 1 && (c5.proposals || []).length >= 1 && c5.proposals.every((p) => String(p.id).startsWith('p209-v4-c5-')));
  ck('1.13', 'C5 channel.json 无绝对路径', !ABS_RE.test(JSON.stringify(c5)), null);
  const au = c5.summary && c5.summary.audits;
  const auRes = au && au.resourceSection, auReg = au && au.typesRegistry, auLab = au && au.sectionLabs, auUn = au && au.unassigned;
  const auOk = !!auRes && typeof auRes.total === 'number' && Array.isArray(auRes.wrongSection) && auRes.wrongSection.length === auRes.wrongSectionCount
    && !!auReg && Array.isArray(auReg.missingInTypes) && auReg.missingInTypes.length === auReg.missingCount && auReg.registeredCount + auReg.missingCount === auReg.mapSectionCount
    && !!auLab && typeof auLab.links === 'number' && Array.isArray(auLab.unboundUnits) && Array.isArray(auLab.unindexedSecIds)
    && !!auUn && typeof auUn.recordCount === 'number' && typeof auUn.staleSourceFileCount === 'number';
  ck('1.14', 'C5 summary.audits 由现盘实时计算（资源↔节对照 / types 登记覆盖 / 实验绑定 / unassigned 源）', auOk, au ? { res: auRes && { total: auRes.total, wrong: auRes.wrongSectionCount }, reg: auReg && { registered: auReg.registeredCount, missing: auReg.missingCount }, labs: auLab && { links: auLab.links, unboundUnits: auLab.unboundUnits.length, unindexed: auLab.unindexedSecIds.length } } : null);
} else {
  ck('1.10', 'C5 content-resource 未建（按口径记 notConnectable / 证据不足）', true, 'not-built');
}

/* ---------- 3. 构建确定性 & 落盘一致 ---------- */
const b1 = buildAll({ write: false });
const b2 = buildAll({ write: false });
ck('3.1', 'buildAll 两遍（write:false）输出逐字节一致', JSON.stringify(b1.files) === JSON.stringify(b2.files));
ck('3.2', 'buildAll problems=[]', b1.problems.length === 0, b1.problems);
const diskDiff = [];
for (const [rel, content] of Object.entries(b1.files)) {
  const p = abs(V4 + rel);
  if (!fs.existsSync(p) || fs.readFileSync(p, 'utf8') !== content) diskDiff.push(rel);
}
ck('3.3', '盘上 data/* 与 reports/build-report.json 与重算逐字节一致', diskDiff.length === 0, diskDiff);
ck('3.4', 'build-report outputs=6 且 files 哈希与盘一致', b1.report.outputs === 6 && b1.report.files.every((f) => exists(f.path) && sha256(fs.readFileSync(abs(f.path))) === f.sha256), { outputs: b1.report.outputs });

/* ---------- 4. 统一查询索引 ---------- */
const u = readJson(V4 + 'data/统一查询索引-v4.json');
const v1i = readJson(V1 + 'data/数据互通索引.json');
const v1l = readJson(V1 + 'data/学习吸收层.json');
const v2i = readJson(V2 + 'data/互通扩展索引-v2.json');
const v3i = readJson(V3 + 'data/互通扩展索引-v3.json');
ck('4.1', '统一索引 schema/version/generatedAt 正确', u.schema === 'p209/interop-unified-index/v4' && u.version === '4.0.0' && u.generatedAt === AT);
ck('4.2', 'byQuestionId=164 且键集=v1 questions', Object.keys(u.byQuestionId).length === 164 && eqSet(Object.keys(u.byQuestionId), v1i.questions.map((q) => q.questionId)), Object.keys(u.byQuestionId).length);
ck('4.3', 'byUnitId=11 且键集=v3 byUnitId', Object.keys(u.byUnitId).length === 11 && eqSet(Object.keys(u.byUnitId), Object.keys(v3i.byUnitId)));
ck('4.4', 'byKnowledgeId=825 且键集=v1 knowledgeCards', Object.keys(u.byKnowledgeId).length === 825 && eqSet(Object.keys(u.byKnowledgeId), v1i.knowledgeCards.map((k) => k.knowledgeCardId)));
ck('4.5', 'byModelId=164 且键集=v1 modelCards', Object.keys(u.byModelId).length === 164 && eqSet(Object.keys(u.byModelId), v1i.modelCards.map((m) => m.id)));
const aliasMap = u.aliases.p206RecordIdToKnowledgeId || {};
ck('4.6', 'aliases p206RecordId→knowledgeId=825 且值全在 byKnowledgeId；反向表=825', Object.keys(aliasMap).length === 825 && Object.values(aliasMap).every((v) => !!u.byKnowledgeId[v]) && Object.keys(u.aliases.knowledgeIdToP206RecordId || {}).length === 825 && Object.entries(u.aliases.knowledgeIdToP206RecordId).every(([k, v]) => aliasMap[v] === k));
ck('4.7', 'lookupKeys 四键计数与视图一致', u.lookupKeys.questionId.count === 164 && u.lookupKeys.unitId.count === 11 && u.lookupKeys.knowledgeId.count === 825 && u.lookupKeys.modelId.count === 164);
const reqQ = ['questionId', 'subject', 'kind', 'scoringMode', 'ids', 'bank', 'recallUnits', 'recallUnitPointers', 'learningCard', 'relearn', 'evidence', 'exam', 'relation', 'unitId', 'unitBridge', 'availability', 'sourceRefs'];
const badQ = [];
for (const [qid, v] of Object.entries(u.byQuestionId)) for (const k of reqQ) if (!(k in v)) badQ.push(qid + ':' + k);
ck('4.8', '164 个题视图含全部必需字段', badQ.length === 0, badQ.slice(0, 6));
const sx06 = u.byQuestionId['GK2026-SX-06'];
ck('4.9', 'GK2026-SX-06：unitId=SX-4-2、unitBridge 非空、live active、证据/回炉可、无深链无卡', sx06.unitId === 'SX-4-2' && !!sx06.unitBridge && sx06.unitBridge.deepLinks === null && sx06.unitBridge.sixCard === null && sx06.relation.liveState === 'active' && sx06.evidence.evidenceEligible === true && sx06.relearn.eligibleForObjectiveRelearn === true && sx06.exam.p206 === null, { unitId: sx06.unitId, live: sx06.relation.liveState });
const sx01 = u.byQuestionId['GK2026-SX-01'];
ck('4.10', 'GK2026-SX-01：unitId=null、unitBridge=null、unmapped、exam.p206=null', sx01.unitId === null && sx01.unitBridge === null && sx01.relation.liveState === 'unmapped' && sx01.exam.p206 === null);
const qvals = Object.values(u.byQuestionId);
ck('4.11', '题有 unitId 恰 3 题、null 161 题、unitSource 全 p401-live-active', qvals.filter((v) => v.unitId).length === 3 && qvals.filter((v) => v.unitId === null).length === 161 && qvals.filter((v) => v.unitId).every((v) => v.unitSource === 'p401-live-active'));
ck('4.12', '交集 0：有 unit 且有深链/有卡/在阶段包 的题均为 0', u.summary.questionCoverage.withUnitAndDeepLinks === 0 && u.summary.questionCoverage.withUnitAndSixCard === 0 && u.summary.questionCoverage.withUnitInStagePack === 0, u.summary.questionCoverage);
const badRecall = qvals.filter((v) => !(v.recallUnits.type.length > 0 && v.recallUnits.question.length > 0 && v.recallUnits.model.length > 0));
const knowLinks = qvals.reduce((a, v) => a + v.recallUnits.knowledge.length, 0);
ck('4.13', '164 题均有 type/question/model 回忆单元；题→knowledge 层合计 0 外键（不伪造）', badRecall.length === 0 && knowLinks === 0, { badRecall: badRecall.length, knowLinks });
const unitIdsLayer = new Set(v1l.judgmentRecallUnits.map((x) => x.id));
const badPtr = [];
for (const v of qvals) for (const p of v.recallUnitPointers) if (!unitIdsLayer.has(p.id) || !p.inLayer) badPtr.push(v.questionId + ':' + p.id);
ck('4.14', 'recallUnitPointers 全部落在 v1 学习吸收层 1234 单元内', badPtr.length === 0 && v1l.judgmentRecallUnits.length === 1234, badPtr.slice(0, 5));
ck('4.15', '回炉资格 113、客观证据资格 113（与 v2 一致）', qvals.filter((v) => v.relearn.eligibleForObjectiveRelearn).length === 113 && qvals.filter((v) => v.evidence.evidenceEligible).length === 113);
const us44 = u.byUnitId['SX-4-4'];
ck('4.16', 'SX-4-4：links 5 / clickable 2 / 有卡 / 在阶段包 / targets 5', us44.p205.linkCount === 5 && us44.deepLinks.clickable === 2 && !!us44.sixCard && us44.stage.inScope === true && us44.targets.length === 5, { l: us44.p205.linkCount, c: us44.deepLinks.clickable, t: us44.targets.length });
const uyy = u.byUnitId['YY-0-2'];
ck('4.17', 'YY-0-2：pairingState=no_pairing、clickable 0、有卡、不在 P-401 sections', uyy.deepLinks.pairingState === 'no_pairing' && uyy.deepLinks.clickable === 0 && !!uyy.sixCard && uyy.section.existsInP401Sections === false);
const us42 = u.byUnitId['SX-4-2'];
ck('4.18', 'SX-4-2：无深链无卡、p209 live 题=1', us42.deepLinks === null && us42.sixCard === null && us42.p209.liveQuestionCount === 1, us42.p209);
ck('4.19', 'unitCoverage：深链 7 / 六科卡 6 / 阶段包 3 / 有 P-209 live 3', u.summary.unitCoverage.deepLinks === 7 && u.summary.unitCoverage.sixCards === 6 && u.summary.unitCoverage.inStagePack === 3 && u.summary.unitCoverage.withP209Live === 3, u.summary.unitCoverage);
const k30 = u.byKnowledgeId['SX-GN-030'];
ck('4.20', 'SX-GN-030：p206RecordId=P206-EXAM-0267、exam 有值、recallUnit 在层、questions=null', k30.p206RecordId === 'P206-EXAM-0267' && k30.exam.recordId === 'P206-EXAM-0267' && k30.recallUnit.present === true && k30.questions === null);
const kvals = Object.values(u.byKnowledgeId);
ck('4.21', '825 知识视图：questions 全 null、exam 全在、recallUnit 全在', kvals.every((k) => k.questions === null) && kvals.filter((k) => k.exam).length === 825 && kvals.filter((k) => k.recallUnit.present).length === 825);
const m01 = u.byModelId['MD-SX-01'];
ck('4.22', 'MD-SX-01：familyId=FAM-SX-154→FAM-SX-STAT、questions 含 GK2026-SX-01、unitId null、recallUnit 在层', m01.familyId === 'FAM-SX-STAT' && m01.questions.some((q) => q.questionId === 'GK2026-SX-01') && m01.questions.every((q) => q.unitId === null) && m01.recallUnit.present === true);
const mvals = Object.values(u.byModelId);
ck('4.23', '模型视图：withRecallUnit=164、题引用合计=164', mvals.filter((m) => m.recallUnit.present).length === 164 && mvals.reduce((a, m) => a + m.questions.length, 0) === 164, { refs: mvals.reduce((a, m) => a + m.questions.length, 0) });
const rc = {
  withUnit: qvals.filter((v) => v.availability.hasUnit).length,
  relearnEligible: qvals.filter((v) => v.availability.hasRelearnEligible).length,
  evidenceEligible: qvals.filter((v) => v.availability.hasEvidenceEligible).length,
  withRecallUnits: qvals.filter((v) => v.availability.hasRecallUnits).length,
  relationActive: qvals.filter((v) => v.relation && v.relation.liveState === 'active').length,
  examLinked: qvals.filter((v) => v.exam && v.exam.p206).length
};
ck('4.24', 'summary.questionCoverage 与视图重算一致', rc.withUnit === u.summary.questionCoverage.withUnit && rc.relearnEligible === u.summary.questionCoverage.relearnEligible && rc.evidenceEligible === u.summary.questionCoverage.evidenceEligible && rc.withRecallUnits === u.summary.questionCoverage.withRecallUnits && rc.relationActive === u.summary.questionCoverage.relationActive && rc.examLinked === 0, rc);
const badSrc = (u.sources || []).filter((s) => !exists(s.path) || sha256(fs.readFileSync(abs(s.path))) !== s.sha256);
ck('4.25', '统一索引 sources 11 条哈希与盘一致', (u.sources || []).length === 11 && badSrc.length === 0, badSrc.map((s) => s.path));
ck('4.26', '统一索引全文（全量 JSON，非片段）无盘符绝对路径', !ABS_RE.test(JSON.stringify(u)) && !/(E:\\\\|E:\/)/.test(JSON.stringify(u.sources)), null);
const badStage = [];
for (const [uid, v] of Object.entries(u.byUnitId)) {
  const s = v.stage;
  if (!s || typeof s.inScope !== 'boolean' || !Array.isArray(s.stageIds) || !Array.isArray(s.tiers)) { badStage.push(uid + ':shape'); continue; }
  if (!s.inScope && (s.stageId !== null || s.stageIds.length || s.tiers.length)) badStage.push(uid + ':scope-out-with-stage');
  if (s.inScope && (s.stageId === null ? s.stageIds.length !== 1 : !s.stageIds.includes(s.stageId))) badStage.push(uid + ':scope-in-bad-id');
  if (s.stageId !== null && !s.stageIds.includes(s.stageId)) badStage.push(uid + ':stageId-not-in-stageIds');
}
const inScopeUnits = Object.values(u.byUnitId).filter((v) => v.stage.inScope);
ck('4.27', 'stage 指针不外泄：inScope=false 的节 stageId=null 且 stageIds/tiers 空；inScope=true 的 stageId ∈ stageIds（inScope 节数=3）', badStage.length === 0 && inScopeUnits.length === 3 && inScopeUnits.every((v) => v.stage.stageId && v.stage.stageIds.includes(v.stage.stageId)), { badStage: badStage.slice(0, 6), inScope: inScopeUnits.map((v) => v.unitId + ':' + v.stage.stageId) });

/* ---------- 5. 提案采纳账 ---------- */
const acc = readJson(V4 + 'data/提案采纳账-v4.json');
const v2pv = readJson(V2 + 'data/提案-其他项目-v2.json').proposals.map((p) => p.id);
const v3pv = readJson(V3 + 'data/提案-其他项目-v3.json').proposals.map((p) => p.id);
ck('5.1', '采纳账 schema 正确、total=46', acc.schema === 'p209/interop-v4/proposal-adoption-account' && acc.summary.total === 46 && acc.entries.length === 46);
ck('5.2', '采纳账 entries 顺序 = v2(21)+v3(25)', acc.entries.map((e) => e.proposalId).join('|') === [...v2pv, ...v3pv].join('|'));
const accCnt = {};
for (const e of acc.entries) accCnt[e.adoption] = (accCnt[e.adoption] || 0) + 1;
ck('5.3', '采纳账 byAdoption 合计 46 且与重算一致；byTo 合计 46', Object.values(acc.summary.byAdoption).reduce((a, b) => a + b, 0) === 46 && JSON.stringify(Object.fromEntries(Object.entries(accCnt).sort())) === JSON.stringify(Object.fromEntries(Object.entries(acc.summary.byAdoption).sort())) && Object.values(acc.summary.byTo).reduce((a, b) => a + b, 0) === 46);
ck('5.4', '采纳账每条有 evidence 数组与 evidenceNote、adoption 枚举合法', acc.entries.every((e) => Array.isArray(e.evidence) && typeof e.evidenceNote === 'string' && e.evidenceNote.length > 0 && ['adopted', 'partial', 'not-adopted', 'no-active-window'].includes(e.adoption)));
const accWithDraft = acc.entries.filter((e) => e.draftRef).length;
ck('5.5', '采纳账 needsFieldDraft≥5、withDraft≥5、draftRef ⊆ DRAFT_IDS（' + DRAFT_IDS.length + ' 份）、与 summary 一致', acc.summary.needsFieldDraft >= 5 && accWithDraft >= 5 && accWithDraft === acc.summary.withDraft && acc.entries.every((e) => e.draftRef === null || DRAFT_IDS.includes(e.draftRef)), { needs: acc.summary.needsFieldDraft, withDraft: accWithDraft });
ck('5.6', '采纳账 source.file 哈希 = 盘上 C0 channel.json', acc.source && acc.source.file && sha256(fs.readFileSync(abs(acc.source.file.path))) === acc.source.file.sha256);
ck('5.7', '采纳账 byTo 含 P-401/P-205/P-210/P-208/P-200/P-301 等目标', ['P-401', 'P-205', 'P-210', 'P-208', 'P-200', 'P-301'].every((t) => (acc.summary.byTo[t] || 0) >= 1), acc.summary.byTo);
const toIdRe = {};
const draftIdRe = {};
for (const e of acc.entries) {
  for (const id of (e.toIds || [])) toIdRe[id] = (toIdRe[id] || 0) + 1;
  if (e.draftRef) draftIdRe[e.draftRef] = (draftIdRe[e.draftRef] || 0) + 1;
}
ck('5.8', '采纳账每条 toIds 为非空 P-### 数组；summary.byToId/byDraftId 与重算一致、与展示串 byTo 分开', acc.entries.every((e) => Array.isArray(e.toIds) && e.toIds.length >= 1 && e.toIds.every((x) => /^P-\d{3}$/.test(x))) && JSON.stringify(Object.fromEntries(Object.entries(toIdRe).sort())) === JSON.stringify(Object.fromEntries(Object.entries(acc.summary.byToId).sort())) && JSON.stringify(Object.fromEntries(Object.entries(draftIdRe).sort())) === JSON.stringify(Object.fromEntries(Object.entries(acc.summary.byDraftId).sort())) && Object.keys(toIdRe).length > Object.keys(acc.summary.byTo).length, { toIds: Object.keys(toIdRe).length, byTo: Object.keys(acc.summary.byTo).length, byDraftId: acc.summary.byDraftId });

/* ---------- 6. 采用草案索引 ---------- */
const di = readJson(V4 + 'data/采用草案索引-v4.json');
const ND = DRAFT_IDS.length;
ck('6.1', '草案索引 schema 正确、drafts=' + ND + ' 且顺序=DRAFT_IDS', di.schema === 'p209/interop-v4/adoption-drafts-index' && di.drafts.length === ND && di.drafts.map((d) => d.draftId).join('|') === DRAFT_IDS.join('|'), di.drafts.length);
ck('6.2', ND + ' 份草案 check 当前状态全 PENDING（目标尚未采纳）', di.drafts.every((d) => d.check.state === 'PENDING'), di.drafts.map((d) => d.draftId + ':' + d.check.state));
ck('6.3', ND + ' 份草案 check：passed≤total 且 total≥3、deterministic=true、stateExitOk=true（PENDING/PASS→0，PARTIAL/DRIFT→2）、当前 exit=0', di.drafts.every((d) => d.check.passed <= d.check.total && d.check.total >= 3 && d.check.deterministic === true && d.check.stateExitOk === true && d.check.exit === 0), di.drafts.map((d) => d.check.passed + '/' + d.check.total + ' det=' + d.check.deterministic + ' exitOk=' + d.check.stateExitOk + ' exit=' + d.check.exit));
ck('6.4', ND + ' 份草案 fields≥2 / ops≥2 / acceptance≥3 / fromProposals 非空', di.drafts.every((d) => d.counts.fields >= 2 && d.counts.ops >= 2 && d.counts.acceptance >= 3 && d.fromProposals.length >= 1), di.drafts.map((d) => d.counts));
ck('6.5', ND + ' 份草案 draft.json 与 check.mjs 哈希与盘一致、README 存在', di.drafts.every((d) => exists(d.paths.readme) && sha256(fs.readFileSync(abs(d.paths.draftJson))) === d.hashes.draftJson.sha256 && sha256(fs.readFileSync(abs(d.paths.checkMjs))) === d.hashes.checkMjs.sha256));
const dd = di.drafts.map((d) => readJsonAbs(abs(d.paths.draftJson)));
const ddDetail = dd.map((d) => String(d.target && d.target.project) + '@' + d.generatedAt);
const ddAbs = dd.filter((d) => ABS_RE.test(JSON.stringify(d)));
ck('6.6', ND + ' 份 draft.json schema 正确、target.project 非空、generatedAt 合法 ISO、无绝对路径', dd.every((d) => d.schema === 'p209/interop-v4/adoption-draft-v1' && d.status === 'adoption-draft' && d.target && d.target.project && typeof d.generatedAt === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(d.generatedAt)) && ddAbs.length === 0, { dd: ddDetail, abs: ddAbs.map((d) => d.draftId) });
ck('6.7', '采纳账 summary.byDraftState = 草案索引 summary.byState，且不再使用名实不符的 byDraft 键', JSON.stringify(acc.summary.byDraftState) === JSON.stringify(di.summary.byState) && !('byDraft' in acc.summary), { byDraftState: acc.summary.byDraftState });

/* ---------- 7. v4 提案与契约 ---------- */
const pv4 = readJson(V4 + 'data/提案-其他项目-v4.json');
const chProps = (c0 ? (c0.proposals || []).length : 0) + (c5 ? (c5.proposals || []).length : 0);
ck('7.1', 'v4 提案数 = 通道提案数 + 草案采纳提案数（' + ND + '）', pv4.proposals.length === chProps + ND && pv4.summary.total === pv4.proposals.length, { total: pv4.proposals.length, chProps, nd: ND });
ck('7.2', 'v4 提案 id 唯一、前缀规范（p209-v4-c0-/c5-/d-）', new Set(pv4.proposals.map((p) => p.id)).size === pv4.proposals.length && pv4.proposals.every((p) => /^p209-v4-(c0|c5|d)-/.test(p.id)));
ck('7.3', 'v4 提案 byTo/byPriority/byFrom 合计=total', Object.values(pv4.summary.byTo).reduce((a, b) => a + b, 0) === pv4.proposals.length && Object.values(pv4.summary.byPriority).reduce((a, b) => a + b, 0) === pv4.proposals.length && Object.values(pv4.summary.byFrom).reduce((a, b) => a + b, 0) === pv4.proposals.length);
const ct = readJson(V4 + 'data/接口契约-v4.json');
ck('7.4', '契约 v4：schema/lookupKeys 4 键/rules 8 条/entry 存在/locks=dual-lock', ct.schema === 'p209/interop-contract/v4' && ct.lookupKeys.length === 4 && ct.rules.length === 8 && exists(ct.entry.index.split('学业工作台/')[1] ? ct.entry.index : '') && !!ct.locks && ct.locks.model === 'dual-lock');
ck('7.5', '契约 v4：adoptionAccount.total=46、drafts.ids=DRAFT_IDS（' + ND + '）、proposals 文件存在', ct.adoptionAccount.total === 46 && ct.drafts.ids.join('|') === DRAFT_IDS.join('|') && exists(ct.proposals.file));

/* ---------- 8. CLI 与解析器 ---------- */
const r8 = (args) => run([path.join(__dirname, 'lookup-v4.mjs'), ...args]);
let x = r8(['stats']);
let j = null; try { j = JSON.parse(x.stdout); } catch (e) {}
ck('8.1', 'lookup stats exit 0 且 keys 正确', x.code === 0 && j && j.keys.byQuestionId === 164 && j.keys.byUnitId === 11 && j.keys.byKnowledgeId === 825 && j.keys.byModelId === 164);
x = r8(['q', 'GK2026-SX-06']); j = null; try { j = JSON.parse(x.stdout); } catch (e) {}
ck('8.2', 'lookup q GK2026-SX-06 exit 0 且 questionId 对', x.code === 0 && j && j.questionId === 'GK2026-SX-06' && j.unitId === 'SX-4-2');
x = r8(['u', 'SX-4-4']); j = null; try { j = JSON.parse(x.stdout); } catch (e) {}
ck('8.3', 'lookup u SX-4-4 exit 0', x.code === 0 && j && j.unitId === 'SX-4-4' && !!j.deepLinks);
x = r8(['k', 'SX-GN-030']); j = null; try { j = JSON.parse(x.stdout); } catch (e) {}
ck('8.4', 'lookup k SX-GN-030 exit 0 且 resolvedVia=knowledgeId', x.code === 0 && j && j.knowledgeId === 'SX-GN-030' && j.resolvedVia === 'knowledgeId');
x = r8(['k', 'P206-EXAM-0267']); j = null; try { j = JSON.parse(x.stdout); } catch (e) {}
ck('8.5', 'lookup k P206-EXAM-0267（别名）exit 0 且 resolvedVia=alias:p206RecordId → SX-GN-030', x.code === 0 && j && j.resolvedVia === 'alias:p206RecordId' && j.knowledgeId === 'SX-GN-030');
x = r8(['m', 'MD-SX-01']); j = null; try { j = JSON.parse(x.stdout); } catch (e) {}
ck('8.6', 'lookup m MD-SX-01 exit 0', x.code === 0 && j && j.modelId === 'MD-SX-01');
x = r8(['adoption']); j = null; try { j = JSON.parse(x.stdout); } catch (e) {}
ck('8.7', 'lookup adoption exit 0 且 total=46', x.code === 0 && j && j.total === 46);
x = r8(['adoption', '--to', 'P-401']); j = null; try { j = JSON.parse(x.stdout); } catch (e) {}
ck('8.8', 'lookup adoption --to P-401 条数 = 采纳账 toIds 含 P-401 的条数（复合目标也命中）', x.code === 0 && j && j.total === acc.entries.filter((e) => (e.toIds || []).includes('P-401')).length && j.total >= acc.summary.byTo['P-401'], { total: j ? j.total : null });
x = r8(['drafts']); j = null; try { j = JSON.parse(x.stdout); } catch (e) {}
ck('8.9', 'lookup drafts exit 0 且 ' + ND + ' 份、全 PENDING', x.code === 0 && j && j.summary.total === ND && j.drafts.every((d) => d.check.state === 'PENDING'));
x = r8(['proposals', '--to', 'P-401']); j = null; try { j = JSON.parse(x.stdout); } catch (e) {}
ck('8.10', 'lookup proposals --to P-401 exit 0 且 >0', x.code === 0 && j && j.total >= 1);
x = r8(['q', 'GK2026-SX-99']);
ck('8.11', 'lookup q 未知题号（形状合法）exit 2', x.code === 2 && /E_UNKNOWN_QUESTION/.test(x.stderr), x.code);
x = r8(['nope']);
ck('8.12', 'lookup 未知命令 exit 64', x.code === 64 && /E_USAGE/.test(x.stderr), x.code);
x = r8(['q', 'GARBAGE']);
ck('8.17', 'lookup q 畸形 id exit 3（E_SHAPE，与 resolver 同码）', x.code === 3 && /E_SHAPE/.test(x.stderr), x.code);
x = r8(['adoption', '--to', 'P-402']); j = null; try { j = JSON.parse(x.stdout); } catch (e) {}
ck('8.18', 'lookup adoption --to P-402 条数 = toIds 含 P-402 条数（含 P-402/P-401 复合目标）', x.code === 0 && j && j.total === acc.summary.byToId['P-402'] && j.total > (acc.summary.byTo['P-402'] || 0), { total: j ? j.total : null, byToExact: acc.summary.byTo['P-402'] || 0 });
const rz = (args) => run([path.join(__dirname, 'adapters', 'unified-resolver.mjs'), ...args]);
x = rz(['question', 'GK2026-SX-06']); j = null; try { j = JSON.parse(x.stdout); } catch (e) {}
ck('8.13', 'resolver question GK2026-SX-06 ok=true exit 0', x.code === 0 && j && j.ok === true && j.view.questionId === 'GK2026-SX-06');
x = rz(['bogus', 'x']); ck('8.14', 'resolver 非法 kind exit 3（E_KIND）', x.code === 3 && /E_KIND/.test(x.stderr), x.code);
x = rz(['question', 'GK2026-SX-99']); ck('8.15', 'resolver 未知题号 exit 2（E_UNKNOWN_QUESTION）', x.code === 2 && /E_UNKNOWN_QUESTION/.test(x.stderr), x.code);
x = rz(['knowledge', 'P206-EXAM-0267']); j = null; try { j = JSON.parse(x.stdout); } catch (e) {}
ck('8.16', 'resolver knowledge 别名解析 ok=true 且 resolvedVia=alias:p206RecordId', x.code === 0 && j && j.ok === true && j.resolvedVia === 'alias:p206RecordId' && j.view.knowledgeId === 'SX-GN-030');
x = rz([]);
ck('8.19', 'resolver 缺参 exit 64（E_USAGE，与 lookup 同码）', x.code === 64 && /E_USAGE/.test(x.stderr), x.code);

/* ---------- 9. 样例 ---------- */
const sdir = abs(V4 + 'samples');
const sfiles = fs.existsSync(sdir) ? fs.readdirSync(sdir).filter((f) => f.endsWith('.json')).sort() : [];
ck('9.1', 'samples ≥ 9 个 JSON 文件', sfiles.length >= 9, sfiles.length);
let parseBad = 0;
for (const f of sfiles) { try { readJsonAbs(path.join(sdir, f)); } catch (e) { parseBad++; } }
ck('9.2', 'samples 全部可 JSON.parse', sfiles.length > 0 && parseBad === 0);
let fx = null;
try { fx = readJsonAbs(path.join(sdir, 'fixture-unified-request.fixture.json')); } catch (e) {}
ck('9.3', 'fixture 带 fixtureOnly:true 且有 5 条 requests', !!fx && fx.fixtureOnly === true && Array.isArray(fx.requests) && fx.requests.length === 5);
const sq = readJsonAbs(path.join(sdir, 'question-GK2026-SX-06.json'));
const sqRest = { ...sq }; delete sqRest.sampleOf;
ck('9.4', 'question-GK2026-SX-06 样例（去 sampleOf 后）与统一索引 question 视图逐字段全等', JSON.stringify(sqRest) === JSON.stringify(sx06));

/* ---------- 汇总 ---------- */
const passed = checks.filter((c) => c.pass).length;
const failed = checks.length - passed;
const seenDrift = new Set();
const driftDedup = upstreamDrift.drifted.filter((d) => { if (seenDrift.has(d.path)) return false; seenDrift.add(d.path); return true; });
const report = {
  schema: 'p209/interop-v4/verify-report',
  version: '4.0.0',
  packageId: PACKAGE_ID,
  at: AT,
  total: checks.length,
  passed,
  failed,
  failures: checks.filter((c) => !c.pass).map((c) => ({ id: c.id, name: c.name, detail: c.detail })),
  upstreamDrift: {
    note: '基线双锁：lock=frozen（回执/P-209/互通/ 下 P-209 自有层）逐字节严锁、失配即 FAIL；lock=upstream（其他项目活文件，含 状态/P-*.json、应用/、content/、料/、其他回执）只锁存在，快照时点后漂移记录在此，不计 FAIL；漂移即应重跑刷新链',
    lock: LOCK_UPSTREAM,
    snapshotChecks: upstreamDrift.count,
    count: driftDedup.length,
    drifted: driftDedup
  },
  checks
};
fs.writeFileSync(abs(V4 + 'reports/verify-report.json'), JSON.stringify(report, null, 2) + '\n');
console.log('P209_INTEROP_V4_VERIFY ' + (failed === 0 ? 'PASS' : 'FAIL') + ' ' + passed + '/' + checks.length);
if (failed) {
  for (const c of checks.filter((x) => !x.pass)) console.log('FAIL ' + c.id + ' ' + c.name + ' :: ' + JSON.stringify(c.detail));
  process.exitCode = 1;
}
