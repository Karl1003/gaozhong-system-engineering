# HANDOFF · P-206 回填 29 条源级修复（方案 + v0.3 草案实现层）

> 冻结期只读产出，全部在 `回执/P-200/subagents/P206回填源级方案-20261230/`；未改 `回执/P-206/` 官方文件、`content/**`、P-209 冻结快照、归档 P-203/204/205 与任何状态文件。

## 交付物

| 文件 | 用途 |
|---|---|
| `findings.md` | 调研结论：根因分类、pipeline 位置、板源 20 处改动清单、29 条逐条台账、重建/60 项影响 |
| `plan.json` | 机器可读方案：29 条 items、20 处 sourceEdits、R1–R4 pipelineRules（含 R3/R4 锚点）、rebuildImpact 基线 |
| `verify-plan.mjs` | 方案只读验证：`node verify-plan.mjs` → **PASS（15/15）** |
| `pipeline-v0.3.draft.mjs` | 官方 `pipeline-v0.2.mjs` 副本 + 实现 R1–R4；`EXTRACTOR_VERSION='v0.3-draft'`；导出 `extractRawV03/extractFieldsV03/buildRecord/validateFields/splitTopV03Protected` 等 |
| `verify-v03.mjs` | 用 draft pipeline 对 825 条内存全量抽取（应用 sourceEdits 到板源副本，不写盘）；`node verify-v03.mjs` → **PASS（19/19）** |
| `source-edits.patch.json` | 待应用板源补丁：10 文件 / 20 编辑，含 JSON pointer、old/new、preSha256、postSha256IfCanonical、occurrencesExpected |
| `apply-source-edits.mjs` | 补丁应用脚本：默认 dry-run（校验 pre/post hash），`--write` 才写；已跑 **DRY-RUN PASS files=10 edits=20** |
| `apply-runbook-v03.md` | 解冻后逐步命令：预检 → 备份 → 应用补丁 → 装 v0.3 pipeline → 改 check 两处基线 → 重建 → 60/60 → 回滚 → P-209 下游 |
| `generate-plan.mjs`、`gen-patch.mjs`、`repro-check.mjs`、`lab.mjs` | 方案/补丁可复跑辅助（只读） |

## 校验输出摘要（本次实跑）

- `node verify-plan.mjs`：**PASS（15/15）**
- `node verify-v03.mjs`：**PASS（19/19）**
  - draft 管线 `v0.3-draft`、官方 `pipeline-v0.2.mjs` 仍 `v0.2-candidate`（官方未改）
  - 20 处 sourceEdits 单次命中并应用到内存副本；内存板源仍 825 张且 `gaokao>150`
  - 825 条抽取 ID/卡映射与现网一致；29 条达草案目标；其余 796 条零漂移（name/fields/flags）
  - 825/825 通过 `draft.validateFields` 与 gaokao-only 子串检查（含 template.parts）
  - stats 完全匹配 `plan.rebuildImpact.statsAfter`：切片 **7896**、模板段 **1796**、stepsSingle **99**、textBlockTotal **40293**、maxSlice **118**、over120 **0**、longSlice 0、stepsMissing 13 / pitfallsMissing 0 / motherMissing 0 / examplesMissing 192、maxBlock 118、缺失占位 218
  - R3/R4 负向断言：篡改锚点后分别抛 `R3 anchor missing` / `R4 anchor missing`；正向全部锚点逐字存在且 ≤120
- `node apply-source-edits.mjs`（dry-run）：**PASS files=10 edits=20**（未写文件）

## 核心结论

29 条源级闭环 = **10 个板源文件 20 处改动**（14 条 `gsrc.gaokao` 易错条目间 `、→；`、2 条错引号修正、4 条 `unassigned.json` `disp_name` 补全）+ **P-206 管线 R1–R4**。解冻后按 `apply-runbook-v03.md` 执行；`check-exam-structured` 60 项只需同步改 2 处字面基线：第 105 行 `stepsSingle 98→99`、第 203 行 `textBlockTotal 40343→40293`；第 139 行是动态断言（17588，可选改文案）。

## 待决/风险

- R3/R4 采用源锚定 + 构建期断言（2 条步骤保护 / 10 条 examples 修订），保证本单零附带漂移；全局 examples 整句化预计会改 405 条，全局步分规则 40+ 条，留待 P-206 后续专项评审。
- 板源 14 处 `、→；` 属标点规范化，写回前需 P-402/内容主控确认；若退回，只能保留 P-209 的 pitfalls 展示层覆盖（不推荐）。
- 4 条 `unassigned` 卡仍 `noncon=true`，本方案只改 `disp_name`（P-206 record.name 来源）；是否同步 `c` 由 P-402 定（不影响 60 项）。

## 2026-12-30 补记 · P-210 六科接口缺口关闭清单（只读）

- 产物目录：`回执/P-200/subagents/P206回填源级方案-20261230/p210-six-subject-interface-gap-closeout/`
  - `p210-six-subject-interface-gap-closeout.json`（24 格逐科清单：今日/学习节/证据/回炉，含已闭/可闭/外部待闭、owner、最小可执行接口单；95,630 B，sha256 `b26803ffe5f942fa0635a913afbda1b9943f176550dc59fcb39462bc3c71ca1b`）
  - `p210-six-subject-interface-gap-closeout.md`（可读版逐科接口关闭清单；23,684 B，sha256 `61860f62700d091579f225f7e8e4d250b7fe73cf06596412ba860cab4a2bb129`）
  - `check-p210-six-subject-interface-closeout.mjs`（只读校验脚本；22,969 B，sha256 `eb92f4e9ce0a50cef5d05ee05862abae9e3cd52754fd6a59e9426668b67aef65`）
- 校验结果：`node 回执/P-200/subagents/P206回填源级方案-20261230/p210-six-subject-interface-gap-closeout/check-p210-six-subject-interface-closeout.mjs` → **PASS（通过 838 / 共 838，失败 0，exit 0）**；输出 `subjects=6 cells=24 status=已闭:1 可闭:6 外部待闭:17`；P-206 官方校验复跑 PASS 60/60（825 / 7896 / 1796 / 99 / 40293）；脚本同步复跑 P-201、P-208、六科运行卡、P-200 接口单校验均 exit 0。
- 核心结论：24 格中 已闭 1（SX-4-4 今日接口）、可闭 6（六科学习节运行卡草案/验收命令已备）、外部待闭 17；**P-206 回填后 825 条 exam-structured 无 questionId/sectionId/questionRef 映射字段，question-card-map.json 不存在，题卡直接命中 0/6、12 条候选全部待核，六科 exam chain 均未通，统一标外部待闭，不得写成已通**。
- 主对话验收：主对话已复核并采用上述 MD/JSON/check，并已写入正式提案 `回执/P-200/proposals/20261230-P210六科接口缺口关闭清单.md`（正式提案由主对话写入，不在本子目录写域）。
- 边界：本轮仅追加本 HANDOFF 补记；未改任何官方状态、回执、`content/**`、应用、P-209 冻结快照及归档 P-203/P-204/P-205，未改其他文件。