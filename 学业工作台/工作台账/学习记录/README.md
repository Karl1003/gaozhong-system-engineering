# 学习记录

用户在学习过程中发来的信息，经助手转换后落在这里。

- `记录.jsonl` 是唯一结构化源，一行一条，schema 为 `study-note/v1`。
- `学习记录.md` 由 `本地AGENTS\.skills\study-backfill\scripts\append-note.mjs` 自动生成，只读不手改。
- 录入方式：对助手说学习相关信息（错题、疑问、要点、待办、复盘），或在总览页「学习速记」里点「复制给 AI」把内容发来。
- 字段：`subject`（YW/SX/YY/WL/HX/SW/ALL）、`kind`（wrong/question/point/todo/review）、`text`、`raw`、`next`、`date`、`time`、`done`。