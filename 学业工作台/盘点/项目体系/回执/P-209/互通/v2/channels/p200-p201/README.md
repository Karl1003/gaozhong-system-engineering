# 通道 p200-p201：P-200 学习运行 / P-201 todayPlan 接口侧只读消费与对齐

> 归属 P-209 应试专项互通 v2｜生成时间固定 `2027-01-01T09:30:00+08:00`｜状态 `ready-for-consumption`
> 只写本目录；P-200/P-201/P-203/P-204/P-206/P-401 与 v1/content/应用/状态/回执均只读，不 git。

## 一句话结论

P-201 `todayPlan` v0.4 契约与 P-204 候选回炉链（R2/dueQueue）在**字段层已对齐到“计划项”**，但计划项**不带 `questionIds`**，且 P-204 未合入、P-203 active=0、P-401 题关系 live 仅 **3/163**——P-209 v2 回炉桥当前只能按 `taskId=<unitId>-relearn`/`unitId` 预留回查规则，**无运行态题号来源**；P-200 侧参考适配器与 v7—v16 只读桥已建成并自检通过，正式投影全部卡在 P-401 关系。

## entries 结构（7 条 = 3 正式 ICD 行 + 4 ICD-P 提案）

每条：`{id,title,producer,consumer,status,p209Role,p209Supply,p209Gap,sourceRef}`。

| id | 主题 | P-209 角色 | 要点 |
| --- | --- | --- | --- |
| ICD-01 | 阶段包 stage-pack/v0（P-208） | consumer | 窗口/范围/预算是 R4 上游；六科采用 0/6、五科补丁 PENDING 0/2 |
| ICD-02 | 今日计划 today-plan/v0（P-201） | consumer | R2=证据缺口 + `source=dueQueue`；v0.4 增 emptyState；**item 无 questionIds** |
| ICD-04 | 考法渲染 + exam-structured 825 条（P-206） | consumer | 仅 cardId 知识级旁挂；题级映射 0/6 confirmed，e04 待合入 |
| ICD-P1 | 客观题证据信封（P-203 主责，提案） | producer | P-209 草约经 P-200 适配器转六键 `quiz_attempt`；只接 auto、自评留本地 |
| ICD-P2 | 回炉任务与次日证据（P-204→P-201，提案） | consumer | relearnTask 带 questionIds，投影 todayPlan 时被丢弃；本地 due/status 仅 localOnly |
| ICD-P3 | 题卡映射提案（P-206/P-300，提案） | consumer（间接） | 12 候选全 proposed，不含 P-209 整卷真题；不得当题关系已确认 |
| ICD-P4 | P-200↔P-209 接口投影（提案） | consumer | 4 owner/25 文件索引 + 参考适配器 + 各版只读桥；P-200 不验收不写 P-209 |

另含三个通道专属块：`p200Routes`（10 条，R01/02/03/06/07/08/09/10/12/13）、`p200SharedKeys`（10 键）、`p200Buses`（B1/B2/B4/B5/B6）、`p200Inventory`（11 个适配器/桥/覆盖单/查询台 + alreadyDone + p209V2DoesNotRedo）、`todayPlan`（字段、R2 映射、`carriesQuestionIds:false` 证据链、回查规则、合法示例）。

## 怎么查

```bash
node 学业工作台/盘点/项目体系/回执/P-209/互通/v2/channels/p200-p201/build-channel.mjs
```

- 今日计划：`reasonCode==='R2' && source==='dueQueue'` 识别回炉项；`taskId` 约定 `<unitId>-relearn`；**不要从 title 抽题号**。
- 题号回查（未来运行态）：`taskId/unitId` → P-204 `deriveDueQueue()` 的 `dueQueue.pendingQuestionIds` / `items[].questionIds`（候选未合入，当前不可用）；或按 `unitId` 聚合 P-203 auto 事件（active=0）。
- 题关系：`questionId → subject/secId/typeId/unitId/level` 只认 P-401 正式关系；缺失即 `E_QUESTION_RELATION`，fixture 映射仅 `fixtureOnly`。
- 学习内容：拿到 `GK2026-*` 后用 v1 `indexes.byQuestionId` 取学习卡/回忆单元（内容链，不是回炉队列）。
- 状态守卫：P-209 本地 `reviewTask.status=passed` 被 `E_REVIEW_STATUS` 拒绝（v11/v12/v15/v16 实测 held=1/actionable=0）。

## 关键缺口（channel.json 共 8 条，此处 6 条）

1. **G-P201-01 P0**：todayPlan item 六字段无 `questionIds`；P-204 设计稿 §2.3 曾期望携带，与 v0.3/v0.4 契约及 `toTodayPlanItems` 实现不一致（契约落差）。
2. **G-P401-01 P0**：题关系 live 3/163、160 候选 `candidate-not-official`；v15 65/65、v16 10/10 客观草约被拒。
3. **G-P204-01 P1**：回炉候选待命未合入，89/89 为注入/控制测试，无真实次日证据；未切 v0.4 复跑。
4. **G-P201-02 P1**：todayPlan 应用接线未落地，六科正式采用 0/6、五科补丁 PENDING 0/2，无运行态计划实例。
5. **G-P203-01 P1**：25 道客观候选未合 active（active=0），`evidenceMode/gradedBy` 等待 learning-evidence 登记。
6. **G-P206-01 / G-SOURCE-DRIFT-01 P1/P2**：825 卡无题级挂接、题卡映射 0 确认；索引/ICD 对齐为 12-30 快照（查询台到 12-31 11:49，P-209 已 v1.3），另记 P-206 自检 59/60 源哈希漂移线索。

## 提案（channel.json 共 6 条，此处 5 条；第 6 条 PR-P200-01 为刷新只读索引 P2）

1. **PR-P204-01 P0**：dueQueue 增加按 `taskId/unitId` 回查 `pendingQuestionIds` 的只读出口（候选合入时）。
2. **PR-P401-01 P0**：先把 v15/v16 错题与 5 道可直接映射题转 active，语文英语 89 题走整科建节草案。
3. **PR-P201-01 P1**：评估 R2 item 增加可选 `questionIds/relearnTaskId`（契约 v0.5），并推进 v0.4 应用接线。
4. **PR-P203-01 P1**：客观证据信封合入 active、登记待登记字段，开放 P-209 auto 草约消费。
5. **PR-P206-01 P1**：复核 12 个题卡候选、明确 P-209 真题题级挂接口径并修自检漂移。

每条均带 `evidence` 仓库相对路径指针；`to` 限定 P-200/P-201/P-203/P-204/P-206/P-401。

## 自检数字

- `entries=7`（ICD 正式行 3 + ICD-P 提案 4）；`p200Routes=10`；`p200Inventory.adapters=11`；`gaps=8`；`proposals=6`。
- `sources=17`，全部现场 `node:crypto` 重算 bytes/sha256，与 `channels/_基线-pins.json` **17/17 一致**；v1 两份基线（数据互通索引 1,504,122 B、学习吸收层 3,334,267 B）同样一致。
- `channel.json` 可 `JSON.parse`，必带顶层字段 0 缺失；`todayPlan.carriesQuestionIds=false`（契约+实现+示例三重核对）。
- 写入边界：仅本目录 `channel.json`、`README.md`、`build-channel.mjs`；未改任何其他路径，未执行 git add/commit。
