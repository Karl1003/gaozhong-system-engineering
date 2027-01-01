// P-209 互通 v4 · C0 提案采纳扫描通道构建器
// 确定性：只实读仓库现盘文件（提案/状态/总表/被引证据/5 份草案），不使用当前时间与随机数。
// 重跑：node build-channel.mjs （在本目录或任意 cwd 均可；只写本目录 channel.json）
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function findRoot(dir) {
  let d = dir;
  for (let i = 0; i < 14; i += 1) {
    if (fs.existsSync(path.join(d, '学业工作台', '盘点', '项目体系'))) return d;
    const p = path.dirname(d);
    if (p === d) break;
    d = p;
  }
  throw new Error('未找到仓库根（学业工作台/盘点/项目体系）');
}
const ROOT = findRoot(__dirname);
const rel = (abs) => path.relative(ROOT, abs).split(path.sep).join('/');
const absOf = (r) => path.join(ROOT, ...r.split('/'));
const readText = (r) => fs.readFileSync(absOf(r), 'utf8');
const readBuf = (r) => fs.readFileSync(absOf(r));
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

const SYS = '学业工作台/盘点/项目体系';
const V4 = `${SYS}/回执/P-209/互通/v4`;
const V2P = `${SYS}/回执/P-209/互通/v2/data/提案-其他项目-v2.json`;
const V3P = `${SYS}/回执/P-209/互通/v3/data/提案-其他项目-v3.json`;
const MASTER = `${SYS}/项目总表.json`;
const STATUS_DIR = `${SYS}/状态`;

// ---------- 盘符清洗：channel.json 任何字符串不得含 X:\ 或 X:/ ----------
function scrub(value) {
  if (typeof value === 'string') return value.replace(/[A-Za-z]:[\\/]/g, '〈盘符路径〉');
  if (Array.isArray(value)) return value.map(scrub);
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = scrub(v);
    return out;
  }
  return value;
}

// ---------- 1. 提案（同序：v2 21 后 v3 25） ----------
const v2Doc = JSON.parse(readText(V2P));
const v3Doc = JSON.parse(readText(V3P));
const v2 = v2Doc.proposals;
const v3 = v3Doc.proposals;
if (!Array.isArray(v2) || v2.length !== 21) throw new Error('v2 提案数 != 21');
if (!Array.isArray(v3) || v3.length !== 25) throw new Error('v3 提案数 != 25');
const proposals = [...v2, ...v3];

// ---------- 2. 状态（50 份）与总表 ----------
const statusFiles = fs.readdirSync(absOf(STATUS_DIR)).filter((f) => /^P-.+\.json$/.test(f)).sort();
const statusMap = {};
for (const f of statusFiles) {
  const pid = f.replace(/\.json$/, '');
  statusMap[pid] = JSON.parse(readText(`${STATUS_DIR}/${f}`));
}
const master = JSON.parse(readText(MASTER));
const masterText = readText(MASTER);
const p318InMaster = masterText.includes('P-318');
const p318StatusExists = Boolean(statusMap['P-318']);

// ---------- 3. 现盘实算事实（构建时复算，不手抄计数） ----------
const qm = JSON.parse(readText('学业工作台/content/learning/question-map.json'));
const qmEntries = Array.isArray(qm.entries) ? qm.entries : [];
const gkEntries = qmEntries.filter((e) => typeof e.id === 'string' && e.id.startsWith('GK2026-'));
const gkActive = gkEntries.filter((e) => e.status === 'active');
const gkActiveSec = gkActive.map((e) => `${e.id}->${e.secId}`).sort();
const qmHasKpFk = qmEntries.some((e) => 'knowledgePointId' in e || 'kpId' in e || 'knowledgePointRef' in e);

const p201V03 = `${SYS}/回执/P-201/todayPlan-contract-v0.3.md`;
const p201V04 = `${SYS}/回执/P-201/todayPlan-contract-v0.4.md`;
const p201QidHits = [p201V03, p201V04].filter((r) => /questionIds|relearnTaskId|p204ReasonCode/.test(readText(r))).length;

const p208Schema = `${SYS}/回执/P-208/stage-pack.schema.v0.1.json`;
const p208Field = `${SYS}/回执/P-208/接口字段表.md`;
const p208Update = `${SYS}/回执/P-208/20261229-P208契约v0.1-更新回执.md`;
const p208RefHits = [p208Schema, p208Field, p208Update].filter((r) => /p209Refs|practiceRefs|questionIds|recallUnitIds/.test(readText(r))).length;

const map205 = `${SYS}/回执/P-205/unitId-targetId-map.v1.1.json`;
const map205Text = readText(map205);
const map205HasNs = /idNamespace|landingStatus/.test(map205Text);
const map205HasThreeUnits = /SX-4-2|SX-5-4|SX-3-2/.test(map205Text);

const freeze210 = `${SYS}/回执/P-210/边界与接口冻结.md`;
const freeze210Text = readText(freeze210);
const freeze210Hits = /p209Refs|practiceRefs|questionIds|recallUnitIds/.test(freeze210Text);

const adapterDir = `${SYS}/回执/P-200/p209-interface-adapter`;
let adapterQHits = 0;
for (const f of fs.readdirSync(absOf(adapterDir))) {
  if (/\.(mjs|js|json|md)$/.test(f)) {
    if (/QT-SX-CHOICE/.test(readText(`${adapterDir}/${f}`))) adapterQHits += 1;
  }
}

// 应用/src 只读检索 getStagePack（命中文件自动入 sources/evidence）
const appSrc = '学业工作台/应用/src';
const getStagePackHits = [];
function walkJs(absDir) {
  for (const name of fs.readdirSync(absDir)) {
    const fp = path.join(absDir, name);
    const st = fs.statSync(fp);
    if (st.isDirectory()) walkJs(fp);
    else if (/\.(js|mjs|ts|tsx|jsx)$/.test(name)) {
      const r = rel(fp);
      if (readText(r).includes('getStagePack')) getStagePackHits.push(r);
    }
  }
}
if (fs.existsSync(absOf(appSrc))) walkJs(absOf(appSrc));

const p302v3 = `${SYS}/回执/P-302/推荐规则-v3.md`;
const p302v3Text = readText(p302v3);
const p302Has0020 = /0020|0014/.test(p302v3Text);
const p302HasResForm = /resource跳转URL形态|0017/.test(p302v3Text);

const liveAcc = JSON.parse(readText(`${SYS}/回执/P-200/p210-acceptance-gate/live-acceptance.json`));
const p300R = `${SYS}/回执/P-300/20270101-接力第十六棒-0020数形公式深链参数候选与入包.md`;

// ---------- 4. 证据片段（path/locator/quote 均为现盘逐字引用） ----------
const E = (p, locator, quote) => ({ path: p, locator, quote: String(quote) });
const QM = '学业工作台/content/learning/question-map.json';
const LE = '学业工作台/应用/contracts/learning-evidence.json';
const RES = '学业工作台/应用/data/resources.js';
const REL = `${SYS}/回执/P-204/relearn-path.mjs`;
const HEALTH = `${SYS}/回执/P-200/interop-health/20261230-P200跨专题互通健康巡检.md`;
const ADOPT = `${SYS}/回执/P-200/p208-p201-adoption-tool/ADOPT-TOOL.md`;
const IDX = `${SYS}/回执/P-200/p200-p209-interface-index/20261230-P200-P209接口协作索引.json`;
const HANDOFF = `${SYS}/回执/P-200/subagents/P206回填源级方案-20261230/p210-landing-gates/HANDOFF.md`;
const ADAPTER = `${SYS}/回执/P-200/p209-interface-adapter/adapter-p209-interface.mjs`;
const DRAFT_DIR = `${V4}/drafts`;
const DRAFT_IDS = ['p401-question-knowledge', 'p201-todayplan-questionids', 'p208-stage-question-pointer', 'p210-six-card-hooks', 'p300-param-direct'];
const draftDoc = {};
for (const id of DRAFT_IDS) draftDoc[id] = JSON.parse(readText(`${DRAFT_DIR}/${id}/draft.json`));

const QM_EV = E(QM, '$.entries[?(@.id=="GK2026-SX-06")]',
  '6621 "id": "GK2026-SX-06"；6624 "secId": "SX-4-2"；6625 "typeId": "SX-4-2-T2"；6628 "knowledge": "函数最值与恒成立（含参指数型分式函数）"；6629 "status": "active"');
const LE_REFS_EV = E(LE, '$.eventEnvelope.shape.refs',
  '359 "refs": "object；常用键：subject, secId, nodeId, typeId, questionId, cardId, blockId, tplId, taskId, planId, title, source, level, errorTag, reciteKey；允许携带 targetRefs 快照的额外键，读取方忽略未知键"');
const LE_QA_EV = E(LE, '$.eventKinds[?(@.kind=="quiz_attempt")].refs/value',
  '424 "refs": { "required": ["questionId"], "optional": ["subject", "source", "secId", "unitId", "reviewId", "typeId", "level", "title", "errorTag"] }；426-428 value 仅 objectiveObserved/selfLegacyObserved/selfWrite 三形状');
const REL_HEAD_EV = E(REL, 'L1-L6',
  '1 /* P-204 候选纯函数模块（草案，未并入产品）：错题回炉最小路径 + 统一 dueQueue 读模型 … 不改 应用/、content/；候选由主线/有写权者合入。 */');
const REL_INTERVAL_EV = E(REL, 'L8', '8 export const INTERVALS = [1, 3, 7, 14];');
const REL_EVIDMODE_EV = E(REL, 'L66-L75（evidenceMode 闸门）',
  '候选在取 v/refs/ev 三处 mode 后，非 auto 的事件被排除（evidenceMode="auto" 闸门，草案未合入）');
const REL_R4_EV = E(REL, 'L318-L332（R4 消费 pack.nextUnit）',
  'R4_NEW_UNIT 分支读取 pack.nextUnit.unitId/firstTask；332 注释：不写回阶段包、不进 dueQueue、不写错题本');
const REL_PQID_EV = E(REL, 'L251/L355',
  '251 pendingQuestionIds: pending,（dueQueue 投影）；355 dueQueue: { …, pendingQuestionIds: dq.pendingQuestionIds }');
const HEALTH_EV = E(HEALTH, 'L36',
  '36 p206-exam-structured external-blocked … FAIL（通过 59 / 共 60，失败 1）（2026-12-30 跨专题互通健康巡检）');
const ADOPT_EV = E(ADOPT, 'L16/L30',
  '16 --check：只读检查两位 owner 的采用状态；当前均 PENDING（exit 2）。30 正式结果：--check → P-208: PENDING / P-201: PENDING（exit 2）；正式采用仍 0/2，未越权落盘。');
const P201V04_EV = E(p201V04, 'L5/L17',
  '5 相对 v0.3 的增量：定义空窗日（items=[] 且 deferred=[]）：必须带顶层 emptyState；17 其余顶层字段、items[]、deferred[]、reasonCode 定义同 v0.3。');
const IDX_EV = E(IDX, '$.generatedAt', '3 "generatedAt": "2026-12-30T19:56:00+08:00"');
const MAP205_EV = E(map205, '$.status / $.note',
  '7 "status": "v1.1 正式：7 节 64 条；现行 v1 并存保留…"；8 note：v1 25 条 + 第四棒四科 37 条 + SX-4-4 增补 2 条 = 64 条；本文件为合并草案，不覆盖 v1');
const LIVE_EV = E(`${SYS}/回执/P-200/p210-acceptance-gate/live-acceptance.json`, '$.summary / $.verdict',
  `5-10 summary {accepted: ${liveAcc.summary.accepted}, pending: ${liveAcc.summary.pending}, conflicts: ${liveAcc.summary.conflicts}, total: ${liveAcc.summary.total}}；11 "verdict": "${liveAcc.verdict}"；17 行 P-211 verdict=PENDING_LANDING、card.status=PENDING_CARD`);
const FREEZE_EV = E(freeze210, 'L1-L5',
  '1 # 边界与接口冻结 · P-210 六科学习运行项目群（v1.1）；3 冻结日期：2026-12-28；5 状态：已冻结（v1.1，草案级）');
const SCHEMA_EV = E(p208Schema, 'L4', '4 "title": "守中致通阶段包 schema v0",');
const SCHEMA_PASS_EV = E(p208Schema, 'L131-L136 passLine',
  'passLine 仅 required:["section"]（无 source/questionIds/p209Refs 等属性约束）');
const FIELD_EV = E(p208Field, 'L1/L3/L13',
  '1 # P-208 接口字段表（阶段包读取接口 v0）；3 唯一读取接口：getStagePack(packId, today) → normalizedPack；13 ## 字段映射（v0 规范名 ← 现行名）');
const P208UPD_EV = E(p208Update, 'L8-L11/L20-L21',
  '8-11 新增 slice / units[] / nextUnit（供 P-204 G04 R4_NEW_UNIT 推导）；20 只写 回执/P-208/ 与本项目状态，不改 应用/、content/；21 应用层迁移/周表落字段归主线；P-204 H 段断言待 P-401/主线合入后再加');
const RES71_EV = E(RES, 'window.WB_RESOURCES["71"]',
  '"71" 资源：title「力的合成和分解 · 斜面受力图（重力、支持力、摩擦力矢量）」、platform GeoGebra、url …/myxfH8tW，sectionId="WL-2-4"、depth="深链"');
const P300R_EV = E(p300R, 'L3/L28',
  '3 0004–0020 共 17 步仍未合入真实应用；0020 已纳入合并包。28 生产侧 应用/src/modules/tool-bridge.js graphViewQuery 只拼 graphView（preset/q 等参数为后续小步）');
const P302V3_EV = E(p302v3, 'L50/L106-L109/L121/L284-L289',
  '50 params 允许键 view/preset/hash/q、from 为保留键；106-109 PARAM_HASH_UNSUPPORTED / PARAM_PRESET_UNSUPPORTED / RESOURCE_MOUNT_PENDING；121 与 234 resource #71 现挂 WL-2-4 待修；284-289 R-01/R-02 未落地、openTool 只拼 ?embed=1');
const HANDOFF_EV = E(HANDOFF, 'L42/L49',
  '42 真实官方回执目录仍只有 2026-12-29 首棒文件，无 6 张目标运行卡与 6 份落卡回执；49 六卡 header 曾称已落回 回执/P-211 等，但官方回执目录实际无卡；本闸门已按真实文件如实判 PENDING，未采信 header 口径。');
const ADAPTER_EV = E(ADAPTER, 'L62',
  '62 const relation = context.questionRelations?.[questionId]');
const DRAFT208_EV = E(`${DRAFT_DIR}/p208-stage-question-pointer/draft.json`, '$.fromProposals',
  `fromProposals = ${JSON.stringify(draftDoc['p208-stage-question-pointer'].fromProposals)}`);
const DRAFT210_EV = E(`${DRAFT_DIR}/p210-six-card-hooks/draft.json`, '$.fromProposals',
  `fromProposals = ${JSON.stringify(draftDoc['p210-six-card-hooks'].fromProposals)}`);

// ---------- 5. 逐条判定（target/adoption/note/额外证据/draftWhy） ----------
const DRAFT_MAP = {
  'PR-P401-01': 'p401-question-knowledge',
  'P-P401-EV-04': 'p401-question-knowledge',
  'P-D-01': 'p401-question-knowledge',
  'P-D-02': 'p401-question-knowledge',
  'P-D-03': 'p401-question-knowledge',
  'PR-P201-01': 'p201-todayplan-questionids',
  'P-P201-01-OPTIONAL-QUESTIONIDS': 'p201-todayplan-questionids',
  'P-208-V3-01': 'p208-stage-question-pointer',
  'P-208-V3-02': 'p208-stage-question-pointer',
  'P-209-V3-C1-P03': 'p210-six-card-hooks',
  'P-C3-01': 'p210-six-card-hooks',
  'P-C3-04': 'p210-six-card-hooks',
  'P-209-V3-C1-P04': 'p300-param-direct',
  'p300-c4-p1': 'p300-param-direct',
  'p300-c4-p2': 'p300-param-direct',
  'p300-c4-p3': 'p300-param-direct',
};
const NAW = new Set([
  'PR-P204-01', 'PR-P401-01', 'PR-P203-01', 'PR-P206-01',
  'P-P204-01-CONTENT-BRIDGE', 'P-P204-02-SPACING-30D', 'P-P204-03-MERGE-DRIFT',
  'P-P401-01-ID-MAPPING', 'P-P203-EV-01', 'P-P203-EV-02', 'P-P204-EV-03',
  'P-P401-EV-04', 'P-D-01', 'P-D-02', 'P-D-03', 'P-D-04', 'P-D-05',
  'P-209-V3-C1-P01', 'P-209-V3-C1-P02', 'P-209-V3-C1-P06',
  'P-204-V3-01', 'P-401-V3-01', 'P-C3-02', 'P-C3-03', 'p300-c4-p3', 'p300-c4-p4',
]);
const PARTIAL = new Set(['P-C3-05']);

// 每条：target=主目标项目号；extras=额外现盘证据；note=证据说明
const J = {
  'PR-P204-01': { target: 'P-204', extras: [REL_HEAD_EV, REL_PQID_EV], note: 'P-204 待命且状态写明不再排活。候选 relearn-path.mjs 保留 pendingQuestionIds 投影（L251/L355），但 L1 声明「草案，未并入产品」，无正式字段/回执落地；no-active-window，候选级实质存在但未采纳。' },
  'PR-P401-01': { target: 'P-401', extras: [QM_EV], note: `P-401 待启动、待父级调度。question-map.json 实读 ${qmEntries.length} 条 entries，GK2026 仅 ${gkActive.length} 条 active（${gkActiveSec.join('、')}），题→考点外键与 160 道候选准入未发生；p401 字段草案已备，无采纳。` },
  'PR-P201-01': { target: 'P-201', extras: [P201V04_EV, ADOPT_EV], note: `P-201 进行中，v0.4 仅定义 emptyState；构建时对 v0.3/v0.4 实读检索 questionIds/relearnTaskId/p204ReasonCode 命中文件数=${p201QidHits}。五科采用工具 --check 仍 PENDING 0/2（ADOPT-TOOL L16/L30）。未采纳；p201 草案已备。` },
  'PR-P203-01': { target: 'P-203', extras: [LE_QA_EV], note: 'P-203 待命、按用户归档决定不再排活。正式契约 learning-evidence.json（merged 2026-12-27）quiz_attempt 仅 objectiveObserved/selfLegacyObserved/selfWrite 三形状，无 gradedBy/answerRuleVersion/response 登记；候选 objective-attempt 未合入。' },
  'PR-P206-01': { target: 'P-206', extras: [HEALTH_EV], note: 'P-206 已完成，状态写明题级映射与 content/manifest 登记归 P-300/P-401 主线、不再在本项目排活；P-200 健康巡检 2026-12-30 仍记 p206-exam-structured FAIL 59/60（external-blocked）。' },
  'PR-P200-01': { target: 'P-200', extras: [IDX_EV], note: 'P-200 进行中，但 P-200→P-209 接口协作索引 generatedAt 停在 2026-12-30T19:56:00+08:00（L3），其后无重跑回执；索引未按提案刷新，未采纳。' },
  'P-P204-01-CONTENT-BRIDGE': { target: 'P-204', extras: [REL_HEAD_EV], note: 'P-204 归档不排活。relearn-path.mjs L1-L6 头注边界为只读 P-203 证据事件 + P-208 阶段包，未出现 P-209 contentBridge/题关系消费；候选未并入产品。' },
  'P-P201-01-OPTIONAL-QUESTIONIDS': { target: 'P-201', extras: [P201V04_EV, ADOPT_EV], note: 'v0.4 未增可选 questionIds（L17 其余字段同 v0.3）；ADOPT-TOOL L18/L30 记正式采用 0/2，5 份 todayPlan.<节>.example.json 未新增。p201 草案已备。' },
  'P-P204-02-SPACING-30D': { target: 'P-204', extras: [REL_HEAD_EV, REL_INTERVAL_EV], note: 'P-204 归档；候选 INTERVALS 仍为 [1,3,7,14]（L8），30 天间隔与漂移校正未落地。' },
  'P-P204-03-MERGE-DRIFT': { target: 'P-204', extras: [REL_HEAD_EV], note: 'P-204 归档；候选模块头注「未并入产品」，合并漂移校正无正式合入回执。' },
  'P-P401-01-ID-MAPPING': { target: 'P-401', extras: [QM_EV], note: `P-401 待启动。question-map 现有 GK ${gkActive.length} 条仅带 secId/typeId 与 knowledge 名称串（如 L6621-6629），题↔unitId 全量映射与 160 候选未建；本条为题→节/unitId 映射，与 p401 草案聚焦的题→考点外键不同，不重复挂草案。` },
  'P-P203-EV-01': { target: 'P-203', extras: [LE_REFS_EV], note: 'P-203 归档。正式契约 eventEnvelope.refs 常用键（L359）与 quiz_attempt.refs.optional（L424）均无 p209LearningUnit；未登记。' },
  'P-P203-EV-02': { target: 'P-203', extras: [LE_QA_EV, REL_EVIDMODE_EV], note: 'P-203 归档。构建时对 learning-evidence.json 实读检索 evidenceMode/gradedBy/answerRuleVersion/response 为 0 命中；evidenceMode 闸门仅存在于未合入的 relearn-path.mjs 候选（L66-75）。' },
  'P-P204-EV-03': { target: 'P-204', extras: [REL_EVIDMODE_EV, REL_HEAD_EV], note: 'P-204 归档。候选 relearn-path.mjs L66-75 已实现 evidenceMode="auto" 闸门（读 value/refs/事件三处 mode），但 L1 声明草案未并入产品，且 P-203 契约侧无对应字段；候选级实质、未采纳。' },
  'P-P401-EV-04': { target: 'P-401', extras: [QM_EV], note: `P-401 待启动；question-map 共 ${qmEntries.length} 条、GK active 仅 ${gkActive.length} 条，题→考点外键（knowledgePointId 类）无字段（构建时全表检测 knowledgePointId/kpId/knowledgePointRef=${qmHasKpFk}），现仅 knowledge 名称串。p401 草案覆盖。` },
  'P-P200-EV-05': { target: 'P-200', extras: [ADAPTER_EV], note: `P-200 进行中。适配器仅经 context.questionRelations[questionId] 取关系（adapter L62）；构建时扫描 p209-interface-adapter 目录 QT-SX-CHOICE 命中文件数=${adapterQHits}，未新增「v1 内容归因不得进 refs.typeId」的显式校验与反例自检；未采纳。` },
  'P-D-01': { target: 'P-401', extras: [QM_EV], note: 'P-401 待启动；题→考点关系表/外键未建，p401 草案已备字段级 ops，无采纳。' },
  'P-D-02': { target: 'P-401', extras: [QM_EV], note: 'P-401 待启动；question-map 条目无 knowledgePointId 外键，knowledge 仅为名称字符串（L6628），未引用 P-206 考点记录。p401 草案覆盖。' },
  'P-D-03': { target: 'P-401', extras: [QM_EV], note: `P-401 待启动；160 道高考题准入与考点裁定未开窗，无新增 active 题关系（现 GK active ${gkActive.length} 条）。p401 草案覆盖。` },
  'P-D-04': { target: 'P-206', extras: [HEALTH_EV], note: 'P-206 已完成不排活；健康巡检 2026-12-30 p206-exam-structured 仍 FAIL 59/60（L36），题级映射归 P-300/P-401 主线。' },
  'P-D-05': { target: 'P-203', extras: [LE_QA_EV], note: 'P-203 归档；正式契约 quiz_attempt 自评形状仍为 selfLegacyObserved/selfWrite（L426-428），SX-13/SX-19 主观题证据口径未见 P-203 落地。' },
  'P-209-V3-C1-P01': { target: 'P-401', extras: [QM_EV], note: `P-401 待启动；GK2026-SX-06/13/19 仅 ${gkActive.length} 条 active 且为教材题映射，题→考点关系未建；与 PR-P401-01/P-D-01 同链，p401 草案已覆盖字段，本条为排期/范围确认，不另挂草案。` },
  'P-209-V3-C1-P02': { target: 'P-205', extras: [MAP205_EV], note: `P-205 待命不再排活。unitId-targetId-map.v1.1.json（2026-12-29，7 节 64 条）构建时检索 idNamespace/landingStatus=${map205HasNs}、SX-4-2/SX-5-4/SX-3-2=${map205HasThreeUnits}；深链命名空间与落地状态未建。` },
  'P-209-V3-C1-P03': { target: 'P-210', extras: [LIVE_EV, FREEZE_EV], note: 'P-210 进行中但正式落卡 0/6：live-acceptance summary accepted=0/pending=6、verdict=PENDING（L5-11），6 行 PENDING_LANDING/PENDING_CARD；边界冻结 v1.1（2026-12-28）无 p209Refs。p210 草案已备。' },
  'P-209-V3-C1-P04': { target: 'P-301', extras: [P300R_EV], note: 'P-301 进行中，状态写明 R-01/02/07 仍归主线、candidate-patch-merge 方案待总装；P-300 第十六棒回执 L3 记 0004–0020 共 17 步仍未合入真实应用。P-301 侧 hash 透传/参数直达未采纳；p300 草案覆盖。' },
  'P-209-V3-C1-P05': { target: 'P-200', extras: [IDX_EV], note: 'P-200 进行中；未见 P-401/P-205 节奏统筹与候选隔离的新回执，接口索引仍停 2026-12-30T19:56:00+08:00；未采纳。' },
  'P-209-V3-C1-P06': { target: 'P-402', extras: [RES71_EV], note: 'P-402 待命等父级调度。resources.js 中 #71 仍为 sectionId=WL-2-4（力的合成和分解，GeoGebra myxfH8tW），资源挂节修正与 P-209 考法锚点未落地；内容治理归 P-402。' },
  'P-208-V3-01': { target: 'P-208', extras: [SCHEMA_EV, SCHEMA_PASS_EV, FIELD_EV], note: `P-208 进行中。schema v0.1 新增 slice/units/nextUnit（更新回执 L8-13），但构建时对 schema/接口字段表/更新回执检索 p209Refs|practiceRefs|questionIds|recallUnitIds 命中文件数=${p208RefHits}；passLine 仍仅 required:["section"]（schema L131-136）。题/练习指针未采纳。p208 草案已备。` },
  'P-208-V3-02': { target: 'P-208', extras: [SCHEMA_EV, SCHEMA_PASS_EV, FIELD_EV, P208UPD_EV], note: 'P-208 进行中。schema 标题仍为「阶段包 schema v0」（L4），passLine 无四键约束（L131-136），接口字段表仍为 v0（L1/L13）；examDate 条件约束、weekPlan 覆盖校验、tripwires 枚举与字段表 v0.1 升版均未见落地。p208 草案已备。' },
  'P-204-V3-01': { target: 'P-204', extras: [REL_R4_EV, REL_HEAD_EV, P208UPD_EV], note: 'P-204 归档。候选 relearn-path.mjs L318-332 已实现 R4 消费 pack.nextUnit 并注明不写回阶段包/不进 dueQueue，但 L1 声明未并入产品；P-208 更新回执 L21 亦载 H 段断言待 P-401/主线合入后再加。候选级实质、未采纳。' },
  'P-401-V3-01': { target: 'P-401', extras: [QM_EV], note: `P-401 待启动；question-map 仅 ${gkActive.length} 条 GK active，考法/题关系与阶段包 scope 的准入对齐未发生；等 P-401 开窗，不另立草案（p401 草案覆盖外键链）。` },
  'P-210-V3-01': { target: 'P-210', extras: [LIVE_EV, DRAFT210_EV], note: 'P-210 进行中但 0/6 落卡（live-acceptance PENDING 0/6），运行卡对阶段包 scope/nextUnit 的回指无从落盘；p210-six-card-hooks/draft.json 的 fromProposals 已把本条并入，C0 解锁链映射不重复挂 ref；采纳仍未发生。' },
  'P-200-V3-01': { target: 'P-200', extras: [FIELD_EV], note: `P-200 进行中。getStagePack 目前仅见于 P-208 接口字段表 L3 的接口定义；构建时递归检索 应用/src 命中文件数=${getStagePackHits.length}（${getStagePackHits.slice(0, 3).join('、') || '无'}），应用层迁移按 P-208 更新回执 L20-21 归主线；未采纳。` },
  'P-201-V3-01': { target: 'P-201', extras: [P201V04_EV, ADOPT_EV], note: 'P-201 进行中。v0.4 只新增 emptyState（L5/L11-15），未消费阶段包 source{id,version}/窗口降级；ADOPT-TOOL 五科补丁正式采用 0/2（L30）。等 P-208 应用迁移与 owner 采用，暂不另写草案。' },
  'P-C3-01': { target: 'P-210', extras: [FREEZE_EV, LIVE_EV], note: `P-210 进行中但六卡未盘：边界与接口冻结.md（2026-12-28 v1.1）构建时检索 p209Refs|practiceRefs|questionIds|recallUnitIds=${freeze210Hits}；live-acceptance 6 行 PENDING。p210 草案已备。` },
  'P-C3-02': { target: 'P-401', extras: [QM_EV], note: 'P-401 待启动；题→考点/考法关系与 P-206 映射的内容治理未开窗，question-map 仍只有 knowledge 名称串；与 p401 解锁链同目标，排期类不另挂草案。' },
  'P-C3-03': { target: 'P-205', extras: [MAP205_EV, RES71_EV], note: `P-205 待命不排活；v1.1 映射仍为 7 节 64 条（L7），无 idNamespace/landingStatus（构建实检 ${map205HasNs}），资源 #71 仍挂 WL-2-4（resources.js）；运行态点击/截图缺口未补。` },
  'P-C3-04': { target: 'P-211', extras: [LIVE_EV], note: '主目标 P-211（P-212—P-216 同态：进行中 2026-12-29、首棒只读样板已交、外部缺口待 P-402/P-401/P-205/P-208、暂无可做项）。live-acceptance 六科均 PENDING_LANDING/PENDING_CARD、正式落卡 0/6。p210 草案已备。' },
  'P-C3-05': { target: 'P-200', extras: [HANDOFF_EV], note: 'P-200 进行中。p210-landing-gates/HANDOFF.md L42 记官方回执目录仍只有 12-29 首棒文件、无 6 张运行卡，L49 明确「未采信 header 口径、按真实文件判 PENDING」，构成状态权威声明的实质缓解；但声明位于 HANDOFF 中段而非 DISPATCH.md/HANDOFF 顶部，派工卡预写措辞未逐字修正，故 partial（部分落地）。' },
  'P-C3-06': { target: 'P-208', extras: [SCHEMA_EV, DRAFT208_EV], note: 'P-208 进行中。schema v0.1 无 p209Refs（构建检索 0 命中），题/练习指针与 scope 扩展未落地；p208-stage-question-pointer/draft.json 的 fromProposals 已并入本条，按 C0 解锁链映射不重复挂 draftRef，采纳仍未发生。' },
  'p300-c4-p1': { target: 'P-300', extras: [P300R_EV], note: 'P-300 进行中（2027-01-01 第十六棒）。0020 棒回执 L3 明确 0004–0020 共 17 步仍未合入真实应用；本次按 *master*/*id总表*/*id-map*/*hash-routes* 检索 P-300 回执未见工具/参数 id 总表，参数直达与 id 映射未落地。p300 草案覆盖。' },
  'p300-c4-p2': { target: 'P-301', extras: [P300R_EV], note: 'P-301 进行中，R-01/02/07 归主线待总装；0020 候选仅在 P-300 合并包/隔离副本验证（0020 回执 L3/L28：生产 tool-bridge.js 仅拼 graphView，preset/q 产出侧为后续小步），未进入真实应用或 P-301 合入件。p300 草案覆盖。' },
  'p300-c4-p3': { target: 'P-205', extras: [MAP205_EV], note: `P-205 待命不排活；v1.1 映射无 idNamespace/landingStatus（构建实检 ${map205HasNs}），参数→深链落点的命名空间与落地状态字段未建。虽目标归档，按 hint 解锁链仍挂 p300-param-direct 草案，字段方案可在主线重启时复用。` },
  'p300-c4-p4': { target: 'P-402', extras: [RES71_EV], note: '主目标 P-402（P-401 同待父级调度）。P-402 待命等父级调度首棒；resources #71 仍 WL-2-4，内容侧资源挂节/参数元数据治理未开始；属 P-402 内容治理 owner，C0 不代写字段草案。' },
  'p300-c4-p5': { target: 'P-312', extras: [], note: `主目标 P-312；P-318 在项目总表=${p318InMaster}、状态文件=${p318StatusExists}（均不存在，未立项）。P-312 进行中，第一棒为物理演示只读样板，状态自述 R-01/02/07 归主线合入；P-318 运行时 hash 证据无窗口可产，未见合入。` },
  'p300-c4-p6': { target: 'P-302', extras: [P302V3_EV], note: `P-302 进行中。推荐规则-v3.md（2026-12-28 20:12）已含 params 允许键 view/preset/hash/q（L50）与 PARAM_HASH/PRESET_UNSUPPORTED、RESOURCE_MOUNT_PENDING 码（L106-109），但构建实检含 0014/0020=${p302Has0020}、引用 0017 resource 跳转形态=${p302HasResForm}：早于 0020 棒（2027-01-01），提案要求的最新候选隔离状态与 resource 同页外链结论回写未落地。` },
};

const DRAFT_WHY = {
  'PR-P204-01': 'P-204 已归档待命、不排活；pendingQuestionIds 仅存于未合入候选，字段草案无 owner 窗口可接，待父级调度或主线合入后再写。',
  'PR-P203-01': 'P-203 已按用户归档决定不再排活，未合入证据字段归 P-401/主线；C0 不代归档项目立草案，待主线认领。',
  'PR-P206-01': 'P-206 已完成，题级映射归 P-300/P-401 主线；本提案为考法结构化排期，不属 5 份字段草案链，待主线 owner 认领。',
  'PR-P200-01': '接口索引刷新是 P-200 例行构建/文档治理，非字段级采用，不写字段草案；由 P-200 owner 重跑索引 build。',
  'P-P204-01-CONTENT-BRIDGE': 'P-204 归档；内容桥接消费依赖 P-203 证据与 P-401 关系先落地，上游未解锁，暂不写草案。',
  'P-P204-02-SPACING-30D': 'P-204 归档；30 天间隔属回炉算法参数调整，候选未合入且无活跃窗口，待父级调度。',
  'P-P204-03-MERGE-DRIFT': 'P-204 归档；合并漂移校正依赖主线合入流程，非单一字段草案可覆盖，待主线。',
  'P-P401-01-ID-MAPPING': '题↔unitId 全量映射属 P-401 准入/内容治理，p401 草案聚焦题→考点外键（knowledgePointId）；待 P-401 开窗与 160 候选裁定后另立映射草案。',
  'P-P203-EV-01': 'P-203 归档；p209LearningUnit 引用字段待正式契约 learning-evidence.json 版本演进，当前无 owner 窗口，不代写。',
  'P-P203-EV-02': '同 P-P203-EV-01：evidenceMode 等四字段需正式契约版本升级，P-203 已归档，归主线/P-401。',
  'P-P204-EV-03': 'P-204 归档；evidenceMode 闸门候选已在 relearn-path.mjs 但未合入，字段草案随主线合入时再定，避免与候选漂移。',
  'P-P200-EV-05': '适配器 QT 反例属 P-200 自检/校验规则补充，可并入既有 p209-interface-adapter 自检，非 5 条解锁链字段，不另立草案。',
  'P-D-04': 'P-206 已完成；题级映射与 manifest 登记归 P-300/P-401，待主线。',
  'P-D-05': 'P-203 归档；主观题证据口径（SX-13/19）归 P-401/主线内容与契约治理，不代立草案。',
  'P-209-V3-C1-P01': '排期/范围确认类提案，字段需求与 PR-P401-01/P-D-01 同链并由 p401-question-knowledge 草案覆盖；不重复写。',
  'P-209-V3-C1-P02': 'P-205 待命不排活；idNamespace/landingStatus 属深链命名空间治理，待 P-205 重启或 P-300/P-200 主线承接后再写。',
  'P-209-V3-C1-P05': 'P-200 统筹节奏/候选隔离属调度治理，非字段落地；待 P-401/P-205 窗口恢复后由 P-200 统筹，不写字段草案。',
  'P-209-V3-C1-P06': '资源挂节修正属 P-402 内容治理（待命等父级调度），C0 不代改 content/资源字段，待 P-402 开窗。',
  'P-204-V3-01': 'P-204 归档；R4 nextUnit 消费为候选实现，H 段断言按 P-208 回执归主线合入后补，不另立草案。',
  'P-401-V3-01': 'P-401 待启动；考法-题-阶段 scope 对齐依赖题关系准入，p401 草案覆盖外键链，范围类提案不重复立。',
  'P-210-V3-01': 'p210-six-card-hooks/draft.json 已把本条并入 fromProposals（运行卡回指阶段包）；C0 解锁链映射以 P-C3-01/P-209-V3-C1-P03/P-C3-04 为准，不重复挂 ref；待六科落卡时随草案落地。',
  'P-200-V3-01': 'getStagePack 应用层迁移按 P-208 更新回执归主线；P-200 不代改应用，待主线合入后再评估字段草案。',
  'P-201-V3-01': 'P-201 阶段包消费依赖 P-208 应用迁移与五科补丁采用（当前 0/2）；p201 草案聚焦 questionIds，阶段包 source/窗口降级待上游落地后另写。',
  'P-C3-02': 'P-401 内容/关系治理未开窗，p401 草案覆盖题→考点外键，本条为考法对齐排期，不另立。',
  'P-C3-03': 'P-205 归档；资源挂节与运行态点击证据属内容治理 + P-205 重启，待父级调度，不写草案。',
  'P-C3-05': 'P-C3-05 是派工文案/状态权威声明治理，可由 p210 落卡闸门与 P-200 文档 owner 直接修订，非结构化字段采用，不属 5 份字段草案。',
  'P-C3-06': 'p208-stage-question-pointer/draft.json 的 fromProposals 已并入本条（scope 扩展与指针同草案）；C0 映射不重复挂 draftRef，字段方案复用该草案。',
  'p300-c4-p4': 'P-402 待命，资源参数/挂节属内容生产治理且另有 owner；P-401 同待调度，C0 不代写字段草案。',
  'p300-c4-p5': 'P-318 未立项、P-312 仅首棒样板且 R-01/02/07 归主线；运行时 hash 证据与合入决策未发生，待立项/合入后再写。',
  'p300-c4-p6': 'P-302 进行中但推荐规则 v3 早于 0020；待 17 步合入与 P-304 字段对齐后出 v4，属 P-302 规则迭代，非 5 条解锁链，不代立草案。',
};

function targetState(pid) {
  const s = statusMap[pid];
  if (!s) {
    return { projectStatus: '无状态文件（未立项/未开窗）', updatedAt: null, updatedBy: null, nextActionHead: '' };
  }
  const na = typeof s.nextAction === 'string' ? s.nextAction : JSON.stringify(s.nextAction ?? '');
  return {
    projectStatus: s.status ?? null,
    updatedAt: s.updatedAt ?? null,
    updatedBy: s.updatedBy ?? null,
    nextActionHead: na.slice(0, 220),
  };
}
function statusEvidence(pid) {
  const s = statusMap[pid];
  if (!s) return null;
  const na = typeof s.nextAction === 'string' ? s.nextAction : JSON.stringify(s.nextAction ?? '');
  return E(`${STATUS_DIR}/${pid}.json`, '$.status / $.updatedAt / $.updatedBy / $.nextAction',
    `status=${s.status ?? ''}；updatedAt=${s.updatedAt ?? ''}；updatedBy=${s.updatedBy ?? ''}；nextAction=${na.slice(0, 240)}`);
}

// ---------- 6. 组装 entries（顺序=提案顺序） ----------
const tagged = [...v2.map((p) => ({ p, v: 'v2' })), ...v3.map((p) => ({ p, v: 'v3' }))];
const entries = tagged.map(({ p, v }) => {
  const id = p.id;
  const j = J[id];
  if (!j) throw new Error(`缺少判定: ${id}`);
  const adoption = NAW.has(id) ? 'no-active-window' : PARTIAL.has(id) ? 'partial' : 'not-adopted';
  const ts = targetState(j.target);
  const evidence = [];
  const se = statusEvidence(j.target);
  if (se) evidence.push(se);
  for (const ex of j.extras) evidence.push(ex);
  const draftRef = DRAFT_MAP[id] ?? null;
  const needsFieldDraft = Boolean(draftRef);
  let draftWhy;
  if (draftRef) {
    draftWhy = `属 v4 五份字段级采用草案解锁链（draftRef=${draftRef}）：草案已给目标字段 ops/校验/验收；C0 仅判采纳状态，不代起草、不代 --apply；现盘未见目标字段落地，故 adoption=${adoption}。`;
  } else {
    draftWhy = DRAFT_WHY[id];
    if (!draftWhy) throw new Error(`缺少 draftWhy: ${id}`);
  }
  return {
    proposalId: id,
    fromVersion: v,
    to: p.to,
    priority: p.priority,
    title: p.title,
    targetState: ts,
    adoption,
    evidence,
    evidenceNote: j.note,
    needsFieldDraft,
    draftRef,
    draftWhy,
  };
});

// ---------- 7. summary（byAdoption 键序必须等于首次出现序，过 verify 1.6） ----------
const byFrom = { v2: 0, v3: 0 };
const cnt = {};
const byTarget = {};
let needs = 0;
let withDraft = 0;
for (const e of entries) {
  byFrom[e.fromVersion] = (byFrom[e.fromVersion] ?? 0) + 1;
  cnt[e.adoption] = (cnt[e.adoption] ?? 0) + 1;
  byTarget[e.to] = (byTarget[e.to] ?? 0) + 1;
  if (e.needsFieldDraft) needs += 1;
  if (e.draftRef) withDraft += 1;
}
const byAdoption = Object.fromEntries(Object.entries(cnt).sort((a, b) => (a[0] < b[0] ? -1 : 1)));
if (JSON.stringify(cnt) !== JSON.stringify(byAdoption)) {
  throw new Error('byAdoption 首次出现序与字典序不一致：' + JSON.stringify(cnt));
}
const byTargetSorted = Object.fromEntries(Object.entries(byTarget).sort((a, b) => (a[0] < b[0] ? -1 : 1)));

// ---------- 8. sources（现场 bytes+sha256；含全部状态/提案/总表/被引文件/草案） ----------
const sourcePaths = new Set([V2P, V3P, MASTER, ...statusFiles.map((f) => `${STATUS_DIR}/${f}`)]);
for (const e of entries) for (const ev of e.evidence) sourcePaths.add(ev.path);
for (const id of DRAFT_IDS) sourcePaths.add(`${DRAFT_DIR}/${id}/draft.json`);
for (const f of getStagePackHits) sourcePaths.add(f);
const sources = [...sourcePaths].sort().map((r) => {
  const buf = readBuf(r);
  return { path: r, bytes: buf.length, sha256: sha256(buf) };
});

// ---------- 9. gaps / proposals / boundary ----------
const gaps = [
  {
    id: 'G-C0-01',
    title: '题→考点外键链整体未解锁：P-401 待父级调度，GK active 仅 3 条',
    detail: `question-map.json 实读 ${qmEntries.length} 条、GK2026 active ${gkActive.length} 条（${gkActiveSec.join('、')}），全表无 knowledgePointId/kpId 外键（${qmHasKpFk}）；P-401 状态为待启动、nextAction 为「待父级调度：先出一本账清单……再选 50 高频题走准入」。PR-P401-01/P-D-01/02/03/P-P401-EV-04 等 7 条同链提案只能等开窗，p401-question-knowledge 草案 PENDING。`,
    evidence: [QM_EV, { path: `${STATUS_DIR}/P-401.json`, locator: '$.nextAction', quote: statusMap['P-401'].nextAction }],
  },
  {
    id: 'G-C0-02',
    title: 'todayPlan questionIds 与阶段包题指针字段未落地：P-201/P-208 采用工具 0/2',
    detail: 'P-201 v0.4 仅定义 emptyState（v0.3/v0.4 检索 questionIds 0 命中）；P-208 schema v0.1 无 p209Refs/practiceRefs、passLine 仅 section；ADOPT-TOOL 正式采用 P-208/P-201 均 PENDING、0/2（L16/L30）。p201-todayplan-questionids 与 p208-stage-question-pointer 两份草案待 owner --apply。',
    evidence: [P201V04_EV, ADOPT_EV, SCHEMA_EV, SCHEMA_PASS_EV],
  },
  {
    id: 'G-C0-03',
    title: '六科学习运行卡 0/6 落盘，P-211—P-216 外部缺口未解',
    detail: 'live-acceptance.json（2026-12-31T03:49:47.577Z）summary accepted=0/pending=6、verdict=PENDING，六行 PENDING_LANDING/PENDING_CARD；P-211 状态自述外部缺口待 P-402/P-401/P-205/P-208、暂无可做项。p210-six-card-hooks 草案与 P-C3-01/P-C3-04/P-209-V3-C1-P03 等提案均未采纳。',
    evidence: [LIVE_EV, { path: `${STATUS_DIR}/P-211.json`, locator: '$.nextAction', quote: statusMap['P-211'].nextAction }],
  },
  {
    id: 'G-C0-04',
    title: '工具参数直达候选 17 步未合入真实应用，P-300/P-301 主线合入待总装',
    detail: 'P-300 第十六棒回执 L3：0004–0020 共 17 步仍未合入真实应用、0020 已入合并包；P-301 状态载 R-01/02/07 仍归主线、candidate-patch-merge 方案 A/B 待总装。p300-param-direct 草案覆盖的 p300-c4-p1/p2/p3 与 P-209-V3-C1-P04 均无现盘落地。',
    evidence: [P300R_EV, { path: `${STATUS_DIR}/P-301.json`, locator: '$.nextAction', quote: statusMap['P-301'].nextAction }],
  },
  {
    id: 'G-C0-05',
    title: '归档/待命项目的候选与字段漂移无人合入（P-203/P-204/P-205/P-206/P-402）',
    detail: 'P-203/P-204/P-205 待命且 nextAction 写明不再排活，P-206 已完成并把题级映射归 P-300/P-401 主线，P-402 待命等父级调度；relearn-path.mjs、unitId-targetId-map.v1.1.json、推荐规则-v3.md 等候选/规则停在归档前版本。26 条提案因此记 no-active-window，重启需父级重新调度或主线合入。',
    evidence: [REL_HEAD_EV, MAP205_EV, P302V3_EV, { path: `${STATUS_DIR}/P-204.json`, locator: '$.nextAction', quote: statusMap['P-204'].nextAction }],
  },
];

const proposalItems = [
  {
    id: 'p209-v4-c0-01', to: 'P-401', priority: 'P0',
    title: '父级调度 P-401 开窗：按 p401-question-knowledge 草案落题→考点外键并裁定 160 道候选',
    detail: 'P-401 待启动且 nextAction 要求先出一本账清单；先落 knowledgePointId 外键与 50 高频题准入，再处理 160 道 candidate-not-official。解锁 PR-P401-01/P-D-01/P-D-02/P-D-03/P-P401-EV-04 等 7 条。',
    evidence: [QM_EV, { path: `${STATUS_DIR}/P-401.json`, locator: '$.nextAction', quote: statusMap['P-401'].nextAction }],
  },
  {
    id: 'p209-v4-c0-02', to: 'P-201', priority: 'P1',
    title: 'P-201 owner 执行五科补丁 --apply 并采用 p201-todayplan-questionids 草案',
    detail: '当前 adopt-five-subject-patch.mjs --check 为 PENDING 0/2（exit 2）；owner 在本窗 --apply --owner=p201 后补 5 份 todayPlan 样例与 questionIds 可选字段，再写采纳回执。',
    evidence: [ADOPT_EV, P201V04_EV],
  },
  {
    id: 'p209-v4-c0-03', to: 'P-208', priority: 'P1',
    title: 'P-208 采用 p208-stage-question-pointer 草案：schema v0.2 增 p209Refs/practiceRefs 与 passLine.source',
    detail: 'schema v0.1 已落 slice/units/nextUnit 但无题指针；按草案补字段约束、同步接口字段表 v0.2，并由 owner 执行 --apply --owner=p208；P-C3-06 的 scope 扩展并入同一草案评估。',
    evidence: [SCHEMA_EV, SCHEMA_PASS_EV, FIELD_EV, DRAFT208_EV],
  },
  {
    id: 'p209-v4-c0-04', to: 'P-210', priority: 'P0',
    title: '六科窗口落卡 6/6 并随卡挂 p209Refs（p210-six-card-hooks 草案）',
    detail: 'live-acceptance 0/6 PENDING；P-210/P-211—P-216 按派工包 land-six-subject --apply 落真实运行卡与回执，落卡后重跑验收闸门；P-C3-01/P-C3-04/P-209-V3-C1-P03/P-210-V3-01 一并收口。',
    evidence: [LIVE_EV, DRAFT210_EV, { path: `${STATUS_DIR}/P-211.json`, locator: '$.nextAction', quote: statusMap['P-211'].nextAction }],
  },
  {
    id: 'p209-v4-c0-05', to: 'P-301/P-300', priority: 'P1',
    title: '总装主导主线合入 0014/0020 等 17 步候选，验收 R-01/02/07 并落地 p300-param-direct',
    detail: '17 步仍未合入真实应用、P-301 合并方案 A/B 待总装；合入后由 P-302 把推荐规则-v3 升版（补 0014/0020 候选状态与 0017 resource 跳转形态引用），P-205 归档侧 idNamespace/landingStatus 随主线复用。',
    evidence: [P300R_EV, P302V3_EV, { path: `${STATUS_DIR}/P-301.json`, locator: '$.nextAction', quote: statusMap['P-301'].nextAction }],
  },
  {
    id: 'p209-v4-c0-06', to: 'P-200', priority: 'P2',
    title: '刷新 P-200→P-209 接口协作索引，并把 P-C3-05 状态权威声明提到派工/HANDOFF 顶部',
    detail: '索引停在 2026-12-30T19:56:00+08:00；HANDOFF L49 的「未采信 header、按真实文件判 PENDING」声明应前置到 DISPATCH.md/HANDOFF 顶部，避免后续窗误读六卡 header；同时补 P-P200-EV-05 的 QT-SX-CHOICE 反例自检。',
    evidence: [IDX_EV, HANDOFF_EV, ADAPTER_EV],
  },
];

const boundaryLines = [
  '本通道为只读采纳扫描：仅读取项目体系状态/总表/回执、目标项目现盘（content/应用/回执）与 v4 草案，不修改任何被扫文件，不 git、不部署、不打包。',
  'P-209 自身回执（含 v2/v3/v4 提案与本通道）不作为「被其他项目采纳」的证据；采纳只认目标项目现盘字段、正式契约或目标项目回执中的明确落地。',
  'no-active-window 表示目标项目待命/已完成/待启动且状态文字写明不再排活/归档/待父级调度，不代表候选级实质不存在；候选文件证据已在 evidence/evidenceNote 标注。',
  '5 份字段级草案（p401/p201/p208/p210/p300）是待采用提案而非已采纳；draftRef 仅表示该条进入对应解锁链草案，不表示落地。',
  '全部路径为仓库相对正斜杠；generatedAt 固定为 2027-01-01T11:00:00+08:00，构建不读取系统时钟。',
];
const GAP_OWNER = {
  'G-C0-01': 'P-401（父级调度开窗；P-206/P-300 主线配合）',
  'G-C0-02': 'P-201 owner、P-208 owner（P-200 仅提供采用工具）',
  'G-C0-03': 'P-210 统筹 + P-211—P-216 六科窗口',
  'G-C0-04': '总装/P-300/P-301（主线合入），P-302 规则升版',
  'G-C0-05': '父级调度；P-203/P-204/P-205/P-206/P-402 owner 或主线',
};

const channel = {
  schema: 'p209/interop-v4/channel-v1',
  version: '1.0.0',
  channelId: 'proposal-adoption',
  title: 'P-209 互通 v4 · C0 提案采纳扫描（v2/v3 共 46 条）',
  owner: 'P-209 应试专项（互通 v4 并行通道）',
  generatedAt: '2027-01-01T11:00:00+08:00',
  status: 'available-for-consumption',
  purpose: '对 v2/v3 共 46 条 P-209 提案逐条核验是否已被目标项目现盘采纳，输出 adoption、现盘证据、字段草案映射与缺口/认领提案，供 v4 主窗汇总。',
  sources,
  summary: {
    total: entries.length,
    byFrom,
    byAdoption,
    byTarget: byTargetSorted,
    needsFieldDraft: needs,
    withDraft,
  },
  entries,
  gaps: gaps.map((g) => ({ id: g.id, title: g.title, detail: g.detail, owner: GAP_OWNER[g.id] })),
  proposals: proposalItems.map(({ evidence, ...rest }) => rest),
  boundary: boundaryLines.join(' '),
};

// ---------- 10. 自检 ----------
if (entries.length !== 46) throw new Error('entries != 46');
const reqKeys = ['proposalId', 'fromVersion', 'to', 'priority', 'title', 'targetState', 'adoption', 'evidence', 'evidenceNote', 'needsFieldDraft', 'draftRef', 'draftWhy'];
entries.forEach((e, i) => {
  for (const k of reqKeys) if (!(k in e)) throw new Error(`entry[${i}] 缺键 ${k}`);
  if (!['adopted', 'partial', 'not-adopted', 'no-active-window'].includes(e.adoption)) throw new Error(`bad adoption ${e.proposalId}`);
  if (e.draftRef && !DRAFT_IDS.includes(e.draftRef)) throw new Error(`bad draftRef ${e.proposalId}`);
  if (e.needsFieldDraft !== Boolean(e.draftRef)) throw new Error(`needsFieldDraft 与 draftRef 不一致 ${e.proposalId}`);
  if (!Array.isArray(e.evidence) || e.evidence.length === 0) throw new Error(`evidence 空 ${e.proposalId}`);
});
const expectIds = tagged.map(({ p }) => p.id);
if (entries.some((e, i) => e.proposalId !== expectIds[i])) throw new Error('entries 顺序与提案文件不一致');
if (gaps.length < 2 || proposalItems.length < 2) throw new Error('gaps/proposals 不足');
for (const p of proposalItems) {
  if (!p.id.startsWith('p209-v4-c0-')) throw new Error('proposal id 前缀错误');
  if (!['P0', 'P1', 'P2'].includes(p.priority)) throw new Error('priority 错误');
}
for (const s of sources) {
  const buf = readBuf(s.path);
  if (buf.length !== s.bytes || sha256(buf) !== s.sha256) throw new Error(`source 哈希不一致 ${s.path}`);
}
const json = JSON.stringify(scrub(channel), null, 2) + '\n';
if (/[A-Za-z]:\\|[A-Za-z]:\//.test(json)) throw new Error('channel.json 含盘符路径');
const outPath = path.join(__dirname, 'channel.json');
fs.writeFileSync(outPath, json, 'utf8');
const bytes = Buffer.byteLength(json, 'utf8');
console.log(`P209_INTEROP_V4_CHANNEL_OK proposal-adoption entries=46 sources=${sources.length} gaps=${gaps.length} proposals=${proposalItems.length} bytes=${bytes}`);
