# HANDOFF · P-209 v2-split 最小补丁包设计稿只读复核

## 状态

- 进度：**已完成本轮只读复核**（2026-12-30）。
- 边界：只写本目录；未改 `回执/P-209/`、正式 `prototype/v2-split/`、`content/`、`应用/`、P-201/P-203/P-204 状态与回执。
- 结论：`CONDITIONAL_PASS_WITH_GAPS`——4 模块边界与现有锚点/五区 tablist 可行；合入前需闭合 7 项缺口（F01—F08），其中 F01（M1 路径/隔离包缺 v8）、F02（`renderWorkbench` 未解构 `examCardHtml`）、F03（无 `#p2-exam-root` 锚点）、F06（P-200 适配器信封/题关系缺口）、F07（本地 dueDate 与 P-204 due 混淆）为高优先级。

## 产物（绝对路径）

- `E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\复核-P210六科首棒-20261230\p209-patch-design-review\findings.md`
- `E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\复核-P210六科首棒-20261230\p209-patch-design-review\review.json`
- `E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\复核-P210六科首棒-20261230\p209-patch-design-review\check-design-review.mjs`
- `E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\复核-P210六科首棒-20261230\p209-patch-design-review\HANDOFF.md`

## 已核实的关键事实（供下一棒直接复用）

1. 正式 `v2-split` 的 4 个插入文件与锚点均存在：
   - `源码/数据/读取.mjs:17` `loadSources`、`:18` `workspace=paths.workspace`、`:55` return；
   - `源码/编排.mjs:16` `loadSources`、`:28` `renderClientScript(LEVEL_QUIZ)`、`:29` `context`、`:30` `renderDocument(context)`；
   - `源码/模板/作战台.mjs:1` `renderWorkbench`（**未解构 `examCardHtml`**）、`:5` `#p2-zone-tabs[role=tablist]`、`:6—10` 五个 tab、`:14` `#p2-zone-overview`、`:29` `.p2-ov-grid`、`:30/:34/:40/:45` 四张现有卡、`:63` `#p2-zone-today`、`:65` `p2-selfcheck`；
   - `源码/浏览器/组合.mjs:13` `renderBackupEvents` import、`:16` `renderClientScript`、`:17` 组合调用；无 `renderExamClient`。
2. 全 `源码/` 检索 0 命中：`loadExamPack/renderExamCard/renderExamClient/examPack/examCardHtml/p2-ov-card-exam/p2-exam-root/examPatch`；`源码/应试/` 目录不存在（设计稿已标“合入时新增”）。
3. `源码/报告/内部检查.mjs` 的 `checks` 恰 **43** 项；正式 `report.json` 无 `checks`、无 `examPatch`；`examPatch` 需改 `源码/报告/报告.mjs`（`createReport`）而非只改产物 `report.json`。
4. v8 `questions.json`：19 题、总 150/客观 73/主观 77；choice 8/multi 3/fill 3/subjective 5；`baseDate=2026-12-30`、`reviewDueDate=2026-12-31`、`reviewNextDueAfterPass=2027-01-02`；`sourceAudit.sourceHtmlSha256` 与 19 题 `sourceHtmlSha256` 全为 `a2cc2077e5c4f4a03336d8cc12383198c69cf01549bbed04834550f7c39e049b`；**无** `meta` / `sourceHash` / `sourceHashes` 字段；`source='gk2026-hb'`；`schema='p209-v6-real-exam-sample/v1'`；`build-report.json` 的 `figureDependentQuestionsDescribed=true`。复核期间该文件被其他窗口并发更新（65,253→65,268 B，mtime 21:10:42；文件整体 SHA-256 `268f5144...`→`a78003864ada0b15850c4594c4eb10b7edfcad9a582ca7c8a68e27ef032b8727`），复核已按更新后文件重读并确认上述内容口径未变。
5. 路径：正式 v2-split 的 `workspace`（`源码/路径.mjs:8` 六层上跳）是 `E:\高中系统工程\学业工作台`；实际 v8 相对路径为 `盘点/项目体系/回执/P-209/隔离试跑/...`，设计稿少了 `盘点/项目体系/` 前缀。官方回件工作台 `...\KimiK3.1Pro-P209-v5.2\回件\工作区\P209-原型与校验包\工作台` 下无 `盘点/项目体系/回执/P-209/隔离试跑/` 与 `回执/P-209/隔离试跑/`。
6. P-200 适配器（`回执/P-200/p209-interface-adapter/adapter-p209-interface.mjs`）：
   - `ENVELOPE_KEYS=['id','ts','kind','refs','value','sessionId']`；顶层禁止 `evidenceMode`/`at`；`refs.evidenceMode='auto'`；`value.self=false`、`correct/result` 一致；
   - `adaptAttemptToP203` 需 `context.id`、`context.sessionId`、`context.questionRelations`（P-401 的 `subject/secId/typeId/unitId`）；v8 无这些题关系字段；
   - `projectP209ReviewTask` 要求本地 `reasonCode='R2_RELEARN'`、非空 `questionIds`、`context.today`；P-204 `due=today`（任务出现当天，2026-12-30），本地 `dueDate=2026-12-31` 只进 `localOnly`；P-201 item 为 `reasonCode='R2'`、`source='dueQueue'`；`nextDue/status/passedAt/source` 不外写。
7. 设计稿验收题型描述需改：Q11 才是多选，Q12—Q14 全是填空。

## 未完成 / 留给下一棒

- 本目录只做复核，不实施补丁；F01—F08 的设计稿修订归 P-209 应试专项。
- 下一步若进入补丁实现：按 `findings.md` §4 的 G1—G10 与 R1—R6 建隔离补丁目录，优先修 F01/F02/F03，再补 M3 草约事件字段和 P-200 适配器隔离自测。
- 未跑 P-209 正式 build/Edge 浏览器故事线（本轮范围仅只读复核设计稿与现有源码/数据/适配器，不改正式文件）。

## 复跑与续跑提示词

```powershell
node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\复核-P210六科首棒-20261230\p209-patch-design-review\check-design-review.mjs"
```

期望：全部 `PASS`，最后一行 `REVIEW PASS 15/15 checks`，退出码 0。若输入文件变化（如 P-209 更新设计稿或 v2-split 合入补丁，或 v8 `questions.json` 再被并发修改），先更新 `review.json` 的 `inputHashes` 与结论，再复跑。

续跑提示词：
> 继续 P-200 对 P-209《v2-split 最小补丁包设计稿 v0.1》的只读复核。先读 `E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\复核-P210六科首棒-20261230\p209-patch-design-review\HANDOFF.md` 与 `review.json`；不要改 P-209/v2-split。若设计稿已更新，按 F01—F08 逐项核对新稿是否闭合；若进入补丁实现，只写隔离目录并按 `findings.md` §4 的 G1—G10、R1—R6 建验证。完成后回报 checker 最后一行与 exit code。
