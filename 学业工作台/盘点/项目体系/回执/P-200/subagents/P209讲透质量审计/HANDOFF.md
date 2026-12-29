# HANDOFF · P-209 讲透质量审计（子智能体）

- 状态：**完成**（只读审计，只写本目录）
- 日期：2026-12-29

## 本轮完成

1. 独立加载 `content/knowledge/exam-structured/*.json`（7 数据文件 825 条：YW 46／SX 76／YY 68／WL 363／HX 15／SW 251／未分科 6）并 import `回执/P-209/prototype/v2/essence.mjs` 的 `buildEssence`，逐条自动质检并复核 `report.json` 全部数字（一致）。
2. 输出核心数字：825/825 有本质句；长度 min 39／中位 66／max 125；超 120 字 3 条；模板机械拼接 825/825（新增 0 字）；步骤数 1—5 步（98/470/227/28/2）；<6 字步骤 37 条；缺示例 192；母题=题面 593；母题非问句 224；示例全是题面描述 428；名不显 34；12 项结构异常计数详见 findings。
3. 核实源数据缺陷（对 `original.gaokao` 逐条比对）：顿号/括号误切 17 条、切分丢项 7 处、引号不配 2 条、并列分支串成顺序步骤 1 条、未分科源卡名截断 4 条、非名词考点名 8 条。
4. 43 条人工核读（七科各 ≥4 + 13 条 curated 全查 + 单步/两步/多步），给出透 8／透（整理主线）10／基本可用 19／不够透 6 及原文引用。
5. 改进建议：口播讲稿值得自动生成（模板纯拼接，4 条 208—264 字真实样例）；12 项自动检查清单（含 fail/warn 分档）；最弱 20 条 id + 弱点 + 建议。

## 产物（全部在本目录）

- `findings.md` — 主报告
- `weak-20.json` — 最弱 20 条（含 essence/steps/traps/mothers 原文证据与建议）
- `sample-audit.json` — 43 条抽样核读（verdict/note/原文）
- `audit-essence.mjs` `audit-raw.json` — 825 条全量标志与聚合
- `audit-deep.mjs` `audit-deep.json` — 切分/引号/名/示例/`index.html` 计数
- `audit-split.mjs` `audit-split.json` — 切分候选
- `dump-samples.mjs` `sample-dump.txt` `sample-picks.json` — 抽样
- `build-oral-samples.mjs` `oral-script-samples.json` — 口播稿样例
- `rank-weak.mjs` `audit-ranked.json` — 重排
- `build-deliverables.mjs` — 生成 weak-20.json / sample-audit.json

## 未完成与下一步（交给主对话）

0. **版本注记**：本审计读入的是 `index.html` v2.1 快照（7,038,552 B / sha `a8d31d6f…` / `essence.mjs` 5,526 B）。审计期间官方已更新为 v3.0（`report.json` schema `p209-exam-fusion/v3.0`，`index.html` 8,654,724 B，`essence.mjs` 8,942 B，新增 `buildLectureScript`/`summarizeLectures`、`examMethods.lecture` 825 条 6 段 433—858 字）。在更新后的 `essence.mjs` 上重跑 `audit-essence.mjs`：讲透层（buildEssence）全部数字不变，§2—§4 仍成立；**lecture 层是下一轮审计对象**（本轮未审，它同样继承 17 条误切/7 处丢项/母题=题面 593 等源字段问题）。
1. 未改任何官方文件（符合子智能体写权）；建议主对话把 findings §4.2 检查 1/3/4 先加进 `check-preview-v2.mjs`（括号/引号配平 fail、顿号误切 warn）。
2. 17 条顿号/括号误切 + 7 处丢项属 P-206 抽取器（v0.2）缺陷，回 P-206/抽取器修后重生成 825 并复跑 `check-exam-structured.mjs` 与 `check-preview-v2.mjs`；本窗只登记不动手。
3. 母题=题面 593 条、母题非问句 224 条、示例非例 428 条——建议 P-206 字段回填后再生成口播稿。
4. 未分科 4 条截断考点名（0820 脱水缩／0822 氧化型／0823 类囊／0824 自变）与非名词考点名归 P-402 源卡。
5. 复查触发：重跑目录内 7 个脚本；确认无新增 defect 后再写正式回执。

## 下一句续跑提示词

「续跑 P-209 讲透质量审计：先读 `回执/P-200/subagents/P209讲透质量审计/findings.md`，在主对话按 §4.2 把检查 1/3/4 以补丁草案形式写到 `回执/P-200/subagents/P209讲透质量审计/patch-check-preview-v2-草案.md`（不改官方脚本），并把 §4.3 的 17 条误切与 7 处丢项整理成给 P-206 的修复单。」