/* P-209 v41-index-audit 只读扫描器：不修改任何被审计文件。 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = 'E:/高中系统工程';
const SNAP = process.env.SNAP || '';
const H = SNAP ? SNAP.replace(/\\/g, '/') + '/互通/' : ROOT + '/学业工作台/盘点/项目体系/回执/P-209/互通/';
const V1 = H + 'v1/'; const V2 = H + 'v2/'; const V3 = H + 'v3/'; const V4 = H + 'v4/';
const CONTENT = SNAP ? SNAP.replace(/\\/g, '/') + '/content-learning/' : ROOT + '/学业工作台/content/learning/';

const results = [];
function add(id, severity, kind, where, fact, suggestion) {
  results.push({ id, severity, kind, where, fact, suggestion: suggestion || null });
}
const J = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const exists = (p) => fs.existsSync(p);
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const relOf = (abs) => path.relative(ROOT, abs).replace(/\\/g, '/');
const stat = (p) => { try { const b = fs.readFileSync(p); return { bytes: b.length, sha256: sha(b) }; } catch (e) { return null; } };
const fileFromRef = (ref) => {
  if (!ref || typeof ref !== 'string') return null;
  const p = ref.split('#')[0].replace(/\\/g, '/');
  return p;
};

const readAt = new Date().toISOString();
const mtime = (p) => { try { return fs.statSync(p).mtime.toISOString(); } catch { return null; } };

/* ---------- load ---------- */
const v1i = J(V1 + 'data/数据互通索引.json');
const v1l = J(V1 + 'data/学习吸收层.json');
const v2i = J(V2 + 'data/互通扩展索引-v2.json');
const v2rel = J(V2 + 'data/回炉接口桥-v2.json');
const v2evi = J(V2 + 'data/证据接口桥-v2.json');
const v2exam = J(V2 + 'data/考法接口桥-v2.json');
const v3i = J(V3 + 'data/互通扩展索引-v3.json');
const v3dl = J(V3 + 'data/深链接口桥-v3.json');
const v3st = J(V3 + 'data/阶段包接口桥-v3.json');
const v3six = J(V3 + 'data/六科运行桥-v3.json');
const v3tb = J(V3 + 'data/工具实验桥-v3.json');
const u4 = J(V4 + 'data/统一查询索引-v4.json');
const acc = J(V4 + 'data/提案采纳账-v4.json');
const pv4 = J(V4 + 'data/提案-其他项目-v4.json');
const di = J(V4 + 'data/采用草案索引-v4.json');
const ct4 = J(V4 + 'data/接口契约-v4.json');
const c0 = J(V4 + 'channels/proposal-adoption/channel.json');
const c5 = J(V4 + 'channels/content-resource/channel.json');
const qm = J(CONTENT + 'question-map.json');
let types = null; try { types = J(CONTENT + 'types.json'); } catch (e) {}

const layerById = new Map(v1l.judgmentRecallUnits.map((x) => [x.id, x]));
const kcById = new Map(v1i.knowledgeCards.map((k) => [k.knowledgeCardId, k]));
const mcById = new Map(v1i.modelCards.map((m) => [m.id, m]));
const methByQ = new Map(v1i.methodCards.map((m) => [m.questionId, m]));
const methodById = new Map(v1i.methodCards.map((m) => [m.id, m]));
const typeById = new Map(v1i.typeCards.map((x) => [x.id || x.typeCardId, x]));
const compById = new Map(v1i.compositeCards.map((x) => [x.id || x.compositeId, x]));
const p206ByRec = new Map(v2exam.p206.entries.map((e) => [e.recordId, e]));
const readinessByQ = new Map(v2exam.p401.readiness.map((r) => [r.questionId, r]));
const toolsPair = new Map();
for (const t of v3tb.targets) toolsPair.set((t.targetType || '') + '||' + String(t.targetId), t);

/* ============================================================
 * A. v4 统一索引
 * ============================================================ */
const Q = u4.byQuestionId, U = u4.byUnitId, K = u4.byKnowledgeId, M = u4.byModelId;

// A0 计数/键集
function keyEq(a, b) { return a.length === b.length && [...a].sort().join('|') === [...b].sort().join('|'); }
if (Object.keys(Q).length !== 164) add('V4-COUNT-Q', 'P1', 'count', '统一查询索引-v4.json#byQuestionId', '实际 ' + Object.keys(Q).length, '应为 164');
if (!keyEq(Object.keys(Q), v1i.questions.map((q) => q.questionId))) add('V4-KEY-Q', 'P1', 'key-set', '#byQuestionId', '键集与 v1 questions 不一致');
if (Object.keys(U).length !== 11 || !keyEq(Object.keys(U), Object.keys(v3i.byUnitId))) add('V4-KEY-U', 'P1', 'key-set', '#byUnitId', '与 v3 byUnitId 键集不一致');
if (Object.keys(K).length !== 825 || !keyEq(Object.keys(K), v1i.knowledgeCards.map((k) => k.knowledgeCardId))) add('V4-KEY-K', 'P1', 'key-set', '#byKnowledgeId', '与 v1 knowledgeCards 不一致');
if (Object.keys(M).length !== 164 || !keyEq(Object.keys(M), v1i.modelCards.map((m) => m.id))) add('V4-KEY-M', 'P1', 'key-set', '#byModelId', '与 v1 modelCards 不一致');

// A1 别名
const alias = u4.aliases.p206RecordIdToKnowledgeId || {};
const rev = u4.aliases.knowledgeIdToP206RecordId || {};
if (Object.keys(alias).length !== 825) add('V4-ALIAS-N', 'P1', 'count', '#aliases.p206RecordIdToKnowledgeId', Object.keys(alias).length + ' 条');
for (const [rid, kid] of Object.entries(alias)) {
  if (!K[kid]) add('V4-ALIAS-DANGLING', 'P1', 'dangling-ref', '#aliases.' + rid, '→ ' + kid + ' 不在 byKnowledgeId');
  if (rev[kid] !== rid) add('V4-ALIAS-REV', 'P2', 'alias-bijection', '#aliases.knowledgeIdToP206RecordId[' + kid + ']', '正向=' + rid + ' 反向=' + rev[kid]);
}
// 重复 judgmentCardId（映射折叠风险）
const ridCount = {};
for (const k of v1i.knowledgeCards) ridCount[k.judgmentCardId] = (ridCount[k.judgmentCardId] || 0) + 1;
const dupRid = Object.entries(ridCount).filter(([, n]) => n > 1);
if (dupRid.length) add('V4-ALIAS-DUPRID', 'P2', 'duplicate-key', 'v1 knowledgeCards.judgmentCardId', JSON.stringify(dupRid.slice(0, 10)), '同一 P206 recordId 对应多张知识卡，别名表会折叠');

// A2 summary 重算
const qv = Object.values(Q), uv = Object.values(U), kv = Object.values(K), mv = Object.values(M);
const rec = {
  withUnit: qv.filter((v) => v.availability.hasUnit).length,
  withUnitAndDeepLinks: qv.filter((v) => v.availability.hasUnit && v.availability.hasDeepLinks).length,
  withUnitAndSixCard: qv.filter((v) => v.availability.hasUnit && v.availability.hasSixCard).length,
  withUnitInStagePack: qv.filter((v) => v.availability.hasUnit && v.availability.inStagePack).length,
  relearnEligible: qv.filter((v) => v.availability.hasRelearnEligible).length,
  evidenceEligible: qv.filter((v) => v.availability.hasEvidenceEligible).length,
  withRecallUnits: qv.filter((v) => v.availability.hasRecallUnits).length,
  relationActive: qv.filter((v) => v.relation && v.relation.liveState === 'active').length,
  examLinked: qv.filter((v) => v.exam && v.exam.p206).length
};
for (const [k, val] of Object.entries(rec)) {
  if (u4.summary.questionCoverage[k] !== val) add('V4-SUM-Q-' + k, 'P1', 'summary-mismatch', '#summary.questionCoverage.' + k, 'data=' + u4.summary.questionCoverage[k] + ' 重算=' + val);
}
const urec = {
  deepLinks: uv.filter((u) => u.availability.hasDeepLinks).length,
  sixCards: uv.filter((u) => u.availability.hasCard).length,
  inStagePack: uv.filter((u) => u.availability.inStagePack).length,
  withP209Live: uv.filter((u) => u.p209.liveQuestionCount > 0).length
};
for (const [k, val] of Object.entries(urec)) {
  if (u4.summary.unitCoverage[k] !== val) add('V4-SUM-U-' + k, 'P1', 'summary-mismatch', '#summary.unitCoverage.' + k, 'data=' + u4.summary.unitCoverage[k] + ' 重算=' + val);
}
// availability 与实体字段一致性（unit 视图）
for (const u of uv) {
  const expect = {
    hasDeepLinks: !!(u.deepLinks && u.deepLinks.linkCount > 0),
    deepLinkClickable: u.deepLinks ? u.deepLinks.clickable : 0,
    hasCard: !!u.sixCard,
    inStagePack: !!(u.stage && u.stage.inScope),
    hasP209LiveQuestions: u.p209.liveQuestionCount > 0
  };
  for (const [k, val] of Object.entries(expect)) {
    if (u.availability[k] !== val) add('V4-U-AVAIL-' + u.unitId + '-' + k, 'P1', 'availability-mismatch', 'byUnitId[' + u.unitId + '].availability.' + k, 'data=' + JSON.stringify(u.availability[k]) + ' 实际=' + JSON.stringify(val));
  }
  // stage 结构
  const stg = u.stage || {};
  if (stg.stageId && stg.inScope === false) {
    add('V4-STAGE-OUTSCOPE-' + u.unitId, 'P1', 'wrong-pointer', 'byUnitId[' + u.unitId + '].stage.stageId',
      'inScope=false 但 stageId="' + stg.stageId + '"；stageIds=' + JSON.stringify(stg.stageIds) + '；tiers=' + JSON.stringify(stg.tiers),
      'build.mjs L204 `{stageId: st.example.stageId, ...e.p208}` 硬塞 P-208 示例 stageId；scope 外节不应带 stageId（主窗已知缺陷，本次确认共 ' + uv.filter((x) => x.stage && x.stage.stageId && x.stage.inScope === false).length + ' 节）');
  }
  if (stg.inScope === true) {
    if (!Array.isArray(stg.stageIds) || !stg.stageIds.includes(stg.stageId)) {
      add('V4-STAGE-INCONSIST-' + u.unitId, 'P1', 'wrong-pointer', 'byUnitId[' + u.unitId + '].stage', 'inScope=true 但 stageId=' + stg.stageId + ' 不在 stageIds=' + JSON.stringify(stg.stageIds));
    }
  }
  if (stg.inScope === undefined || !('tiers' in stg) || !('stageIds' in stg)) {
    add('V4-STAGE-SHAPE-' + u.unitId, 'P1', 'shape-missing', 'byUnitId[' + u.unitId + '].stage', 'stage 缺 inScope/tiers/stageIds：' + JSON.stringify(stg).slice(0, 300), 'build.mjs L204 对 e.p208 缺失的节只展开出 stageId；契约 3.2 要求四键齐全');
  }
  // p208 与 v3 一致
  const e3 = v3i.byUnitId[u.unitId];
  if (JSON.stringify(u.p208) !== JSON.stringify(e3.p208)) add('V4-U-P208-DRIFT-' + u.unitId, 'P2', 'source-drift', 'byUnitId[' + u.unitId + '].p208', '与 v3 索引不一致');
  // deepLinks 与 v3 桥一致
  const d3 = v3dl.byUnitId[u.unitId] || null;
  if (d3) {
    if (!u.deepLinks) add('V4-U-DL-MISSING-' + u.unitId, 'P1', 'missing-view', 'byUnitId[' + u.unitId + '].deepLinks', 'v3 深链桥有该节但 v4 为 null');
    else {
      if (u.deepLinks.linkCount !== d3.linkCount || (u.deepLinks.links || []).length !== (d3.links || []).length || (u.deepLinks.gaps || []).length !== (d3.gaps || []).length)
        add('V4-U-DL-DRIFT-' + u.unitId, 'P2', 'source-drift', 'byUnitId[' + u.unitId + '].deepLinks', 'v4=' + u.deepLinks.linkCount + '/' + (u.deepLinks.links || []).length + '/' + (u.deepLinks.gaps || []).length + ' v3=' + d3.linkCount + '/' + (d3.links || []).length + '/' + (d3.gaps || []).length);
    }
  } else if (u.deepLinks !== null) add('V4-U-DL-EXTRA-' + u.unitId, 'P2', 'source-drift', 'byUnitId[' + u.unitId + '].deepLinks', 'v3 桥无此节但 v4 非 null');
  // sixCard 与 v3 六科桥 + 现盘
  const s3 = v3six.byUnitId[u.unitId] || null;
  if (s3) {
    if (!u.sixCard) add('V4-U-SIX-MISSING-' + u.unitId, 'P1', 'missing-view', 'byUnitId[' + u.unitId + '].sixCard', 'v3 六科桥有卡但 v4 null');
    else {
      for (const f of ['cardPath', 'bytes', 'sha256', 'lineCount', 'title']) {
        if (u.sixCard[f] !== s3[f]) add('V4-U-SIX-DRIFT-' + u.unitId + '-' + f, 'P2', 'source-drift', 'sixCard.' + f, 'v4=' + JSON.stringify(u.sixCard[f]) + ' v3=' + JSON.stringify(s3[f]));
      }
      const disk = stat(ROOT + '/' + u.sixCard.cardPath);
      if (!disk) add('V4-U-SIX-FILE-MISSING-' + u.unitId, 'P1', 'dangling-ref', 'sixCard.cardPath', u.sixCard.cardPath + ' 现盘不存在');
      else {
        if (disk.bytes !== u.sixCard.bytes) add('V4-U-SIX-BYTES-' + u.unitId, 'P1', 'stale-hash', 'sixCard.bytes', 'data=' + u.sixCard.bytes + ' disk=' + disk.bytes + '（' + u.sixCard.cardPath + '）');
        if (disk.sha256 !== u.sixCard.sha256) add('V4-U-SIX-SHA-' + u.unitId, 'P1', 'stale-hash', 'sixCard.sha256', 'data=' + u.sixCard.sha256.slice(0, 12) + ' disk=' + disk.sha256.slice(0, 12) + '（' + u.sixCard.cardPath + '）');
        if (u.sixCard.lineCount) {
          const lines = fs.readFileSync(ROOT + '/' + u.sixCard.cardPath, 'utf8').split(/\r?\n/).length;
          if (lines !== u.sixCard.lineCount) add('V4-U-SIX-LINES-' + u.unitId, 'P2', 'stale-count', 'sixCard.lineCount', 'data=' + u.sixCard.lineCount + ' disk=' + lines);
        }
      }
    }
  } else if (u.sixCard !== null) add('V4-U-SIX-EXTRA-' + u.unitId, 'P2', 'source-drift', 'byUnitId[' + u.unitId + '].sixCard', 'v3 桥无卡但 v4 非 null');
  // targets 可解析 + p300Resolved 可信
  for (const t of (u.targets || [])) {
    const pair = toolsPair.get((t.targetType || '') + '||' + String(t.targetId));
    if (!pair) {
      if (t.p300Resolved === true) add('V4-TARGET-UNRESOLVED-' + u.unitId + '-' + t.targetId, 'P1', 'dangling-ref', 'byUnitId[' + u.unitId + '].targets[' + t.targetType + ':' + t.targetId + '].p300Resolved', 'p300Resolved=true 但工具桥 targets 无此 targetType+targetId 对');
      else add('V4-TARGET-NOENTRY-' + u.unitId + '-' + t.targetId, 'P2', 'unmapped-target', 'byUnitId[' + u.unitId + '].targets[' + t.targetType + ':' + t.targetId + ']', '工具桥无对应条目且 p300Resolved=' + t.p300Resolved);
    } else if (t.p300Resolved === true && pair.resolved !== true) {
      add('V4-TARGET-FALSE-RESOLVED-' + u.unitId + '-' + t.targetId, 'P1', 'wrong-pointer', 'targets[' + t.targetType + ':' + t.targetId + '].p300Resolved', 'v4=true 但 v3 工具桥 resolved=false（' + (pair.note || '').slice(0, 120) + '）');
    } else if (t.p300Resolved === false && pair.resolved === true) {
      add('V4-TARGET-FALSE-UNRESOLVED-' + u.unitId + '-' + t.targetId, 'P2', 'caliber', 'targets[' + t.targetType + ':' + t.targetId + '].p300Resolved', 'v4=false 但工具桥 resolved=true → ' + pair.resolvedTo);
    }
  }
  // p209 liveQuestions 与题视图 active 一致
  const liveIds = (u.p209.liveQuestions || []).map((x) => x.questionId || x.id || x);
  if (u.p209.liveQuestionCount !== liveIds.length) add('V4-U-LIVECOUNT-' + u.unitId, 'P2', 'count-mismatch', 'p209.liveQuestionCount', u.p209.liveQuestionCount + ' vs liveQuestions.length=' + liveIds.length);
  for (const qid of liveIds) {
    if (!Q[qid]) add('V4-U-LIVE-DANGLING-' + u.unitId + '-' + qid, 'P1', 'dangling-ref', 'p209.liveQuestions', qid + ' 不在 byQuestionId');
    else if (Q[qid].relation?.liveState !== 'active') add('V4-U-LIVE-NOTACTIVE-' + u.unitId + '-' + qid, 'P1', 'caliber', 'p209.liveQuestions', qid + ' 在节 live 列表但题关系=' + Q[qid].relation?.liveState);
  }
  // sourceRefs 文件存在（去 fragment）
  for (const r of (u.sourceRefs || [])) {
    const fp = fileFromRef(r);
    if (fp && !exists(ROOT + '/' + fp)) add('V4-U-SRC-MISSING-' + u.unitId, 'P2', 'dangling-ref', 'sourceRefs', r);
  }
}

// A3 题视图
for (const q of qv) {
  const qid = q.questionId;
  const v2q = v2i.byQuestionId[qid] || {};
  // ids 指针
  const idChecks = [
    ['modelCardId', q.ids.modelCardId, mcById],
    ['methodCardId', q.ids.methodCardId, methodById],
    ['typeCardId', q.ids.typeCardId, typeById],
  ];
  for (const [f, id, map] of idChecks) {
    if (id && !map.has(id)) add('V4-Q-ID-DANGLING-' + qid + '-' + f, 'P1', 'dangling-ref', 'byQuestionId[' + qid + '].ids.' + f, id + ' 在 v1 源不存在');
  }
  for (const cid of (q.ids.compositeIds || [])) if (!compById.has(cid)) add('V4-Q-COMP-DANGLING-' + qid, 'P1', 'dangling-ref', 'ids.compositeIds', cid);
  if (q.ids.modelCardId && !q.modelCard) add('V4-Q-MODELCARD-NULL-' + qid, 'P1', 'null-pointer', 'byQuestionId[' + qid + '].modelCard', 'ids.modelCardId=' + q.ids.modelCardId + ' 但 modelCard=null');
  if (!q.ids.modelCardId && q.modelCard) add('V4-Q-MODELCARD-EXTRA-' + qid, 'P2', 'inconsistent', 'modelCard', 'ids 为空但对象非空');
  if (q.ids.methodCardId && !q.methodCard) add('V4-Q-METHODCARD-NULL-' + qid, 'P2', 'null-pointer', 'methodCard', 'ids.methodCardId=' + q.ids.methodCardId + ' 但 methodCard=null');
  if (q.modelCard && q.modelCard.modelId !== q.ids.modelCardId) add('V4-Q-MC-MISMATCH-' + qid, 'P1', 'wrong-pointer', 'modelCard.modelId', q.modelCard.modelId + ' != ids.modelCardId ' + q.ids.modelCardId);
  // recall pointers
  for (const p of (q.recallUnitPointers || [])) {
    if (!layerById.has(p.id)) add('V4-Q-RU-DANGLING-' + qid + '-' + p.id, 'P1', 'dangling-ref', 'recallUnitPointers[' + p.layer + ':' + p.id + ']', 'v1 学习吸收层无此 id');
    if (p.inLayer !== layerById.has(p.id)) add('V4-Q-RU-INLAYER-' + qid + '-' + p.id, 'P1', 'wrong-flag', 'recallUnitPointers[].inLayer', 'data=' + p.inLayer + ' 实际=' + layerById.has(p.id));
    if (!p.pointer.includes('id=' + p.id) || !p.pointer.includes('(' + p.layer + ')')) add('V4-Q-RU-PTR-FMT-' + qid + '-' + p.id, 'P2', 'bad-pointer-format', 'pointer', p.pointer);
  }
  // recallUnits 与 v2 冻结数据一致（R3 不重算）
  const ru2 = v2q.recallUnitIds || {};
  for (const layer of ['type', 'knowledge', 'composite', 'question', 'model']) {
    if (JSON.stringify(q.recallUnits[layer] || []) !== JSON.stringify(ru2[layer] || []))
      add('V4-Q-RU-DRIFT-' + qid + '-' + layer, 'P2', 'source-drift', 'recallUnits.' + layer, 'v4=' + JSON.stringify(q.recallUnits[layer]) + ' v2=' + JSON.stringify(ru2[layer]));
  }
  // relation 与 v2 一致
  if (JSON.stringify(q.relation) !== JSON.stringify(v2q.relation)) add('V4-Q-REL-DRIFT-' + qid, 'P1', 'source-drift', 'relation', 'v4 与 v2 byQuestionId.relation 不一致');
  // readiness 与考法桥一致
  const rd = readinessByQ.get(qid);
  if (rd) {
    const expectRd = { live: rd.live || null, candidate: rd.candidate || null, effective: rd.effective || null, evidenceReadyForObjective: !!rd.evidenceReadyForObjective };
    if (JSON.stringify(q.readiness) !== JSON.stringify(expectRd)) add('V4-Q-RD-DRIFT-' + qid, 'P2', 'source-drift', 'readiness', 'v4=' + JSON.stringify(q.readiness) + ' bridge=' + JSON.stringify(expectRd));
  }
  // relearn/evidence 与桥一致
  const rq = v2rel.byQuestionId[qid] || {};
  if (!!q.relearn.eligibleForObjectiveRelearn !== !!rq.eligibleForObjectiveRelearn) add('V4-Q-REL-DRIFT-' + qid, 'P2', 'source-drift', 'relearn.eligibleForObjectiveRelearn', q.relearn.eligibleForObjectiveRelearn + ' vs ' + rq.eligibleForObjectiveRelearn);
  const eq = v2evi.byQuestionId[qid] || {};
  if (!!q.evidence.evidenceEligible !== !!eq.evidenceEligible) add('V4-Q-EVI-DRIFT-' + qid, 'P2', 'source-drift', 'evidence.evidenceEligible', q.evidence.evidenceEligible + ' vs ' + eq.evidenceEligible);
  // unitId / unitSource 与 v3
  const v3q = v3i.byQuestionId[qid] || null;
  const expectUnit = v3q ? v3q.unitId : null;
  if (q.unitId !== expectUnit) add('V4-Q-UNIT-DRIFT-' + qid, 'P1', 'source-drift', 'unitId', q.unitId + ' vs v3 ' + expectUnit);
  if (q.unitId && q.unitSource !== 'p401-live-active') add('V4-Q-UNITSOURCE-' + qid, 'P2', 'caliber', 'unitSource', q.unitSource);
  // unitBridge
  if (q.unitId) {
    if (!q.unitBridge) add('V4-Q-UB-NULL-' + qid, 'P1', 'null-pointer', 'unitBridge', 'unitId=' + q.unitId + ' 但 unitBridge=null');
    else {
      if (q.unitBridge.unitId !== q.unitId) add('V4-Q-UB-ID-' + qid, 'P1', 'wrong-pointer', 'unitBridge.unitId', q.unitBridge.unitId);
      const uv2 = U[q.unitId];
      if (uv2) {
        if (JSON.stringify(q.unitBridge.deepLinks) !== JSON.stringify(uv2.deepLinks)) add('V4-Q-UB-DL-' + qid, 'P2', 'inconsistent', 'unitBridge.deepLinks', '与 byUnitId 视图不一致');
        if (JSON.stringify(q.unitBridge.sixCard) !== JSON.stringify(uv2.sixCard)) add('V4-Q-UB-SIX-' + qid, 'P2', 'inconsistent', 'unitBridge.sixCard', '与 byUnitId 视图不一致');
        if (q.unitBridge.stage.inScope !== uv2.stage.inScope) add('V4-Q-UB-STAGE-' + qid, 'P1', 'inconsistent', 'unitBridge.stage.inScope', q.unitBridge.stage.inScope + ' vs unit 视图 ' + uv2.stage.inScope);
        if (JSON.stringify(q.unitBridge.targets) !== JSON.stringify(uv2.targets)) add('V4-Q-UB-TARGETS-' + qid, 'P2', 'inconsistent', 'unitBridge.targets', '与 byUnitId 视图不一致');
      }
      if (q.unitBridge.inP401Sections !== !!(v3i.byUnitId[q.unitId]?.section?.existsInP401Sections)) add('V4-Q-UB-SEC-' + qid, 'P2', 'caliber', 'unitBridge.inP401Sections', '与 v3 section 标记不一致');
    }
  } else if (q.unitBridge !== null) add('V4-Q-UB-EXTRA-' + qid, 'P2', 'inconsistent', 'unitBridge', 'unitId=null 但 bridge 非 null');
  // availability 重算
  const av = q.availability;
  const avExpect = {
    hasRecallUnits: q.recallUnitPointers.length > 0,
    hasRelearnEligible: !!rq.eligibleForObjectiveRelearn,
    hasEvidenceEligible: !!eq.evidenceEligible,
    hasUnit: !!q.unitId,
    hasDeepLinks: !!(q.unitBridge && q.unitBridge.deepLinks && q.unitBridge.deepLinks.linkCount > 0),
    hasSixCard: !!(q.unitBridge && q.unitBridge.sixCard),
    inStagePack: !!(q.unitBridge && q.unitBridge.stage && q.unitBridge.stage.inScope)
  };
  for (const [k, val] of Object.entries(avExpect)) if (av[k] !== val) add('V4-Q-AVAIL-' + qid + '-' + k, 'P1', 'availability-mismatch', 'availability.' + k, 'data=' + av[k] + ' 重算=' + val);
  // exam 必须 null
  if (q.exam.p206 !== null) add('V4-Q-EXAM-NOTNULL-' + qid, 'P1', 'forged-link', 'exam.p206', JSON.stringify(q.exam.p206).slice(0, 120));
  // learningCard
  const lc = v1l.questionLearningCards.find((c) => c.questionId === qid);
  if (lc && !q.learningCard) add('V4-Q-LC-MISSING-' + qid, 'P2', 'null-pointer', 'learningCard', 'v1 层有学习卡但 v4 null');
  if (!lc && q.learningCard) add('V4-Q-LC-EXTRA-' + qid, 'P2', 'inconsistent', 'learningCard', 'v1 无卡但 v4 非 null');
  // sourceRefs 文件
  for (const r of (q.sourceRefs || [])) {
    const fp = fileFromRef(r);
    if (fp && !exists(ROOT + '/' + fp)) add('V4-Q-SRC-MISSING-' + qid, 'P2', 'dangling-ref', 'sourceRefs', r);
  }
}

// A4 知识视图
for (const k of kv) {
  const kid = k.knowledgeId;
  const kc = kcById.get(kid);
  if (!kc) { add('V4-K-NOV1-' + kid, 'P1', 'dangling-ref', 'byKnowledgeId', 'v1 无此卡'); continue; }
  if (k.p206RecordId !== kc.judgmentCardId) add('V4-K-RID-' + kid, 'P1', 'wrong-pointer', 'p206RecordId', k.p206RecordId + ' != v1 ' + kc.judgmentCardId);
  const e = p206ByRec.get(k.p206RecordId);
  if (!e) add('V4-K-NOEXAM-' + kid, 'P1', 'dangling-ref', 'exam.recordId', k.p206RecordId + ' 不在 v2 考法桥');
  else {
    if (!k.exam) add('V4-K-EXAM-NULL-' + kid, 'P1', 'null-pointer', 'exam', '桥有记录但视图 null');
    else if (k.exam.recordId !== e.recordId || k.exam.knowledgeCardId !== e.knowledgeCardId || k.exam.file !== e.file)
      add('V4-K-EXAM-DRIFT-' + kid, 'P2', 'source-drift', 'exam', 'recordId=' + k.exam.recordId + ' kc=' + k.exam.knowledgeCardId + ' file=' + k.exam.file);
  }
  const unit = layerById.get(k.p206RecordId);
  if (k.recallUnit.present !== !!unit) add('V4-K-RU-PRESENT-' + kid, 'P1', 'wrong-flag', 'recallUnit.present', k.recallUnit.present + ' 实际=' + !!unit);
  if (k.recallUnit.id !== k.p206RecordId) add('V4-K-RU-ID-' + kid, 'P2', 'wrong-pointer', 'recallUnit.id', k.recallUnit.id);
  if (k.questions !== null) add('V4-K-Q-NOTNULL-' + kid, 'P1', 'forged-link', 'questions', '应为 null');
  for (const r of (k.sourceRefs || [])) { const fp = fileFromRef(r); if (fp && !exists(ROOT + '/' + fp)) add('V4-K-SRC-' + kid, 'P2', 'dangling-ref', 'sourceRefs', r); }
}

// A5 模型视图
for (const m of mv) {
  const mid = m.modelId;
  const mc = mcById.get(mid);
  if (!mc) { add('V4-M-NOV1-' + mid, 'P1', 'dangling-ref', 'byModelId', 'v1 无此模型卡'); continue; }
  const unit = layerById.get(mid);
  if (m.recallUnit.present !== !!unit) add('V4-M-RU-' + mid, 'P1', 'wrong-flag', 'recallUnit.present', m.recallUnit.present + ' vs ' + !!unit);
  const expectQs = mc.questionIds || [];
  if (JSON.stringify(m.questions.map((x) => x.questionId)) !== JSON.stringify(expectQs)) add('V4-M-QS-' + mid, 'P1', 'source-drift', 'questions', JSON.stringify(m.questions.map((x) => x.questionId)) + ' vs v1 ' + JSON.stringify(expectQs));
  for (const q of m.questions) {
    if (!Q[q.questionId]) add('V4-M-Q-DANGLING-' + mid + '-' + q.questionId, 'P1', 'dangling-ref', 'questions[].questionId', q.questionId);
    else if (q.unitId !== Q[q.questionId].unitId) add('V4-M-Q-UNIT-' + mid + '-' + q.questionId, 'P2', 'inconsistent', 'questions[].unitId', q.unitId + ' vs 题视图 ' + Q[q.questionId].unitId);
  }
}

// A6 sources 哈希
const srcBad = [];
for (const s of u4.sources || []) {
  const disk = stat(ROOT + '/' + s.path);
  if (!disk) srcBad.push(s.path + ':missing');
  else if (disk.bytes !== s.bytes || disk.sha256 !== s.sha256) srcBad.push(s.path + ':hash');
}
if (srcBad.length) add('V4-SRC-HASH', 'P1', 'stale-hash', '#sources', srcBad.slice(0, 8).join(' | '));

/* ============================================================
 * B. v3 桥：targets / six cards 已在 A 部分；补 dl links 与 byTargetId
 * ============================================================ */
let dlLinkN = 0, dlBad = 0;
for (const [uid, d] of Object.entries(v3dl.byUnitId || {})) {
  for (const l of (d.links || [])) {
    dlLinkN++;
    const pair = toolsPair.get((l.targetType || '') + '||' + String(l.targetId));
    if (l.p300Resolved === true && (!pair || pair.resolved !== true)) {
      dlBad++;
      if (dlBad <= 10) add('V3-DL-RESOLVED-' + uid + '-' + l.targetId, 'P1', 'wrong-pointer', '深链接口桥-v3.json#byUnitId[' + uid + '].links[' + l.targetType + ':' + l.targetId + '].p300Resolved', 'true 但工具桥不可解析/resolved=false；status=' + l.status + ' clickable=' + l.clickable);
    }
  }
}
if (dlBad > 10) add('V3-DL-RESOLVED-MORE', 'P1', 'wrong-pointer', '深链接口桥-v3.json', '另有 ' + (dlBad - 10) + ' 条同类');
// v3 index deepLinkTargets 与 dl.links 一致性
for (const [uid, e] of Object.entries(v3i.byUnitId || {})) {
  const a = JSON.stringify(e.deepLinkTargets || []);
  const b = JSON.stringify((v3dl.byUnitId[uid]?.links || []).map(({ targetType, targetId, params, status, clickable, p300Resolved }) => ({ targetType, targetId, params, status, clickable, p300Resolved })));
  if (a !== b) add('V3-IDX-TARGETS-DRIFT-' + uid, 'P2', 'source-drift', '互通扩展索引-v3.json#byUnitId[' + uid + '].deepLinkTargets', '与深链桥 links 投影不一致');
}
// six 桥磁盘哈希（全 6）
for (const [uid, s] of Object.entries(v3six.byUnitId || {})) {
  const disk = stat(ROOT + '/' + s.cardPath);
  if (!disk) add('V3-SIX-MISSING-' + uid, 'P1', 'dangling-ref', '六科运行桥-v3.json#byUnitId[' + uid + '].cardPath', s.cardPath);
  else if (disk.sha256 !== s.sha256 || disk.bytes !== s.bytes) add('V3-SIX-HASH-' + uid, 'P1', 'stale-hash', '六科运行桥-v3.json#byUnitId[' + uid + ']', 'data ' + s.bytes + '/' + s.sha256.slice(0, 10) + ' disk ' + disk.bytes + '/' + disk.sha256.slice(0, 10));
}

/* ============================================================
 * C. v2 liveState vs 现盘 question-map 重算 + v1 snapshot
 * ============================================================ */
const gkIds = v1i.questions.map((q) => q.questionId);
const activeMap = new Map();
for (const e of qm.entries || []) if (/^GK2026-/.test(e.id) && e.status === 'active') activeMap.set(e.id, e);
const unmappedSet = new Set((qm.unmapped || []).map((u) => u.id));
const truth = { active: [], unmapped: [], absent: [] };
for (const qid of gkIds) {
  if (activeMap.has(qid)) truth.active.push(qid);
  else if (unmappedSet.has(qid)) truth.unmapped.push(qid);
  else truth.absent.push(qid);
}
const truthCnt = { active: truth.active.length, unmapped: truth.unmapped.length, absent: truth.absent.length, total: gkIds.length };
const v2Cnt = { active: 0, unmapped: 0, absent: 0 };
const v2State = {};
for (const [qid, v] of Object.entries(v2i.byQuestionId)) { const s = v.relation?.liveState; v2Cnt[s] = (v2Cnt[s] || 0) + 1; v2State[qid] = s; }
if (JSON.stringify(v2Cnt) !== JSON.stringify({ active: truthCnt.active, unmapped: truthCnt.unmapped, absent: truthCnt.absent }))
  add('V2-LIVESTATE-STALE', 'P1', 'caliber-conflict', '互通扩展索引-v2.json#byQuestionId.relation.liveState', 'v2=' + JSON.stringify(v2Cnt) + ' 现盘重算=' + JSON.stringify(truthCnt) + '（question-map mtime ' + mtime(CONTENT + 'question-map.json') + '，sha ' + sha(fs.readFileSync(CONTENT + 'question-map.json')).slice(0, 12) + '）');
else add('V2-LIVESTATE-MATCH', 'INFO', 'caliber', 'v2 vs question-map 现盘', '3/72/89=164 与现盘一致；v1 knownSnapshot 3/71/89/total163 为 2026-12-30 旧快照（build.mjs L291-298 注明早于 GK2026-WL-07），非冲突但引用时须带日期');
// 逐题 active 关系字段
for (const qid of truth.active) {
  const e = activeMap.get(qid);
  const v2r = v2i.byQuestionId[qid]?.relation || {};
  if (v2r.secId !== e.secId || v2r.typeId !== e.typeId || (v2r.level || null) !== (e.level || null))
    add('V2-ACTIVE-FIELD-' + qid, 'P1', 'wrong-pointer', 'byQuestionId[' + qid + '].relation', 'v2 sec=' + v2r.secId + '/' + v2r.typeId + '/' + v2r.level + ' qm=' + e.secId + '/' + e.typeId + '/' + e.level);
  const v4r = Q[qid]?.relation || {};
  if (v4r.secId !== e.secId) add('V4-ACTIVE-FIELD-' + qid, 'P1', 'wrong-pointer', 'byQuestionId[' + qid + '].relation', 'v4 sec=' + v4r.secId + ' qm=' + e.secId);
}
// 非 active 但出现在 entries（needs-repair/quarantined）的 GK：按 v2 逻辑落入 absent
const gkOtherEntries = (qm.entries || []).filter((e) => /^GK2026-/.test(e.id) && e.status !== 'active');
if (gkOtherEntries.length) add('QM-GK-NONACTIVE', 'P2', 'caliber', 'question-map.json#entries', gkOtherEntries.map((e) => e.id + ':' + e.status).join(', ') + '；v2 build.mjs L62/L84-88 只认 status=active，这些题既不算 active 也不在 unmapped，会被计 absent（present-but-inactive）');
// question-map counts.mapped 口径
if (qm.counts && qm.counts.mapped === (qm.entries || []).length && qm.counts.byStatus.active !== qm.counts.mapped)
  add('QM-MAPPED-CALIBER', 'P2', 'caliber', 'question-map.json#counts.mapped', 'mapped=' + qm.counts.mapped + '=entries 总数，但 byStatus.active=' + qm.counts.byStatus.active + '（needs-repair ' + qm.counts.byStatus['needs-repair'] + ' / quarantined ' + qm.counts.byStatus.quarantined + '）；C5 通道 summary.questionMap.mapped=815 沿用「在 entries」口径，与 v2「live active」口径同名不同义');

/* ============================================================
 * D. 采纳账 / 提案 / 草案 / 契约
 * ============================================================ */
// D1 采纳账 summary 重算
const accCnt = {}; const toCnt = {}; let needs = 0, withD = 0;
for (const e of acc.entries) {
  accCnt[e.adoption] = (accCnt[e.adoption] || 0) + 1;
  toCnt[e.to] = (toCnt[e.to] || 0) + 1;
  if (e.needsFieldDraft) needs++;
  if (e.draftRef) withD++;
}
if (JSON.stringify(acc.summary.byAdoption) !== JSON.stringify(accCnt)) add('ACC-BYADOPTION', 'P1', 'summary-mismatch', '提案采纳账-v4.json#summary.byAdoption', JSON.stringify(acc.summary.byAdoption) + ' vs ' + JSON.stringify(accCnt));
if (acc.summary.total !== acc.entries.length || acc.entries.length !== 46) add('ACC-TOTAL', 'P1', 'count', '#summary.total', acc.summary.total + '/' + acc.entries.length);
if (acc.summary.needsFieldDraft !== needs) add('ACC-NEEDS', 'P1', 'summary-mismatch', 'summary.needsFieldDraft', acc.summary.needsFieldDraft + ' vs ' + needs);
if (acc.summary.withDraft !== withD) add('ACC-WITHDRAFT', 'P1', 'summary-mismatch', 'summary.withDraft', acc.summary.withDraft + ' vs ' + withD);
// byDraft 名实不符：实际是草案状态计数
if (acc.summary.byDraft && Object.keys(acc.summary.byDraft).every((k) => ['PENDING', 'PASS', 'PARTIAL', 'DRIFT'].includes(k)))
  add('ACC-BYDRAFT-SHAPE', 'P1', 'mislabeled-field', '提案采纳账-v4.json#summary.byDraft',
    '字段名 byDraft 暗示「按草案 id 计数」，实际值是草案 check 状态计数 ' + JSON.stringify(acc.summary.byDraft) + '（与 采用草案索引.summary.byState 相同）；契约 md L80 未说明此形状。build.mjs L428 `byDraft: draftsIndex.summary.byState`',
    '改为 byDraftId:{p401…:n} 或更名 byDraftState 并在契约写明');
// draftRef 悬空（build L409 清洗是 no-op）
const draftIds = new Set(di.drafts.map((d) => d.draftId));
const badRef = acc.entries.filter((e) => e.draftRef !== null && !draftIds.has(e.draftRef));
if (badRef.length) add('ACC-DRAFTREF-DANGLING', 'P1', 'dangling-ref', '提案采纳账-v4.json#entries[].draftRef', badRef.map((e) => e.proposalId + '→' + e.draftRef).join('; '));
// 证据文件存在性（抽样全部 path）
let evMiss = 0; const evMissEx = [];
for (const e of acc.entries) for (const ev of (e.evidence || [])) {
  const fp = fileFromRef(ev.path || ev.locator || '');
  if (fp && /^学业工作台\//.test(fp) && !exists(ROOT + '/' + fp)) { evMiss++; if (evMissEx.length < 8) evMissEx.push(e.proposalId + ':' + fp); }
}
if (evMiss) add('ACC-EVIDENCE-MISSING', 'P2', 'dangling-ref', 'entries[].evidence[].path', evMiss + ' 条证据文件不存在：' + evMissEx.join(' | '));
// 顺序
const v2ids = J(V2 + 'data/提案-其他项目-v2.json').proposals.map((p) => p.id);
const v3ids = J(V3 + 'data/提案-其他项目-v3.json').proposals.map((p) => p.id);
if (acc.entries.map((e) => e.proposalId).join('|') !== [...v2ids, ...v3ids].join('|')) add('ACC-ORDER', 'P2', 'order', 'entries', '与 v2+v3 提案原序不一致');

// D2 提案
const pCnt = {}; const pTo = {}; const pFrom = {};
for (const p of pv4.proposals) { pCnt[p.priority] = (pCnt[p.priority] || 0) + 1; pTo[p.to] = (pTo[p.to] || 0) + 1; pFrom[p.from] = (pFrom[p.from] || 0) + 1; }
if (pv4.proposals.length !== 16 || pv4.summary.total !== 16) add('PV4-TOTAL', 'P1', 'count', '提案-其他项目-v4.json', pv4.proposals.length + '/' + pv4.summary.total);
for (const [k, v] of Object.entries({ byPriority: pCnt, byTo: pTo, byFrom: pFrom })) {
  if (JSON.stringify(pv4.summary[k]) !== JSON.stringify(v)) add('PV4-SUM-' + k, 'P2', 'summary-mismatch', 'summary.' + k, JSON.stringify(pv4.summary[k]) + ' vs ' + JSON.stringify(v));
}
// to 命名不统一
const toNames = new Set(pv4.proposals.map((p) => p.to));
if ([...toNames].some((t) => /P300/.test(t)) && [...toNames].some((t) => /P-300/.test(t)))
  add('PV4-TO-NAMING', 'P2', 'unification', '提案-其他项目-v4.json#proposals[].to', '同一 P-300 出现多种写法：' + [...toNames].filter((t) => /300/.test(t)).join(' ｜ '), '统一为项目总表 id（P-300），组合目标用固定分隔符；build.mjs L21 DRAFT_META p300 to="P300/P-301" 与通道 "P-301/P-300" 不一致');
// c0/c5 提案 id 一致
const c0ids = (c0.proposals || []).map((p) => p.id);
const c5ids = (c5.proposals || []).map((p) => p.id);
for (const id of [...c0ids, ...c5ids]) if (!pv4.proposals.some((p) => p.id === id)) add('PV4-MISSING-CHANNEL-' + id, 'P2', 'missing', '提案-其他项目-v4.json', '通道提案 ' + id + ' 未进入 v4 提案文件');

// D3 草案
for (const d of di.drafts) {
  const expectExit = (d.check.state === 'PENDING' || d.check.state === 'PASS') ? 0 : 2;
  if (d.check.exit !== expectExit) add('DRAFT-EXIT-' + d.draftId, 'P1', 'exit-code', '采用草案索引-v4.json#drafts[' + d.draftId + '].check.exit', 'state=' + d.check.state + ' exit=' + d.check.exit + '，契约 md L81 规定应为 ' + expectExit);
  if (d.check.deterministic !== true) add('DRAFT-DET-' + d.draftId, 'P2', 'nondeterministic', 'check.deterministic', 'false');
  const disk = stat(ROOT + '/' + d.paths.draftJson);
  if (!disk || disk.sha256 !== d.hashes.draftJson.sha256) add('DRAFT-HASH-DRAFT-' + d.draftId, 'P1', 'stale-hash', 'hashes.draftJson', 'draft.json 与索引哈希不一致');
  const diskC = stat(ROOT + '/' + d.paths.checkMjs);
  if (!diskC || diskC.sha256 !== d.hashes.checkMjs.sha256) add('DRAFT-HASH-CHECK-' + d.draftId, 'P1', 'stale-hash', 'hashes.checkMjs', 'check.mjs 与索引哈希不一致');
  if (d.check.total !== d.counts.acceptance)
    add('DRAFT-TOTAL-ACCEPT-' + d.draftId, 'P2', 'count-semantics', 'drafts[' + d.draftId + ']', 'check.total=' + d.check.total + ' 但 counts.acceptance=' + d.counts.acceptance + '（passed=' + d.check.passed + '）；README L53 用 check 7/14 口径，契约未解释二者关系，易误读为验收项数不一致');
}

// D4 契约 JSON vs data
if (ct4.adoptionAccount.total !== acc.summary.total) add('CT4-ACC-TOTAL', 'P1', 'contract-mismatch', '接口契约-v4.json#adoptionAccount.total', ct4.adoptionAccount.total + ' vs ' + acc.summary.total);
if (JSON.stringify(ct4.adoptionAccount.byAdoption) !== JSON.stringify(acc.summary.byAdoption)) add('CT4-ACC-BY', 'P1', 'contract-mismatch', '接口契约-v4.json#adoptionAccount.byAdoption', JSON.stringify(ct4.adoptionAccount.byAdoption));
if (ct4.drafts.states.PENDING !== di.summary.byState.PENDING) add('CT4-DRAFTS', 'P2', 'contract-mismatch', 'drafts.states', JSON.stringify(ct4.drafts.states));
for (const lk of ct4.lookupKeys) {
  const actual = { questionId: Object.keys(Q).length, unitId: Object.keys(U).length, knowledgeId: Object.keys(K).length, modelId: Object.keys(M).length }[lk.kind];
  if (lk.count !== actual) add('CT4-KEY-' + lk.kind, 'P1', 'contract-mismatch', 'lookupKeys[' + lk.kind + '].count', lk.count + ' vs ' + actual);
}

/* ============================================================
 * E. v3 六科卡/阶段包 补充：scopeUnits 与 v3 p208 对照
 * ============================================================ */
const scope = new Set((v3st.example.scopeUnits || []).map((x) => x.unitId));
for (const [uid, e] of Object.entries(v3i.byUnitId)) {
  const inScope = !!(e.p208 && e.p208.inScope);
  if (inScope !== scope.has(uid)) add('V3-STAGE-SCOPE-' + uid, 'P1', 'caliber', '阶段包接口桥-v3.json#example.scopeUnits vs 索引 p208.inScope', 'scopeUnits=' + scope.has(uid) + ' p208.inScope=' + inScope);
}
// 阶段桥只有 example 无 byUnitId：v4 L207 sourceRef 对每节都指向 #example.scopeUnits（非本节定位）
const genericStageRef = uv.filter((u) => (u.sourceRefs || []).some((r) => r.endsWith('阶段包接口桥-v3.json#example.scopeUnits'))).length;
if (genericStageRef === 11) add('V4-STAGE-REF-GENERIC', 'P2', 'weak-source-ref', 'byUnitId[*].sourceRefs', '11 节的阶段包来源都指向同一个 #example.scopeUnits，未按 unit 定位（阶段桥本身无 byUnitId，v4 也未使用 example.scopeUnits 做逐节校验）');

/* ============================================================
 * F. 现盘文件 mtime 快照
 * ============================================================ */
const mtimes = {
  readAt, snapshot: SNAP || null,
  'v4/data/统一查询索引-v4.json': mtime(V4 + 'data/统一查询索引-v4.json'),
  'v4/build.mjs': mtime(V4 + 'build.mjs'),
  'v4/verify.mjs': mtime(V4 + 'verify.mjs'),
  'v4/reports/verify-report.json': mtime(V4 + 'reports/verify-report.json'),
  'v4/channels/_基线-pins-v4.json': mtime(V4 + 'channels/_基线-pins-v4.json'),
  'v4/channels/content-resource/channel.json': mtime(V4 + 'channels/content-resource/channel.json'),
  'v4/channels/proposal-adoption/channel.json': mtime(V4 + 'channels/proposal-adoption/channel.json'),
  'content/learning/question-map.json': mtime(CONTENT + 'question-map.json'),
  'v2/data/互通扩展索引-v2.json': mtime(V2 + 'data/互通扩展索引-v2.json'),
  'v3/data/互通扩展索引-v3.json': mtime(V3 + 'data/互通扩展索引-v3.json')
};

const bySev = { P0: 0, P1: 0, P2: 0, INFO: 0 };
for (const r of results) bySev[r.severity] = (bySev[r.severity] || 0) + 1;
const outName = SNAP ? '/results-snapshot.json' : '/results-live.json';
fs.writeFileSync(__dirname + outName, JSON.stringify({ readAt, mtimes, truthCnt, v2Cnt, bySev, results }, null, 2));
console.log('readAt', readAt, 'snapshot', !!SNAP);
console.log('truth', JSON.stringify(truthCnt), 'v2', JSON.stringify(v2Cnt));
console.log('findings', JSON.stringify(bySev), 'total', results.length);
const grouped = {};
for (const r of results.filter((x) => x.severity !== 'INFO')) {
  const key = r.id.replace(/-(GK2026|[A-Z]{2}-\d|SX|HX|SW|YY|YW|WL)/g, '-*').replace(/[A-Z]{2}-\d+(-\d+)?/g, '*');
  (grouped[key] = grouped[key] || []).push(r);
}
for (const [k, arr] of Object.entries(grouped)) {
  console.log('\n### ' + arr[0].severity + ' x' + arr.length + ' ' + k);
  console.log('  WHERE: ' + arr[0].where);
  console.log('  FACT: ' + String(arr[0].fact).slice(0, 400));
  if (arr[1]) console.log('  E.G.2: ' + String(arr[1].fact).slice(0, 300));
}
