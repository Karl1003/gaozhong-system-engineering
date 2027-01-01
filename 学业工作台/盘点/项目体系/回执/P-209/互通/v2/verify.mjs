#!/usr/bin/env node
/* P-209 跨项目互通与学习吸收扩展 v2 · 验证器（只读；只在 reports/ 写 verify-report.json）
 * 退出码：0 = 全 PASS；1 = 有失败
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { buildAll } from './build.mjs';
import { resolveRelearnTask } from './adapters/relearn-resolver.mjs';
import { resolveEvidenceEvent } from './adapters/evidence-resolver.mjs';
import { resolveP206, resolveRelation } from './adapters/exam-resolver.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', '..', '..', '..', '..', '..');
const V1D = path.resolve(HERE, '..', 'v1', 'data');
const CH = path.join(HERE, 'channels');
const DATA = path.join(HERE, 'data');
const REP = path.join(HERE, 'reports');
const SAMPLES = path.join(HERE, 'samples');
const jstr = (o) => JSON.stringify(o, null, 2) + '\n';
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const rel = (abs) => path.relative(ROOT, abs).split(path.sep).join('/');
const exists = (p) => fs.existsSync(p);

const checks = [];
function ck(name, cond, detail) { checks.push({ name, ok: !!cond, detail: cond ? undefined : String(detail ?? '').slice(0, 500) }); }
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ---------- 0. 基线 ----------
const pinsPath = path.join(CH, '_基线-pins.json');
const pins = exists(pinsPath) ? readJson(pinsPath) : { files: [] };
ck('0.1 _基线-pins.json 存在且 ≥30 项', pins.files.length >= 30, 'files=' + pins.files.length);
const pinByPath = new Map(pins.files.map((x) => [x.path, x]));
function checkPins(filterFn, label) {
  const list = pins.files.filter((x) => filterFn(x.path));
  const bad = [];
  for (const x of list) {
    const abs = path.join(ROOT, x.path);
    if (!exists(abs)) { bad.push(x.path + ' MISSING'); continue; }
    const b = fs.readFileSync(abs);
    if (b.length !== x.bytes || sha(b) !== x.sha256) bad.push(x.path + ' DRIFT');
  }
  ck(label, list.length > 0 && bad.length === 0, bad.join('; ') || 'no files');
  return list.length;
}
const nV1 = checkPins((p) => p.includes('/互通/v1/data/'), '0.2 v1 产出（3 份消费源；考标对齐审计非 v2 源、并行窗在改，不入 pins）未改');
const nP200 = checkPins((p) => p.includes('/回执/P-200/'), '0.3 P-200 只读源未改');
const nP201 = checkPins((p) => p.includes('/回执/P-201/'), '0.4 P-201 契约源未改');
const nP204 = checkPins((p) => p.includes('/回执/P-204/'), '0.5 P-204 源未改');
const nP203 = checkPins((p) => p.includes('/回执/P-203/'), '0.6 P-203 源未改');
const nP206 = checkPins((p) => p.includes('/content/knowledge/exam-structured/'), '0.7 P-206 考法源未改');
const nP401 = checkPins((p) => p.includes('/content/learning/'), '0.8 P-401 content/learning 源未改');
ck('0.9 基线总数=32 且七类齐全（3+8+3+3+1+9+5）', pins.files.length === 32 && nV1 === 3 && nP200 === 8 && nP201 === 3 && nP204 === 3 && nP203 === 1 && nP206 === 9 && nP401 === 5, [pins.files.length, nV1, nP200, nP201, nP204, nP203, nP206, nP401].join(','));

// ---------- 1. 通道产出 ----------
const CH_IDS = ['p200-p201', 'p204-relearn', 'p203-evidence', 'p206-p401'];
const REQ = ['schema', 'channel', 'title', 'generatedAt', 'status', 'owner', 'v1Baseline', 'sources', 'summary', 'entries', 'howToConsume', 'boundary', 'gaps', 'proposals'];
const ALLOWED_TO = ['P-200', 'P-201', 'P-203', 'P-204', 'P-206', 'P-401'];
const v1Actual = { idx: readJson(path.join(V1D, '数据互通索引.json')), learn: readJson(path.join(V1D, '学习吸收层.json')) };
const v1Hash = { idx: sha(fs.readFileSync(path.join(V1D, '数据互通索引.json'))), learn: sha(fs.readFileSync(path.join(V1D, '学习吸收层.json'))) };
const ch = {};
for (const id of CH_IDS) {
  const p = path.join(CH, id, 'channel.json');
  let j = null;
  try { j = readJson(p); } catch (e) { ck('1.' + id + ' channel.json 可解析', false, e.message); continue; }
  ch[id] = j;
  ck('1.' + id + ' 必带字段齐全', REQ.every((k) => k in j) && j.schema === 'p209/interop-v2/channel-v1' && j.channel === id && j.status === 'ready-for-consumption', 'keys=' + Object.keys(j).join(','));
  ck('1.' + id + ' generatedAt 固定', j.generatedAt === '2027-01-01T09:30:00+08:00', j.generatedAt);
  const vb = j.v1Baseline || {};
  ck('1.' + id + ' v1Baseline 与 v1 实际哈希一致', (vb['数据互通索引'] && vb['数据互通索引'].sha256 === v1Hash.idx) && (vb['学习吸收层'] && vb['学习吸收层'].sha256 === v1Hash.learn), JSON.stringify(vb).slice(0, 200));
  const badSrc = [];
  for (const s of (j.sources || [])) {
    const abs = path.join(ROOT, s.path || '');
    if (!s.path || !exists(abs)) { badSrc.push((s.path || '?') + ' MISSING'); continue; }
    const b = fs.readFileSync(abs);
    if (b.length !== s.bytes || sha(b) !== s.sha256) badSrc.push(s.path + ' DRIFT vs recorded');
    const base = pinByPath.get(s.path);
    if (base && base.sha256 !== s.sha256) badSrc.push(s.path + ' != baseline pin');
  }
  ck('1.' + id + ' sources 均存在且哈希与实况/基线一致', (j.sources || []).length >= 1 && badSrc.length === 0, badSrc.join('; '));
  const badP = (j.proposals || []).filter((p) => !p || !p.id || !ALLOWED_TO.includes(p.to) || !p.title || !p.ask || !Array.isArray(p.evidence) || p.evidence.length === 0);
  ck('1.' + id + ' proposals 形状合法且 to∈允许集', Array.isArray(j.proposals) && (j.proposals || []).length >= 1 && badP.length === 0, JSON.stringify(badP).slice(0, 300));
  const badG = (j.gaps || []).filter((g) => !g || !g.id || !g.title || !['P0', 'P1', 'P2'].includes(g.severity));
  ck('1.' + id + ' gaps 形状合法', Array.isArray(j.gaps) && badG.length === 0, JSON.stringify(badG).slice(0, 300));
}

// ---------- 2. 通道 D（P-206/P-401）专项 ----------
const units = new Map(v1Actual.learn.judgmentRecallUnits.map((u) => [u.id, u]));
const knUnits = new Set(v1Actual.learn.judgmentRecallUnits.filter((u) => u.layer === 'knowledge').map((u) => u.id));
const D = ch['p206-p401'] || {};
const dEntries = Array.isArray(D.entries) ? D.entries : [];
const kcByRecord = new Map(v1Actual.idx.knowledgeCards.map((k) => [k.judgmentCardId, k]));
ck('2.1 D.entries=825 条且 recordId 唯一', dEntries.length === 825 && new Set(dEntries.map((e) => e.recordId)).size === 825, 'n=' + dEntries.length);
ck('2.2 D.entries 的 recordId 集合=v1 考点卡 825', dEntries.length === 825 && dEntries.every((e) => kcByRecord.has(e.recordId)) && new Set(dEntries.map((e) => e.recordId)).size === kcByRecord.size, 'coverage');
ck('2.3 D.entries knowledgeCardId 与 v1 一致', dEntries.every((e) => { const k = kcByRecord.get(e.recordId); return k && k.knowledgeCardId === e.knowledgeCardId; }), 'mismatch');
ck('2.4 D.entries recallUnitId 均为 v1 知识层真实回忆单元', dEntries.every((e) => e.recallUnitId && units.has(e.recallUnitId) && units.get(e.recallUnitId).layer === 'knowledge'), 'bad units: ' + dEntries.filter((e) => !(e.recallUnitId && units.has(e.recallUnitId) && units.get(e.recallUnitId).layer === 'knowledge')).slice(0, 3).map((e) => e.recordId + ':' + e.recallUnitId).join(','));
ck('2.5 D.p401Readiness=164 且题号=v1 164', Array.isArray(D.p401Readiness) && D.p401Readiness.length === 164 && eq(D.p401Readiness.map((r) => r.questionId).sort(), v1Actual.idx.questions.map((q) => q.questionId).sort()), 'len=' + (D.p401Readiness || []).length);
ck('2.6 D.p206FieldStats 存在且 total=825', D.p206FieldStats && D.p206FieldStats.total === 825 && D.p206FieldStats.fieldKeyCounts && Object.keys(D.p206FieldStats.fieldKeyCounts).length >= 1, JSON.stringify(D.p206FieldStats || null).slice(0, 120));
ck('2.7 D.p401Sources.live/candidate 哈希与实况一致', (() => { const s = D.p401Sources || {}; const chk = (x) => x && x.path && exists(path.join(ROOT, x.path)) && sha(fs.readFileSync(path.join(ROOT, x.path))) === x.sha256; return chk(s.live) && chk(s.candidate); })(), 'p401Sources');
ck('2.8 D 候选一律标 candidate-not-official', D.p401Readiness && D.p401Readiness.every((r) => !r.candidate || !['candidate', 'official', 'active'].includes(r.candidate.state)), 'bad candidate state');

// ---------- 3. 通道 A/B/C 专项 ----------
const A = ch['p200-p201'] || {};
ck('3.1 A.entries 非空且为数组', Array.isArray(A.entries) && A.entries.length >= 1, 'n=' + (A.entries || []).length);
ck('3.2 A.p200Routes 数组 / p200Inventory.adapters 数组', Array.isArray(A.p200Routes) && A.p200Inventory && Array.isArray(A.p200Inventory.adapters) && A.p200Inventory.adapters.length >= 1, 'inventory');
ck('3.3 A.todayPlan 有 itemFields 与 carriesQuestionIds 布尔', A.todayPlan && Array.isArray(A.todayPlan.itemFields) && typeof A.todayPlan.carriesQuestionIds === 'boolean', JSON.stringify(A.todayPlan || null).slice(0, 160));
const B = ch['p204-relearn'] || {};
ck('3.4 B.entries 含 relearnTaskShape / dueQueueShape / spacing', Array.isArray(B.entries) && ['relearnTaskShape', 'dueQueueShape', 'spacing'].every((id) => B.entries.some((e) => e.id === id)), (B.entries || []).map((e) => e.id).join(','));
const bfix = B.samples && B.samples.fixtureRelearnTask;
ck('3.5 B.samples.fixtureRelearnTask 标 fixtureOnly 且题号真实存在', bfix && bfix.fixtureOnly === true && Array.isArray(bfix.questionIds) && bfix.questionIds.length > 0 && bfix.questionIds.every((id) => v1Actual.idx.indexes.byQuestionId[id]), JSON.stringify(bfix || null).slice(0, 160));
const C = ch['p203-evidence'] || {};
ck('3.6 C.entries 含 eventShape / anchorRules / selfEventPolicy', Array.isArray(C.entries) && ['eventShape', 'anchorRules', 'selfEventPolicy'].every((id) => C.entries.some((e) => e.id === id)), (C.entries || []).map((e) => e.id).join(','));
ck('3.7 C.samples 标 fixtureOnly', C.samples && Object.keys(C.samples).length >= 1 && Object.values(C.samples).every((v) => v && v.fixtureOnly === true), JSON.stringify(Object.keys(C.samples || {})));

// ---------- 4. 构建确定性与落盘一致 ----------
const r1 = buildAll({ write: false });
const r2 = buildAll({ write: false });
ck('4.1 两次构建 6 文件逐字节同哈希', r1.files.length === 6 && r1.files.every((f, i) => f.text === r2.files[i].text && f.path === r2.files[i].path), 'nondeterministic');
ck('4.2 构建 problems=0', Array.isArray(r1.problems) && r1.problems.length === 0, (r1.problems || []).join(';'));
const onDiskBad = [];
for (const f of r1.files) { const abs = path.join(HERE, f.path); if (!exists(abs) || fs.readFileSync(abs, 'utf8') !== f.text) onDiskBad.push(f.path); }
ck('4.3 落盘 data/*.json 与重构建一致', onDiskBad.length === 0, onDiskBad.join(','));
const repOs = path.join(REP, 'build-report.json');
ck('4.4 reports/build-report.json 与重构建一致', exists(repOs) && fs.readFileSync(repOs, 'utf8') === r1.reportText, 'report mismatch');

const idx = r1.index, rb = r1.relearnBridge, eb = r1.evidenceBridge, xb = r1.examBridge, ct = r1.contract, pr = r1.proposals;
ck('4.5 六个 data 文件 schema 正确', idx.schema === 'p209/interop-ext-index/v2' && rb.schema === 'p209/relearn-bridge/v2' && eb.schema === 'p209/evidence-bridge/v2' && xb.schema === 'p209/exam-bridge/v2' && ct.schema === 'p209/interop-contract/v2' && pr.schema === 'p209/interop-proposals/v2', 'schemas');
ck('4.6 generatedAt 固定 2027-01-01T09:00:00+08:00', [idx, rb, eb, xb, ct, pr].every((x) => x.generatedAt === '2027-01-01T09:00:00+08:00'), 'generatedAt');

// ---------- 5. 索引与就绪度 ----------
const qids = v1Actual.idx.questions.map((q) => q.questionId);
ck('5.1 byQuestionId 164 题全覆盖', Object.keys(idx.byQuestionId).length === 164 && qids.every((q) => q in idx.byQuestionId), 'n=' + Object.keys(idx.byQuestionId).length);
ck('5.2 byQuestionId 内所有回忆单元 id 真实存在', Object.values(idx.byQuestionId).every((e) => Object.values(e.recallUnitIds).flat().every((id) => units.has(id))), 'bad unit');
ck('5.3 知识层无外键：所有 knowledge 数组为空', Object.values(idx.byQuestionId).every((e) => Array.isArray(e.recallUnitIds.knowledge) && e.recallUnitIds.knowledge.length === 0), 'non-empty knowledge');
ck('5.4 summary.questions=164 / recallUnits=1234', idx.summary.questions === 164 && idx.summary.recallUnits === 1234 && eq(idx.summary.recallUnitsByLayer, { type: 30, knowledge: 825, composite: 51, question: 164, model: 164 }), JSON.stringify(idx.summary.recallUnitsByLayer));
const rc = idx.summary.relation;
ck('5.5 关系就绪：active=3 / unmapped=72 / absent=89 / blocked=161 / evidenceReady=3', rc.active === 3 && rc.unmapped === 72 && rc.absent === 89 && rc.blockedOnP401 === 161 && rc.evidenceReady === 3, JSON.stringify(rc));
const liveActiveExpected = ['GK2026-SX-06', 'GK2026-SX-13', 'GK2026-SX-19'];
ck('5.6 active 3 题与 P-401 live question-map 一致', eq(r1.examBridge.p401.readiness.filter((r) => r.live.state === 'active').map((r) => r.questionId).sort(), liveActiveExpected), JSON.stringify(r1.examBridge.p401.readiness.filter((r) => r.live.state === 'active').map((r) => r.questionId)));
ck('5.7 active 题必带 secId/typeId/level', r1.examBridge.p401.readiness.filter((r) => r.live.state === 'active').every((r) => r.live.secId && r.live.typeId && r.live.level), 'missing fields');
const expEvReadyObj = r1.examBridge.p401.readiness.filter((r) => r.effective === 'evidence-ready' && r.scoringMode === 'objective-auto').map((r) => r.questionId).sort();
ck('5.8 evidenceReadyForObjective = active 且客观题（3 条 active 中仅 GK2026-SX-06 为 objective-auto；SX-13 填空/SX-19 解答均 subjective-self-or-teacher）', eq(expEvReadyObj, ['GK2026-SX-06']) && rc.evidenceReadyForObjective === 1 && eq(r1.examBridge.p401.readiness.filter((r) => r.evidenceReadyForObjective).map((r) => r.questionId), ['GK2026-SX-06']), JSON.stringify(expEvReadyObj));
ck('5.9 候选关系（P-200 隔离包 163 条：160 候选-only + 3 与 live active 重合）标 candidate-not-official 且不抬升 effective', rc.candidateNotOfficial === 163 && rc.candidateOnly === 160 && r1.examBridge.p401.readiness.filter((r) => r.live.state !== 'active' && r.candidate.state === 'candidate-not-official').every((r) => r.effective === 'blocked-on-p401'), JSON.stringify({ c: rc.candidateNotOfficial, only: rc.candidateOnly }));
ck('5.10 bySubject 六科合计 164', Object.values(idx.summary.bySubject).reduce((a, s) => a + s.questions, 0) === 164 && Object.keys(idx.summary.bySubject).length === 6, JSON.stringify(idx.summary.bySubject));
ck('5.11 byP206RecordId 825 且全部 join 到通道 D', Object.keys(idx.byP206RecordId).length === 825 && Object.values(idx.byP206RecordId).every((x) => x.inChannel === true && x.recallUnitId && units.has(x.recallUnitId)), 'p206 map');
ck('5.12 客观/主观题计数 113/51', idx.summary.objectiveQuestions === 113 && idx.summary.subjectiveQuestions === 51, idx.summary.objectiveQuestions + '/' + idx.summary.subjectiveQuestions);
ck('5.13 无未解析单元引用', idx.summary.unresolvedUnitRefs === 0, 'unresolved=' + idx.summary.unresolvedUnitRefs);

// 通道 D 的 p401Readiness 与 build 独立复算一致
const normR = (r) => ({ q: r.questionId, ls: r.live ? r.live.state : null, lsec: r.live ? (r.live.secId ?? null) : null, ltype: r.live ? (r.live.typeId ?? null) : null, llevel: r.live ? (r.live.level ?? null) : null, cs: r.candidate ? r.candidate.state : null, csec: r.candidate ? (r.candidate.secId ?? null) : null, ctype: r.candidate ? (r.candidate.typeId ?? null) : null, clevel: r.candidate ? (r.candidate.level ?? null) : null, eff: r.effective ?? null });
const buildNorm = r1.examBridge.p401.readiness.map(normR).sort((a, b) => a.q.localeCompare(b.q));
const dNorm = (D.p401Readiness || []).map(normR).sort((a, b) => a.q.localeCompare(b.q));
const diffR = buildNorm.filter((x, i) => !eq(x, dNorm[i]));
ck('5.14 通道 D 就绪度与 build 独立复算一致（164 题）', diffR.length === 0 && buildNorm.length === dNorm.length, JSON.stringify(diffR.slice(0, 2)));
ck('5.15 通道 D summary 数字与 build 一致', D.summary && D.summary.p206Records === 825 && D.summary.p206JoinedToRecallUnit === 825 && D.summary.questions164 === 164 && D.summary.readiness && D.summary.readiness.active === rc.active && D.summary.readiness.unmapped === rc.unmapped && D.summary.readiness.absent === rc.absent && D.summary.readiness.evidenceReady === rc.evidenceReady && D.summary.readiness.blockedOnP401 === rc.blockedOnP401, JSON.stringify(D.summary && D.summary.readiness));

// ---------- 6. 回炉桥 / 证据桥 / 考法桥 / 契约 / 提案 ----------
ck('6.1 回炉桥 byQuestionId=164，objective 可回炉=113，主观=51', Object.keys(rb.byQuestionId).length === 164 && rb.summary.eligibleForObjectiveRelearn === 113 && rb.summary.subjectiveNotEligible === 51, JSON.stringify(rb.summary));
ck('6.2 回炉桥题级条目字段齐全（指针/单元/间隔）', Object.values(rb.byQuestionId).every((e) => e.learningCardPointer && e.learningCardPointer.includes('学习吸收层.json#questionLearningCards') && e.recallUnitIds && e.retention && e.retention.stepsDays.join(',') === '1,3,7,14,30' && e.retention.engineConsumer === 'P-204 dueQueue'), 'entry shape');
ck('6.3 回炉桥 shapes 取自通道 B（条目数=通道 B entries）', rb.shapes.length === (B.entries || []).length && rb.shapes.length >= 3, 'shapes=' + rb.shapes.length);
ck('6.4 回炉桥 samples 全 fixtureOnly', rb.samples && Object.keys(rb.samples).length >= 1 && Object.values(rb.samples).every((v) => withBool(v, 'fixtureOnly')), JSON.stringify(Object.keys(rb.samples || {})));
ck('6.5 证据桥 byQuestionId=164，evidenceEligible=113', Object.keys(eb.byQuestionId).length === 164 && eb.summary.evidenceEligible === 113 && eb.summary.evidenceNotEligible === 51, JSON.stringify(eb.summary));
ck('6.6 证据桥 anchoredDirectly=[question,model]、unlinked=[knowledge]', eb.byQuestionId['GK2026-SX-01'].anchoredDirectlyByEventQuestionId.join(',') === 'question,model' && eb.byQuestionId['GK2026-SX-01'].knowledgeLayer === 'unlinked-no-external-key' && eb.byQuestionId['GK2026-SX-01'].linkedViaV1IndexQuestionFields.join(',') === 'type,composite', JSON.stringify(eb.byQuestionId['GK2026-SX-01']).slice(0, 200));
ck('6.7 证据桥 shapes 取自通道 C', eb.shapes.length === (C.entries || []).length && eb.shapes.length >= 3, 'shapes=' + eb.shapes.length);
ck('6.8 考法桥 p206.entries=825 / p401.readiness=164', xb.p206.entries.length === 825 && xb.p401.readiness.length === 164 && xb.summary.p206Records === 825 && xb.summary.joinedToV1 === 825, JSON.stringify(xb.summary));
ck('6.9 契约：interfaces=4 / icds=通道 A entries / rules=6 / nonGoals≥5', ct.interfaces.length === 4 && ct.icds.length === (A.entries || []).length && ct.rules.length === 6 && ct.nonGoals.length >= 5 && ct.idNamespaces.length >= 5, JSON.stringify({ i: ct.interfaces.length, icd: ct.icds.length, r: ct.rules.length }));
ck('6.10 契约 rules 含 R2(不伪造)/R3(自评不计掌握)/R5(哈希钉死)', ct.rules.some((r) => r.startsWith('R2')) && ct.rules.some((r) => r.startsWith('R3')) && ct.rules.some((r) => r.startsWith('R5')), 'rules');
const chPropTotal = CH_IDS.reduce((n, id) => n + ((ch[id] || {}).proposals || []).length, 0);
ck('6.11 提案合并数=各通道提案数之和且 to 全合法', pr.proposals.length === chPropTotal && pr.proposals.length >= 4 && pr.proposals.every((p) => ALLOWED_TO.includes(p.to) && p.fromChannel && p.evidence && p.evidence.length > 0), pr.proposals.length + ' vs ' + chPropTotal);
ck('6.12 提案 byTarget 计数自洽', Object.values(pr.summary.byTarget).reduce((a, b) => a + b.length, 0) === pr.proposals.length, JSON.stringify(pr.summary.byTarget));

// ---------- 7. 解析器测试（直接 import） ----------
const fixRelearn = (B.samples || {}).fixtureRelearnTask || null;
if (fixRelearn) {
  const r = resolveRelearnTask(fixRelearn);
  ck('7.1 relearn-resolver 解析 fixture：ok、resolved=questionIds 数', r.ok === true && r.resolvedCount === fixRelearn.questionIds.length && r.fixtureOnly === true, JSON.stringify(r).slice(0, 200));
  const rExp = resolveRelearnTask(fixRelearn, { expand: true });
  ck('7.2 relearn-resolver --expand 展开正文（学习卡+回忆单元来自 v1）', rExp.expanded && rExp.expanded.learningCards.length === fixRelearn.questionIds.filter((q) => qids.includes(q)).length && rExp.expanded.recallUnits.length >= 1 && rExp.expanded.contentSource.includes('v1/data/学习吸收层.json'), JSON.stringify(rExp.expanded && rExp.expanded.learningCards.length));
  const rUnknown = resolveRelearnTask({ kind: 'relearn', taskId: 't-x', unitId: 'u-x', questionIds: ['GK2026-SX-06', 'GK9999-ZZ-99'] });
  ck('7.3 relearn-resolver 未知题号 → ok=false/E_UNKNOWN_QUESTION（部分解析仍返回已知）', rUnknown.ok === false && rUnknown.code === 'E_UNKNOWN_QUESTION' && rUnknown.resolvedCount === 1 && rUnknown.unknownQuestionIds[0] === 'GK9999-ZZ-99', JSON.stringify(rUnknown).slice(0, 200));
  ck('7.4 relearn-resolver 非法：空/非数组 questionIds → E_QUESTION_IDS；kind 非 relearn → E_KIND；非对象 → E_SHAPE', resolveRelearnTask({ kind: 'relearn' }).code === 'E_QUESTION_IDS' && resolveRelearnTask({ kind: 'review', questionIds: ['x'] }).code === 'E_KIND' && resolveRelearnTask(null).code === 'E_SHAPE', 'rejects');
} else { ck('7.1-7.4 回炉 fixture 缺失', false, 'no fixtureRelearnTask'); }

// 证据事件 fixtures（兼容通道 C 的样本命名）
const cs = C.samples || {};
function pickAuto() {
  for (const k of ['fixtureQuizAttemptAuto', 'fixtureQuizAttemptAutoCorrect', 'fixtureQuizAttemptAutoWrong', 'fixtureQuizAttempt', 'fixtureEvent']) {
    const v = cs[k]; if (!v || typeof v !== 'object') continue;
    if (Array.isArray(v.events)) return v.events[0];
    if (v.event && typeof v.event === 'object') return v.event;
    if (v.kind === 'quiz_attempt') return v;
    for (const kk of ['correct', 'wrong', 'event', 'auto']) if (v[kk] && typeof v[kk] === 'object' && (v[kk].kind === 'quiz_attempt' || v[kk].event)) return v[kk].kind === 'quiz_attempt' ? v[kk] : v[kk].event;
  }
  return null;
}
function pickSelf() {
  for (const k of ['fixtureQuizAttemptSelf', 'fixtureQuizAttemptSelfEvent', 'fixtureSelf']) {
    const v = cs[k]; if (v && typeof v === 'object') { if (v.kind === 'quiz_attempt') return v; if (v.event) return v.event; }
  }
  for (const k of Object.keys(cs)) { const v = cs[k]; const cand = v && (v.event || v); if (cand && cand.kind === 'quiz_attempt' && cand.value && cand.value.self === true) return cand; }
  return null;
}
const autoEv = pickAuto(); const selfEv = pickSelf();
ck('7.5 证据事件 auto fixture 可被解析且 ok', !!autoEv && resolveEvidenceEvent(autoEv).ok === true, JSON.stringify(autoEv || null).slice(0, 200));
ck('7.6 证据事件 self fixture 被拒 E_SELF_EVENT（自评不计掌握）', !!selfEv && resolveEvidenceEvent(selfEv).code === 'E_SELF_EVENT', JSON.stringify(selfEv || null).slice(0, 200));
const goodEv = { kind: 'quiz_attempt', refs: { questionId: 'GK2026-SX-06', evidenceMode: 'auto', secId: 'SX-4-2', typeId: 'SX-4-2-T2', unitId: 'SX-4-2', level: 'C' }, value: { self: false, correct: false, result: 'wrong', mode: 'relearn' }, ts: '2027-01-01T09:00:00+08:00', id: 'evt-fixture-1', sessionId: 'sess-fixture-1', fixtureOnly: true };
const reWrong = resolveEvidenceEvent(goodEv);
ck('7.7 证据事件 客观错题 → ok、锚 question+model、提示走 R2 回炉', reWrong.ok === true && reWrong.anchors.question[0] === 'GK2026-SX-06' && reWrong.anchors.model.length >= 1 && reWrong.nextStepHint.includes('R2_RELEARN'), JSON.stringify(reWrong).slice(0, 220));
const reExp = resolveEvidenceEvent(goodEv, { expand: true });
ck('7.8 证据事件 --expand 取 v1 正文（学习卡+回忆单元）', reExp.expanded && reExp.expanded.learningCard && reExp.expanded.learningCard.questionId === 'GK2026-SX-06' && reExp.expanded.recallUnits.length >= 2, 'expand');
ck('7.9 证据事件拒绝矩阵', resolveEvidenceEvent({ ...goodEv, kind: 'objective_attempt' }).code === 'E_KIND'
  && resolveEvidenceEvent({ ...goodEv, refs: { ...goodEv.refs, questionId: '' } }).code === 'E_QUESTION_ID'
  && resolveEvidenceEvent({ ...goodEv, refs: { ...goodEv.refs, evidenceMode: 'self' } }).code === 'E_EVIDENCE_MODE'
  && resolveEvidenceEvent({ ...goodEv, value: { ...goodEv.value, self: true } }).code === 'E_SELF_EVENT'
  && resolveEvidenceEvent({ ...goodEv, refs: { ...goodEv.refs, questionId: 'GK9999-ZZ-99' } }).code === 'E_UNKNOWN_QUESTION'
  && resolveEvidenceEvent({ ...goodEv, value: { ...goodEv.value, correct: true, result: 'wrong' } }).code === 'E_VALUE'
  && resolveEvidenceEvent(null).code === 'E_SHAPE', 'matrix');
const reSubj = resolveEvidenceEvent({ ...goodEv, refs: { ...goodEv.refs, questionId: 'GK2026-SX-13', secId: 'SX-5-4', typeId: 'SX-5-4-T2', unitId: 'SX-5-4', level: 'C' } });
ck('7.10 主观/自评题（GK2026-SX-13，P-401 active 但 subjective）→ E_NOT_OBJECTIVE', reSubj.ok === false && reSubj.code === 'E_NOT_OBJECTIVE', JSON.stringify(reSubj).slice(0, 200));

const p206res = resolveP206('P206-EXAM-0267');
ck('7.11 exam-resolver P206-EXAM-0267 → ok，knowledgeCardId=SX-GN-030', p206res.ok === true && p206res.entry.knowledgeCardId === 'SX-GN-030' && p206res.recallUnitPointer.includes('学习吸收层.json#judgmentRecallUnits'), JSON.stringify(p206res).slice(0, 220));
ck('7.12 exam-resolver 未知 recordId → E_UNKNOWN_RECORD', resolveP206('P206-EXAM-9999').code === 'E_UNKNOWN_RECORD', 'unknown');
const rel06 = resolveRelation('GK2026-SX-06'), rel13 = resolveRelation('GK2026-SX-13'), rel01 = resolveRelation('GK2026-SX-01'), relBad = resolveRelation('GK2026-NOPE-01');
ck('7.13 relation：SX-06 evidence-ready 且客观可证；SX-13 evidence-ready 但不可客观证', rel06.ok && rel06.effective === 'evidence-ready' && rel06.evidenceReadyForObjective === true && rel13.effective === 'evidence-ready' && rel13.evidenceReadyForObjective === false, JSON.stringify([rel06.evidenceReadyForObjective, rel13.evidenceReadyForObjective]));
ck('7.14 relation：SX-01 blocked-on-p401；未知题 → E_UNKNOWN_QUESTION', rel01.ok && rel01.effective === 'blocked-on-p401' && rel01.candidate.state === 'candidate-not-official' && relBad.code === 'E_UNKNOWN_QUESTION', JSON.stringify([rel01.effective, rel01.candidate && rel01.candidate.state]));

// ---------- 8. CLI 实测 ----------
function runCli(args, expectZero = true) {
  try { const out = execFileSync(process.execPath, args, { cwd: HERE, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); return { status: 0, out }; }
  catch (e) { return { status: e.status == null ? -1 : e.status, out: String(e.stdout || '') + String(e.stderr || '') }; }
}
const LK = path.join(HERE, 'lookup-v2.mjs');
let c = runCli([LK, 'stats']);
let cj = null; try { cj = JSON.parse(c.out); } catch (e) { /* ignore */ }
ck('8.1 CLI stats 退出 0 且输出 summary.questions=164', c.status === 0 && cj && cj.summary && cj.summary.questions === 164, (c.out || '').slice(0, 200));
c = runCli([LK, 'question', 'GK2026-SX-06']);
let qj = null; try { qj = JSON.parse(c.out); } catch (e) { /* ignore */ }
ck('8.2 CLI question GK2026-SX-06 退出 0 且含 question/relearn/evidence', c.status === 0 && qj && qj.question.questionId === 'GK2026-SX-06' && qj.relearn.questionId === 'GK2026-SX-06' && qj.evidence.questionId === 'GK2026-SX-06', (c.out || '').slice(0, 200));
c = runCli([LK, 'question', 'GK2026-NOPE-99']);
ck('8.3 CLI question 未知题号 → 非零退出', c.status !== 0, 'status=' + c.status);
c = runCli([LK, 'p206', 'P206-EXAM-9999']);
ck('8.4 CLI p206 未知 recordId → 非零退出', c.status !== 0, 'status=' + c.status);
c = runCli([LK, 'relation', 'GK2026-SX-01']);
ck('8.5 CLI relation GK2026-SX-01 → 退出 0 且 blocked-on-p401', c.status === 0 && c.out.includes('blocked-on-p401'), (c.out || '').slice(0, 160));
c = runCli([LK, 'proposals', '--to', 'P-204']);
ck('8.6 CLI proposals --to P-204 退出 0', c.status === 0 && c.out.includes('"proposals"'), (c.out || '').slice(0, 160));
c = runCli([LK, 'contract']);
ck('8.7 CLI contract 退出 0 且含 IF-V2-01..04', c.status === 0 && ['IF-V2-01', 'IF-V2-02', 'IF-V2-03', 'IF-V2-04'].every((x) => c.out.includes(x)), 'contract');
c = runCli([LK, 'channels']);
ck('8.8 CLI channels 退出 0 且列出 4 通道且均有 sha256', c.status === 0 && (c.out.match(/"sha256":/g) || []).length >= 4 && CH_IDS.every((id) => c.out.includes('"' + id + '"')), 'channels');
// 文件型 CLI（用 samples；若 samples 未生成，则回退到 fixture 生成的临时文件）
const tmpDir = path.join(HERE, '.verify-tmp');
let sampleRelearn = path.join(SAMPLES, 'relearn-task.fixture.json');
let sampleEvidence = path.join(SAMPLES, 'quiz_attempt.fixture.json');
let cleanupTmp = false;
if (!exists(sampleRelearn) || !exists(sampleEvidence)) {
  fs.mkdirSync(tmpDir, { recursive: true }); cleanupTmp = true;
  sampleRelearn = path.join(tmpDir, 'relearn-task.fixture.json'); sampleEvidence = path.join(tmpDir, 'quiz_attempt.fixture.json');
  fs.writeFileSync(sampleRelearn, JSON.stringify(fixRelearn || { kind: 'relearn', questionIds: ['GK2026-SX-06'], fixtureOnly: true }, null, 2));
  fs.writeFileSync(sampleEvidence, JSON.stringify(autoEv || goodEv, null, 2));
}
c = runCli([LK, 'relearn', sampleRelearn]);
ck('8.9 CLI relearn <fixture> 退出 0 且 ok=true', c.status === 0 && c.out.includes('"ok": true'), (c.out || '').slice(0, 200));
c = runCli([LK, 'relearn', sampleRelearn, '--expand']);
ck('8.10 CLI relearn --expand 退出 0 且含 expanded', c.status === 0 && c.out.includes('"expanded"'), (c.out || '').slice(0, 160));
c = runCli([LK, 'evidence', sampleEvidence]);
ck('8.11 CLI evidence <auto fixture> 退出 0 且 ok=true', c.status === 0 && c.out.includes('"ok": true'), (c.out || '').slice(0, 200));
if (selfEv) {
  const tmpSelf = path.join(tmpDir, 'quiz_attempt.self.fixture.json'); fs.mkdirSync(tmpDir, { recursive: true }); cleanupTmp = true;
  fs.writeFileSync(tmpSelf, JSON.stringify(selfEv, null, 2));
  c = runCli([LK, 'evidence', tmpSelf]);
  ck('8.12 CLI evidence <self fixture> → 非零退出（E_SELF_EVENT）', c.status !== 0 && c.out.includes('E_SELF_EVENT'), 'status=' + c.status);
} else { ck('8.12 self fixture 缺失（无法测 CLI 拒绝）', false, 'no self fixture'); }
try { if (cleanupTmp && exists(tmpDir)) fs.rmSync(tmpDir, { recursive: true, force: true }); } catch (e) { /* ignore */ }

// ---------- 汇总 ----------
const failed = checks.filter((x) => !x.ok);
const passed = checks.length - failed.length;
const report = {
  schema: 'p209/interop-v2-verify-report', packageId: 'p209-interop-v2', at: '2027-01-01T09:00:00+08:00',
  total: checks.length, passed, failed: failed.length,
  checks: checks.map((x) => ({ name: x.name, ok: x.ok, ...(x.ok ? {} : { detail: x.detail }) })),
};
fs.mkdirSync(REP, { recursive: true });
fs.writeFileSync(path.join(REP, 'verify-report.json'), jstr(report), 'utf8');

if (failed.length === 0) {
  console.log('P209_INTEROP_V2_VERIFY PASS ' + passed + '/' + checks.length);
} else {
  console.log('P209_INTEROP_V2_VERIFY FAIL ' + passed + '/' + checks.length);
  for (const f of failed.slice(0, 20)) console.log('  FAIL ' + f.name + ' :: ' + f.detail);
  process.exitCode = 1;
}

function withBool(o, key) {
  if (o && typeof o === 'object' && o[key] === true) return true;
  if (o && typeof o === 'object') { for (const k of Object.keys(o)) { const v = o[k]; if (v && typeof v === 'object' && !Array.isArray(v) && v[key] === true) return true; if (Array.isArray(v) && v.length && v.every((x) => x && x[key] === true)) return true; } }
  return false;
}
