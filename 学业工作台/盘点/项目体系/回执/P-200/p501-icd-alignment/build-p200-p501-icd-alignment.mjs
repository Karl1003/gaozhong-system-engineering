import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
export const SCHEMA = 'shouzhong/p200/p501-icd-alignment/v0.1';
const OUT_JSON = '20261230-P200-P501接口总表对齐.json';
const OUT_MD = '20261230-P200-P501接口总表对齐.md';
const P501_MD = '回执/P-501/20261230-P501-架构总图与接口总表-v0.3.md';
const MATRIX_JSON = '回执/P-200/topic-interop-matrix/20261230-P200专题数据信息能力互通矩阵.json';
const CONSOLE_JSON = '回执/P-200/topic-interop-console/20261230-P200专题互通能力查询台.json';
const rel = (p) => path.join(root, p);
const readText = (p) => fs.readFileSync(rel(p), 'utf8');
const readJson = (p) => JSON.parse(readText(p));
const metaOf = (p) => ({ path: p, exists: fs.existsSync(rel(p)), bytes: fs.existsSync(rel(p)) ? fs.statSync(rel(p)).size : 0, sha256: fs.existsSync(rel(p)) ? crypto.createHash('sha256').update(fs.readFileSync(rel(p))).digest('hex') : null });
const cstNow = () => new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 19) + '+08:00';

const p501Text = readText(P501_MD);
const matrix = readJson(MATRIX_JSON);
const consolePkg = readJson(CONSOLE_JSON);

const icdRows = p501Text.split(/\r?\n/).filter((line) => /^\|\s*ICD-\d+\s*\|/.test(line)).map((line) => {
  const cols = line.split('|').slice(1, -1).map((x) => x.trim());
  const [id, titleCell, io, ownership, acceptance, evidenceStatus] = cols;
  const title = titleCell.replace(/`/g, '').replace(/\s+/g, ' ').trim();
  const consumersMatch = ownership.match(/消费\s*(.+)$/);
  const consumers = consumersMatch ? consumersMatch[1].split(/[、，,]/).map((x) => x.trim()).filter(Boolean) : [];
  return { id, title, io, ownership, consumers, acceptance, evidenceStatus };
});

const routeMap = {
  R01: { primaryIcds: ['ICD-02'], coverage: 'covered', rationale: 'ICD-02 todayPlan 主责 P-201，消费方明列 P-204', proposedIcd: null, amendment: null },
  R02: { primaryIcds: ['ICD-02'], coverage: 'partial', rationale: 'ICD-02 只登记 todayPlan 正向输出；P-204 的 relearnTask/回炉结果反向投影无独立行，due=today 与本地 dueDate 边界未入表', proposedIcd: 'ICD-P2', amendment: null },
  R03: { primaryIcds: ['ICD-01'], coverage: 'covered', rationale: 'ICD-01 stage-pack 主责 P-208，消费方明列 P-201、P-204', proposedIcd: null, amendment: null },
  R04: { primaryIcds: ['ICD-03'], coverage: 'partial', rationale: 'ICD-03 名称与能力对应，但消费方未列 P-210', proposedIcd: null, amendment: 'ICD-03 消费方增列 P-210（六科首学节 52 条）' },
  R05: { primaryIcds: ['ICD-03'], coverage: 'covered', rationale: 'ICD-03 消费方明列 P-302', proposedIcd: null, amendment: null },
  R06: { primaryIcds: ['ICD-04'], coverage: 'partial', rationale: 'ICD-04 只覆盖 ExamMethodRenderer 渲染；P-300/P-401 消费未列，825 条旁挂数据的交付口径未单列', proposedIcd: null, amendment: 'ICD-04 消费方增列 P-300、P-401（数据旁挂交付另列口径）' },
  R07: { primaryIcds: [], coverage: 'missing', rationale: 'P-206 examId → P-210 六节题卡映射（12 条全 proposed、确认 0/6）无 ICD 行', proposedIcd: 'ICD-P3', amendment: null },
  R08: { primaryIcds: [], coverage: 'missing', rationale: 'P-203 客观题证据信封（refs.evidenceMode=auto、value.self=false、R2_RELEARN）无 ICD 行', proposedIcd: 'ICD-P1', amendment: null },
  R09: { primaryIcds: [], coverage: 'missing', rationale: 'P-204 回炉结果 → P-210 真实次日证据续接无 ICD 行', proposedIcd: 'ICD-P2', amendment: null },
  R10: { primaryIcds: ['ICD-02'], coverage: 'partial', rationale: 'ICD-02 名称与能力对应，但消费方未列 P-210；六科今日链采用仍 0/6', proposedIcd: null, amendment: 'ICD-02 消费方增列 P-210（六科今日链采用后再升状态）' },
  R11: { primaryIcds: ['ICD-01'], coverage: 'partial', rationale: 'ICD-01 名称与能力对应，但消费方未列 P-210；六科阶段包采用仍待落', proposedIcd: null, amendment: 'ICD-01 消费方增列 P-210（六科阶段包 scope/weekPlan）' },
  R12: { primaryIcds: [], coverage: 'missing', rationale: 'P-200 ↔ P-209 只读协作与适配器投影（25 文件索引、adaptAttemptToP203、projectP209ReviewTask）无 ICD 行；ICD-06 只登记 P-209 本地存储与备份', proposedIcd: 'ICD-P4', amendment: null },
  R13: { primaryIcds: [], coverage: 'missing', rationale: 'P-203 active 客观题证据入口 → P-210 无 ICD 行；证据信封未登记且 P-210 未列为消费方', proposedIcd: 'ICD-P1', amendment: null }
};

const routes = matrix.routes.map((r) => {
  const m = routeMap[r.id] || {};
  return {
    id: r.id,
    from: r.from,
    to: r.to,
    capability: r.capability,
    matrixStage: r.stage,
    matrixEndToEndReady: r.endToEndReady,
    primaryIcds: m.primaryIcds || [],
    coverage: m.coverage || 'missing',
    proposedIcd: m.proposedIcd || null,
    amendment: m.amendment || null,
    rationale: m.rationale || ''
  };
});

const proposals = [
  {
    id: 'ICD-P1',
    title: '客观题证据信封（P-203 产出 → P-204/P-210 消费）',
    proposedOwner: 'P-203 主责；P-204、P-210 消费',
    coversRoutes: ['R08', 'R13'],
    contractShape: 'quiz_attempt 信封 {id, ts, sessionId, kind, refs{subject, questionId, evidenceMode:auto}, value{self:false, correct, result, mode}}；错题映射 R2_RELEARN，回炉通过后回写状态',
    hardRules: ['只接 evidenceMode=auto；self 不得计掌握', 'questionId 必须由 P-401 提供 subject/secId/typeId/unitId/level 关系；缺关系 E_QUESTION_RELATION', '自评主观题留本地 localOnly，不进 P-203 auto', '顶层 evidenceMode 拒收，只放 refs.evidenceMode'],
    evidence: ['回执/P-200/p209-interface-adapter/adapter-p209-interface.mjs', '回执/P-203/evidence-interface-suggestion.md', '回执/P-200/p209-patch-review/20261230-P200-P209最小补丁包接入审查.json'],
    status: 'proposed（只读提案，未入 P-501 ICD 总表）'
  },
  {
    id: 'ICD-P2',
    title: '回炉任务与次日证据（P-204 → P-201/P-210）',
    proposedOwner: 'P-204 主责；P-201、P-210 消费',
    coversRoutes: ['R02', 'R09'],
    contractShape: 'relearnTask {taskId:<unitId>-relearn, unitId, title, minutes, questionIds, reasonCode:R2_RELEARN, source:relearn} → P-201 todayPlan item {reasonCode:R2, source:dueQueue} → P-210 次日学情视图',
    hardRules: ['P-204 due 取任务出现当天 context.today；P-209 本地 dueDate=2026-12-31 只留 localOnly', 'P-204 与 P-201 不接收 p209-v8-exam/status/passedAt/nextDue 写入', '真实次日 evidence 未取到前保持 NOT_READY，不用模拟结果充数'],
    evidence: ['回执/P-200/p209-interface-adapter/adapter-p209-interface.mjs', '回执/P-200/p210-release-board/20261230-P210六科首学放行板.json'],
    status: 'proposed（只读提案，未入 P-501 ICD 总表）'
  },
  {
    id: 'ICD-P3',
    title: '题卡映射提案/确认（P-206 ↔ P-210 六节首学）',
    proposedOwner: 'P-206 / P-300 复核；P-210 消费',
    coversRoutes: ['R07'],
    contractShape: 'mapping {examId, cardId, confidence, status:proposed|confirmed, evidence}；当前 6 节 12 候选全 proposed、直接命中 0',
    hardRules: ['候选不得写成已确认', '禁止用 283 方法名或 819 卡名做子串自动填充', 'P-206 825 条知识考法卡不等于 P-209 163 题真题覆盖'],
    evidence: ['回执/P-200/question-card-proposal/20261230-P210题卡映射表-契约提案.json', '回执/P-200/p210-release-board/20261230-P210六科首学放行板.json'],
    status: 'proposed（只读提案，未入 P-501 ICD 总表）'
  },
  {
    id: 'ICD-P4',
    title: 'P-200 ↔ P-209 应试接口投影（只读协作 + 参考适配器）',
    proposedOwner: 'P-200 提供只读索引与参考适配器；P-209 独立应试专项消费；P-501 登记口径',
    coversRoutes: ['R12'],
    contractShape: '入口索引 25 文件 / 4 owner；参考适配器 shouzhong/p200/p209-adapter-reference/v0.1：adaptAttemptToP203 + projectP209ReviewTask；v2-split 最小补丁包仅设计稿',
    hardRules: ['P-200 不给 P-209 验收、不写 P-209 文件；正式合入/采用走总装或专项决定', 'v2-split 设计稿 8 条 required-fix 未闭合前不得声称可合入', 'P-209 v7/v8 隔离样板未并入正式 v2-split/应用/content'],
    evidence: ['回执/P-200/p209-patch-review/20261230-P200-P209最小补丁包接入审查.json', '回执/P-200/topic-interop-console/20261230-P200专题互通能力查询台.json', '回执/P-200/p209-interface-adapter/下一站-P209对接条.md'],
    status: 'proposed（只读提案，未入 P-501 ICD 总表）'
  }
];

const amendments = [
  { icd: 'ICD-01', change: '消费方增列 P-210（六科阶段包 scope/weekPlan）', routes: ['R11'] },
  { icd: 'ICD-02', change: '消费方增列 P-210（六科今日链 todayPlan）', routes: ['R10'] },
  { icd: 'ICD-03', change: '消费方增列 P-210（六科首学节 52 条深链）', routes: ['R04'] },
  { icd: 'ICD-04', change: '消费方增列 P-300、P-401（825 条考法渲染消费；数据旁挂另列）', routes: ['R06'] }
];

const icdNotes = [
  { icd: 'ICD-04', note: 'P-501 v0.3 状态写「e04 候选已落盘，待验收/合入」；P-206 状态已为已完成（2026-12-30），content/knowledge/exam-structured 已落 825 条。旁证 21:26 P-206 check-exam-structured live 59/60（源哈希 44 文件不一致），P-206 侧需自行修；本对齐不改 P-206。' },
  { icd: 'ICD-06', note: '只登记 P-209 本地存储/备份 v5.1 口径；P-209 独立后新增 v7 五步方法教练（29 断言）、v8 整卷（36 断言）均为隔离样板，未并入正式 v2-split，ICD-06 未覆盖这些新契约，需在 ICD-P4 或新版本另列。' },
  { icd: 'ICD-07', note: 'P-501 v0.3 自报 relay-dispatch --check PASS；P-209 21:22 回执自报 relay-dispatch --check 被外部 P-316-E09 阻塞（未代改），本次对齐只读引用，不裁定。' }
];

const summary = {
  icdTotal: icdRows.length,
  routesTotal: routes.length,
  covered: routes.filter((r) => r.coverage === 'covered').length,
  partial: routes.filter((r) => r.coverage === 'partial').length,
  missing: routes.filter((r) => r.coverage === 'missing').length,
  proposals: proposals.length,
  amendments: amendments.length,
  routesReady: routes.filter((r) => r.matrixEndToEndReady).length,
  coverageStatement: `${routes.filter((r) => r.coverage === 'covered').length}/${routes.length} 条路由在 P-501 ICD v0.3 中完整有行；${routes.filter((r) => r.coverage === 'partial').length} 条部分覆盖；${routes.filter((r) => r.coverage === 'missing').length} 条缺行；端到端 Ready 仍 ${routes.filter((r) => r.matrixEndToEndReady).length}/${routes.length}`
};

const pkg = {
  schema: SCHEMA,
  generatedAt: cstNow(),
  title: '2026-12-30 P-200 专题互通路由 ↔ P-501 ICD 总表对齐（v0.1）',
  boundary: '只读对照：不改 P-501 ICD 总表、不改任何专题正式状态/回执/产品；4 条新 ICD 与 4 条修订只是提案，供 P-501 v0.4 或总装裁决引用',
  p501Version: 'v0.3',
  sources: { p501: metaOf(P501_MD), matrix: metaOf(MATRIX_JSON), consoleV03: metaOf(CONSOLE_JSON) },
  definition: { covered: '已有 ICD 行且主责/消费方覆盖路由方向', partial: '已有 ICD 行但消费方或范围缺项，可用修订补齐', missing: '无对应 ICD 行，需新增提案' },
  summary,
  icds: icdRows.map((i) => ({ id: i.id, title: i.title, consumers: i.consumers, mentionsP210: i.consumers.includes('P-210'), mentionsP209: i.consumers.includes('P-209'), evidenceStatus: i.evidenceStatus })),
  routes,
  proposals,
  amendments,
  icdNotes,
  boundaryWarnings: [
    'P-501 v0.3 是 12:05 静态冻结表，未包含 17:00—21:25 的 P-206 完成、P-209 独立应试专项 v7/v8 与 8 条 required-fix 等变化；引用前看本对齐的 icdNotes 与 sources.sha256。',
    '本对齐不把 P-200 的 13 条路由写进 P-501 正式 ICD 总表；提案是否入表由 P-501/总装决定。',
    'P-209 为独立应试专项，P-200 只做只读协作与参考适配器，不做 P-209 验收，不写 P-209 文件。'
  ]
};

export function buildAlignment() {
  return pkg;
}

export function renderMarkdown(p) {
  const lines = [];
  lines.push('# 2026-12-30 P-200 专题互通路由 ↔ P-501 ICD 总表对齐（v0.1）');
  lines.push('');
  lines.push(`- 生成：${p.generatedAt}（Asia/Shanghai）`);
  lines.push(`- 边界：${p.boundary}`);
  lines.push(`- 源：P-501 ICD 总表 ${p.p501Version}（${p.sources.p501.sha256}）、专题互通矩阵（${p.sources.matrix.sha256}）、查询台 v0.3（${p.sources.consoleV03.sha256}）`);
  lines.push('');
  lines.push('## 0. 结论摘要');
  lines.push('');
  lines.push(`- P-501 ICD v0.3 共 **${p.summary.icdTotal}** 条；P-200 专题互通矩阵 **${p.summary.routesTotal}** 条路由：**完整覆盖 ${p.summary.covered} / 部分覆盖 ${p.summary.partial} / 缺行 ${p.summary.missing}**。`);
  lines.push(`- 提出 **${p.summary.proposals}** 条新 ICD 提案（ICD-P1—ICD-P4）与 **${p.summary.amendments}** 条既有 ICD 消费方修订；全部是只读提案，不改 P-501 总表。`);
  lines.push(`- 端到端 Ready 仍 **${p.summary.routesReady}/${p.summary.routesTotal}**；本对齐只解决「接口总表是否有行」的登记问题，不等于链路已通。`);
  lines.push('');
  lines.push('## 1. 路由 → ICD 对齐表');
  lines.push('');
  lines.push('| 路由 | 从 → 到 | 能力 | 矩阵阶段 | 对应 ICD | 覆盖 | 提案/修订 | 依据 |');
  lines.push('| --- | --- | --- | --- | --- | --- | --- | --- |');
  for (const r of p.routes) lines.push(`| ${r.id} | ${r.from} → ${(r.to || []).join('/')} | ${r.capability} | ${r.matrixStage} | ${r.primaryIcds.join('、') || '—'} | ${r.coverage} | ${[r.proposedIcd, r.amendment].filter(Boolean).join('；') || '—'} | ${r.rationale} |`);
  lines.push('');
  lines.push('## 2. 新 ICD 提案（只读，未入表）');
  lines.push('');
  for (const q of p.proposals) {
    lines.push(`### ${q.id} ${q.title}`);
    lines.push('');
    lines.push(`- 覆盖路由：${q.coversRoutes.join('、')}；主责/消费：${q.proposedOwner}；状态：${q.status}`);
    lines.push(`- 契约形状：${q.contractShape}`);
    lines.push(`- 硬约束：${q.hardRules.join('；')}`);
    lines.push(`- 证据：${q.evidence.map((e) => `\`${e}\``).join('、')}`);
    lines.push('');
  }
  lines.push('## 3. 既有 ICD 修订建议');
  lines.push('');
  lines.push('| ICD | 修订 | 涉及路由 |');
  lines.push('| --- | --- | --- |');
  for (const a of p.amendments) lines.push(`| ${a.icd} | ${a.change} | ${a.routes.join('、')} |`);
  lines.push('');
  lines.push('## 4. 登记口径与偏差提醒');
  lines.push('');
  for (const n of p.icdNotes) lines.push(`- ${n.icd}：${n.note}`);
  for (const w of p.boundaryWarnings) lines.push(`- ${w}`);
  lines.push('');
  lines.push('## 5. P-501 ICD v0.3 现有 14 条（只读摘录）');
  lines.push('');
  lines.push('| ICD | 接口 | 消费方 | 含 P-210 | 含 P-209 |');
  lines.push('| --- | --- | --- | --- | --- |');
  for (const i of p.icds) lines.push(`| ${i.id} | ${i.title} | ${i.consumers.join('、') || '—'} | ${i.mentionsP210 ? '是' : '否'} | ${i.mentionsP209 ? '是' : '否'} |`);
  lines.push('');
  lines.push('## 6. 使用方式');
  lines.push('');
  lines.push('- 本文件是只读对齐快照，不是 P-501 正式 ICD，也不是任何专题的状态/验收。');
  lines.push('- 给 P-501 v0.4 的输入：优先裁决 ICD-P1（P-203 证据信封）、ICD-P2（P-204 回炉/次日）、ICD-P3（题卡映射）、ICD-P4（P-200↔P-209 投影），并把 4 条消费方修订并入既有行。');
  lines.push('');
  return lines.join('\n') + '\n';
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const json = JSON.stringify(pkg, null, 2) + '\n';
  const md = renderMarkdown(pkg);
  fs.writeFileSync(rel(path.join('回执/P-200/p501-icd-alignment', OUT_JSON)), json, 'utf8');
  fs.writeFileSync(rel(path.join('回执/P-200/p501-icd-alignment', OUT_MD)), md, 'utf8');
  console.log(`WROTE ${OUT_JSON} (${Buffer.byteLength(json)} bytes) / ${OUT_MD} (${Buffer.byteLength(md)} bytes)`);
  console.log(`SNAPSHOT icds=${pkg.summary.icdTotal} routes=${pkg.summary.routesTotal} covered=${pkg.summary.covered} partial=${pkg.summary.partial} missing=${pkg.summary.missing} proposals=${pkg.summary.proposals} amendments=${pkg.summary.amendments}`);
}
