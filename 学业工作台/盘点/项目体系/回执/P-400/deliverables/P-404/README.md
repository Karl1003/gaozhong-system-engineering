# P-404 可验收成果（P-400 汇总）

- 来源：子智能体 `gate-inventory` 只读盘点草案；主对话复核并汇总到本目录。
- 文件：`闸门台账.md`、`闸门缺口与验收接口.md`。
- 关键结论：
  - `check-all.ps1` 28 项与 `gate-catalog.json` 28 条脚本集合一致（28/28），顺序不同、5 项名称不同；catalog `cmd` 未写 cwd。
  - 事故记录：8 项有记录、7 项待核、13 项无记录（不等于历史上无事故）。
  - 缺口：`check-content-factory.mjs` 存在但不在 `check-all.ps1`/`gate-catalog.json`/`run-workflow.mjs`；D-03/D-04 准入断言部分未落地。
  - 一退一进提案：内容工厂入列配退「载荷」降 WARN 或并入首屏预算；加固现有 D-03/D-04 无需配退；无记录闸门先核事故来源再降 WARN。全部为提案，未删改。
- 边界：未修改 `check-all.ps1`、任何 `check-*`、`gate-catalog.json`、`状态/P-404.json`；未替验收线作终判。
