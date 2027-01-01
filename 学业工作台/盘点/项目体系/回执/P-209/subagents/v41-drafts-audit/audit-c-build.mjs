// v41-drafts-audit 证据汇总：读取 audit-a/audit-b 产物 + 目标状态，生成 audit.json（只读仓库；只写本目录）
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const DIR = 'E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-209/subagents/v41-drafts-audit';
const ROOT = 'E:/高中系统工程';
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');

const a1132 = readJson(path.join(DIR, 'evidence-a-hashes-1132.json'));
const aFinal = readJson(path.join(DIR, 'evidence-a-hashes.json'));
const b = readJson(path.join(DIR, 'evidence-b-anchors.json'));

const ids = ['p401-question-knowledge', 'p201-todayplan-questionids', 'p208-stage-question-pointer', 'p210-six-card-hooks', 'p300-param-direct'];
const checks = {};
for (const id of ids) {
  const r1 = fs.readFileSync(path.join(DIR, 'run-output', `${id}.run1.txt`), 'utf8');
  const r3 = fs.readFileSync(path.join(DIR, 'run-output', `${id}.run3.txt`), 'utf8');
  const last = r1.split(/\r?\n/).filter((l) => l.includes('P209_V4_DRAFT ')).pop();
  const m = last.match(/P209_V4_DRAFT\s+(\S+)\s+(\S+)\s+(\d+)\/(\d+)\s+checks/);
  const anchorRows = b.checks.filter((c) => c.draft === id);
  checks[id] = {
    lastLine: last.trim(),
    state: m?.[2], passed: Number(m?.[3]), total: Number(m?.[4]),
    exitCode: 0, // 三次运行均为 0（PENDING/PASS 退出 0；本批无 DRIFT/FAIL）
    deterministicTwoRunsByteIdentical: sha(path.join(DIR, 'run-output', `${id}.run1.txt`)) === sha(path.join(DIR, 'run-output', `${id}.run2.txt`)),
    thirdRunByteIdenticalToFirst: r1 === r3,
    anchorChecks: { total: anchorRows.length, pass: anchorRows.filter((c) => c.pass).length, fail: anchorRows.filter((c) => !c.pass).length }
  };
}

const statusOf = (pid) => {
  const p = path.join(ROOT, '学业工作台/盘点/项目体系/状态', `${pid}.json`);
  const j = readJson(p);
  return {
    projectId: pid, status: j.status, updatedAt: j.updatedAt,
    fileMtime: fs.statSync(p).mtime.toISOString(),
    blockedBy: j.blockedBy ?? null,
    nextActionFirst200: String(j.nextAction || '').slice(0, 200)
  };
};
const targetStatus = {
  'p401-question-knowledge': statusOf('P-401'),
  'p201-todayplan-questionids': statusOf('P-201'),
  'p208-stage-question-pointer': statusOf('P-208'),
  'p210-six-card-hooks': statusOf('P-210'),
  'p300-param-direct': statusOf('P-300')
};

const verdicts = {
  'p401-question-knowledge': {
    verdict: 'readyToAdopt',
    oneLiner: '锚点/基线/依赖全成立、ops 纯新增，check 0/5 确定；但 P-401 现下一棒是一本账+50题准入，需 P-200 排期后由 P-401 窗采纳。',
    mechanicalReady: true,
    refreshBeforeApply: [],
    scheduling: 'P-401 状态 11:37 由待启动转「进行中」，blockedBy 空，但 nextAction 为父级调度的一本账清单/50 高频题准入，未排本题图；草案 ownerNote「P-401 未开窗」已过时，交接时需更正。',
    handoffTo: 'P-401 项目窗（owner：P-401 内容治理）；P-200 父级调度排期',
    prerequisites: [
      'P-200 调度把「question-map 空骨架+指针+生成器同步」排入 P-401 窗，不打断一本账/准入当前棒',
      '采纳时重跑 node drafts/p401-question-knowledge/check.mjs；合法计数变化（815/76/3 等）check 仅在结构破坏时 DRIFT，不判数字漂移',
      'question-knowledge-map.v1.json 映射值必须由 P-401 裁定，草案只给空表与门禁，禁止代填'
    ],
    notes: 'question-map.json mtime 11:05:58 但 bytes/sha 与 11:00 pins 完全一致（确定性重写/触碰），非事实漂移。'
  },
  'p201-todayplan-questionids': {
    verdict: 'readyToAdopt',
    oneLiner: 'v0.4 契约/示例/checker/P-204 投影锚点逐行成立且无漂移，ops 为可选字段纯新增；待 P-201 窗接 v0.5 minor。',
    mechanicalReady: true,
    refreshBeforeApply: [],
    scheduling: 'P-201 进行中（updatedAt 2026-12-29），当前 nextAction 为 v0.4 emptyState 与 P-204 第六棒严格口径复跑，v0.5 questionIds 未排期。',
    handoffTo: 'P-201 项目窗（今日单一调度源 owner）；P-204 relearn-path.mjs 投影透传为独立上游动作，不在本草案 ops 内',
    prerequisites: [
      'P-201 窗确认发布 todayPlan-contract-v0.5.md 与 example，再改 check-today-plan.mjs L43-L50 校验循环与 接口字段表.md L6',
      '采纳后 node check-today-plan.mjs 须仍 exit 0（5 示例+4 反向），draft check 转 PASS',
      '若只采纳契约/校验而 P-204 未透传 questionIds，运行期字段为空属预期 PARTIAL，不得在 P-201 侧伪造'
    ],
    notes: '草案不改 P-204 代码；L168/L383 仅作投影现状证据，行号现盘一致。'
  },
  'p208-stage-question-pointer': {
    verdict: 'readyToAdopt',
    oneLiner: 'schema/example 字节哈希与全部 JSON pointer 成立、既有 checker exit0，ops 纯新增可选键；待 P-208 窗发 v0.2。',
    mechanicalReady: true,
    refreshBeforeApply: [],
    scheduling: 'P-208 进行中（2026-12-29），nextAction 为 P-204 按 v0.1 落 R4 候选分支/H 段，v0.2 未启动；当前无 v0.2 漂移迹象。',
    handoffTo: 'P-208 项目窗（阶段包与学习运营 owner）',
    prerequisites: [
      '采纳时在 schema 增加 /properties/passLine/properties 父对象（现 passLine 仅 type/required，需先建 properties 容器），并同步 example',
      '采纳后 node check-stage-pack-v01.mjs 必须仍 exit 0（v0.1 旧例兼容），draft check 7/14→14/14',
      '若 P-208 先行发布 v0.2（$id/required/passLine 结构变更），本草案需按 v0.2 重出后再采纳'
    ],
    notes: 'C0-C6 基线 7 项 PASS；D1-D7 为采纳后验收项，当前 PENDING 符合预期。'
  },
  'p210-six-card-hooks': {
    verdict: 'readyToAdopt',
    oneLiner: '冻结/模板/两 checker/land 脚本/六卡字节行哈希与 52 links 全部成立，ops 纯新增；但 6 个 op 内嵌索引快照哈希须在采纳瞬间重算，且必须先于 land --apply。',
    mechanicalReady: true,
    refreshBeforeApply: [
      '六个 add op 的 block.sourceSnapshot.sha256 现为快照值 4a7be9911dc5173e…（索引 11:32 已重建为 3403101B/455ce1aa32ba6c95…，主窗 11:39 仍在重建 v4/data）；机械应用前必须按采纳当时的 统一查询索引-v4.json 重算替换，禁止照贴过期哈希（草案 blockTemplate 与 risk② 已明示回填重算，check 不校验该哈希）',
      'currentState.v4IndexBytes/v4IndexSha256Prefix16 与 README 第 18 行的 3402689/4a7be991 为生成时点记录，交接说明中同步为最新值；语义基线 questions=164/withUnit=3/六节 liveQuestionCount=0 复算仍成立'
    ],
    scheduling: 'P-210 进行中（2026-12-30 20:06），nextAction 明确即将用 land-six-subject.mjs --apply --subject=P-21x 落卡（focus P-214/P-212），正式落卡仍 0/6、24 块状态补丁待应用；P-211 自陈暂无可做项。',
    handoffTo: 'P-210 统筹窗（六科学习运行）+ P-211…P-216 各科 owner 会签；P-209 子代理不得执行 land --apply',
    prerequisites: [
      '时序硬前置：必须在 land-six-subject.mjs --apply 之前修改派工源六卡（cards/*.md）+ 模板 + 两个 checker + 冻结 §4；若已 land，须同时改 P-21x 正式卡并回灌派工源，保持字节同文（land same/diff 守卫会拦截不一致）',
      '采纳后跑 check-run-cards.mjs、check-dispatch-pack.mjs（现均 exit0）与 draft check（7/17→17/17），再由 P-210 按其既定流程 land 与验收',
      '空数组纪律：六节当前 liveQuestionCount=0，块内 questionIds/modelCardIds 必须为 []，不得手填；P-401 关系 active 后再回填'
    ],
    notes: '六卡 9 H2、links 表数据行 4/4/5/10/16/13=52、待补清单标题 L100/100/107/108/120/110 均逐行核实；正式目标 P-211…P-216 六文件现盘均不存在（0/6）。'
  },
  'p300-param-direct': {
    verdict: 'needsRefresh',
    oneLiner: 'app.js 11:18 被并行窗改（89750/b5fd1be8→89833/690d8aa0，行号整体+1，函数体未变、O1/O2 未应用），且 P-300 正待三副本同步并合入含同功能候选 0014/0020 的 20 步包；须先刷新基线并等合入结论，O6/O7/O8 另有外部前置。',
    mechanicalReady: false,
    refreshBeforeApply: [
      '按 app.js 现盘 89833B/690d8aa0（或三副本同步后的最终哈希）刷新 draft currentState 与行号：toolEmbedUrl L990→L991、toolWindowUrl L991→L992、openTool L993-1004→L994-1005、view 归一化 L996→L997、固定 hash L998→L999；tool-bridge 导出实际在 L201（草案写 L200-201）',
      'P-300 状态 11:33 载：0004–0023 共 20 步未合入（含本草案 O1/O2/O3/O4/O5 对应的候选 0014 hash/from、0020 deep-link），690d8aa0 未预演、三副本（应用/src=690d8aa0，另两处仍 cfd333dd）未同步、rebase --apply 未执行；须等 P-300 主线合入/放弃结论后重跑 check：若 0014/0020 已合入，O1-O5 应转 PASS 或 PARTIAL，草案改为核验/补缺，避免重复实现与合并冲突',
      'P-300.json 11:33 已更新至第十八棒（10:45–11:30），currentState 所引「第十六棒 17 步未合入」的当前计数应更新为「20 步包（0004–0023）未合入」；0014/0020 未合入这一实质事实仍成立'
    ],
    blockedSubOps: {
      O6: 'plugin.json#/hashRoutes[\'分步演示.html\'] 在既有 3 键（#WL-01/#HX-LAB-1/#SW-36）外新增 5 锚点（#WL-04/#WL-06/#HX-LAB-1.2/#HX-LAB-1.3/#SW-01）须先经 P-312/P-317 运行态复验（P-300 当前 focus=P-310/P-301/P-302，未含复验），未复验不得登记为可点',
      O7_O8: '改写 P-205 unitId-targetId-map 需 P-205 开窗：P-205 状态「待命」（updatedAt 2026-12-30，父级验收归档决定「不再排活」），当前无授权；须用户/父级明确恢复后由 P-205 owner 处理',
      O9: 'P-301 文档「工具包装深链状态」标注可在 P-301 owner 侧做，但建议与 0014/0020 合入落定后一并写入，避免文档与实现二次漂移'
    },
    scheduling: 'P-300 进行中（2027-01-01 11:33:04 第十八棒刚交），blockedBy 空，但 nextAction 明确「调度/P-300.md 无 2027-01-01 新令」，下一步是三副本同步→rebase 只读预演→合入 20 步；本草案未排期，且与在途合并包同文件。',
    handoffTo: '暂不建议交「一条命令采纳」；先由 P-300 owner（含 P-303 工具链）完成三副本同步与 0004–0023 合入决策，P-209 侧刷新本草案锚点/基线后再交接；P-205 字段单独申请授权，O6 等运行态复验。',
    prerequisites: [
      'P-300 三副本 app.js 同步一致并完成 rebase 预演/合入（或明确 0014/0020 不采用）',
      '刷新后 node drafts/p300-param-direct/check.mjs 仍为确定输出，且 O1-O9 状态按合入结果重判',
      'O7/O8 取得 P-205 恢复排活授权；O6 取得 P-312/P-317 运行态证据'
    ],
    anchorsStillValid: 'tool-bridge.js L196-199 graphViewQuery、L249-255 wb-open-tool 区间；toolbox 四副本 724467B/E5620F29、applyDeepLink L16269-16273、返程条 IIFE L16279；plugin.json hashRoutes 27/55/3/2；P-205 64 links/25 tool/待修16+无配套9/params hash11·preset3·q2·view3/无 idNamespace·landingStatus/clickable 全 false；数学 HTML L1397 与 math-lab.js；分步 HTML/demo-player L316/L366-368/L505/L510-513；P-301 §5.2/5.3/5.6+R-01、P-302 §7.4 —— 223 项机械锚点核验全部 PASS（含上述）。'
  }
};

const drift = {
  snapshot: '2027-01-01T11:00:00+08:00',
  pinsFileAtScan: 'channels/_基线-pins-v4.json（11:00:32 生成，146 文件）',
  pinnedDriftAt1132: a1132.pinnedDrift.map((d) => ({ path: d.path, pinnedBytes: d.pinnedBytes, nowBytes: d.nowBytes, pinnedSha16: d.pinnedSha16, nowSha16: d.nowSha16, mtime: d.mtime })),
  pinsRegeneratedDuringAudit: { mtime: '2027-01-01T11:38:49+08:00', count: 148, note: '主窗修 pins 双锁时重生成；11:39 复算仅 P-100.json 相对新 pins 仍漂移（17728→18342，11:39:53）。自 11:00 快照的权威漂移以 11:32 存档 evidence-a-hashes-1132.json 为准。' },
  statusFilesUpdatedDuringAuditAfter1132Scan: [
    { file: '状态/P-300.json', mtime: '2027-01-01T11:33:04+08:00', note: '第十八棒回执：0004–0023 20 步未合入、app.js 三副本不一致 690d8aa0 vs cfd333dd' },
    { file: '状态/P-401.json', mtime: '2027-01-01T11:37:02+08:00', note: 'status 待启动→进行中；nextAction=待父级调度一本账/50 题准入' },
    { file: '状态/P-100.json', mtime: '2027-01-01T11:39:53+08:00', note: '持续更新（11:22:59 已在漂移清单，11:39 再写）' }
  ],
  generatedArtifactsRebuilt: [
    { file: '回执/P-209/互通/v4/data/统一查询索引-v4.json', at: '2027-01-01T11:32:25+08:00', bytes: [3402689, 3403101], sha16: ['4a7be9911dc5173e', '455ce1aa32ba6c95'], semanticFacts: 'questions=164、withUnit=3、六节 liveQuestionCount=0 复算不变；8 秒间隔哈希稳定' },
    { file: '回执/P-209/互通/v4/data/{接口契约-v4,提案-其他项目-v4,提案采纳账-v4}.json', at: '2027-01-01T11:39:20+08:00', note: '主窗重建 v4 通道产物；非 5 份草案 op 的直接目标（p201 引用的是 v2 冻结契约，未变）' }
  ],
  mtimeOnlyNoContentChange: [
    { file: '学业工作台/content/learning/question-map.json', mtime: '2027-01-01T11:05:58+08:00', bytesSha: '602048B / e7189242… 与 pins、草案一致', note: '确定性重写或触碰，内容无变化' }
  ],
  parallelSrcBatchNotInDraftOps: [
    '学业工作台/应用/src/engineering.js 11:05:58',
    '学业工作台/应用/src/modules/build.js 11:20:00',
    '学业工作台/应用/src/modules/knowledge.js 11:18:56',
    '学业工作台/应用/src/modules/status.js 11:19:13',
    '学业工作台/应用/src/modules/subject.js 11:19:05',
    '学业工作台/应用/src/modules/topic.js 11:25:36',
    '学业工作台/应用/src/wb-icons.js 11:25:10'
  ],
  note: '4 份状态 P-000/P-100/P-209/P-400 属 verify-report 已记录的 volatile 存在性漂移（verify 0.2 仅 app.js 哈希 FAIL）；它们不是 5 份草案的 op 目标，不使草案 currentState 失效，仅 P-300/P-401 两份目标状态在审计窗口内更新（见上）。'
};

const audit = {
  schema: 'v41-drafts-audit/v1',
  generatedAt: new Date().toISOString(),
  auditWindow: '2027-01-01T11:30:00+08:00 ~ 2027-01-01T11:43:00+08:00',
  auditor: 'subagent v41-drafts-audit（只读审计；未改 draft/check/build/verify/目标文件，未 git）',
  repoRoot: ROOT,
  v4Dir: '学业工作台/盘点/项目体系/回执/P-209/互通/v4',
  snapshot: '2027-01-01T11:00:00+08:00',
  method: [
    '逐份 node drafts/<id>/check.mjs 三遍（11:30 两遍 + 11:4x 一遍），比对 stdout 字节哈希与退出码',
    'audit-a-hashes.mjs：以 11:00:32 pins（146 文件）重算 bytes/sha256，并核对 5 份 draft.json 全部 target/op/newFile 引用的存在性、大小、mtime、pins 状态',
    'audit-b-anchors.mjs：223 项机械锚点核验（行号子串、JSON pointer、字节/sha 前缀、计数、函数体、既有 checker 子进程）',
    '直跑 4 个既有 checker（p201/p208/p210-deep/p210-pack）均 exit 0；读取 5 个目标项目状态 JSON'
  ],
  draftIntegrity: '10/10 个 draft.json/check.mjs 现盘 sha256 与 data/采用草案索引-v4.json 记录一致（审计未触碰 drafts/）',
  checkRuns: checks,
  anchorSummary: { total: b.total, pass: b.pass, fail: b.fail, evidence: 'evidence-b-anchors.json' },
  drift,
  targetStatus,
  verdicts,
  verdictTable: ids.map((id) => ({ draftId: id, verdict: verdicts[id].verdict, reason: verdicts[id].oneLiner })),
  artifacts: [
    'AUDIT.md', 'audit.json', 'audit-a-hashes.mjs', 'audit-b-anchors.mjs', 'audit-c-build.mjs',
    'evidence-a-hashes-1132.json（11:32 首次 pins 漂移存档）', 'evidence-a-hashes.json（11:39 复算，pins 已被主窗重生成）',
    'evidence-b-anchors.json（223 项锚点明细）', 'run-output/<id>.run1.txt / run2.txt / run3.txt'
  ]
};

fs.writeFileSync(path.join(DIR, 'audit.json'), JSON.stringify(audit, null, 2), 'utf8');
console.log('audit.json written', audit.verdictTable.map((v) => `${v.draftId}=${v.verdict}`).join(' | '));
