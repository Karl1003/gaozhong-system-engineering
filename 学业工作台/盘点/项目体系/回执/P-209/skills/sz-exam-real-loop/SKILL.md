---
name: sz-exam-real-loop
description: 用现有真实高考题库搭建并验收 P-209 真实考试最小闭环（应试入口→限时作答→客观判分/主观自评→错题错因→次日回炉→刷新恢复），交付隔离样板、运行态证据与六科缺口账；当用户说“应试闭环”“真实考试样板”“真题作答判分回炉”“exam loop”时使用。
---

# sz-exam-real-loop · 真实考试闭环样板（P-209）

- 项目号：P-209（归属 P-200 解行相应域；独立按需专项「应试专项」）
- 成熟度：试跑（2026-12-30 三轮实跑通过；连续 ≥3 次且验收通过后才可标「可交接」）
- 何时用：需要把 P-209 从知识卡/口述稿展示拉回真实考试闭环；需要给数学/物理/化学等任一科做「真题→限时→判分→错因→回炉」隔离样板和运行态证据。

## 输入

1. `学业工作台/content/quiz/manifest.json` 与 `content/quiz/banks/gk2026-hb-<学科>.json`（真实题库，四核可查）。
2. 原卷审计源：`学业工作台/料/题库/2026湖北新高考I卷-A级打印版/2026高考湖北新高考I卷-<学科>-打印版.html` 与 `mathjax/tex-svg.js`。
3. 状态/调度：`学业工作台/盘点/项目体系/状态/P-209.json`、`调度/P-209.md`；P-203/P-204 的接口候选口径（只读）。
4. 写权：`回执/P-209/` 下隔离目录；不碰 `学业工作台/应用/`、`content/`、`法/`、D 盘数据。

## 输出

- 隔离样板：`回执/P-209/隔离试跑/<版本>/`（index.html、questions.json、build.mjs、verify.mjs、README.md、evidence/runtime-evidence.json、evidence/*.png）。
- 六科覆盖与缺口账：逐科列题量/题型/四核/入口/判分/回炉，不拿 825 知识卡当覆盖。
- 质量真相表：正式基线真能力、最伤使用缺口、外援候选逐项处置（可吸收/隔离/退回）。

## 工作流步骤

1. **四核选题**：读 manifest + bank；只选 `hasAnswer=true`、`hasSolution=true`、解析不含「待核/待补/自解」的题；核原卷 HTML SHA 与 manifest `sourceAudit` 一致；避开「如图」题或补图后再用。
2. **建隔离目录**：写 `build.mjs` 生成 `questions.json` 与 `index.html`；题库数据逐字嵌入，不改写题干/答案/解析；复制项目既有本地 MathJax 3.2.2 到 `vendor/` 离线渲染。
3. **闭环实现**：入口 0 点击显示倒计时/最该补/今天先做（无诊断时诚实显示「尚未诊断」）；1 次点击进 5–10 题或整卷；限时倒计时；客观判分（单选精确、**多选 `multi-partial-v1`：全对满分，漏选无错按项给分，错选 0 分**、填空归一化）、主观题只给官方解析+自评细则；未全对题（含部分得分）错因 select → `R2_RELEARN` 次日任务；回炉通过 → 下次复习 +3 天；localStorage 持久化刷新恢复。
4. **运行态验收**：`node build.mjs` → `node verify.mjs`；用 Edge 无头 + CDP 真实点击与 `Page.reload`，断言入口文案/计时下降/得分/错题/错因/回炉任务/刷新恢复/回炉通过；输出截图与 JSON 证据。
5. **落盘**：写 README（题目清单、评分规则、接口草约、最小合入建议、回滚、来源许可）；写质量真相表与六科缺口账；更新状态、写回执、跑 `node 学业工作台/盘点/项目体系/relay-dispatch.mjs`。

## 自动化命令

```powershell
Set-Location "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v6-真实闭环"
node build.mjs
node verify.mjs
node "E:\高中系统工程\学业工作台\盘点\项目体系\relay-dispatch.mjs"
```

## 数据反馈字段（每次执行回传）

- `selectedIds` / `questionCount` / `objectiveCount` / `subjectiveCount`
- `objectiveScore` / `subjectiveScore` / `totalScore`
- `assertions` 通过数 / `pageErrors` / `consoleErrors`
- `reviewTask.reasonCode` / `dueDate` / `questionIds` / `status` / `nextDue`
- `sourceHtmlShaMatch`（四核）
- 回执记录：成功/失败、卡点、样例、耗时、下一步。

## 来源借鉴与许可

- 无新增第三方仓库代码；复用项目既有本地 MathJax 3.2.2（`学业工作台/料/题库/2026湖北新高考I卷-A级打印版/mathjax/tex-svg.js`，项目 README 明示），未下载、未改源码。
- 交互可解释性参考项目既有开源借鉴清单 v1/v2（FSRS 间隔思想 L3 重写、APG tabs/toggle L2、Obsidian 本地优先 L2、Anthropic Skill 结构 L2）；不复制 AGPL/许可不明代码。
- 题库来源：`content/quiz/manifest.json` 的 `gk2026-hb`（2026 年湖北高考·新高考 I 卷，A 级打印版）；不内嵌外部版权题、不编题。

## 验收命令与判据

- 构建：`node build.mjs` 退出 0 且 `build-report.json` checks 全 true（源 SHA 一致、全为 gk2026-hb、答案+解析齐、无待核、含客观+主观、无图题）。
- 运行：`node verify.mjs` 退出 0 且输出 `P209_V6_RUNTIME_PASS`；至少覆盖入口三要素、9 题、计时下降、客观得分、错题/错因、回炉任务、刷新恢复、回炉通过。
- 隔离：`git status` 确认 `学业工作台/应用/`、`content/` 未改；正式 `v2-split` 未改。

## 常见坑

1. **物理题库不能直接用**：`gk2026-hb-WL.json` 14/14 解析带「【自解，待核】」且缺第 7 题；只能登记缺口归 P-401/P-402，不能当自动判分题。
2. **不要用 825 知识卡冒充六科覆盖**：覆盖账只计真实高考题库；知识卡是另一条资产线。
3. **多选/填空判分口径要写清**：2026 新高考多选说明为「全部选对得满分，部分选对得部分分，有选错得 0 分」；现行实现 `multi-partial-v1`：全对满分、漏选无错按项给部分分（2 个正确项选 1 得 3；3 个正确项选 1 得 2、选 2 得 4）、错选 0 分，具体以本省当年评分细则为准；不能写成「全对才得分」。填空必须做归一化等价答案白名单并写进题目元数据。
4. **主观题不得自动给分**：只展示官方解析和自评细则；自评不写客观 `quiz_attempt`，不进 `R2_RELEARN`。
5. **MathJax 离线渲染**：复制 `tex-svg.js` 到 `vendor/`，不要依赖外网 CDN；等 `MathJax.startup.promise` 后再截图。
6. **Edge 无头 `--dump-dom` 可能不退出**：用 `verify.mjs` 的 CDP 方式并显式 `Browser.close`；不要用 `--dump-dom` 作为唯一验收。
7. **不要直接合入正式 v2-split**：先隔离试跑与最小补丁；外援 v5.2 候选仍有旧 content 快照与 check 不兼容阻断，逐项处置不硬合。
8. **日期口径**：样板按 `BASE_DATE=2026-12-30` 冻结；正式接口接 P-208 阶段包唯一源，不写死到其他文件。
