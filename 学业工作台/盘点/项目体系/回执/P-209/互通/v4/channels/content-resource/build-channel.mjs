#!/usr/bin/env node
// C5 content-resource 通道构建器（只读源文件，只写本目录 channel.json）
// 确定性：生成时点/路径/哈希工具来自 ../../lib/interop-v4.mjs 单源；无 mtime/随机数，两遍逐字节一致。
import { readFileSync, writeFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { GENERATED_AT, OWNER, abs, sha256, norm as R, targetIds } from '../../lib/interop-v4.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const OUT = join(here, 'channel.json');

// ---------- 1. 显式声明全部读过的正式源（顺序固定） ----------
const bankFiles = [
  'gk2025-hb-SW.json', 'gk2025-hb-YW.json',
  'gk2026-hb-HX.json', 'gk2026-hb-SW.json', 'gk2026-hb-SX.json',
  'gk2026-hb-WL.json', 'gk2026-hb-YW.json', 'gk2026-hb-YY.json',
  'guide-HX.json', 'guide-SX.json', 'guide-WL.json', 'guide-YY.json',
  'textbook-b-SX.json', 'textbook-HX.json', 'textbook-SW.json',
  'textbook-SX.json', 'textbook-WL.json'
];
const examFiles = ['SX.json', 'WL.json', 'HX.json', 'SW.json', 'YW.json', 'YY.json', 'unassigned.json', 'meta.json'];
const SOURCE_RELS = [
  '学业工作台/content/learning/types.json',
  '学业工作台/content/learning/question-map.json',
  '学业工作台/content/learning/section-labs.json',
  '学业工作台/content/knowledge/map.json',
  '学业工作台/料/外部资源/资源地图.json',
  ...bankFiles.map((f) => '学业工作台/content/quiz/banks/' + f),
  ...examFiles.map((f) => '学业工作台/content/knowledge/exam-structured/' + f),
  '学业工作台/应用/data/resources.js',
  '学业工作台/盘点/项目体系/回执/P-209/互通/v3/data/互通扩展索引-v3.json',
  '学业工作台/盘点/项目体系/回执/P-209/互通/v3/data/深链接口桥-v3.json'
];

const sources = [];
const raw = new Map();
for (const rel of SOURCE_RELS) {
  const buf = readFileSync(abs(rel));
  raw.set(rel, buf);
  sources.push({ path: R(rel), bytes: buf.length, sha256: sha256(buf) });
}
const text = (rel) => raw.get(rel).toString('utf8');
const json = (rel) => JSON.parse(text(rel));

const TYPES_REL = '学业工作台/content/learning/types.json';
const QMAP_REL = '学业工作台/content/learning/question-map.json';
const SECLAB_REL = '学业工作台/content/learning/section-labs.json';
const RES_REL = '学业工作台/应用/data/resources.js';
const V3IDX_REL = '学业工作台/盘点/项目体系/回执/P-209/互通/v3/data/互通扩展索引-v3.json';
const V3BRIDGE_REL = '学业工作台/盘点/项目体系/回执/P-209/互通/v3/data/深链接口桥-v3.json';
const examRel = (f) => '学业工作台/content/knowledge/exam-structured/' + f;
const bankRel = (f) => '学业工作台/content/quiz/banks/' + f;

// ---------- 2. 解析 ----------
const types = json(TYPES_REL);
const qmap = json(QMAP_REL);
const secLabs = json(SECLAB_REL);
const v3idx = json(V3IDX_REL);
const v3bridge = json(V3BRIDGE_REL);

const typeSections = types.sections || {};
const sectionKeys = Object.keys(typeSections);

const qBySec = new Map();
(qmap.entries || []).forEach((e, i) => {
  if (!e.secId) return;
  if (!qBySec.has(e.secId)) qBySec.set(e.secId, []);
  qBySec.get(e.secId).push(i);
});

const labBySec = new Map();
(secLabs.links || []).forEach((l, i) => {
  if (!labBySec.has(l.secId)) labBySec.set(l.secId, []);
  labBySec.get(l.secId).push({ index: i, labId: l.labId, nodeIds: l.nodeIds || [] });
});

// resources.js 是 window 赋值的生成 JS，用 vm 沙箱求值（只读）
const vmCtx = { window: {} };
vm.createContext(vmCtx);
vm.runInContext(text(RES_REL), vmCtx, { filename: 'resources.js' });
const resources = vmCtx.window.WB_RESOURCES || {};
const resourceKeys = Object.keys(resources).sort((a, b) => Number(a) - Number(b));
const resBySec = new Map();
for (const k of resourceKeys) {
  const sid = resources[k].sectionId || '';
  if (!resBySec.has(sid)) resBySec.set(sid, []);
  resBySec.get(sid).push(k);
}

// 题库：全量计数 + gk2026 164 题条目
const bankSummaries = [];
const questionEntries = [];
let bankItemsTotal = 0;
for (const f of bankFiles) {
  const rel = bankRel(f);
  const b = json(rel);
  const items = b.items || [];
  bankItemsTotal += items.length;
  bankSummaries.push({ file: f, count: items.length, sourceRefs: [{ path: R(rel), pointer: '/items' }] });
  if (f.startsWith('gk2026-hb-')) {
    items.forEach((it, i) => {
      questionEntries.push({
        id: it.id,
        kind: 'question',
        questionId: it.id,
        subject: it.subject || '',
        bankFile: R(rel),
        itemIndex: i,
        hasAnswer: it.hasAnswer === true,
        hasSolution: it.hasSolution === true,
        knowledge: typeof it.knowledge === 'string' ? it.knowledge : '',
        sourceRefs: [{ path: R(rel), pointer: '/items/' + i }]
      });
    });
  }
}

// 考法记录：六分片 + unassigned，共 825
const knowledgeEntries = [];
const examBySubject = {};
let examTotal = 0;
for (const f of examFiles.filter((x) => x !== 'meta.json')) {
  const rel = examRel(f);
  const doc = json(rel);
  const records = doc.records || [];
  const code = doc.subjectCode || f.replace('.json', '');
  examBySubject[code] = (examBySubject[code] || 0) + records.length;
  examTotal += records.length;
  records.forEach((rec, i) => {
    knowledgeEntries.push({
      id: rec.id,
      kind: 'knowledge',
      knowledgeId: rec.cardId || '',
      recordId: rec.id,
      subjectCode: code,
      recordSubject: rec.subject || '',
      shardFile: R(rel),
      recordIndex: i,
      reviewStatus: rec.reviewStatus || null,
      sourceRefs: [{ path: R(rel), pointer: '/records/' + i }]
    });
  });
}
const examMeta = json(examRel('meta.json'));

// 资源键条目
const resourceEntries = resourceKeys.map((k) => {
  const r = resources[k];
  return {
    id: 'resource:' + k,
    kind: 'resource',
    resourceKey: k,
    sectionId: r.sectionId || null,
    title: r.title || '',
    depth: r.depth || null,
    sourceRefs: [{ path: R(RES_REL), pointer: 'window.WB_RESOURCES[' + k + ']' }]
  };
});

// ---------- 3. 11 个在册单元条目（顺序以 v3 索引 byUnitId 为准） ----------
const unitIds = Object.keys(v3idx.byUnitId || {});
const unitEntries = unitIds.map((u) => {
  const inTypes = Object.prototype.hasOwnProperty.call(typeSections, u);
  const typeObj = inTypes ? typeSections[u] : null;
  const labs = labBySec.get(u) || [];
  const qIndices = qBySec.get(u) || [];
  const resKeys = resBySec.get(u) || [];
  const bridge = (v3bridge.byUnitId || {})[u] || null;
  const sourceRefs = [];
  if (inTypes) sourceRefs.push({ path: R(TYPES_REL), pointer: '/sections/' + u });
  sourceRefs.push({ path: R(SECLAB_REL), pointer: '/links', filter: { secId: u } });
  sourceRefs.push({ path: R(QMAP_REL), pointer: '/entries', filter: { secId: u } });
  sourceRefs.push({ path: R(RES_REL), pointer: 'window.WB_RESOURCES', filter: { sectionId: u } });
  sourceRefs.push({ path: R(V3IDX_REL), pointer: '/byUnitId/' + u });
  if (bridge) sourceRefs.push({ path: R(V3BRIDGE_REL), pointer: '/byUnitId/' + u });
  return {
    id: 'unit:' + u,
    kind: 'unit',
    unitId: u,
    inTypesSections: inTypes,
    types: typeObj ? { title: typeObj.title || '', typeCount: (typeObj.types || []).length, pointer: '/sections/' + u } : null,
    sectionLabs: {
      count: labs.length,
      labIds: labs.map((x) => x.labId),
      refs: labs.map((x) => ({ labId: x.labId, nodeIds: x.nodeIds, pointer: '/links/' + x.index }))
    },
    questionMap: { mapped: qIndices.length, indices: qIndices, pointer: '/entries', filter: { secId: u } },
    resources: { count: resKeys.length, keys: resKeys, pointer: 'window.WB_RESOURCES', filter: { sectionId: u } },
    v3: {
      inIndex: true,
      indexPointer: '/byUnitId/' + u,
      bridgeCovered: !!bridge,
      bridgeLinkCount: bridge ? bridge.linkCount : 0,
      bridgePointer: bridge ? '/byUnitId/' + u : null
    },
    sourceRefs
  };
});

// ---------- 4. 汇总 ----------
const sumBy = (arr, f) => arr.reduce((m, x) => { const k = f(x); m[k] = (m[k] || 0) + 1; return m; }, {});
const gkQuestions = questionEntries;
const summary = {
  generatedBy: 'build-channel.mjs（现场只读计算）',
  units: {
    total: unitIds.length,
    inTypesSections: unitEntries.filter((u) => u.inTypesSections).length,
    withSectionLab: unitEntries.filter((u) => u.sectionLabs.count > 0).length,
    sectionLabLinksForUnits: unitEntries.reduce((n, u) => n + u.sectionLabs.count, 0),
    withQuestionMap: unitEntries.filter((u) => u.questionMap.mapped > 0).length,
    withResources: unitEntries.filter((u) => u.resources.count > 0).length,
    inV3Index: unitEntries.length,
    inV3Bridge: unitEntries.filter((u) => u.v3.bridgeCovered).length,
    roster: unitIds
  },
  questions: {
    total: gkQuestions.length,
    banks: bankFiles.filter((f) => f.startsWith('gk2026-hb-')).length,
    bySubject: sumBy(gkQuestions, (q) => q.subject),
    withAnswer: gkQuestions.filter((q) => q.hasAnswer).length,
    withSolution: gkQuestions.filter((q) => q.hasSolution).length,
    idPrefix: 'GK2026-'
  },
  knowledge: {
    total: knowledgeEntries.length,
    subjectShards: examFiles.filter((f) => f !== 'meta.json' && f !== 'unassigned.json').length,
    unassigned: examBySubject.unassigned || 0,
    bySubjectCode: examBySubject,
    metaTotalRecords: examMeta.totalRecords,
    metaMatch: examMeta.totalRecords === knowledgeEntries.length
  },
  resources: { total: resourceEntries.length, withSectionId: resourceEntries.filter((r) => r.sectionId).length },
  banks: { files: bankFiles.length, itemsTotal: bankItemsTotal, gk2026Items: gkQuestions.length },
  questionMap: {
    entryCount: (qmap.entries || []).length,
    unmapped: (qmap.unmapped || []).length,
    mappedCount: qmap.counts ? qmap.counts.mapped : null,
    byStatus: (qmap.counts && qmap.counts.byStatus) || null,
    note: 'question-map 的 counts.mapped 是教材题 entries 总数（含 active/needs-repair/quarantined），不是 GK2026 真题 active 数；v2 的 liveState.active=3 指 164 道 gk2026 题里题关系 active 的条数，两者同名不同义'
  },
  sectionLabs: { links: (secLabs.links || []).length, distinctSecIds: new Set((secLabs.links || []).map((l) => l.secId)).size },
  entriesByKind: {
    unit: unitEntries.length,
    question: questionEntries.length,
    knowledge: knowledgeEntries.length,
    resource: resourceEntries.length
  },
  entriesTotal: unitEntries.length + questionEntries.length + knowledgeEntries.length + resourceEntries.length,
  sources: sources.length
};

// ---------- 4b. 现盘审计（实时计算：资源↔节对照 / types 登记覆盖 / 实验绑定 / unassigned 源） ----------
const MAP_REL = '学业工作台/content/knowledge/map.json';
const RESMAP_REL = '学业工作台/料/外部资源/资源地图.json';
const mapDoc = json(MAP_REL);
const resMapDoc = json(RESMAP_REL);

const mapSections = {};
const codeByName = {};
for (const sub of mapDoc.subjects || []) {
  if (sub.name) codeByName[sub.name] = sub.code;
  for (const ch of sub.chapters || []) {
    for (const sec of ch.sections || []) {
      if (!sec || !sec.id) continue;
      mapSections[sec.id] = { title: sec.title || '', subjectCode: sub.code, chapter: ch.title || ch.name || '', nodeCount: (sec.nodes || []).length };
    }
  }
}
const normTitle = (s) => String(s || '').replace(/^\d+(\.\d+)?\s*/, '').replace(/\s+/g, '').trim();
const titleIdx = {};
for (const [id, v] of Object.entries(mapSections)) {
  const k = v.subjectCode + '|' + normTitle(v.title);
  (titleIdx[k] = titleIdx[k] || []).push(id);
}

const resItems = resMapDoc.items || [];
const resJsKeys = new Set(resourceKeys);
const resJsMirrorDiff = resItems.filter((it) => {
  const ent = resources[String(it.no)];
  return !ent || ent.sectionId !== it.sectionId;
}).map((it) => it.no);
const wrongSection = [];
const ambiguousTitle = [];
const noTitleMatch = [];
const notInTypesByPrefix = {};
const distinctNotInTypes = new Set();
let resNotInTypes = 0;
const resBySubject = {};
for (let i = 0; i < resItems.length; i++) {
  const it = resItems[i];
  resBySubject[it.subject] = (resBySubject[it.subject] || 0) + 1;
  const code = codeByName[it.subject] || '';
  const cands = titleIdx[code + '|' + normTitle(it.section)] || [];
  const expected = cands.length === 1 ? cands[0] : null;
  if (cands.length > 1) ambiguousTitle.push({ no: it.no, index: i, subject: it.subject, section: it.section, current: it.sectionId, candidates: cands });
  else if (!expected) noTitleMatch.push({ no: it.no, index: i, subject: it.subject, section: it.section, current: it.sectionId });
  else if (expected !== it.sectionId) {
    wrongSection.push({ resourceKey: String(it.no), index: i, subject: it.subject, chapter: it.chapter, section: it.section, title: it.title || '', current: it.sectionId, expected });
  }
  if (!typeSections[it.sectionId]) {
    resNotInTypes++;
    const p = String(it.sectionId).split('-')[0];
    notInTypesByPrefix[p] = (notInTypesByPrefix[p] || 0) + 1;
    distinctNotInTypes.add(it.sectionId);
  }
}

const mapIds = Object.keys(mapSections).sort();
const registeredIds = mapIds.filter((id) => typeSections[id]);
const missingIds = mapIds.filter((id) => !typeSections[id]);
const cntBy = (arr, f) => arr.reduce((m, x) => { const k = f(x); m[k] = (m[k] || 0) + 1; return m; }, {});
const typesExtra = sectionKeys.filter((id) => !mapSections[id]).sort();

const linkSecIds = [...new Set((secLabs.links || []).map((l) => l.secId))].sort();
const unboundUnits = unitIds.filter((u) => !(labBySec.get(u) || []).length);
const boundUnits = unitIds.filter((u) => (labBySec.get(u) || []).length > 0);

const unassignedDoc = json(examRel('unassigned.json'));
const unRecs = unassignedDoc.records || [];
const declaredSourceFiles = [...new Set(unRecs.map((r) => (r.source && r.source.file) || ''))].sort();
const ACTUAL_UNASSIGNED_FILE = 'content/knowledge/exam-structured/unassigned.json';
const staleSourceFileCount = unRecs.filter((r) => ((r.source && r.source.file) || '') !== ACTUAL_UNASSIGNED_FILE).length;

const audits = {
  note: '全部数字都是本次构建从现盘实时计算（读 types.json / map.json / section-labs.json / 资源地图.json / resources.js / unassigned.json），不手抄、可随上游修复自动归零。',
  resourceSection: {
    total: resItems.length,
    resourcesJsCount: resourceKeys.length,
    resourcesJsMirrorDiff: resJsMirrorDiff,
    bySubject: resBySubject,
    matchedByTitle: resItems.length - ambiguousTitle.length - noTitleMatch.length,
    ambiguousTitleCount: ambiguousTitle.length,
    ambiguousTitleNote: '同题节多名（英语各单元板块重名，如 Listening and Speaking），标题不能唯一对表；按 sectionId 形态与 chapter 未判错挂，逐条列在 ambiguousTitle',
    ambiguousTitle,
    noTitleMatchCount: noTitleMatch.length,
    noTitleMatch,
    wrongSectionCount: wrongSection.length,
    wrongSection
  },
  typesRegistry: {
    registeredCount: registeredIds.length,
    registeredBySubject: cntBy(registeredIds, (id) => typeSections[id].subject),
    mapSectionCount: mapIds.length,
    mapBySubject: cntBy(mapIds, (id) => mapSections[id].subjectCode),
    missingCount: missingIds.length,
    missingBySubject: cntBy(missingIds, (id) => mapSections[id].subjectCode),
    missingInTypes: missingIds,
    typesWithoutMapSection: typesExtra,
    resourceNotInTypesCount: resNotInTypes,
    resourceNotInTypesByPrefix: notInTypesByPrefix,
    resourceDistinctNotInTypes: [...distinctNotInTypes].sort()
  },
  sectionLabs: {
    links: (secLabs.links || []).length,
    distinctSecIds: linkSecIds,
    byPrefix: cntBy(linkSecIds, (s) => s.split('-')[0]),
    unindexedSecIds: linkSecIds.filter((s) => !typeSections[s]),
    boundUnits,
    unboundUnits
  },
  unassigned: {
    recordCount: unRecs.length,
    declaredSourceFiles,
    actualFile: ACTUAL_UNASSIGNED_FILE,
    staleSourceFileCount
  }
};
summary.audits = audits;

// ---------- 5. gaps / proposals ----------
const gaps = [
  {
    id: 'p209-v4-c5-g1',
    title: '164 道 gk2026 真题缺节外键，question-map 815 条不含真题 id',
    detail: 'gk2026-hb-* 六文件 164 题只有自由文本 knowledge 字段，无 secId/unitId；content/learning/question-map.json 的 815 条 entries 均为 TEXTBOOK-* 教材题（counts.mapped=815、unmapped=76），不能给 164 题提供节映射。v3 互通扩展索引 summary.questionsWithUnit=3 且 questionsWithUnitInP205Covered=0。',
    owner: 'P-401 内容关系 / P-402 六科内容包准入（P-209 只给指针，不写答案与映射）',
    evidence: [
      { path: R(bankRel('gk2026-hb-SX.json')), locator: '/items/0（字段 id/knowledge，无 secId）' },
      { path: R(QMAP_REL), locator: '/entries/0（id 前缀 TEXTBOOK-）' },
      { path: R(V3IDX_REL), locator: '/summary/questions' }
    ]
  },
  {
    id: 'p209-v4-c5-g2',
    title: '825 条考法记录与 164 道题库题之间无共享外键',
    detail: 'exam-structured 六分片 819 条 + unassigned 6 条，id（P206-EXAM-*）与 cardId（SX-GN-030 形态）均唯一，但题库 knowledge 是自由文本（如“统计（中位数）”），两侧没有 questionId/knowledgeId 互指，无法直接 join 成“题→考法”。',
    owner: 'P-206 考法结构化 / P-401 内容关系',
    evidence: [
      { path: R(examRel('SX.json')), locator: '/records/0（id=P206-EXAM-0267, cardId=SX-GN-030）' },
      { path: R(bankRel('gk2026-hb-SX.json')), locator: '/items/0/knowledge（自由文本）' }
    ]
  },
  {
    id: 'p209-v4-c5-g3',
    title: '资源地图物理必修一第二/三章 sectionId 系统性互换：' + wrongSection.length + ' 条（v4 首轮只列了 4 条）',
    detail: '按 content/knowledge/map.json 的节标题逐条对表：资源地图 ' + resItems.length + ' 条里有 ' + wrongSection.length + ' 条的 (学科, 节, chapter) 与 sectionId 不符，全部落在物理必修一——第二章条目写成 WL-3-x、第三章条目写成 WL-2-x、共点力的平衡写成不存在的 WL-2-5；resources.js 只是照抄源（源/生成物差异 ' + resJsMirrorDiff.length + ' 条），修源后重跑 build-card-brief.mjs 即同步。逐条清单见 summary.audits.resourceSection.wrongSection；字段级草案 drafts/p402-resource-section-remap 给出 ' + wrongSection.length + ' 条 /items/<index>/sectionId replace op。',
    owner: 'P-402 内容包（源：料/外部资源/资源地图.json，经 应用/scripts/build-card-brief.mjs 生成 应用/data/resources.js）/ P-207 书→单元→节导航',
    evidence: [
      { path: R(RESMAP_REL), locator: '/items[*]/sectionId（' + wrongSection.length + ' 条与同条 chapter+section 不符）' },
      { path: R(MAP_REL), locator: '/subjects[code=WL]/chapters[*]/sections[*]/title（权威节名）' },
      { path: R(RES_REL), locator: 'window.WB_RESOURCES[*]/sectionId（与源一致，共 ' + resourceKeys.length + ' 键）' }
    ]
  },
  {
    id: 'p209-v4-c5-g4',
    title: 'content/knowledge/exam-structured/unassigned.json 6 条考法记录 source.file 自指历史路径 content/knowledge/unassigned.json（同名异义文件另为 16 张知识卡）',
    detail: 'content/knowledge/exam-structured/unassigned.json 内 6 条记录的 source.file 写 content/knowledge/unassigned.json，现盘实际路径为 content/knowledge/exam-structured/unassigned.json；注意 content/knowledge/unassigned.json 是另一套 16 张知识卡产物，同名异义。记录 subject=未分科、boardId=unassigned，归属学科分片待 P-206 确认。',
    owner: 'P-206 考法结构化',
    evidence: [{ path: R(examRel('unassigned.json')), locator: '/records/0/source/file' }]
  },
  {
    id: 'p209-v4-c5-g5',
    title: 'section-labs 绑定只覆盖 ' + linkSecIds.length + ' 节（WL/HX/SW），' + unitIds.length + ' 个在册单元里 ' + unboundUnits.length + ' 个无实验绑定；' + audits.sectionLabs.unindexedSecIds.length + ' 个 SW 绑定节未在 types 登记',
    detail: 'section-labs.json ' + (secLabs.links || []).length + ' links → ' + linkSecIds.length + ' 个 secId（WL ' + (audits.sectionLabs.byPrefix.WL || 0) + ' / HX ' + (audits.sectionLabs.byPrefix.HX || 0) + ' / SW ' + (audits.sectionLabs.byPrefix.SW || 0) + '）。在册单元有绑定的是 ' + boundUnits.join('、') + '，无绑定的是 ' + unboundUnits.join('、') + '；另有 ' + audits.sectionLabs.unindexedSecIds.length + ' 个绑定节不在 types.sections（' + audits.sectionLabs.unindexedSecIds.join('、') + '），build-relations 把它们算作节级缺口。数学节只能走工具/资源通道，与 P-300 lab-math 待接一致；是否给数学/语文/英语补绑由 P-205/P-202 依真实实验条目裁决，不得硬绑。',
    owner: 'P-205 学习节数据互联 / P-202 学习节（绑定维护）',
    evidence: [{ path: R(SECLAB_REL), locator: '/links（按 secId 分组：' + linkSecIds.length + ' 个）' }, { path: R(TYPES_REL), locator: '/sections（未登记绑定节 ' + audits.sectionLabs.unindexedSecIds.length + ' 个）' }]
  },
  {
    id: 'p209-v4-c5-g6',
    title: 'question-map 76 条 unmapped，且其口径不含高考真题',
    detail: 'question-map.json counts.unmapped=76、mapped=815（mapped 是 entries 总数，含 active/needs-repair/quarantined，与 v2 liveState 的 GK 题 active=3 同名不同义）；unmapped 与 entries 均为教材题口径（TEXTBOOK-*），不能作为 164 道 gk2026 真题的节映射，也不能替代题库文件本身的题目定位。',
    owner: 'P-401 内容关系 / P-402 内容包准入',
    evidence: [{ path: R(QMAP_REL), locator: '/counts 与 /unmapped' }]
  },
  {
    id: 'p209-v4-c5-g7',
    title: '本通道只做静态文件指针，不证明资源可达或内容可渲染',
    detail: '未请求任何外链、未打开题库/考法卡前端；211 个资源键的 URL 可达性、164 题答案解析在答题台的渲染、825 考法记录在 P-206/P-209 界面的消费均未运行态实测。hasAnswer/hasSolution=true 仅为题库文件字段。',
    owner: 'P-209 应试专项（运行态验收）/ P-402 内容准入',
    evidence: [{ path: R(RES_REL), locator: 'window.WB_RESOURCES（外链字段 url/platform）' }]
  },
  {
    id: 'p209-v4-c5-g8',
    title: 'types.sections 只登记 ' + registeredIds.length + '/' + mapIds.length + ' 节：缺 ' + missingIds.length + ' 节（SW/YW/YY），资源侧 ' + resNotInTypes + ' 条引用未登记节',
    detail: 'content/knowledge/map.json 六科共 ' + mapIds.length + ' 节（' + JSON.stringify(audits.typesRegistry.mapBySubject) + '），types.sections 只有 ' + registeredIds.length + ' 节（' + JSON.stringify(audits.typesRegistry.registeredBySubject) + '），缺 ' + audits.typesRegistry.missingCount + ' 节（' + JSON.stringify(audits.typesRegistry.missingBySubject) + '）。资源地图里有 ' + resNotInTypes + ' 条引用的节不在 types 登记（按前缀 ' + JSON.stringify(notInTypesByPrefix) + '），共 ' + distinctNotInTypes.size + ' 个不同节 id。build-relations.mjs 要求 types 节必须在 map.json 存在且每节 ≥1 个 type（nodeIds ⊆ map 节 nodes），不能只补空壳；逐节清单见 summary.audits.typesRegistry.missingInTypes，字段级草案见 drafts/p207-types-section-registry。',
    owner: 'P-402 六科内容包 / P-207 知识卡与导航（content/learning/types.json 节级题型索引）',
    evidence: [
      { path: R(TYPES_REL), locator: '/sections（' + registeredIds.length + ' 键）' },
      { path: R(MAP_REL), locator: '/subjects[*]/chapters[*]/sections（' + mapIds.length + ' 节）' },
      { path: R(RESMAP_REL), locator: '/items[*]/sectionId（未登记引用 ' + resNotInTypes + ' 条）' }
    ]
  }
];

const proposals = [
  {
    id: 'p209-v4-c5-p1',
    to: 'P-401 内容关系 / P-402 六科内容包生产',
    priority: 'P1',
    title: '为 gk2026-hb 164 题补 unitId/secId 外键或独立题目-节映射文件',
    detail: '在题库条目增可选 unitIds/secId（或新增 content/learning 映射文件），优先覆盖 v3 11 个在册单元；现有 questionsWithUnit=3 条关系需给出可复核 sourceRefs。P-209 不写答案、不替 P-402 做准入。',
    evidence: [{ path: R(bankRel('gk2026-hb-SX.json')), locator: '/items/0' }, { path: R(V3IDX_REL), locator: '/summary/questions' }],
    status: 'proposed'
  },
  {
    id: 'p209-v4-c5-p2',
    to: 'P-206 考法结构化 / P-401 内容关系',
    priority: 'P1',
    title: '建立 825 考法记录与 164 真题的双向键',
    detail: '优先在 gk2026 题目上增 knowledgeIds（cardId 形态，如 SX-GN-030），或在 exam-structured 记录增 questionIds；键值必须来自现盘 id/cardId，不得新造。',
    evidence: [{ path: R(examRel('SX.json')), locator: '/records/0/cardId' }, { path: R(bankRel('gk2026-hb-SX.json')), locator: '/items/0/id' }],
    status: 'proposed'
  },
  {
    id: 'p209-v4-c5-p3',
    to: 'P-402 内容包 / P-207 知识卡与导航',
    priority: 'P0',
    title: '修资源地图物理必修一第二/三章 ' + wrongSection.length + ' 条 sectionId 互换并重生成 resources.js',
    detail: '按 content/knowledge/map.json 的节标题对表，把 ' + wrongSection.length + ' 条 /items/<index>/sectionId 改到正确节（第二章条目→WL-2-x、第三章条目→WL-3-x、共点力平衡 WL-2-5→WL-3-5），再跑 应用/scripts/build-card-brief.mjs 重生成 resources.js 并 --check 自检；逐条 ops 见 drafts/p402-resource-section-remap。',
    evidence: [{ path: R(RESMAP_REL), locator: '/items[*]/sectionId' }, { path: R(MAP_REL), locator: '/subjects[code=WL]/chapters[*]/sections[*]/title' }],
    status: 'proposed'
  },
  {
    id: 'p209-v4-c5-p4',
    to: 'P-206 考法结构化',
    priority: 'P2',
    title: '修正 unassigned 6 条 source.file 历史路径并确认分片',
    detail: '将 source.file 对齐为 content/knowledge/exam-structured/unassigned.json，或在 schema 中保留历史路径并加 currentPath 字段；6 条记录的学科归属（示例 SW-GN-018）确认后并入对应学科分片。',
    evidence: [{ path: R(examRel('unassigned.json')), locator: '/records/0/source' }],
    status: 'proposed'
  },
  {
    id: 'p209-v4-c5-p5',
    to: 'P-205 学习节数据互联 / P-209 应试专项',
    priority: 'P2',
    title: '消费方以 sourceRefs 文件指针接入，不复制正文',
    detail: 'P-205 links 与 P-209 通道消费可直接引用本通道 unit/question/knowledge/resource 条目的 repo-relative path+pointer；question/knowledge 外键补齐前，禁止把自由文本 knowledge 当稳定 join 键。',
    evidence: [{ path: '学业工作台/盘点/项目体系/回执/P-209/互通/v4/channels/content-resource/channel.json', locator: '/entries' }],
    status: 'proposed'
  },
  {
    id: 'p209-v4-c5-p6',
    to: 'P-402 六科内容包 / P-207 知识卡与导航',
    priority: 'P1',
    title: 'types.sections 补登记 ' + missingIds.length + ' 节（' + JSON.stringify(audits.typesRegistry.missingBySubject) + '）并配套题型定义',
    detail: '按 content/knowledge/map.json 的 ' + missingIds.length + ' 个未登记节逐科建节（每节 ≥1 个 type，type.nodeIds 必须 ⊆ map 节 nodes），题型名/关键词/questionRule 由内容线出；不允许只补空壳或伪造题型。字段级方案与清单见 drafts/p207-types-section-registry。',
    evidence: [{ path: R(TYPES_REL), locator: '/sections（' + registeredIds.length + ' 键）' }, { path: R(MAP_REL), locator: '/subjects[*]/chapters[*]/sections（' + mapIds.length + ' 节）' }],
    status: 'proposed'
  },
  {
    id: 'p209-v4-c5-p7',
    to: 'P-205 学习节数据互联 / P-202 学习节',
    priority: 'P2',
    title: 'section-labs 覆盖裁决：' + unboundUnits.length + ' 个在册单元无实验绑定、' + audits.sectionLabs.unindexedSecIds.length + ' 个绑定节未在 types 登记',
    detail: '先裁 ' + audits.sectionLabs.unindexedSecIds.length + ' 个不在 types.sections 的 SW 绑定节（' + audits.sectionLabs.unindexedSecIds.join('、') + '）——登记节题型或撤/改绑定；再裁无绑定的在册单元（' + unboundUnits.join('、') + '）是否有真实实验/演示条目可绑：有则补 link，无则维持空并明示，不得硬绑。字段级草案见 drafts/p202-section-labs-coverage。',
    evidence: [{ path: R(SECLAB_REL), locator: '/links' }, { path: R(TYPES_REL), locator: '/sections' }],
    status: 'proposed'
  }
];

summary.gapCount = gaps.length;
summary.proposalCount = proposals.length;

// ---------- 6. 组装并写盘 ----------
const channel = {
  schema: 'p209/interop-v4/channel-v1',
  version: '1.0.0',
  channelId: 'content-resource',
  title: '内容/资源族指针通道：11 节绑定、164 真题、825 考法记录与 211 资源键',
  owner: OWNER,
  generatedAt: GENERATED_AT,
  status: 'available-for-consumption',
  purpose: '只读汇总 content/learning、content/quiz/banks、content/knowledge/exam-structured 与应用资源键的文件级指针，供 P-205/P-209 按 unitId/questionId/knowledgeId 定位，不复制正文、不代表准入或运行态可达。',
  sources,
  summary,
  entries: [...unitEntries, ...questionEntries, ...knowledgeEntries, ...resourceEntries],
  gaps,
  proposals: proposals.map((p) => ({ ...p, toIds: targetIds(p.to) })),
  boundary: '本通道只做现盘内容/资源文件的字节哈希、计数与 repo-relative 指针；不复制题干、答案、解析、考法正文，不改 content/ 与 应用/data 任何文件，不做外链可达性与前端渲染实测，不替代 P-401/P-402 内容准入、P-206 考法结构化与 P-205 链接验收；不 git、不部署、不打包。'
};

const out = JSON.stringify(channel, null, 2) + '\n';
writeFileSync(OUT, out, 'utf8');
const bytes = statSync(OUT).size;
console.log('P209_INTEROP_V4_CHANNEL_OK content-resource entries=' + channel.entries.length +
  ' sources=' + sources.length + ' gaps=' + gaps.length + ' proposals=' + proposals.length + ' bytes=' + bytes);
