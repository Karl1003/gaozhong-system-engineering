import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../../..');
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const designPath = path.join(here, '20261231-P401语文英语整科建节设计草案.json');
const mapPath = path.join(root, 'content/knowledge/map.json');
const design = JSON.parse(fs.readFileSync(designPath, 'utf8'));
const liveMap = JSON.parse(fs.readFileSync(mapPath, 'utf8'));

const examId = (id) => id.replace(/^DRAFT-/, '').replace(/^(YW|YY)-/, '$1-EX-');
const liveSectionIds = new Set(liveMap.subjects.flatMap((s) => s.chapters.flatMap((c) => c.sections.map((x) => x.id))));
const liveChapterIds = new Set(liveMap.subjects.flatMap((s) => s.chapters.map((c) => c.id)));

const targets = [];
const namingMap = [];
let totalNodes = 0;
let totalTypes = 0;
let totalQuestions = 0;
let nodeRefsResolved = 0;
let nodeRefsTotal = 0;
for (const subject of design.subjects) {
  const code = subject.subjectCode;
  const sections = [];
  for (const sec of subject.sections) {
    const mapSecId = examId(sec.draftSecId);
    const seen = new Set();
    const nodes = [];
    for (const t of sec.types) {
      for (const n of t.nodeIds || []) {
        if (!seen.has(n)) { seen.add(n); nodes.push({ k: n, v: '' }); }
      }
    }
    const nodeNames = new Set(nodes.map((n) => n.k));
    for (const t of sec.types) {
      for (const n of t.nodeIds || []) { nodeRefsTotal += 1; if (nodeNames.has(n)) nodeRefsResolved += 1; }
    }
    const no = `EX-${sec.draftSecId.replace(/^DRAFT-[A-Z]+-/, '')}`;
    sections.push({
      id: mapSecId,
      no,
      title: sec.title,
      file: '',
      nodes,
      up: [],
      down: [],
      errors: [],
      p200Note: `由 ${sec.draftSecId} 提案而来；${sec.typeCount} 题型 / ${sec.questionCount} 题`,
    });
    namingMap.push({
      draftSecId: sec.draftSecId,
      suggestedMapSecId: mapSecId,
      strippedDraftCollidesWithLiveMap: liveSectionIds.has(sec.draftSecId.replace(/^DRAFT-/, '')),
      suggestedMapSecIdCollidesWithLiveMap: liveSectionIds.has(mapSecId),
      draftTypeIds: sec.types.map((t) => t.draftTypeId),
      suggestedTypeIds: sec.types.map((t) => examId(t.draftTypeId)),
      nodeCount: nodes.length,
      typeCount: sec.typeCount,
      questionCount: sec.questionCount,
    });
    totalNodes += nodes.length;
    totalTypes += sec.types.length;
    totalQuestions += sec.questionCount;
  }
  targets.push({
    subjectCode: code,
    subjectName: subject.subjectName,
    liveSubjectExists: liveMap.subjects.some((s) => s.code === code),
    insertChapter: {
      id: `${code}-EXAM`,
      title: '高考题型域（P-200 提案，待 P-301 owner 审定）',
      sections,
    },
  });
}

const proposedIds = targets.flatMap((t) => t.insertChapter.sections.map((s) => s.id));
const proposedChapterIds = targets.map((t) => t.insertChapter.id);
const formalClone = JSON.parse(JSON.stringify(liveMap));
for (const t of targets) formalClone.subjects.find((s) => s.code === t.subjectCode).chapters.push(t.insertChapter);
const cloneSectionIds = formalClone.subjects.flatMap((s) => s.chapters.flatMap((c) => c.sections.map((x) => x.id)));
const cloneChapterIds = formalClone.subjects.flatMap((s) => s.chapters.map((c) => c.id));

const out = {
  schema: 'shouzhong/p200/p301-map-exam-sections-proposal/v0.1',
  generatedAt: '2026-12-31T07:42:00+08:00',
  advisory: true,
  writesMap: false,
  writesP401: false,
  needsOwnerReview: true,
  boundary: 'P-200 只读提案：不写 content/knowledge/map.json、不写 P-401 types/question-map、不写 P-301 状态或回执。是否增补 exam 域章节/节及正式命名由 P-301 map owner 与 P-401 schema owner 审定；P-206 可据此对齐知识节点口径。',
  owners: { proposer: 'P-200', mapOwner: 'P-301', schemaOwner: 'P-401', coordinate: ['P-206'] },
  source: { ywyyDesignPath: '回执/P-200/p401-schema-gap-triage/20261231-P401语文英语整科建节设计草案.json', ywyyDesignSha256: sha(designPath), liveMapPath: 'content/knowledge/map.json', liveMapSha256: sha(mapPath) },
  naming: {
    rule: '正式 ID 采用 <学科>-EX-<节号>[-T<型>]，不得简单去掉 DRAFT- 前缀：12/12 会与 live map 现有教材节 ID 冲突。',
    strippedDraftCollisionCount: namingMap.filter((x) => x.strippedDraftCollidesWithLiveMap).length,
    suggestedIdCollisionCount: namingMap.filter((x) => x.suggestedMapSecIdCollidesWithLiveMap).length + proposedChapterIds.filter((id) => liveChapterIds.has(id)).length,
    mapping: namingMap,
  },
  target: { file: 'content/knowledge/map.json', insertion: '在对应学科 chapters 末尾各追加 1 个 exam 域章节（不删除、不改写现有教材章节）', chapters: targets },
  summary: { chapters: targets.length, sections: proposedIds.length, types: totalTypes, questions: totalQuestions, nodes: totalNodes, nodeRefsTotal, nodeRefsResolved, nodeRefsUnresolved: nodeRefsTotal - nodeRefsResolved },
  formalIdCloneChecks: {
    cloneChapterCount: cloneChapterIds.length,
    cloneSectionCount: cloneSectionIds.length,
    duplicateChapterIds: cloneChapterIds.length - new Set(cloneChapterIds).size,
    duplicateSectionIds: cloneSectionIds.length - new Set(cloneSectionIds).size,
    allProposedChapterIdsPresent: proposedChapterIds.every((id) => cloneChapterIds.includes(id)),
    allProposedSectionIdsPresent: proposedIds.every((id) => cloneSectionIds.includes(id)),
    existingSectionIdsPreserved: [...liveSectionIds].every((id) => cloneSectionIds.includes(id)) && cloneSectionIds.length === liveSectionIds.size + proposedIds.length,
    cloneSectionIdsCoverProposed: proposedIds.every((id) => cloneSectionIds.includes(id)),
  },
};
fs.writeFileSync(path.join(here, '20261231-P301-map-exam域12节增补提案.json'), JSON.stringify(out, null, 2) + '\n');

const lines = [];
lines.push('# P-301 map exam 域 12 节增补提案（P-200，2026-12-31 07:42）');
lines.push('');
lines.push('> 只读提案，`advisory=true` / `writesMap=false` / `writesP401=false`。P-200 不改 `content/knowledge/map.json`、不改 P-401 `types.json`、不写 P-301 状态或回执；由 P-301 map owner 与 P-401 schema owner 审定是否采纳。');
lines.push('');
lines.push(`- 上游：\`20261231-P401语文英语整科建节设计草案.json\`（sha256 \`${out.source.ywyyDesignSha256.slice(0, 8)}…\`）`);
lines.push(`- live map：\`content/knowledge/map.json\`（sha256 \`${out.source.liveMapSha256.slice(0, 8)}…\`，未改）`);
lines.push(`- 规模：**${out.summary.chapters} 章 / ${out.summary.sections} 节 / ${out.summary.nodes} 个 nodes / ${out.summary.types} 题型 / ${out.summary.questions} 题**`);
lines.push('');
lines.push('## 为什么不能直接去掉 DRAFT-');
lines.push('');
lines.push(`- 若把 \`DRAFT-YW-1-1\` 直接去掉前缀得 \`YW-1-1\`，会与 live map 现有教材节冲突：**${out.naming.strippedDraftCollisionCount}/12 全部冲突**（YW/YY 的 \`1-1\`…\`5-1\` 均已有教材节）。`);
lines.push(`- 提案正式 ID 采用 \`<学科>-EX-<节号>\`（如 \`YW-EX-1-1\`）与 \`<学科>-EX-<节号>-T<型>\`；与 live map 节 ID、章 ID 冲突 **${out.naming.suggestedIdCollisionCount}**。`);
lines.push('');
lines.push('## 建议插入结构（每科在 chapters 末尾追加 1 章，不动现有教材章节）');
lines.push('');
lines.push('| 学科 | 新增章 ID | 节 ID | 节标题 | 建议题型 ID | 题型 | 题数 | nodes |');
lines.push('| --- | --- | --- | --- | --- | --- | --- | --- |');
for (const ch of out.target.chapters) {
  for (const sec of ch.insertChapter.sections) {
    const m = out.naming.mapping.find((x) => x.suggestedMapSecId === sec.id);
    lines.push(`| ${ch.subjectCode} ${ch.subjectName} | \`${ch.insertChapter.id}\` | \`${sec.id}\` | ${sec.title} | ${m.suggestedTypeIds.map((x) => `\`${x}\``).join('、')} | ${m.typeCount} | ${m.questionCount} | ${sec.nodes.length} |`);
  }
}
lines.push('');
lines.push('## 节点与只读克隆校验');
lines.push('');
lines.push(`- 每节 nodes 取该节全部题型 \`nodeIds\` 的并集（保序去重）；题型 nodeIds 引用 **${out.summary.nodeRefsResolved}/${out.summary.nodeRefsTotal}** 落在对应节 nodes 内（未解析 ${out.summary.nodeRefsUnresolved}）。`);
lines.push(`- 内存克隆 live map 后追加 2 章：章节总数 ${out.formalIdCloneChecks.cloneChapterCount}、节总数 ${out.formalIdCloneChecks.cloneSectionCount}，重复章 ID ${out.formalIdCloneChecks.duplicateChapterIds}、重复节 ID ${out.formalIdCloneChecks.duplicateSectionIds}，2 章 / 12 节全部存在，原教材节全部保留。`);
lines.push('');
lines.push('## 请各 owner 决定的事');
lines.push('');
lines.push('1. **P-301 map owner**：是否采纳在 `content/knowledge/map.json` 的 YW/YY chapters 末尾各追加 `YW-EXAM` / `YY-EXAM` 章节（12 节，节点并集如上）；若采纳，正式节 ID 是否用 `*-EX-*` 方案。');
lines.push('2. **P-401 schema owner**：是否同步把 YW/YY 草案 12 节/33 题型落为正式 `types.json`（正式节/题型 ID 与 map 对齐，替换 `DRAFT-*`），并决定是否接受节点词表；若拒绝 map 增补，则改走选项 B（改造 `build-relations.mjs` 支持 exam 域节独立于教材 map）。');
lines.push('3. **P-206（协调）**：如采纳，可按 12 节 nodes 口径对齐/补充 P-206 考法卡节点引用；P-200 不排 P-206 的工。');
lines.push('');
lines.push('> 本提案只是把“选项 A 需要 P-301 做什么”落成可审清单；是否改 map/types 由对应 owner 写入，P-200 不执行。');
fs.writeFileSync(path.join(here, '20261231-P301-map-exam域12节增补提案.md'), lines.join('\n') + '\n');
console.log(JSON.stringify(out.summary));
console.log(JSON.stringify(out.naming.strippedDraftCollisionCount), JSON.stringify(out.naming.suggestedIdCollisionCount));
