---
name: topic-build
description: 给学业工作台的内容线派「学科专题」：从板块、真实卡片/方法/工具 id 出发，按 topic.schema.json v2 产出专题草案、缺口与工具边，再由主线并库并跑 check-topics。用户说做某板块专题、继续下一批专题、补专题缺口时使用；只做内容源，不改应用代码。
---

# 专题内容生产（topic-build）

## 边界

- 这是**学业工作台内容线技能**：产物只落 `学业工作台/收件箱/<日期-主题>/`，带 `manifest.json`，不直接改 `content/`、`应用/` 或 `本地AGENTS/.skills/`。
- 源头是 `学业工作台/content/` 的真实索引：`knowledge/card-index.json`、`methods/registry.json`、`indexes/tool-index.json`、`knowledge/figures.json`。只引用真实 id，缺就写 `gap`，不造内容。
- 自产题库已隔离：`content/quarantine/quiz/` 不读取、不引用；专题里 `refs.quiz` 必须为空数组，只登记 `gap: ["quiz"]`。
- 内容线现口径（2026-12-18 并库后）：有效 20 个 active 专题（6 科；507 格、693 缺口、94 具名槽位、55 条工具边、9 个承接工具、5 个工具需求）。专题暂停扩项，学习反馈只回填既有 `openSlots`/`deep`；数学·集合与逻辑因 C 单内核不通过暂缓不并库。
- 深化与复核：并库前做「接口对齐不降内容复核」；一轮补 `deep.detail+pitfalls`，二轮补实体 `deep.steps` 与方法 `pitfalls`、综合/应试 `detail+pitfalls`；改 `openSlots` 须 `revision +1` 并改 `updated`，每批收尾更新 `收件箱/.../专题技能留存.md`（不直接写 .skills）。

## 流程

1. **立项**：过四道门（考试承载 / 学科贯穿 / 内核自洽 / 可落地）；写不出考试里真正考什么就不立项。
2. **侦察板块**：清点真实卡、方法、工具、图；列已覆盖与缺口。
3. **定形态**：选 `archetype`（`object-dossier` / `object-matrix` / `process-condition` / `method-variant` / `text-item` / `writing-block`）与 `face`（`term-zh` / `term-en` / `term-symbol` / `term-text`）；对象×维度能按格区分才用矩阵，否则用对象档案，不堆表格。
4. **写三层**：面 `term/sym/line` 短；注 `gloss` 一句话白话；深 `deep`（`detail/algebra/graph/steps/pitfalls`）。`deep` 为空时必须有 `gap`。
5. **写结构**：`chain` 3–6 步字符串；`dimensions` / `entities` / `combos` / `exam` / `methods` 每块至少 1 个 `core`；`openSlots` 只记待补具名槽位；`toolEdges` 的 `at` 必须指向本专题内 id。
6. **引用绑定**：每项 `refs` 用真实卡/方法/图/工具 id；`quiz` 恒空；缺项进 `gap`。
7. **校验**：先在本机 `学业工作台/应用` 跑 `node scripts\check-topics.mjs`；只接受 `FAIL 0`。分线看不到本机工程时，按 `content/schemas/topic.schema.json` 和 `呈现契约.md` 自检后交主线复跑。
8. **交回**：manifest 写 target=`app`、state=`待主线裁决并库`，三行回执（目的 / 判据 / 证据）。

## 并库动作（主线）

- 专题 JSON 放 `学业工作台/content/topics/<学科>/<代号>.json`，`status` 按裁决填 `draft` 或 `active`。
- 跑 `node scripts\build-topics.mjs` → `node scripts\check-topics.mjs` → 全量 `pwsh scripts\build-all.ps1 -VerifyIdempotent` 与 `pwsh scripts\check-all.ps1`。
- 专题只做结构与引用，不抄卡正文、不回写卡片、不生成题目。