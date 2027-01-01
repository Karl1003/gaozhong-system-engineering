import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../../../../../../..');
const V1 = '学业工作台/盘点/项目体系/回执/P-209/互通/v1/';
const V2 = '学业工作台/盘点/项目体系/回执/P-209/互通/v2/';
const V3 = '学业工作台/盘点/项目体系/回执/P-209/互通/v3/';
const V4 = '学业工作台/盘点/项目体系/回执/P-209/互通/v4/';
const GENERATED_AT = '2027-01-01T11:00:00+08:00';
const OWNER = 'P-209 应试专项（互通 v4 并行通道）';
const DRAFT_IDS = ['p401-question-knowledge', 'p201-todayplan-questionids', 'p208-stage-question-pointer', 'p210-six-card-hooks', 'p300-param-direct'];
const DRAFT_META = {
  'p401-question-knowledge': { to: 'P-401', priority: 'P0', title: '题→考点（knowledge 层）外键表：新增可读映射 + question-map 指针' },
  'p201-todayplan-questionids': { to: 'P-201', priority: 'P1', title: 'todayPlan item 透传 questionIds（可选字段，向后兼容）' },
  'p208-stage-question-pointer': { to: 'P-208', priority: 'P1', title: '阶段包 schema 增可选题号/回忆单元指针 p209Refs' },
  'p210-six-card-hooks': { to: 'P-210', priority: 'P1', title: '六科学习节运行卡 v1.1 增可读挂接字段 p209Refs（真题/模型卡）' },
  'p300-param-direct': { to: 'P300/P-301', priority: 'P1', title: 'openTool 参数直达（hash/q/preset）与 links 的 landingStatus' }
};

const abs = (rel) => path.join(ROOT, ...rel.split('/'));
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const readJson = (rel) => JSON.parse(fs.readFileSync(abs(rel), 'utf8'));
const fileRef = (rel) => { const b = fs.readFileSync(abs(rel)); return { path: rel, bytes: b.length, sha256: sha256(b) }; };

const SRC = {
  v1Index: V1 + 'data/数据互通索引.json',
  v1Layer: V1 + 'data/学习吸收层.json',
  v2Index: V2 + 'data/互通扩展索引-v2.json',
  v2Relearn: V2 + 'data/回炉接口桥-v2.json',
  v2Evidence: V2 + 'data/证据接口桥-v2.json',
  v2Exam: V2 + 'data/考法接口桥-v2.json',
  v2Contract: V2 + 'data/接口契约-v2.json',
  v2Proposals: V2 + 'data/提案-其他项目-v2.json',
  v3Index: V3 + 'data/互通扩展索引-v3.json',
  v3DeepLink: V3 + 'data/深链接口桥-v3.json',
  v3Stage: V3 + 'data/阶段包接口桥-v3.json',
  v3Six: V3 + 'data/六科运行桥-v3.json',
  v3Tools: V3 + 'data/工具实验桥-v3.json',
  v3Contract: V3 + 'data/接口契约-v3.json',
  v3Proposals: V3 + 'data/提案-其他项目-v3.json'
};

function jstr(o) { return JSON.stringify(o); }
function stable(o) { return JSON.stringify(o, null, 2) + '\n'; }

function buildUnified() {
  const v1 = readJson(SRC.v1Index);
  const layer = readJson(SRC.v1Layer);
  const v2i = readJson(SRC.v2Index);
  const rel = readJson(SRC.v2Relearn);
  const evi = readJson(SRC.v2Evidence);
  const exm = readJson(SRC.v2Exam);
  const v3i = readJson(SRC.v3Index);
  const dl = readJson(SRC.v3DeepLink);
  const st = readJson(SRC.v3Stage);
  const six = readJson(SRC.v3Six);
  const tb = readJson(SRC.v3Tools);

  const qById = new Map(v1.questions.map((q) => [q.questionId, q]));
  const kcById = new Map(v1.knowledgeCards.map((k) => [k.knowledgeCardId, k]));
  const mcById = new Map(v1.modelCards.map((m) => [m.id, m]));
  const methodByQ = new Map(v1.methodCards.map((m) => [m.questionId, m]));
  const unitById = new Map(layer.judgmentRecallUnits.map((u) => [u.id, u]));
  const lcByQ = new Map(layer.questionLearningCards.map((c) => [c.questionId, c]));
  const readinessByQ = new Map(exm.p401.readiness.map((r) => [r.questionId, r]));
  const p206ByRecord = new Map(exm.p206.entries.map((e) => [e.recordId, e]));

  const layerPointer = (id, layerName) => V1 + 'data/学习吸收层.json#judgmentRecallUnits[id=' + id + '](' + layerName + ')';

  const unitBridgeOf = (unitId) => {
    if (!unitId) return null;
    const e = v3i.byUnitId[unitId];
    if (!e) return null;
    const d = dl.byUnitId[unitId] || null;
    const c = six.byUnitId[unitId] || null;
    return {
      unitId,
      section: e.section,
      inP401Sections: !!(e.section && e.section.existsInP401Sections),
      deepLinks: d ? {
        covered: d.covered, linkCount: d.linkCount, clickable: d.clickable, pairingState: d.pairingState,
        byStatus: d.byStatus, byTargetType: d.byTargetType, gapCount: (d.gaps || []).length, links: d.links
      } : null,
      sixCard: c ? {
        title: c.title, cardPath: c.cardPath, bytes: c.bytes, sha256: c.sha256, lineCount: c.lineCount,
        headings: c.headings, hasLinksSection: c.hasLinksSection, mentionsP209: c.mentionsP209, p205LinkCount: c.p205LinkCount
      } : null,
      stage: e.p208 ? { inScope: e.p208.inScope, stageIds: e.p208.stageIds, tiers: e.p208.tiers } : { inScope: false, stageIds: [], tiers: [] },
      targets: e.deepLinkTargets || [],
      availability: e.availability
    };
  };

  const byQuestionId = {};
  for (const q of v1.questions) {
    const qid = q.questionId;
    const v2q = v2i.byQuestionId[qid] || {};
    const rq = rel.byQuestionId[qid] || {};
    const eq = evi.byQuestionId[qid] || {};
    const rd = readinessByQ.get(qid) || null;
    const v3q = v3i.byQuestionId[qid] || null;
    const lc = lcByQ.get(qid) || null;
    const meth = methodByQ.get(qid) || null;
    const mc = mcById.get(v2q.modelCardId) || null;
    const ruIds = v2q.recallUnitIds || { type: [], knowledge: [], composite: [], question: [], model: [] };
    const recallPointers = [];
    for (const layerName of ['type', 'knowledge', 'composite', 'question', 'model']) {
      for (const id of (ruIds[layerName] || [])) {
        recallPointers.push({ layer: layerName, id, pointer: layerPointer(id, layerName), inLayer: unitById.has(id) });
      }
    }
    const unitId = v3q ? v3q.unitId : null;
    const ub = unitBridgeOf(unitId);
    byQuestionId[qid] = {
      questionId: qid,
      subject: q.subject, subjectCode: q.subjectCode, n: q.n, type: q.type, kind: q.kind,
      scoringMode: q.scoringMode, maxScore: q.maxScore,
      knowledge: q.knowledge, short: q.short, toolName: q.toolName, reviewStatus: q.reviewStatus,
      ids: {
        modelFamilyId: v2q.modelFamilyId || null, modelCardId: v2q.modelCardId || null,
        methodCardId: v2q.methodCardId || null, methodCardMissing: !!v2q.methodCardMissing,
        typeCardId: v2q.typeCardId || null, compositeIds: v2q.compositeIds || [],
        judgmentCardId: q.source ? q.source.judgmentCardId : null
      },
      bank: { bankFile: q.source ? q.source.bankFile : null, packSourceFile: q.source ? q.source.packSourceFile : null, links: q.links || null },
      recallUnits: ruIds,
      recallUnitPointers: recallPointers,
      learningCard: lc ? {
        pointer: v2q.learningCardPointer || (V1 + 'data/学习吸收层.json#questionLearningCards[questionId=' + qid + ']'),
        modelFamilyName: lc.modelFamilyName || null,
        hasFiveStepScaffold: !!lc.fiveStepScaffold,
        retrievalPromptCount: Array.isArray(lc.retrievalPrompts) ? lc.retrievalPrompts.length : 0
      } : null,
      methodCard: meth ? { id: meth.id, short: meth.short, toolName: meth.toolName, reviewStatus: meth.reviewStatus, sourceFile: meth.sourceFile } : null,
      modelCard: mc ? {
        modelId: mc.id, name: mc.name, familyId: mc.familyId, familyName: mc.familyName,
        knowledge: mc.knowledge, toolName: mc.toolName, typeCardId: mc.typeCardId,
        compositeIds: mc.compositeIds, reviewStatus: mc.reviewStatus
      } : null,
      relearn: {
        eligibleForObjectiveRelearn: !!rq.eligibleForObjectiveRelearn,
        note: rq.objectiveRelearnNote || null,
        retention: rq.retention || null
      },
      evidence: {
        evidenceEligible: !!eq.evidenceEligible,
        note: eq.evidenceEligibleNote || null,
        anchors: eq.anchors || null,
        knowledgeLayer: eq.knowledgeLayer || null
      },
      exam: { p206: null, note: '题→考法（P-206 record）无正式外键；v2 不伪造，按 knowledgeCardId 走考法桥（byKnowledgeId）' },
      relation: v2q.relation || null,
      readiness: rd ? { live: rd.live || null, candidate: rd.candidate || null, effective: rd.effective || null, evidenceReadyForObjective: !!rd.evidenceReadyForObjective } : null,
      unitId,
      unitSource: v3q ? v3q.unitSource : null,
      unitBridge: ub,
      availability: {
        hasRecallUnits: recallPointers.length > 0,
        hasRelearnEligible: !!rq.eligibleForObjectiveRelearn,
        hasEvidenceEligible: !!eq.evidenceEligible,
        hasUnit: !!unitId,
        hasDeepLinks: !!(ub && ub.deepLinks && ub.deepLinks.linkCount > 0),
        hasSixCard: !!(ub && ub.sixCard),
        inStagePack: !!(ub && ub.stage && ub.stage.inScope)
      },
      sourceRefs: [
        SRC.v1Index + '#questions[questionId=' + qid + ']',
        SRC.v1Layer + '#questionLearningCards[questionId=' + qid + ']',
        SRC.v2Index + '#byQuestionId[' + qid + ']',
        SRC.v2Relearn + '#byQuestionId[' + qid + ']',
        SRC.v2Evidence + '#byQuestionId[' + qid + ']',
        SRC.v2Exam + '#p401.readiness[questionId=' + qid + ']',
        SRC.v3Index + '#byQuestionId[' + qid + ']'
      ]
    };
  }

  const byUnitId = {};
  for (const uid of Object.keys(v3i.byUnitId).sort()) {
    const e = v3i.byUnitId[uid];
    const d = dl.byUnitId[uid] || null;
    const c = six.byUnitId[uid] || null;
    const liveQs = (e.p209 && e.p209.liveQuestions) || [];
    byUnitId[uid] = {
      unitId: uid,
      subject: e.subject,
      section: e.section,
      p205: e.p205,
      p208: e.p208,
      p210: e.p210,
      p209: { liveQuestions: liveQs, liveQuestionCount: (e.p209 && e.p209.liveQuestionCount) || liveQs.length },
      deepLinks: d ? {
        covered: d.covered, linkCount: d.linkCount, clickable: d.clickable, pairingState: d.pairingState,
        byStatus: d.byStatus, byTargetType: d.byTargetType, links: d.links, gaps: d.gaps
      } : null,
      sixCard: c ? {
        title: c.title, cardPath: c.cardPath, bytes: c.bytes, sha256: c.sha256, lineCount: c.lineCount,
        headings: c.headings, hasLinksSection: c.hasLinksSection, mentionsP209: c.mentionsP209, p205LinkCount: c.p205LinkCount
      } : null,
      stage: { stageId: st.example.stageId, ...e.p208 },
      targets: e.deepLinkTargets || [],
      availability: e.availability,
      sourceRefs: [SRC.v3Index + '#byUnitId[' + uid + ']', SRC.v3DeepLink + '#byUnitId[' + uid + ']', SRC.v3Six + '#byUnitId[' + uid + ']', SRC.v3Stage + '#example.scopeUnits']
    };
  }

  const byKnowledgeId = {};
  const kToRecord = {};
  for (const k of v1.knowledgeCards) {
    const kid = k.knowledgeCardId;
    const rid = k.judgmentCardId;
    kToRecord[kid] = rid;
    const e = p206ByRecord.get(rid) || null;
    const unit = unitById.get(rid) || null;
    byKnowledgeId[kid] = {
      knowledgeId: kid,
      p206RecordId: rid,
      subject: k.subject, subjectCode: k.subjectCode, boardId: k.boardId, boardName: k.boardName,
      name: k.name, howTested: k.howTested || null, reviewStatus: k.reviewStatus,
      recallUnit: { id: rid, layer: 'knowledge', pointer: layerPointer(rid, 'knowledge'), present: !!unit, promptKinds: unit ? [...new Set((unit.prompts || []).map((p) => p.kind))] : [] },
      exam: e ? {
        recordId: e.recordId, knowledgeCardId: e.knowledgeCardId, name: e.name,
        subject: e.subject, subjectCode: e.subjectCode, boardId: e.boardId,
        fieldKeys: e.fieldKeys, hasKeyStep: e.hasKeyStep, reviewStatus: e.reviewStatus,
        file: e.file, shardPath: e.shardPath, originBoardFile: e.originBoardFile, sourcePointer: e.sourcePointer
      } : null,
      questions: null,
      questionsNote: '题→考点（knowledge 层）无正式外键：v1/v2 均留空，不伪造；补法见 drafts/p401-question-knowledge',
      sourceRefs: [SRC.v1Index + '#knowledgeCards[knowledgeCardId=' + kid + ']', SRC.v1Layer + '#judgmentRecallUnits[id=' + rid + ']', SRC.v2Exam + '#p206.entries[recordId=' + rid + ']']
    };
  }

  const byModelId = {};
  for (const m of v1.modelCards) {
    const mid = m.id;
    const unit = unitById.get(mid) || null;
    byModelId[mid] = {
      modelId: mid,
      subject: m.subject, subjectCode: m.subjectCode, name: m.name,
      familyId: m.familyId, familyName: m.familyName,
      knowledge: m.knowledge, toolName: m.toolName,
      typeCardId: m.typeCardId, compositeIds: m.compositeIds || [], reviewStatus: m.reviewStatus,
      recallUnit: { id: mid, layer: 'model', pointer: layerPointer(mid, 'model'), present: !!unit, promptKinds: unit ? [...new Set((unit.prompts || []).map((p) => p.kind))] : [] },
      questions: (m.questionIds || []).map((qid) => {
        const q = byQuestionId[qid];
        return { questionId: qid, short: q ? q.short : null, kind: q ? q.kind : null, scoringMode: q ? q.scoringMode : null, unitId: q ? q.unitId : null };
      }),
      toolsNote: 'toolName 是自然语言工具名，没有 P-300 工具 id；不臆造映射（见 drafts/p300-param-direct）',
      sourceRefs: [SRC.v1Index + '#modelCards[id=' + mid + ']', SRC.v1Layer + '#judgmentRecallUnits[id=' + mid + ']']
    };
  }

  const p206Alias = {};
  for (const k of v1.knowledgeCards) p206Alias[k.judgmentCardId] = k.knowledgeCardId;

  const qViews = Object.values(byQuestionId);
  const summary = {
    questions: qViews.length,
    units: Object.keys(byUnitId).length,
    knowledge: Object.keys(byKnowledgeId).length,
    models: Object.keys(byModelId).length,
    questionCoverage: {
      withUnit: qViews.filter((v) => v.availability.hasUnit).length,
      withUnitAndDeepLinks: qViews.filter((v) => v.availability.hasUnit && v.availability.hasDeepLinks).length,
      withUnitAndSixCard: qViews.filter((v) => v.availability.hasUnit && v.availability.hasSixCard).length,
      withUnitInStagePack: qViews.filter((v) => v.availability.hasUnit && v.availability.inStagePack).length,
      relearnEligible: qViews.filter((v) => v.availability.hasRelearnEligible).length,
      evidenceEligible: qViews.filter((v) => v.availability.hasEvidenceEligible).length,
      withRecallUnits: qViews.filter((v) => v.availability.hasRecallUnits).length,
      relationActive: qViews.filter((v) => v.relation && v.relation.liveState === 'active').length,
      examLinked: 0
    },
    unitCoverage: {
      deepLinks: Object.values(byUnitId).filter((u) => u.availability.hasDeepLinks).length,
      sixCards: Object.values(byUnitId).filter((u) => u.availability.hasCard).length,
      inStagePack: Object.values(byUnitId).filter((u) => u.availability.inStagePack).length,
      withP209Live: Object.values(byUnitId).filter((u) => u.p209.liveQuestionCount > 0).length
    },
    knowledgeCoverage: {
      withExamRecord: Object.values(byKnowledgeId).filter((k) => k.exam).length,
      withRecallUnit: Object.values(byKnowledgeId).filter((k) => k.recallUnit.present).length,
      withQuestionLinks: 0
    },
    modelCoverage: {
      withRecallUnit: Object.values(byModelId).filter((m) => m.recallUnit.present).length,
      totalQuestionRefs: Object.values(byModelId).reduce((a, m) => a + m.questions.length, 0)
    }
  };

  const inputList = [SRC.v1Index, SRC.v1Layer, SRC.v2Index, SRC.v2Relearn, SRC.v2Evidence, SRC.v2Exam, SRC.v3Index, SRC.v3DeepLink, SRC.v3Stage, SRC.v3Six, SRC.v3Tools].map(fileRef);

  return {
    schema: 'p209/interop-unified-index/v4',
    version: '4.0.0',
    packageId: 'p209-interop-v4',
    generatedAt: GENERATED_AT,
    status: 'available-for-consumption',
    owner: OWNER,
    purpose: 'P-209 互通 v4 统一查询入口：按 questionId / unitId / knowledgeId / modelId 一次取合并视图（题库/回忆单元/回炉/证据/考法/题关系/深链/阶段包/六科卡/工具实验）。只读拼装，正文只在 v1 与各原项目文件。',
    lookupKeys: {
      questionId: { view: 'byQuestionId', count: Object.keys(byQuestionId).length, example: 'GK2026-SX-06' },
      unitId: { view: 'byUnitId', count: Object.keys(byUnitId).length, example: 'SX-4-4' },
      knowledgeId: { view: 'byKnowledgeId', count: Object.keys(byKnowledgeId).length, example: 'SX-GN-030', alias: 'p206RecordId（P206-EXAM-*）经 aliases.p206RecordIdToKnowledgeId' },
      modelId: { view: 'byModelId', count: Object.keys(byModelId).length, example: 'MD-SX-01' }
    },
    summary,
    consumption: {
      cli: 'node lookup-v4.mjs q <questionId> | u <unitId> | k <knowledgeId> | m <modelId> | stats | adoption | drafts | proposals [--to X] | contract',
      resolver: "import { resolveUnified } from './adapters/unified-resolver.mjs'",
      rules: [
        'R1 只读拼装：正文只在 v1 学习吸收层与各原项目文件，v4 只放指针与已算好的字段',
        'R2 不伪造：题→考点（knowledge 层）与 题→P-206 考法无正式外键，一律 null 并在 note 说明',
        'R3 不重复：不重算关系/考法/证据/回炉，直接引用 v2/v3 结果；消费方只记 v4 一个入口',
        'R4 不写上游：只落 v4/；其他项目只出草案与提案',
        'R5 基线钉死：verify 对 pins 重算 SHA-256，漂移 FAIL',
        'R6 fixtureOnly：samples/*.fixture.json 带 fixtureOnly:true，不入正式写入路径',
        'R7 与应试专项正式源不重合：不读不写 v33/pending62/复合卡/正式三源/v2-split',
        'R8 草案只提案：drafts/*/check.mjs 当前应 PENDING；目标采纳后 check 转 PASS，届时重出本索引'
      ]
    },
    aliases: { p206RecordIdToKnowledgeId: p206Alias, knowledgeIdToP206RecordId: kToRecord },
    sources: inputList,
    byQuestionId,
    byUnitId,
    byKnowledgeId,
    byModelId
  };
}

function runCheck(mjsPath) {
  let out = '';
  let exit = 0;
  try {
    out = execFileSync(process.execPath, [mjsPath], { encoding: 'utf8', cwd: path.dirname(mjsPath), timeout: 120000 });
  } catch (e) {
    out = (e.stdout || '') + (e.stderr || '');
    exit = typeof e.status === 'number' ? e.status : 99;
  }
  const lines = out.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  const last = lines.length ? lines[lines.length - 1] : '';
  const m = /^P209_V4_DRAFT (\S+) (PENDING|PARTIAL|PASS|DRIFT) (\d+)\/(\d+) checks$/.exec(last);
  return {
    exit, lastLine: last,
    parsed: m ? { draftId: m[1], state: m[2], passed: Number(m[3]), total: Number(m[4]) } : null,
    outputSha256: sha256(Buffer.from(out, 'utf8'))
  };
}

function buildDrafts() {
  const drafts = [];
  for (const id of DRAFT_IDS) {
    const dir = abs(V4 + 'drafts/' + id);
    const dp = path.join(dir, 'draft.json');
    if (!fs.existsSync(dp)) continue;
    const d = JSON.parse(fs.readFileSync(dp, 'utf8'));
    const cp = path.join(dir, 'check.mjs');
    const r1 = fs.existsSync(cp) ? runCheck(cp) : null;
    const r2 = r1 ? runCheck(cp) : null;
    drafts.push({
      draftId: id,
      title: d.title || null,
      status: d.status || null,
      fromProposals: d.fromProposals || [],
      target: { project: d.target ? d.target.project : null, name: d.target ? d.target.name : null, files: (d.target && d.target.files) || [] },
      counts: { fields: (d.fields || []).length, ops: (d.ops || []).length, acceptance: (d.acceptance || []).length },
      check: {
        state: r1 && r1.parsed ? r1.parsed.state : 'DRIFT',
        passed: r1 && r1.parsed ? r1.parsed.passed : 0,
        total: r1 && r1.parsed ? r1.parsed.total : 0,
        exit: r1 ? r1.exit : 99,
        deterministic: !!(r1 && r2 && r1.outputSha256 === r2.outputSha256),
        lastLine: r1 ? r1.lastLine : null
      },
      paths: {
        readme: V4 + 'drafts/' + id + '/README.md',
        draftJson: V4 + 'drafts/' + id + '/draft.json',
        checkMjs: V4 + 'drafts/' + id + '/check.mjs'
      },
      hashes: {
        draftJson: fs.existsSync(dp) ? fileRef(V4 + 'drafts/' + id + '/draft.json') : null,
        checkMjs: fs.existsSync(cp) ? fileRef(V4 + 'drafts/' + id + '/check.mjs') : null
      }
    });
  }
  const states = {};
  for (const d of drafts) states[d.check.state] = (states[d.check.state] || 0) + 1;
  return {
    schema: 'p209/interop-v4/adoption-drafts-index',
    version: '4.0.0',
    packageId: 'p209-interop-v4',
    generatedAt: GENERATED_AT,
    status: 'available-for-consumption',
    owner: OWNER,
    note: '字段级采用草案索引：只提案不代改；check.state=PENDING 表示目标项目尚未采纳（当前应全 PENDING），PASS 表示已采纳且通过验收。',
    drafts,
    summary: { total: drafts.length, byState: states, targets: drafts.map((d) => d.target.project) }
  };
}

function buildAdoption(draftsIndex) {
  const chPath = abs(V4 + 'channels/proposal-adoption/channel.json');
  if (!fs.existsSync(chPath)) return null;
  const ch = JSON.parse(fs.readFileSync(chPath, 'utf8'));
  const draftIds = new Set(draftsIndex.drafts.map((d) => d.draftId));
  const entries = (ch.entries || []).map((e) => ({ ...e, draftRef: e.draftRef && draftIds.has(e.draftRef) ? e.draftRef : (e.draftRef || null) }));
  const adoptionCounts = {};
  const toCounts = {};
  let needs = 0, withDraft = 0;
  for (const e of entries) {
    adoptionCounts[e.adoption] = (adoptionCounts[e.adoption] || 0) + 1;
    toCounts[e.to] = (toCounts[e.to] || 0) + 1;
    if (e.needsFieldDraft) needs++;
    if (e.draftRef) withDraft++;
  }
  return {
    schema: 'p209/interop-v4/proposal-adoption-account',
    version: '4.0.0',
    packageId: 'p209-interop-v4',
    generatedAt: GENERATED_AT,
    status: 'available-for-consumption',
    owner: OWNER,
    note: 'v2 21 条 + v3 25 条 = 46 条提案的现盘采纳账（来自 channels/proposal-adoption）。adoption 只以现盘证据为准；draftRef 指向 v4 字段级采用草案（drafts/<id>/）。',
    source: { channel: V4 + 'channels/proposal-adoption/channel.json', file: fileRef(V4 + 'channels/proposal-adoption/channel.json') },
    summary: { total: entries.length, byAdoption: adoptionCounts, byTo: toCounts, needsFieldDraft: needs, withDraft, byDraft: draftsIndex.summary.byState },
    entries
  };
}

function buildProposals(draftsIndex) {
  const chIds = ['proposal-adoption', 'content-resource'];
  const items = [];
  const channelOf = {};
  for (const id of chIds) {
    const p = abs(V4 + 'channels/' + id + '/channel.json');
    if (!fs.existsSync(p)) continue;
    const ch = JSON.parse(fs.readFileSync(p, 'utf8'));
    for (const pr of (ch.proposals || [])) {
      items.push({ id: pr.id, from: id, to: pr.to, priority: pr.priority || 'P2', title: pr.title, detail: pr.detail || pr.detailNote || null });
      channelOf[id] = (channelOf[id] || 0) + 1;
    }
  }
  for (const d of draftsIndex.drafts) {
    const meta = DRAFT_META[d.draftId] || { to: d.target.project, priority: 'P1', title: d.draftId };
    items.push({
      id: 'p209-v4-d-' + d.draftId,
      from: 'adoption-draft',
      to: meta.to,
      priority: meta.priority,
      title: '采用字段级草案：' + meta.title,
      detail: '字段级采用草案 + 只读验收脚本：' + V4 + 'drafts/' + d.draftId + '/（check 当前 ' + d.check.state + ' ' + d.check.passed + '/' + d.check.total + '）；来源提案 ' + d.fromProposals.join(' / '),
      draftRef: d.draftId
    });
  }
  const byTo = {}, byPriority = {}, byFrom = {};
  for (const it of items) {
    byTo[it.to] = (byTo[it.to] || 0) + 1;
    byPriority[it.priority] = (byPriority[it.priority] || 0) + 1;
    byFrom[it.from] = (byFrom[it.from] || 0) + 1;
  }
  return {
    schema: 'p209/interop-v4/proposals',
    version: '4.0.0',
    packageId: 'p209-interop-v4',
    generatedAt: GENERATED_AT,
    status: 'available-for-consumption',
    owner: OWNER,
    note: 'v4 新提案（只提案不代改）：通道提案 + 5 份字段级采用草案的采纳提案。',
    summary: { total: items.length, byTo, byPriority, byFrom, channelProposals: channelOf, draftAdoptionProposals: draftsIndex.drafts.length },
    proposals: items
  };
}

function buildContract(unified, draftsIndex, adoption) {
  return {
    schema: 'p209/interop-contract/v4',
    version: '4.0.0',
    packageId: 'p209-interop-v4',
    generatedAt: GENERATED_AT,
    status: 'available-for-consumption',
    owner: OWNER,
    purpose: 'P-209 互通 v4 的统一入口契约：一个索引、一个 CLI、一个解析器、四种键（questionId / unitId / knowledgeId / modelId）取合并视图；v2/v3 的桥文件仍可单独消费，但新消费方只记 v4 入口。',
    entry: {
      index: V4 + 'data/统一查询索引-v4.json',
      cli: 'node lookup-v4.mjs <q|u|k|m> <id>',
      resolver: 'adapters/unified-resolver.mjs → resolveUnified(kind, id)',
      stats: 'node lookup-v4.mjs stats',
      adoption: 'node lookup-v4.mjs adoption [--to X] [--status S]',
      drafts: 'node lookup-v4.mjs drafts'
    },
    lookupKeys: [
      { kind: 'questionId', view: 'byQuestionId', count: unified.summary.questions, example: 'GK2026-SX-06', merges: ['题库(v1 questions)', '回忆单元 5 层(v1 学习吸收层指针)', '学习卡 pointer', '方法卡/模型卡', '回炉(v2 回炉桥)', '证据(v2 证据桥)', '考法(题→p206 无外键 → null)', '题关系(v2 readiness)', '学习节桥(v3：unitId → 深链/阶段包/六科卡/工具实验 targets)'] },
      { kind: 'unitId', view: 'byUnitId', count: unified.summary.units, example: 'SX-4-4', merges: ['section', 'P-205 深链(P-205)', 'P-210 六科卡', 'P-208 阶段包归属', 'P-209 live active 题', 'P-300 target 解析', 'availability'] },
      { kind: 'knowledgeId', view: 'byKnowledgeId', count: unified.summary.knowledge, example: 'SX-GN-030', alias: 'p206RecordId(P206-EXAM-*) → aliases.p206RecordIdToKnowledgeId', merges: ['知识卡(v1)', '考法记录(v2 考法桥)', '知识层回忆单元(v1 学习吸收层)', '题(null：无正式外键)'] },
      { kind: 'modelId', view: 'byModelId', count: unified.summary.models, example: 'MD-SX-01', merges: ['模型卡(v1)', '模型层回忆单元(v1)', '所属题及其学习节 unitId', 'toolName(自然语言，无工具 id)'] }
    ],
    rules: [
      'R1 只读拼装：正文只在 v1 学习吸收层与各原项目文件，v4 只放指针与已算好的字段',
      'R2 不伪造：题→考点（knowledge 层）与 题→P-206 考法无正式外键，一律 null 并在 note 说明',
      'R3 不重复：不重算关系/考法/证据/回炉，直接引用 v2/v3 结果；v2/v3 桥文件继续可单独消费',
      'R4 不写上游：只落 v4/；其他项目只出草案（drafts/）与提案（data/提案-其他项目-v4.json）',
      'R5 基线钉死：verify 对 channels/_基线-pins-v4.json 重算 SHA-256，任一漂移 FAIL',
      'R6 fixtureOnly：samples/*.fixture.json 带 fixtureOnly:true，不入任何正式写入路径',
      'R7 与应试专项正式源不重合：不读不写 v33 回写、pending62、复合卡裁定、v19 判断库、物理判断卡、v26 题模层、v2-split',
      'R8 草案只提案：drafts/<id>/check.mjs 当前应 PENDING；目标采纳后 check 转 PASS/PARTIAL，由目标项目窗或 P-209 重跑 v4 build 刷新索引'
    ],
    adoptionAccount: { file: V4 + 'data/提案采纳账-v4.json', total: adoption ? adoption.summary.total : 0, byAdoption: adoption ? adoption.summary.byAdoption : {} },
    drafts: { index: V4 + 'data/采用草案索引-v4.json', ids: draftsIndex.drafts.map((d) => d.draftId), states: draftsIndex.summary.byState },
    proposals: { file: V4 + 'data/提案-其他项目-v4.json' },
    nonGoals: ['不重造题库', '不重建回炉/调度引擎', '不重建证据引擎', '不写 P-401 题关系/知识图/考点外键', '不重写 todayPlan/阶段包/六科卡/工具实现', '不代改其他项目任何文件', '不碰 v33/pending62/复合卡/正式三源/v2-split', '不部署不打包'],
    rollbackPoint: '删除 回执/P-209/互通/v4/ 整个目录即完全回滚（全部为新增文件，不改任何上游）。'
  };
}

export function buildAll(opts = {}) {
  const write = opts.write !== false;
  const problems = [];
  const unified = buildUnified();
  const files = {};
  files['data/统一查询索引-v4.json'] = stable(unified);
  if (write) {
    fs.mkdirSync(abs(V4 + 'data'), { recursive: true });
    fs.mkdirSync(abs(V4 + 'reports'), { recursive: true });
    fs.writeFileSync(abs(V4 + 'data/统一查询索引-v4.json'), files['data/统一查询索引-v4.json']);
  }
  const draftsIndex = buildDrafts();
  files['data/采用草案索引-v4.json'] = stable(draftsIndex);
  const adoption = buildAdoption(draftsIndex);
  if (adoption) files['data/提案采纳账-v4.json'] = stable(adoption); else problems.push('missing channel proposal-adoption');
  const proposals = buildProposals(draftsIndex);
  files['data/提案-其他项目-v4.json'] = stable(proposals);
  const contract = buildContract(unified, draftsIndex, adoption);
  files['data/接口契约-v4.json'] = stable(contract);

  const outputs = [];
  for (const [rel, content] of Object.entries(files)) {
    const buf = Buffer.from(content, 'utf8');
    outputs.push({ path: V4 + rel, bytes: buf.length, sha256: sha256(buf) });
    if (write) fs.writeFileSync(abs(V4 + rel), content);
  }
  const report = {
    schema: 'p209/interop-v4/build-report',
    version: '4.0.0',
    packageId: 'p209-interop-v4',
    generatedAt: GENERATED_AT,
    at: GENERATED_AT,
    outputs: outputs.length + 1,
    files: outputs,
    problems,
    inputs: unified.sources.map((s) => ({ path: s.path, bytes: s.bytes, sha256: s.sha256 })),
    summary: { unified: unified.summary, drafts: draftsIndex.summary, adoption: adoption ? adoption.summary : null, proposals: proposals.summary }
  };
  const reportStr = stable(report);
  files['reports/build-report.json'] = reportStr;
  if (write) fs.writeFileSync(abs(V4 + 'reports/build-report.json'), reportStr);
  return { files, report, unified, draftsIndex, adoption, proposals, contract, problems };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const r = buildAll({ write: true });
  console.log('P209_INTEROP_V4_BUILD ' + (r.problems.length ? 'WARN' : 'OK') + ' outputs=' + r.report.outputs + ' problems=' + r.problems.length);
  for (const f of r.report.files) console.log('  ' + f.path + ' ' + f.bytes + ' ' + f.sha256.slice(0, 16));
  for (const p of r.problems) console.log('  PROBLEM ' + p);
}
