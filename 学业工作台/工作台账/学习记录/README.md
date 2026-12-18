# 学习记录

用户在学习过程中发来的信息，经助手转换后落在这里。

- `记录.jsonl` 是唯一结构化源，一行一条，新写入 schema 为 `study-note/v2`（旧 v1 行保持原样）。
- `学习记录.md` 由 `本地AGENTS\.skills\study-backfill\scripts\append-note.mjs` 自动生成，只读不手改。
- 周报由 `应用\scripts\study-report.mjs` 生成：默认同时写 `week-YYYYWww.md` 与 `study-report.json`（`schema: workbench/study-report/v1`），含闭环率、首次正确率、D7 保持率、三指标样本数、六科累计（v2）与本周 v2 记录摘要；空样本写 `null` / `n/a`，不编数。
- `#progress` 学情页「导入周报 JSON」读取 `study-report.json` 并写入本机浏览器键 `sz-assets-study-report-v1` 回显；本机作答与台账复盘分开口径。导入不改台账文件，清浏览器存储也不影响台账。
- 录入方式：对助手说学习相关信息（错题、疑问、要点、待办、复盘），或在总览页「学习速记」里点「复制给 AI」把内容发来，或在 `#progress` 学情页点「导出 JSON」后用 `append-note.mjs --from-progress <导出文件>` 归档成一条复盘记录。
- 字段：v1 基础字段 `subject`（YW/SX/YY/WL/HX/SW/ALL）、`kind`（wrong/question/point/todo/review）、`text`、`raw`、`next`、`date`、`time`、`done`；v2 可选 `node`、`card`、`act`（test/study/drill/review）、`result`（right/wrong/partial/skip）、`wrong`、`sec`、`due`、`plan`。