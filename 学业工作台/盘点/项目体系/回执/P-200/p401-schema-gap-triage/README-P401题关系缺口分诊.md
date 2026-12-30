# P-200 → P-401 题关系缺口分诊（160 题）说明

## 是什么

把 `20261230-P401补关系工作表-160题.csv` 的 160 题待补关系，逐题对照 P-401 当前 `content/learning/types.json`（58 节 / 173 题型：SX 25/77、WL 19/53、HX 11/34、SW 3/9、YW/YY 0 节），分诊“现有 P-401 节—题型词表能否承载”。

它是 P-200 的**只读建议**，不是正式题关系，不改 `types.json` / `question-map.json` / 工作表，也不写 P-401。所有行 `advisory=true`、`needsOwnerReview=true`、`writesP401=false`，`ownerDecision` 留空由 P-401 owner 回填。

## 结论（2026-12-31 00:45 快照）

| 分诊类 | 含义 | 题数 | 占比 |
| --- | --- | ---: | ---: |
| `MAPPABLE_EXISTING` | 现有题型可直接承载，给候选 secId/typeId | 5 | 3.13% |
| `PARTIAL_EXISTING` | 现有节/题型部分可用或跨多节多题型，需 owner 定主归属/扩题型 | 5 | 3.13% |
| `NEEDS_NEW_SECTION_OR_TYPE` | 学科有 schema，但现有词表未覆盖该知识域 | 61 | 38.13% |
| `NEEDS_NEW_SUBJECT_SCHEMA` | 整科无任何节/题型定义（YW 22 / YY 67） | 89 | 55.63% |

- 现有词表可直接承载 **5/160（3.13%）**；非直接可映射 **155/160（96.88%）**；需先做节—题型 schema 工作 **150/160（93.75%）**。
- 按科：SX 16（0 直接/1 部分/15 扩节题型）、HX 19（2/2/15）、SW 22（2/1/19）、WL 14（1/1/12）、YW 22（整科建节）、YY 67（整科建节）。
- 5 个可直接用现有题型的候选：
  - `GK2026-HX-02` → `HX-1-1` / `HX-1-1-T1`（物质分类方法）
  - `GK2026-HX-05` → `HX-4-2` / `HX-4-2-T2`（元素位置、结构与性质推断）
  - `GK2026-SW-04` → `SW-5-4` / `SW-5-4-T1`（光合作用的过程与场所）
  - `GK2026-SW-07` → `SW-5-1` / `SW-5-1-T2`（酶的特性与影响因素）
  - `GK2026-WL-05` → `WL-3-5` / `WL-3-5-T1`（共点力平衡条件与求解）
- 5 个部分可用：`GK2026-HX-03`（跨核素/离子方程式/电子式，缺加聚方程式）、`GK2026-HX-07`（缺超分子）、`GK2026-SX-03`（集合运算 SX-1-3 与三角求值 SX-5-2 跨节）、`GK2026-SW-10`（光合曲线 SW-5-4-T2 + 缺群落演替）、`GK2026-WL-12`（WL-4-2-T1/T2/T3 整节实验，需定单题型）。

## 为什么关键

160 题空白工作表原来的隐含假设是“补关系=填 secId/typeId”。分诊显示 P-401 `types.json` 实际只覆盖部分必修章节（生物仅 3 节、语文/英语 0 节），**150 题不是缺人填表，而是缺节—题型定义**。P-401 应先扩 schema（尤其 YW/YY 整科，SW 生态/遗传/调节/基因工程，HX 有机/结构/平衡/电化学，WL 必修二与选择性必修，SX 数列/导数/向量/复数/立体几何/解析几何/概率统计），再谈逐题补关系。

## 文件

- `build-p200-p401-schema-gap-triage.mjs`：构建脚本，人工判定 10 条（5 直接 + 5 部分），其余按学科规则归类；含 `--json` 只读重跑。
- `check-p200-p401-schema-gap-triage.mjs`：独立校验 27 项（源哈希、160 行完整性、逐科计数、候选 sec/type live 校验、CSV BOM/列/行、MD 口径、44 桶/150 题扩节分桶覆盖、扩节 CSV、CLI 重跑一致、P-401 源未被改写）。
- `20261231-P200-P401题关系缺口分诊.json`：完整数据（160 行 + 现有 58 节/173 题型底数 + 44 桶/150 题扩节分桶 + 来源哈希）。
- `20261231-P200-P401题关系缺口分诊.md`：人读版（结论、按科分布、5+5 明细、61 题清单、44 桶扩节建议、边界）。
- `20261231-P200-P401题关系缺口分诊.csv`：160 行可回填表（UTF-8 BOM，15 列，含空白 `ownerDecision` 列）。
- `20261231-P401扩节-题型建议清单.csv`：44 桶 / 150 题（SX 9/HX 12/SW 10/WL 11/YW 1/YY 1），每桶含建议节/题型域、题数、题号与 knowledge；建议名不是 P-401 正式节名/题型名。
- `build-p200-p401-five-priority-proposal.mjs` / `check-p200-p401-five-priority-proposal.mjs`：把 5 条可直接用现有题型的候选做成独立的 15 列工作表子集建议包（与原 160 题工作表同表头；`candidateSecId`/`candidateTypeId` 已填，`candidateLevel` 留空由 P-401 owner 定级，`notes` 写依据与 advisory 声明），并校验 13 项（PASS 13/13）。不改原 160 题工作表与 P-401。
- `20261231-P401五题优先补关系建议.csv` / `.json`：5 题建议包（HX 2 / SW 2 / WL 1）。实跑收集器 `已填 5 / 未填 0 / 错误 0 / 可输出关系 5`，预检器 `--scope all --strict-p401-types --today 2026-12-31` 得 `PROJECTED 4 / MISSING_RELATION 145 / BLOCKED 0 / NO_METHOD_CARD 14 / 范围外 0`（4 条方法卡候选可投影，物理 WL-05 关系字段齐备 1/非法 0、无方法卡不投影）；仅为预检演练证据，不代表正式关系或定级。
- `propose-p200-p401-expansion-schema.mjs` / `check-p200-p401-expansion-schema-draft.mjs`：为 42 个 `NEEDS_NEW_SECTION_OR_TYPE` 桶各出 1 节 + 1 题型 `DRAFT-<bucketId>` / `DRAFT-<bucketId>-T1` 草案骨架（不写 P-401），并模拟合并后覆盖提升；checker PASS 15/15。
- `20261231-P401扩节schema草案.json` / `.md`：底数 58 节/173 题型 → 合并草案 100 节/215 题型；现有直接 5 + 草案覆盖 61 = **66/160 (41.25%)** 潜在直接可映射；**89/160 (55.63%)**（YW 22/YY 67）仅列为整科多节多题型设计包，不按 1 节 1 题型模拟；5 条部分可用仍待 owner 定主归属。
- `build-p200-p401-partial-decision-sheet.mjs` / `check-p200-p401-partial-decision-sheet.mjs`：为 5 条 PARTIAL_EXISTING（HX-03/HX-07/SW-10/SX-03/WL-12）逐题出 2—3 个归属选项（共 13 选项），推荐 HX-03 A / HX-07 A / SW-10 A / SX-03 A / WL-12 B（仅 advisory），每题含取舍说明、`ownerDecision` 留空；锚点回查 live `types.json`，checker PASS 12/12。
- `20261231-P401五题部分可用-归属决策单.json` / `.md`：上述 5 题 13 选项决策单（advisory=true/writesP401=false/needsOwnerReview=true），不改 P-401、不替 owner 定级。
- `design-p200-p401-ywyy-schema.mjs` / `check-p200-p401-ywyy-schema-design.mjs`：把 89 条 `NEEDS_NEW_SUBJECT_SCHEMA`（YW 22 / YY 67）落成 12 节 / 33 题型 `DRAFT-*` 草案（YW 7 节/22 题型/22 题，1 题 1 型；YY 5 节/11 题型/67 题，按篇章/题型聚合），并实测落库前置：`map.json` 对 12 个 exam 域节命中 0/12，需先选 A（map 增补）或 B（build-relations 支持 exam 节）；checker PASS 15/15。
- `20261231-P401语文英语整科建节设计草案.json` / `.md`：上述 12 节 / 33 题型 / 89 题设计草案，逐题型含题号、知识原文、建议 questionRule / keywords / nodeIds，`ownerDecision` 全空；文首写明 map 前置选项 A/B 与 `ownerDecision` 留空。
- `simulate-p200-p401-ywyy-map-option-a.mjs` / `check-p200-p401-ywyy-option-a-simulation.mjs`：只在内存副本按 `build-relations.mjs` 同口径验证——不改 map 时 12 条「节不存在」错误（草案 0/12 节、0/33 题型）；选项 A 增补 12 个 exam 域节后全量 70/70 节、206/206 题型 0 错（草案 12/12 节、33/33 题型通过）；关键词自命中 33/33 题型、89/89 题；checker PASS 10/10。
- `20261231-P401语文英语-map选项A结构模拟.json`：上述只读模拟结果（baseline / optionA / keywordSelfCoverage / 结论 `OPTION_A_STRUCTURALLY_VALID_BASELINE_BLOCKED_BY_MAP`）。
- `build-p200-p401-owner-decision-board.mjs` / `check-p200-p401-owner-decision-board.mjs`：把 160 题待补工作表汇总成 4 工作包（WP1 直接 5 / WP2 扩节 42 桶 61 题 / WP3 语文英语 12 节 33 题型 89 题 / WP4 部分可用 5 题 13 选项），160/160 去重分配；6 步 owner 执行顺序；若 WP1+WP2+WP3 全采纳投影 active 158/163（96.93%）、节/题型 112/248；checker PASS 15/15。
- `20261231-P401题关系补齐-owner总决策板.json` / `.md`：上述 4 包总决策板，board 与各包 `ownerDecision` 全空，供 P-401 owner 逐包勾选。
- `propose-p200-p301-map-exam-sections.mjs` / `check-p200-p301-map-exam-sections-proposal.mjs`：把选项 A 落成给 P-301 map owner 的可审清单——在 YW/YY chapters 末尾各追加 `YW-EXAM` / `YY-EXAM` 1 章（12 节 / 45 nodes / 33 题型 / 89 题），每节 nodes 取题型 nodeIds 保序去重并集（66/66 引用解析）；关键发现：直接去掉 `DRAFT-` 前缀得 `YW-1-1` 等 12 个 ID 与 live map 教材节 **12/12 冲突**，提案正式 ID 改 `<学科>-EX-*`（0 冲突）；内存克隆 live map 追加 2 章后 170 节 0 重复、原 158 节保留；advisory/writesMap=false/writesP401=false，待 P-301/P-401 审定；checker PASS 14/14。
- `20261231-P301-map-exam域12节增补提案.json` / `.md`：上述提案（`owners`：proposer P-200 / mapOwner P-301 / schemaOwner P-401 / coordinate P-206）。

## 复跑

```bash
node 学业工作台/盘点/项目体系/回执/P-200/p401-schema-gap-triage/build-p200-p401-schema-gap-triage.mjs
node 学业工作台/盘点/项目体系/回执/P-200/p401-schema-gap-triage/check-p200-p401-schema-gap-triage.mjs
node 学业工作台/盘点/项目体系/回执/P-200/p401-schema-gap-triage/build-p200-p401-five-priority-proposal.mjs
node 学业工作台/盘点/项目体系/回执/P-200/p401-schema-gap-triage/check-p200-p401-five-priority-proposal.mjs
node 学业工作台/盘点/项目体系/回执/P-200/p401-schema-gap-triage/propose-p200-p401-expansion-schema.mjs
node 学业工作台/盘点/项目体系/回执/P-200/p401-schema-gap-triage/check-p200-p401-expansion-schema-draft.mjs
node 学业工作台/盘点/项目体系/回执/P-200/p401-schema-gap-triage/build-p200-p401-partial-decision-sheet.mjs
node 学业工作台/盘点/项目体系/回执/P-200/p401-schema-gap-triage/check-p200-p401-partial-decision-sheet.mjs
node 学业工作台/盘点/项目体系/回执/P-200/p401-schema-gap-triage/design-p200-p401-ywyy-schema.mjs
node 学业工作台/盘点/项目体系/回执/P-200/p401-schema-gap-triage/check-p200-p401-ywyy-schema-design.mjs
node 学业工作台/盘点/项目体系/回执/P-200/p401-schema-gap-triage/simulate-p200-p401-ywyy-map-option-a.mjs
node 学业工作台/盘点/项目体系/回执/P-200/p401-schema-gap-triage/check-p200-p401-ywyy-option-a-simulation.mjs
node 学业工作台/盘点/项目体系/回执/P-200/p401-schema-gap-triage/build-p200-p401-owner-decision-board.mjs
node 学业工作台/盘点/项目体系/回执/P-200/p401-schema-gap-triage/check-p200-p401-owner-decision-board.mjs
node 学业工作台/盘点/项目体系/回执/P-200/p401-schema-gap-triage/propose-p200-p301-map-exam-sections.mjs
node 学业工作台/盘点/项目体系/回执/P-200/p401-schema-gap-triage/check-p200-p301-map-exam-sections-proposal.mjs
```

已接入 `interop-health` 第 15—22 项（owned 25/25、总 28 项，checker 22/22）与查询台 v1.0 `p209.p401SchemaGap`、`p209.p401FollowUps.*`（含 `mapExamSectionsProposal`，console checker PASS 51/51）；工作表 `20261230-P401补关系工作表-160题.csv` 哈希保持 `7037f4e4…399224a` 未改。
