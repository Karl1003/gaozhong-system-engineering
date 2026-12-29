# HANDOFF · p401-exec · 第 1 轮

- 状态：完成（草案，待主对话复核与合并）
- 角色：P-400 法依程式大项目只读子智能体 `p401-exec`；任务：把 P-401《50题准入方案》转成可执行清单；日期 2026-12-29。
- 只读输入：`回执/P-400/deliverables/P-401/50题准入方案.md`、`一本账清单.md`、`准入门槛与回滚.md`、`README.md`；`content/content-factory/batch-20261227-A.json`。另做只读存在性核验：8 个候选节 id 在 `content/knowledge/map.json` 与 `content/learning/types.json` 均存在（节标题取自 map.json 原文）。
- 产物（均在本目录 `学业工作台/盘点/项目体系/回执/P-400/subagents/p401-exec/`）：
  - `50题执行清单.md`：分组汇总表＋五步执行顺序（第 0 步共同前置；第 1 步先做 3 题 HX-02→HX-05→WL-05；第 2 步 3 题需异源校验 WL-12→HX-16→HX-03；第 3 步 42 题待补 sectionId 按册分组登记；第 4 步 2 题暂不转 SX-03、SX-15；第 5 步收尾）＋50/50 逐题表（# / 题 id / 学科 / 知识点 / kind / 分类 / 下一步 / 所需证据 / 建议责任 / 验收 / 候选节或缺口依据）＋待核＋状态块。
  - `summary.md`：复核结果、执行顺序、待核摘要、状态块。
  - `HANDOFF.md`：本文件。
- 复核数字：50 行齐全（逐题表 50 行，题 id 与 batch `items[].id` 一一对应）；分类 3/3/42/2 = 50（逐行点数）；学科 SX 16 / HX 19 / WL 14 / SW 1；kind choice 30 / multi 5 / fill 6 / subjective 9。
- 边界声明：只写本目录 3 个文件；未改 content（`admission-status.json` / `batch-20261227-A.json` / `question-map.json` / `types.json` / `map.json`）、应用、`check-all.ps1`、状态、总表；未编造 sectionId；未运行任何构建/闸门脚本；未批量激活 771 道 needs-repair。
- 待核（详见清单第四节）：
  1. 教材册次归属（42 题）与 6 题候选节均为方案人工判读，终判归学科负责人；
  2. 6 题候选节的 typeId 未定（须从 `types.json` 该节 `types[].id` 选）；HX-03 跨 HX-1-2/HX-4-1/HX-4-3，主归属可能改判 C 类；
  3. 独立异源校验人未指定；工厂 50 的 `independentCheck.by = check-content-factory.mjs` 属脚本分离，不是异源校验；
  4. statusEvidence 复算位、写账/挂节落笔位与构建链（`build-relations.mjs`）本轮未运行，须主线确认；
  5. `evidenceMode` 未入契约；HX-16—19 为 `fill/解答题`（答案 405/322/214/269 字）预计只能 `self`；WL-08 `kind=choice` 而 `type=多选题`，待核；
  6. `check-content-factory.mjs` 不在 `check-all.ps1` 的 28 项中，须单独跑；D-03/D-04 是否已消费契约未核；
  7. 学习 active 32 条缺 sourceRef/sourceSha256/结构化异源记录（一本账表③-A），并行缺口，不在本清单范围。
- 下一句续跑提示词：`接力 P-401：先读 回执/P-400/subagents/p401-exec/50题执行清单.md 与 HANDOFF.md，复核 50 题逐题表与执行顺序，按第 1 步 HX-02→HX-05→WL-05 交学科负责人确认 secId/typeId，合并到 回执/P-401/ 后再动 content。`
