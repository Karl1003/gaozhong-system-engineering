# P-200 × P-209 方法卡回顾投影桥（v7/v9/v10/v13/v14）

只读桥：把 P-209 各科方法卡的「回顾/校准」记录（localStorage 键 `p209-*-review-v1`）按 `p209-v7-review-bridge/project-p209-v7-review.mjs` 契约检查形状，并验证缺 P-401 题关系时的阻断、全 passed 空队列与 fixture 单条形状。

## 覆盖版本

| 版本 | 学科 | 方法卡 | 工具选项 | review 对象 | 构建检查 | 运行断言 | 运行判定 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| v7 | 数学 | 19 | 76 | 0 | 12 | 29/29 | P209_V7_METHOD_RUNTIME_PASS |
| v9 | 化学 | 19 | 76 | 0 | 14 | 30/30 | P209_V9_CHEM_METHOD_RUNTIME_PASS |
| v10 | 生物 | 22 | 88 | 22 | 17 | 34/34 | P209_V10_BIO_METHOD_RUNTIME_PASS |
| v13 | 语文 | 22 | 88 | 22 | 18 | 36/36 | P209_V13_YW_METHOD_RUNTIME_PASS |
| v14 | 英语 | 67 | 268 | 67 | 26 | 41/41 | P209_V14_YY_METHOD_RUNTIME_PASS |
| 合计 | 五科 | 149 | 596 | 111 | 87 | 170/170 | 全 draft、0 verified |

## 结论

- 五版方法卡均与 v7 回顾投影器同构：cardId→questionId 绑定 5/5 一致；v13/v14 的 pack 嵌入卡与 data 卡完全一致。
- 五版均无 P-401 正式题关系：真实 relearn 记录 5/5 以 `E_QUESTION_RELATION` 原子拒绝，不送 P-203；全 passed 5/5 返回 `EMPTY_QUEUE`。
- fixture 单条关系 5/5 可生成 P-204 relearn + P-201 dueQueue（due=today、R2、5 分钟），只验证形状，不是正式题关系，不得当作 P-209 验收。
- 方法卡全 draft（149）、verified=0；v10/v13/v14 的 `review.status=draft` 不等于教师审定；回顾记录、进度、首点/计时埋点只留本地 localStorage，不送 P-203/P-204。
- 五版 `sourceRefs` 仅 `question-bank`（149）与 `question-source`（149），P-206 方法卡引用 0/5 版；五版去重工具名 19/15/20/22/44，`methodLibrary` 仅在 v10（`self-authored-bio-v0.1`）、v13（`self-authored-yw-v0.1`）、v14（`self-authored-en-v0.1`）存在，全部是 P-209 自拟草案，不能当 P-206 方法卡已确认或已挂载。
- P-206 名称字面审计（仅名字去空白/小写比对，不带语义或题级映射）：五科 P-206 卡数 76/15/251/46/68；精确同名 **1 对**（v14 英语「推理判断题」）、字面包含候选 **5 对**（v7 数学 3 + v10 生物 2，含“函数/变量”泛词）、**confirmed=0**；v14 的精确同名也只是通用题型名，不能当方法映射或 P-206 复审。
- checker 实跑 PASS 31/31（含 sourceRefs / P-206 引用 0 / 去重工具名 / P-206 名称字面审计 / MD 口径断言）。

## 产物

- `20261230-P200-P209v13方法卡回顾投影探针.json/.md`
- `20261230-P200-P209v14方法卡回顾投影探针.json/.md`
- `20261230-P200-P209方法卡回顾投影总桥.json/.md`
- `build-p200-p209-method-cards-matrix.mjs`
- `check-p200-p209-method-cards-matrix.mjs`

## 复跑

```powershell
node 学业工作台/盘点/项目体系/回执/P-200/p209-method-cards-bridge/build-p200-p209-method-cards-matrix.mjs
node 学业工作台/盘点/项目体系/回执/P-200/p209-method-cards-bridge/check-p200-p209-method-cards-matrix.mjs
```

## 边界

只读 P-209 隔离样板与 P-200 投影器；不写 P-201/P-203/P-204/P-209，不改正式 `v2-split/`，不把 fixture 关系写成正式映射，不做 P-209 验收。
