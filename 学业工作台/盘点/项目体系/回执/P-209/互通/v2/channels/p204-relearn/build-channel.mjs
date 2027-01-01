/* P-209 互通 v2 · p204-relearn 通道复现脚本
 * 只读：仓库内 P-204/P-201/P-200/P-209-v1 源文件与 _基线-pins.json
 * 只写：本目录 channel.json
 * 运行：node 学业工作台/盘点/项目体系/回执/P-209/互通/v2/channels/p204-relearn/build-channel.mjs
 * 口径：只做接口形状与只读解析；不排期、不写 dueQueue/回炉任务/状态、不重建 P-204 引擎。
 */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));

function findRepoRoot(start) {
  let d = start;
  for (let i = 0; i < 12; i += 1) {
    if (existsSync(join(d, '学业工作台', '盘点', '项目体系'))) return d;
    const parent = dirname(d);
    if (parent === d) break;
    d = parent;
  }
  throw new Error('未找到仓库根（应含 学业工作台/盘点/项目体系）');
}
const root = findRepoRoot(here);
const repoPath = (rel) => join(root, ...rel.split('/'));

function hashFile(rel) {
  const buf = readFileSync(repoPath(rel));
  return { path: rel, bytes: buf.length, sha256: createHash('sha256').update(buf).digest('hex') };
}

const pinsPath = resolve(here, '..', '_基线-pins.json');
const pins = JSON.parse(readFileSync(pinsPath, 'utf8'));
const pinMap = new Map(pins.files.map((f) => [f.path, f]));

const sourceRels = [
  ['学业工作台/盘点/项目体系/回执/P-209/互通/v1/data/数据互通索引.json', 'v1 数据互通索引（164 题/卡片索引；题号与 P-401 关系状态只读基线）'],
  ['学业工作台/盘点/项目体系/回执/P-209/互通/v1/data/学习吸收层.json', 'v1 学习吸收层（164 张 questionLearningCards：spacing/errorClinic/retrievalPrompts/fadeProtocol，正文唯一源）'],
  ['学业工作台/盘点/项目体系/回执/P-204/relearn-path.mjs', 'P-204 候选纯函数模块（relearnTask/deriveDueQueue/reviewTaskOf/proposeNextDayPlan/toTodayPlanItems 源码出处；候选未合入）'],
  ['学业工作台/盘点/项目体系/回执/P-204/错题回炉最小路径.md', 'P-204 错题回炉最小路径设计与字段表（候选，未并入产品）'],
  ['学业工作台/盘点/项目体系/回执/P-204/check-relearn-path-result.json', 'P-204 check 结果（89/89 PASS）与 keyObserved 实测形状证据'],
  ['学业工作台/盘点/项目体系/回执/P-201/todayPlan-contract-v0.4.md', 'P-201 todayPlan 契约 v0.4（空窗日 emptyState；items/reasonCode 定义同 v0.3）'],
  ['学业工作台/盘点/项目体系/回执/P-201/todayPlan-contract-v0.3.md', 'P-201 todayPlan 契约 v0.3（items[] 字段表；R1/R2→dueQueue 映射定稿）'],
  ['学业工作台/盘点/项目体系/回执/P-201/todayPlan.example.json', 'P-201 todayPlan 示例（items 最小形状，无 source 字段旧例）'],
  ['学业工作台/content/learning/question-map.json', 'P-401 live 题→单元/题型映射（entries；GK2026-SX-06=SX-4-2/SX-4-2-T2 status=active，2026-12-25；GK2026 题关系 live active 共 3 条：SX-06/SX-13/SX-19）'],
  ['学业工作台/content/learning/admission-status.json', 'P-401 准入状态（statuses["GK2026-SX-06"].status=active，与 question-map 互证；全库 statuses 另有其他内容类型 active 32 条）'],
  ['学业工作台/盘点/项目体系/回执/P-200/p401-candidate-merge-pack-isolated/candidate-question-relations-163.json', 'P-200 P-401 候选关系包 163 条（其中 SX-06/SX-13/SX-19 三条已转 live active，其余 160 条仍 candidate-not-official；候选包本身不是 live 状态源）']
];

const sources = sourceRels.map(([path, role]) => {
  const cur = hashFile(path);
  const pin = pinMap.get(path);
  if (!pin) throw new Error('源不在基线 pins 中，禁止列入 sources: ' + path);
  if (pin.bytes !== cur.bytes || pin.sha256 !== cur.sha256) {
    throw new Error('基线哈希漂移 SOURCE_DRIFT: ' + path + '\n  now=' + cur.bytes + ' ' + cur.sha256 + '\n  pin=' + pin.bytes + ' ' + pin.sha256);
  }
  return { ...cur, role };
});

const v1Index = sources.find((s) => s.path.endsWith('数据互通索引.json'));
const v1Learn = sources.find((s) => s.path.endsWith('学习吸收层.json'));

// fixture 题号必须真实存在于 v1 索引
const indexJson = JSON.parse(readFileSync(repoPath(v1Index.path), 'utf8'));
const fixtureQids = ['GK2026-SX-06', 'GK2026-SX-01'];
for (const qid of fixtureQids) {
  if (!indexJson.indexes?.byQuestionId?.[qid]) throw new Error('fixture 题号在 v1 索引不存在: ' + qid);
}

const p204Src = '学业工作台/盘点/项目体系/回执/P-204/relearn-path.mjs';
const p201v3 = '学业工作台/盘点/项目体系/回执/P-201/todayPlan-contract-v0.3.md';
const p201v4 = '学业工作台/盘点/项目体系/回执/P-201/todayPlan-contract-v0.4.md';

const fixtureRelearnTask = {
  fixtureOnly: true,
  note: '形状样例（非 P-204 产出、非排期）：questionIds 取 v1 数据互通索引真实题号 GK2026-SX-06/GK2026-SX-01（均为 objective-auto 单选题，索引可查）；unitId 仍用占位「单位-示例」，因为本 fixture 是跨题形状演示、不绑定具体题关系（SX-01 并无 live 单元关系）。事实口径（2027-01-01 主窗复核并经本通道直读 live 源核实）：GK2026-SX-06→SX-4-2/SX-4-2-T2 已是 P-401 live active（question-map.json entries[386] status=active、statusUpdatedAt=2026-12-25，admission-status.json statuses["GK2026-SX-06"] 互证；GK2026 题关系 live active 共 3 条：SX-06/SX-13/SX-19）；v1 数据互通索引 links.p401QuestionRelation.status=pending-official 是 v1 未读 P-401 live 的旧口径，不代表当前状态。P-200 候选关系包 163 条中 3 条与 live active 重叠，其余 160 条仍为 candidate-not-official。minutes=6 仅为 N=2 套用 max(5,min(20,2N)) 的公式演示；due 留空，不代表任何到期日。',
  taskId: '单位-示例-relearn',
  unitId: '单位-示例',
  kind: 'relearn',
  reasonCode: 'R2_RELEARN',
  reasonLabel: '错题回炉',
  title: '回炉：重做 2 道客观错题（自动判分）',
  shortTitle: '错题回炉',
  minutes: 6,
  questionIds: ['GK2026-SX-06', 'GK2026-SX-01'],
  source: 'relearn',
  due: '',
  href: ''
};

const fixtureDueQueue = {
  fixtureOnly: true,
  note: '形状样例（非 P-204 产出、非排期）：schema 与 12 个返回字段按 deriveDueQueue 返回形（relearn-path.mjs L243-256）占位；reasonCode/reasonText 逐字取自 DUE_REASON.DQ_HAS_RELEARN 与 DUE_REASON_TEXT（L16、L27）；items[0] 为 fixtureRelearnTask 的副本。',
  schema: 'shouzhong/due-queue/v1',
  today: '',
  unitId: '单位-示例',
  items: [JSON.parse(JSON.stringify(fixtureRelearnTask))],
  reasonCode: 'DQ_HAS_RELEARN',
  reasonText: '有客观错题待回炉，进 nextDay todayPlan（R2_RELEARN）',
  nextDue: '',
  pendingQuestionIds: ['GK2026-SX-06', 'GK2026-SX-01'],
  reviewQueue: [],
  stale: false,
  judgementState: '',
  passedAt: ''
};

const fixtureTodayPlanR2Item = {
  fixtureOnly: true,
  note: '形状样例（非 P-201 产出）：由 fixtureRelearnTask 按 toTodayPlanItems（relearn-path.mjs L372-386）与 P-201 v0.3 映射（L49-54）换算；输出仅 6 字段，questionIds 不随 item 携带（carriesQuestionIds=false）。',
  unitId: '单位-示例',
  taskId: '单位-示例-relearn',
  title: '回炉：重做 2 道客观错题（自动判分）',
  reasonCode: 'R2',
  minutes: 6,
  source: 'dueQueue'
};

const channel = {
  schema: 'p209/interop-v2/channel-v1',
  channel: 'p204-relearn',
  title: 'P-204 回炉与次日变化接口侧只读消费：relearnTask / dueQueue / R1 复习任务形状与 R2→todayPlan 映射',
  generatedAt: '2027-01-01T09:30:00+08:00',
  status: 'ready-for-consumption',
  owner: 'P-209 应试专项',
  v1Baseline: {
    数据互通索引: { path: v1Index.path, bytes: v1Index.bytes, sha256: v1Index.sha256 },
    学习吸收层: { path: v1Learn.path, bytes: v1Learn.bytes, sha256: v1Learn.sha256 }
  },
  sources,
  summary: {
    entries: 5,
    entryKinds: { shape: 3, mapping: 1, policy: 1 },
    fieldsDocumented: { relearnTask: 12, dueQueue: 12, reviewTask: 13, todayPlanItemOutput: 6 },
    samples: 3,
    sources: sources.length,
    gaps: 8,
    proposals: 5,
    fixtureQuestionIdsVerifiedInV1Index: fixtureQids,
    v1QuestionLearningCards: 164,
    v1SpacingUniform: { stepsDays: [1, 3, 7, 14, 30], resetOnWrong: true, engineConsumer: 'P-204 dueQueue', cards: 164 },
    p204CheckResult: { passed: 89, total: 89, failed: 0, at: '2026-12-30T04:42:07.429Z', realNextDay: '待核：未取到真实次日证据（check-relearn-path-result.json realNextDay.evidence）' },
    schedules: {
      p204CandidateIntervalsDays: [1, 3, 7, 14],
      p204CandidateSourceLine: `${p204Src}#L8 INTERVALS；L261-269 intervalScheduleFromPass`,
      p209SuggestedStepsDays: [1, 3, 7, 14, 30],
      scheduleOwner: 'P-204（P-209 只给建议，不排期）'
    },
    candidateStatus: 'P-204 状态=待命（2026-12-30 归档）；relearn-path.mjs 为候选纯函数，未合入产品/主线（状态/P-204.json parentAcceptance.gaps）',
    p401Live: {
      activeGkQuestionRelations: 3,
      activeIds: ['GK2026-SX-06', 'GK2026-SX-13', 'GK2026-SX-19'],
      activeMapping: {
        'GK2026-SX-06': { secId: 'SX-4-2', typeId: 'SX-4-2-T2', status: 'active', statusUpdatedAt: '2026-12-25' },
        'GK2026-SX-13': { secId: 'SX-5-4', typeId: 'SX-5-4-T2', status: 'active', statusUpdatedAt: '2026-12-25' },
        'GK2026-SX-19': { secId: 'SX-3-2', typeId: 'SX-3-2-T1', status: 'active', statusUpdatedAt: '2026-12-25' }
      },
      liveSources: ['学业工作台/content/learning/question-map.json#entries（status=active）', '学业工作台/content/learning/admission-status.json#statuses'],
      v1IndexCaliber: 'v1 数据互通索引 links.p401QuestionRelation.status=pending-official 为 v1 未读 P-401 live 的旧口径，未随 live 刷新（本通道不改 v1）',
      candidatePack: { total: 163, overlapWithLiveActive: 3, candidateOnly: 160, caliber: 'candidate-not-official' }
    }
  },
  entries: [
    {
      id: 'relearnTaskShape',
      kind: 'shape',
      name: 'P-204 relearnTask（错题回炉任务项）',
      from: `${p204Src}#relearnTask（export function，L157-173）`,
      fields: [
        { name: 'taskId', type: 'string', required: true, example: '单位-示例-relearn', note: '约定 `<unitId>-relearn`；toTodayPlanItems 按 taskId 去重（L376-377），P-201 完成事件按此匹配 done。', sourceLine: 160 },
        { name: 'unitId', type: 'string', required: true, example: '单位-示例', note: '来自 deriveDueQueue 入参 unitId（L198）；P-209 侧无正式 questionId→unitId 关系，fixture 用占位。', sourceLine: 161 },
        { name: 'kind', type: "'relearn'（常量）", required: true, example: 'relearn', note: '任务种类固定值；区别于 review / objective-check / new-unit。', sourceLine: 162 },
        { name: 'reasonCode', type: "'R2_RELEARN'（常量）", required: true, example: 'R2_RELEARN', note: 'P-204 内部原因码；映射进 P-201 todayPlan 时换算为 R2（见 r2ToTodayPlan）。', sourceLine: 163 },
        { name: 'reasonLabel', type: 'string', required: true, example: '错题回炉', note: '中文原因标签，用户可见。', sourceLine: 164 },
        { name: 'title', type: 'string', required: true, example: '回炉：重做 2 道客观错题（自动判分）', note: '模板「回炉：重做 N 道客观错题（自动判分）」，N=pending.length。', sourceLine: 165 },
        { name: 'shortTitle', type: 'string', required: true, example: '错题回炉', note: '短标题。', sourceLine: 166 },
        { name: 'minutes', type: 'number', required: true, example: 6, note: '公式 max(5, min(20, N×3))：N=1→5、N=2→6、N=25→20（check F4b 实测 25 题=20 分钟）。', sourceLine: 167 },
        { name: 'questionIds', type: 'string[]', required: true, example: ['GK2026-SX-06', 'GK2026-SX-01'], note: 'pending.slice()：最近一次客观作答判定为 wrong 的题 qid 列表（题级状态机 questionStates L122-155）；无 pending 时 relearnTask 返回 null（L158），不产生空任务。', sourceLine: 168 },
        { name: 'source', type: "'relearn'（常量）", required: true, example: 'relearn', note: 'P-204 任务来源标记；经 toTodayPlanItems 映射后 todayPlan item.source 统一为 dueQueue（L382）。', sourceLine: 169 },
        { name: 'due', type: 'string（YYYY-MM-DD）|""', required: true, example: '', note: '入参 today 透传（L170）；回炉任务按天到期（pending 即当日），本函数不计算到期日；到期筛选在 deriveDueQueue L217。', sourceLine: 170 },
        { name: 'href', type: 'string', required: true, example: '', note: 'slice.href 透传，缺省空串（L171）；供 P-205 数据互联深链。', sourceLine: 171 }
      ],
      rules: {
        taskId: '<unitId>-relearn',
        minutesRule: 'max(5,min(20,N×3))，N=pending.length',
        questionIdsRule: '仅含最近一次客观作答 verdict=wrong 的 qid；客观证据只认 isObjectiveAttempt（kind=quiz_attempt|objective_attempt、value/refs.evidenceMode=auto 或缺失兼容、self/result=self 排除、须有 questionId 与布尔判定，L68-79）；自评永不进回炉（L4 头注释、L71-75）；pending 为空返回 null（L158）。',
        statusNote: 'relearnTask 本身不含 status/nextDue 字段：题级状态（未答/已过关/需回炉）由 questionStates 从 P-203 客观事件派生（L122-155，不落库），单元判定与 nextDue 由 deriveDueQueue 结合 StagePack 判定与 wb.ReviewEngine.buildQueue 派生（L198-257）。status/nextDue 由证据判定派生，外部（含 P-209）不写、不排期。'
      }
    },
    {
      id: 'dueQueueShape',
      kind: 'shape',
      name: 'P-204 deriveDueQueue 统一 dueQueue 读模型（schema shouzhong/due-queue/v1）',
      from: `${p204Src}#deriveDueQueue（export function，L198-257；返回对象 L243-256）`,
      fields: [
        { name: 'schema', type: 'string', required: true, example: 'shouzhong/due-queue/v1', note: '读模型 schema 标识（L244）。', sourceLine: 244 },
        { name: 'today', type: 'string（YYYY-MM-DD）', required: true, example: '', note: '调用方传入的 today，禁止内部取系统日期（L245）。', sourceLine: 245 },
        { name: 'unitId', type: 'string', required: true, example: '单位-示例', note: '当前学习节/单元 id（L246）。', sourceLine: 246 },
        { name: 'items', type: 'array<relearnTask|reviewTask>', required: true, example: [], note: '非空条目：有客观错题 push relearnTask（L215）；ReviewEngine 到期条目 push reviewTaskOf（L217-218）；空队列必为 [] 且带 reasonCode/reasonText，不伪造复习任务（L194-197 注释）。', sourceLine: 247 },
        { name: 'reasonCode', type: 'enum DUE_REASON（8 码）', required: true, example: 'DQ_HAS_RELEARN', note: '非空三码 DQ_HAS_RELEARN / DQ_HAS_DUE_REVIEW / DQ_HAS_RELEARN_AND_DUE_REVIEW；空五码 DQ_EMPTY_SELF_ONLY / DQ_EMPTY_NO_OBJECTIVE_EVIDENCE / DQ_EMPTY_WAITING_INTERVAL / DQ_EMPTY_INTERVAL_COMPLETE / DQ_EMPTY_NOT_PASSED_NO_PENDING（常量 L10-19，判定 L223-239）。', sourceLine: 248 },
        { name: 'reasonText', type: 'string', required: true, example: '有客观错题待回炉，进 nextDay todayPlan（R2_RELEARN）', note: '中文解释，取自 DUE_REASON_TEXT（L21-30）；DQ_EMPTY_WAITING_INTERVAL 追加「（下一档：YYYY-MM-DD）」（L241）。', sourceLine: 249 },
        { name: 'nextDue', type: 'string（YYYY-MM-DD）|""', required: true, example: '', note: 'reviewQueue 中本 unitId、kind=due、due>today 的最早未来到期日（L220-221）；无则空串。注意现网 ReviewEngine G-07 首档跳天问题（规则缺口.md G-07），候选口径见 spacing 条目。', sourceLine: 250 },
        { name: 'pendingQuestionIds', type: 'string[]', required: true, example: ['GK2026-SX-06', 'GK2026-SX-01'], note: '题级状态机 pending 快照（L214、L251），即 R2 回炉题单；与 items 中 relearnTask.questionIds 同源。', sourceLine: 251 },
        { name: 'reviewQueue', type: 'array', required: true, example: [], note: '透传 wb.ReviewEngine.buildQueue 的 reviewQueue（L204-211、L252）；引擎不可用/抛错时降级为 []（L211）。P-209 只读，不写。', sourceLine: 252 },
        { name: 'stale', type: 'boolean', required: true, example: false, note: 'ReviewEngine stale 列表是否含本 unitId（L209、L253）；间隔走完 >14 天未复测为 STALE。', sourceLine: 253 },
        { name: 'judgementState', type: 'string', required: true, example: '', note: '阶段包判定 state 快照：未学/在学/需回炉/已过关/STALE（L254；来自 judgement.state，L200 附近入参）。', sourceLine: 254 },
        { name: 'passedAt', type: 'string（YYYY-MM-DD）|""', required: true, example: '', note: '首次达标前缀日：stats.passedAt || judgement.passedAt（L200、L255）。注意规则缺口 G-09：错题排在达标前缀之后时 passedAt 被前缀锁定，不等于回炉通过确认日。', sourceLine: 255 }
      ],
      enumCodes: [
        { code: 'DQ_HAS_RELEARN', nonEmpty: true, text: '有客观错题待回炉，进 nextDay todayPlan（R2_RELEARN）', sourceLine: 16 },
        { code: 'DQ_HAS_DUE_REVIEW', nonEmpty: true, text: '有已过关单元到期，进 todayPlan（R1_DUE_REVIEW）', sourceLine: 17 },
        { code: 'DQ_HAS_RELEARN_AND_DUE_REVIEW', nonEmpty: true, text: '同时有回炉与到期复习', sourceLine: 18 },
        { code: 'DQ_EMPTY_SELF_ONLY', nonEmpty: false, text: '只有自评，无客观作答（自评不计掌握），不产生到期或回炉任务', sourceLine: 11 },
        { code: 'DQ_EMPTY_NO_OBJECTIVE_EVIDENCE', nonEmpty: false, text: '无客观作答，也没有已过关单元，不产生到期任务', sourceLine: 12 },
        { code: 'DQ_EMPTY_WAITING_INTERVAL', nonEmpty: false, text: '已过关，下一档到期日未到', sourceLine: 13 },
        { code: 'DQ_EMPTY_INTERVAL_COMPLETE', nonEmpty: false, text: '1/3/7/14 间隔已走完，进入 STALE 观察，无到期任务', sourceLine: 14 },
        { code: 'DQ_EMPTY_NOT_PASSED_NO_PENDING', nonEmpty: false, text: '证据积累中且无错题待回炉', sourceLine: 15 }
      ],
      rules: {
        readModelOnly: 'dueQueue 是只读派生读模型，不新增存储、不新增第二个复习队列；每次从 P-203 客观事件 + ReviewEngine 队列重算（错题回炉最小路径.md §0/§7）。',
        emptyMustExplain: 'items 为空时必须带 reasonCode + reasonText，不给假复习任务（L223-240）。',
        dueOnlyFromReviewEngine: '到期只认 ReviewEngine.buildQueue（L204-211）；回炉只看最近一次客观答错（L214-215），不伪造到期。'
      }
    },
    {
      id: 'relearnReviewShape',
      kind: 'shape',
      name: 'R1_DUE_REVIEW 到期复习任务（reviewTaskOf，模块内部函数未导出）',
      from: `${p204Src}#reviewTaskOf（function，L175-192；无 export；外部经 deriveDueQueue().items 或 proposeNextDayPlan().items 消费）`,
      fields: [
        { name: 'taskId', type: 'string', required: true, example: '单位-示例-review', note: '优先 slice.review.id，否则 `<unitId>-review`（L178）。', sourceLine: 178 },
        { name: 'unitId', type: 'string', required: true, example: '单位-示例', note: '当前单元（L179）。', sourceLine: 179 },
        { name: 'kind', type: 'string', required: true, example: 'review', note: '取 slice.review.kind，缺省 review（L180）；与 relearn 区分。', sourceLine: 180 },
        { name: 'reasonCode', type: "'R1_DUE_REVIEW'（常量）", required: true, example: 'R1_DUE_REVIEW', note: 'P-204 内部码；映射 todayPlan 为 R1 + source=dueQueue（L378-383；v0.3 L51）。', sourceLine: 181 },
        { name: 'reasonLabel', type: 'string', required: true, example: '到期复习', note: '中文标签（L182）。', sourceLine: 182 },
        { name: 'title', type: 'string', required: true, example: '到期复习：<slice.title>', note: '优先 slice.review.title，否则「到期复习：<slice.title>」（L183）。', sourceLine: 183 },
        { name: 'shortTitle', type: 'string', required: true, example: '到期复习', note: 'slice.review.shortTitle || slice.review.title || 到期复习（L184）。', sourceLine: 184 },
        { name: 'minutes', type: 'number', required: true, example: 5, note: 'slice.review.minutes 非 null 时用之，否则默认 5（L185）。', sourceLine: 185 },
        { name: 'source', type: "'reviewQueue'（常量）", required: true, example: 'reviewQueue', note: 'P-204 来源；映射 todayPlan 后为 dueQueue（L382）。', sourceLine: 186 },
        { name: 'due', type: 'string（YYYY-MM-DD）', required: true, example: '2027-01-01', note: '到期条目 dueEntry.due 优先，否则 today，再否则空串（L187）；仅在 deriveDueQueue 筛选 due<=today 后入 items（L217）。', sourceLine: 187 },
        { name: 'intervalIndex', type: 'number', required: true, example: 1, note: '来自到期队列条目 dueEntry.intervalIndex，缺省 0（L188）。', sourceLine: 188 },
        { name: 'stale', type: 'boolean', required: true, example: false, note: 'STALE 监控项为 true（L189）；proposeNextDayPlan 在 judgement.reasonCode=STALE 且 dq.items 为空时可构造 stale=true 的 R1（L313-315）。', sourceLine: 189 },
        { name: 'href', type: 'string', required: true, example: '', note: 'slice.review.href || slice.href || ""（L190）。', sourceLine: 190 }
      ],
      note: '如实记录：reviewTaskOf 未导出，无独立 JSON schema 文件，形状出处为源码 L175-192 与《错题回炉最小路径.md》§2.3（L70-87）。check 实测：2026-12-31 到期产出 SX-4-4-review:R1_DUE_REVIEW，reason=DQ_HAS_DUE_REVIEW（check-relearn-path-result.json keyObserved.dueQueueReasons.due、e2eP203.passed.dueOn20261231，用例 C4a/E5e）；STALE 场景 H4b 产出 R1 且 stale=true。',
      toTodayPlan: { reasonCode: 'R1', source: 'dueQueue', mappingSourceLine: 'relearn-path.mjs L378-383；todayPlan-contract-v0.3.md L49-51' }
    },
    {
      id: 'r2ToTodayPlan',
      kind: 'mapping',
      fromTask: 'relearn',
      reasonCode: 'R2_RELEARN',
      toTodayPlan: {
        reasonCode: 'R2',
        source: 'dueQueue',
        fields: ['unitId', 'taskId', 'title', 'reasonCode', 'minutes', 'source']
      },
      carriesQuestionIds: false,
      from: `${p204Src}#toTodayPlanItems（export function，L372-386；映射 L378-383，输出对象 L383）`,
      fieldMap: [
        { from: 'unitId', to: 'unitId', rule: '原样沿用（L383）；P-201 v0.3 items 表要求必填 string（v0.3 L29）。', sourceLine: 383 },
        { from: 'taskId', to: 'taskId', rule: '原样沿用 `<unitId>-relearn`；同一 taskId 只出现一次，重复项跳过（L376-377）；P-201 契约「回炉任务沿用队列 id」（v0.3 L30）。', sourceLine: 383 },
        { from: 'title', to: 'title', rule: '原样沿用用户可见文案（L383）。', sourceLine: 383 },
        { from: 'reasonCode', to: 'reasonCode', rule: "R2_RELEARN → 'R2'（L379-381）。v0.2 起定稿：R2 名称为「证据缺口」，含当前节客观证据未过关/待回炉重做；v0.3 L8/L52 明确不再映射回 R1。", sourceLine: 380 },
        { from: 'minutes', to: 'minutes', rule: '原样沿用（回炉 5—20 分钟）（L383）。', sourceLine: 383 },
        { from: 'source', to: 'source', rule: "R1_DUE_REVIEW/R2_RELEARN 等到期类统一 'dueQueue'（L382）；P-201 v0.3 source 为可选枚举，dueQueue=P-204 回炉到期（v0.3 L34、L52）。", sourceLine: 382 }
      ],
      droppedFields: ['questionIds', 'due', 'href', 'kind', 'reasonLabel', 'shortTitle', 'intervalIndex', 'stale'],
      droppedFieldsNote: '输出 item 仅 6 字段（L383）：questionIds 不进入 todayPlan item（carriesQuestionIds=false），due/href/stale/intervalIndex 等亦被丢弃。执行端若要取题单或回炉内容，需按 taskId/unitId 回查 P-204 dueQueue 读模型，或经 P-209 v2 回炉接口桥按 questionIds 只读取回（见 proposals）。',
      contractContext: {
        v03: `${p201v3}#L25-54：items[] 字段表（unitId/taskId/title/reasonCode/minutes 必填，source/overflow 可选）与 R1-R4 映射定稿；R2 不享受单件 R1 的 overflow 例外（L52）。`,
        v04: `${p201v4}#L11-30：v0.4 仅新增空窗日 emptyState（items=[] 且 deferred=[] 时必填，reason 含 NO_NEXT_UNIT_SINGLE_SLICE）；其余 items/deferred/reasonCode 定义同 v0.3（L17）；P-204 noNextReason 直接映射 emptyState.reason（L27-30）。R2 映射本身在 v0.4 未改。`,
        example: 'P-201/todayPlan.example.json 为 v0 旧例（items 无 source 字段），仅示最小形状；当前以 v0.3/v0.4 为准。'
      },
      fixtureExample: 'samples.fixtureTodayPlanR2Item（fixtureOnly=true，非 P-201 产出）'
    },
    {
      id: 'spacing',
      kind: 'policy',
      p204Schedule: '排期归 P-204（工程口径由 P-204 决定）：候选模块 INTERVALS=[1,3,7,14]（relearn-path.mjs L8）；intervalScheduleFromPass 从 passedDay 次日起逐档 addDays 生成 {step,intervalDays,due}（L261-269，实测 2026-12-28→12-29/2027-01-01/01-08/01-22，check C3f）。现网 ReviewEngine 另有 G-07：回炉通过当日 mode=relearn 事件被当首档复测，首档由 +1 跳为 +3（规则缺口.md G-07；check C3d/C3g），修复未合入。P-209 不排期、不写 nextDue/dueQueue。',
      p209Suggestion: {
        stepsDays: [1, 3, 7, 14, 30],
        resetOnWrong: true,
        engineConsumer: 'P-204 dueQueue',
        source: '学业工作台/盘点/项目体系/回执/P-209/互通/v1/data/学习吸收层.json#questionLearningCards[*].spacing（164/164 张同构；抽查 GK2026-SX-06）',
        note: '学习吸收建议（非工程排期）：任一档答错回 1 天档（v1 README 第 5 节第 3 条）；30 天档为 P-209 建议，P-204 候选工程间隔表目前仅到 14 天（L8），是否增设 30 天档由 P-204/主线裁决，P-209 不代改。'
      },
      absorptionRules: [
        '先回忆再揭示：retrievalPrompts 4 条提示（识别/判断/排除/检查句），先口头答再展开原文（v1 README §5.1）。',
        '范例渐隐三阶段：完整范例→只看信号自补判断→只看题号空白复述（v1 README §5.2；学习卡 fadeProtocol）。',
        '错因门诊：errorClinic[].symptom/correction/cue，每条错因配纠正检查句（v1 README §5.5）。',
        '信心校准：calibration.beforeScale 0-3 答前、afterRule 答后比较；masteryNote 明示「校准不是掌握；掌握只认 P-200/P-203 的客观证据」，自评永不计掌握（v1 README §5.5）。',
        '交错练习：interleavedSets 35 组，练识别该走哪条判断，不连续刷同族（v1 README §5.4）。'
      ],
      contentPointer: {
        learningCardByQuestionId: '学习吸收层.json#questionLearningCards[?questionId==<GK2026-*>]（spacing/errorClinic/retrievalPrompts/fadeProtocol/calibration/interleaving/fiveStepScaffold）',
        indexByQuestionId: '数据互通索引.json#indexes.byQuestionId[<qid>]（题元数据、judgmentCardId/modelCardId/methodCardId 等指针；题→考点 P-206 无外键 p206KnowledgeCards=[]；题→单元 P-401 live 仅 3 条 active，v1 索引 p401QuestionRelation 仍为 pending-official 旧口径）',
        noCopy: '学习正文唯一源为 v1 学习吸收层.json；本通道只放 ID/指针/规则，不复制正文。'
      }
    }
  ],
  samples: {
    fixtureRelearnTask,
    fixtureDueQueue,
    fixtureTodayPlanR2Item
  },
  howToConsume: {
    lookupKeys: [
      'relearnTask.questionIds / dueQueue.pendingQuestionIds（P-204 题单，qid）',
      'relearnTask.taskId（<unitId>-relearn）/ reviewTask.taskId（<unitId>-review）',
      'relearnTask.unitId / dueQueue.unitId',
      'dueQueue.reasonCode / reasonText / nextDue / stale',
      "todayPlan item.reasonCode（R1/R2）+ item.source='dueQueue'（toTodayPlanItems 输出）"
    ],
    pointerTo: [
      'v1 学习吸收层 questionLearningCards：按 questionId 取 spacing/errorClinic/retrievalPrompts/fadeProtocol（内容唯一源）',
      'v1 数据互通索引 indexes.byQuestionId：按 questionId 取题元数据与卡片 id 指针（其 p401QuestionRelation=pending-official 为旧口径；P-401 live 以 content/learning/question-map.json + admission-status.json 为准，GK 题关系仅 3 条 active）',
      'P-204 relearn-path.mjs：字段名、行号与派生规则的唯一工程出处（候选未合入，以合入后版本为准）',
      'P-201 todayPlan-contract-v0.3.md / v0.4.md：todayPlan 出口契约（items 字段、R1-R4 映射、空窗日）'
    ],
    examples: [
      '收到 kind=relearn / reasonCode=R2_RELEARN 任务：取 questionIds，逐题查 v1 学习吸收层 questionLearningCards 取回炉提示、错因门诊与渐隐步骤；P-209 不回写任务状态。',
      '消费 dueQueue：DQ_HAS_RELEARN 且 items[].kind=relearn 时，按 toTodayPlanItems 同形映射为 todayPlan item {unitId,taskId,title,reasonCode:"R2",minutes,source:"dueQueue"}；questionIds 不随 item 输出，执行端按 taskId/unitId 回查 P-204 或 v2 回炉接口桥。',
      'dueQueue.items=[] 且 reasonCode 为 DQ_EMPTY_*：不造复习任务；reasonText 可供 P-201 空态解释。v0.4 emptyState 仅在 items=[] 且 deferred=[] 且 reason=NO_NEXT_UNIT_SINGLE_SLICE 等时由 P-201 组装，P-204 提供 noNextReason。',
      'spacing 仅作建议：P-204 dueQueue/ReviewEngine 是排期与 nextDue 的唯一消费方；P-209 不计算到期日、不写间隔档。'
    ]
  },
  p204Boundary: {
    engineOwner: 'P-204',
    p209Role: '只提供学习吸收内容与按 questionId 的只读指针（v2 回炉接口桥），不排期、不写 dueQueue/回炉任务/状态',
    consumesFromP209: [
      'questionIds→互通/v2 回炉接口桥（按题只读取回学习卡/错因门诊/提取提示等内容）',
      '间隔建议 stepsDays（仅建议：[1,3,7,14,30]，resetOnWrong=true）'
    ],
    doesNotDo: [
      '不重建回炉/调度/ReviewEngine，不写排期算法或 nextDue',
      '不写 dueQueue、relearnTask、题级状态、掌握状态或 P-203 事件',
      '不改 P-204/P-201/P-200/v1/content/应用/状态 任何文件，不做 git 操作',
      '不复制学习正文（唯一源 v1 学习吸收层.json），不把候选形状宣称为已合入生产形状',
      '不伪造 questionId→unitId/secId/typeId 关系：仅采信 question-map.json/admission-status.json 的 P-401 live active（GK 题 3 条：SX-06/13/19）；其余题关系在 live 确认前不写成正式关系，P-200 候选包未重叠的 160 条仅 candidate-not-official；v1 索引 pending-official 为滞后旧口径，不据此否认 live'
    ],
    readOnlyContext: [
      { path: '学业工作台/盘点/项目体系/回执/P-204/todayPlan-回炉接口对接.md', reason: 'P-204→P-201 候选对接稿（含 v0.2 口径注记；其 §2 旧示例 R2→R1 已被 v0.2/v0.3 更正为 R2→R2）；未列入 v2 基线 pins，仅只读知悉。' },
      { path: '学业工作台/盘点/项目体系/回执/P-204/规则缺口.md', reason: 'G-01—G-09 规则缺口（含 G-06 R2 落读课本、G-07 首档跳天、G-09 passedAt 前缀锁定）；未列入 v2 基线 pins，仅只读知悉。' },
      { path: '学业工作台/盘点/项目体系/状态/P-204.json', reason: '状态=待命（2026-12-30 父级验收归档）；候选未合入 P-401/主线、真实次日证据未取得；状态文件非 v2 基线源，仅只读知悉。' },
      { path: '学业工作台/盘点/项目体系/回执/P-204/check-p204-todayplan-v02-result.json', reason: 'P-204 对齐 v0.2 的 11/11 校验结果（ADV-01 已由 P-201 v0.3 关闭）；未列入 v2 基线 pins，仅只读知悉。' }
    ]
  },
  boundary: {
    reads: sources.map((s) => s.path),
    doesNotDo: [
      '只写 channels/p204-relearn/ 目录（channel.json、README.md、build-channel.mjs）',
      '不改 P-204/P-201/P-200/P-203/P-401/v1/content/应用/状态/_基线-pins.json，不 git',
      '不重建回炉/调度引擎、不写排期算法、不写 dueQueue/任务/状态',
      '不复制 v1 学习正文；fixture 一律 fixtureOnly=true，占位 unitId 不宣称为正式关系（P-401 live active 事实仅在 note/evidence 中按 live 源如实引用）'
    ]
  },
  gaps: [
    {
      id: 'G-P204-01-CANDIDATE-NOT-MERGED',
      title: 'P-204 回炉候选未合入主线，状态待命归档',
      detail: '状态/P-204.json：status=待命、updatedAt=2026-12-30，父级验收结论「通过（规则/候选层与 v0.2 联调）；真实次日未达、未结项；按用户归档决定不再排活」；parentAcceptance.gaps 明列「候选未合入 P-401/主线」「现役 relearn-path 仍宽门槛旧口径，G6 严格候选未合入」。本通道记录的是候选 relearn-path.mjs 形状，不代表应用现役实现；合入后字段/行号可能漂移（SOURCE_DRIFT 需重算）。',
      severity: 'P1'
    },
    {
      id: 'G-P204-02-RELEARN-TASK-NO-CONTENT',
      title: 'relearnTask 只有 questionIds 指针，无学习内容字段',
      detail: 'relearnTask 返回 12 字段（L159-172）不含提示/错因/解析/渐隐内容；错题回炉执行时需另查 P-209 v1 学习吸收层（questionLearningCards.errorClinic/retrievalPrompts/fadeProtocol）或 v2 回炉接口桥。P-204 与 P-209 之间尚无已落地的内容查询契约。',
      severity: 'P1'
    },
    {
      id: 'G-P201-01-ITEM-DROPS-QUESTIONIDS',
      title: 'todayPlan item 映射丢弃 questionIds，且 v0.3/v0.4 items 字段表未列该字段',
      detail: 'toTodayPlanItems 输出仅 unitId/taskId/title/reasonCode/minutes/source 六字段（L383），questionIds/due/href/stale/intervalIndex 均不落 todayPlan；P-201 v0.3 items 字段表（L27-35）无 questionIds（source 为可选枚举），v0.4 仅增 emptyState（L11-15）。若执行端要在 todayPlan 内直接定位回炉题单/内容，目前只能凭 taskId/unitId 回查 P-204 读模型。',
      severity: 'P1'
    },
    {
      id: 'G-P204-03-INTERVAL-14-VS-30',
      title: '间隔档口径不一致：P-204 候选 [1,3,7,14] vs P-209 建议 [1,3,7,14,30]',
      detail: 'P-204 INTERVALS=[1,3,7,14]（L8）与 intervalScheduleFromPass（L261-269）只到 14 天，四档走完进 STALE；P-209 164 张学习卡 spacing 同构建议 [1,3,7,14,30]、resetOnWrong=true、engineConsumer=P-204 dueQueue。30 天档是否采纳、与 STALE 观察如何衔接，归 P-204/主线裁决；P-209 仅建议。另现网 G-07 首档跳 +1 天修复未合入（规则缺口.md G-07；check C3d）。',
      severity: 'P2'
    },
    {
      id: 'G-ID-01-QUESTION-UNIT-MAPPING',
      title: '题号体系未打通且 P-401 live 覆盖仅 3/164，v1 索引口径滞后',
      detail: 'P-204 实测题单为 P-203 候选题号 candidate-SX44-001…025（check-relearn-path-result.json e2eP203v2），P-209 为 GK2026-* 164 题，两套题号尚无映射。P-401 live 关系已起步：question-map.json entries 与 admission-status.json statuses 互证 GK2026-SX-06→SX-4-2/SX-4-2-T2、GK2026-SX-13→SX-5-4/SX-5-4-T2、GK2026-SX-19→SX-3-2/SX-3-2-T1 均为 status=active（statusUpdatedAt=2026-12-25，Q4=A 四项口径复算通过），GK2026 题关系 live active 共 3 条；但 v1 数据互通索引 links.p401QuestionRelation.status 仍为 pending-official，属 v1 未读 P-401 live 的旧口径（本通道只读，不改 v1，需 v1 侧刷新）。P-200 候选关系包 163 条中上述 3 条已与 live 重叠，其余 160 条仍 candidate-not-official，不得当正式关系。164 题中 161 题尚无 live 单元关系，且 candidate-SX44-*→GK2026-* 映射缺失，questionIds 到 unitId 的端到端定位大部分仍无官方外键；fixture 因此继续使用占位 unitId（不绑定具体题关系）。',
      severity: 'P1'
    },
    {
      id: 'G-P204-04-REVIEWTASK-NOT-EXPORTED',
      title: 'R1 reviewTaskOf 未导出且无独立 schema 文件',
      detail: 'reviewTaskOf（L175-192）为模块内部函数，外部只能经 deriveDueQueue().items 或 proposeNextDayPlan().items 间接取得 R1 任务；其 13 字段形状仅见于源码、《错题回炉最小路径.md》§2.3 与 check 结果，缺少独立机器可读 schema，消费方需自行对齐。',
      severity: 'P2'
    },
    {
      id: 'G-P204-05-NO-REAL-NEXTDAY',
      title: '真实次日学习证据未取得，形状仅由注入/受控 fixture 验证',
      detail: 'check-relearn-path-result.json realNextDay.evidence=「待核：未取到真实次日证据」（realMaxDay=2026-12-30，12-28 真实写入 0，B1/B2）；P-204 状态 E06 为 NOT_READY。本通道所有样例均为 fixtureOnly 形状演示，不代表生产数据已跑通。',
      severity: 'P2'
    },
    {
      id: 'G-V2-01-UNPINNED-READONLY-CONTEXT',
      title: '三份 P-204/P-201 上下文文件不在 v2 基线 pins，仅文本引用',
      detail: 'todayPlan-回炉接口对接.md、规则缺口.md、状态/P-204.json（及 check-p204-todayplan-v02-result.json）未列入 channels/_基线-pins.json，本通道 sources[] 只放 pins 内 9 个文件并现场校验哈希；上述文件以 readOnlyContext 路径引用，若其漂移不会被本通道哈希校验捕获，需在合入/复核时人工确认。',
      severity: 'P2'
    }
  ],
  proposals: [
    {
      id: 'P-P204-01-CONTENT-BRIDGE',
      to: 'P-204',
      title: '回炉任务按 questionIds 只读消费 P-209 v2 回炉接口桥取学习内容',
      ask: '建议 P-204 在执行 relearnTask（R2_RELEARN）时，以 questionIds 为键查询 P-209 v2 回炉接口桥（底层为 v1 学习吸收层 questionLearningCards：retrievalPrompts/errorClinic/fadeProtocol/spacing），由桥返回内容指针或正文快照；P-204 不复制正文、不新增内容字段到 dueQueue。请桥侧明确未命中题号（如 candidate-SX44-* 与 GK2026-* 未映射）时的降级（仅展示题面/通用提示）与缓存口径。',
      why: 'relearnTask 仅有 questionIds（L168），无内容字段；P-209 已为 164 题备好错因门诊与提取/渐隐内容，按 ID 只读对接可避免第二份正文与重复劳动（v1 README §5）。',
      evidence: [
        `${p204Src}#L157-173（relearnTask 12 字段无内容）`,
        '学业工作台/盘点/项目体系/回执/P-209/互通/v1/data/学习吸收层.json#questionLearningCards（164 卡，errorClinic/retrievalPrompts/fadeProtocol）',
        '学业工作台/盘点/项目体系/回执/P-209/互通/v1/README.md#5'
      ],
      priority: 'P1'
    },
    {
      id: 'P-P201-01-OPTIONAL-QUESTIONIDS',
      to: 'P-201',
      title: 'todayPlan item 可选透传 questionIds（或 questionRefs）与 p204ReasonCode',
      ask: '建议 P-201 在 todayPlan-contract 后续版本为 items[] 增加可选 questionIds（string[]）与 p204ReasonCode（如 R2_RELEARN/R1_DUE_REVIEW）字段：R2 回炉 item 由 P-204 toTodayPlanItems 透传题单，使今日任务面板/执行端无需反查 dueQueue 即可定位题单与 v2 内容桥；不影响既有 6 必填字段与同 taskId 去重。若暂不扩字段，建议在契约中明确「questionIds 经 taskId/unitId 回查 P-204」的官方回查路径。',
      why: '现映射输出仅 6 字段（relearn-path.mjs L383），questionIds 在映射中被丢弃；v0.3 items 字段表（L27-35）与 v0.4（L17 沿用）均无该字段，执行端定位回炉内容存在断链。',
      evidence: [
        `${p204Src}#L372-386（toTodayPlanItems 输出 L383）`,
        `${p201v3}#L25-35（items[] 字段表无 questionIds）`,
        `${p201v4}#L17（v0.4：items 定义同 v0.3）`
      ],
      priority: 'P1'
    },
    {
      id: 'P-P204-02-SPACING-30D',
      to: 'P-204',
      title: '裁决是否采纳 P-209 学习吸收建议的 30 天间隔档（[1,3,7,14,30]）',
      ask: '请 P-204/主线评估把候选间隔表由 [1,3,7,14]（L8）扩展为 [1,3,7,14,30] 或给出不采纳理由（如 STALE 观察窗口/容量约束）；若采纳，需同步 intervalScheduleFromPass（L261-269）、check-relearn-path 期望值（C3f/E5d）与《错题回炉最小路径.md》§4。P-209 仅提供建议与 resetOnWrong=true 语义，不代改排期。',
      why: 'P-209 164 张学习卡 spacing 同构建议 1/3/7/14/30 天、答错回 1 天档（v1 README §5.3）；与 P-204 候选工程表相差最后一档，且现网 G-07 首档跳天尚未修复，合入时宜一并定口径。',
      evidence: [
        `${p204Src}#L8（INTERVALS=[1,3,7,14]）、L261-269`,
        '学业工作台/盘点/项目体系/回执/P-209/互通/v1/data/学习吸收层.json#questionLearningCards[*].spacing（164/164）',
        '学业工作台/盘点/项目体系/回执/P-204/规则缺口.md#G-07'
      ],
      priority: 'P2'
    },
    {
      id: 'P-P204-03-MERGE-DRIFT',
      to: 'P-204',
      title: '候选合入主线后回写形状变更，便于 v2 通道重算哈希与字段表',
      ask: 'P-204 归档待命期间本通道按候选 relearn-path.mjs 只读对齐；若后续重启合入（含 G-06 R2 真题单、G-07 间隔首档、M-01—M-05 补丁、ADV-01 严格执行），请在合入后通知 P-209 互通侧，以便重算 sources 哈希、更新字段行号与 check 数字；若合入改变 toTodayPlanItems 输出字段，需同步 P-201 契约。',
      why: '状态/P-204.json 记录候选未合入、现役为宽门槛旧口径；本通道 sources 哈希锁定当前候选版本，合入即可能 SOURCE_DRIFT。',
      evidence: [
        '学业工作台/盘点/项目体系/状态/P-204.json（status=待命；parentAcceptance.gaps）',
        '学业工作台/盘点/项目体系/回执/P-204/check-relearn-path-result.json（89/89，候选口径）',
        '学业工作台/盘点/项目体系/回执/P-204/候选补丁合入清单.md（M-01—M-05）'
      ],
      priority: 'P1'
    },
    {
      id: 'P-P401-01-ID-MAPPING',
      to: 'P-401',
      title: '推进正式 questionId↔unitId 关系及 P-203 候选题号→GK2026 题号映射',
      ask: '请 P-401 继续推进其余 161 题（164 题中 3 条已 live active）的正式题关系，并在 live 口径变化后同步刷新 P-209 v1 索引的 p401QuestionRelation（当前仍为 pending-official 旧口径）；提供 GK2026-* 题到 unitId/secId/typeId 的官方映射，明确 P-203 candidate-SX44-* 候选题号与正式题库题号的对应关系。覆盖不足前，P-204 回炉题单与 P-209 学习卡按 questionId 直查，无法可靠按 unitId 聚合；fixture 继续使用占位 unitId，不绑定未确认关系。',
      why: 'P-401 live 仅 3 条 GK 题关系 active（SX-06→SX-4-2、SX-13→SX-5-4、SX-19→SX-3-2，question-map.json 与 admission-status.json 互证，2026-12-25）；v1 索引仍标 pending-official 属口径滞后，P-200 候选包 163 条中除这 3 条重叠外其余 160 条仍 candidate-not-official；P-204 实测题号为 candidate-SX44-* 体系，与 GK2026-* 无映射。',
      evidence: [
        '学业工作台/content/learning/question-map.json#entries（GK2026-SX-06 entries[386]、SX-13、SX-19 status=active）',
        '学业工作台/content/learning/admission-status.json#statuses.GK2026-SX-06（status=active，与 question-map 互证）',
        '学业工作台/盘点/项目体系/回执/P-209/互通/v1/data/数据互通索引.json#indexes.byQuestionId.GK2026-SX-06.links.p401QuestionRelation（pending-official 旧口径）',
        '学业工作台/盘点/项目体系/回执/P-200/p401-candidate-merge-pack-isolated/candidate-question-relations-163.json（163 条；3 条与 live 重叠，160 条 candidate-not-official）',
        '学业工作台/盘点/项目体系/回执/P-204/check-relearn-path-result.json#e2eP203v2.sampleIds'
      ],
      priority: 'P1'
    }
  ]
};

const out = JSON.stringify(channel, null, 2) + '\n';
const outPath = resolve(here, 'channel.json');
writeFileSync(outPath, out, 'utf8');

const outBuf = readFileSync(outPath);
const outSha = createHash('sha256').update(outBuf).digest('hex');
console.log('channel.json written:', outPath);
console.log('bytes:', outBuf.length);
console.log('sha256:', outSha);
console.log('entries:', channel.entries.length, '| gaps:', channel.gaps.length, '| proposals:', channel.proposals.length, '| sources:', channel.sources.length, '| samples:', Object.keys(channel.samples).length);
console.log('pin verification: all', sources.length, 'sources match _基线-pins.json');
console.log('fixture qids verified in v1 index:', fixtureQids.join(', '));
