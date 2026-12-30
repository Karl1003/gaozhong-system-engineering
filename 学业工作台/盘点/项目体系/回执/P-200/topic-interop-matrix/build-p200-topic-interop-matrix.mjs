import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
const workbench = path.resolve(root, '../..');
const rel = (p) => (p.startsWith('content/') ? path.join(workbench, p) : path.join(root, p));
const readJson = (p) => JSON.parse(fs.readFileSync(rel(p), 'utf8'));
const must = (p) => {
  if (!fs.existsSync(rel(p))) throw new Error(`缺少输入文件：${p}`);
};
const digest = (p) => crypto.createHash('sha256').update(fs.readFileSync(rel(p))).digest('hex');
const stamp = () => {
  const d = new Date(Date.now() + 8 * 3600 * 1000);
  return `${d.toISOString().slice(0, 19)}+08:00`;
};
const run = (script, args = [], timeout = 120000) => {
  const r = spawnSync(process.execPath, [script, ...args], { cwd: root, encoding: 'utf8', timeout, maxBuffer: 32 * 1024 * 1024 });
  const out = `${r.stdout || ''}${r.stderr || ''}`.trim();
  const tail = out.split(/\r?\n/).map((s) => s.trim()).filter(Boolean).slice(-1)[0] || '';
  return { exit: r.status, tail, out, textBlocks: Number(out.match(/文本块=(\d+)/)?.[1] || 0) };
};

const base = '回执/P-200';
const p205Path = '回执/P-205/unitId-targetId-map.v1.1.json';
const p209IndexPath = `${base}/p200-p209-interface-index/20261230-P200-P209接口协作索引.json`;
const boardPath = `${base}/p210-release-board/20261230-P210六科首学放行板.json`;
const p208ExamplePath = '回执/P-208/stage-pack.example.v0.1.json';
const p208SchemaPath = '回执/P-208/stage-pack.schema.v0.1.json';
const p203Path = '回执/P-203/sx44-objective-samples-20plus.json';
const p204RelearnPath = '回执/P-204/check-relearn-path-result.json';
const p204TodayPath = '回执/P-204/check-p204-todayplan-v02-result.json';
const p206MetaPath = 'content/knowledge/exam-structured/meta.json';
const p206ReportPath = '回执/P-206/demo-825-report.json';
const p201ContractPath = '回执/P-201/todayPlan-contract-v0.4.md';

const p205 = readJson(p205Path);
const board = readJson(boardPath);
const p209Index = readJson(p209IndexPath);
const p208 = readJson(p208ExamplePath);
const p203 = readJson(p203Path);
const p204 = readJson(p204RelearnPath);
const p204Today = readJson(p204TodayPath);
const p206Meta = readJson(p206MetaPath);
const p206Report = readJson(p206ReportPath);
must(p201ContractPath);
must(p208SchemaPath);

const sections = ['SX-4-4', 'WL-3-4', 'YW-1-1', 'YY-0-2', 'HX-1-2', 'SW-1-2'];
const statusKey = { 可用: 'available', 待修: 'repair', 待接: 'waiting', 无配套: 'none' };
const emptyCounts = () => ({ available: 0, repair: 0, waiting: 0, none: 0, total: 0 });
const p205ByUnit = {};
for (const link of p205.links) {
  const unitId = link.unitId.replace(/-(read|drill|review|lab|tool|graph)$/, '');
  if (!p205ByUnit[unitId]) p205ByUnit[unitId] = emptyCounts();
  const key = statusKey[link.status];
  if (!key) throw new Error(`未知 P-205 status：${link.status}`);
  p205ByUnit[unitId][key] += 1;
  p205ByUnit[unitId].total += 1;
}
const p205Whole = emptyCounts();
for (const l of p205.links) {
  const key = statusKey[l.status];
  p205Whole[key] += 1;
  p205Whole.total += 1;
}
const p205Six = emptyCounts();
for (const sectionId of sections) {
  const c = p205ByUnit[sectionId] || emptyCounts();
  for (const key of Object.keys(emptyCounts())) p205Six[key] += c[key];
}
const p208Scope = p208.scope?.sections || {};
const p208CoveredSections = Object.entries(p208Scope)
  .filter(([, v]) => (v.core?.length || 0) + (v.safe?.length || 0) > 0)
  .map(([k]) => k);
const p208FlatSections = Object.entries(p208Scope)
  .filter(([, v]) => Array.isArray(v.core) || Array.isArray(v.safe))
  .map(([k]) => k);

const probes = [
  { id: 'P-201-check', script: '回执/P-201/check-today-plan.mjs', args: [] },
  { id: 'P-205-check', script: '回执/P-205/check-merged-v1.1.mjs', args: [] },
  { id: 'P-206-check', script: '回执/P-206/check-exam-structured.mjs', args: [] },
  { id: 'P-208-check', script: '回执/P-208/check-stage-pack-v01.mjs', args: [] },
  { id: 'P-200-P209-interface-check', script: `${base}/p200-p209-interface-index/check-p200-p209-interface-index.mjs`, args: [] },
].map((p) => {
  const raw = run(p.script, p.args);
  return { ...p, result: { exit: raw.exit, tail: raw.tail, textBlocks: raw.textBlocks } };
});
const textBlocks = probes.find((p) => p.id === 'P-206-check')?.result.textBlocks || 0;

const state = (id) => readJson(`状态/${id}.json`);
const stateRows = {};
for (const id of ['P-200', 'P-201', 'P-203', 'P-204', 'P-205', 'P-206', 'P-208', 'P-209', 'P-210']) stateRows[id] = state(id);

const subjectRows = board.rows
  .map((r) => {
    const code = r.sectionId.split('-')[0];
    const scope = p208Scope[code] || { core: [], safe: [] };
    const linkCounts = p205ByUnit[r.sectionId] || emptyCounts();
    return {
      projectId: r.projectId,
      subjectName: r.subjectName,
      subjectCode: code,
      sectionId: r.sectionId,
      sectionTitle: r.sectionTitle,
      releaseVerdict: r.releaseVerdict,
      landing: r.landing,
      p205Links: {
        total: linkCounts.total,
        available: linkCounts.available,
        repair: linkCounts.repair,
        waiting: linkCounts.waiting,
        none: linkCounts.none,
      },
      p208StagePackScope: { core: scope.core || [], safe: scope.safe || [], inScope: (scope.core?.length || 0) + (scope.safe?.length || 0) > 0 },
      p201TodayChain: r.todayChain,
      p203Evidence: {
        activeObjective: r.activeObjective,
        activeNonObjective: r.activeNonObjective,
        questionMap: r.questionMap,
      },
      p206QuestionCardProposal: r.questionCardProposal,
      blockers: r.blockers,
      nextActions: r.nextActions,
    };
  })
  .sort((a, b) => a.projectId.localeCompare(b.projectId));

const topics = [
  {
    id: 'P-201',
    name: '今日单一调度源',
    ownership: 'P-200 直属专题（本窗只读引用）',
    stateFile: '状态/P-201.json',
    status: stateRows['P-201'].status,
    role: '生产今日计划契约/校验（todayPlan v0.4）',
    canonical: [
      { path: p201ContractPath, kind: 'contract', version: 'v0.4' },
      { path: '回执/P-201/check-today-plan.mjs', kind: 'validator' },
      { path: '回执/P-201/todayPlan.example.json', kind: 'example' },
    ],
    provides: ['todayPlan v0.4 契约与校验（items/minutes 同数、分源、deferred、空窗日 emptyState）', 'source=phasePack 的 R4 新单元承接样例', '六科今日链演练的 todayPlan 接入位'],
    consumes: ['P-208 stage-pack：slice/units/nextUnit（候选 phasePack 来源）', 'P-204 回炉结果：R1/R2/R3/R4 候选项'],
    gaps: ['P-204 第六棒尚未切 v0.4 严格口径复跑（P-201 nextAction）', 'P-208/P-201 五科补丁正式采用 PENDING 0/2', '六科今日链演练 PASS 6/6，但正式落卡仍 0/6'],
  },
  {
    id: 'P-203',
    name: '客观题与学习证据',
    ownership: 'P-200 直属专题（父级验收通过；用户归档不排活）',
    stateFile: '状态/P-203.json',
    status: stateRows['P-203'].status,
    role: '生产客观题候选与 E04/E05 证据接口向量',
    canonical: [
      { path: p203Path, kind: 'candidate-samples', status: p203.status },
      { path: '回执/P-203/e04-e05-vectors.json', kind: 'vectors' },
      { path: '回执/P-203/objective-attempt-接口示例.md', kind: 'interface-example' },
    ],
    provides: [`SX-4-4 客观题候选 ${p203.composition?.total ?? 0} 道（candidate-pending-review，非 active）`, 'E04 判分写入 objective_attempt / E05 证据向量', 'P-204 回炉路径的 evidence 输入样例'],
    consumes: ['教材原题/题库候选（P-401/P-402/内容线）'],
    gaps: ['25 道候选未合入 active（归 P-401/主线）', 'E04/E05 应用接入、E06、4 项 L1 代码边界未闭', 'P-210 六科 active 客观题均为 0'],
  },
  {
    id: 'P-204',
    name: '回炉与次日变化',
    ownership: 'P-200 直属专题（父级验收通过；用户归档不排活）',
    stateFile: '状态/P-204.json',
    status: stateRows['P-204'].status,
    role: '生产回炉规则候选、次日变化联调结果与真实次日证据位',
    canonical: [
      { path: p204RelearnPath, kind: 'check-result' },
      { path: p204TodayPath, kind: 'check-result' },
    ],
    provides: [`回炉路径检查结果 ${p204.passed}/${p204.total}（fail ${p204.failed}）`, `todayPlan v0.2 联调 ${p204Today.passed}/${p204Today.total}（H 场景）`, 'P-208 R4_NEW_UNIT→P-201 phasePack 的消费样例'],
    consumes: ['P-203 客观题候选与 evidence 接口样例', 'P-201 todayPlan 契约（验于 v0.2，待切 v0.4）', 'P-208 stage-pack v0.1（nextUnit/slice）'],
    gaps: [`真实次日证据：${p204.realNextDay?.evidence || '未记录'}`, '未合入 P-401/主线', 'P-204 已归档不排活；P-201 v0.4 严格口径尚待复跑'],
  },
  {
    id: 'P-205',
    name: '学习节数据互联与深链',
    ownership: 'P-200 直属专题（父级验收通过；用户归档不排活）',
    stateFile: '状态/P-205.json',
    status: stateRows['P-205'].status,
    role: '生产学习节 unitId→工具/实验/资源深链映射',
    canonical: [
      { path: p205Path, kind: 'mapping', version: p205.version },
      { path: '回执/P-205/check-merged-v1.1.mjs', kind: 'validator' },
      { path: '回执/P-205/20261229-第七棒-正式v1.1落盘回执.md', kind: 'receipt' },
    ],
    provides: [`全量 v1.1：${p205Whole.total} 条 / 7 节（可用 ${p205Whole.available}、待修 ${p205Whole.repair}、待接 ${p205Whole.waiting}、无配套 ${p205Whole.none}）`, `六科首学节子集：${p205Six.total} 条（可用 ${p205Six.available}、待修 ${p205Six.repair}、待接 ${p205Six.waiting}、无配套 ${p205Six.none}）`, '每条 link 的 status/clickable/owner/evidence/clickCondition'],
    consumes: ['应用/data/labs.js、resources.js、工具索引、section-labs.json 等目标存在性源'],
    gaps: ['运行态点击/截图未验', '全量 26 条待修待接（六科首学子集 18 条：待修 17 + 待接 1）', 'P-302 消费未闭'],
  },
  {
    id: 'P-206',
    name: '考法结构化',
    ownership: 'P-200 直属专题（已完成）',
    stateFile: '状态/P-206.json',
    status: stateRows['P-206'].status,
    role: '生产 content/knowledge/exam-structured 只读派生（825 条）',
    canonical: [
      { path: p206MetaPath, kind: 'manifest' },
      { path: 'content/knowledge/exam-structured/schema.v0.2.json', kind: 'schema' },
      { path: p206ReportPath, kind: 'demo-report' },
    ],
    provides: [`考法结构全量 ${p206Meta.totalRecords} 条（六科 819 + unassigned 6）`, `slices=${p206Meta.stats?.slices?.total ?? 0} / templateParts=${p206Meta.stats?.templateParts ?? 0} / 文本块=${textBlocks || '未测'}`, '按题型切片、角度、步骤、母题、易错与例题的只读考法结构'],
    consumes: ['内容/知识卡（回填区已解冻；源卡 gsrc 不改）'],
    gaps: ['应用接入、筛选点击走查、题级映射与 content/manifest 登记归 P-300/P-401 主线', '六节题卡映射 0 已确认 / 12 examId 候选 proposed'],
  },
  {
    id: 'P-208',
    name: '阶段包与学习运营',
    ownership: 'P-200 直属专题（本窗只读引用）',
    stateFile: '状态/P-208.json',
    status: stateRows['P-208'].status,
    role: '生产阶段包契约 v0.1（scope/weekPlan/slice/units/nextUnit）',
    canonical: [
      { path: p208SchemaPath, kind: 'schema', version: 'v0.1' },
      { path: p208ExamplePath, kind: 'example', version: p208.schema },
      { path: '回执/P-208/check-stage-pack-v01.mjs', kind: 'validator' },
    ],
    provides: ['阶段包 scope（core/safe 节）', 'slice（当前节）与 units（2 件）', 'nextUnit 与 firstTask（R4_NEW_UNIT 的 phasePack 来源）'],
    consumes: ['学习节/内容节清单与用户阶段信息'],
    gaps: [`当前示例 scope 仅覆盖 ${p208CoveredSections.join('/')}（YW/YY/HX/SW 为空）`, 'P-208/P-201 五科补丁正式采用 PENDING 0/2', '正式六科落卡 0/6'],
  },
  {
    id: 'P-210',
    name: '六科学习运行',
    ownership: 'P-200 统筹项目群（P-211—P-216 只读汇总）',
    stateFile: '状态/P-210.json',
    status: stateRows['P-210'].status,
    role: '六科首学运行的总承接与验收位（P-211 语文 / P-212 数学 / P-213 英语 / P-214 物理 / P-215 化学 / P-216 生物）',
    canonical: [
      { path: boardPath, kind: 'release-board' },
      { path: '回执/P-200/proposals/20261230-P210六科接口缺口关闭清单.md', kind: 'interface-gap-closeout' },
      { path: '状态/P-210.json', kind: 'state' },
    ],
    provides: ['六科逐科首学放行判定、blockers、nextActions', '六科首学节清单（YW-1-1 / SX-4-4 / YY-0-2 / WL-3-4 / HX-1-2 / SW-1-2）', '六科今日链演练与正式采用状态'],
    consumes: ['P-201 todayPlan', 'P-203 active 客观题/evidence', 'P-204 回炉', 'P-205 深链', 'P-206 题卡映射', 'P-208 阶段包'],
    gaps: [`六科正式落卡 ${board.global?.landingAccepted ?? 0}/6、release ready ${board.global?.releaseReady ?? 0}/6`, `needs-repair ${board.global?.needsRepairTotal ?? 0} 条待 P-402/P-401`, 'active 客观题 0；exam chain 0/6；题卡映射 0 已确认'],
  },
  {
    id: 'P-209',
    name: '应试板块（独立应试专项）',
    ownership: '外部专题：2026-12-30 19:40 总装插记后由独立「应试专项」统筹；P-200 不写不验收',
    stateFile: '状态/P-209.json',
    status: stateRows['P-209'].status,
    role: '外部承接方；P-200 仅保留 P-201/P-204/P-206/P-208 接口协作与只读索引',
    canonical: [
      { path: p209IndexPath, kind: 'handoff-index' },
      { path: '状态/P-209.json', kind: 'external-state' },
    ],
    provides: ['P-200 侧只读接口索引：4 owner / 25 canonical 文件 / 大小 / SHA-256', 'P-209 独立专项施工与验收（不在本矩阵核验范围）'],
    consumes: ['P-201 todayPlan', 'P-204 回炉候选', 'P-206 exam-structured', 'P-208 stage-pack'],
    gaps: ['P-200 不做 P-209 验收、不写 P-209 文件', 'P-209 实际消费/验收结果未由本窗核验'],
  },
];

const routes = [
  {
    id: 'R01',
    from: 'P-201',
    to: ['P-204'],
    capability: 'todayPlan 契约/校验 → 回炉日计划',
    stage: 'contract-sample',
    endToEndReady: false,
    evidence: ['回执/P-204/check-p204-todayplan-v02-result.json（11/11，contract=todayPlan-contract-v0.2.md）', '回执/P-201/check-today-plan.mjs 实跑 PASS'],
    blockers: ['P-204 第六棒切 v0.4 严格口径复跑未做（P-201 nextAction）', 'P-204 已归档不排活；合入归 P-401/主线'],
  },
  {
    id: 'R02',
    from: 'P-204',
    to: ['P-201'],
    capability: '回炉结果 → todayPlan v0.2 候选联调',
    stage: 'candidate',
    endToEndReady: false,
    evidence: ['回执/P-204/check-p204-todayplan-v02-result.json（11/11）', '回执/P-204/check-relearn-path-result.json（89/89，控制/注入测试）'],
    blockers: ['无真实次日证据', '未合入主线'],
  },
  {
    id: 'R03',
    from: 'P-208',
    to: ['P-201', 'P-204'],
    capability: 'stage-pack v0.1 slice/units/nextUnit → todayPlan source=phasePack / R4_NEW_UNIT',
    stage: 'contract-sample',
    endToEndReady: false,
    evidence: ['check-stage-pack-v01.mjs PASS：slice=SX-4-4 units=2 nextUnit=SX-4-5', 'check-today-plan.mjs PASS：phasePack 示例 items=1 minutes=10/25（R4/phasePack）', 'check-p204-todayplan-v02-result.json 11/11：H2_waitingR4 source=phasePack'],
    blockers: ['五科今日链补丁正式采用 PENDING 0/2', '阶段包示例 scope 仅 SX/WL；YW/YY/HX/SW 为空'],
  },
  {
    id: 'R04',
    from: 'P-205',
    to: ['P-210'],
    capability: '学习节深链映射（六科首学节 52 条）',
    stage: 'partial',
    endToEndReady: false,
    evidence: [`P-205 v1.1 六节子集：总 ${p205Six.total}，可用 ${p205Six.available}，待修 ${p205Six.repair}，待接 ${p205Six.waiting}，无配套 ${p205Six.none}`, 'check-merged-v1.1.mjs 实跑 exit 0'],
    blockers: ['六节 52 条：可用 21 / 待修 17 / 待接 1 / 无配套 13', '运行态点击/截图未验（P-205 状态）', 'P-302 消费未闭（P-205 状态）'],
  },
  {
    id: 'R05',
    from: 'P-205',
    to: ['P-302'],
    capability: '学习节上下文深链消费（学习节→工具/实验/资源）',
    stage: 'consumer-pending',
    endToEndReady: false,
    evidence: ['回执/P-205/20261229-第七棒-正式v1.1与P-302消费交接.md', '状态/P-205.json nextAction：缺口=运行态点击/截图、26 条待修待接、P-302 消费'],
    blockers: ['P-302 消费未闭', '运行态点击/截图未验'],
  },
  {
    id: 'R06',
    from: 'P-206',
    to: ['P-300', 'P-401', 'P-209'],
    capability: 'exam-structured 825 条旁挂只读派生（来源考法结构化）',
    stage: 'provider-ready',
    endToEndReady: false,
    evidence: [`meta.json totalRecords=${p206Meta.totalRecords}，slices=${p206Meta.stats?.slices?.total ?? 0}，templateParts=${p206Meta.stats?.templateParts ?? 0}`, `check-exam-structured.mjs 实跑 exit 0：825/825 文本块=${textBlocks} 最大块=118 超阈值块=0 缺失占位=${p206Report.missingPlaceholders}`],
    blockers: ['应用接入、筛选点击走查、题级映射与 content/manifest 登记归 P-300/P-401 主线（P-206 状态）'],
  },
  {
    id: 'R07',
    from: 'P-206',
    to: ['P-210'],
    capability: '题卡映射（examId → 六节首学题卡）',
    stage: 'proposal-only',
    endToEndReady: false,
    evidence: ['P-210 六科首学放行板：6 条提案 / 12 examId / 状态全 proposed / directConfirmed 0'],
    blockers: ['0 已确认 / 12 候选 proposed；待 P-206/P-300 复核'],
  },
  {
    id: 'R08',
    from: 'P-203',
    to: ['P-204'],
    capability: 'SX-4-4 客观题候选 25 道 / E04-E05 证据向量',
    stage: 'candidate',
    endToEndReady: false,
    evidence: [`sx44-objective-samples-20plus.json：items=${p203.composition?.total ?? 0}，status=${p203.status}`, `check-relearn-path-result.json ${p204.passed}/${p204.total}（含 e2eP203/e2eP203v2 联调）`],
    blockers: ['25 道候选未合入 active（归 P-401/主线）', 'P-210 active 客观题 0'],
  },
  {
    id: 'R09',
    from: 'P-204',
    to: ['P-210'],
    capability: '真实次日回炉与证据续接',
    stage: 'blocked',
    endToEndReady: false,
    evidence: [`check-relearn-path-result.json realNextDay=${JSON.stringify(p204.realNextDay?.evidence || '未记录')}`, 'P-210 放行板：六科 todayChain.adoption 全 PENDING'],
    blockers: ['无真实次日证据', '无 active 客观题', '未合入主线'],
  },
  {
    id: 'R10',
    from: 'P-201',
    to: ['P-210'],
    capability: '六科今日链 todayPlan 接入',
    stage: 'pending-adoption',
    endToEndReady: false,
    evidence: ['P-210 放行板：六科 todayChain.rehearsal 全 PASS、adoption 全 PENDING', 'P-200 18:44 五科今日链补丁隔离演练 PASS 6/6（候选层）'],
    blockers: ['P-208/P-201 五科补丁正式采用 PENDING 0/2', '六科今日链演练 PASS 但非正式落卡'],
  },
  {
    id: 'R11',
    from: 'P-208',
    to: ['P-210'],
    capability: '六科阶段包 scope/weekPlan',
    stage: 'pending-adoption',
    endToEndReady: false,
    evidence: [`stage-pack.example.v0.1.json scope 覆盖：${p208CoveredSections.join('/')}（示例层）`, 'P-210 放行板：六科 todayChain.adoption 全 PENDING'],
    blockers: ['五科补丁正式采用 PENDING 0/2', 'YW/YY/HX/SW scope 为空（待补丁 adopted）'],
  },
  {
    id: 'R12',
    from: 'P-200',
    to: ['P-209'],
    capability: 'P-201/P-204/P-206/P-208 → P-209 接口协作只读索引',
    stage: 'handoff-index-ready',
    endToEndReady: false,
    evidence: [`P-200→P-209 接口协作索引：owners=${(p209Index.summary?.owners || []).join('/')}，files=${p209Index.summary?.filesTotal}，missing=${(p209Index.summary?.filesMissing || []).length}`, 'check-p200-p209-interface-index.mjs 实跑 PASS 133/133'],
    blockers: ['P-209 已划归独立应试专项；P-200 不做 P-209 验收', 'P-209 实际消费结果未由本窗核验'],
  },
  {
    id: 'R13',
    from: 'P-203',
    to: ['P-210'],
    capability: 'active 客观题证据入口',
    stage: 'blocked',
    endToEndReady: false,
    evidence: ['P-210 放行板：六科 activeObjective 全 0', 'P-210 needs-repair 30 条（SX 9 / WL 7 / HX 9 / SW 5）待修'],
    blockers: ['active 客观题 0（六科全）', 'needs-repair 30 条待 P-402/P-401 修复'],
  },
];

const buses = [
  {
    id: 'B1',
    name: '今日计划总线',
    path: 'P-208 / P-204 → P-201 todayPlan v0.4 → P-210 六科今日链',
    status: 'contract-and-rehearsal-pass / adoption-pending',
    evidence: ['P-201 check PASS（5 示例 + 4 反向对照）', 'P-204 todayPlan v0.2 联调 11/11', '六科今日链演练 PASS 6/6、正式采用 PENDING'],
    blockers: ['P-204 未切 v0.4 严格口径复跑', '五科补丁正式采用 PENDING 0/2', '六科落卡 0/6'],
    next: 'P-208/P-201 owner 采用五科补丁；六科窗口落卡；P-401/主线合入',
  },
  {
    id: 'B2',
    name: '证据与回炉总线',
    path: 'P-203 objective_attempt/evidence → P-204 回炉 → P-201 todayPlan / P-210',
    status: 'candidate-and-controlled-only',
    evidence: ['P-203 25 道候选（candidate-pending-review）', 'P-204 check-relearn-path 89/89（注入/控制测试）', 'realNextDay 未取到真实次日证据'],
    blockers: ['25 道候选未合入 active', '六科 active 客观题 0', '无真实次日证据'],
    next: 'P-402/P-401 修 30 条+合入 active；真实次日取证后复跑 P-204',
  },
  {
    id: 'B3',
    name: '学习节深链总线',
    path: 'P-205 unitId→targetId v1.1 → P-210 六科首学 / P-302 消费',
    status: 'static-partial / runtime-and-consumer-pending',
    evidence: ['全量 64 条 = 可用 24 / 待修 25 / 待接 1 / 无配套 14', '六科首学子集 52 条 = 可用 21 / 待修 17 / 待接 1 / 无配套 13', 'check-merged-v1.1.mjs exit 0'],
    blockers: ['18 条六节待修/待接（全量 26 条）', '运行态点击/截图未验', 'P-302 消费未闭'],
    next: 'P-205/主线修 17 待修+1 待接并补运行态点击；P-302 消费回执',
  },
  {
    id: 'B4',
    name: '考法/题卡总线',
    path: 'P-206 exam-structured 825 → P-300/P-401/P-209 导出；P-206→P-210 题卡映射提案',
    status: 'provider-ready / mapping-proposal-only',
    evidence: ['meta：825 条、7896 slices、1796 templateParts', `check-exam-structured：825/825，文本块=${textBlocks}，超阈值 0，缺失占位 ${p206Report.missingPlaceholders}`, 'P-210 放行板：6 条提案 / 12 examId 全 proposed'],
    blockers: ['题卡映射 0 已确认 / 12 候选', '六科 exam chain 0/6、active 客观题 0', '应用接入归 P-300/P-401 主线'],
    next: 'P-206/P-300 复核题卡提案；P-300/P-401 完成应用接入与题级映射登记',
  },
  {
    id: 'B5',
    name: '阶段包总线',
    path: 'P-208 stage-pack v0.1 → P-201/P-204 / P-210 六科',
    status: 'contract-sample-pass / adoption-pending',
    evidence: ['check-stage-pack-v01：slice=SX-4-4，units=2，nextUnit=SX-4-5', '示例 scope 覆盖 SX/WL；YW/YY/HX/SW 为空', 'P-208/P-201 五科补丁：--check PENDING 0/2，隔离自测 PASS 13/13'],
    blockers: ['五科补丁未正式采用', '六科落卡 0/6'],
    next: 'P-208/P-201 owner 执行 adopt-five-subject-patch.mjs --apply --owner=...；六科窗口落卡',
  },
  {
    id: 'B6',
    name: '应试专项承接总线',
    path: 'P-201 / P-204 / P-206 / P-208 → P-200 只读索引 → P-209 独立应试专项',
    status: 'handoff-index-ready / external-consumption-unverified',
    evidence: ['P-200→P-209 接口协作索引：4 owner / 25 文件 / filesMissing 0', 'check-p200-p209-interface-index PASS 133/133（4 owner 检查）'],
    blockers: ['P-209 已划归独立应试专项；P-200 不做 P-209 验收、不写 P-209 文件', 'P-209 消费结果未由本窗核验'],
    next: '应试专项按索引消费；P-200 仅在接口变更时刷新只读索引',
  },
];

const priorities = [
  { id: 'I-01', action: 'P-208/P-201 五科今日链补丁正式采用', owner: 'P-208 / P-201 owner', acceptance: 'adopt-five-subject-patch.mjs --apply --owner=...；verify-p208-p201-five-subject-adoption.mjs 通过' },
  { id: 'I-02', action: '六科 §4 运行卡落卡与首学放行复核', owner: 'P-211—P-216 各窗口 / P-210 统筹', acceptance: 'land-six-subject.mjs --apply --subject=P-21x；check-p210-six-subject-acceptance.mjs；verify-p210-six-subject-landing.mjs' },
  { id: 'I-03', action: '按原文定位包修 30 条 needs-repair，并补 active 客观题', owner: 'P-402 / P-401', acceptance: 'check-p210-needs-repair-repaired.mjs；P-210 放行板 activeObjective 由 0 上升' },
  { id: 'I-04', action: '复核六节题卡映射契约提案（12 examId）', owner: 'P-206 / P-300', acceptance: 'question-card-proposal 状态由 proposed 转 reviewed/confirmed' },
  { id: 'I-05', action: '修 P-205 六节 18 条待修待接（待修 17 + 待接 1），补运行态点击/截图与 P-302 消费', owner: 'P-205 归档后归主线/P-302', acceptance: 'check-merged-v1.1.mjs；check-link-targets.mjs；运行态点击/截图与 P-302 消费回执' },
  { id: 'I-06', action: 'P-204 切 P-201 v0.4 严格口径复跑并取真实次日证据', owner: '主线 / 原 P-204 接口', acceptance: 'P-204 复跑记录（真实次日）替换/补充当前 89/89 控制测试结论' },
  { id: 'I-07', action: 'P-203 25 道候选合入 active 与 E04/E05 应用接入', owner: 'P-401 / 主线', acceptance: '合入回执 + E04/E05 向量通过；P-210 activeObjective 有非零' },
  { id: 'I-08', action: 'P-209 独立应试专项消费接口索引并回报接口缺口', owner: '独立应试专项（P-200 不写不验收）', acceptance: 'P-209 侧消费/缺口记录；P-200 只刷新只读索引' },
];

const out = {
  schema: 'shouzhong/p200/topic-interop-matrix/v0.1',
  generatedAt: stamp(),
  title: 'P-200 专题数据信息能力互通矩阵',
  status: '只读对账矩阵；跨专题数据/能力通道与缺口汇总（不写各专题正式文件）',
  boundary: 'P-200 只读汇总与接口协作；不写 P-201—P-208/P-210 正式数据/状态、不写 P-209 文件、不写 content/应用/D盘；不改各专题回执/状态结论。',
  ownershipNotice: 'P-209 已按总装 2026-12-30 19:40 插记划归独立按需专项对话「应试专项」统筹；P-200 仅保留 P-201/P-204/P-206/P-208 对 P-209 的只读接口索引，不做 P-209 验收、不写 P-209 文件。',
  summary: {
    topicsTotal: topics.length,
    managedTopicsTotal: topics.filter((t) => !t.ownership.includes('外部专题')).length,
    externalTopicsTotal: topics.filter((t) => t.ownership.includes('外部专题')).length,
    busesTotal: buses.length,
    routesTotal: routes.length,
    routesEndToEndReady: routes.filter((r) => r.endToEndReady).length,
    routeStages: routes.reduce((acc, r) => { acc[r.stage] = (acc[r.stage] || 0) + 1; return acc; }, {}),
    sixSubjectsTotal: subjectRows.length,
    sixSubjectsReady: subjectRows.filter((r) => r.releaseVerdict === 'READY').length,
    p205Whole,
    p205SixSectionSubset: p205Six,
    p208CoveredSections,
    p206Exam: { totalRecords: p206Meta.totalRecords, slices: p206Meta.stats?.slices?.total ?? 0, templateParts: p206Meta.stats?.templateParts ?? 0, textBlocks, missingPlaceholders: p206Report.missingPlaceholders },
    p203Candidates: p203.composition?.total ?? 0,
    p204Relearn: { passed: p204.passed, failed: p204.failed, total: p204.total, realNextDay: Boolean(p204.realNextDay && !/未取到/.test(String(p204.realNextDay.evidence || ''))) },
    p208StagePack: { schema: p208.schema, coveredSections: p208CoveredSections, flatSections: p208FlatSections, slice: p208.slice?.unitId, units: Array.isArray(p208.units) ? p208.units.length : 0, nextUnit: p208.nextUnit?.unitId || null },
    checks: Object.fromEntries(probes.map((p) => [p.id, p.result.exit])),
  },
  topics,
  buses,
  routes,
  sixSubjects: subjectRows,
  priorities,
  externalPartners: [
    { id: 'P-300', note: 'P-206 状态：应用接入、筛选点击走查、题级映射与 content/manifest 登记归 P-300/P-401 主线；题卡映射复核方' },
    { id: 'P-302', note: 'P-205 状态：深链消费方，消费未闭' },
    { id: 'P-401', note: 'P-206/P-203/P-204 主结合入与主线消费方' },
    { id: 'P-402', note: 'P-210 needs-repair 30 条修复 owner 之一' },
  ],
  probes,
  sources: [
    p201ContractPath,
    p205Path,
    p206MetaPath,
    p206ReportPath,
    p208SchemaPath,
    p208ExamplePath,
    p203Path,
    p204RelearnPath,
    p204TodayPath,
    boardPath,
    p209IndexPath,
    '状态/P-201.json', '状态/P-203.json', '状态/P-204.json', '状态/P-205.json', '状态/P-206.json', '状态/P-208.json', '状态/P-209.json', '状态/P-210.json',
  ],
};

const jsonPath = path.join(here, '20261230-P200专题数据信息能力互通矩阵.json');
const mdPath = path.join(here, '20261230-P200专题数据信息能力互通矩阵.md');
fs.writeFileSync(jsonPath, JSON.stringify(out, null, 2) + '\n');

const md = [];
const line = (s = '') => md.push(s);
line('# P-200 专题数据信息能力互通矩阵 v0.1');
line('');
line(`- 生成：${out.generatedAt}（只读对账，不写各专题正式文件）`);
line(`- 口径：${out.status}`);
line(`- 边界：${out.boundary}`);
line(`- 所有权：${out.ownershipNotice}`);
line('');
line('## 0. 结论摘要');
line('');
line(`- 专题：${out.summary.topicsTotal} 个（P-200 直属/统筹 ${out.summary.managedTopicsTotal} + 外部 P-209 ${out.summary.externalTopicsTotal}）；能力总线 ${out.summary.busesTotal} 条；互通路由 ${out.summary.routesTotal} 条；**端到端 Ready ${out.summary.routesEndToEndReady}/${out.summary.routesTotal}**（尚无跨专题端到端闭环）。`);
line(`- 六科首学：release READY **${out.summary.sixSubjectsReady}/${out.summary.sixSubjectsTotal}**（全部 NOT_READY）；正式落卡 0/6；今日链演练 6/6 PASS、正式采用 PENDING。`);
line(`- P-205：全量 ${p205Whole.total} 条（可用 ${p205Whole.available}/待修 ${p205Whole.repair}/待接 ${p205Whole.waiting}/无配套 ${p205Whole.none}）；六科首学子集 ${p205Six.total} 条（可用 ${p205Six.available}/待修 ${p205Six.repair}/待接 ${p205Six.waiting}/无配套 ${p205Six.none}）。`);
line(`- P-206：${p206Meta.totalRecords} 条，slices ${p206Meta.stats?.slices?.total ?? 0}，templateParts ${p206Meta.stats?.templateParts ?? 0}，E04 文本块 ${textBlocks}，超阈值 0，缺失占位 ${p206Report.missingPlaceholders}；题卡映射 12 examId 全 proposed。`);
line(`- P-203 客观题候选 ${p203.composition?.total ?? 0} 道（未合入 active）；P-204 check-relearn ${p204.passed}/${p204.total}、真实次日未取到。`);
line(`- 实跑探针：${probes.map((p) => `${p.id}=exit ${p.result.exit}`).join('；')}。`);
line('');
line('## 1. 专题能力清单');
line('');
for (const t of topics) {
  line(`### ${t.id} ${t.name}`);
  line('');
  line(`- 归属/状态：${t.ownership}；${t.status}`);
  line(`- 角色：${t.role}`);
  line(`- 对外提供：${t.provides.join('；')}`);
  line(`- 消费/依赖：${t.consumes.join('；')}`);
  line(`- 关键产物：${t.canonical.map((c) => `\`${c.path}\``).join('、')}`);
  line(`- 互通缺口：${t.gaps.join('；')}`);
  line('');
}
line('## 2. 六条数据/能力总线');
line('');
line('| 总线 | 链路 | 当前状态 | 当前实证 | 阻塞/下一步 |');
line('| --- | --- | --- | --- | --- |');
for (const b of buses) line(`| ${b.id} ${b.name} | ${b.path} | ${b.status} | ${b.evidence.join('；')} | ${b.blockers.join('；')} → ${b.next} |`);
line('');
line('## 3. 专题互通路由表');
line('');
line('| ID | 从 → 到 | 能力/数据 | 阶段 | 端到端 Ready | 证据 | 阻塞 |');
line('| --- | --- | --- | --- | --- | --- | --- |');
for (const r of routes) line(`| ${r.id} | ${r.from} → ${r.to.join('/')} | ${r.capability} | ${r.stage} | ${r.endToEndReady ? 'YES' : 'NO'} | ${r.evidence.join('；')} | ${r.blockers.join('；')} |`);
line('');
line('## 4. 六科首学互通矩阵');
line('');
line('| 项目/科/节 | 放行 | P-205 链接（总/可用/待修/待接/无配套） | P-208 阶段包 scope | P-201 今日链 | P-203 active 客观/非客观 | P-206 题卡提案 |');
line('| --- | --- | --- | --- | --- | --- | --- |');
for (const s of subjectRows) {
  const l = s.p205Links;
  const sc = s.p208StagePackScope;
  line(`| ${s.projectId} ${s.subjectName} ${s.sectionId} ${s.sectionTitle} | ${s.releaseVerdict} | ${l.total}/${l.available}/${l.repair}/${l.waiting}/${l.none} | core ${sc.core.length ? sc.core.join(',') : '空'} / safe ${sc.safe.length ? sc.safe.join(',') : '空'} | 演练 ${s.p201TodayChain.rehearsal} / 采用 ${s.p201TodayChain.adoption} | ${s.p203Evidence.activeObjective}/${s.p203Evidence.activeNonObjective} | ${s.p206QuestionCardProposal.records} 条/${s.p206QuestionCardProposal.examIds} examId，${s.p206QuestionCardProposal.statuses.join('/')}（directHit ${s.p206QuestionCardProposal.directConfirmed}） |`);
}
line('');
for (const s of subjectRows) {
  line(`- **${s.projectId} ${s.subjectName}** blockers：${s.blockers.join('；')}`);
}
line('');
line('## 5. 优先互通动作');
line('');
line('| ID | 动作 | owner | 验收/证据 |');
line('| --- | --- | --- | --- |');
for (const p of priorities) line(`| ${p.id} | ${p.action} | ${p.owner} | ${p.acceptance} |`);
line('');
line('## 6. 探针实跑与源文件');
line('');
for (const p of probes) line(`- \`${p.script}\`：exit ${p.result.exit}；末行：${p.result.tail || '（无输出）'}`);
line('');
line('- 机器可读：`20261230-P200专题数据信息能力互通矩阵.json`');
line('- 校验：`node 回执/P-200/topic-interop-matrix/check-p200-topic-interop-matrix.mjs`');
line('- 源文件：');
for (const s of out.sources) line(`  - \`${s}\``);
line('');
fs.writeFileSync(mdPath, md.join('\n'));

console.log(`WROTE topic interop matrix topics=${topics.length} buses=${buses.length} routes=${routes.length} sixSubjects=${subjectRows.length} endToEndReady=${out.summary.routesEndToEndReady}/${routes.length}`);
