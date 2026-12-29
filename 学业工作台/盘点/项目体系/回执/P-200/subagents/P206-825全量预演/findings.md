# P-206 · 825 条 gsrc.gaokao 全量只读预演报告（findings）

- 执行：P-200 子智能体（只读预演；不写 content/应用/法/项目总表/状态，不改 `P206首棒-100卡试点/`、`P206-E04前端分块原型/`、`P206首棒-考法schema/`）
- 日期：2026-12-29
- 产物（本目录）：`rehearse-825.mjs`、`rehearsal-report.json`、`check-rehearsal.mjs`、`findings.md`
- 数据源：`content/knowledge/boards/*.json`（43 个）+ `unassigned.json`（16 卡）→ `cards[].gsrc.gaokao.length > 150` = **825**
- 抽取器：与 `P206首棒-100卡试点/build-pilot.mjs` 的 `extractFields` **逐字同算法**（函数复制，未改源文件）；已用试点 100 条对比验证 **100/100 一致、0 差异**

## 0. 结论（一句话）

**按首棒原样抽取器：824 / 825 过门禁，1 条需规则补（不是数据错、不需改原文）——`SX-GN-023` 因半开区间 `(0,1]` 的未闭合 ASCII `(` 让 `splitTop` 深度不归零、整句吞并，导致 `angles` 为空、`pitfallsMissing=1`。把 `splitTop` 改为「括号/引号在当前串内成对配平时才计入深度」后模拟重跑：825 / 825 全过门禁、试点 100 卡 0 差异（仅 `SX-GN-023` 一条变化）→ 规则修正后即可扩全量，无需人工改文本。**

## 1. 总量与分布（报告 `rehearsal-report.json.totals`）

| 项 | 值 |
| --- | ---: |
| 总数（`gsrc.gaokao` >150） | 825 |
| 学科分布 | 物理 363｜生物 251｜数学 76｜英语 68｜语文 46｜化学 15｜未分科 6 |
| gatePass（原样算法） | 824 |
| gateFail | 1（`SX-GN-023`，fails: `angles 为空`） |
| extractionFailures / emptyWithoutReason | 0 / 0 |

边界与缺失统计（原样算法）：
- `stepsMissing` 13（= 无「关键一步是」13 条：生物 12 + 物理 1）
- `stepsSingle` 98（有步骤句但切出 1 条，schema 允许）
- `pitfallsMissing` 1（`SX-GN-023`，修正后为 0）
- `motherMissing` 0
- `examplesMissing` 193（修正后 192）
- `noKeyStepPhrase` 13 / `noCommonPitfallPhrase` 30 / `noQuote` 335

模板 parts 数直方图：`1:98｜2:469｜3:215｜4:28｜5:2｜null(无步骤句):13`（合计 825）；**模板 anomalies = 0**（无 parts.length ≠ steps.length、无 steps 非空而 template null、无 parts 空）。

## 2. 切片长度与 E05 阈值 120（报告 `slices`）

- 切片总数 **7912**；最大切片 **134 字**（`YY-B02-07` / 英语 / 考察角度，内容为阅读理解 A 篇应用文说明整句）。
- **超 120 字切片 = 8 个，涉及 4 张卡**，全部为英语 `YY-B02` 阅读理解：字段分布 angles 4 + motherQuestions 4（母题回退整句所致）；学科分布全部英语。
- Top 超 120 条目（8 条，按字数降序；sheet 中 `top10` 字段保留全部 8 条）：

| # | cardId | 学科 | 字段 | 字数 |
| ---: | --- | --- | --- | ---: |
| 1 | YY-B02-07 | 英语 | 考察角度 | 134 |
| 2 | YY-B02-07 | 英语 | 母题 | 134 |
| 3 | YY-B02-01 | 英语 | 考察角度 | 133 |
| 4 | YY-B02-01 | 英语 | 母题 | 133 |
| 5 | YY-B02-06 | 英语 | 考察角度 | 127 |
| 6 | YY-B02-06 | 英语 | 母题 | 127 |
| 7 | YY-B02-10 | 英语 | 考察角度 | 124 |
| 8 | YY-B02-10 | 英语 | 母题 | 124 |

**建议在抽取层如何切分（不是前端截断）**：
- 在 `extractFields` 后增加「≤120 字切分」步骤：对超 120 的 `text` 先按顶层 `，`/`；` 切分；若某片仍 >120 再按顶层 `、` 切分；每一片仍是原文逐字子串（`splitTop` 保证，不丢字、不改字）。
- 本报告已做模拟（`slices.resplitSimulation`）：8 个超 120 切片按顶层 `，；` 切后**仍超 120 的为 0**，切后最长段 **102 字**；不需要前端截断。若仍有个别超 120 的，保留原句并打 `longSlice: true` 标记交由 UI 折叠，不硬截。
- 注意：切分应只作用于展示用切片（`angles/motherQuestions/pitfalls/steps/examples` 的 `text`），并保留原文 `original.gaokao` 不动，便于回滚与溯源。

## 3. 异常清单与规则修正（报告 `exceptions` + `proposedFixSimulation`）

| 异常 | 数量 | 明细 |
| --- | ---: | --- |
| extractionFailures（抛错） | 0 | — |
| gateFailures | 1 | `SX-GN-023`（数学 SX-B02，length 208）fails: `angles 为空`；连带 `pitfallsMissing` 记 1（无易错段可抽） |
| emptyWithoutReason（空字段无 reason） | 0 | — |
| templateAnomalies | 0 | — |

**根因**（`SX-GN-023` 原文含 `「求 f(x) 在 (0,1] 上的最小值」`）：`splitTop` 把 ASCII `(` 计入深度，但 `(0,1]` 没有 `)` 闭合，深度一直不归零 → 整个句被吞成 1 个 clause，被 `关键一步是` 分支拿走 → `introClauses` 空 → `angles=[]`、`pitfalls=[]`。
**规则修正（建议）**：`splitTop` 在计数前先判断该括号/引号对在当前串中是否成对配平（`openCount>0 && openCount===closeCount` 才计入深度）。本报告 `proposedFixSimulation` 在内存中模拟了该修正（未改任何源文件）：**gatePass 825 / gateFail 0**；受影响的仅 `SX-GN-023` 一条（修正后 angles 2 条、steps 2 条、pitfalls 4 条、母题 1 条、示例 1 条），试点 100 卡 conformance 仍 0 差异；`pitfallsMissing` 1→0、`examplesMissing` 193→192；超 120 切片仍 8 个、最大 134 不变。

> 说明：该修正在正式窗落规则后，需把 `P206首棒-100卡试点/build-pilot.mjs` 与 schema 校验重新跑一遍（预期 pilot 100 结果不变），再复演本脚本确认 825/825。

## 4. 报告内部数字对照（`check-rehearsal.mjs`，exit 0）

```
报告复核：825 条；gatePass=824 gateFail=1；超120切片=8（4卡，最大134）；修正模拟后 825/825；源文件 44 个哈希一致
check-rehearsal: PASS（通过 33 / 共 33）  exit=0
```
校验内容：重跑 `rehearse-825.mjs` 得相同报告（确定性对比）；现场重算 825 与学科分布；44 源文件 sha256 与报告 before/after/首棒 pilot 快照三方一致；报告各项数字硬校验；修正模拟结果；源文件 mtime 均早于 2026-12-29（未写 content）；本目录无额外文件。

## 5. 给 P-206 正式窗的下一棒建议

1. **先落规则修正 1（阻断项）**：把 `splitTop` 改为「括号/引号配平才计深度」版（仅改 `build-pilot.mjs` 抽取器副本与正式窗维护的抽取器；本预演目录不动），复跑 pilot `check-pilot.mjs`（应保持 PASS）与本 `rehearse-825.mjs`（应 825/825、gateFail=0、`SX-GN-023` 不再失败）。
2. **再落规则修正 2（E05 阈值 120）**：在抽取层对 >120 字切片做「顶层 ，； → 顶层 、」逐级切分（保持原文逐字子串，不截断），然后把该规则并入 `rehearse-825.mjs` 重算并断言 over120=0；E05 回归脚本把「单切片 ≤120 字 + 切片原文子串」写成只读断言。
3. **缺失字段口径确认**：`stepsMissing=13`（保持 `steps:[] + stepsMissingReason`；前端「原文无步骤句」占位）；`examplesMissing=192`（23%）是否对首句再抽/前端隐藏空字段需正式窗定口径；`pitfallsMissing` 修正后 0，schema 的 `pitfallsMissingReason` 分支仍保留兜底。
4. **补边界测试**：本 825 条中没有触发 `pitfallsMissingReason`/`motherQuestionsMissingReason` 的真实样本，建议正式窗加一条人工构造的边界用例（不写 content，放校验脚本 fixture）验证空分支与 reason 门禁。
5. **全量迁移前**：`schema.v0.1.json` 定稿 + 抽取器两处修正 + 100 卡试点回归（应仍 PASS）+ 全量 dry-run 复演（应 825/825、over120=0）+ 人工抽检约 20—30 条（覆盖 `SX-GN-023` 与 8 条超 120 的原卡）+ 向 content 主控确认旁挂落点，再谈写 `content/knowledge/exam-structured/`；保持「删新增即回滚」。
6. **E04 前端分块原型**可先按当前 100 卡继续；全量时注意 `YY-B02` 的切分后长句与 13 条无步骤句、192 条空示例的展示。

## 6. 越界声明

本次仅写入 `回执/P-200/subagents/P206-825全量预演/` 4 个文件；未写 `content/`（44 源文件 sha256 与首棒快照一致，mtime 早于 2026-12-29）、未写 `应用/`、`法/`、`项目总表.json`、`状态/`；未改 `P206首棒-100卡试点/`（7 个文件）与 `P206-E04前端分块原型/`（5 个文件）。