# P-200 × P-209 × P-401 题关系覆盖单

> 读法：先看覆盖结论，再把 CSV 交 P-401 owner 补题关系；本单只读 P-209/P-401/content，不写 P-401/P-209/应用，不伪造 secId/typeId/unitId。

## 一页结论

- 五版方法卡（v7 数学 19、v9 化学 19、v10 生物 22、v13 语文 22、v14 英语 67）共 **149 张卡 / 149 个唯一题号**。
- P-401 `content/learning/question-map.json` 现成映射 **3/149**（GK2026-SX-06 → SX-4-2 / SX-4-2-T2、GK2026-SX-13 → SX-5-4 / SX-5-4-T2、GK2026-SX-19 → SX-3-2 / SX-3-2-T1，均 active）。
- **57** 题在 `question-map.unmapped`（SX 16 / HX 19 / SW 22，`knowledge` 未命中别名）；**89** 题完全不在 question-map（YW 22 / YY 67，P-401 `types.json` 无语文/英语节定义）。待补 **146** 题。
- 用 3 条现有 P-401 active 关系实跑 v7 方法卡回顾投影器：`PROJECTED`，产出 **3 条 P-204 回炉任务 + P-201 dueQueue**（due=当日、5 分钟、R2，非 fixture）；负对照 GK2026-SX-01 仍 `E_QUESTION_RELATION`。
- v11 生物 22 题、v12 化学 19 题分别是 v10/v9 方法卡题号子集（22/22、19/19）；这 41 题 P-401 映射为 0，补关系可同步解锁整卷适配器客观回炉投影。
- **全量补充**：P-209 2026 河北卷六科题库共 **163 题**（方法卡 149 + 物理剩余 14，WL-01—06、WL-08—15；原库缺 WL-07，答案待核）；六科题库逐题对账 19/19/22/22/67/14 与覆盖单 163 行完全一致；物理 14 题 P-401 全部 `unmapped`，全量覆盖 **3/163**（`unmapped` 71 / `absent` 89 / 待补 160）。question-map.unmapped 共 75 条，其中 71 条属于 163 题（57 方法卡 + 14 物理），另 4 条为 GK2025-SW-19..22（去年生物，不计入 163 待补），已单列对账。

## 文件

- `20261230-P200-P209-P401题关系覆盖单.json`：149 行逐题（cardId/questionId/short/kind/questionType/knowledge/p401Status/secId/typeId/level/reason/题库引用）、按学科/版本汇总、3 条实跑投影证据、P-401 库存。
- `20261230-P200-P209-P401题关系覆盖单.md`：速读版。
- `20261230-P200-P209-P401题关系覆盖单.csv`：149 行，UTF-8 BOM，可直接给 P-401 owner 填 `secId/typeId/level`（或确认 `unmapped`/新增 YW/YY 节定义）。
- `20261230-P200-P401题关系覆盖-物理剩余14题.csv`：物理剩余 14 题（WL-01—06、WL-08—15）同字段 CSV，全部 `unmapped`，原库无 WL-07。
- `20261230-P401补关系工作表-160题.csv`：160 行待补题（146 方法卡 + 14 物理）的空白工作表（UTF-8 BOM，15 列：knowledge/questionType/p401Status/existing 与 3 个空白候选列 candidateSecId/candidateTypeId/candidateLevel/notes），P-401 owner 填完三列后交预检器验字段与投影。
- `collect-p200-p401-relations-from-worklist.mjs`：把填好的工作表转成 `--relations` 可用的候选关系 JSON；只填一半/重复题号会报错；`--self-test` 5/5；空白工作表实跑输出 已填 0 / 未填 160 / 错误 0 / 关系 0。
- `build-p200-p209-p401-relation-coverage.mjs` / `check-p200-p209-p401-relation-coverage.mjs`。
- `preview-p200-p209-p401-relations.mjs`：P-401 题关系预检器（只读预览），可拿任意候选关系 JSON 预演 149 张方法卡的投影结果；不补默认 `secId/typeId/unitId`，缺 `subject/secId/typeId` 直接 `E_RELATION_FIELD` 阻断，范围外题号单列。
- `20261230-P200-P401现成active关系快照.json`：从 `question-map.json` 现有 3 条 active 关系派生的只读快照（非新写关系），供预检器基线演示。
- `20261230-P200-P401关系预检-现有3条active基线.json`：用上述快照实跑预检的基线（schema v0.2；PROJECTED 3 / MISSING_RELATION 146 / BLOCKED 0）。

## 预检器用法（P-401 owner 补关系前先跑）

```powershell
node 学业工作台/盘点/项目体系/回执/P-200/p209-p401-relation-coverage/collect-p200-p401-relations-from-worklist.mjs --worklist <已填工作表.csv> --out <候选关系.json>
node 学业工作台/盘点/项目体系/回执/P-200/p209-p401-relation-coverage/preview-p200-p209-p401-relations.mjs --relations <候选关系.json> --scope all --strict-p401-types --today 2026-12-30
node 学业工作台/盘点/项目体系/回执/P-200/p209-p401-relation-coverage/preview-p200-p209-p401-relations.mjs --self-test
```

候选关系格式支持对象映射、数组（`questionId` 或 `id`）或 `{ "relations": ... }` 包装；默认 `--scope method-cards` 以 149 张方法卡逐卡预演；`--scope all` 追加物理剩余 14 题（无方法卡不投影，仅校验候选关系字段是否齐备：`RELATION_READY / INVALID_RELATION / MISSING_RELATION`）；加 `--strict-p401-types` 额外核对 `secId/typeId` 是否存在于 P-401 `types.json` 且 subject 匹配（不存在 `E_P401_TYPE_NOT_FOUND`、学科不符 `E_P401_TYPE_SUBJECT_MISMATCH`，不进入投影器）；输出按版本统计 `PROJECTED / MISSING_RELATION / BLOCKED`，并列出缺失题号（`missingRelationIds`）与阻断原因（`E_RELATION_FIELD` 等）。

端到端演练（2026-12-30 00:00，临时文件演练后已删除，不入库）：复制工作表后在临时副本填 2 行（GK2026-SX-01→SX-1-1 / SX-1-1-T1 / C；GK2026-WL-01→WL-1-1 / WL-1-1-T1 / C）→ 收集器 `总行 160 → 已填 2 / 未填 158 / 错误 0 / 可输出关系 2` → 预检器 `--scope all --strict-p401-types`：`PROJECTED 1`（SX-01 仅演练候选）、`NO_METHOD_CARD 14` 且物理 `relationProvided 1 / relationReady 1 / relationMissing 13`。证明「填表 → 收集 → 预检」链路可跑通，不代表正式关系已入库。

## 复跑

```powershell
node 学业工作台/盘点/项目体系/回执/P-200/p209-p401-relation-coverage/build-p200-p209-p401-relation-coverage.mjs
node 学业工作台/盘点/项目体系/回执/P-200/p209-p401-relation-coverage/check-p200-p209-p401-relation-coverage.mjs
```

checker 期望 `RESULT PASS 46/46`（含 P-401 文件 hash 未变、预检器 selftest 17/17、物理 14 题与全量 163 题断言、六科题库 19/19/22/22/67/14=163 逐题对账、question-map.unmapped 75=71+4 条 GK2025 对账、补关系工作表 160 行与收集器 selftest 5/5、`--scope all` 与 `--strict-p401-types` CLI 断言）。

## 给 P-401 的交接顺序

1. P0：在 `content/learning/types.json` 为 YW/YY 建立节—题型定义（当前 0 节），并在 `question-map.json` 收录 89 题。
2. P0：为 57 条 `unmapped` 补知识别名或直接给题关系（SX 16 / HX 19 / SW 22；SW 现有仅 3 节，可能需先扩节）。
3. P1：为 v11 生物 22 题 / v12 化学 19 题补关系，同步解锁整卷适配器（与 v9/v10 方法卡同题号）。
4. P1：补齐后复跑本单 builder；P-200 侧 `p209-method-cards-bridge` 与 `p209-v11/v12-exam-bridge` 即可从 fixture 切换为真实关系投影（P-200 不改 P-401 文件）。
5. P1：物理 14 题（WL-01—06、WL-08—15；缺 WL-07，答案待核）后续如补方法卡/整卷，可复用同一关系字段纳入；P-401 `types.json` 现有物理 **19 节 / 53 题型**（全库 SX 25 节/77 题型、WL 19/53、HX 11/34、SW 3/9，共 58 节 / 173 题型；YW/YY 0 节）。

## 边界

- 只读：`content/learning/question-map.json`、`content/learning/types.json`、`content/quiz/banks/gk2026-hb-*.json`、P-209 五版隔离目录、v11/v12 隔离目录、P-200 适配器/投影器。
- 只写：本目录。
- 3 条 active 关系是 P-401 现有数据，不是 P-200 新造；`unitId` 由 adapter 按规则回退 `secId`，本单未向关系对象注入假 `unitId`。

## 来源借鉴与许可

- 自研脚本，零新增第三方依赖（Node 22 内置 `node:fs` / `node:path` / `node:crypto`），无外部代码复制。
- 复用 P-200 已有 `project-p209-v7-review.mjs` 与 `adapter-p209-interface.mjs` 契约（L5 本地复用，无许可问题）。
