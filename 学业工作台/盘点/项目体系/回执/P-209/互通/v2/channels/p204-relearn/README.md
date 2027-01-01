# 通道 p204-relearn · P-204 回炉与次日变化接口侧只读消费

> 归属：P-209 应试专项（互通 v2）｜状态：ready-for-consumption｜生成时间：2027-01-01T09:30:00+08:00
> 唯一产物：`channel.json`（由 `build-channel.mjs` 现场算哈希生成）。本通道只做**接口形状与只读解析**：不排期、不写 dueQueue/回炉任务/状态、不重建 P-204 引擎、不改 P-204/P-201/v1/应用/状态。

## 一句话结论

P-204 候选模块 `relearn-path.mjs`（**未合入主线，P-204 已待命归档**）的 R2 回炉任务带 `questionIds` 指针，但映射进 P-201 `todayPlan` 时只保留 6 个字段、**题号被丢弃**；P-209 只按 `questionIds` 提供 v1 学习吸收内容与 `[1,3,7,14,30]` 间隔建议，排期与 `nextDue` 归 P-204。

## entries 结构（5 条：3 shape / 1 mapping / 1 policy）

| id | kind | 内容与源码出处 |
| --- | --- | --- |
| `relearnTaskShape` | shape | `relearnTask()` L157-173，12 字段；`taskId=<unitId>-relearn`，`minutes=max(5,min(20,N×3))`，`questionIds=pending.slice()`，无 pending 返回 null；无 status/nextDue（由证据判定派生，外部不写） |
| `dueQueueShape` | shape | `deriveDueQueue()` L198-257，schema `shouzhong/due-queue/v1`，12 字段 + 8 个 `DQ_*` 原因码（L10-30）；空队列必带 reasonCode/reasonText，不造假任务 |
| `relearnReviewShape` | shape | R1_DUE_REVIEW 到期复习任务，`reviewTaskOf()` L175-192（**未导出**，经 dueQueue.items 间接消费），13 字段；`taskId=<unitId>-review`，minutes 默认 5，stale 标记 STALE |
| `r2ToTodayPlan` | mapping | `toTodayPlanItems()` L372-386：`R2_RELEARN→{reasonCode:'R2',source:'dueQueue'}`，输出仅 `unitId,taskId,title,reasonCode,minutes,source` 6 字段；**carriesQuestionIds=false**；R1 同走 dueQueue（v0.3 L49-54，v0.4 仅增 emptyState） |
| `spacing` | policy | P-204 工程候选间隔 `[1,3,7,14]`（L8、L261-269）；P-209 建议 `{stepsDays:[1,3,7,14,30],resetOnWrong:true,engineConsumer:'P-204 dueQueue'}`（164/164 张学习卡同构）；排期归 P-204 |

顶层另有 `samples`（3 个，全部 `fixtureOnly:true`）：`fixtureRelearnTask`、`fixtureDueQueue`、`fixtureTodayPlanR2Item`。fixture 题号 `GK2026-SX-06/GK2026-SX-01` 经 v1 索引校验真实存在（均 objective-auto）；`unitId` 仍用占位 `单位-示例`（跨题形状演示，不绑定具体关系）。**事实更正（2027-01-01 直读 live 源核实）**：`GK2026-SX-06→SX-4-2/SX-4-2-T2` 已是 P-401 **live active**（`question-map.json` entries 与 `admission-status.json` 互证，2026-12-25；GK 题关系 live 共 3 条：SX-06→SX-4-2、SX-13→SX-5-4、SX-19→SX-3-2）；v1 索引 `links.p401QuestionRelation=pending-official` 是 v1 未读 P-401 live 的滞后旧口径，P-200 候选包 163 条中 3 条与 live 重叠、其余 160 条仍 candidate-not-official。

## 怎么查

- 题单：`relearnTask.questionIds` / `dueQueue.pendingQuestionIds` → v1 `学习吸收层.json#questionLearningCards[?questionId==<qid>]`（errorClinic / retrievalPrompts / fadeProtocol / spacing）。
- 题元数据：v1 `数据互通索引.json#indexes.byQuestionId[<qid>]`（卡片 id 指针；题→考点 P-206 无外键；P-401 题→单元 live 仅 3 条 active，v1 索引 pending-official 为滞后旧口径，live 以 `content/learning/question-map.json` + `admission-status.json` 为准）。
- 任务回查：`taskId`（`<unitId>-relearn` / `<unitId>-review`）、`unitId`、`dueQueue.reasonCode/reasonText/nextDue/stale`。
- 出口映射：P-201 `todayPlan` item 为 `{unitId,taskId,title,reasonCode,minutes,source}`；R2/R1 的 `source='dueQueue'`。
- 示例读法：R2 任务 → 按 questionIds 取学习内容（不复制正文）；`DQ_EMPTY_*` 空队列不造任务，reasonText 供 P-201 空态；spacing 仅建议，不写 nextDue。

## 关键缺口（channel.json 共 8 条，此列前 6）

1. **P1 候选未合入**：P-204 待命归档（2026-12-30），现役为宽门槛旧口径（G6），本通道形状≠生产实现。
2. **P1 回炉任务无内容字段**：relearnTask 仅 questionIds 指针，P-209 内容桥查询契约尚未落地。
3. **P1 todayPlan item 丢 questionIds**：映射仅 6 字段，v0.3/v0.4 items 表无该字段，执行端只能按 taskId/unitId 回查。
4. **P1 题号/单元关系未打通**：P-204 用 candidate-SX44-* 候选号，P-209 为 GK2026-*；P-401 live 仅 3/164 active（SX-06/13/19），v1 索引口径滞后仍标 pending，候选包余 160 条 candidate-not-official；fixture 仍占位 unitId。
5. **P2 间隔档 14 vs 30**：P-204 候选 `[1,3,7,14]`，P-209 建议多一档 30 天；另现网 G-07 首档跳 +1 天未修。
6. **P2 真实次日证据缺失**：check 89/89 均为注入/受控验证，realNextDay=待核；R1 构造函数未导出、无独立 schema。

## 提案（5 条，详见 channel.json `proposals`）

| to | 优先级 | 诉求 |
| --- | --- | --- |
| P-204 | P1 | 回炉按 questionIds 只读消费 v2 回炉接口桥取学习内容，不复制正文、不扩 dueQueue |
| P-201 | P1 | todayPlan item 可选透传 questionIds/questionRefs 与 p204ReasonCode，或明确按 taskId 回查路径 |
| P-204 | P2 | 裁决是否采纳 30 天间隔档（含 G-07 口径与 check 期望同步） |
| P-204 | P1 | 候选合入后回写形状变更，便于重算哈希与行号（SOURCE_DRIFT） |
| P-401 | P1 | 其余 161 题正式关系（现 live 3/164）、刷新 v1 滞后口径，及 candidate-SX44-*→GK2026-* 题号映射 |

## 边界与自检

- `p204Boundary`：engineOwner=P-204；P-209 只供学习吸收内容与按 questionId 的只读指针，不排期、不写 dueQueue/任务/状态。
- 只读上下文（未在 v2 pins，仅路径引用）：`P-204/todayPlan-回炉接口对接.md`、`P-204/规则缺口.md`、`状态/P-204.json`、`P-204/check-p204-todayplan-v02-result.json`。
- 复现：`node 学业工作台/盘点/项目体系/回执/P-209/互通/v2/channels/p204-relearn/build-channel.mjs`
- 自检：entries **5**（shape 3 / mapping 1 / policy 1）｜gaps **8**｜proposals **5**｜samples **3**｜sources **11** 个现场 SHA-256 与 `_基线-pins.json` **全部一致**（含 P-401 live 源 question-map.json、admission-status.json）；16 处源码行号抽查命中；fixture 均 `fixtureOnly:true` 且题号真实存在；只写本目录，无 git。
