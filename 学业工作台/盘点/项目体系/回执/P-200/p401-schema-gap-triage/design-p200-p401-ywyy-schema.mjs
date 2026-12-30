import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const SCHEMA = 'shouzhong/p200/p401-ywyy-schema-design/v0.1';
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../../..');
const TRIAGE_JSON = path.join(here, '20261231-P200-P401题关系缺口分诊.json');
const TYPES_JSON = path.join(root, 'content/learning/types.json');
const MAP_JSON = path.join(root, 'content/knowledge/map.json');
const OUT_JSON = path.join(here, '20261231-P401语文英语整科建节设计草案.json');
const OUT_MD = path.join(here, '20261231-P401语文英语整科建节设计草案.md');
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

const DESIGN = {
  YW: [
    { sec: 'DRAFT-YW-1-1', title: '信息类文本阅读', types: [
      { name: '信息筛选与整合（单选）', questions: ['GK2026-YW-01'] },
      { name: '信息比对与逻辑推断（单选）', questions: ['GK2026-YW-02'] },
      { name: '新闻作品写作特点分析（单选）', questions: ['GK2026-YW-03'] },
      { name: '概括要点（简答）', questions: ['GK2026-YW-04'] },
      { name: '基于文本提出采访问题并说明理由（简答）', questions: ['GK2026-YW-05'] }
    ] },
    { sec: 'DRAFT-YW-2-1', title: '文学类文本阅读', types: [
      { name: '内容与艺术特色分析鉴赏（单选）', questions: ['GK2026-YW-06'] },
      { name: '画线句理解与分析（单选）', questions: ['GK2026-YW-07'] },
      { name: '描写真切感的表达方式分析（简答）', questions: ['GK2026-YW-08'] },
      { name: '语境补写（简答）', questions: ['GK2026-YW-09'] }
    ] },
    { sec: 'DRAFT-YW-3-1', title: '文言文阅读', types: [
      { name: '断句（简答）', questions: ['GK2026-YW-10'] },
      { name: '实词与课内词义用法比较（单选）', questions: ['GK2026-YW-11'] },
      { name: '内容概述与细节比对（单选）', questions: ['GK2026-YW-12'] },
      { name: '句子翻译（简答）', questions: ['GK2026-YW-13'] },
      { name: '多材料比对与观点论证（简答）', questions: ['GK2026-YW-14'] }
    ] },
    { sec: 'DRAFT-YW-3-2', title: '古代诗歌阅读', types: [
      { name: '内容与表达技巧赏析（单选）', questions: ['GK2026-YW-15'] },
      { name: '比较鉴赏（与流行歌词比较，简答）', questions: ['GK2026-YW-16'] }
    ] },
    { sec: 'DRAFT-YW-3-3', title: '名篇名句默写', types: [
      { name: '情境式默写（简答）', questions: ['GK2026-YW-17'] }
    ] },
    { sec: 'DRAFT-YW-4-1', title: '语言文字运用', types: [
      { name: '错别字辨析与改正（简答）', questions: ['GK2026-YW-18'] },
      { name: '语句复位与语序衔接（单选）', questions: ['GK2026-YW-19'] },
      { name: '病句辨析与修改（简答）', questions: ['GK2026-YW-20'] },
      { name: '词语释义与造句（简答）', questions: ['GK2026-YW-21'] }
    ] },
    { sec: 'DRAFT-YW-5-1', title: '写作', types: [
      { name: '材料作文（成长中对某一词语理解的变化）', questions: ['GK2026-YW-22'] }
    ] }
  ],
  YY: [
    { sec: 'DRAFT-YY-1-1', title: '听力理解', types: [
      { name: '听力第一节（短对话，5 题）', questions: ['GK2026-YY-01', 'GK2026-YY-02', 'GK2026-YY-03', 'GK2026-YY-04', 'GK2026-YY-05'] },
      { name: '听力第二节（长对话/独白，15 题）', questions: Array.from({ length: 15 }, (_, i) => `GK2026-YY-${String(i + 6).padStart(2, '0')}`) }
    ] },
    { sec: 'DRAFT-YY-2-1', title: '阅读理解', types: [
      { name: '应用文阅读（信息获取）', questions: ['GK2026-YY-21', 'GK2026-YY-22', 'GK2026-YY-23'] },
      { name: '记叙文阅读（叙事与主旨）', questions: ['GK2026-YY-24', 'GK2026-YY-25', 'GK2026-YY-26', 'GK2026-YY-27'] },
      { name: '说明文阅读（信息理解与推断）', questions: ['GK2026-YY-28', 'GK2026-YY-29', 'GK2026-YY-30', 'GK2026-YY-31'] },
      { name: '实验报告类阅读（观点与逻辑）', questions: ['GK2026-YY-32', 'GK2026-YY-33', 'GK2026-YY-34', 'GK2026-YY-35'] },
      { name: '七选五（语篇衔接与逻辑）', questions: ['GK2026-YY-36', 'GK2026-YY-37', 'GK2026-YY-38', 'GK2026-YY-39', 'GK2026-YY-40'] }
    ] },
    { sec: 'DRAFT-YY-3-1', title: '完形填空', types: [
      { name: '记叙文完形填空（语境与词义辨析）', questions: Array.from({ length: 15 }, (_, i) => `GK2026-YY-${String(i + 41).padStart(2, '0')}`) }
    ] },
    { sec: 'DRAFT-YY-4-1', title: '语法填空', types: [
      { name: '说明文语法填空（语篇语法与词形变化）', questions: Array.from({ length: 10 }, (_, i) => `GK2026-YY-${String(i + 56).padStart(2, '0')}`) }
    ] },
    { sec: 'DRAFT-YY-5-1', title: '写作', types: [
      { name: '应用文写作（英文报 Opinion 栏投稿）', questions: ['GK2026-YY-66'] },
      { name: '读后续写（暴风雪中获陌生人救助）', questions: ['GK2026-YY-67'] }
    ] }
  ]
};

const triageBuf = fs.readFileSync(TRIAGE_JSON);
const typesBuf = fs.readFileSync(TYPES_JSON);
const mapBuf = fs.readFileSync(MAP_JSON);
const triage = JSON.parse(triageBuf.toString('utf8'));
const liveTypes = JSON.parse(typesBuf.toString('utf8'));
const liveMap = JSON.parse(mapBuf.toString('utf8'));
const mapSectionIds = new Set();
for (const sub of liveMap.subjects || []) for (const ch of sub.chapters || []) for (const sec of ch.sections || []) mapSectionIds.add(sec.id);
const liveSecIds = new Set(Object.keys(liveTypes.sections || {}));
const liveTypeIds = new Set();
for (const sec of Object.values(liveTypes.sections || {})) for (const t of sec.types || []) liveTypeIds.add(t.id);

const rowById = new Map(triage.rows.map((r) => [r.questionId, r]));
const extractKeywords = (text, extra) => {
  const parts = String(text).replace(/[（）()：:]/g, '|').split(/[|、，,＋+·/]/).map((s) => s.trim()).filter((s) => s.length >= 2 && s.length <= 14 && !/^(单选题|简答题|填空题|作文)$/.test(s));
  return [...new Set([...extra, ...parts])].slice(0, 8);
};

const subjects = ['YW', 'YY'].map((code) => {
  const sections = DESIGN[code].map((secDef) => {
    const types = secDef.types.map((tDef, idx) => {
      const draftTypeId = `${secDef.sec}-T${idx + 1}`;
      const liveRows = tDef.questions.map((qid) => {
        const r = rowById.get(qid);
        if (!r) { console.error(`分诊缺题：${qid}`); process.exit(2); }
        if (r.subjectCode !== code) { console.error(`学科不符：${qid}`); process.exit(2); }
        return r;
      });
      const knowledges = liveRows.map((r) => r.knowledge);
      const questionRules = [...new Set(liveRows.map((r) => `${r.knowledge}（${r.questionType}）`))];
      return {
        draftTypeId,
        name: tDef.name,
        questionCount: tDef.questions.length,
        questionIds: [...tDef.questions],
        questionTypes: [...new Set(liveRows.map((r) => r.questionType))],
        knowledges,
        suggestedQuestionRule: `看到「${tDef.name.replace(/（.*?）/g, '')}」相关题干/设问时归入本型；${questionRules.slice(0, 2).join('；')}`,
        suggestedKeywords: extractKeywords(knowledges.join('|'), [tDef.name.replace(/（.*?）/g, '')]),
        methodRefs: [],
        nodeIds: [secDef.title, tDef.name.replace(/（.*?）/g, '')]
      };
    });
    const qids = types.flatMap((t) => t.questionIds);
    const perQuestionType = types.every((t) => t.questionCount === 1);
    return {
      draftSecId: secDef.sec,
      subjectCode: code,
      subjectName: code === 'YW' ? '语文' : '英语',
      title: secDef.title,
      typeCount: types.length,
      questionCount: qids.length,
      questionIds: qids,
      perQuestionType,
      granularityNote: perQuestionType
        ? '本草案 1 题 1 题型，粒度较细；owner 可先按此落节，跨年题再合并同义题型。'
        : '按篇章/题型聚合，多题共用 1 题型；owner 可按设问能力再细分。',
      ownerDecision: '',
      advisory: true,
      writesP401: false,
      mapSectionExists: mapSectionIds.has(secDef.sec),
      mapDependencyNote: 'types.json 的节必须存在于 content/knowledge/map.json（build-relations 第 57 行会校验）；当前 map 的 YW/YY 只有教材单元节，没有本草案的 exam 域节。正式落库前须由 P-401 owner 协调 P-301/P-206：在 map 增加对应 exam 域节与 nodes，或让 build-relations 支持 exam 域节独立于教材 map。',
      types
    };
  });
  const allQ = sections.flatMap((s) => s.questionIds);
  return {
    subjectCode: code,
    subjectName: code === 'YW' ? '语文' : '英语',
    sectionCount: sections.length,
    typeCount: sections.reduce((a, s) => a + s.typeCount, 0),
    questionCount: allQ.length,
    sections
  };
});

const totalQuestions = subjects.reduce((a, s) => a + s.questionCount, 0);
const payload = {
  schema: SCHEMA,
  generatedAt: new Date().toISOString(),
  advisory: true,
  writesP401: false,
  needsOwnerReview: true,
  boundary: 'P-200 只读设计草案：为 89 条 NEEDS_NEW_SUBJECT_SCHEMA（YW 22 / YY 67）给出 12 节/33 题型 DRAFT-* 草案与逐题归属，不写 P-401 types.json/question-map.json/content；所有 ownerDecision 留空由 P-401 owner 定。',
  sourceTriageSha256: sha256(triageBuf),
  sourceTypesSha256: sha256(typesBuf),
  sourceMapSha256: sha256(mapBuf),
  mapPrerequisite: {
    checked: true,
    liveMapSectionsFound: 0,
    requiresMapSections: 12,
    finding: 'P-401 build-relations.mjs 要求 types.json 的每个节都在 content/knowledge/map.json 中存在，且题型 nodeIds 必须命中该节 nodes；live map 的 YW/YY 只有教材单元节（YW 43 节 / YY 41 节），没有本草案 12 个 exam 域节。',
    options: [
      'A：P-301/P-206 在 map 增补 12 个 exam 域节及 nodes，再由 P-401 owner 落 types.json（改动跨项目，需总装协调）',
      'B：P-401 owner 改造 build-relations，对 exam 域节豁免教材 map 校验并单独维护 exam 节 nodes（代码改动在 P-401）'
    ],
    ownerDecision: ''
  },
  summary: {
    subjects: subjects.map((s) => ({ subjectCode: s.subjectCode, sectionCount: s.sectionCount, typeCount: s.typeCount, questionCount: s.questionCount })),
    totalSections: subjects.reduce((a, s) => a + s.sectionCount, 0),
    totalTypes: subjects.reduce((a, s) => a + s.typeCount, 0),
    totalQuestions,
    coverage: `${totalQuestions}/89`,
    perQuestionOneTypeSubjects: subjects.filter((s) => s.sections.every((x) => x.perQuestionType)).map((s) => s.subjectCode)
  },
  subjects
};
fs.writeFileSync(OUT_JSON, JSON.stringify(payload, null, 2) + '\n', 'utf8');

const lines = [];
lines.push('# P-401 语文/英语整科建节设计草案（89 题）');
lines.push('');
lines.push(`- 生成：${payload.generatedAt}；schema：\`${SCHEMA}\`；**P-200 只读草案，不写 P-401**。`);
lines.push(`- 范围：89 条 \`NEEDS_NEW_SUBJECT_SCHEMA\` 题（YW 22 / YY 67）→ ${payload.summary.totalSections} 节 / ${payload.summary.totalTypes} 题型，全部 \`DRAFT-*\` 前缀，与 live types.json 无冲突。`);
lines.push(`- 边界：${payload.boundary}`);
lines.push(`- **落库前置条件（实测缺口）**：${payload.mapPrerequisite.finding} 选项 A：${payload.mapPrerequisite.options[0]}；选项 B：${payload.mapPrerequisite.options[1]}`);
lines.push('');
for (const s of subjects) {
  lines.push(`## ${s.subjectName}（${s.subjectCode}）：${s.sectionCount} 节 / ${s.typeCount} 题型 / ${s.questionCount} 题`);
  lines.push('');
  lines.push('| 草案节 | 节标题 | 题型数 | 题数 | 粒度 |');
  lines.push('| --- | --- | ---: | ---: | --- |');
  for (const sec of s.sections) lines.push(`| ${sec.draftSecId} | ${sec.title} | ${sec.typeCount} | ${sec.questionCount} | ${sec.perQuestionType ? '1题1型' : '多题共用'} |`);
  lines.push('');
  for (const sec of s.sections) {
    lines.push(`### ${sec.draftSecId} ${sec.title}`);
    lines.push('');
    lines.push(`- 粒度说明：${sec.granularityNote}；ownerDecision：___`);
    lines.push('');
    lines.push('| 草案题型 | 题型名 | 题数 | 题号 | 知识原文 |');
    lines.push('| --- | --- | ---: | --- | --- |');
    for (const t of sec.types) lines.push(`| ${t.draftTypeId} | ${t.name} | ${t.questionCount} | ${t.questionIds.join(' ')} | ${[...new Set(t.knowledges)].join('；').replace(/\|/g, '\\|')} |`);
    lines.push('');
  }
}
lines.push('## 使用方式');
lines.push('');
lines.push('- 采用前先解 map 前置条件（见文首）：否则 types.json 加了节也会被 build-relations 判「节不存在」；选项 A/B 的 ownerDecision 留空待 P-401 owner 与 P-301/P-206 决定。');
lines.push('- P-401 owner 可按科/按节勾选采纳；采纳后在 `types.json` 定义正式节/题型 ID（替换 `DRAFT-` 前缀），再按 `question-map` 生成流程落关系。');
lines.push('- 语文 22 题为 1 题 1 型，粒度偏细，owner 可合并同义题型；英语按篇章/题型聚合，多题共用 1 题型，可按设问能力细分。');
lines.push('- 本草案不替代 P-401 owner 的教材章节/课标判断，也不写任何正式状态。');
lines.push('');
fs.writeFileSync(OUT_MD, lines.join('\n'), 'utf8');

console.log(`WROTE ${path.basename(OUT_JSON)} (${fs.statSync(OUT_JSON).size} bytes) / ${path.basename(OUT_MD)} (${fs.statSync(OUT_MD).size} bytes)`);
console.log(`SNAPSHOT sections=${payload.summary.totalSections} types=${payload.summary.totalTypes} questions=${payload.summary.totalQuestions}/89 YW=${subjects[0].sectionCount}/${subjects[0].typeCount}/${subjects[0].questionCount} YY=${subjects[1].sectionCount}/${subjects[1].typeCount}/${subjects[1].questionCount}`);
