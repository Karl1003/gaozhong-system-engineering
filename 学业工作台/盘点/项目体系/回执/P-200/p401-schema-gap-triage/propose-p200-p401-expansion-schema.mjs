import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const SCHEMA = 'shouzhong/p200/p401-expansion-schema-draft/v0.1';
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../../..');
const TRIAGE_JSON = path.join(here, '20261231-P200-P401题关系缺口分诊.json');
const TYPES_JSON = path.join(root, 'content/learning/types.json');
const QUESTION_MAP = path.join(root, 'content/learning/question-map.json');
const OUT_JSON = path.join(here, '20261231-P401扩节schema草案.json');
const OUT_MD = path.join(here, '20261231-P401扩节schema草案.md');
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

const triageBuf = fs.readFileSync(TRIAGE_JSON);
const triage = JSON.parse(triageBuf.toString('utf8'));
const typesBuf = fs.readFileSync(TYPES_JSON);
const types = JSON.parse(typesBuf.toString('utf8'));
const qmBuf = fs.readFileSync(QUESTION_MAP);

const sections = types.sections || {};
const baseSecIds = Object.keys(sections);
const baseTypeIds = new Set();
for (const sec of Object.values(sections)) {
  for (const t of sec.types || []) baseTypeIds.add(t.id);
}

const rows = triage.rows || [];
const buckets = (triage.expansionBuckets && triage.expansionBuckets.rows) || [];
const domainBuckets = buckets.filter((b) => b.sourceFit === 'NEEDS_NEW_SECTION_OR_TYPE');
const wholeBuckets = buckets.filter((b) => b.sourceFit === 'NEEDS_NEW_SUBJECT_SCHEMA');
if (domainBuckets.length !== 42 || wholeBuckets.length !== 2) {
  console.error(`分桶期望 domain=42 / whole=2，实际 ${domainBuckets.length} / ${wholeBuckets.length}；请先重跑分诊`);
  process.exit(2);
}

const draftSections = domainBuckets.map((b) => ({
  draftSecId: `DRAFT-${b.bucketId}`,
  draftTypeId: `DRAFT-${b.bucketId}-T1`,
  bucketId: b.bucketId,
  subjectCode: b.subjectCode,
  subjectName: b.subjectName,
  title: `[草案] ${b.suggestedSection}`,
  typeName: '主题型草案（待 P-401 owner 定义）',
  suggestedSection: b.suggestedSection,
  sourceFit: b.sourceFit,
  questionCount: b.count,
  questionIds: b.questionIds,
  knowledges: b.knowledges,
  status: 'draft-proposal',
  advisory: true,
  writesP401: false,
}));

for (const d of draftSections) {
  if (baseSecIds.includes(d.draftSecId)) { console.error(`草案节 ID 与 live types.json 冲突：${d.draftSecId}`); process.exit(2); }
  if (baseTypeIds.has(d.draftTypeId)) { console.error(`草案题型 ID 与 live types.json 冲突：${d.draftTypeId}`); process.exit(2); }
}
if (new Set(draftSections.map((d) => d.draftSecId)).size !== draftSections.length) { console.error('草案节 ID 重复'); process.exit(2); }

const draftQuestionIds = draftSections.flatMap((d) => d.questionIds);
const draftQuestionSet = new Set(draftQuestionIds);
if (draftQuestionSet.size !== draftQuestionIds.length) { console.error('草案节之间题号重复'); process.exit(2); }
const needNewIds = rows.filter((r) => r.fit === 'NEEDS_NEW_SECTION_OR_TYPE').map((r) => r.questionId).sort();
if (JSON.stringify([...draftQuestionSet].sort()) !== JSON.stringify(needNewIds)) { console.error('草案覆盖题号与分诊 NEEDS_NEW_SECTION_OR_TYPE 不一致'); process.exit(2); }

const directIds = rows.filter((r) => r.fit === 'MAPPABLE_EXISTING').map((r) => r.questionId);
const partialIds = rows.filter((r) => r.fit === 'PARTIAL_EXISTING').map((r) => r.questionId);
const wholeIds = wholeBuckets.flatMap((b) => b.questionIds);
if (draftQuestionIds.some((id) => directIds.includes(id) || partialIds.includes(id) || wholeIds.includes(id))) { console.error('草案题号与直接/部分/整科题交叉'); process.exit(2); }

const subjects = ['SX', 'HX', 'SW', 'WL', 'YW', 'YY'];
const subjectNames = { SX: '数学', HX: '化学', SW: '生物', WL: '物理', YW: '语文', YY: '英语' };
const bySubject = subjects.map((code) => {
  const sRows = rows.filter((r) => r.subjectCode === code);
  const baseSec = baseSecIds.filter((id) => sections[id].subject === code).length;
  const baseTypesCount = baseSecIds.filter((id) => sections[id].subject === code).reduce((a, id) => a + (sections[id].types || []).length, 0);
  const dSecs = draftSections.filter((d) => d.subjectCode === code);
  const wBuckets = wholeBuckets.filter((b) => b.subjectCode === code);
  return {
    subjectCode: code,
    subjectName: subjectNames[code],
    totalQuestions: sRows.length,
    baseSections: baseSec,
    baseTypes: baseTypesCount,
    directExisting: sRows.filter((r) => r.fit === 'MAPPABLE_EXISTING').length,
    partialExisting: sRows.filter((r) => r.fit === 'PARTIAL_EXISTING').length,
    draftSections: dSecs.length,
    draftQuestions: dSecs.reduce((a, d) => a + d.questionCount, 0),
    potentialDirectAfterDraft: sRows.filter((r) => r.fit === 'MAPPABLE_EXISTING').length + dSecs.reduce((a, d) => a + d.questionCount, 0),
    wholeSubjectPrograms: wBuckets.length,
    wholeSubjectQuestions: wBuckets.reduce((a, b) => a + b.count, 0),
  };
});

const summary = {
  totalQuestions: rows.length,
  baseSections: baseSecIds.length,
  baseTypes: baseTypeIds.size,
  draftSections: draftSections.length,
  draftTypes: draftSections.length,
  afterDraftSections: baseSecIds.length + draftSections.length,
  afterDraftTypes: baseTypeIds.size + draftSections.length,
  existingDirect: directIds.length,
  draftCovered: draftQuestionSet.size,
  potentialDirectAfterDraft: directIds.length + draftQuestionSet.size,
  potentialDirectCoverage: `${directIds.length + draftQuestionSet.size}/160 (${(((directIds.length + draftQuestionSet.size) / 160) * 100).toFixed(2)}%)`,
  partialPending: partialIds.length,
  partialQuestionIds: partialIds,
  wholeSubjectPrograms: wholeBuckets.length,
  wholeSubjectQuestions: wholeIds.length,
  wholeSubjectCoverage: `${wholeIds.length}/160 (${((wholeIds.length / 160) * 100).toFixed(2)}%)`,
  bySubject,
};

const payload = {
  schema: SCHEMA,
  generatedAt: new Date().toISOString(),
  advisory: true,
  writesP401: false,
  needsOwnerReview: true,
  boundary: 'P-200 只读草案：草案节/题型 ID 均带 DRAFT- 前缀，不写入 P-401 types.json/question-map.json；42 个学科内领域桶可各先建 1 节 1 题型草案（覆盖 61 题）；YW/YY 2 个整科桶需 P-401 owner/教研另行设计多节多题型，不按 1 节 1 题型模拟；5 条 PARTIAL_EXISTING 仍需 owner 定主归属。',
  sourceTriageSha256: sha256(triageBuf),
  sourceTypesSha256: sha256(typesBuf),
  sourceQuestionMapSha256: sha256(qmBuf),
  summary,
  draftSections,
  wholeSubjectPrograms: wholeBuckets.map((b) => ({
    programId: `PROGRAM-${b.subjectCode}-FULL`,
    bucketId: b.bucketId,
    subjectCode: b.subjectCode,
    subjectName: b.subjectName,
    suggestedScope: b.suggestedSection,
    questionCount: b.count,
    questionIds: b.questionIds,
    knowledges: b.knowledges,
    status: 'requires-subject-schema-design',
    advisory: true,
    writesP401: false,
  })),
};
fs.writeFileSync(OUT_JSON, JSON.stringify(payload, null, 2) + '\n', 'utf8');

const lines = [];
lines.push('# P-401 扩节 schema 草案（P-200 只读建议）');
lines.push('');
lines.push(`- 生成：${payload.generatedAt}；schema：\`${SCHEMA}\`；**只读草案，不写 P-401**。`);
lines.push(`- 底数：P-401 现有 ${summary.baseSections} 节 / ${summary.baseTypes} 题型；本草案为 42 个学科内扩节桶各给 1 节 + 1 题型骨架（ID 带 \`DRAFT-\` 前缀），合并模拟后 ${summary.afterDraftSections} 节 / ${summary.afterDraftTypes} 题型。`);
lines.push(`- 提升模拟：现有直接可映射 ${summary.existingDirect} 题 + 42 节草案可承载 ${summary.draftCovered} 题 = **${summary.potentialDirectCoverage}** 可进入“直接可映射”候选；剩余 **${summary.wholeSubjectCoverage}**（YW 22 / YY 67）仍需整科多节多题型设计；**${summary.partialPending} 题**（${summary.partialQuestionIds.join('、')}）需 owner 定主归属。`);
lines.push(`- 边界：${payload.boundary}`);
lines.push('');
lines.push('## 按科模拟');
lines.push('');
lines.push('| 学科 | 总题 | 现有节/题型 | 直接现有 | 部分可用 | 草案节 | 草案覆盖题 | 草案后潜在直接 | 整科桶/题 |');
lines.push('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
for (const s of bySubject) {
  lines.push(`| ${s.subjectCode} ${s.subjectName} | ${s.totalQuestions} | ${s.baseSections}/${s.baseTypes} | ${s.directExisting} | ${s.partialExisting} | ${s.draftSections} | ${s.draftQuestions} | ${s.potentialDirectAfterDraft} | ${s.wholeSubjectPrograms}/${s.wholeSubjectQuestions} |`);
}
lines.push(`| 合计 | 160 | ${summary.baseSections}/${summary.baseTypes} | ${summary.existingDirect} | ${summary.partialPending} | ${summary.draftSections} | ${summary.draftCovered} | ${summary.potentialDirectAfterDraft} | ${summary.wholeSubjectPrograms}/${summary.wholeSubjectQuestions} |`);
lines.push('');
lines.push('## 42 节草案骨架（学科内领域桶）');
lines.push('');
lines.push('| 草案节 | 草案题型 | 学科 | 建议节名 | 题数 | 题号 |');
lines.push('| --- | --- | --- | --- | ---: | --- |');
for (const d of draftSections) {
  lines.push(`| ${d.draftSecId} | ${d.draftTypeId} | ${d.subjectCode} | ${d.suggestedSection.replace(/\|/g, '\\|')} | ${d.questionCount} | ${d.questionIds.join('、')} |`);
}
lines.push('');
lines.push('## 2 个整科 schema 设计包（不按 1 节 1 题型模拟）');
lines.push('');
for (const w of payload.wholeSubjectPrograms) {
  lines.push(`- **${w.programId}**（${w.subjectCode} ${w.subjectName}，${w.questionCount} 题）：${w.suggestedScope}；需先由 P-401 owner/教研按文体/板块设计多节多题型，再逐题落关系；题号 ${w.questionIds[0]}…${w.questionIds[w.questionIds.length - 1]}。`);
}
lines.push('');
lines.push('## 使用方式');
lines.push('');
lines.push('- P-401 owner 可将 `DRAFT-<bucketId>` / `DRAFT-<bucketId>-T1` 替换为正式节/题型 ID、补 `nodeIds/methodRefs/questionRule/keywords` 后并入 `content/learning/types.json`；本文件不自动写入。');
lines.push('- 42 节草案只覆盖 `NEEDS_NEW_SECTION_OR_TYPE` 的 61 题；`NEEDS_NEW_SUBJECT_SCHEMA` 的 89 题必须另做整科 schema，不在本草案 66/160 口径内。');
lines.push('- 每次分诊或 `types.json` 变化后重跑 `propose-p200-p401-expansion-schema.mjs` 与 `check-p200-p401-expansion-schema-draft.mjs`。');
lines.push('');
fs.writeFileSync(OUT_MD, lines.join('\n'), 'utf8');

console.log(`WROTE ${path.basename(OUT_JSON)} (${fs.statSync(OUT_JSON).size} bytes) / ${path.basename(OUT_MD)} (${fs.statSync(OUT_MD).size} bytes)`);
console.log(`SNAPSHOT base=${summary.baseSections}/${summary.baseTypes} draft=${summary.draftSections}/${summary.draftTypes} after=${summary.afterDraftSections}/${summary.afterDraftTypes} potentialDirect=${summary.potentialDirectCoverage} wholeSubject=${summary.wholeSubjectCoverage} partial=${summary.partialPending}`);
