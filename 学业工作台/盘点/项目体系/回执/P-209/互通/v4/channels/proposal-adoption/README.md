# C0 提案采纳扫描 · proposal-adoption（P-209 互通 v4）

一句话：对 v2/v3 共 **46** 条提案逐条以目标项目现盘字段/回执判定采纳，结论 **26 no-active-window / 19 not-adopted / 1 partial**；16 条挂 5 份字段级采用草案。

## 判定口径

- 只认目标项目现盘字段、正式契约或**目标项目自己的回执**中的明确落地；P-209 自身文件不算「被其他项目采纳」的证据；找不到任何落地证据一律 `not-adopted`。
- 目标为待命/已完成/待启动，且状态文字写明不再排活/归档/待父级调度 → `no-active-window`；候选级实质（未合入代码/草案）在 `evidenceNote` 说明，不冒充采纳。
- 每条含 targetState（status/updatedAt/updatedBy/nextAction 摘要）、evidence[]（path+locator+逐字 quote）、needsFieldDraft/draftRef/draftWhy；sources 76 份现场 bytes+sha256，路径全部仓库相对正斜杠。

## 46 条汇总（按版本 × 采纳）

| 版本 | no-active-window | not-adopted | partial | 合计 |
| --- | ---: | ---: | ---: | ---: |
| v2（21） | 17 | 4 | 0 | 21 |
| v3（25） | 9 | 15 | 1 | 25 |
| 合计 | **26** | **19** | **1** | **46** |

按 `to` 原值分布（复合目标保留原样，主目标取首个项目号）：

| to | 条 | to | 条 |
| --- | ---: | --- | ---: |
| P-200 | 5 | P-201 | 3 |
| P-203 | 4 | P-204 | 6 |
| P-205 | 3 | P-206 | 2 |
| P-208 | 3 | P-210 | 3 |
| P-211…P-216 | 1 | P-300 | 1 |
| P-301 | 2 | P-302 | 1 |
| P-318/P-312 | 1 | P-401 | 9 |
| P-402 | 1 | P-402/P-401 | 1 |

草案解锁链 16 条：p401-question-knowledge×5、p201-todayplan-questionids×2、p208-stage-question-pointer×2、p210-six-card-hooks×3、p300-param-direct×4。P-C3-06、P-210-V3-01 已被并行草案 `fromProposals` 并入，C0 按映射不重复挂 ref（draftWhy 已注明）。

## 关键发现（证据均为现盘）

1. **题→考点外键链未解锁**：`content/learning/question-map.json` 实读 815 条、GK2026 active 仅 3 条（SX-3-2/SX-4-2/SX-5-4，L6621-6629 仅有 knowledge 名称串，无 knowledgePointId 外键）；P-401 状态「待父级调度」。
2. **三条解锁链采用均为 0**：P-201/P-208 五科补丁 `--check` PENDING 0/2（`回执/P-200/p208-p201-adoption-tool/ADOPT-TOOL.md` L16/L30）；六科运行卡 0/6、verdict=PENDING（`回执/P-200/p210-acceptance-gate/live-acceptance.json` L5-11）；P-300 0004–0020 共 17 步未合入真实应用（`回执/P-300/20270101-接力第十六棒-0020…md` L3）。
3. **归档项目候选漂移**：P-204 `relearn-path.mjs` L1 自陈「草案，未并入产品」（pendingQuestionIds 在 L251/L355）；P-205 `unitId-targetId-map.v1.1.json` L7 仍 7 节 64 条、无 idNamespace/landingStatus；P-203 正式契约 `应用/contracts/learning-evidence.json` L424-429 无 evidenceMode/gradedBy 等字段。
4. **唯一 partial=P-C3-05（P-200）**：`回执/P-200/subagents/P206回填源级方案-20261230/p210-landing-gates/HANDOFF.md` L42/L49 已声明「未采信 header 口径、按真实文件判 PENDING」，但声明在中段、未置顶且派工卡措辞未改，故部分采纳。边界：p300-c4-p6 不升 partial——P-302 `推荐规则-v3.md` L50/L106-109 虽已含 params 枚举与原因码，但早于 0020、未引 0017 resource 跳转形态。
5. **P-318 未立项**：项目总表、`状态/P-318.json`、`回执/P-318/` 均不存在；p300-c4-p5 主目标落 P-312（进行中，R-01/02/07 归主线）。
6. **无活跃窗目标**：P-203、P-204、P-205、P-206、P-401、P-402（P-401 为待启动待父级调度，余为待命/已完成/待命）；26 条 NAW 只能等父级调度或主线合入。

## 怎么重跑

```powershell
node "学业工作台/盘点/项目体系/回执/P-209/互通/v4/channels/proposal-adoption/build-channel.mjs"
```

确定性：不读系统时钟/随机数，两次运行 `channel.json` 逐字节一致；首行打印 `P209_INTEROP_V4_CHANNEL_OK proposal-adoption entries=46 sources=76 gaps=5 proposals=6 bytes=138462`。脚本只写本目录 `channel.json`，不写 pins/README，不 git、不部署。
