# 互通 v4 · 五份「字段级采用草案」只读落地条件审计（v41-drafts-audit）

- 审计时间窗：2027-01-01 11:30–11:43（UTC+8）；草案快照：2027-01-01T11:00:00+08:00
- 审计对象：`学业工作台/盘点/项目体系/回执/P-209/互通/v4/drafts/` 下 5 份草案
  （p401-question-knowledge、p201-todayplan-questionids、p208-stage-question-pointer、p210-six-card-hooks、p300-param-direct）
- 审计性质：**全程只读**。未改任何 `draft.json/check.mjs/build.mjs/verify.mjs`、未改目标文件、未执行 git；仅在本报告目录写产物。
- 审计方法：
  1. 每份 `node drafts/<id>/check.mjs` 运行 **3 遍**（11:30 两遍 + 11:4x 一遍），逐字节比对 stdout、记录退出码与末行；
  2. `audit-a-hashes.mjs`：以 11:00:32 生成的 `channels/_基线-pins-v4.json`（146 文件 bytes+sha256）重算哈希，并核对 5 份 `draft.json` 全部 target/op/newFile 引用的存在性、大小、mtime、pins 状态；
  3. `audit-b-anchors.mjs`：**223 项**机械锚点核验（行号子串、JSON pointer、字节/sha 前缀、计数、函数体、既有 checker 子进程），结果 223 PASS / 0 FAIL；
  4. 直接复跑 4 个既有 checker（p201、p208、p210-deep、p210-pack），均 exit 0；读取 5 个目标项目 `状态/P-*.json`。
- 机器可读结果：同目录 [`audit.json`](./audit.json)；逐锚点明细 [`evidence-b-anchors.json`](./evidence-b-anchors.json)；哈希漂移 [`evidence-a-hashes-1132.json`](./evidence-a-hashes-1132.json)（11:32 首次扫描存档）/ [`evidence-a-hashes.json`](./evidence-a-hashes.json)（11:39 复算）；check 原始输出 `run-output/<id>.run1|2|3.txt`。

---

## 0. 判定总表（5 行）

| draftId | 判定 | 一句理由 |
| --- | --- | --- |
| p401-question-knowledge | **readyToAdopt** | 26/26 锚点成立、check 0/5 确定、无上游漂移；但 P-401 现下一棒是「一本账+50 题准入」，需 P-200 排期后交 P-401 窗采纳。 |
| p201-todayplan-questionids | **readyToAdopt** | v0.4 契约/示例/checker/P-204 投影逐行成立且零漂移，ops 为可选字段纯新增；待 P-201 窗接 v0.5 minor。 |
| p208-stage-question-pointer | **readyToAdopt** | schema/example 字节哈希与全部 pointer 成立、既有 checker exit0，ops 纯新增可选键；待 P-208 窗发 v0.2。 |
| p210-six-card-hooks | **readyToAdopt**（附采纳时强制刷新项 + 时序硬前置） | 92/92 锚点成立、52 links 与六卡字节哈希一致；但 6 个 op 内嵌的索引快照哈希须按采纳当时重算，且必须先于 `land-six-subject.mjs --apply` 改派工源六卡。 |
| p300-param-direct | **needsRefresh**（O6/O7/O8 另有阻塞子项） | 目标文件 `应用/src/app.js` 11:18 被并行窗改（89750/b5fd1be8→89833/690d8aa0，行号整体 +1，函数体未变、O1/O2 未应用），且 P-300 正待三副本同步并合入含同功能候选 0014/0020 的 20 步包；须先刷新基线并等合入结论，P-205 部分还需授权开窗。 |

> 说明：p210 与 p300 都出现「快照哈希/行号过期」，区别是——p210 过期的是**只读生成产物的 provenance 占位哈希**（草案模板与 risk② 已明确「回填时重算」，check 不校验它，语义计数 164/3/0 不变，六张卡与全部代码锚点未动）；p300 过期的是 **op 直接修改的目标源码**，且该文件正被目标窗并行合入同功能补丁，存在重复实现/覆盖冲突的现实风险，故判 needsRefresh。

---

## 1. 全局事实

### 1.1 五份 check 现状（三遍一致，退出码均为 0）

| draftId | 末行（逐字） | state | passed/total | exit | 两遍字节一致 | 第三遍==第一遍 |
| --- | --- | --- | --- | --- | --- | --- |
| p401-question-knowledge | `P209_V4_DRAFT p401-question-knowledge PENDING 0/5 checks` | PENDING | 0/5 | 0 | 是 | 是 |
| p201-todayplan-questionids | `P209_V4_DRAFT p201-todayplan-questionids PENDING 0/5 checks` | PENDING | 0/5 | 0 | 是 | 是 |
| p208-stage-question-pointer | `P209_V4_DRAFT p208-stage-question-pointer PENDING 7/14 checks` | PENDING | 7/14 | 0 | 是 | 是 |
| p210-six-card-hooks | `P209_V4_DRAFT p210-six-card-hooks PENDING 7/17 checks` | PENDING | 7/17 | 0 | 是 | 是 |
| p300-param-direct | `P209_V4_DRAFT p300-param-direct PENDING 7/22 checks` | PENDING | 7/22 | 0 | 是 | 是 |

- 退出码语义（以 p210 `check.mjs:349` 为例，其余同构）：PENDING/PASS→0，PARTIAL/DRIFT/FAIL→2；当前 PENDING 退出 0 符合规范，**不是失败**。
- 7/14、7/17、7/22 中的 PASS 均为「基线/形状」检查（p208 的 C0–C6；p210 的 C0–C6；p300 的 T1–T6 + A7），采纳项 A/D/O 仍全部 PENDING，与索引记录一致。
- 五份 `draft.json`/`check.mjs` 现盘 sha256 与 `data/采用草案索引-v4.json` 记录 **10/10 一致**：审计期间主窗未触碰 `drafts/<5份>/`。

### 1.2 自 11:00 快照以来的上游漂移（pins 双锁口径，已按要求列出）

**A. 11:32 首次扫描时，相对 11:00:32 原始 pins（146 文件）哈希漂移恰为 5 个**（`evidence-a-hashes-1132.json`）：

| 文件 | 11:00 pins（B / sha256 前16） | 11:32 现盘（B / 前16） | mtime(+08) |
| --- | --- | --- | --- |
| `学业工作台/应用/src/app.js` | 89750 / `b5fd1be803416d91` | 89833 / `690d8aa094fda0c3` | 11:18:39 |
| `学业工作台/盘点/项目体系/状态/P-000.json` | 67947 / `0b4d714ff46ba783` | 69100 / `7dec48921656bfec` | 11:19:42 |
| `学业工作台/盘点/项目体系/状态/P-100.json` | 17109 / `43a2a1ab65073c1f` | 17728 / `06945168e2a0611b` | 11:22:59（11:39:53 再写为 18342B） |
| `学业工作台/盘点/项目体系/状态/P-209.json` | 98002 / `493c3ca3e1311741` | 102602 / `ad5d43217292ff91` | 11:26:09 |
| `学业工作台/盘点/项目体系/状态/P-400.json` | 4828 / `0c1336ba30e9f9f4` | 4894 / `2dd066031480b7b3` | 11:11:44 |

- 其中 4 份 `状态/P-*.json`（P-000/P-100/P-209/P-400）即 `reports/verify-report.json` 已记录的 **volatile 存在性漂移**（verify 0.2 唯一 FAIL 是 app.js 哈希；状态文件只做存在性锁定）。它们都不是 5 份草案的 op 目标，**不使草案 currentState 失效**。
- `pins` 已于 **11:38:49 被主窗重生成（148 文件）**，即主窗正在修的「pins 双锁」；11:39 复算相对**新** pins 仅 P-100.json 仍漂移。自 11:00 快照的权威漂移清单以 11:32 存档为准（`evidence-a-hashes-1132.json`）。

**B. 审计窗口内（11:32 之后）目标状态继续被写**（`audit.json.drift.statusFilesUpdatedDuringAuditAfter1132Scan`）：

- `状态/P-300.json` 11:33:04：第十八棒回执（详见 p300 节）。
- `状态/P-401.json` 11:37:02：`status` 由草案生成时的「待启动 init」变为「进行中」，nextAction 为父级调度的一本账/准入。
- `状态/P-100.json` 11:39:53 再次更新。

**C. 被草案引用的生成产物在审计期间被主窗重建**：

- `回执/P-209/互通/v4/data/统一查询索引-v4.json`：3402689B / `4a7be9911dc5173e` → **3403101B / `455ce1aa32ba6c95`**（mtime 11:32:25，8 秒间隔哈希稳定）。语义事实复算不变：`questions=164`、有 unitId 题 `withUnit=3`、六节 `byUnitId[sec].p209.liveQuestionCount=0`。
- 同目录 `接口契约-v4.json`、`提案-其他项目-v4.json`、`提案采纳账-v4.json` 于 11:39:20 被重建（4710→5702B、9140→10696B、117286→119326B）；它们是 v4 通道产物，**不是** 5 份草案的 op 直接目标（p201 引用的是 v2 冻结契约 `互通/v2/data/接口契约-v2.json`，未变）。

**D. mtime 变但内容不变（非漂移）**：

- `学业工作台/content/learning/question-map.json` mtime 11:05:58，但 602048B / `e7189242…` 与 pins、草案完全一致，属确定性重写/触碰。

**E. 同批并行源码改动（不在 p300 op 目标内，仅列影响面）**：11:05–11:25 `应用/src/` 下 `engineering.js`、`wb-icons.js`、`modules/build.js|knowledge.js|status.js|subject.js|topic.js` 亦被修改；p300 引用的 `modules/tool-bridge.js` 未变（pins 匹配），除 `app.js` 外的两个宿主副本（`网页版/workbench/src/app.js`、`应用/desktop/build/web-runtime/src/app.js`，均 91868B）未变。

---

## 2. 逐份审计

### 2.1 p401-question-knowledge —— readyToAdopt（待 P-200 排期）

**① 当前状态**：`node drafts/p401-question-knowledge/check.mjs` 末行 `P209_V4_DRAFT p401-question-knowledge PENDING 0/5 checks`，exit 0；三遍输出逐字节一致（`run-output/p401-question-knowledge.run1|2|3.txt`）。输出含 6 条 `[BASELINE]` 现盘基线（不计入 0/5）与 A1–A5 五条采纳检查，A1–A5 均 PENDING。

**② 锚点核验（独立脚本 26/26 PASS）**：

- `学业工作台/content/learning/question-map.json`：602048B；顶层键恰为 `schema,note,counts,entries,unmapped`；`entries.length=815`、`unmapped.length=76`；`schema="learning/question-map/v1"`；`/questionKnowledgeRef` 不存在（草案预期空）。
- 三条 GK 定位：`/entries/386.id=GK2026-SX-06` 且 `knowledge` 为含「函数最值」的字符串；`/entries/631.id=GK2026-SX-13`；`/entries/291.id=GK2026-SX-19`；`status=active` 的 GK 题恰 3 条。
- `学业工作台/content/learning/admission-status.json#/statuses/GK2026-SX-06.status="active"`、`statusUpdatedAt` 以 `2026-12-25` 开头。
- `学业工作台/应用/scripts/build-relations.mjs`：`questionMapOut` 对象在 **L331–L348**（L331 起始、L343 `unmapped`、L347 `unmapped` 收尾，块内无 `questionKnowledgeRef`）；L136 为 `addEntry` 函数体内的 `const clean = { id: entry.id, … reason: entry.reason }` 白名单对象（`addEntry` 定义在其之前）；L9–10 `import fs/path`、L15 `const LEARNING = path.join(CONTENT,'learning')`，草案插入代码依赖齐全。
- 候选包 `回执/P-200/p401-candidate-merge-pack-isolated/candidate-question-relations-163.json`：163 键，样例恰为 `questionId/subject/secId/typeId/level/unitId` 六字段，无 `knowledge/exam` 字段。
- v1 索引 `互通/v1/data/数据互通索引.json`：`summary.directQuestionKnowledgeLinks=0`、`pendingP401=true`；`学习吸收层.json` 单元 1234（其中 knowledge 类 825），带题号外键者 0。
- 新增文件 `content/learning/question-knowledge-map.v1.json` 现盘不存在（草案预期新增，非缺失）。

**③ 上游漂移**：其全部引用文件无内容漂移；`question-map.json` 仅 mtime 变化、哈希不变（§1.2-D）。`状态/P-401.json` 11:37 更新（见④），不影响文件锚点。

**④ 落地条件判定：readyToAdopt（机械层）**。ops 为「1 新增空表 + 1 指针字段 + 1 生成器同步 + 2 项测试」，纯新增、可机械应用；check 采纳后可如实转 PASS。
目标项目 `状态/P-401.json`：`status=进行中`，`updatedAt=2027-01-01 11:37:02`，`blockedBy=[]`；`nextAction`（前 200 字）：
> 待父级调度：先出一本账清单（active 无 sectionId/坏资源/来源缺失），再选 50 高频题走准入；不改全库。

注意：草案 `target.ownerNote` 所写「P-401 未开窗（2027-01-01 状态待启动 init）」**已过时**——状态 11:37 已转进行中；但当前 nextAction 是一本账/50 题准入，**未排本题图**，属调度优先级问题而非技术阻塞。

**⑤ 交接**：建议交 **P-401 项目窗**，由 **P-200 父级调度**把「空表骨架+指针+生成器同步」排入（不打断一本账当前棒）。前置：采纳时重跑 check；合法计数变化（815/76/3 等）check 只在结构破坏时 DRIFT，不判数字漂移；**映射值必须 P-401 裁定，草案只给空表与门禁，禁止代填**。

---

### 2.2 p201-todayplan-questionids —— readyToAdopt

**① 当前状态**：末行 `P209_V4_DRAFT p201-todayplan-questionids PENDING 0/5 checks`，exit 0；三遍一致（`run-output/p201-todayplan-questionids.*.txt`）。输出含 5 条 `[BASELINE]`（不计入 0/5）与 A1–A5，均 PENDING。

**② 锚点核验（24/24 PASS）**：

- `回执/P-201/todayPlan-contract-v0.4.md` 3329B，**L17** 含「其余顶层字段、items[]、deferred[]、reasonCode 定义同 v0.3」。
- `todayPlan-contract-v0.3.md`：items 表在 **L25–L35**，`source` 行 L34、`overflow` 行 L35。
- `todayPlan.example.json` 642B，`schema="workbench/today-plan/v0"`，`items.length=2`，每项恰 `unitId/taskId/title/reasonCode/minutes` 五键，无 `questionIds`。
- `check-today-plan.mjs` 8039B：L15 顶层必填数组 `const req = ['date', …, 'source']` 恰 7 键；**L43–L50** 为 items 校验循环，L44 必填五键数组、L45 `if (!validCodes.has(it.reasonCode))`（草案指定的插入点）、L47 taskId 去重、L50 循环结束；现盘直跑 `node check-today-plan.mjs` **exit 0**（5 示例+4 反向对照）。
- `回执/P-204/relearn-path.mjs` 18291B：**L168** `questionIds: pending.slice()`；**L378–L382** R2 映射注释；**L383** `out.push({… unitId, taskId, title, reasonCode, minutes, source …})` 投影恰六键、无 questionIds。
- `回执/P-201/接口字段表.md` 1417B，**L6** 为 P-204 行（草案 replace 目标）。
- v2 冻结契约 `互通/v2/data/接口契约-v2.json#/todayPlan`：`contractVersion="v0.4"`、`carriesQuestionIds=false`。
- 新增 `todayPlan-contract-v0.5.md`、`todayPlan.questionids.example.json` 现盘不存在（预期）。

**③ 上游漂移**：全部引用文件 mtime ≤ 11:00 且 pins 匹配，**零漂移**。

**④ 判定：readyToAdopt**。5 个 op：2 新增（`todayPlan-contract-v0.5.md`、`todayPlan.example-r2-questionids.json`）+ 2 处精确 replace（checker L43–L50 循环内可选校验、字段表 L6）+ 1 个只读 test（P-204 L168/L383 投影现状）；不改必填键、不破坏 v0.4 示例。
目标 `状态/P-201.json`：`status=进行中`，`updatedAt=2026-12-29`，`blockedBy=[]`；nextAction（前 200 字）：
> v0.4 已发布：空窗日 items=[]&&deferred=[] 须带 emptyState（reason 枚举 NO_NEXT_UNIT_SINGLE_SLICE/ALL_DONE/NO_ELIGIBLE_TASK，title/message 非空，nextStep 可选）；非空窗日不得带 emptyState；全顺延日规则不变；check-today-plan PASS（5 示例+4 反向…

v0.5 questionIds 未排期；当前棒是 v0.4 emptyState 与 P-204 第六棒复跑。

**⑤ 交接**：交 **P-201 项目窗**（今日单一调度源 owner）。前置：P-201 确认发布 v0.5 契约/示例后再改 checker 与字段表，采纳后 `check-today-plan.mjs` 须仍 exit 0、draft check 转 PASS。**P-204 投影透传是独立上游动作**（草案不改 P-204 代码）；若只采纳契约而 P-204 未透传，运行期字段为空属预期 PARTIAL，不得在 P-201 侧伪造。

---

### 2.3 p208-stage-question-pointer —— readyToAdopt

**① 当前状态**：末行 `P209_V4_DRAFT p208-stage-question-pointer PENDING 7/14 checks`，exit 0；三遍一致。7 个 PASS 为 C0–C6 基线，D1–D7 采纳项 PENDING。

**② 锚点核验（19/19 PASS）**：

- `回执/P-208/stage-pack.schema.v0.1.json` 6579B / sha256 前16 `fdd38317f0dbcf6a`；`$id="workbench/stage-pack/v0.1"`；`required.length=13`、`properties` 恰 16 键；顶层**未**设 `additionalProperties:false`；`properties.passLine` 仅 `type/required`（`required=["section"]`，**无 `properties` 容器**——正是 op 新增 `/properties/passLine/properties` 的父位置）；`properties.units.items.properties` 恰 `unitId/state/title/order` 四键。
- `回执/P-208/stage-pack.example.v0.1.json` 3721B / `3000e3e71832e24e`；无 `p209Refs`、全文无 `questionId`；`/examDate/status="estimating"`；`scope` 含 `SX-4-4/WL-3-4` 且安全节 `SX-4-5`；`units[0].unitId="SX-4-4"`；`passLine.section` 既有 `minAttempts/minRatio/objectiveOnly/text`。
- 既有 `check-stage-pack-v01.mjs` 直跑 **exit 0**（`PASS stage-pack v0.1：slice=SX-4-4，units=2，nextUnit=SX-4-5…`）。

**③ 上游漂移**：零（pins 匹配、mtime ≤ 11:00）。

**④ 判定：readyToAdopt**。8 个 op 均为 JSON pointer 纯新增可选结构：schema 3 处（顶层 `/properties/p209Refs`、`/properties/passLine/properties` 容器、`/properties/units/items/properties/p209Refs`）+ example 4 处（顶层 `p209Refs`、`passLine.section.questionRefs`、`passLine.section.source`、`units[0].p209Refs`）+ 1 个只读 test（既有 checker）；不改动 13 个必填键与既有 v0.1 语义。注意一个机械细节：`/properties/passLine/properties` 的父对象当前不存在（passLine 仅 `type/required`），op2 的 value 自带 `section` 子 schema，采纳工具需支持「创建中间对象」，不能按已存在父节点的 patch 直接套用。
目标 `状态/P-208.json`：`status=进行中`，`updatedAt=2026-12-29`，`blockedBy=[]`；nextAction（前 200 字）：
> 阶段包契约 v0.1 已加 slice/units/nextUnit（G04 R4_NEW_UNIT 对接），check-stage-pack 与 check-stage-pack-v01 均 PASS；下一棒：P-204 按 v0.1 落 R4 候选分支与 H 段（合入归P-401/主线），应用层迁移归主线

v0.2 未启动，当前无「v0.2 已发布」漂移迹象；若 P-208 先行升 v0.2（`$id`/required/passLine 结构变更），本草案须按 v0.2 重出。

**⑤ 交接**：交 **P-208 项目窗**。前置：采纳后 `check-stage-pack-v01.mjs` 仍 exit 0（旧例兼容）、draft check 7/14→14/14；空数组不得伪造题映射。

---

### 2.4 p210-six-card-hooks —— readyToAdopt（附采纳时强制刷新项 + 时序硬前置）

**① 当前状态**：末行 `P209_V4_DRAFT p210-six-card-hooks PENDING 7/17 checks`，exit 0；三遍一致。C0–C6 PASS（含六卡结构、land 锚点、两个 checker 子进程、索引空集基线），A1–A10 PENDING。

**② 锚点核验（92/92 PASS）**：

- `回执/P-210/边界与接口冻结.md` 10871B / `f0aa0ccc2a8e8361`；含 schema 常量 `shouzhong/learning-run-card/v1` 与 `## 4. 统一接口契约 v1`；JSON 示例围栏 L56（花括号 L57）、`sourceRefs` 在 L78、L71–L79 为 evidence/sourceRefs 区间；§6 变更记录 L94–L97；全文无 `p209Refs`（op 新增位置成立）。
- 模板 `回执/P-200/subagents/复核-P210六科首棒-20261230/run-cards-draft/_模板-学习节运行卡v1.md` 3098B / `8099a66c9dc1a3e3`，L44 为「固定 8 节」说明。
- `check-run-cards.mjs` 14639B / `daad43085fd70b21`：L27 `REQUIRED_SECTIONS` 九节、L86 存在性断言、L178–L185 evidence 解析；直跑 exit 0。
- `check-dispatch-pack.mjs` 13989B / `974274856b5074ff`：L98 为九节内联必需循环（`for (const s of ['标识',…,'待补清单'])`）；直跑 exit 0（输出确认「links 13=6/5/0/2」「目标…未落盘」）。
- `land-six-subject.mjs` 37612B / `a4ca627cb3135564`：L486 `fs.writeFileSync(target.targetAbs, sourceBuf)`、L489 回读 sha 比对、L623 自测 sha、L123–L131 锚点常量。
- 六张派工卡（`…/six-subject-dispatch-20261230/cards/`）逐张核对 bytes/sha16/行数/H2=9：

  | 卡 | B | sha16 | 行 | links 表数据行（=deep checker L17-22 期望） | `## 待补清单` |
  | --- | --- | --- | --- | --- | --- |
  | YW-1-1（P-211） | 9109 | `39d33b32db03f920` | 109 | 4 | L100 |
  | YY-0-2（P-213） | 8935 | `90687b857fab61d5` | 109 | 4 | L100 |
  | SX-4-4（P-212） | 9613 | `a5fd7ec5bfec5a96` | 116 | 5 | L107 |
  | WL-3-4（P-214） | 12044 | `678ed5f85fb61487` | 117 | 10 | L108 |
  | HX-1-2（P-215） | 14924 | `fe17e7892a491f2f` | 128 | 16 | L120 |
  | SW-1-2（P-216） | 13623 | `d44edc567732d021` | 119 | 13 | L110 |

  合计 68248B / 698 行 / **52 条 links 数据行**（4+4+5+10+16+13；注意不是 markdown 超链接数，卡内无 `](…)` 语法，口径为 `## links` 表数据行，表头首列为 `#`）；六卡均无 `p209Refs`、无非空 sampleIds。
- 六个正式目标 `回执/P-211…P-216/<sec>-学习节运行卡.md` **均不存在（0/6 落盘）**；`状态/P-211.json` 亦载「首棒只读样板已交…暂无可做项」。
- 索引语义基线复算：`questions=164`、`withUnit=3`、六节 `liveQuestionCount=0`，与 C6 一致。

**③ 上游漂移**：

- `统一查询索引-v4.json` 11:32 被主窗重建（3402689/`4a7be991…`→3403101/`455ce1aa…`，见 §1.2-C）。**语义事实未变**，但草案 6 个 add op 的 `block.sourceSnapshot.sha256` 内嵌的是旧全量哈希 `4a7be9911dc5173ebce9948e320b1ae2f523477d0951b57e3c9c01d13dbbb509`（`draft.json` L156/162/168/174/180/186），`currentState.v4IndexBytes/v4IndexSha256Prefix16`（L76-77、L275）与 `README.md:18` 同为快照值。check 的 A2–A7 只校验块形状与题 id 越界（`check.mjs:75-99`），**不校验 sourceSnapshot 哈希**，故不影响 check 转 PASS；但机械照贴会把过期 provenance 写进六张卡。草案 `blockTemplate`（L96）与 `risk②`（L312）已明确「回填时按当时索引重算，4a7be991 仅生成时点快照」。
- 其余引用文件零漂移。

**④ 判定：readyToAdopt（附两项强制条件）**。12 个 op：1 处冻结 §4 replace（L71–L79）+ 6 张派工卡「待补清单」标题前插入 + 3 处 replace（模板 L42–L44、deep checker L178–L185、pack checker L98）+ 2 个只读 test（land 锚点、索引 byUnitId）；全部为可选新增，不进必需 H2、不改 links/evidence 既有行，可机械应用。
目标 `状态/P-210.json`：`status=进行中`，`updatedAt=2026-12-30 20:06`，`blockedBy=[]`，`focus=["P-214","P-212"]`；nextAction（前 200 字）：
> 六科首棒复核已切正式 v1.1 口径（六节 links=52 可用21/待修17/待接1/无配套13；九面54有据52/缺口2）；六科 §4 学习节运行卡正式 v1.0 派工包已备（回执/P-200/subagents/复核-P210六科首棒-20261230/six-subject-dispatch-20261230/，check-dispatch-pack PASS 6/6）；落卡用 p210…

**⑤ 交接**：交 **P-210 统筹窗**，P-211…P-216 各科 owner 会签；**P-209 子代理不得执行 `land --apply`**。前置：

1. **时序硬前置**：必须在 `land-six-subject.mjs --apply --subject=P-21x` 之前改派工源六卡（`cards/`）+模板+两 checker+冻结 §4；若已 land，须同时改 `回执/P-21x/` 正式卡并回灌派工源、保持字节同文（land 的 same/diff 守卫会拦不一致，见 `draft.json` risk①）。
2. **采纳瞬间重算**六块 `sourceSnapshot.sha256`（及说明文字中的索引字节/哈希），以当时索引为准（审计时为 `455ce1aa32ba6c95…`，主窗仍在重建 v4/data，须取采纳当时值）。
3. 采纳后跑 `check-run-cards.mjs`、`check-dispatch-pack.mjs`（现均 exit 0）与 draft check（7/17→17/17），再由 P-210 按既定流程 land 与 `check-p210-six-subject-acceptance.mjs`/`verify-p210-six-subject-landing.mjs` 验收。
4. 空数组纪律：六节当前 `liveQuestionCount=0`，块内 `questionIds/modelCardIds` 必须为 `[]`，待 P-401 关系 active 且 unitId 命中后回填，禁止手填题面。

---

### 2.5 p300-param-direct —— needsRefresh（O6/O7/O8 另有阻塞）

**① 当前状态**：末行 `P209_V4_DRAFT p300-param-direct PENDING 7/22 checks`，exit 0；三遍一致。PASS 为 T1–T6（候选包/宿主形状等基线）+ A7（P-301 文档既有标记）；O1–O9、A1–A6 PENDING。

**② 锚点核验（62/62 项独立机械核验 PASS；但其中 app.js 行号已整体漂移，见③）**：

- `学业工作台/应用/src/modules/tool-bridge.js`：`normalizeGraphView` L190–L199、`function graphViewQuery` 在 **L196**；导出对象在 **L201**（`window.WB.graphView = { normalize: …, query: graphViewQuery }`；草案 fields 写「导出 L200-201」，其中 L200 是 `window.WB = window.WB || {};`，**导出行实为 L201**，轻微笔误）；`wb-open-tool` 监听 L249、`data.view` 消费在 L249–L255；全文无 `data.preset/data.hash`。
- 四个 toolbox 副本（`网页版/workbench/zones/toolbox/app.js`、`应用/desktop/build/web-runtime/zones/toolbox/app.js`、`网页版/tools/app.js`、`工具链/巧传成范/site/app.js`）均 724467B / sha256 前16 `E5620F29…`；均无 `applyToolboxDeepLink`；网页版副本 `applyDeepLink` 在 **L16269–L16273**（读 `applyHash`），返程条 IIFE `initWorkbenchReturnBar` 起于 **L16279**，`params.get('from')` 在 L16282。
- `应用/zones/lab/plugin.json#/hashRoutes`：`数学演示.html` 27 键含 `#explog`、`模型演示.html` 55、`分步演示.html` 恰 `["#WL-01","#HX-LAB-1","#SW-36"]`、`实验目录.html` 2。
- `回执/P-205/unitId-targetId-map.v1.1.json`：`links=64`，其中 `targetType="tool"` 25（状态 待修16/无配套9）；params 键计数 `hash=11/preset=3/q=2/view=3`；全文无 `idNamespace`、无 `landingStatus`；25 条 tool 行 `clickable` 全为 false。
- 数学两层：`应用/zones/lab/数学演示.html` L1397 读 `location.hash`（全文 2 处、无 `hashchange`）；`math-lab.js` 含 `explog` 与 `hashchange`。分步两层：`分步演示.html` 无 `location.hash/hashchange`；`demo-player.js` L316 `pushState`、L366–L368 前缀正则 `^(WL|HX|SW)-`、L505 `hashchange`、L510–L513 消费 `labs`。
- 文档：`回执/P-300/交付/P-301-信息架构-v2.md` 含 §5.2/§5.3/§5.6 与 R-01/openTool，且尚无「工具包装深链状态」标注（O9 未采纳）；`P-302-推荐规则-v2.md` 含 §7.4。

**③ 上游漂移（本份是唯一目标源码发生内容漂移的草案）**：

- `学业工作台/应用/src/app.js`：11:00 pins 为 89750B / `b5fd1be803416d91`，**11:18:39 改为 89833B / `690d8aa094fda0c3`（+83B，行数 +1）**。草案引用的行号整体 **+1**：

  | 符号 | 草案行号 | 现盘行号 | 内容核对 |
  | --- | --- | --- | --- |
  | `function toolEmbedUrl(id)` | L990 | **L991** | 函数体逐字一致，仍单参、无 preset |
  | `function toolWindowUrl` | L991 | **L992** | 一致 |
  | `function openTool` | L993 | **L994** | 函数体一致；仍只有 `opts && opts.view` 归一化（L997，原 L996） |
  | 固定 `location.hash = 'toolbox'` | L998 | **L999** | 一致 |

  现盘仍无 `state.toolHash`、无 `opts.hash`、无 `preset` 标记，即 **O1/O2 未被并行窗采纳**；`openTool` 与 `toolEmbedUrl` 各仅 1 处，draft check 的 T6 形状不变量仍 PASS。漂移点位于 L990 之前（toolboxBase 区域附近整体下移 1 行），**被引函数体文本未变**；审计未做 git diff（任务禁止 git），不臆测具体插入语句。
- 同一事实的权威旁证：`状态/P-300.json` 11:33:04 nextAction 明确记载「真实根 10:45/11:02/11:30 只读仍不一致：`应用/src/app.js` 09:33:16 `b5fd1be8` → 11:18:39 `690d8aa0`、index `?v=690d8aa0`，另两处仍 `cfd333dd`；toolbox 四处仍 `e5620f29`、bridge 三处 `43f2efdc`…」，并载「0004–0023 共 20 步未合入，`690d8aa0` 未预演，`b5fd1be8` 的 20 步预演只作参考」。
- `状态/P-300.json` 自身 11:33 更新：草案 `currentState` 所引「第十六棒（09:27）记 0004–0020 共 17 步未合入」的**当前计数已被第十八棒更新为「0004–0023 共 20 步包未合入」**；但「候选 0014/0020 未合入」这一实质事实仍成立（0023 为新增公式库条目，与本草案无关）。
- 另两个宿主 app.js（91868B）、tool-bridge.js、四个 toolbox 副本、plugin.json、P-205 map、两层实验文件、P-301/P-302 文档均未漂移。

**④ 判定：needsRefresh**。理由：

1. 基线过期：op 直接目标 app.js 的 bytes/sha 与全部行号证据已变（+1 行、+83B），采纳前须按现盘（或三副本同步后的最终哈希）刷新 `currentState` 与行号；
2. **同文件并发合入风险（决定性）**：P-300 窗正在处理的 20 步合并包包含候选 **0014（hash/from 透传，对应 O1/O3/O4/O5）与 0020（深链，对应 O2）**，且当前三副本不一致、rebase 尚未 `--apply`。此刻按旧草案新增一套实现，极可能与在途补丁重复或在 rebase 时冲突；应等 P-300 主线合入/放弃结论后重跑 check——若 0014/0020 已合入，O1–O5 应转 PASS/PARTIAL，草案改为「核验+补缺」而非新增；
3. 子项外部阻塞：
   - **O6**（`plugin.json#/hashRoutes['分步演示.html']`）是在既有 3 键 `#WL-01/#HX-LAB-1/#SW-36` 之外**新增 5 个锚点** `#WL-04/#WL-06/#HX-LAB-1.2/#HX-LAB-1.3/#SW-01`，须先经 **P-312/P-317 运行态复验**（P-300 当前 focus 为 P-310/P-301/P-302，未含复验），未复验不得登记为可点；
   - **O7/O8**（改写 P-205 map 的 `idNamespace/landingStatus` 等）须 **P-205 授权开窗**：`状态/P-205.json` 为 `status=待命`（updatedAt 2026-12-30，nextAction 载「父级验收收口通过…2026-12-30 按用户归档决定不再排活」）；
   - **O9**（P-301 文档标注）可由 P-301 owner 在合入落定后做，建议与代码一次写齐。

目标 `状态/P-300.json`：`status=进行中`，`updatedAt=2027-01-01 11:33:04`，`blockedBy=[]`，`focus=["P-310","P-301","P-302"]`；nextAction（前 200 字）：
> 接力第十八棒已交（2027-01-01 10:45–11:30，用户「继续」）：① 候选 0023「公式库目录缺口补条目」（moju-formulas.js：末尾追加 7 条带 expr 条目 x260 冲量 / x261 机械效率 / x262 闭合电路欧姆定律 / x263 电功 / x264 相对密度（气体）/ x265 燃烧热放热 / x266 分子式确定（最简式法），各带默认变量、单位、

其下一步为三副本同步→rebase 只读预演→合入 20 步，且明确「调度/P-300.md 无 2027-01-01 新令」；本草案未排期。

**⑤ 交接**：**暂不建议交「一条命令采纳」**。先由 **P-300 owner（含 P-303 工具链）**完成三副本同步与 0004–0023 合入决策；P-209 侧据此刷新本草案锚点/基线并重跑 check 后再交接。P-205 字段（O7/O8）单独申请恢复排活授权；O6 等 P-312/P-317 运行态证据。

---

## 3. 跨草案交接建议（时序）

1. **p210 最紧迫的是时序而非刷新**：P-210 已在准备 `land-six-subject.mjs --apply`（focus P-214/P-212，正式卡 0/6）。若决定采纳，必须在 land 之前改派工源六卡；采纳时重算六个 `sourceSnapshot.sha256`。若 land 先跑，须派工源+正式卡双写并保持字节同文。
2. **p300 让位于 P-300 在途合并**：app.js 处于三副本不一致 + 20 步包待合入状态，先等合入结论再决定 O1–O5 是新增还是核验；O7/O8 受 P-205 归档限制，需用户/父级单独授权，不应在本批「顺手」改 P-205。
3. **p401/p201/p208 机械就绪但均未进入目标窗当前 nextAction**：分别依赖 P-200 调度排期（P-401 一本账/准入优先）、P-201 v0.5 minor（当前 v0.4 emptyState + P-204 复跑）、P-208 v0.2（当前 P-204 R4）。建议由 P-200 调度在对应项目下一棒中以「可选增量、不阻塞当前棒」方式插入，避免打断在途工作。
4. 五份草案的 check 均为只读、确定、退出码 0（PENDING）；目标窗采纳后重跑同一命令应按各自 acceptance 转 PASS（p401 0/5→5/5、p201 0/5→5/5、p208 7/14→14/14、p210 7/17→17/17、p300 7/22→22/22；p300 若遇 0014/0020 已合入，可能为 PARTIAL，需按实判定而非凑 PASS）。

## 4. 证据复跑

```powershell
$d = 'E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\subagents\v41-drafts-audit'
node "$d\audit-a-hashes.mjs"   # pins 重算 + 引用清单（注意：主窗 11:38 已重生成 pins，复跑结果会与 11:32 存档不同）
node "$d\audit-b-anchors.mjs"  # 223 项锚点
node "$d\audit-c-build.mjs"    # 汇总 audit.json
# 单份 check：
Push-Location 'E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\互通\v4\drafts\p210-six-card-hooks'; node check.mjs; Pop-Location
```

原始 check 输出：`run-output/<draftId>.run1.txt`（11:30 第一次）、`.run2.txt`（11:30 第二次）、`.run3.txt`（11:4x 复跑），三份逐字节相同。

## 5. 口径与限制

- 行号均以审计时刻现盘文件为准；p300 app.js 的 +1 偏移已在 §2.5 标注。未使用 git，故未对 app.js 做逐行 diff，「变了的点」以可观测事实（字节/行数/函数体/标记位）+ P-300 状态回执交叉印证，未推断具体插入语句。
- 主窗在审计期间持续重建 v4 通道产物（pins 11:38、v4/data 11:39）；凡涉及 v4 生成产物的哈希，均为对应扫描时刻快照，采纳时须重新取数。
- 本报告只覆盖 5 份草案的落地条件，不替代目标项目窗的采纳评审；所有映射值、题 id、params 语义仍由各 owner 负责。
