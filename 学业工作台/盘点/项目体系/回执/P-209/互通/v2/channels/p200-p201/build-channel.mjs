// P-209 互通 v2 · p200-p201 通道构建脚本（只读消费 + 现场哈希）
// 运行：在仓库根 E:\高中系统工程 下  node 学业工作台/盘点/项目体系/回执/P-209/互通/v2/channels/p200-p201/build-channel.mjs
// 只写本目录 channel.json；不改任何源文件；不做 git 操作。
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function findRepoRoot(start) {
  let dir = start;
  for (let i = 0; i < 12; i += 1) {
    if (fs.existsSync(path.join(dir, '学业工作台', 'content'))
      && fs.existsSync(path.join(dir, '学业工作台', '盘点', '项目体系', '回执'))) {
      return dir;
    }
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  throw new Error('未找到仓库根（应含 学业工作台/content 与 学业工作台/盘点/项目体系/回执）');
}
const repoRoot = findRepoRoot(__dirname);
const rel = (p) => p.split(path.sep).join('/');
const abs = (p) => path.join(repoRoot, ...p.split('/'));

function hashFile(p) {
  const buf = fs.readFileSync(abs(p));
  return { bytes: buf.length, sha256: crypto.createHash('sha256').update(buf).digest('hex') };
}

const pinsRaw = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '_基线-pins.json'), 'utf8'));
const pinMap = new Map(pinsRaw.files.map((f) => [f.path, f]));

// 本通道消费的全部外部源（均必须在 _基线-pins.json 内且现场哈希一致）
const sourceDefs = [
  ['学业工作台/盘点/项目体系/回执/P-209/互通/v1/data/数据互通索引.json', 'v1 数据互通索引（byQuestionId/byKnowledgeCardId/byP206RecordId 等）'],
  ['学业工作台/盘点/项目体系/回执/P-209/互通/v1/data/学习吸收层.json', 'v1 学习吸收层（题目学习卡/回忆单元/交错组，唯一正文源）'],
  ['学业工作台/盘点/项目体系/回执/P-200/p501-icd-alignment/20261230-P200-P501接口总表对齐.json', 'P-200×P-501 ICD 总表对齐 v0.1（14 ICD/13 路由/4 提案/4 修订）'],
  ['学业工作台/盘点/项目体系/回执/P-200/topic-interop-console/20261230-P200专题互通能力查询台.json', 'P-200 专题互通能力查询台 v0.7（routes/sharedKeys/buses/p209/gaps 快照）'],
  ['学业工作台/盘点/项目体系/回执/P-200/p209-interface-adapter/adapter-p209-interface.mjs', 'P-200 参考适配器源码（事件适配/P-204 任务/P-201 投影/状态守卫）'],
  ['学业工作台/盘点/项目体系/回执/P-200/p209-interface-adapter/P209接口适配说明.md', 'P-200 接口适配参考包说明（字段映射、错误码、v12/v13/v14 增补）'],
  ['学业工作台/盘点/项目体系/回执/P-200/p209-interface-adapter/selftest-report.json', '参考适配器自检报告 29/29'],
  ['学业工作台/盘点/项目体系/回执/P-200/p200-p209-interface-index/20261230-P200-P209接口协作索引.json', 'P-200→P-209 接口协作只读索引（4 owner/25 文件）'],
  ['学业工作台/盘点/项目体系/回执/P-200/p209-p401-relation-coverage/20261230-P200-P209-P401题关系覆盖单.json', 'P-209×P-401 题关系覆盖单（live 3/163，160 pending）'],
  ['学业工作台/盘点/项目体系/回执/P-200/p401-candidate-merge-pack-isolated/candidate-question-relations-163.json', 'P-401 候选题关系 163 条隔离包（candidate-not-official，未落库）'],
  ['学业工作台/盘点/项目体系/回执/P-201/todayPlan-contract-v0.4.md', 'P-201 todayPlan 契约 v0.4（空窗日 emptyState）'],
  ['学业工作台/盘点/项目体系/回执/P-201/todayPlan-contract-v0.3.md', 'P-201 todayPlan 契约 v0.3（R2 语义定稿、items 字段表、全顺延日）'],
  ['学业工作台/盘点/项目体系/回执/P-201/todayPlan.example.json', 'P-201 todayPlan 合法示例（R3 两项，无 questionIds）'],
  ['学业工作台/盘点/项目体系/回执/P-204/relearn-path.mjs', 'P-204 回炉最小路径候选实现（dueQueue/relearnTask/toTodayPlanItems）'],
  ['学业工作台/盘点/项目体系/回执/P-204/错题回炉最小路径.md', 'P-204 回炉最小路径设计（任务项/ dueQueue 读模型/接口表）'],
  ['学业工作台/盘点/项目体系/回执/P-204/check-relearn-path-result.json', 'P-204 候选检查结果 89/89（注入/控制测试，真实次日证据缺）'],
  ['学业工作台/盘点/项目体系/回执/P-203/candidates/objective-attempt.mjs', 'P-203 客观题证据候选实现（quiz_attempt 校验/分级/append，draft 未合入）'],
];

const sources = sourceDefs.map(([p, role]) => {
  const h = hashFile(p);
  const pin = pinMap.get(p);
  if (!pin) throw new Error(`SOURCE_NOT_IN_PINS: ${p}`);
  if (pin.bytes !== h.bytes || pin.sha256 !== h.sha256) {
    throw new Error(`SOURCE_DRIFT: ${p}\n  live=${h.bytes}/${h.sha256}\n  pin =${pin.bytes}/${pin.sha256}`);
  }
  return { path: p, bytes: h.bytes, sha256: h.sha256, role };
});

function v1Baseline(p, label) {
  const h = hashFile(p);
  const pin = pinMap.get(p);
  if (!pin || pin.bytes !== h.bytes || pin.sha256 !== h.sha256) {
    throw new Error(`V1_BASELINE_DRIFT: ${p}`);
  }
  return { path: p, bytes: h.bytes, sha256: h.sha256, label };
}
const v1IndexPath = '学业工作台/盘点/项目体系/回执/P-209/互通/v1/data/数据互通索引.json';
const v1LearnPath = '学业工作台/盘点/项目体系/回执/P-209/互通/v1/data/学习吸收层.json';
const v1BaselineObj = {
  数据互通索引: v1Baseline(v1IndexPath, 'v1 数据互通索引'),
  学习吸收层: v1Baseline(v1LearnPath, 'v1 学习吸收层'),
};

const todayExample = JSON.parse(fs.readFileSync(abs('学业工作台/盘点/项目体系/回执/P-201/todayPlan.example.json'), 'utf8'));

// ---------- entries：ICD 对齐条目（只收与学习吸收/回炉/考法/证据/今日计划出口相关） ----------
const entries = [
  {
    id: 'ICD-01',
    title: '阶段包 workbench/stage-pack/v0（P-208）',
    producer: 'P-208',
    consumer: ['P-101', 'P-201', 'P-204', 'P-209'],
    status: 'ICD v0.3 已登记；示例 stage-pack.example.v0.json 已落盘待集成验收；查询台 B5：契约样例通过、五科补丁正式采用 PENDING 0/2、六科落卡 0/6',
    p209Role: 'consumer',
    p209Supply: '阶段窗口 window、范围 scope、每日预算 budget.capacityMinPerDay、weekPlan、tripwires；是 todayPlan R4_NEW_UNIT（source=phasePack）的上游，P-209 可只读取考试窗口/范围，不另散落考试日配置。',
    p209Gap: '应用层集成与六科采用未闭合；示例 scope 仅覆盖 SX/WL，YW/YY/HX/SW 为空（查询台 R03/B5 blockers）；P-209 已独立为应试专项，P-200 不再为其排工，仅保留接口只读协作。',
    sourceRef: [
      '学业工作台/盘点/项目体系/回执/P-200/p501-icd-alignment/20261230-P200-P501接口总表对齐.json#icds[ICD-01]',
      '学业工作台/盘点/项目体系/回执/P-200/p200-p209-interface-index/20261230-P200-P209接口协作索引.json#entries[P-208]',
      '学业工作台/盘点/项目体系/回执/P-200/topic-interop-console/20261230-P200专题互通能力查询台.json#buses[B5]',
    ],
  },
  {
    id: 'ICD-02',
    title: '今日计划 workbench/today-plan/v0（P-201）',
    producer: 'P-201',
    consumer: ['P-101', 'P-202', 'P-204', 'P-208', 'P-209'],
    status: '接口稿 v0.4（空窗日 emptyState）；check-today-plan.mjs v0.4 据 P-200 索引快照为 exit 0 PASS（5 示例+4 反向对照）；应用层接线未落地，六科今日链正式采用 0/6、五科补丁 PENDING 0/2',
    p209Role: 'consumer',
    p209Supply: '单一今日计划源：顶层 date/capacityMin/subjectName/sliceTitle/items/deferred/source，v0.4 增 emptyState；items[].reasonCode R1—R5 与 source 枚举；R2=证据缺口（P-204 R2_RELEARN，source=dueQueue），R1=到期回炉，R3=下一步，R4=阶段包新单元。',
    p209Gap: 'items[] 契约字段仅 unitId/taskId/title/reasonCode/minutes/source/overflow，不带 questionIds；P-204 候选 toTodayPlanItems 同样只投影六字段，P-209 无法从计划项直接取错题题号，须凭 taskId(<unitId>-relearn)/unitId 回查 P-204 dueQueue 或 P-203 事件（二者当前均未运行态可用，见 gaps）。P-204 尚未切 v0.4 严格口径复跑（R01/R02/B1）。',
    sourceRef: [
      '学业工作台/盘点/项目体系/回执/P-201/todayPlan-contract-v0.4.md',
      '学业工作台/盘点/项目体系/回执/P-201/todayPlan-contract-v0.3.md#items[]-字段',
      '学业工作台/盘点/项目体系/回执/P-201/todayPlan.example.json',
      '学业工作台/盘点/项目体系/回执/P-204/relearn-path.mjs#toTodayPlanItems',
      '学业工作台/盘点/项目体系/回执/P-200/p200-p209-interface-index/20261230-P200-P209接口协作索引.json#entries[P-201]',
    ],
  },
  {
    id: 'ICD-04',
    title: '考法渲染 ExamMethodRenderer（P-206）与 exam-structured 825 条旁挂',
    producer: 'P-206（e04 渲染候选 + content/knowledge/exam-structured v0.2）',
    consumer: ['P-103', 'P-402', 'P-209'],
    status: 'ICD v0.3：e04 候选已落盘待验收/合入；P-206 状态已完成（2026-12-30），825 条已落 content；ICD 对齐 icdNotes 记录 P-206 check-exam-structured live 59/60、44 文件源哈希不一致（P-206 侧自修，本通道不改）',
    p209Role: 'consumer',
    p209Supply: '825 张考法/知识卡（cardId 粒度，P206-EXAM-* 源引用）可只读旁挂；v1 数据互通索引已建 byKnowledgeCardId/byP206RecordId 双向查询；E04 渲染原型 render-exam-method.js 可作渲染参考。',
    p209Gap: 'exam-structured 无 questionId/sectionId/questionRef 题级挂接；P-206→六节首学题卡 12 个候选全 proposed、确认 0/6；825 条知识考法卡不等于 P-209 164 道真题的题级考法覆盖，禁止子串自动填充；e04 渲染器尚未验收合入。',
    sourceRef: [
      '学业工作台/盘点/项目体系/回执/P-200/p501-icd-alignment/20261230-P200-P501接口总表对齐.json#icds[ICD-04]',
      '学业工作台/盘点/项目体系/回执/P-200/p200-p209-interface-index/20261230-P200-P209接口协作索引.json#entries[P-206]',
      '学业工作台/盘点/项目体系/回执/P-200/topic-interop-console/20261230-P200专题互通能力查询台.json#routes[R06]',
      '学业工作台/盘点/项目体系/回执/P-209/互通/v1/README.md',
    ],
  },
  {
    id: 'ICD-P1',
    title: '【提案】客观题证据信封（P-203 产出 → P-204/P-210 消费；P-209 草约经 P-200 适配器）',
    producer: 'P-203 主责（候选 objective-attempt.mjs，schema v0.1-draft）；P-209 为客观题草约事件供给方；P-200 提供参考适配器',
    consumer: ['P-204', 'P-210'],
    status: 'proposed（P-200 ICD 对齐 v0.1 提案，未入 P-501 ICD 总表）；P-203 25 道候选未合入 active，六科 active 客观题 0；P-200 适配器自检 29/29',
    p209Role: 'producer',
    p209Supply: 'P-209 整卷/方法卡运行产生的客观题草约（kind=quiz_attempt、refs.questionId、value.self=false/correct/result）可由 adaptAttemptToP203 转成六键信封 {id,ts,kind,refs,value,sessionId}；只接 refs.evidenceMode=auto，自评（self）留本地不进 auto；examId/score/maxScore 等未登记字段进 localOnly。',
    p209Gap: 'P-203 E04/E05 未实施、候选未合入；refs.evidenceMode、value.gradedBy/answerRuleVersion/response 仍属待登记字段（pendingRegistrationUsed）；缺 P-401 正式题关系时适配器对象级原子拒绝 E_QUESTION_RELATION（v15 65/65、v16 10/10 实测被拒），不伪造 secId/typeId/unitId。',
    sourceRef: [
      '学业工作台/盘点/项目体系/回执/P-200/p501-icd-alignment/20261230-P200-P501接口总表对齐.json#proposals[ICD-P1]',
      '学业工作台/盘点/项目体系/回执/P-200/p209-interface-adapter/adapter-p209-interface.mjs#adaptAttemptToP203',
      '学业工作台/盘点/项目体系/回执/P-200/p209-interface-adapter/selftest-report.json',
      '学业工作台/盘点/项目体系/回执/P-203/candidates/objective-attempt.mjs',
    ],
  },
  {
    id: 'ICD-P2',
    title: '【提案】回炉任务与次日证据（P-204 → P-201/P-210；P-209 本地 reviewTask 经适配器投影）',
    producer: 'P-204 主责（候选 relearn-path.mjs，待命未合入）；P-200 参考适配器提供投影；P-209 本地 reviewTask 为输入之一',
    consumer: ['P-201', 'P-210'],
    status: 'proposed（未入 P-501 总表）；P-204 候选 check 89/89 为注入/控制测试，真实次日证据未取到、未合入 P-401/主线、状态待命；P-200 projectP209ReviewTask 状态守卫自检通过（29/29 内）',
    p209Role: 'consumer',
    p209Supply: '目标形状：P-204 relearnTask {taskId:<unitId>-relearn, unitId, kind:relearn, reasonCode:R2_RELEARN, reasonLabel, title, shortTitle, minutes=max(5,min(20,N×3)), questionIds, source:relearn, due:context.today, href}；P-201 todayPlan item 投影 {unitId,taskId,title,reasonCode:R2,minutes,source:dueQueue}；dueQueue 读模型 shouzhong/due-queue/v1 含 pendingQuestionIds。',
    p209Gap: 'todayPlan 投影层丢弃 questionIds（契约 v0.3/v0.4 与 toTodayPlanItems 一致），P-209 回炉接口桥在计划项上拿不到题号，只能凭 taskId/unitId 回查 P-204 dueQueue（候选未运行）或 P-203 事件（active 0）；P-209 本地 dueDate/status/passedAt/nextDue/source 仅 localOnly 不外写；status=passed（或缺失/其他）一律 E_REVIEW_STATUS 拒绝，v11/v12/v15/v16 回炉均 passed，当前 actionable=0。',
    sourceRef: [
      '学业工作台/盘点/项目体系/回执/P-200/p501-icd-alignment/20261230-P200-P501接口总表对齐.json#proposals[ICD-P2]',
      '学业工作台/盘点/项目体系/回执/P-204/relearn-path.mjs#relearnTask',
      '学业工作台/盘点/项目体系/回执/P-204/relearn-path.mjs#deriveDueQueue',
      '学业工作台/盘点/项目体系/回执/P-204/relearn-path.mjs#toTodayPlanItems',
      '学业工作台/盘点/项目体系/回执/P-204/错题回炉最小路径.md#2.3-任务项',
      '学业工作台/盘点/项目体系/回执/P-204/check-relearn-path-result.json',
      '学业工作台/盘点/项目体系/回执/P-200/p209-interface-adapter/adapter-p209-interface.mjs#projectP209ReviewTask',
    ],
  },
  {
    id: 'ICD-P3',
    title: '【提案】题卡映射提案/确认（P-206/P-300 ↔ P-210 六节首学；P-209 题级考法挂接的同源机制）',
    producer: 'P-206 / P-300 复核；P-200 题卡映射契约提案',
    consumer: ['P-210', 'P-209（间接：真题题级考法关系未来同体系）'],
    status: 'proposed（未入 P-501 总表）；6 节 12 个 examId 候选全部 proposed、直接命中 0/6（查询台 R07/B4、P-210 放行板）',
    p209Role: 'consumer',
    p209Supply: '映射形状 mapping {examId, cardId, confidence, status:proposed|confirmed, evidence}；v1 索引已提供 byTypeCardId/byCompositeId 等考法侧查询，P-209 学习卡可经 P206-EXAM-* 考点卡做知识级回忆。',
    p209Gap: '现有 12 候选面向 P-210 六节首学题卡，不含 P-209 GK2026-* 整卷真题；P-209 163/164 题的题→考点正式关系仍 pending（P-401 live 3/163），不得把候选写成已确认，禁止用方法名/卡名子串自动填充。',
    sourceRef: [
      '学业工作台/盘点/项目体系/回执/P-200/p501-icd-alignment/20261230-P200-P501接口总表对齐.json#proposals[ICD-P3]',
      '学业工作台/盘点/项目体系/回执/P-200/topic-interop-console/20261230-P200专题互通能力查询台.json#routes[R07]',
      '学业工作台/盘点/项目体系/回执/P-200/p200-p209-interface-index/20261230-P200-P209接口协作索引.json#entries[P-206]',
    ],
  },
  {
    id: 'ICD-P4',
    title: '【提案】P-200 ↔ P-209 应试接口投影（只读协作索引 + 参考适配器）',
    producer: 'P-200（只读索引、参考适配器、各版本只读桥与覆盖单）',
    consumer: ['P-209 独立应试专项', 'P-501 登记口径'],
    status: 'proposed（未入 P-501 总表）；接口协作索引 4 owner/25 文件/filesMissing=0，查询台 B6 转述 checker PASS 133/133；P-209 实际消费结果未由 P-200 核验',
    p209Role: 'consumer',
    p209Supply: '本通道直接入口：P-201/P-204/P-206/P-208 四 owner 接口登记与消费提示；参考适配器 shouzhong/p200/p209-adapter-reference/v0.1；v7—v16 各版只读桥、P-401 关系覆盖单、专题查询台；v2-split 补丁只读复核结论（5 直接关闭/3 边界推迟）。',
    p209Gap: 'P-200 不做 P-209 验收、不写 P-209 文件；v2-split 最小补丁包 3 项边界推迟（F-ADAPTER-02 全量关系、F-EVENT-06 事件信封、F-DUE-07 due 口径），正式合入由总装/用户口令决定；索引为 2026-12-30 19:56 快照，P-209 已推进至 v1.3（2026-12-31 11:50 快照），接口变更需 owner 刷新。',
    sourceRef: [
      '学业工作台/盘点/项目体系/回执/P-200/p501-icd-alignment/20261230-P200-P501接口总表对齐.json#proposals[ICD-P4]',
      '学业工作台/盘点/项目体系/回执/P-200/p200-p209-interface-index/20261230-P200-P209接口协作索引.json',
      '学业工作台/盘点/项目体系/回执/P-200/topic-interop-console/20261230-P200专题互通能力查询台.json#buses[B6]',
      '学业工作台/盘点/项目体系/回执/P-200/p209-v15-v16-exam-bridge/README-v15英语v16语文整卷适配桥.md',
    ],
  },
];

// ---------- p200Routes：查询台 routes 中与 P-209 学习吸收/回炉/考法/证据/今日计划出口相关 ----------
const p200Routes = [
  { routeId: 'R01', from: 'P-201', to: ['P-204'], what: 'todayPlan 契约/校验 → 回炉日计划（契约样例阶段）', forP209: 'P-209 只读消费 todayPlan 出口、识别 R1/R2 回炉项的主链路；当前 P-204 尚未切 v0.4 严格口径复跑。', status: 'contract-sample；endToEndReady=false（查询台快照）' },
  { routeId: 'R02', from: 'P-204', to: ['P-201'], what: '回炉结果 → todayPlan 候选联调（R2_RELEARN→R2/dueQueue）', forP209: 'P-209 本地 reviewTask 经参考适配器投影的目标形状；但 todayPlan item 不带 questionIds，题号回查依赖 P-204 dueQueue（候选未合入）。', status: 'candidate；endToEndReady=false；无真实次日证据' },
  { routeId: 'R03', from: 'P-208', to: ['P-201', 'P-204'], what: 'stage-pack slice/units/nextUnit → todayPlan source=phasePack / R4_NEW_UNIT', forP209: 'P-209 只读阶段窗口/范围与 R4 来源；不自行复制考试日与阶段配置。', status: 'contract-sample；endToEndReady=false；五科补丁采用 PENDING 0/2' },
  { routeId: 'R06', from: 'P-206', to: ['P-300', 'P-401', 'P-209'], what: 'exam-structured 825 条考法卡旁挂只读派生', forP209: 'P-209 按 cardId/P206-EXAM-* 只读消费考法卡（v1 索引已双向打通 825/825）；题级挂接缺失。', status: 'provider-ready；endToEndReady=false；题级映射与应用接入归 P-300/P-401' },
  { routeId: 'R07', from: 'P-206', to: ['P-210'], what: '题卡映射（examId → 六节首学题卡），12 候选全 proposed', forP209: '间接参考：题级考法映射机制；候选不含 P-209 GK2026 整卷题，不能当作 P-209 题关系已确认。', status: 'proposal-only；endToEndReady=false；confirmed 0/6' },
  { routeId: 'R08', from: 'P-203', to: ['P-204'], what: 'SX-4-4 客观题候选 25 道 / E04-E05 证据向量', forP209: 'P-209 客观草约经适配器进入同一 quiz_attempt 证据信封；候选未合入 active，P-209 无正式证据落点。', status: 'candidate；endToEndReady=false' },
  { routeId: 'R09', from: 'P-204', to: ['P-210'], what: '真实次日回炉与证据续接', forP209: '回炉闭环与次日证据的正式归宿；P-209 本地 passed 回炉不得外部重开，真实次日证据缺失前保持 NOT_READY。', status: 'blocked；endToEndReady=false' },
  { routeId: 'R10', from: 'P-201', to: ['P-210'], what: '六科今日链 todayPlan 接入（演练 PASS 6/6，正式落卡 0/6）', forP209: '今日计划同源消费与 emptyState 空窗口径的接入参考；P-209 为独立专项，不占六科落卡。', status: 'pending-adoption；endToEndReady=false' },
  { routeId: 'R12', from: 'P-200', to: ['P-209'], what: 'P-201/P-204/P-206/P-208 → P-209 接口协作只读索引（4 owner/25 文件）', forP209: '本通道的直接入口；P-200 仅只读索引与参考适配器，不验收、不写 P-209 文件。', status: 'handoff-index-ready；外部消费未由 P-200 核验' },
  { routeId: 'R13', from: 'P-203', to: ['P-210'], what: 'active 客观题证据入口', forP209: '掌握只认 active 客观证据；P-209 自评主观题留本地，不进 auto 证据，六科 active 客观题当前为 0。', status: 'blocked；endToEndReady=false' },
];

const p200SharedKeys = [
  { key: 'subject', meaning: '学科代码 SX/WL/HX/SW/YW/YY（adapter 另含空串）', forP209: 'P-209 题关系与证据信封 refs.subject 必须命中；P-206 unassigned 6 条不当六科。', constraint: 'P-200 adapter SUBJECTS 含空串；P-203 校验 refs.subject 合法。', evidence: 'adapter-p209-interface.mjs#SUBJECTS；查询台 sharedKeys' },
  { key: 'unitId', meaning: '学习单元/节 ID（如 SX-4-4）', forP209: 'P-204 taskId=<unitId>-relearn；P-209 错题按 P-401 unitId（缺则 secId）分组。', constraint: 'adapter 取 relation.unitId 或 relation.secId；无关系 E_QUESTION_RELATION。', evidence: 'adapter-p209-interface.mjs#groupWrongQuestionsByUnit；查询台 sharedKeys' },
  { key: 'questionId', meaning: '题号（GK2026-* 等）', forP209: 'P-203 refs.questionId、P-204 relearnTask.questionIds、P-209 reviewTask.questionIds 的共同键；todayPlan item 不携带。', constraint: '必须由 P-401 正式题关系注入 subject/secId/typeId/unitId/level；fixture 3 条仅自检。', evidence: '查询台 sharedKeys[questionId]；selftest-report.json#fixtureNotice' },
  { key: 'examId', meaning: '试卷/整卷 ID（如 p209-v15-en-exam-20261231）', forP209: 'P-209 本地状态键；适配器放入 localOnly 与 droppedUnregistered，不进 P-203 信封 refs。', constraint: '未登记字段不得作为正式派生依赖。', evidence: 'adapter-p209-interface.mjs#adaptAttemptToP203' },
  { key: 'cardId', meaning: 'P-206 考法/知识卡 ID（P206-EXAM-*）', forP209: 'v1 索引 byKnowledgeCardId/byP206RecordId 可查；825 卡为知识级，非题级覆盖。', constraint: '候选卡不得直接当方法卡工具；题卡映射 0 确认。', evidence: '查询台 sharedKeys[cardId]；v1 数据互通索引.json#indexes' },
  { key: 'taskId', meaning: '学习任务 ID（<unitId>-relearn；todayPlan item.taskId）', forP209: 'P-209 从 todayPlan R2 项回查 P-204 队列的唯一稳定键；R2 项 taskId 沿用队列 id。', constraint: 'P-204 source=relearn、P-201 投影 source=dueQueue；同一 taskId 不重复。', evidence: 'relearn-path.mjs#relearnTask/toTodayPlanItems；todayPlan-contract-v0.3.md' },
  { key: 'source', meaning: '任务/项目来源枚举（分域）', forP209: 'P-209 本地 p209-v*-exam 仅 localOnly；外写必须投影为 P-204 relearn / P-201 dueQueue。', constraint: '禁止把 p209-v8-exam 等本地 source 写进 P-204/P-201 枚举。', evidence: 'adapter-p209-interface.mjs#projectP209ReviewTask；查询台 sharedKeys[source]' },
  { key: 'evidenceMode', meaning: '证据模式 auto/self（P-203 refs.evidenceMode）', forP209: 'P-209 客观草约必须 auto；自评 self 不走客观适配器、不进 P-203。', constraint: '顶层 evidenceMode 拒收，只放 refs.evidenceMode。', evidence: 'adapter-p209-interface.mjs#adaptAttemptToP203；ICD-P1 hardRules' },
  { key: 'methodologyStatus', meaning: 'P-209 真题方法卡状态词表（pending-deep-card 等 5 态）', forP209: 'P-200 协作台只读快照；有卡≠已核，v7/v9/v10/v13/v14 共 149 卡全 draft。', constraint: '禁止用 283 导引方法名/819 卡名子串自动填充。', evidence: '查询台 sharedKeys[methodologyStatus]；p209-method-cards-bridge 总桥 JSON' },
  { key: 'reviewStatus', meaning: '方法卡复核状态 draft/verified/needs-repair', forP209: 'P-200 方法卡回顾投影桥只读消费；五版 149 卡 verified=0。', constraint: 'review 对象 status=draft 不等于 verified；P-200 不替 P-209 改状态。', evidence: '查询台 sharedKeys[reviewStatus]；P209接口适配说明.md#23:00 增补' },
];

const p200Buses = [
  { id: 'B1', name: '今日计划总线', path: 'P-208 / P-204 → P-201 todayPlan v0.4 → P-210 六科今日链', status: 'contract-and-rehearsal-pass / adoption-pending', blockers: ['P-204 未切 v0.4 严格口径复跑', '五科补丁正式采用 PENDING 0/2', '六科落卡 0/6'], relatedRoutes: ['R01', 'R02', 'R03', 'R10', 'R11'] },
  { id: 'B2', name: '证据与回炉总线', path: 'P-203 objective_attempt/evidence → P-204 回炉 → P-201 todayPlan / P-210', status: 'candidate-and-controlled-only', blockers: ['25 道候选未合入 active', '六科 active 客观题 0', '无真实次日证据'], relatedRoutes: ['R08', 'R09', 'R13'] },
  { id: 'B4', name: '考法/题卡总线', path: 'P-206 exam-structured 825 → P-300/P-401/P-209 导出；P-206→P-210 题卡映射提案', status: 'provider-ready / mapping-proposal-only', blockers: ['题卡映射 0 已确认 / 12 候选', '六科 exam chain 0/6、active 客观题 0', '应用接入归 P-300/P-401 主线'], relatedRoutes: ['R06', 'R07'] },
  { id: 'B5', name: '阶段包总线', path: 'P-208 stage-pack v0.1 → P-201/P-204 / P-210 六科', status: 'contract-sample-pass / adoption-pending', blockers: ['五科补丁未正式采用', '六科落卡 0/6；YW/YY/HX/SW 示例 scope 空'], relatedRoutes: ['R03', 'R11'] },
  { id: 'B6', name: '应试专项承接总线', path: 'P-201/P-204/P-206/P-208 → P-200 只读索引 → P-209 独立应试专项', status: 'handoff-index-ready / external-consumption-unverified', blockers: ['P-200 不做 P-209 验收、不写 P-209 文件', 'P-209 消费结果未由本窗核验'], relatedRoutes: ['R12'] },
];

// ---------- p200Inventory：P-200 侧已建成的桥/适配器/覆盖单/查询台（只列名与作用） ----------
const p200Inventory = {
  adapters: [
    {
      name: 'P-209 接口参考适配器（shouzhong/p200/p209-adapter-reference/v0.1）',
      path: '学业工作台/盘点/项目体系/回执/P-200/p209-interface-adapter/adapter-p209-interface.mjs',
      functions: ['validateP203Event', 'adaptAttemptToP203', 'groupWrongQuestionsByUnit', 'toP204RelearnTask', 'toP201TodayPlanItem', 'projectP209ReviewTask', 'AdapterError（带 code 拒绝）'],
      consumesFromP209: ['客观题 quiz_attempt 草约（refs.questionId/evidenceMode、value.self/correct/result、at/ts）', '本地整卷 reviewTask（id/questionIds/reasonCode/status/dueDate/passedAt/nextDue/source；本地字段仅 localOnly）', 'context.questionRelations（必须 P-401 正式题关系注入；自检 fixture 仅占位）'],
      selftest: { passed: 29, total: 29 },
      selftestNote: 'selftest-report.json 现场哈希与基线一致；本轮未重跑 selftest-p209-adapter.mjs。',
      status: 'reference-only / selftest-pass / 未写 P-203/P-204/P-201、未合入应用',
    },
    {
      name: 'v7/v9/v10 方法卡回顾投影桥（共用 project-p209-v7-review.mjs）',
      path: '学业工作台/盘点/项目体系/回执/P-200/p209-v7-review-bridge/',
      functions: ['v7 回顾校准接口探针', 'v9 化学回顾投影探针', 'v10 生物回顾投影探针', '共用回顾任务投影（pending/failed 状态守卫）', 'v7 投影自检脚本'],
      consumesFromP209: ['v7 数学/v9 化学/v10 生物方法卡与 review 对象（独立 localStorage 键的导出快照）'],
      selftest: null,
      selftestNote: '目录含 check/selftest 脚本；本轮未重跑，不臆造计数；P209接口适配说明.md 23:00 增补转述五版方法卡总桥 checker PASS 31/31。',
      status: 'read-only-bridge；缺 P-401 关系 E_QUESTION_RELATION、全 passed 时 EMPTY_QUEUE；fixture 单条仅形状可投影（fixture-only）',
    },
    {
      name: 'v11 生物整卷安全投影桥（project-v11-safe.mjs，--exam-id 可复用 v12）',
      path: '学业工作台/盘点/项目体系/回执/P-200/p209-v11-exam-bridge/',
      functions: ['extract-p209-v11-drafts.mjs 客观/主观分流提取', 'probe-p200-p209-v11-exam.mjs 只读探针', 'project-v11-safe.mjs 安全投影 CLI（不写 P-201/203/204/209）', 'check-project-v11-safe.mjs / check-p200-p209-v11-exam.mjs'],
      consumesFromP209: ['v11 questions.json、evidence/runtime-evidence.json、方法卡 JSON、index.html'],
      selftest: { passed: 13, total: 13 },
      selftestNote: 'P209接口适配说明.md 22:28 增补转述 check-project-v11-safe.mjs PASS 13/13；本轮未重跑。',
      status: 'read-only-bridge；v11 回炉 passed 被 E_REVIEW_STATUS 拒绝（held=1/actionable=0）',
    },
    {
      name: 'v12 化学整卷适配桥',
      path: '学业工作台/盘点/项目体系/回执/P-200/p209-v12-exam-bridge/',
      functions: ['extract-p209-v12-drafts.mjs 客观/主观分流提取', 'probe-p200-p209-v12-exam.mjs 只读探针', 'check-v12-safe-baseline.mjs / check-p200-p209-v12-exam.mjs'],
      consumesFromP209: ['v12 questions.json、build-report.json、runtime-evidence.json、方法卡 JSON'],
      selftest: { passed: 31, total: 31 },
      selftestNote: 'P209接口适配说明.md 22:28 增补转述探针/校验 PASS 31/31；本轮未重跑。',
      status: 'read-only-bridge；空 P-401 关系 15/15 E_QUESTION_RELATION，HX-01 单条 fixture 1/15（fixture-only）；安全投影 BLOCKED_ON_P401_RELATIONS',
    },
    {
      name: 'v7/v9/v10/v13/v14 五版方法卡回顾投影总桥',
      path: '学业工作台/盘点/项目体系/回执/P-200/p209-method-cards-bridge/',
      functions: ['五版 149 卡/596 工具选项/111 review 对象汇总投影', 'build/check-p200-p209-method-cards-matrix.mjs', 'v13 语文、v14 英语投影探针'],
      consumesFromP209: ['v7 数学 19、v9 化学 19、v10 生物 22、v13 语文 22、v14 英语 67 方法卡与 review 对象'],
      selftest: { passed: 31, total: 31 },
      selftestNote: 'P209接口适配说明.md 23:00 增补转述 checker PASS 31/31；本轮未重跑。',
      status: 'read-only-bridge；149/149 draft、verified=0；缺关系 5/5 E_QUESTION_RELATION、全 passed 5/5 EMPTY_QUEUE；与 P-206 名称字面审计仅 1 精确同名+5 包含候选，confirmed=false',
    },
    {
      name: 'v15 英语 67 题 / v16 语文 22 题整卷适配桥（通用提取+安全投影）',
      path: '学业工作台/盘点/项目体系/回执/P-200/p209-v15-v16-exam-bridge/',
      functions: ['extract-p209-v15-v16-drafts.mjs（choice/fill/duanju 客观；short/essay 主观自评）', 'probe-p200-p209-v15-v16-exam.mjs', 'project-p209-v15-v16-safe.mjs 通用安全投影 CLI（--profile v15|v16）', 'build-safe-baselines.mjs', 'check-p200-p209-v15-v16-exam.mjs'],
      consumesFromP209: ['v15/v16 questions.json、build-report.json、evidence/runtime-evidence.json、app.js、data/method-cards-*.json、index.html'],
      selftest: { passed: 44, total: 44 },
      selftestNote: 'README-v15英语v16语文整卷适配桥.md 记录 44 项断言 PASS 44/44；本轮未重跑。',
      status: 'read-only-bridge；BLOCKED_ON_P401_RELATIONS_EXTRACTOR_READY_STATUS_GUARD_ENFORCED：v15 65/65、v16 10/10 客观草约 E_QUESTION_RELATION；passed review held=1/actionable=0；主观自评仅本地',
    },
    {
      name: 'P-209×P-401 题关系覆盖单 + 160 题补关系工作表（含物理剩余 14 题 CSV）',
      path: '学业工作台/盘点/项目体系/回执/P-200/p209-p401-relation-coverage/20261230-P200-P209-P401题关系覆盖单.json',
      functions: ['build-p200-p209-p401-relation-coverage.mjs', 'check-p200-p209-p401-relation-coverage.mjs', 'collect-p200-p401-relations-from-worklist.mjs', 'preview-p200-p209-p401-relations.mjs', '160 题工作表 CSV / 物理剩余 14 题 CSV / 现成 active 快照'],
      consumesFromP209: ['P-209 六科题库 163 题（bankInventory 核对）', 'P-401 live 题关系快照（active 3 条）'],
      selftest: null,
      selftestNote: '本轮仅现场哈希与读取 summary；未重跑 checker。覆盖单 summary：149 方法卡题中 mappedActive=3、pendingRelations=146；全量 163 题口径 3/163。',
      status: 'snapshot-2026-12-30；160 题 pending（candidate-not-official）；配套 p401-schema-gap-triage 为 advisory 草案，未写 P-401',
    },
    {
      name: 'P-200 专题互通能力查询台 v0.7（P-209 扫描快照）',
      path: '学业工作台/盘点/项目体系/回执/P-200/topic-interop-console/20261230-P200专题互通能力查询台.json',
      functions: ['13 路由 / 10 共享键 / 6 总线 / 74 gaps / 8 专题快照', 'p209 段内嵌 v7—v16、P-401 覆盖、补丁复核、对接文档索引'],
      consumesFromP209: ['P-209 状态/回执、v7—v16 隔离试跑证据、P-401 覆盖单、补丁包复核结论（只读汇总）'],
      selftest: null,
      selftestNote: 'JSON 快照（generatedAt 2026-12-31T11:49:08+08:00）；本轮用只读解析抽取，未运行其 build/check。',
      status: 'read-only-snapshot；查询台自报 P-209 lastReceipt 已到 v1.3（2026-12-31 11:50），晚于接口协作索引快照',
    },
    {
      name: 'P-200→P-209 接口协作只读索引 v1（4 owner/25 文件）',
      path: '学业工作台/盘点/项目体系/回执/P-200/p200-p209-interface-index/20261230-P200-P209接口协作索引.json',
      functions: ['P-201/P-204/P-206/P-208 四 owner 接口对象、消费提示、notYet 与验证命令登记', '25 文件哈希快照（filesMissing=0）'],
      consumesFromP209: ['不消费 P-209 数据；仅登记 P-201/P-204/P-206/P-208 对 P-209 的协作接口'],
      selftest: { passed: 133, total: 133 },
      selftestNote: '查询台 B6 转述 check-p200-p209-interface-index PASS 133/133；本轮未重跑。索引 generatedAt=2026-12-30T19:56:00+08:00。',
      status: 'handoff-index-ready；P-209 独立后 P-200 不做验收、不写 P-209 文件',
    },
    {
      name: 'P-200 专题互通路由 ↔ P-501 ICD 总表对齐 v0.1',
      path: '学业工作台/盘点/项目体系/回执/P-200/p501-icd-alignment/20261230-P200-P501接口总表对齐.json',
      functions: ['14 ICD 覆盖判定（covered 3/partial 5/missing 5）', '13 路由矩阵阶段登记', 'ICD-P1—P4 四条提案与 ICD-01/02/03/04 四条修订提案'],
      consumesFromP209: ['P-209 相关路由 R06/R08/R09/R12/R13 与 ICD-01/02/04/06 登记'],
      selftest: null,
      selftestNote: '提案性质，未改 P-501 ICD 总表（P-501 v0.3 为 2026-12-30 12:05 静态冻结表）。',
      status: 'proposal-only；端到端 Ready 0/13（对齐文件 summary.coverageStatement）',
    },
    {
      name: 'P-209 v2-split 最小补丁包只读复核（patch-review + isolated-review 两目录）',
      path: '学业工作台/盘点/项目体系/回执/P-200/p209-v2split-patch-isolated-review/20261231-P200-P209v2split隔离补丁包只读复核.json',
      functions: ['69 文件候选补丁包只读复核与证据哈希比对', '8 项 required-fix 裁定（5 direct fixed / 3 boundary-deferred）', '隔离复核 checker 与基线预检'],
      consumesFromP209: ['回执/P-209/补丁包-v2split（候选，69 文件）与正式 v2-split 45 文件哈希（只读）'],
      selftest: { passed: 29, total: 29 },
      selftestNote: '查询台 gaps[73] 转述隔离复核 checker PASS 29/29、候选包 68/68 断言；本轮未重跑。',
      status: 'PATCH_V1_SCOPE_CLOSED_5_DIRECT_3_BOUNDARY_DEFERRED；正式 v2-split 未合入（4 个接入文件哈希未改）；F-ADAPTER-02/F-EVENT-06/F-DUE-07 边界推迟：不发 P-203 事件、不写 P-204/P-201、不伪造关系',
    },
  ],
  alreadyDone: [
    '参考适配器 + 29/29 自检：事件适配、P-203 字段校验与拒绝、按 unitId 分组、P-204 relearnTask、P-201 R2/dueQueue 投影、passed 状态守卫、AdapterError 错误码。',
    'v7/v9/v10 方法卡回顾投影桥、v11/v12 整卷安全投影桥、v13/v14 五版方法卡总桥（149 卡，checker 31/31）、v15/v16 英语语文整卷提取与安全投影（44/44）。',
    'P-401 题关系覆盖单（live active 3/163、160 待补）+ 160 题补关系工作表 + schema 缺口分诊、五题优先补关系建议、语文英语整科建节草案、owner 总决策板（均 advisory，未写 P-401）。',
    '专题互通查询台 v0.7、P-200→P-209 接口协作只读索引（4 owner/25 文件，133/133 转述）、P-501 ICD 对齐 v0.1（14 ICD/13 路由/4 提案/4 修订）。',
    'v2-split 最小补丁包两轮只读复核：8 项 required-fix 中 5 项直接关闭、3 项边界推迟，未代合入；P-209 本地 due/status/nextDue 全程只留 localOnly。',
    '另有 P-209 接口需求应答单（p209-interface-response）、对接协作台（p209-collab）、做题方法论接口包（p209-method-interop）与方法卡素材供给包（p209-method-supply）等只读协作材料。',
  ],
  p209V2DoesNotRedo: [
    '不重写/不复制 P-200 参考适配器、v7—v16 各版本桥、覆盖单、查询台与接口索引；本通道只按路径只读消费并登记指针。',
    '不重建 P-204 dueQueue/回炉与次日证据引擎，不重建 P-201 todayPlan 校验器，不代采用五科补丁、不写今日计划。',
    '不生产或确认 P-401 题关系：160 条候选关系仅 candidate-not-official（163 条隔离包），不伪造 secId/typeId/unitId/level，不把 fixture 自检映射当正式关系。',
    '不复制 v1 数据互通索引与学习吸收层正文；P-209 学习内容唯一事实源为 v1 data，v2 只放 ID、指针与消费规则。',
    '不写 P-200/P-201/P-203/P-204/P-206/P-401、v1、content、应用、状态与回执（本通道目录除外）；不执行 git add/commit。',
    '不把 P-209 本地 dueDate/status/passedAt/nextDue/source 外写 P-204/P-201；已 passed 的回炉任务不重复投影（E_REVIEW_STATUS）。',
  ],
};

// ---------- todayPlan 通道专属块 ----------
const todayPlan = {
  schema: 'workbench/today-plan/v0（示例文件声明；契约文档版本 v0.4）',
  contractVersion: 'v0.4',
  contractVersionsRetained: ['v0.1', 'v0.2', 'v0.3', 'v0.4'],
  topLevelFields: [
    'date(YYYY-MM-DD，必填，禁止内部取系统今天)',
    'capacityMin(number，必填)',
    'subjectName(string，必填)',
    'sliceTitle(string，必填)',
    'items[](array，必填；仅全顺延日与空窗日允许 [])',
    'deferred[](array，必填；顺延项结构同 items 且必带 deferredReason)',
    'source{id,version}(object，必填，阶段包标识)',
    'passLine{text,rule}(object，可选)',
    'judgement(object，可选，掌握判断快照只读引用)',
    'emptyState(object，仅空窗日 items=[] 且 deferred=[] 时必填；reason ∈ NO_NEXT_UNIT_SINGLE_SLICE/ALL_DONE/NO_ELIGIBLE_TASK，另带 title/message，nextStep 可选)',
  ],
  itemFields: [
    'unitId* string（学习节/单元，如 SX-4-4）',
    'taskId* string（任务唯一 id；回炉任务沿用队列 id，R2 时形如 <unitId>-relearn）',
    'title* string（用户可见文案）',
    'reasonCode* enum R1|R2|R3|R4|R5',
    'minutes* number（预估分钟；常态 items 之和 ≤ capacityMin）',
    'source? enum dueQueue|slice|stage|self|phasePack（缺省 slice）',
    'overflow? boolean（仅单件 R1 超容例外可为 true）',
  ],
  deferredItemExtraFields: ['deferredReason* enum CAPACITY|USER_DEFERRED|LOWER_PRIORITY'],
  reasonCodeMapping: {
    R1: '回炉到期：P-204 R1_DUE_REVIEW（含 stale）→ R1 + source=dueQueue；单件 R1 超容可 overflow=true',
    R2: '证据缺口：P-204 R2_RELEARN → R2 + source=dueQueue（当前节客观证据未过关/待回炉重做；不享 overflow 例外）',
    R3: '下一步：R3_NEXT_STEP → R3 + source=slice',
    R4: '阶段包任务：R4_NEW_UNIT → R4 + source=phasePack，taskId=nextUnit.firstTask.taskId、unitId=nextUnit.unitId',
    R5: '自主加练：容量有余且无更高优先级',
  },
  r2DueQueue: {
    reasonCode: 'R2',
    source: 'dueQueue',
    fieldsFromP204: [
      'relearnTask.taskId = <unitId>-relearn',
      'relearnTask.unitId / kind="relearn" / reasonCode="R2_RELEARN" / reasonLabel="错题回炉" / title / shortTitle',
      'relearnTask.minutes = max(5, min(20, pendingQuestionIds.length×3))',
      'relearnTask.questionIds（任务层携带题号；P-204 toTodayPlanItems 投影到 todayPlan 时丢弃）',
      'relearnTask.source="relearn" / due=context.today（任务出现当天，不取本地 dueDate）/ href',
      'deriveDueQueue() 读模型 shouzhong/due-queue/v1：{schema, unitId, items, reasonCode, reasonText, nextDue, pendingQuestionIds}',
      'P-201 todayPlan item 实际投影仅六字段：{unitId, taskId, title, reasonCode:"R2", minutes, source:"dueQueue"}',
    ],
    mappingEvidence: [
      '学业工作台/盘点/项目体系/回执/P-204/relearn-path.mjs:157-173（relearnTask）',
      '学业工作台/盘点/项目体系/回执/P-204/relearn-path.mjs:198-256（deriveDueQueue）',
      '学业工作台/盘点/项目体系/回执/P-204/relearn-path.mjs:372-386（toTodayPlanItems 六字段投影）',
      '学业工作台/盘点/项目体系/回执/P-201/todayPlan-contract-v0.3.md（R2 语义定稿与 items 字段表）',
    ],
  },
  carriesQuestionIds: false,
  carriesQuestionIdsEvidence: [
    'todayPlan-contract-v0.3.md「items[] 字段」表仅列 unitId/taskId/title/reasonCode/minutes/source/overflow，无 questionIds；v0.4 仅新增顶层 emptyState，未改 items 字段。',
    'P-204 候选 toTodayPlanItems（relearn-path.mjs:383）输出对象仅六键，questionIds 在投影时被丢弃。',
    'P-200 参考适配器 toP201TodayPlanItem 同样只输出六键（adapter-p209-interface.mjs:155-169）。',
    'todayPlan.example.json 两个 R3 示例项均无 questionIds（现场解析核对）。',
    '落差说明：P-204《错题回炉最小路径.md》§2.3 与接口表曾把 questionIds 列为进入 todayPlan.items 的字段（设计期望），与 P-201 v0.3/v0.4 正式接口稿及候选投影实现不一致，记为契约落差（见 G-P201-01），本通道不代改。',
  ],
  p209PointerRule: 'P-209 v2 回炉接口桥消费 todayPlan 时：把 reasonCode=R2 且 source=dueQueue 的 item 视为回炉入口，以 item.taskId（R2 时约定为 <unitId>-relearn）与 item.unitId 为键回查题号，不得从 title 文案解析题号，也不得假定 item 带 questionIds。',
  p209PointerRuleDetail: {
    lookupChain: [
      '① 首选（未来）：P-204 dueQueue 读模型按 unitId/taskId 回查 pendingQuestionIds 与 items[].questionIds（候选 relearn-path.mjs，未合入、待命，当前无运行态出口）。',
      '② 次选（未来）：按 unitId 聚合 P-203 auto 客观事件（refs.unitId + refs.questionId + value.correct/result）重建错题集合；P-203 候选未合入 active、六科 active 客观题 0，当前不可用。',
      '③ 关系前置：任何题号→secId/typeId/unitId/level 的补全都必须来自 P-401 正式题关系；缺失时适配器 E_QUESTION_RELATION 原子拒绝，P-209 不得自造。',
      '④ 内容侧：拿到 questionId（如 GK2026-YY-01）后，用 v1 数据互通索引 indexes.byQuestionId 取 P-209 题目学习卡/回忆单元（这是学习内容，不是回炉队列）。',
      '⑤ 状态守卫：P-209 本地 reviewTask 仅 status=pending/failed 可投影；passed 等状态 E_REVIEW_STATUS 拒绝，本地 dueDate/status/passedAt/nextDue/source 只留 localOnly，不回写 P-204/P-201。',
    ],
    currentAvailability: 'none-runtime：todayPlan 仅有契约+示例+校验器（应用接线未落地）；P-204 候选未合入且无真实次日证据；P-203 active=0；P-401 live 关系 3/163。当前可做的只有只读契约对齐与 fixtureOnly 演练，不得声称已接通。',
    gapId: 'G-P201-01',
  },
  example: todayExample,
  exampleNote: '原样摘自 todayPlan.example.json（v0.1 形状，v0.4 校验器保留该合法示例；两项均为 R3/slice，非 R2）。本通道未构造 R2 示例冒充官方数据；R2 投影形状见 r2DueQueue.fieldsFromP204 与 P-200 适配器。',
};

// ---------- gaps（≤8） ----------
const gaps = [
  {
    id: 'G-P201-01',
    title: 'todayPlan item 不携带 questionIds，P-209 回炉桥无法从计划项直接定位错题（契约落差）',
    detail: 'P-201 v0.3/v0.4 items 字段表与 P-204 候选 toTodayPlanItems、P-200 适配器投影均只有 unitId/taskId/title/reasonCode/minutes/source 六字段；而 P-204 设计稿《错题回炉最小路径.md》§2.3/接口表曾期望 items 带 questionIds。P-209 只能凭 taskId=<unitId>-relearn/unitId 回查 P-204 dueQueue（pendingQuestionIds）或 P-203 事件，二者当前均无运行态出口。',
    severity: 'P0',
    evidence: [
      '学业工作台/盘点/项目体系/回执/P-201/todayPlan-contract-v0.3.md',
      '学业工作台/盘点/项目体系/回执/P-204/relearn-path.mjs:372-386',
      '学业工作台/盘点/项目体系/回执/P-204/错题回炉最小路径.md:70-90,129',
      '学业工作台/盘点/项目体系/回执/P-200/p209-interface-adapter/adapter-p209-interface.mjs:155-169',
    ],
  },
  {
    id: 'G-P401-01',
    title: 'P-401 正式题关系 live 仅 3/163，P-209 客观证据与按单元回炉全量被 E_QUESTION_RELATION 阻断',
    detail: '覆盖单：全量 163 题 mappedActive=3、pendingRelations=160（160 条候选关系在隔离包内，candidate-not-official，未落库）；v15 英语 65/65、v16 语文 10/10 客观草约空关系被拒，v8/v11/v12 同构。缺 secId/typeId/unitId/level 时适配器不伪造；语文/英语 89 题尚无学科 schema（整科建节仅 advisory 草案）。',
    severity: 'P0',
    evidence: [
      '学业工作台/盘点/项目体系/回执/P-200/p209-p401-relation-coverage/20261230-P200-P209-P401题关系覆盖单.json',
      '学业工作台/盘点/项目体系/回执/P-200/p401-candidate-merge-pack-isolated/candidate-question-relations-163.json',
      '学业工作台/盘点/项目体系/回执/P-200/p209-v15-v16-exam-bridge/README-v15英语v16语文整卷适配桥.md',
    ],
  },
  {
    id: 'G-P204-01',
    title: 'P-204 回炉候选待命未合入主线，真实次日证据缺失，且未切 todayPlan v0.4 严格口径复跑',
    detail: 'check-relearn-path-result.json 89/89 全部来自注入/控制测试（realNextDay 无真实写入，realWriteOn1228 为历史回放）；P-204 状态待命、按父级验收归档不再排活，合入归 P-401/主线；查询台 R01/R02/B1 记录 P-204 第六棒切 v0.4 复跑未做。P-209 不得把候选当已上线，也不得用模拟结果充真实次日证据。',
    severity: 'P1',
    evidence: [
      '学业工作台/盘点/项目体系/回执/P-204/check-relearn-path-result.json',
      '学业工作台/盘点/项目体系/回执/P-200/topic-interop-console/20261230-P200专题互通能力查询台.json#gaps[0,6,7,8,22,24,25,48]',
      '学业工作台/盘点/项目体系/回执/P-200/p200-p209-interface-index/20261230-P200-P209接口协作索引.json#entries[P-204]',
    ],
  },
  {
    id: 'G-P201-02',
    title: 'todayPlan 无运行态消费出口：应用接线未落地、六科正式采用 0/6、五科补丁 PENDING 0/2',
    detail: 'P-201 契约 v0.4 与校验器就绪（据接口索引快照 exit 0 PASS），但真实应用消费仍需主线单写者落地；查询台 B1/B5 记录六科今日链演练 PASS 6/6 但正式落卡 0/6、P-208/P-201 五科补丁 --check PENDING 0/2（隔离自测 13/13）。P-209 v2 目前只能按契约只读对齐，无真实 todayPlan 实例可消费（example 为测试夹具）。',
    severity: 'P1',
    evidence: [
      '学业工作台/盘点/项目体系/回执/P-201/todayPlan-contract-v0.4.md',
      '学业工作台/盘点/项目体系/回执/P-200/p200-p209-interface-index/20261230-P200-P209接口协作索引.json#entries[P-201]',
      '学业工作台/盘点/项目体系/回执/P-200/topic-interop-console/20261230-P200专题互通能力查询台.json#buses[B1,B5]',
    ],
  },
  {
    id: 'G-P203-01',
    title: 'P-203 客观证据候选未合入 active（25 道候选、六科 active 客观题 0），信封字段尚待登记',
    detail: 'objective-attempt.mjs 为 v0.1-draft；refs.evidenceMode、value.gradedBy/answerRuleVersion/response 在 P-200 适配器中标注 pendingRegistrationUsed，正式写库前须等 learning-evidence.json 下一版登记；P-209 自评主观题（v15 作文 2、v16 主观 12 等）p203Eligible=false，仅本地。',
    severity: 'P1',
    evidence: [
      '学业工作台/盘点/项目体系/回执/P-203/candidates/objective-attempt.mjs',
      '学业工作台/盘点/项目体系/回执/P-200/p209-interface-adapter/P209接口适配说明.md#2.1',
      '学业工作台/盘点/项目体系/回执/P-200/p501-icd-alignment/20261230-P200-P501接口总表对齐.json#proposals[ICD-P1]',
    ],
  },
  {
    id: 'G-P206-01',
    title: '825 张考法卡无 A 题级挂接，题卡映射 0/6 确认；ICD-04 渲染器待合入且 P-206 自检曾现源哈希漂移',
    detail: 'exam-structured 卡只有 cardId 粒度，无 questionId/secId/questionRef；P-206→P-210 12 个题卡候选全 proposed；825 知识卡不等于 P-209 164 真题覆盖。ICD 对齐 icdNotes 另记 P-206 check-exam-structured live 59/60、44 文件源哈希不一致（P-206 侧自修，本通道只读不改）。',
    severity: 'P1',
    evidence: [
      '学业工作台/盘点/项目体系/回执/P-200/p200-p209-interface-index/20261230-P200-P209接口协作索引.json#entries[P-206]',
      '学业工作台/盘点/项目体系/回执/P-200/p501-icd-alignment/20261230-P200-P501接口总表对齐.json#icdNotes[ICD-04]',
      '学业工作台/盘点/项目体系/回执/P-200/topic-interop-console/20261230-P200专题互通能力查询台.json#routes[R06,R07]',
    ],
  },
  {
    id: 'G-SOURCE-DRIFT-01',
    title: 'SOURCE_DRIFT（快照时效）：接口索引/ICD 对齐停在 2026-12-30 晚，查询台为 12-31 11:49 快照，P-209 已到 v1.3；另有 P-206 源哈希不一致线索',
    detail: '本通道所有 sources[] 现场 sha256 与 _基线-pins.json 一致（无文件被改）；但内容时效存在漂移：p200-p209-interface-index generatedAt=2026-12-30T19:56:00+08:00（25 文件），ICD 对齐基于 P-501 v0.3 12:05 冻结表（其 boundaryWarnings 已声明未含晚间 P-206 完成、P-209 v7/v8 等变化），查询台 generatedAt=2026-12-31T11:49:08+08:00 且 p209.lastReceipt 已指向 v2-split 补丁 v1.3（第四十五棒，11:50）。引用时以 pinned 哈希与 owner 最新状态为准；P-206 live check 59/60、44 文件哈希不一致为跨项目源漂移线索，未代改。',
    severity: 'P2',
    evidence: [
      '学业工作台/盘点/项目体系/回执/P-200/p200-p209-interface-index/20261230-P200-P209接口协作索引.json#generatedAt',
      '学业工作台/盘点/项目体系/回执/P-200/p501-icd-alignment/20261230-P200-P501接口总表对齐.json#boundaryWarnings',
      '学业工作台/盘点/项目体系/回执/P-200/topic-interop-console/20261230-P200专题互通能力查询台.json#generatedAt,p209.lastReceipt',
    ],
  },
  {
    id: 'G-P209-01',
    title: 'P-209 本地回炉任务多为 passed，当前无可行动作；本地 due/status/nextDue 不得外写',
    detail: 'v11/v12/v15/v16 回炉 reviewTask 均为 status=passed（dueDate 2026-12-31、nextDue 2027-01-02），投影时被 E_REVIEW_STATUS 拒绝、提取器 held=1/actionable=0；v15/v16 安全投影基线 adapted=0/rejected 65、10。P-209 若要产生新的 R2 任务，需新的客观答错证据且先过 P-401 正式关系；本地 dueDate 与 P-204 due=context.today 口径不得混淆（F-DUE-07 边界推迟项）。',
    severity: 'P2',
    evidence: [
      '学业工作台/盘点/项目体系/回执/P-200/p209-v15-v16-exam-bridge/README-v15英语v16语文整卷适配桥.md',
      '学业工作台/盘点/项目体系/回执/P-200/p209-interface-adapter/adapter-p209-interface.mjs#projectP209ReviewTask',
      '学业工作台/盘点/项目体系/回执/P-200/topic-interop-console/20261230-P200专题互通能力查询台.json#p209.v15.bridge,p209.v16.bridge',
    ],
  },
];

// ---------- proposals（≤6，to 限定 P-200/P-201/P-203/P-204/P-206/P-401） ----------
const proposals = [
  {
    id: 'PR-P204-01',
    to: 'P-204',
    title: '为 dueQueue 增加稳定只读回查出口，按 taskId/unitId 返回 pendingQuestionIds（候选合入时）',
    ask: '在 relearn-path 候选合入主线时，保留 deriveDueQueue() 的 dueQueue.pendingQuestionIds 与 items[].questionIds 只读形状，并提供按 todayPlan item.taskId（<unitId>-relearn）/unitId 回查的查询入口；在 P-201 契约升级前，作为 P-209 v2 回炉桥的题号来源，避免从 title 解析。',
    why: 'todayPlan item 六字段不含 questionIds（G-P201-01），P-209 拿到 R2 计划项后无法定位错题；P-204 任务层本就携带 questionIds，只需只读暴露，不新增队列、不改变 due 口径。',
    evidence: [
      '学业工作台/盘点/项目体系/回执/P-204/relearn-path.mjs:157-173,198-256,372-386',
      '学业工作台/盘点/项目体系/回执/P-204/错题回炉最小路径.md:92-115,129',
    ],
    priority: 'P0',
  },
  {
    id: 'PR-P401-01',
    to: 'P-401',
    title: '优先把 P-209 整卷客观题关系从候选转 active（先 v15/v16 错题，再全量 160）',
    ask: '按 P-200 覆盖单与 160 题工作表审定 subject/secId/typeId/unitId/level：可直接映射 5 题（HX-02/HX-05/SW-04/SW-07/WL-05）与 5 题部分可用决策单先行；语文/英语 89 题按整科建节草案（12 节/33 类型）走 schema 建设。候选合并包 160 条在 P-401 审定前保持 candidate-not-official，不得直接当 live。',
    why: 'live 仅 3/163，v15 65/65、v16 10/10 客观草约被 E_QUESTION_RELATION 原子拒绝，P-203 证据与 P-204 按单元回炉两条链同时被卡（G-P401-01）。',
    evidence: [
      '学业工作台/盘点/项目体系/回执/P-200/p209-p401-relation-coverage/20261230-P200-P209-P401题关系覆盖单.json',
      '学业工作台/盘点/项目体系/回执/P-200/p401-candidate-merge-pack-isolated/candidate-question-relations-163.json',
      '学业工作台/盘点/项目体系/回执/P-200/topic-interop-console/20261230-P200专题互通能力查询台.json#p209.p401SchemaGap,p401FollowUps',
    ],
    priority: 'P0',
  },
  {
    id: 'PR-P201-01',
    to: 'P-201',
    title: 'todayPlan 契约评估在 R2 项增加可选 questionIds/relearnTaskId，并推进 v0.4 应用接线',
    ask: '① 评估 v0.5：R2/dueQueue 类 item 增加可选 questionIds（或仅 relearnTaskId 关联 P-204 队列），与 P-204 设计稿 §2.3 对齐；未升级前在契约中明确“item 不含题号，按 taskId 回查 P-204”。② 推动 v0.4 空窗日与校验器在主线应用落地、五科补丁正式采用（当前 PENDING 0/2），让 P-209 有运行态同源计划可读。',
    why: '契约层缺口使任何消费方都无法只凭 todayPlan 定位回炉内容（G-P201-01/G-P201-02）；单一源原则要求 P-209 不另算今日任务，字段补齐比旁路复制队列更符合边界。',
    evidence: [
      '学业工作台/盘点/项目体系/回执/P-201/todayPlan-contract-v0.3.md',
      '学业工作台/盘点/项目体系/回执/P-201/todayPlan-contract-v0.4.md',
      '学业工作台/盘点/项目体系/回执/P-200/p200-p209-interface-index/20261230-P200-P209接口协作索引.json#entries[P-201]',
    ],
    priority: 'P1',
  },
  {
    id: 'PR-P203-01',
    to: 'P-203',
    title: '推进客观题证据信封合入 active 并登记 evidenceMode/gradedBy 等字段，开放 P-209 auto 草约消费',
    ask: '将 25 道候选客观题证据走合入流程（E04/E05），在 learning-evidence.json 下一版登记 refs.evidenceMode、value.gradedBy/answerRuleVersion/response；明确 P-209 草约经 P-200 参考适配器转换后的六键信封为合法输入，自评事件仍留本地。',
    why: 'P-209 客观题（v15 65 条、v16 10 条等）目前无正式证据落点，掌握判定不能来自 P-209 自评或 P-200 参考实现（G-P203-01）。',
    evidence: [
      '学业工作台/盘点/项目体系/回执/P-203/candidates/objective-attempt.mjs',
      '学业工作台/盘点/项目体系/回执/P-200/p209-interface-adapter/selftest-report.json',
      '学业工作台/盘点/项目体系/回执/P-200/p501-icd-alignment/20261230-P200-P501接口总表对齐.json#proposals[ICD-P1]',
    ],
    priority: 'P1',
  },
  {
    id: 'PR-P206-01',
    to: 'P-206',
    title: '复核 12 个题卡映射候选并补 P-209 真题题级考法挂接口径；修复自检源哈希漂移线索',
    ask: '对 P-210 六节 12 个 proposed 题卡候选逐条复核确认/驳回（禁止方法名子串自动填充）；明确 P-209 GK2026-* 真题题级考法关系是否走同一 mapping 与 P-401 题关系前置；排查 check-exam-structured live 59/60 的 44 文件哈希不一致并复跑。',
    why: '825 张考法卡仅知识级可消费，题级映射 0 confirmed；P-209 v2 学习吸收层的 byP206RecordId 只能到考点卡，题→考点正式关系仍待 P-401/P-206（G-P206-01）。',
    evidence: [
      '学业工作台/盘点/项目体系/回执/P-200/p200-p209-interface-index/20261230-P200-P209接口协作索引.json#entries[P-206]',
      '学业工作台/盘点/项目体系/回执/P-200/p501-icd-alignment/20261230-P200-P501接口总表对齐.json#icdNotes[ICD-04]',
      '学业工作台/盘点/项目体系/回执/P-209/互通/v1/data/数据互通索引.json',
    ],
    priority: 'P1',
  },
  {
    id: 'PR-P200-01',
    to: 'P-200',
    title: 'owner 状态变更后刷新 P-209 接口协作索引与查询台快照；P-209 v2 消费结果仅做只读兼容复核',
    ask: '在 P-201/P-204/P-206/P-208 契约或 P-401 关系状态变化后重跑 p200-p209-interface-index build 与 topic-interop-console，使索引覆盖 P-209 v1.3 之后的接口事实；P-209 v2 通道消费发现的字段落差（如 questionIds）可回传 P-200 做一次只读兼容审查，但 P-200 不验收 P-209、不写 P-209 文件。',
    why: '现索引停在 2026-12-30 19:56、ICD 对齐基于 12:05 冻结表，查询台虽到 12-31 11:49 仍为快照；跨项目引用需要新鲜度与漂移留痕（G-SOURCE-DRIFT-01）。',
    evidence: [
      '学业工作台/盘点/项目体系/回执/P-200/p200-p209-interface-index/20261230-P200-P209接口协作索引.json#generatedAt',
      '学业工作台/盘点/项目体系/回执/P-200/topic-interop-console/20261230-P200专题互通能力查询台.json#p209.lastReceipt',
      '学业工作台/盘点/项目体系/回执/P-200/p501-icd-alignment/20261230-P200-P501接口总表对齐.json#boundaryWarnings',
    ],
    priority: 'P2',
  },
];

const channel = {
  schema: 'p209/interop-v2/channel-v1',
  channel: 'p200-p201',
  title: 'P-200 学习运行 / P-201 todayPlan 接口侧只读消费与对齐（ICD·路由·既有桥·今日计划字段级核对）',
  generatedAt: '2027-01-01T09:30:00+08:00',
  status: 'ready-for-consumption',
  owner: 'P-209 应试专项',
  v1Baseline: v1BaselineObj,
  sources,
  summary: {
    icdsTotal: 14,
    icdsForP209: entries.length,
    icdRowsForP209: 3,
    icdProposalsForP209: 4,
    routesTotal: 13,
    routesForP209: p200Routes.length,
    sharedKeysTotal: 10,
    sharedKeysForP209: p200SharedKeys.length,
    busesTotal: 6,
    busesForP209: p200Buses.length,
    adaptersCount: p200Inventory.adapters.length,
    sourcesCount: sources.length,
    entriesCount: entries.length,
    gapsCount: gaps.length,
    proposalsCount: proposals.length,
    todayPlanCarriesQuestionIds: false,
    p401LiveActiveRelations: '3/163',
    p209ExamBridgesBlockedOnP401: ['v15 英语 65/65 客观草约 E_QUESTION_RELATION（fixture 单条 1/65）', 'v16 语文 10/10 客观草约 E_QUESTION_RELATION（fixture 单条 1/10）'],
    endToEndReadyRoutes: 0,
    note: 'icdsTotal=P-501 ICD v0.3 对齐文件 summary.icdTotal（14）；icdsForP209=本通道收录条目（3 条正式 ICD 行 ICD-01/02/04 + 4 条 ICD-P 提案）；routesForP209 从 13 条路由中收录 10 条（排除 P-205 深链 R04/R05 与 P-208 六科采用 R11，R03 已覆盖阶段包→todayPlan）。',
  },
  entries,
  p200Routes,
  p200SharedKeys,
  p200Buses,
  p200Inventory,
  todayPlan,
  howToConsume: {
    lookupKeys: [
      'todayPlan item：reasonCode=R2 + source=dueQueue 识别回炉项；taskId 约定 <unitId>-relearn，unitId 为学习节',
      'P-204 dueQueue 读模型：unitId/taskId → pendingQuestionIds、items[].questionIds（候选，未合入）',
      'P-203 客观事件：refs.questionId / refs.unitId / refs.secId / refs.typeId + value.correct/result/self（active 未合入）',
      'P-401 题关系：questionId → subject/secId/typeId/unitId/level（live 3/163；160 候选 candidate-not-official）',
      'v1 索引：indexes.byQuestionId[GK2026-*]、byKnowledgeCardId、byP206RecordId[P206-EXAM-*]',
      'P-200 路由：R01/R02/R03/R06/R08/R09/R10/R12/R13（见 p200Routes）；总线 B1/B2/B4/B5/B6',
    ],
    pointerTo: [
      'P-201 契约：学业工作台/盘点/项目体系/回执/P-201/todayPlan-contract-v0.4.md（v0.3 为字段与 R2 语义来源）',
      'P-204 候选：学业工作台/盘点/项目体系/回执/P-204/relearn-path.mjs（relearnTask/deriveDueQueue/toTodayPlanItems）',
      'P-200 参考适配器：学业工作台/盘点/项目体系/回执/P-200/p209-interface-adapter/adapter-p209-interface.mjs',
      'P-200 接口索引：学业工作台/盘点/项目体系/回执/P-200/p200-p209-interface-index/20261230-P200-P209接口协作索引.json',
      'P-209 v1 内容：学业工作台/盘点/项目体系/回执/P-209/互通/v1/data/数据互通索引.json 与 学习吸收层.json',
      'P-401 覆盖：学业工作台/盘点/项目体系/回执/P-200/p209-p401-relation-coverage/20261230-P200-P209-P401题关系覆盖单.json',
    ],
    examples: [
      '读今日计划：JSON.parse(todayPlan.example.json)；R2 项判定 reasonCode==="R2" && source==="dueQueue"，其 taskId 形如 SX-4-4-relearn；item 无 questionIds，禁止从 title 正则抽题号。',
      '回查题号（未来运行态）：以 taskId/unitId 查 P-204 proposeNextDayPlan 结果 dueQueue.pendingQuestionIds；当前候选未合入，查询不到时按缺口 G-P201-01/G-P204-01 处理，不得伪造。',
      '题关系缺失：调用 P-200 适配器投影时收到 E_QUESTION_RELATION 即对象级拒绝；selftest 内 GK2026-SX-* 映射均为 fixtureOnly，不能用于正式接线。',
      '学习内容查询：拿到 GK2026-YY-01 后用 v1 indexes.byQuestionId 取题目学习卡与回忆单元（内容侧），与回炉队列（P-204）是两条链，不得互相替代。',
      '状态守卫：P-209 本地 reviewTask.status=passed 时 projectP209ReviewTask 抛 E_REVIEW_STATUS；v11/v12/v15/v16 实测 held=1/actionable=0，不得重复入队。',
    ],
  },
  boundary: {
    reads: [
      'P-200：p501-icd-alignment、topic-interop-console、p209-interface-adapter、p200-p209-interface-index、p209-p401-relation-coverage、p401-candidate-merge-pack-isolated（仅只读）',
      'P-201：todayPlan-contract-v0.3/v0.4、todayPlan.example.json（只读）',
      'P-204：relearn-path.mjs、错题回炉最小路径.md、check-relearn-path-result.json（只读候选）',
      'P-203：candidates/objective-attempt.mjs（只读候选）',
      'P-209 v1：数据互通索引.json、学习吸收层.json（只读基线）',
    ],
    doesNotDo: [
      '不写 P-200/P-201/P-203/P-204/P-206/P-401 任何文件、状态、回执、content、应用与契约；本通道只写 channels/p200-p201/。',
      '不重写 P-200 已有适配器/各版本桥/覆盖单/查询台/接口索引，不复制 v1 学习正文。',
      '不生产 P-401 正式题关系、不伪造 secId/typeId/unitId/level 与题关系；160 条候选仅 candidate-not-official，fixture 仅 fixtureOnly。',
      '不重建 P-204 回炉/dueQueue 引擎或 P-201 todayPlan 校验器，不代采用五科补丁、不代合入 v2-split、不做 git 操作。',
      '不把 P-209 本地 dueDate/status/passedAt/nextDue/source 外写 P-204/P-201；不把模拟/注入测试结果当作真实次日证据。',
    ],
  },
  gaps,
  proposals,
};

const outPath = path.join(__dirname, 'channel.json');
fs.writeFileSync(outPath, JSON.stringify(channel, null, 2) + '\n', 'utf8');

// 自检：重新解析 + 输出摘要
const reparsed = JSON.parse(fs.readFileSync(outPath, 'utf8'));
console.log('CHANNEL_BUILD_OK', rel(path.relative(repoRoot, outPath)));
console.log('bytes=', fs.statSync(outPath).size);
console.log('sources=', sources.length, 'entries=', entries.length, 'routes=', p200Routes.length,
  'adapters=', p200Inventory.adapters.length, 'gaps=', gaps.length, 'proposals=', proposals.length);
console.log('summary=', JSON.stringify(reparsed.summary));
