# P-200 v7 回顾记录投影器（给 P-209 的只读集成说明）

- 文件：`回执/P-200/p209-v7-review-bridge/project-p209-v7-review.mjs`
- 自测：`node 回执\P-200\p209-v7-review-bridge\selftest-v7-review-projector.mjs` → **PASS 20/20**
- 模块 schema：`shouzhong/p200/p209-v7-review-projector/v0.1`
- 定位：把 P-209 v7 第五步「回顾/校准」的 localStorage 记录 `p209-v7-review-v1`（cardId 为键）原子地投影为 P-204 回炉任务与 P-201 今日计划项。**不写任何专题状态，不生成 P-203 客观证据**。

## 给 P-209 的调用方式

```js
import { projectV7Review } from '<...>/p209-v7-review-bridge/project-p209-v7-review.mjs';

const out = projectV7Review({
  reviewRecords: JSON.parse(localStorage.getItem('p209-v7-review-v1') || '{}'),
  cards: window.__METHOD_PACK__.cards,          // 需要每张卡有 id 与 questionId
  questionRelations: relationsByQuestionId,     // 必须来自 P-401 正式题关系（subject/secId/typeId/unitId）
  today: '2026-12-30',                          // 投影当天 YYYY-MM-DD；P-204 due 取它
  href: ''                                      // 可选深链
});
```

`questionRelations` 目前 **19/19 全缺**，只是接口契约占位；在 P-401 补齐前，任何真实 relearn 记录都会以 `E_QUESTION_RELATION` 原子失败，这是预期保护，不应绕过或伪造关系。

## 行为契约

| 输入/情形 | 行为 |
| --- | --- |
| `status === 'relearn'` | 先经 `cards.id → questionId` 解析，再要求每题有 P-401 关系，按 `unitId` 分组生成 `tasks[{p204Task,p201Item}]` |
| `status === 'passed'` | 不进入 P-204/P-201；仅留在 `localOnly.passedCardIds` |
| 无 relearn 记录（空或全 passed） | 返回 `status: 'EMPTY_QUEUE'`、`tasks: []`，不抛错 |
| 任一 relearn 题缺 P-401 关系 | 整单抛 `V7ProjectionError('E_QUESTION_RELATION')`，`detail.missingQuestionIds` 列出全部缺项；**不产生部分任务** |
| 记录引用未知方法卡 | `E_CARD_UNKNOWN` |
| 多个方法卡指向同一题号 | `E_DUPLICATE_QUESTION` |
| `status` 非 passed/relearn | `E_REVIEW_STATUS` |
| `at` 非 `YYYY-MM-DD` | `E_AT_FORMAT` |
| `today` 非 `YYYY-MM-DD` | `E_TODAY` |
| 方法卡缺 id / 缺 questionId / 重复 | `E_CARD_ID` / `E_CARD_QUESTION` / `E_CARD_DUPLICATE` |
| 输入 `reviewRecords` 非对象 | `E_REVIEW_RECORDS` |

## 输出字段（PROJECTED）

- `tasks[]`：每项 `p204Task`（`taskId=unitId-relearn`、`kind='relearn'`、`reasonCode='R2_RELEARN'`、`due=today`、`source='relearn'`、`questionIds`）与 `p201Item`（`reasonCode='R2'`、`source='dueQueue'`）。
- `localOnly.records[]`：`cardId/questionId/errorType/thought/rule/nextAction/status/at`，只留本地，**不得进入 P-203 或覆盖 v8 的 multi-partial-v1 客观得分**。
- `droppedForP203`：`errorType/thought/rule/nextAction/status/at`。
- `passedSkipped`、`relearnCount`、`considered`。

## v9 化学 19 题方法卡同样适用（2026-12-30 21:42 回执）

P-209 v9 与 v7 同构：`window.__METHOD_PACK__` schema `p209/method-pack/v0.5`，19 张卡 `M-HX-01—M-HX-19` → `GK2026-HX-01—GK2026-HX-19`（19/19 可解析），回顾存储在 `p209-v9-chem-review-v1`（独立键），记录形状与 v7 相同。调用时只需把 `reviewRecords` 换成从 `p209-v9-chem-review-v1` 读取的对象、`cards` 换成 v9 的 `window.__METHOD_PACK__.cards`。化学 19 题同样没有 P-401 正式题关系，真实 relearn 记录会原子失败 `E_QUESTION_RELATION`；v9 本轮只做方法卡，未接化学自动判分闭环，投影器输出同样只进 P-204/P-201、不送 P-203。

## v10 生物 22 题方法卡同样适用（2026-12-30 21:52 回执）

P-209 v10 仍是 `p209/method-pack/v0.5`、`p209/method-card/v0.2`：22 张卡 `M-SW-01—M-SW-22` → `GK2026-SW-01—GK2026-SW-22`（22/22 可解析），回顾存储在 `p209-v10-bio-review-v1`（独立键）、进度在 `p209-v10-bio-progress-v1`，记录形状与 v7 相同。调用时传 v10 的 `window.__METHOD_PACK__.cards` 与 `p209-v10-bio-review-v1` 读出的对象即可；缺 P-401 正式题关系时同样原子 `E_QUESTION_RELATION`。v10 新增的 `p209-v10-bio-metrics-v1`（首点/计时/attempts/wrongTools）是本地学习行为统计，**不是 `quiz_attempt`、不进 P-203/P-204**，本投影器不消费它。

## 红线

1. 回顾记录不是 `quiz_attempt`：无 `id/sessionId/ts/evidenceMode`，不得伪装成 auto 证据送 P-203。
2. 本地 `dueDate/nextDue/status/passedAt/source` 不进 P-204/P-201；P-204 的 `due` 只取 `today`。
3. 投影器只做纯函数转换，不写任何文件、不调存储、不改 P-209/P-204/P-201 状态。
4. `selftest` 的 3 条关系是测试 fixture，不是正式 P-401 映射；正式 `readyForProjection` 仍为 `false`，待 P-401/P-209 补正式题关系后再复跑探针。
