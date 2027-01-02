# p203-evidence · P-203 客观证据接口只读消费与锚定规则

> 通道：`p203-evidence`｜schema `p209/interop-v2/channel-v1`｜生成时间固定 `2027-01-01T09:30:00+08:00`
> 唯一产物目录：`回执/P-209/互通/v2/channels/p203-evidence/`（channel.json / README.md / build-channel.mjs）

## 一句话结论

P-203 客观证据的唯一读侧门槛是 **G6**：`kind==='quiz_attempt' && refs.questionId && refs.evidenceMode==='auto' && value.self===false`；**自评（self=true）永不计掌握、不产客观证据、不进 R2**。按 `refs.questionId` 可直接锚定 v1 回忆单元的 **question 层（id=题号，164）与 model 层（MD-*，164 链）**；type/composite 仅有 v1 内容侧归因（164/99 题），**不是事件字段、不是 P-401 关系**；knowledge 层 825 个单元**无题号外键**，不得伪造。

## entries 结构

1. `eventShape`：quiz_attempt 信封与 26 个字段（path/type/required/note/sourceSymbol）、G6 门槛表达式、21 个 `REASON.*` 拒绝码（含阶段与中文含义）、envelope 说明；附构建时对 4 个 fixture 的实测结果。
2. `selfEventPolicy`：自评隔离策略、`SELF_RESULT_COPY`「自评不计掌握」、v1 `masteryPolicy`、51 道主观题口径。
3. `anchorRules`：按事件字段的锚定规则——`refs.questionId` 三层真伪分界、`refs.typeId/secId/unitId` 的 P-401 来源约束、7 条 honestLimits。
4. `evidenceToReviewLoop`：客观证据（P-203）→ 错题 R2（P-204 questionIds）→ v1 错因门诊/渐隐/间隔指针（P-209）→ 再次客观作答（P-203）。

## 怎么查

```bash
# 复现：现场重算哈希、动态 import P-203 候选实现实测、重写本目录两文件
node 学业工作台/盘点/项目体系/回执/P-209/互通/v2/channels/p203-evidence/build-channel.mjs
```

- 门槛判定（只读，不写 store）：`isObjectiveAttempt(event)` / `classifyQuizAttemptEvent(event)`，源 `回执/P-203/candidates/objective-attempt.mjs`。
- 题号内容锚：`数据互通索引.json#/indexes/byQuestionId/<qid>`（`links.modelCardIds`、`source.typeCardId/compositeIds`、空的 `links.p206KnowledgeCards`）；正文在 `学习吸收层.json#/questionLearningCards/<qid>` 与 `#/judgmentRecallUnits`，本通道不复制正文。
- 字段映射/错误码对齐 P-200 参考适配器 `回执/P-200/p209-interface-adapter/P209接口适配说明.md` §2.1/§4；**不重写该适配器**。

## 关键缺口（≤6）

1. **P1** P-203 E04/E05 候选未合入应用，`learning-evidence.json` 未登记 evidenceMode/gradedBy/response 等字段，无正式写库路径。
2. **P1** P-204 `relearn-path.mjs` 仍是较宽旧门槛（接受 `kind==='objective_attempt'`、`value.evidenceMode`、缺模式布尔放行），与 G6 不一致，自评/旧形状有误入 R2 风险。
3. **P1** knowledge 考点层 825 单元无题号外键（`directQuestionKnowledgeLinks=0`），题→考点 pending-official，等 P-401/P-206。
4. **P1** P-401 live 题关系仅 3/163 active（GK2026-SX-06/13/19，SX-13 为主观自评）；P-200 候选 160 条仅 `candidate-not-official`。
5. **P1** P-209 113 道客观题的判分规则未与 P-203 引擎接线；P-203 active 自动可判题仍为 0（25 道 SX-4-4 候选未合入）。
6. **P2** fill 多空 `value.response` 数组契约未定；E05-6/E05-10 真实写入失败注入与自评 UI 走查未做。

## 提案（≤5）

1. **P-203/P1**：evidence 读侧提供按 questionId 的只读 companion 锚点，或登记可选 `refs.p209LearningUnit`（仅指针）。
2. **P-203/P1**：正式登记 `refs.evidenceMode`、`value.gradedBy/answerRuleVersion/response`（string|string[]）并写入 G6 契约。
3. **P-204/P1**：R2 输入对齐 G6 严格门槛，仅客观错题；51 道主观/自评题不给 R2。
4. **P-401/P1**：正式题关系给出 P-401 题型码↔QT-*、unitId↔CP-*、questionId↔P206-EXAM-* 对照表；此前 v1 归因不得写入 refs。
5. **P-200/P2**：参考适配器隔离 v1 内容归因，禁止把 QT-* 当 `refs.typeId` 注入并补反例自检。

## 自检数字

- entries：4（eventShape / selfEventPolicy / anchorRules / evidenceToReviewLoop）；fields 26；rejectReasons 21。
- 锚定：直接 question 164 + model 164（164 链/缺 0）；v1 归因 type 164 题、composite 98 题/98 链；不可锚 knowledge 825（题号外键 0）。
- 回忆单元合计 1234（type 30/knowledge 825/composite 51/question 164/model 164）；学习卡 164；qlc↔索引 modelCardIds 不一致 0。
- sources：7 个，其中 4 个与 `_基线-pins.json` 字节/SHA256 完全一致；3 个 pins 未收录的只读消费源现场哈希（role 已标注）。
- fixtures：4 个事件全部 `fixtureOnly:true`；构建实测 correct/wrong 过 G6、self 被 G6 拒（self_report）、auto+self:true 报 EVIDENCE_MODE_AUTO_WITH_SELF_TRUE。
- 写入边界：仅本目录 `channel.json` 与 `README.md`（构建脚本自身）；未改 P-203/v1/P-200/状态/content/应用，未 git。
