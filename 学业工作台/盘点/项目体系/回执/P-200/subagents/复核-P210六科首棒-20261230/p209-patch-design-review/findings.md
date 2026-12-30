# P-209《v2-split 最小补丁包设计稿 v0.1》P-200 只读复核

- 复核日期：2026-12-30
- 复核对象：`E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\20261230-v2split最小补丁包-设计稿-v0.1.md`
- 对象 SHA-256：`2c9c8696cefea84d6c459df4b839dc23383d600d58ae8841cbb0634a524ca7d5`
- 边界：**只读复核**。未改 `回执/P-209/`、正式 `prototype/v2-split/`、`content/`、`应用/` 或任何 P-201/P-203/P-204 状态与回执；本报告不构成 P-209 验收，不对 P-209 打分，不写 P-209 状态。

## 0. 结论摘要

**判定：方向可行，有条件通过审查（CONDITIONAL_PASS_WITH_GAPS）**。4 个独立模块 + 总览/今日各 1 张卡 + 不动五区 tablist 的边界清楚；正式 `v2-split` 的 4 个插入文件与锚点均真实存在、名称精确。设计稿本身是“合入时才动”的增量设计，所以 4 个 `源码/应试/*.mjs` 和全部新增 DOM/报告字段当前不存在，这是预期状态，不是“声称已存在”的造假。

但合入前必须闭合 **7 项缺口/命名差异**（F01—F08，其中 4 项高/严重）：

| 编号 | 级别 | 一句话缺口 |
|---|---|---|
| F01 | critical | M1 写的 `回执/P-209/隔离试跑/...` 不是 v2-split 的 workspace 相对路径；正式 workspace 需要 `盘点/项目体系/` 前缀，且官方回件隔离包 `工作台` 内完全没有 `隔离试跑/v8` 目录。 |
| F02 | high | `renderWorkbench` 第 1 行没有解构 `examCardHtml`；只放 context 会 `ReferenceError`，必须补模板参数。 |
| F03 | high | `#p2-exam-root` 在正式 v2-split 全目录不存在，设计稿也没说它由谁创建；M4 需动态建根或补静态锚点。 |
| F04 | medium | `examPatch` 要改 `源码/报告/报告.mjs`，设计稿插入点未列；`report.json` 是产物且当前无 `checks`/`examPatch`，43 项检查实际在 `源码/报告/内部检查.mjs`。 |
| F05 | medium | v8 `questions.json` 没有 `meta`、`sourceHash`、`sourceHashes` 字段；元数据在顶层，哈希是 `sourceAudit.sourceHtmlSha256` 与每题 `sourceHtmlSha256`，M1 需自行组装。 |
| F06 | high | M3 草约事件到 P-200 `adaptAttemptToP203` 缺信封 `id/sessionId`、`refs.evidenceMode`、`value.self/mode/result` 等明确约定；v8 无 P-401 的 `secId/typeId/unitId`，题关系必须外部注入。 |
| F07 | high | 本地回炉 `dueDate=2026-12-31` 与 P-204 `due=today`（任务出现当天 2026-12-30）不是同一字段；`status/passedAt/nextDue/source` 只进 `localOnly`。 |
| F08 | low | 验收写的“Q12/Q13/Q14 单选/多选/填空”不准确：Q12—Q14 全是填空，多选是 Q11。 |

另有两项已核实为**设计稿与真实一致**、无需改：
- “原 43 项检查”正确：`源码/报告/内部检查.mjs` 第 3—47 行 `checks` 对象恰有 **43** 个键；但该对象只 `console.log`，没有存入 `report.json`。
- `figureDependentQuestionsDescribed=true` 正确：v8 `build-report.json` 的 `checks.figureDependentQuestionsDescribed` 为 `true`（第 15 题题干含“（见图：…）”文字说明）。

---

## 1. 四个模块与 v2-split 插入点核对

### 1.1 设计稿声称的 4 个新模块

| 模块 | 设计稿文件 | 正式 `prototype/v2-split/` 现状 | 结论 |
|---|---|---|---|
| M1 应试数据 | `源码/应试/数据.mjs` | 不存在；`源码/应试/` 目录也不存在 | 合入时新增，设计稿已标“合入时新增”，符合现状 |
| M2 应试判分 | `源码/应试/判分.mjs` | 不存在 | 同上 |
| M3 应试存储 | `源码/应试/存储.mjs` | 不存在 | 同上 |
| M4 应试界面 | `源码/应试/界面.mjs` | 不存在 | 同上 |

对正式 v2-split 全目录检索 `loadExamPack` / `renderExamCard` / `renderExamClient` / `examPack` / `examCardHtml` / `p2-ov-card-exam` / `p2-exam-root` / `examPatch`：**全部 0 命中**（只命中已有的 `renderBackupEvents`）。因此这些名称都是“补丁合入后才出现”，当前不能在正式基线中按已有符号引用。

### 1.2 插入点与锚点精确对照（正式 `回执/P-209/prototype/v2-split/`）

| 设计稿说法 | 正式文件与精确位置 | 现状 | 备注 / 缺口 |
|---|---|---|---|
| `源码/数据/读取.mjs` 增加 `examPack = await loadExamPack({ workspace })` | `源码/数据/读取.mjs:17` `export async function loadSources(paths) {`；`:18` `const workspace = paths.workspace;`；`:55` `return { six, stage, today, meta, e04Css, renderExamMethod, escapeHtml, records, curationStats, boardTitles, boardRowCounts, boardNamedCount, countBySubject, sourceHashes };` | 文件存在；`loadSources` 存在；无 `examPack` / `loadExamPack` | 插入点可行。注意 `workspace` 实际是 `学业工作台`（见 F01），不是 `回执` 目录。 |
| `源码/编排.mjs` 引入 `loadExamPack` / `renderExamCard`，把 `examPack`、`examCardHtml` 放 `context` | `源码/编排.mjs:2` `import { loadSources } from './数据/读取.mjs';`；`:16` `const data = await loadSources(paths);`；`:28` `const js = renderClientScript(LEVEL_QUIZ);`；`:29` `const context = { paths, ...data, ...plan, ...nineFaces, ...methods, coverageStats, qualityStats, essenceStats, lectureStats, qualityReview, qualityReviewHtml, coverageHtml, cssPage, js, LEVEL_QUIZ };`；`:30` `const html = renderDocument(context);` | 文件存在；无 `应试` import、无 `examPack` / `examCardHtml` | 插入点可行；`renderDocument(context)` 会把 context 交给 `renderWorkbench(context)`。 |
| `源码/模板/作战台.mjs` 在 `#p2-zone-overview .p2-ov-grid` 内加 `id="p2-ov-card-exam"`，内容 `examCardHtml` | `源码/模板/作战台.mjs:14` `#p2-zone-overview`；`:29` `<div class="p2-ov-grid">`；现有卡 `#p2-ov-card-subjects`（`:30`）、`#p2-ov-card-boards`（`:34`）、`#p2-ov-card-review`（`:40`）、`#p2-ov-card-borrow`（`:45`） | `#p2-zone-overview .p2-ov-grid` 存在且精确；无 `#p2-ov-card-exam` | **F02**：`renderWorkbench` 第 1 行解构参数不含 `examCardHtml`，必须补 `examCardHtml = ''`。 |
| 在 `#p2-zone-today` 顶部（`p2-selfcheck` 之前）注入同一 `examCardHtml` | `作战台.mjs:63` `<section class="p2-zone" id="p2-zone-today" ...>`；`:64` 提示段 `<p class="p2-ovnote" ...>`；`:65` `<details class="p2-selfcheck" id="p2-selfcheck" open>` | `#p2-zone-today` 存在且精确；`p2-selfcheck` 同时有 class 与 id（`:65`） | 插入在 `:65` 前可行；若要求“区顶部”，应插在 `:63` 与 `:64` 之间，否则会落在提示段后。建议设计稿明确是“`:64` 后、`:65` 前”。 |
| **不动**现有五区 tablist，不新增 tab | `作战台.mjs:5` `<div class="p2-zone-tabs" id="p2-zone-tabs" role="tablist" ...>`；`:6—10` 五个 `<button role="tab" ...>`（overview/today/learn/all/audit） | tablist 存在；role=tab 恰 5 个 | 设计边界与真实一致。 |
| `源码/浏览器/组合.mjs` 末尾追加 `renderExamClient()`（M4），独立 IIFE 挂 `#p2-exam-root` 弹层 | `组合.mjs:13` `import { renderBackupEvents } from './备份事件.mjs';`；`:16` `export function renderClientScript(LEVEL_QUIZ) {`；`:17` 组合 14 个 renderer（含 `renderBackupEvents()`） | `renderBackupEvents` 存在且并列说法精确；无 `renderExamClient`；全目录无 `#p2-exam-root` | **F03**：需明确 `#p2-exam-root` 由 M4 动态创建，或在模板补静态根节点。 |
| `check-preview-v2.mjs` / `report.json` 追加检查 | 正式 `report.json` 顶层键 19 个，无 `examPatch`、无 `checks`；43 项构建检查在 `源码/报告/内部检查.mjs:3—49`；`report.json` 由 `源码/报告/写出.mjs:11—12` 调 `createReport` 写出；`createReport` 在 `源码/报告/报告.mjs:1—62` | 说法需拆开：`report.json` 不是源码；`examPatch` 需改 `报告.mjs` | **F04**。 |

### 1.3 设计稿的“拿掉任一其余不塌”在模板层的前置条件

设计稿 §二说 M1 拿掉后卡显示「应试数据未接入」。按现在 `作战台.mjs` 的写法，如果模板直接写 `${examCardHtml}` 而 `renderWorkbench` 没默认值，拿掉 M1/M4 会产生运行时错误或 `undefined`。因此 F02 的修法应是 `examCardHtml = ''` 默认参数，并且 M1 失败时由上层返回降级卡片 HTML（或空串）而不是抛异常。这条应列入合入验收的“拿掉不塌”。

---

## 2. M1 数据契约与 v8 `questions.json` 核对

v8 文件实际路径：`E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v8-数学19题整卷\questions.json`（存在，复核收口时 65,268 B，文件 SHA-256 `a78003864ada0b15850c4594c4eb10b7edfcad9a582ca7c8a68e27ef032b8727`）。

> 并发变动提示：复核过程中该文件被其他窗口更新（初读 65,253 B / `268f51446f74c8306d0747c88182962c6dae05acd7fd76529a879718f0f9cf54`，21:10:42 变为 65,268 B / `a7800386...`）。本报告在更新后重读并确认：题数 19、总分 150、客观 73/主观 77、19 题 `sourceHtmlSha256` 全等 `a2cc2077...049b`、日期与字段名均未变；仅整体文件哈希随并发修改变化。

### 2.1 数据规模、分值、日期（均与设计稿一致）

| 核对项 | 设计稿声称 | `questions.json` 实际 | 结论 |
|---|---|---|---|
| 题数 | 19 | `questionCount=19`，`questions.length=19` | 一致 |
| 满分 | 150 | 顶层 `totalScore=150`；逐题 `maxScore` 求和=150 | 一致 |
| 客观/主观题数 | 客观 14 / 主观 5 | `objectiveCount=14`、`subjectiveCount=5`；`kind` 计数 choice 8 + multi 3 + fill 3 = 14，subjective 5 | 一致 |
| 客观/主观分值 | 73 / 77 | `objectiveScore=73`、`subjectiveScore=77`；按 `kind` 求 objective=73、subjective=77 | 一致 |
| 次日回炉/通过后日期 | 2026-12-31 / 2027-01-02 | `baseDate=2026-12-30`、`examDate=2027-01-25`、`reviewDueDate=2026-12-31`、`reviewNextDueAfterPass=2027-01-02` | 一致（是 v8 元数据与本地口径，不等于 P-204 `due`，见 F07） |
| 图形题说明 | `figureDependentQuestionsDescribed=true` | `build-report.json` `checks.figureDependentQuestionsDescribed=true`；第 15 题题干含“（见图：…）” | 一致 |

补充事实：v8 `questions.json` 的 `schema` 是 `p209-v6-real-exam-sample/v1`（不是 v8 schema 名），这是复用 v6 样例 schema 的命名现状；复审契约时建议知悉。

### 2.2 字段命名差异（F05）

- `questions.json` **不存在**顶层 `meta` 键：`schema`、`generatedAt`、`baseDate`、`examDate`、`reviewDueDate`、`reviewNextDueAfterPass`、`subject`、`subjectName`、`source`、`sourceTitle`、`sourceNote`、`sourceAudit`、`timeLimitSeconds`、`selectionPolicy`、`questionCount`、`objectiveCount`、`subjectiveCount`、`totalScore`、`objectiveScore`、`subjectiveScore`、`questions` 都在顶层。设计稿 M1 的 `{ meta, questions, sourceHashes }` 中 `meta` 必须由 M1 从顶层抽取，不是原文件字段。
- `questions.json` **不存在** `sourceHash` 或 `sourceHashes` 字段。
- 实际哈希：
  - 顶层 `sourceAudit.sourceHtmlSha256` = `a2cc2077e5c4f4a03336d8cc12383198c69cf01549bbed04834550f7c39e049b`
  - 顶层 `sourceAudit.manifestSha256` 同上；`sourceAudit.match=true`
  - 19 题每题 `sourceHtmlSha256` 均等于 `a2cc2077e5c4f4a03336d8cc12383198c69cf01549bbed04834550f7c39e049b`（19/19 一致）
  - 每题 `source` 是字符串 `gk2026-hb`，不是哈希，也不是 `p209-v8-exam`。
- 因此 §四“每题 `sourceHtmlSha256` 可核”本身是对的；但 M1 返回的 `sourceHashes` 是计划中的聚合字段名，设计稿需写清它的构造方式，避免实现者去读一个不存在的 `sourceHash`。

### 2.3 路径缺口（F01，最关键的合入阻塞）

正式 `源码/路径.mjs:4—9`：

```js
export function createPaths(metaUrl) {
  const here = path.dirname(fileURLToPath(metaUrl));
  return { here, workspace: path.resolve(here, '../../../../../..') };
}
```

- 当 `v2-split` 位于正式仓库 `学业工作台/盘点/项目体系/回执/P-209/prototype/v2-split` 时，`workspace` 解为 `E:\高中系统工程\学业工作台`。
- 设计稿写的 `回执/P-209/隔离试跑/v8-数学19题整卷/questions.json` 相对这个 workspace 会落到 `学业工作台/回执/P-209/...`，**不存在**。
- 实际存在路径相对 workspace 是 `盘点/项目体系/回执/P-209/隔离试跑/v8-数学19题整卷/questions.json`。
- 官方回件隔离包 `工作区/P209-原型与校验包/工作台` 内只看到 `盘点/` 与 `content/`，其 `盘点/项目体系/回执/P-209/` 下只有 `开源借鉴`、`prototype`、`skills` 和 `六科九面样板数据-v0.1.json`，**没有 `隔离试跑/`**，也没有 `回执/P-209/隔离试跑/`。所以按现稿把补丁放进官方回件隔离环境构建时，M1 必然读不到 v8。

建议：设计稿把 M1 输入改为显式契约 `loadExamPack({ workspace, examPackPath? })`，默认使用 `盘点/项目体系/回执/P-209/隔离试跑/v8-数学19题整卷/questions.json`；隔离合入测试前把 v8 目录只读复制到回件 `工作台/盘点/项目体系/回执/P-209/隔离试跑/`，或提供 `--exam-pack` 显式路径。找不到文件时 M1 返回 `{ ok:false, reason }` 并让卡片降级，不能抛出未捕获异常。

---

## 3. P-200 侧数据互通核对（只读引用，不验收）

参考适配器：`E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\p209-interface-adapter\adapter-p209-interface.mjs`；说明：`P209接口适配说明.md`。设计稿 §六 的边界句（“只发 `quiz_attempt` 草约事件，不写 P-203/P-204/P-201，不把 `p209-v8-exam` 写进 `source` 枚举”）与 P-200 适配器边界方向一致；当前缺的是**字段级契约**，不是边界冲突。

### 3.1 `adaptAttemptToP203` 需要的信封与字段

适配器 `ENVELOPE_KEYS = ['id','ts','kind','refs','value','sessionId']`（`adapter-p209-interface.mjs:2`），`validateP203Event`（`:17—41`）要求：

- 顶层六键齐全；`kind==='quiz_attempt'`；
- `id`、`sessionId` 非空；`ts` 为带时区 ISO 8601（`YYYY-MM-DDTHH:mm:ss(.sss)?(Z|±HH:MM)`）；
- **顶层不得有** `evidenceMode` 或 `at`（`E_TOP_LEVEL_EVIDENCEMODE` / `E_TOP_LEVEL_AT`），`evidenceMode` 必须在 `refs` 内且为 `'auto'`；
- `refs.questionId` 非空；`refs.subject` 属于 `SX/WL/HX/SW/YW/YY/''`；`refs.secId`、`refs.typeId` 非空；
- `value.mode` 非空；`value.self===false`；`value.correct` 为 boolean；`value.result` 为 `'correct'` 或 `'wrong'` 且与 `correct` 一致。

`adaptAttemptToP203(draft, context)`（`:43—113`）还要求：

- `draft.kind==='quiz_attempt'`；`draft.value.self===false`；`value.correct` 为 boolean；`evidenceMode` 从 `draft.evidenceMode ?? draft.refs?.evidenceMode` 读取，但只接受 `'auto'`（`self` 明确拒绝，其他报 `E_EVIDENCE_MODE`）；
- `ts` 可由 `draft.ts` 或 `context.ts` 提供（也接受 `draft.at`/`context.at` 作为回退，但输出 canonical 事件时写 `ts`；正式草约建议直接给 `ts`，避免顶层 `at` 被 `validateP203Event` 拒绝）；
- `context.id`、`context.sessionId` 必须非空（不伪造）；
- `context.questionRelations[questionId]`（或单条 `context.questionRelation`）必须存在，字段含 `questionId`、`subject`、`secId`、`typeId`；`unitId` 缺省回退 `secId`；`level`、`answerRuleVersion` 可选；
- `value.mode` 由 `draft.value?.mode ?? context.mode ?? 'practice'` 提供；可选 `response` 接受非空 string 或非空 array；
- 输出 `droppedUnregistered: ['refs.examId','value.score','value.maxScore']`，这些只进 `localOnly`，不进 canonical 事件体；`pendingRegistrationUsed: ['refs.evidenceMode','value.gradedBy']`，说明这些字段仍待主线下一版登记。

### 3.2 v8 事件字段映射与缺口

| v8 / 设计稿来源 | P-200 适配器所需 | 当前缺口 | 最少建议 |
|---|---|---|---|
| `question.id`（如 `GK2026-SX-03`） | `refs.questionId` | 可直接映射 | 无；fixture 用真实 v8 题号，不另造。 |
| 设计稿未定义 | `id` | 缺事件唯一 id | M3 用 `crypto.randomUUID()` 或等价方式生成，保留在草约事件内。 |
| 设计稿未定义 | `sessionId` | 缺本机会话 id | M3 首次启动生成并持久化（与考试状态同域，但不写 P-203/P-204/P-201）。 |
| 设计稿未定义 | `ts`（ISO 8601 带时区） | 缺 | 提交判分时生成 `new Date().toISOString()` 或 +08:00 格式；不要放顶层 `at`。 |
| `kind` | `kind:'quiz_attempt'` | 设计稿已写 | 不要写成 `objective_attempt`（适配器 `E_KIND` 拒绝）。 |
| 设计稿未写 | `refs.evidenceMode:'auto'` | 缺 | 放 `refs` 内；顶层出现会 `E_TOP_LEVEL_EVIDENCEMODE`。 |
| 设计稿未写 | `value.self:false`、`value.correct`、`value.result`、`value.mode` | 缺具体形状 | 客观题固定 `self:false`；错题 `correct:false,result:'wrong'`；`mode` 取 `practice` 或回炉重做 `relearn`。 |
| v8 无 `secId/typeId/unitId/level` | `refs.subject/secId/typeId/unitId`（+可选 level） | v8 只有 `subject`、中文 `type`、`knowledge`、`kind`；没有 `secId/typeId/unitId/level` | 必须从 P-401/主线只读题关系映射注入（例如 `questionRelations['GK2026-SX-03']={subject:'SX',secId:'SX-4-4',typeId:'...'}`）；禁止用 `knowledge` 或中文 `type` 猜。缺映射时接受 `E_QUESTION_RELATION` 拒绝。 |
| `refs.examId` / `value.score` / `value.maxScore` | `localOnly` | 设计稿未写 | 不进 canonical 事件体；只可在本地状态/诊断展示。 |
| `p209-v8-exam` / `gk2026-hb` | 不得写入 P-204/P-201 的 `source` 枚举 | 设计稿边界正确 | 保持边界；P-204 `source='relearn'`，P-201 `source='dueQueue'`，本地 source 只进 `localOnly`。 |

### 3.3 回炉/`reviewTask` 映射与 `source` 边界

`projectP209ReviewTask(localTask, context)`（`:170—203`）要求：

- `localTask.reasonCode === 'R2_RELEARN'`；
- `localTask.questionIds` 非空数组；
- `context.today` 非空；`context.questionRelations` 必须能按每个错题 `questionId` 找到 `unitId`/`secId` 等关系；
- 调用 `groupWrongQuestionsByUnit` 按 `unitId` 分组，逐组调用 `toP204RelearnTask`，输出 `p204Task` 与 `p201Item`。

产物字段：

- P-204 `relearnTask`：`taskId: '<unitId>-relearn'`、`unitId`、`kind:'relearn'`、`reasonCode:'R2_RELEARN'`、`reasonLabel:'错题回炉'`、`title`、`shortTitle`、`minutes: max(5,min(20,N*3))`、`questionIds`、`source:'relearn'`、`due: today`、`href`。
- P-201 `todayPlan` item：`unitId`、`taskId`、`title`、`reasonCode:'R2'`、`minutes`、`source:'dueQueue'`。
- 仅进 `localOnly`：`id`、`taskId`、`dueDate`、`status`、`passedAt`、`nextDue`、`source`。

**关键口径（F07）**：设计稿 §四说“回炉任务 2026-12-31”。对 P-209 本地来说，v8 `reviewDueDate` 是 2026-12-31，可作为本地 `reviewTask.dueDate`；但按 P-200 适配器，投影到 P-204 的 `due` 取 `context.today`（任务出现当天，例如 2026-12-30），本地 `dueDate` 只进 `localOnly`。P-209 故事线应把两套日期分开写，不能把本地 `2026-12-31` 写成 P-204 `due`。`passedAt/nextDue/status` 由证据/ReviewEngine 派生，外部不写入；`2027-01-02` 是 v8 元数据 `reviewNextDueAfterPass`，属于本地/ReviewEngine 的下一到期，不是 M3 可外写的 P-204 字段。

**M3 需补的最小接口明确项**（只建议，不代写）：
1. `makeReviewTask(attempt, meta)` 返回的本地对象包含 `reasonCode:'R2_RELEARN'`、非空 `questionIds`、本地 `dueDate:'2026-12-31'`，以及 UI 字段 `id/taskId/status/passedAt/nextDue/source`（`source` 可本地标记但仅进 localOnly）。
2. 发给 P-200 前用 `projectP209ReviewTask(localTask,{today,questionRelations,href})` 在隔离副本试跑；`today` 取任务出现当天；不得把本地 `status/nextDue` 覆盖到 P-204/P-201。
3. 若要发 `quiz_attempt` 草约事件，M3 仅需生成上述信封；正式写库和 P-203/P-204/P-201 状态写入不属于本补丁包范围。

---

## 4. “P-200 侧合入前必须全绿的最小验收清单”

> 以下是 P-200 给出的**合入前门禁建议**，不是 P-209 验收，也不代替总装/用户裁决。每一项都必须可复跑、留退出码/哈希证据。

| 编号 | 必须全绿项 | 最小证据 |
|---|---|---|
| G1 | 隔离边界与回滚点 | 补丁只在隔离 overlay/副本；正式 `prototype/v2-split`、`content/`、`应用/`、P-201/P-203/P-204 状态与回执前后 SHA-256 不变；给出单个回滚提交/目录。 |
| G2 | 原 43 项构建检查不回归 + `examPatch` | `build-preview-v2.mjs` 的 `内部检查.mjs` 43/43 全 true（stdout `checks` JSON）；`report.json` 存在 `examPatch` 且与 M1 契约一致；`report.json` 不含 `checks` 的要求不被误写。 |
| G3 | M1 路径/缺失降级/数据契约 | 在正式仓库和隔离回件两个 workspace 均能加载（或显式 `--exam-pack`）；`loadExamPack` 返回 `{meta,questions,sourceHashes}`，断言 19/150/73/77、19 题 `sourceHtmlSha256` 全部等于 `a2cc2077...049b`；缺文件返回 `ok:false` 并显示「应试数据未接入」，不抛未捕获异常。 |
| G4 | 模板/锚点/不新增 tab | `renderWorkbench` 解构 `examCardHtml`；`#p2-ov-card-exam` 在 `.p2-ov-grid` 内恰好 1 个；`#p2-zone-today` 的 `p2-selfcheck` 前恰好 1 个；`role="tab"` 仍=5、`data-zone-panel` 仍=5、无新 tab；`#p2-exam-root` 有明确来源。 |
| G5 | M2 引擎纯 Node 自测 | 覆盖单选 Q1—Q10、多选 Q11、填空 Q12—Q14 归一化、主观 Q15—Q19 不自动判分；第 3 题错 → 68/73；诊断/错因断言；输出稳定 PASS（不靠随机时间）。 |
| G6 | M3 本地闭环 | localStorage 键 `p209-exam-state-v1` 独立；刷新恢复 attempt 与 reviewTask；本地 `dueDate=2026-12-31`、`reviewNextDueAfterPass=2027-01-02` 与 v8 一致；不改 825 条的既有存储键/备份格式。 |
| G7 | P-200 适配器隔离自测 | 草约事件满足 `ENVELOPE_KEYS` 与 `validateP203Event`；`adaptAttemptToP203(draft,{id,sessionId,ts,questionRelations})` 成功；缺 `questionRelations` 必须 `E_QUESTION_RELATION`；`projectP209ReviewTask(localTask,{today,questionRelations})` 产出 P-204 `R2_RELEARN`/`due=today` 与 P-201 `R2/dueQueue`；`p209-v8-exam` 不进入 P-204/P-201 `source` 枚举。 |
| G8 | 浏览器故事线 | Edge headless 实跑总览卡→19 题作答→第 3 题错→68/73→错因→刷新恢复→回炉通过；证据注明是隔离 fixture/测试状态，不冒充正式次日已复现。 |
| G9 | 拿掉不塌 | 逐项移除 M1/M2/M3/M4（或注释 import）页面仍能构建/加载；卡显示对应降级文案；原有 825 考法、五区 tabs、回炉队列不错乱。 |
| G10 | 不越权/不越界 | 未获用户/总装验收前不写入 `学业工作台/应用/`、不改 `content/`、不覆盖正式 v2-split、不部署；不写 P-209 状态；M3 不写 P-203/P-204/P-201 正式存储。 |

### 4.1 “拿掉不塌”检查点（逐模块）

| 编号 | 拿掉对象 | 期望表现 / 判据 |
|---|---|---|
| R1 | M1 `源码/应试/数据.mjs` | build 仍过原 43/43；卡片显示「应试数据未接入」；无 ReferenceError，其他区正常。 |
| R2 | M2 `源码/应试/判分.mjs` | 主页面仍加载；「提交判分」禁用或提示不可用；不影响作答层外区域。 |
| R3 | M3 `源码/应试/存储.mjs` | 页面仍加载；显示刷新后状态丢失提示；不影响 825 讲卡既有 localStorage/备份/恢复。 |
| R4 | M4 `源码/应试/界面.mjs` | 卡显示「今日应试未挂载」；无弹层、无新 tab；总览/今日其余内容正常。 |
| R5 | `examCardHtml` 注入/参数 | `renderWorkbench` 默认空串；不出现可见 `undefined`；原 43 项检查仍全 true。 |
| R6 | P-200 投影（不发草约事件） | 本地作答/回炉 UI 仍可用；P-203/P-204/P-201 没有新事件/任务/状态写入。 |

---

## 5. 输入与证据文件

- 设计稿：`E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\20261230-v2split最小补丁包-设计稿-v0.1.md`
- v2-split 插入文件：
  - `...\回执\P-209\prototype\v2-split\源码\数据\读取.mjs`
  - `...\回执\P-209\prototype\v2-split\源码\编排.mjs`
  - `...\回执\P-209\prototype\v2-split\源码\模板\作战台.mjs`
  - `...\回执\P-209\prototype\v2-split\源码\浏览器\组合.mjs`
- 报告/检查/路径：
  - `...\prototype\v2-split\源码\路径.mjs`
  - `...\prototype\v2-split\源码\报告\报告.mjs`
  - `...\prototype\v2-split\源码\报告\写出.mjs`
  - `...\prototype\v2-split\源码\报告\内部检查.mjs`
  - `...\prototype\v2-split\report.json`
- v8：
  - `E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v8-数学19题整卷\questions.json`
  - `...\v8-数学19题整卷\build-report.json`、`README.md`
- P-200 适配器：
  - `E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\p209-interface-adapter\adapter-p209-interface.mjs`
  - `...\P209接口适配说明.md`、`下一站-P209对接条.md`

## 6. 声明

本复核只读，结论全部来自上述文件的直接读取与计算；没有修改任何 P-209、v2-split、P-201/P-203/P-204、content 或应用文件；不评价 P-209 工作质量、不打分、不写状态。`review.json` 为机器可读结论，`check-design-review.mjs` 为只读复核 checker（复跑应 `PASS` 且 exit 0）。
