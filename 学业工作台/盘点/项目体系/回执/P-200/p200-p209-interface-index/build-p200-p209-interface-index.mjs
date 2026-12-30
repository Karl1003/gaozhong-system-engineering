import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../../../../../..');
const OUT_JSON = path.join(__dirname, '20261230-P200-P209接口协作索引.json');
const OUT_MD = path.join(__dirname, '20261230-P200-P209接口协作索引.md');
const sha256 = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');

const state = (id) => {
  const j = JSON.parse(fs.readFileSync(path.join(ROOT, `学业工作台/盘点/项目体系/状态/${id}.json`), 'utf8'));
  return { status: j.status, updatedAt: j.updatedAt, updatedBy: j.updatedBy, lastReceipt: j.lastReceipt || null };
};

const defs = [
  {
    owner: 'P-201',
    name: '今日单一调度源 · todayPlan 契约 v0.4',
    role: '今日计划同源读取契约（空窗日 emptyState 已定义）',
    interfaceObjects: ['todayPlan（顶层 emptyState/items/deferred/source 等）', 'check-today-plan.mjs 校验器（v0.4）'],
    consumerTip: '若 P-209 需要展示今日应试任务或与今日计划合流，按 v0.4 合法 todayPlan 形状读取；不得绕开 todayPlan 自算第二份今日任务',
    notYet: ['应用层接线不在本索引范围；真实应用消费仍需主线单写者落地'],
    verification: { command: 'node 学业工作台/盘点/项目体系/回执/P-201/check-today-plan.mjs', observed: 'exit 0 PASS（v0.1 示例、phasePack 示例、全顺延日、空窗日、4 项反向对照均如期）' },
    files: [
      '学业工作台/盘点/项目体系/回执/P-201/todayPlan-contract-v0.4.md',
      '学业工作台/盘点/项目体系/回执/P-201/todayPlan-contract-v0.3.md',
      '学业工作台/盘点/项目体系/回执/P-201/todayPlan.example.json',
      '学业工作台/盘点/项目体系/回执/P-201/接口字段表.md',
      '学业工作台/盘点/项目体系/回执/P-201/check-today-plan.mjs',
      '学业工作台/盘点/项目体系/状态/P-201.json',
    ],
    stateId: 'P-201',
  },
  {
    owner: 'P-204',
    name: '回炉与次日变化 · 回炉队列/次日计划候选接口',
    role: 'dueQueue → todayPlan 候选映射与回炉规则（候选层，未合入）',
    interfaceObjects: ['deriveDueQueue() / proposeNextDayPlan()（relearn-path.mjs 候选）', 'R1/R2/R4 到 todayPlan.items[].reasonCode 的映射说明'],
    consumerTip: 'P-209 若涉及错题回炉展示，只可引用候选接口字段语义；真实次日证据与合入归 P-401/主线，不得把候选当已上线',
    notYet: ['真实次日证据未取到', '未合入 P-401/主线', '状态为待命，按 2026-12-30 父级验收归档口径不再排活'],
    verification: { command: 'node 学业工作台/盘点/项目体系/回执/P-204/check-relearn-path.mjs', observed: '本轮未重跑；以 P-204 第五棒回执与父级验收结论为据（候选层通过，运行态/真实次日缺口未闭）' },
    files: [
      '学业工作台/盘点/项目体系/回执/P-204/todayPlan-回炉接口对接.md',
      '学业工作台/盘点/项目体系/回执/P-204/relearn-path.mjs',
      '学业工作台/盘点/项目体系/回执/P-204/check-p204-todayplan-v02.mjs',
      '学业工作台/盘点/项目体系/回执/P-204/check-nextday-ready.mjs',
      '学业工作台/盘点/项目体系/回执/P-204/20261229-第五棒-合入交接与v02联调-回执.md',
      '学业工作台/盘点/项目体系/状态/P-204.json',
    ],
    stateId: 'P-204',
  },
  {
    owner: 'P-206',
    name: '考法结构化 · exam-structured v0.2 回填后（825 条）',
    role: '按知识板块组织的考法卡旁挂数据与 E04/E05 原型',
    interfaceObjects: ['content/knowledge/exam-structured/{meta,schema.v0.2,YW,SX,YY,WL,HX,SW,unassigned}.json', 'cardId 级考法卡；无 questionId/sectionId/questionRef 题级挂接', 'E04 渲染原型（render-exam-method.js + check-e04-e05.mjs）'],
    consumerTip: 'P-209 若消费考法卡，只可按知识板块 cardId 粒度读取；六节样例题直接命中 0/6，题级映射需 P-206/P-300 另建，不能把 825 条说成题级考法已挂',
    notYet: ['题级映射 0/6（全部为 proposed 候选）', '应用消费链/P-401 接入未落地'],
    verification: { command: 'node 学业工作台/盘点/项目体系/回执/P-206/check-exam-structured.mjs', observed: 'exit 0；825/825 文本块=40293 最大块=118 超阈值=0 缺失占位=218；schema/meta 哈希匹配' },
    files: [
      '学业工作台/content/knowledge/exam-structured/meta.json',
      '学业工作台/content/knowledge/exam-structured/schema.v0.2.json',
      '学业工作台/盘点/项目体系/回执/P-206/README-迁移与回滚.md',
      '学业工作台/盘点/项目体系/回执/P-206/check-exam-structured.mjs',
      '学业工作台/盘点/项目体系/回执/P-206/e04/render-exam-method.js',
      '学业工作台/盘点/项目体系/回执/P-206/e04/check-e04-e05.mjs',
      '学业工作台/盘点/项目体系/状态/P-206.json',
    ],
    stateId: 'P-206',
  },
  {
    owner: 'P-208',
    name: '阶段包与学习运营 · stage-pack v0.1',
    role: '阶段包唯一读取接口与字段规范（window/scope/budget/passLine/weekPlan/tripwires）',
    interfaceObjects: ['getStagePack(packId, today) → normalizedPack（约定读取接口）', 'stage-pack.schema.v0.1.json / stage-pack.example.v0.1.json / check-stage-pack-v01.mjs'],
    consumerTip: 'P-209 若读取阶段窗口或范围只读阶段包 scope/window；不得各自散落考试日或复制第二份阶段配置',
    notYet: ['应用层迁移与真实调用归主线；P-208 五科今日链补丁采用 PENDING 0/2 另见 P-200 派工单'],
    verification: { command: 'node 学业工作台/盘点/项目体系/回执/P-208/check-stage-pack-v01.mjs', observed: 'exit 0 PASS：slice=SX-4-4，units=2，nextUnit=SX-4-5，v0 旧例兼容' },
    files: [
      '学业工作台/盘点/项目体系/回执/P-208/stage-pack.schema.v0.1.json',
      '学业工作台/盘点/项目体系/回执/P-208/stage-pack.example.v0.1.json',
      '学业工作台/盘点/项目体系/回执/P-208/check-stage-pack-v01.mjs',
      '学业工作台/盘点/项目体系/回执/P-208/接口字段表.md',
      '学业工作台/盘点/项目体系/回执/P-208/20261229-P208契约v0.1-更新回执.md',
      '学业工作台/盘点/项目体系/状态/P-208.json',
    ],
    stateId: 'P-208',
  },
];

const entries = defs.map((d) => {
  const files = d.files.map((rel) => {
    const abs = path.join(ROOT, rel);
    const exists = fs.existsSync(abs);
    return { path: rel, exists, bytes: exists ? fs.statSync(abs).size : null, sha256: exists ? sha256(abs) : null };
  });
  return { ...d, stateSnapshot: state(d.stateId), files };
});

const out = {
  schema: 'shouzhong/p200-p209-interface-index/v1',
  generatedAt: '2026-12-30T19:56:00+08:00',
  title: 'P-200 → P-209（独立应试专项）接口协作只读索引',
  ownershipNotice: '总装插记 2026-12-30 19:40：P-209 已改由独立按需专项对话「应试专项」统筹。本索引只做 P-208/P-201/P-204/P-206 对 P-209 的接口协作登记，不做 P-209 验收、不写 P-209 文件，也不代表 P-200 继续承接 P-209 施工。',
  boundary: [
    '只读索引：不修改 P-201/P-204/P-206/P-208/P-209 状态与回执、不修改 content/应用/法/D 盘。',
    '文件哈希为 2026-12-30 19:56 快照；后续 owner 若更新契约，应以 owner 状态与最新回执为准并重跑本索引 build。',
    '历史入口 `回执/P-200/20261229-第二十二次接力-P209交接清单与P206825预演.md` 仅作历史参考；P-209 当前施工与验收归应试专项。',
  ],
  entries,
  summary: {
    owners: entries.map((e) => e.owner),
    filesTotal: entries.reduce((n, e) => n + e.files.length, 0),
    filesMissing: entries.flatMap((e) => e.files.filter((f) => !f.exists).map((f) => f.path)),
  },
};
fs.writeFileSync(OUT_JSON, `${JSON.stringify(out, null, 2)}\n`, 'utf8');

const md = [];
md.push('# P-200 → P-209（独立应试专项）接口协作只读索引');
md.push('');
md.push(`- 生成：${out.generatedAt}`);
md.push(`- 口径：${out.ownershipNotice}`);
md.push('- 边界：只读索引；不改 P-201/P-204/P-206/P-208/P-209 状态，不改 content/应用。哈希为 19:56 快照。');
md.push('');
md.push('## 一览');
md.push('');
md.push('| owner | 接口 | 契约/数据版本 | owner 当前状态 | 可给 P-209 用什么 | 未通/限制 |');
md.push('| --- | --- | --- | --- | --- | --- |');
for (const e of entries) {
  md.push(`| ${e.owner} | ${e.name} | ${e.role} | ${e.stateSnapshot.status}（updatedAt ${e.stateSnapshot.updatedAt}） | ${e.consumerTip} | ${e.notYet.join('；')} |`);
}
md.push('');
for (const e of entries) {
  md.push(`## ${e.owner} · ${e.name}`);
  md.push('');
  md.push(`- 角色：${e.role}`);
  md.push(`- 接口对象：${e.interfaceObjects.join('；')}`);
  md.push(`- 给 P-209 的使用口径：${e.consumerTip}`);
  md.push(`- 未通/限制：${e.notYet.join('；')}`);
  md.push(`- 校验命令：\`${e.verification.command}\`（实跑：${e.verification.observed}）`);
  md.push(`- owner 状态快照：status=${e.stateSnapshot.status}；updatedAt=${e.stateSnapshot.updatedAt}；lastReceipt=${e.stateSnapshot.lastReceipt}`);
  md.push('');
  md.push('| 文件 | 字节 | SHA-256 |');
  md.push('| --- | ---: | --- |');
  for (const f of e.files) md.push(`| \`${f.path}\` | ${f.bytes ?? '缺失'} | \`${f.sha256 ?? '—'}\` |`);
  md.push('');
}
md.push('## 历史参考（不具现行 P-209 调度效力）');
md.push('');
md.push('- `学业工作台/盘点/项目体系/回执/P-200/20261229-第二十二次接力-P209交接清单与P206825预演.md`：旧 P-209→P-300 合入交接清单与 P-206 825 预演记录；P-209 已归应试专项，使用前先核对其回执是否仍适用。');
md.push('- `学业工作台/盘点/项目体系/回执/P-200/20261230-P210六科只读对账补记-回填后接口单.md`：六科接口与 owner 归口；与 P-209 无直接施工关系。');
md.push('');
fs.writeFileSync(OUT_MD, `${md.join('\n')}\n`, 'utf8');
console.log(`WROTE ${path.relative(ROOT, OUT_JSON)} owners=${entries.length} files=${out.summary.filesTotal} missing=${out.summary.filesMissing.length}`);
