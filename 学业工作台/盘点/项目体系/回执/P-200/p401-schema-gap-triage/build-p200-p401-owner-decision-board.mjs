import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const SCHEMA = 'shouzhong/p200/p401-owner-decision-board/v0.1';
const here = path.dirname(fileURLToPath(import.meta.url));
const sha256 = (b) => crypto.createHash('sha256').update(b).digest('hex');
const read = (name) => { const buf = fs.readFileSync(path.join(here, name)); return { buf, json: JSON.parse(buf.toString('utf8')), sha256: sha256(buf), name }; };

const triage = read('20261231-P200-P401题关系缺口分诊.json');
const direct = read('20261231-P401五题优先补关系建议.json');
const expand = read('20261231-P401扩节schema草案.json');
const partial = read('20261231-P401五题部分可用-归属决策单.json');
const ywyy = read('20261231-P401语文英语整科建节设计草案.json');

const triageRows = triage.json.rows;
const triageById = new Map(triageRows.map((r) => [r.questionId, r]));
const directIds = direct.json.rows.map((r) => r.questionId);
const expandIds = expand.json.draftSections.flatMap((s) => s.questionIds);
const partialIds = partial.json.rows.map((r) => r.questionId);
const ywyyIds = ywyy.json.subjects.flatMap((s) => s.sections.flatMap((sec) => sec.questionIds));
const allAssigned = [...directIds, ...expandIds, ...partialIds, ...ywyyIds];
const allTriageIds = triageRows.map((r) => r.questionId);
const dup = allAssigned.filter((id, i) => allAssigned.indexOf(id) !== i);
const missing = allTriageIds.filter((id) => !allAssigned.includes(id));
const extra = allAssigned.filter((id) => !triageById.has(id));
const buckets = expand.json.draftSections;

const packages = [
  {
    packageId: 'WP1-DIRECT-5',
    title: '直接候选 5 题：按现成 secId/typeId 落关系',
    questionCount: directIds.length,
    questionIds: directIds,
    source: direct.name,
    sourceSha256: direct.sha256,
    suggestedIds: direct.json.rows.map((r) => ({ questionId: r.questionId, subjectCode: r.subjectCode, secId: r.candidateSecId, typeId: r.candidateTypeId, candidateLevel: '' })),
    action: 'P-401 owner 按建议包落 candidateSecId/candidateTypeId；candidateLevel 留空由 owner 定级；落库后重跑 build-relations 与预检。',
    countUnit: '5 题',
    ownerDecision: '',
    advisory: true,
    writesP401: false
  },
  {
    packageId: 'WP2-EXPAND-42',
    title: '扩节扩型 42 桶：逐桶采纳/合并/驳回',
    questionCount: expandIds.length,
    questionIds: expandIds,
    source: expand.name,
    sourceSha256: expand.sha256,
    draftSectionCount: buckets.length,
    draftTypeCount: buckets.length,
    buckets: buckets.map((b) => ({ bucketId: b.bucketId, draftSecId: b.draftSecId, draftTypeId: b.draftTypeId, subjectCode: b.subjectCode, title: b.title, questionCount: b.questionCount, questionIds: b.questionIds })),
    action: 'owner 逐桶决定采纳/合并/驳回；采纳时定义正式节/题型 ID、nodeIds 与关键词，并确认节存在于 knowledge/map.json；同一节可合并多桶。',
    countUnit: '42 桶 / 61 题',
    ownerDecision: '',
    advisory: true,
    writesP401: false
  },
  {
    packageId: 'WP3-YWYY-12',
    title: '语文/英语整科建节：12 节 / 33 题型 / 89 题',
    questionCount: ywyyIds.length,
    questionIds: ywyyIds,
    source: ywyy.name,
    sourceSha256: ywyy.sha256,
    draftSectionCount: ywyy.json.summary.totalSections,
    draftTypeCount: ywyy.json.summary.totalTypes,
    bySubject: ywyy.json.summary.subjects,
    mapPrerequisite: ywyy.json.mapPrerequisite,
    action: '先由 P-401 owner 与 P-301/P-206 决定 map 前置选项 A（map 增补 12 个 exam 域节）或 B（build-relations 支持 exam 域节）；再决定语文学科是否合并过细题型（22 题 1 题 1 型）。',
    countUnit: '12 节 / 33 题型 / 89 题',
    ownerDecision: '',
    advisory: true,
    writesP401: false
  },
  {
    packageId: 'WP4-PARTIAL-5',
    title: '部分可用 5 题：13 选项归属决策',
    questionCount: partialIds.length,
    questionIds: partialIds,
    source: partial.name,
    sourceSha256: partial.sha256,
    optionCount: partial.json.summary.optionsTotal,
    rows: partial.json.rows.map((r) => ({ questionId: r.questionId, subjectCode: r.subjectCode, recommendedOptionId: r.recommendedOptionId, optionCount: r.options.length, ownerDecision: r.ownerDecision })),
    action: 'owner 逐题在 A/B/C 选项中选定（或另定）；选定后按选项的扩题型/主挂+另扩方案落库；ownerDecision 当前全空。',
    countUnit: '5 题 / 13 选项',
    ownerDecision: '',
    advisory: true,
    writesP401: false
  }
];

const projection = {
  baseQuestionTotal: 163,
  baseActive: 3,
  worklistTotal: 160,
  directPotentialQuestions: directIds.length + expandIds.length + ywyyIds.length,
  directPotentialActiveAfterAll: 3 + directIds.length + expandIds.length + ywyyIds.length,
  directPotentialRatio: `${3 + directIds.length + expandIds.length + ywyyIds.length}/163 (${(((3 + directIds.length + expandIds.length + ywyyIds.length) / 163) * 100).toFixed(2)}%)`,
  partialPending: partialIds.length,
  remainingPendingRatio: `${partialIds.length}/163 (${((partialIds.length / 163) * 100).toFixed(2)}%)`,
  baseSections: expand.json.summary.baseSections,
  baseTypes: expand.json.summary.baseTypes,
  allDraftSections: expand.json.summary.draftSections + ywyy.json.summary.totalSections,
  allDraftTypes: expand.json.summary.draftTypes + ywyy.json.summary.totalTypes,
  afterAllSections: expand.json.summary.baseSections + expand.json.summary.draftSections + ywyy.json.summary.totalSections,
  afterAllTypes: expand.json.summary.baseTypes + expand.json.summary.draftTypes + ywyy.json.summary.totalTypes,
  assumption: '投影=假设 WP1+WP2+WP3 全部直接采纳且 WP4 尚未定；WP4 5 题即使采纳推荐选项也需按选项扩型/拆挂，不直接计为 active。仅为顾问投影，非 P-401 正式状态。'
};

const payload = {
  schema: SCHEMA,
  generatedAt: new Date().toISOString(),
  advisory: true,
  writesP401: false,
  needsOwnerReview: true,
  boundary: 'P-200 只读总决策板：汇总 160 题四类工作包与 89 题整科建节前置条件，供 P-401 owner 逐包勾选；不写 P-401 types.json/question-map.json/content，不替 owner 决策。',
  ownerDecision: '',
  sources: [triage, direct, expand, partial, ywyy].map((x) => ({ file: x.name, sha256: x.sha256 })),
  crossChecks: {
    worklistTotal: 160,
    assignedTotal: allAssigned.length,
    uniqueAssigned: new Set(allAssigned).size,
    duplicateIds: dup,
    missingIds: missing,
    extraIds: extra,
    packageQuestionTotal: packages.reduce((a, p) => a + p.questionCount, 0)
  },
  projection,
  ownerActionOrder: [
    { step: 1, owner: 'P-401 owner + P-301/P-206', task: '先定 YW/YY map 前置选项 A 或 B（见 WP3），否则整科建节无法落 types.json。', decisionField: 'WP3.mapPrerequisite.ownerDecision' },
    { step: 2, owner: 'P-401 owner', task: '采纳/修订 WP1 五题直接候选并落库，跑 build-relations + 预检。', decisionField: 'WP1.ownerDecision' },
    { step: 3, owner: 'P-401 owner', task: '逐桶处理 WP2 42 桶（可合并同节），定义正式节/题型与 nodeIds。', decisionField: 'WP2.ownerDecision' },
    { step: 4, owner: 'P-401 owner（协调 P-301/P-206）', task: '按前置选项落 WP3 12 节/33 题型（语文 22 题 1 题 1 型可合并）。', decisionField: 'WP3.ownerDecision' },
    { step: 5, owner: 'P-401 owner', task: '对 WP4 5 题逐题选定 A/B/C 并落库。', decisionField: 'WP4.ownerDecision' },
    { step: 6, owner: 'P-401 owner', task: '全量重建 question-map，跑 check 与 160 题预检，回填 ownerDecision 与实跑证据。', decisionField: 'board.ownerDecision' }
  ],
  workPackages: packages
};

const outJson = path.join(here, '20261231-P401题关系补齐-owner总决策板.json');
const outMd = path.join(here, '20261231-P401题关系补齐-owner总决策板.md');
fs.writeFileSync(outJson, JSON.stringify(payload, null, 2) + '\n', 'utf8');

const L = [];
L.push('# P-401 题关系补齐 · Owner 总决策板（160 题 → 4 工作包）');
L.push('');
L.push(`- 生成：${payload.generatedAt}；schema：\`${SCHEMA}\`；**P-200 只读，不写 P-401**。`);
L.push(`- 覆盖：${allAssigned.length}/160 题已分入 4 个工作包（去重 ${new Set(allAssigned).size}，重复 ${dup.length}，缺失 ${missing.length}，越界 ${extra.length}）。board.ownerDecision：___`);
L.push('');
L.push('## 四工作包');
L.push('');
L.push('| 工作包 | 内容 | 题数 | 草案规模 | 来源 | ownerDecision |');
L.push('| --- | --- | ---: | --- | --- | --- |');
for (const p of packages) {
  const size = p.packageId === 'WP2-EXPAND-42' ? `42 节 / 42 题型` : p.packageId === 'WP3-YWYY-12' ? `12 节 / 33 题型` : p.packageId === 'WP4-PARTIAL-5' ? `13 选项` : '5 条现成关系';
  L.push(`| ${p.packageId} | ${p.title} | ${p.questionCount} | ${size} | ${p.source} | ___ |`);
}
L.push('');
L.push('## 覆盖投影（仅顾问，不是 P-401 正式状态）');
L.push('');
L.push(`- 当前 active：${projection.baseActive}/${projection.baseQuestionTotal}。`);
L.push(`- 若 WP1+WP2+WP3 全部直接采纳：active 可达 ${projection.directPotentialActiveAfterAll}/${projection.baseQuestionTotal}（${projection.directPotentialRatio}），剩余 WP4 的 ${projection.partialPending} 题待单独定归属。`);
L.push(`- 节/题型：基线 ${projection.baseSections} 节 / ${projection.baseTypes} 题型 + 草案 ${projection.allDraftSections} 节 / ${projection.allDraftTypes} 题型 = ${projection.afterAllSections} 节 / ${projection.afterAllTypes} 题型（若全部采纳）。`);
L.push(`- 说明：${projection.assumption}`);
L.push('');
L.push('## 整科建节前置条件（WP3，必须先定）');
L.push('');
L.push(`- ${ywyy.json.mapPrerequisite.finding}`);
L.push(`- 选项 A：${ywyy.json.mapPrerequisite.options[0]}`);
L.push(`- 选项 B：${ywyy.json.mapPrerequisite.options[1]}`);
L.push('- 前置 ownerDecision：___');
L.push('');
L.push('## Owner 执行顺序');
L.push('');
for (const s of payload.ownerActionOrder) L.push(`${s.step}. **${s.owner}**：${s.task}`);
L.push('');
L.push('## 各包明细');
L.push('');
for (const p of packages) {
  L.push(`### ${p.packageId} · ${p.title}`);
  L.push('');
  L.push(`- 题数：${p.questionCount}（${p.countUnit}）；来源：${p.source}（sha256 \`${p.sourceSha256.slice(0, 16)}…\`）；ownerDecision：___`);
  L.push(`- 动作：${p.action}`);
  if (p.packageId === 'WP1-DIRECT-5') {
    L.push('');
    L.push('| 题号 | 学科 | 建议 secId | 建议 typeId |');
    L.push('| --- | --- | --- | --- |');
    for (const r of p.suggestedIds) L.push(`| ${r.questionId} | ${r.subjectCode} | ${r.secId} | ${r.typeId} |`);
  } else if (p.packageId === 'WP2-EXPAND-42') {
    L.push('');
    L.push('| 桶 | 草案节 | 学科 | 草案标题 | 题数 | 题号 |');
    L.push('| --- | --- | --- | --- | ---: | --- |');
    for (const b of p.buckets) L.push(`| ${b.bucketId} | ${b.draftSecId} | ${b.subjectCode} | ${b.title.replace(/\|/g, '\\|')} | ${b.questionCount} | ${b.questionIds.join(' ')} |`);
  } else if (p.packageId === 'WP3-YWYY-12') {
    L.push('');
    L.push('| 学科 | 节数 | 题型数 | 题数 |');
    L.push('| --- | ---: | ---: | ---: |');
    for (const s of p.bySubject) L.push(`| ${s.subjectName}（${s.subjectCode}） | ${s.sectionCount} | ${s.typeCount} | ${s.questionCount} |`);
    L.push('');
    L.push('| 草案节 | 标题 | 题型数 | 题数 | 题号 |');
    L.push('| --- | --- | ---: | ---: | --- |');
    for (const s of ywyy.json.subjects.flatMap((x) => x.sections)) L.push(`| ${s.draftSecId} | ${s.title} | ${s.typeCount} | ${s.questionCount} | ${s.questionIds.join(' ')} |`);
    L.push('');
    L.push(`- 完整题型名/知识原文见 \`${ywyy.name}\`（12 节 / 33 题型 / 89 题）。`);
  } else if (p.packageId === 'WP4-PARTIAL-5') {
    L.push('');
    L.push('| 题号 | 学科 | 推荐选项 | 选项数 | ownerDecision |');
    L.push('| --- | --- | --- | ---: | --- |');
    for (const r of p.rows) L.push(`| ${r.questionId} | ${r.subjectCode} | ${r.recommendedOptionId}（仅建议） | ${r.optionCount} | ___ |`);
  }
  L.push('');
}
L.push('## 边界');
L.push('');
L.push(`- ${payload.boundary}`);
L.push('- 所有 ownerDecision 为空；P-200 不替 P-401/P-301/P-206 决策，不改 content、types.json、question-map.json、map.json。');
L.push('');
fs.writeFileSync(outMd, L.join('\n'), 'utf8');

console.log(`WROTE ${path.basename(outJson)} (${fs.statSync(outJson).size} bytes) / ${path.basename(outMd)} (${fs.statSync(outMd).size} bytes)`);
console.log(`BOARD packages=4 assigned=${allAssigned.length} unique=${new Set(allAssigned).size} dup=${dup.length} missing=${missing.length} extra=${extra.length} projection=${projection.directPotentialRatio}`);
