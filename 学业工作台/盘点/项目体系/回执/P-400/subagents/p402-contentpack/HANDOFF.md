# HANDOFF · p402-contentpack · 第 1 轮

- 状态：完成（草案，待主对话复核并合并到 `回执/P-400/deliverables/P-402/`）
- 对应调度：`调度/P-402.md` 第一棒（任务 1 六科缺口清单 / 任务 2 P-210 接口 / 任务 3 准入边界 / 任务 4 复用物草案）
- 本轮完成：只读解析 `content/knowledge/map.json`（6 科/35 章/158 节/947 节点）、`content/learning/types.json`（58 节；SX 25、WL 19、HX 11、SW 3；YW 0、YY 0）、`question-map.json`（mapped 815：active 32 / needs-repair 771 / quarantined 12；unmapped 75）、`node-card.json`（327 节点，有卡 231 / 空 96）、`section-labs.json`（46 条）、`quiz/manifest.json`（2072 题，六科 23/1074/268/307/366/34）、`board-index.json`（43 板）、`board-chapters.json`（10 条边）、`topics`（20 个 active）、`methods`、`toolbox`、`content-debt.json`、`content-factory/batch-20261227-A.json`、`应用/data/labs.js`（必修一 46 张、目录 103 张）、P-210 立项卡/状态/两份回执、P-401 准入门槛草案。
- 产物路径（均在本目录 `学业工作台/盘点/项目体系/回执/P-400/subagents/p402-contentpack/`）：
  - `六科内容包缺口清单.md`：总览 + 六科各一节（书→单元→节章级表 + 节 id 范围 + 空节点节清单 + 卡片/题库/实验/专题/方法/考法 + 来源版本 + 缺口表带证据路径）+ 跨科共性缺口 8 条 + 待核清单。
  - `P-210接口与准入边界.md`：P-402 供给字段表 × P-210 需求 × P-401 准入边界（G1—G6 引用）+ 待对齐问题 Q1—Q9（带归属与建议下一棒）。
  - `skills/sz-content-package-gap/SKILL.md`（草案，成熟度：草稿；含项目号/输入输出/工作流/自动化命令/数据反馈字段/sourceRefs/验收命令/常见坑）。
  - `manifest.json`、`HANDOFF.md`。
- 六科关键缺口（每条证据在缺口清单）：
  1. 语文：43 节无题型、无 node-card、无挂题；23 题未入索引；46 张卡全无来源。
  2. 英语：41 节无题型、无挂题；268 题未入索引（67 高考 + 201 导引）。
  3. 数学：0 active 不足——active 仅 32（SX-4-4 29 + 3）；628 needs-repair；SX-6-1 无挂题；386 题漏扫（guide 201、textbook-b 185）。
  4. 物理：11/19 节 0 节点（含 WL-3-4）；0 active，63 全 needs-repair；230 题漏扫；WL-4-6 无题。
  5. 化学：0 active，72 全 needs-repair；275 题漏扫；HX-3-2/HX-4-3 无题；44/81 节点无卡。
  6. 生物：16/19 节未入题型索引（含 SW-4-1 节级缺口）；0 active；unmapped 26；11/19 节 0 节点。
  - 跨科：静默漏扫 1182 题（`manifest.json.warnings[0]`）；`content/textbook/` 目录缺位；专题 `refs.quiz` 全空、gap quiz 398、openSlots 97；实验卡只在 WL/HX/SW。
- 未完成与下一步：
  1. 主对话复核后合并到 `回执/P-400/deliverables/P-402/`；P-402 正式窗口写 `回执/P-402/`、更新 `状态/P-402.json`（本子智能体未写）。
  2. 验收命令 `relay-dispatch.mjs --check` 与 `validate-content.mjs` 本轮未运行（只读子智能体），待主对话验收时跑。
  3. 待核项见缺口清单 §8：`content/textbook/` 是否废弃、语文必背 60 篇挂接、英语 noProv 单科值、SX 小板块是否空板、content-debt 是否覆盖 12-27 工厂批次、platform-skill-router 未全量跑。
  4. 建议下一棒：P-402 第二棒先定语文/英语题型 schema（YW/YY 零题型是最大阻断），再补物理 WL-3-4 节点（P-214 首棒要用）与化学/生物 active 缺口，全部走 P-401 准入；静默漏扫 1182 题归属待裁决（P-402 供内容 vs 主线构建链）。
- 下一句续跑提示词：`接力 P-402：先读 回执/P-400/subagents/p402-contentpack/HANDOFF.md 与 六科内容包缺口清单.md，复核并合并到 回执/P-402/，按 Q1—Q9 排第二棒（先语文/英语题型 schema，再物理 WL-3-4 节点），内容变动交 P-401 准入。`
- 耗时：约 25 分钟；只读解析 + 5 个草案文件；未改任何正式文件。
