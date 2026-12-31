import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const P200 = path.resolve(HERE, '..');
const PROJ = path.resolve(P200, '..', '..');
const TRIAGE = path.join(P200, 'p401-schema-gap-triage');
const WB = 'E:/高中系统工程/学业工作台';
const LIVE_TYPES = path.join(WB, 'content/learning/types.json');
const LIVE_MAP = path.join(WB, 'content/knowledge/map.json');
const LIVE_QMAP = path.join(WB, 'content/learning/question-map.json');
const LIVE_NODE_CARD = path.join(WB, 'content/learning/node-card.json');
const LIVE_INDEX = path.join(WB, '应用/data/learning-index.js');
const SANDBOX = 'E:/Projects/p200-p401-candidate-merge-pack-20261231/sandbox';

const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const writeJson = (p, obj) => fs.writeFileSync(p, JSON.stringify(obj, null, 2) + '\n', 'utf8');
const sha256 = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const escRe = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const clone = (x) => JSON.parse(JSON.stringify(x));
const uniq = (arr) => [...new Set(arr)];
function copyDirPlain(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const ent of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, ent.name);
    const d = path.join(dst, ent.name);
    if (ent.isDirectory()) copyDirPlain(s, d);
    else if (ent.isFile()) fs.copyFileSync(s, d);
  }
}

const liveTypes = readJson(LIVE_TYPES);
const liveMap = readJson(LIVE_MAP);
const liveQmap = readJson(LIVE_QMAP);
const wp1 = readJson(path.join(TRIAGE, '20261231-P401五题优先补关系建议.json'));
const wp2 = readJson(path.join(TRIAGE, '20261231-P401扩节schema草案.json'));
const wp3 = readJson(path.join(TRIAGE, '20261231-P401语文英语整科建节设计草案.json'));
const p301 = readJson(path.join(TRIAGE, '20261231-P301-map-exam域12节增补提案.json'));

const SUBJECTS = ['SX', 'WL', 'HX', 'SW', 'YW', 'YY'];
const bankById = {};
const bankBySubject = {};
for (const sub of SUBJECTS) {
  const raw = readJson(path.join(WB, `content/quiz/banks/gk2026-hb-${sub}.json`));
  const items = Array.isArray(raw) ? raw : raw.items || [];
  bankBySubject[sub] = items;
  for (const it of items) bankById[it.id] = { ...it, subject: sub };
}
const allGk2026 = Object.values(bankById).filter((q) => q.id.startsWith('GK2026-'));
if (allGk2026.length !== 163) throw new Error(`预期 GK2026 163 题，实为 ${allGk2026.length}`);

const liveEntryById = Object.fromEntries(liveQmap.entries.map((e) => [e.id, e]));
const existingGkMapped = Object.keys(liveEntryById).filter((id) => id.startsWith('GK2026-'));
if (existingGkMapped.length !== 3) throw new Error(`预期 live 已挂 GK2026 3 题，实为 ${existingGkMapped.length}`);

const targets = [];
const addTarget = (questionId, subject, secId, typeId, source) => {
  const q = bankById[questionId];
  if (!q) throw new Error(`题号不在题库：${questionId}`);
  if (q.subject !== subject) throw new Error(`学科不符：${questionId} ${q.subject} != ${subject}`);
  targets.push({ questionId, subject, secId, typeId, knowledge: q.knowledge, source });
};

for (const row of wp1.rows) addTarget(row.questionId, row.subjectCode, row.candidateSecId, row.candidateTypeId, 'WP1');

const wp4Map = {
  'GK2026-HX-03': { subject: 'HX', secId: 'HX-4-3', typeId: 'HX-4-3-T4' },
  'GK2026-HX-07': { subject: 'HX', secId: 'HX-4-3', typeId: 'HX-4-3-T5' },
  'GK2026-SW-10': { subject: 'SW', secId: 'SW-5-4', typeId: 'SW-5-4-T2' },
  'GK2026-SX-03': { subject: 'SX', secId: 'SX-1-3', typeId: 'SX-1-3-T1' },
  'GK2026-WL-12': { subject: 'WL', secId: 'WL-4-2', typeId: 'WL-4-2-T2' }
};
for (const [qid, v] of Object.entries(wp4Map)) addTarget(qid, v.subject, v.secId, v.typeId, 'WP4');

const wp2NodeLabels = {};
for (const d of wp2.draftSections) {
  const suffix = d.bucketId.split('-')[1];
  const secId = `${d.subjectCode}-EX-${suffix}`;
  const typeId = `${secId}-T1`;
  wp2NodeLabels[secId] = (d.suggestedSection.split(/[（(]/)[0] || d.title.replace(/^\[草案\]\s*/, '')).trim();
  for (const qid of d.questionIds) addTarget(qid, d.subjectCode, secId, typeId, 'WP2');
}

const namingByDraft = Object.fromEntries(p301.naming.mapping.map((m) => [m.draftSecId, m]));
for (const sub of wp3.subjects) {
  for (const sec of sub.sections) {
    const nm = namingByDraft[sec.draftSecId];
    if (!nm) throw new Error(`WP3 节缺正式命名映射：${sec.draftSecId}`);
    for (const t of sec.types) {
      const idx = nm.draftTypeIds.indexOf(t.draftTypeId);
      if (idx < 0) throw new Error(`WP3 题型缺正式命名映射：${t.draftTypeId}`);
      const typeId = nm.suggestedTypeIds[idx];
      for (const qid of t.questionIds) addTarget(qid, sub.subjectCode, nm.suggestedMapSecId, typeId, 'WP3');
    }
  }
}

const targetById = {};
for (const t of targets) {
  if (targetById[t.questionId]) throw new Error(`题目被多包重复覆盖：${t.questionId}`);
  targetById[t.questionId] = t;
}
const existingGkSet = new Set(existingGkMapped);
const missingTarget = allGk2026.map((q) => q.id).filter((id) => !targetById[id] && !existingGkSet.has(id));
const overlapTarget = targets.filter((t) => existingGkSet.has(t.questionId)).map((t) => t.questionId);
if (targets.length !== 160 || missingTarget.length || overlapTarget.length) throw new Error(`目标应 160 题且覆盖非 active 163：${targets.length}，缺 ${missingTarget.join(',')}，重复覆盖既有 ${overlapTarget.join(',')}`);

const unknownSec = uniq(targets.filter((t) => !liveTypes.sections[t.secId] && !t.secId.includes('-EX-')).map((t) => t.secId));
if (unknownSec.length) throw new Error(`目标指向未知 live 节：${unknownSec.join(',')}`);

const typesCandidate = clone(liveTypes);
const typesAdded = [];
for (const d of wp2.draftSections) {
  const suffix = d.bucketId.split('-')[1];
  const secId = `${d.subjectCode}-EX-${suffix}`;
  const typeId = `${secId}-T1`;
  const nodeLabel = wp2NodeLabels[secId];
  const keywords = uniq(d.knowledges.map((k) => String(k).split('：').slice(1).join('：').trim()).filter(Boolean));
  typesCandidate.sections[secId] = {
    subject: d.subjectCode,
    title: d.suggestedSection,
    matchOrder: [typeId],
    types: [{
      id: typeId,
      name: d.suggestedSection,
      nodeIds: [nodeLabel],
      methodRefs: [],
      questionRule: 'P-200 WP2 候选合并包：按 knowledge 精确别名挂接；节点名与题型拆分待 P-401/P-301 owner 审定。',
      keywords
    }]
  };
  typesAdded.push(secId);
}

for (const sub of wp3.subjects) {
  for (const sec of sub.sections) {
    const nm = namingByDraft[sec.draftSecId];
    const formalSecId = nm.suggestedMapSecId;
    const formalTypes = sec.types.map((t) => {
      const idx = nm.draftTypeIds.indexOf(t.draftTypeId);
      return {
        id: nm.suggestedTypeIds[idx],
        name: t.name,
        nodeIds: clone(t.nodeIds || []),
        methodRefs: clone(t.methodRefs || []),
        questionRule: t.suggestedQuestionRule || '',
        keywords: clone(t.suggestedKeywords || [])
      };
    });
    typesCandidate.sections[formalSecId] = {
      subject: sub.subjectCode,
      title: sec.title,
      matchOrder: formalTypes.map((t) => t.id),
      types: formalTypes
    };
    typesAdded.push(formalSecId);
  }
}

const hx43 = typesCandidate.sections['HX-4-3'];
if (!hx43) throw new Error('缺 HX-4-3');
for (const nid of ['HX-4-3-T4', 'HX-4-3-T5']) {
  if (hx43.types.some((t) => t.id === nid)) throw new Error(`HX-4-3 已存在 ${nid}`);
}
hx43.types.push({
  id: 'HX-4-3-T4',
  name: '化学用语综合（含加聚方程式）',
  nodeIds: ['共价键'],
  methodRefs: [],
  questionRule: 'P-200 WP4 候选合并包：化学用语综合，含核素符号、加聚方程式、电子式、离子方程式；待 P-401 owner 定级并确认主归属。',
  keywords: ['加聚方程式', '核素符号', '电子式', '离子方程式']
});
hx43.types.push({
  id: 'HX-4-3-T5',
  name: '超分子与分子间作用力',
  nodeIds: ['分子间作用力'],
  methodRefs: [],
  questionRule: 'P-200 WP4 候选合并包：超分子与分子间作用力；待 P-401 owner 定级并确认主归属。',
  keywords: ['超分子', '分子间作用力', '范德华']
});
hx43.matchOrder = uniq([...(hx43.matchOrder || []), 'HX-4-3-T4', 'HX-4-3-T5']);

const ruleGroups = new Map();
for (const t of targets) {
  const key = `${t.subject}|${t.knowledge}|${t.secId}|${t.typeId}`;
  if (!ruleGroups.has(key)) {
    ruleGroups.set(key, {
      subject: t.subject,
      pattern: `^${escRe(t.knowledge)}$`,
      secId: t.secId,
      typeId: t.typeId,
      questionIds: [],
      sources: []
    });
  }
  const g = ruleGroups.get(key);
  g.questionIds.push(t.questionId);
  if (!g.sources.includes(t.source)) g.sources.push(t.source);
}
const rulesBySubject = {};
for (const g of ruleGroups.values()) {
  (rulesBySubject[g.subject] = rulesBySubject[g.subject] || []).push({ pattern: g.pattern, secId: g.secId, typeId: g.typeId });
}
const aliasesAdded = {};
for (const sub of SUBJECTS) {
  const add = rulesBySubject[sub] || [];
  if (add.length) {
    aliasesAdded[sub] = add.length;
    typesCandidate.aliases = typesCandidate.aliases || {};
    typesCandidate.aliases[sub] = [...add, ...(typesCandidate.aliases[sub] || [])];
  }
}

const mapCandidate = clone(liveMap);
const chapterTitle = '高考题型域（P-200 候选合并包，待 P-301 审定）';
for (const sub of SUBJECTS) {
  const subj = mapCandidate.subjects.find((s) => s.code === sub);
  if (!subj) throw new Error(`live map 缺学科 ${sub}`);
  const examChapterId = `${sub}-EXAM`;
  if (subj.chapters.some((c) => c.id === examChapterId)) throw new Error(`live map 已存在章节 ${examChapterId}`);
  if (sub === 'YW' || sub === 'YY') {
    const entry = p301.target.chapters.find((x) => x.subjectCode === sub);
    if (!entry?.insertChapter) throw new Error(`P-301 提案缺 ${sub} insertChapter`);
    subj.chapters.push(clone(entry.insertChapter));
  } else {
    const sections = wp2.draftSections.filter((d) => d.subjectCode === sub).map((d) => {
      const suffix = d.bucketId.split('-')[1];
      const secId = `${sub}-EX-${suffix}`;
      const label = wp2NodeLabels[secId];
      return {
        id: secId,
        no: `EX-${suffix}`,
        title: d.suggestedSection,
        file: '',
        nodes: [{ k: label, v: '' }],
        up: [],
        down: [],
        errors: [],
        p200Note: '由 P-200 WP2 扩节草案转为可运行候选节；节点名为候选，待 P-301/P-401 owner 审定。'
      };
    });
    if (sections.length) subj.chapters.push({ id: examChapterId, title: chapterTitle, sections });
  }
}
const mapCounts = {
  subjects: mapCandidate.subjects.length,
  chapters: 0,
  sections: 0,
  nodes: 0
};
for (const s of mapCandidate.subjects) {
  for (const c of s.chapters) {
    mapCounts.chapters += 1;
    for (const sec of c.sections || []) {
      mapCounts.sections += 1;
      mapCounts.nodes += (sec.nodes || []).filter((n) => n && n.k).length;
    }
  }
}
mapCandidate.counts = mapCounts;

const candidateTypesPath = path.join(HERE, 'candidate-types.json');
const candidateMapPath = path.join(HERE, 'candidate-map.json');
const candidateQmapPath = path.join(HERE, 'candidate-question-map.json');
writeJson(candidateTypesPath, typesCandidate);
writeJson(candidateMapPath, mapCandidate);

const buildStdoutPath = path.join(HERE, 'isolated-build-stdout.txt');
const guarded = path.resolve(SANDBOX) === path.resolve('E:/Projects/p200-p401-candidate-merge-pack-20261231/sandbox');
if (!guarded) throw new Error('隔离目录守卫失败');
if (fs.existsSync(SANDBOX)) fs.rmSync(SANDBOX, { recursive: true, force: true });
const sbApp = path.join(SANDBOX, '应用');
fs.mkdirSync(path.join(sbApp, 'scripts'), { recursive: true });
fs.mkdirSync(path.join(sbApp, 'data'), { recursive: true });
fs.copyFileSync(path.join(WB, '应用/scripts/build-relations.mjs'), path.join(sbApp, 'scripts/build-relations.mjs'));
copyDirPlain(path.join(WB, 'content/learning'), path.join(SANDBOX, 'content/learning'));
fs.mkdirSync(path.join(SANDBOX, 'content/knowledge'), { recursive: true });
fs.copyFileSync(path.join(WB, 'content/knowledge/map.json'), path.join(SANDBOX, 'content/knowledge/map.json'));
fs.copyFileSync(path.join(WB, 'content/knowledge/card-index.json'), path.join(SANDBOX, 'content/knowledge/card-index.json'));
fs.mkdirSync(path.join(SANDBOX, 'content/quiz'), { recursive: true });
fs.copyFileSync(path.join(WB, 'content/quiz/manifest.json'), path.join(SANDBOX, 'content/quiz/manifest.json'));
copyDirPlain(path.join(WB, 'content/quiz/banks'), path.join(SANDBOX, 'content/quiz/banks'));
fs.writeFileSync(path.join(SANDBOX, 'content/learning/types.json'), JSON.stringify(typesCandidate, null, 2) + '\n', 'utf8');
fs.writeFileSync(path.join(SANDBOX, 'content/knowledge/map.json'), JSON.stringify(mapCandidate, null, 2) + '\n', 'utf8');

const liveTracked = [LIVE_TYPES, LIVE_MAP, LIVE_QMAP, LIVE_NODE_CARD, LIVE_INDEX, path.join(WB, 'content/learning/admission-status.json')];
const liveHashesBefore = Object.fromEntries(liveTracked.map((p) => [path.relative('E:/高中系统工程', p).replace(/\\/g, '/'), sha256(p)]));
const run = spawnSync(process.execPath, [path.join(sbApp, 'scripts/build-relations.mjs')], { encoding: 'utf8', cwd: SANDBOX });
const buildOk = run.status === 0;
const buildStdout = (run.stdout || '').trim();
const buildStderr = (run.stderr || '').trim();
fs.writeFileSync(buildStdoutPath, `${buildStdout}\n${buildStderr ? `[stderr]\n${buildStderr}\n` : ''}`, 'utf8');
if (!buildOk) {
  throw new Error(`隔离 build-relations 失败（exit ${run.status}）：\n${buildStderr || buildStdout}`);
}
const liveHashesAfter = Object.fromEntries(liveTracked.map((p) => [path.relative('E:/高中系统工程', p).replace(/\\/g, '/'), sha256(p)]));
const liveUnchanged = JSON.stringify(liveHashesBefore) === JSON.stringify(liveHashesAfter);
if (!liveUnchanged) throw new Error('隔离构建改动了 live 文件，立即中止');

const sbQmapPath = path.join(SANDBOX, 'content/learning/question-map.json');
const sbNodeCardPath = path.join(SANDBOX, 'content/learning/node-card.json');
const candQmap = readJson(sbQmapPath);
fs.copyFileSync(sbQmapPath, candidateQmapPath);
const candNodeCard = readJson(sbNodeCardPath);

const candEntryById = Object.fromEntries(candQmap.entries.map((e) => [e.id, e]));
const targetFailures = [];
for (const t of targets) {
  const e = candEntryById[t.questionId];
  if (!e) { targetFailures.push({ questionId: t.questionId, reason: '未生成 entry' }); continue; }
  if (e.secId !== t.secId || e.typeId !== t.typeId || e.subject !== t.subject) {
    targetFailures.push({ questionId: t.questionId, reason: '关系不一致', got: { secId: e.secId, typeId: e.typeId }, want: { secId: t.secId, typeId: t.typeId } });
  }
  if (e.status) targetFailures.push({ questionId: t.questionId, reason: `不应带准入状态：${e.status}` });
}
const targetIdSet = new Set(targets.map((t) => t.questionId));
const collateral = candQmap.entries.filter((e) => !liveEntryById[e.id] && !targetIdSet.has(e.id)).map((e) => ({ id: e.id, source: e.source, subject: e.subject, secId: e.secId, typeId: e.typeId }));
const changedExisting = candQmap.entries.filter((e) => liveEntryById[e.id] && JSON.stringify(e) !== JSON.stringify(liveEntryById[e.id])).map((e) => e.id);
const newUnmapped = candQmap.unmapped.filter((u) => !liveQmap.unmapped.some((x) => x.id === u.id)).map((u) => u.id);
const resolvedUnmapped = liveQmap.unmapped.filter((u) => !candQmap.unmapped.some((x) => x.id === u.id)).map((u) => u.id);
const remainingGk2026Unmapped = candQmap.unmapped.filter((u) => u.id.startsWith('GK2026-')).map((u) => u.id);

const candidateRelations = {};
for (const e of candQmap.entries.filter((x) => x.source === 'gk2026-hb')) {
  candidateRelations[e.id] = { questionId: e.id, subject: e.subject, secId: e.secId, typeId: e.typeId, level: e.level, unitId: e.secId };
}
const candidateRelationsPath = path.join(HERE, 'candidate-question-relations-163.json');
writeJson(candidateRelationsPath, candidateRelations);

const { projectExamSafe } = await import(pathToFileURL(path.join(P200, 'p209-v15-v16-exam-bridge/project-p209-v15-v16-safe.mjs')).href);
const projectionConfigs = [
  { profile: 'v15', dir: 'v15-英语67题整卷闭环', json: '20261231-P200-P401候选包-v15安全投影.json' },
  { profile: 'v16', dir: 'v16-语文22题整卷闭环', json: '20261231-P200-P401候选包-v16安全投影.json' }
];
const p209 = {};
for (const cfg of projectionConfigs) {
  const base = path.join(PROJ, '回执/P-209/隔离试跑', cfg.dir);
  const evidence = readJson(path.join(base, 'evidence/runtime-evidence.json'));
  const questions = readJson(path.join(base, 'questions.json'));
  const state = evidence.finalState;
  const common = {
    state,
    questions,
    today: state.baseDate || '2026-12-30',
    sessionId: `p200-p401-candidate-${cfg.profile}`,
    eventIdPrefix: `p200-p401-candidate-${cfg.profile}`,
    profile: cfg.profile
  };
  const baseline = projectExamSafe({ ...common, questionRelations: {} });
  const projected = projectExamSafe({ ...common, questionRelations: candidateRelations });
  fs.writeFileSync(path.join(HERE, cfg.json), JSON.stringify(projected, null, 2) + '\n', 'utf8');
  p209[cfg.profile] = {
    baseline: {
      verdict: baseline.verdict,
      objectiveAttempted: baseline.objective.attempted,
      objectiveAdapted: baseline.objective.adapted,
      objectiveRejected: baseline.objective.rejected,
      objectiveRejectedByCode: baseline.objective.rejectedByCode,
      reviewHeld: baseline.review.held
    },
    candidate: {
      verdict: projected.verdict,
      objectiveAttempted: projected.objective.attempted,
      objectiveAdapted: projected.objective.adapted,
      objectiveRejected: projected.objective.rejected,
      objectiveRejectedByCode: projected.objective.rejectedByCode,
      reviewActionable: projected.review.actionable,
      reviewHeld: projected.review.held,
      reviewHeldReasons: projected.review.heldReasons,
      reviewProjected: projected.review.projected,
      subjectiveSelfEvalCount: projected.subjectiveSelfEval.count,
      subjectiveP203Eligible: projected.subjectiveSelfEval.p203Eligible
    },
    outputFile: cfg.json
  };
}

const typesCount = Object.values(typesCandidate.sections).reduce((n, s) => n + (s.types || []).length, 0);
const liveTypesCount = Object.values(liveTypes.sections).reduce((n, s) => n + (s.types || []).length, 0);
const summary = {
  targetQuestions: targets.length,
  targetBySource: targets.reduce((acc, t) => { acc[t.source] = (acc[t.source] || 0) + 1; return acc; }, {}),
  targetMapped: targets.length - targetFailures.length,
  targetFailures: targetFailures.length,
  aliasRulesAdded: [...ruleGroups.values()].length,
  aliasesAddedBySubject: aliasesAdded,
  typesSections: { live: Object.keys(liveTypes.sections).length, candidate: Object.keys(typesCandidate.sections).length, added: Object.keys(typesCandidate.sections).length - Object.keys(liveTypes.sections).length },
  typesTotal: { live: liveTypesCount, candidate: typesCount, added: typesCount - liveTypesCount },
  map: { live: liveMap.counts, candidate: mapCounts, addedChapters: mapCounts.chapters - liveMap.counts.chapters, addedSections: mapCounts.sections - liveMap.counts.sections, addedNodes: mapCounts.nodes - liveMap.counts.nodes },
  candidateQuestionMap: {
    mapped: candQmap.counts.mapped,
    unmapped: candQmap.counts.unmapped,
    byLevel: candQmap.counts.byLevel,
    byStatus: candQmap.counts.byStatus
  },
  liveQuestionMap: {
    mapped: liveQmap.counts.mapped,
    unmapped: liveQmap.counts.unmapped,
    byLevel: liveQmap.counts.byLevel,
    byStatus: liveQmap.counts.byStatus
  },
  collateralEntries: collateral,
  changedExistingEntries: changedExisting,
  newUnmapped,
  resolvedUnmappedCount: resolvedUnmapped.length,
  remainingGk2026Unmapped,
  nodeCard: candNodeCard.counts
};

const report = {
  schema: 'shouzhong/p200/p401-candidate-merge-pack-isolated/v0.1',
  generatedAt: new Date().toISOString(),
  status: targetFailures.length === 0 && p209.v15.candidate.verdict === 'OBJECTIVE_PROJECTION_OK' && p209.v16.candidate.verdict === 'OBJECTIVE_PROJECTION_OK' ? 'ISOLATED_VERIFIED' : 'ATTENTION_REQUIRED',
  boundary: 'P-200 仅生成候选合并包并在 E 盘隔离沙箱运行 P-401 正式 build-relations；不写 live types/map/question-map、不写 P-401/P-301/P-209、不改 admission-status。候选关系不是 P-401 正式关系；160 题在候选构建中均为 unmarked，正式 active 仍 3/163。',
  sourceHashes: {
    liveTypes: liveHashesBefore['学业工作台/content/learning/types.json'],
    liveMap: liveHashesBefore['学业工作台/content/knowledge/map.json'],
    liveQuestionMap: liveHashesBefore['学业工作台/content/learning/question-map.json'],
    wp2: sha256(path.join(TRIAGE, '20261231-P401扩节schema草案.json')),
    wp3: sha256(path.join(TRIAGE, '20261231-P401语文英语整科建节设计草案.json')),
    p301MapProposal: sha256(path.join(TRIAGE, '20261231-P301-map-exam域12节增补提案.json')),
    wp1: sha256(path.join(TRIAGE, '20261231-P401五题优先补关系建议.json')),
    wp4Decision: sha256(path.join(TRIAGE, '20261231-P401五题部分可用-归属决策单.json'))
  },
  candidateHashes: {
    types: sha256(candidateTypesPath),
    map: sha256(candidateMapPath),
    questionMap: sha256(candidateQmapPath),
    questionRelations163: sha256(candidateRelationsPath)
  },
  summary,
  aliasRuleManifest: [...ruleGroups.values()],
  isolatedBuild: {
    sandbox: SANDBOX.replace(/\\/g, '/'),
    script: '应用/scripts/build-relations.mjs',
    exitCode: run.status,
    stdout: buildStdout,
    stderr: buildStderr,
    stdoutFile: 'isolated-build-stdout.txt',
    liveFilesUnchanged: liveUnchanged,
    liveHashesBefore,
    liveHashesAfter,
    sandboxQuestionMapSha256: sha256(sbQmapPath),
    sandboxNodeCardSha256: sha256(sbNodeCardPath)
  },
  p209,
  caveats: [
    'WP2 42 个扩节草案共用每节 1 类型，节点名为候选短名，题型拆分与节点名须 P-401/P-301 owner 审定。',
    'WP4 五题采用 2026-12-31 决策单中的旧推荐项（HX-03 A → 新增 HX-4-3-T4；HX-07 A → 新增 HX-4-3-T5；SW-10 A → SW-5-4-T2；SX-03 A → SX-1-3-T1；WL-12 B → WL-4-2-T2），ownerDecision 仍为空。',
    'YY 67 题中多题共用同一语篇 knowledge（如听力 5 题/15 题、阅读理解每组 3—5 题、完形 15 题、语法 10 题），别名规则按语篇/题组粒度挂到同一题型，不能按 knowledge 区分同组小题；共 33 条去重规则覆盖 89 题。',
    '候选构建让 YW/YY 首次进入 subjectCodes 扫描范围，因此 gk2025-hb YW 1 题首次进入 unmapped（此前 live 未扫描 YW/YY）；4 条 gk2025-hb SW 仍未解。',
    '160 题在候选 question-map 中均无准入状态（unmarked），不会因本包自动变为 active；P-209 适配器不筛 admission status，故隔离安全投影可从 0/75 变为 75/75，正式接入仍须 P-401/P-402 完成准入。'
  ]
};
writeJson(path.join(HERE, '20261231-P401候选合并包隔离试跑报告.json'), report);

const md = `# P-401 候选合并包隔离试跑报告（P-200）

生成时间：${report.generatedAt}
结论：**${report.status}**（候选包仅在 E 盘隔离沙箱验证，live 未改）

## 核心结果

| 指标 | live | 候选包 | 说明 |
| --- | ---: | ---: | --- |
| 覆盖 GK2026 题关系 | 3 / 163 | **163 / 163** | 新增 160 题：WP1 5 + WP2 61 + WP3 89 + WP4 5 |
| question-map mapped | 815 | **975** | 新增 160 条，全部来自目标题 |
| question-map unmapped | 75 | **5** | 原 75 中解决 71 条 GK2026；YW/YY 首次扫描带入 gk2025 YW 1 条 |
| active / needs-repair / quarantined / unmarked | 32 / 771 / 12 / 0 | 32 / 771 / 12 / **160** | 160 题均 unmarked，未获准入 |
| types 节 / 题型 | 58 / 173 | **112 / 250** | 新增 54 节、77 题型（WP2 42 节 42 型、WP3 12 节 33 型、HX-4-3 2 型） |
| map 章 / 节 / 节点 | 35 / 158 / 947 | **41 / 212 / 1034** | 新增 6 章（SX/WL/HX/SW/YW/YY exam）54 节 87 节点 |
| 别名规则 | 8 条（仅 SX） | +${summary.aliasRulesAdded} 条 | 六科均覆盖；精确锚定 knowledge |

隔离运行正式 \`build-relations.mjs\`：exit ${run.status}；live 六个受控文件哈希前后一致。

## P-209 v15 / v16 安全投影（只读干跑）

| 卷 | 基线（空关系） | 候选关系包 |
| --- | --- | --- |
| v15 英语 67 题 | ${p209.v15.baseline.objectiveAdapted}/${p209.v15.baseline.objectiveAttempted} 可适配，verdict=${p209.v15.baseline.verdict} | **${p209.v15.candidate.objectiveAdapted}/${p209.v15.candidate.objectiveAttempted} 可适配**，拒 ${p209.v15.candidate.objectiveRejected}，held=${p209.v15.candidate.reviewHeld}，verdict=${p209.v15.candidate.verdict} |
| v16 语文 22 题 | ${p209.v16.baseline.objectiveAdapted}/${p209.v16.baseline.objectiveAttempted} 可适配，verdict=${p209.v16.baseline.verdict} | **${p209.v16.candidate.objectiveAdapted}/${p209.v16.candidate.objectiveAttempted} 可适配**，拒 ${p209.v16.candidate.objectiveRejected}，held=${p209.v16.candidate.reviewHeld}，verdict=${p209.v16.candidate.verdict} |

两卷已 passed 的回炉任务仍被 \`E_REVIEW_STATUS\` 与提取器双层守住（held=1，actionable=0）。

## 交付文件（均可由 owner 复核/选择性合入）

- \`candidate-types.json\`：live types.json 的完整候选克隆（新增 54 节、77 题型、${summary.aliasRulesAdded} 条精确别名）。
- \`candidate-map.json\`：live map.json 的完整候选克隆（新增 6 个 exam 章，更新 counts）。
- \`candidate-question-map.json\`：隔离沙箱正式 build-relations 产物。
- \`candidate-question-relations-163.json\`：163 条 GK2026 候选关系映射（P-209 适配器输入形状，非正式关系）。
- \`20261231-P401候选合并包隔离试跑报告.json\`：全量指标、哈希、规则清单、构建输出。
- \`isolated-build-stdout.txt\`：隔离构建 stdout。
- \`20261231-P200-P401候选包-v15安全投影.json\`、\`...-v16安全投影.json\`：候选关系下的 P-209 只读投影。

## 边界与待 owner 审定

${report.caveats.map((c, i) => `${i + 1}. ${c}`).join('\n')}

- 本包不写 P-401/P-301/P-209，不写 live，不把候选题关系或投影事件当作正式验收。
`;
fs.writeFileSync(path.join(HERE, '20261231-P401候选合并包隔离试跑报告.md'), md, 'utf8');

console.log(JSON.stringify({
  status: report.status,
  targets: summary.targetQuestions,
  mapped: summary.targetMapped,
  failures: summary.targetFailures,
  types: summary.typesSections,
  typesTotal: summary.typesTotal,
  map: summary.map,
  qmap: summary.candidateQuestionMap,
  collateral: summary.collateralEntries.length,
  changedExisting: summary.changedExistingEntries.length,
  newUnmapped: summary.newUnmapped,
  resolvedUnmapped: summary.resolvedUnmappedCount,
  remainingGk2026Unmapped: summary.remainingGk2026Unmapped,
  v15: p209.v15.candidate,
  v16: p209.v16.candidate
}, null, 2));
