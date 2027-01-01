# 草案 p401-question-knowledge · P-401 题→考点外键

> schema `p209/interop-v4/adoption-draft-v1`｜状态：adoption-draft（只提案，未代改）｜生成时点 2027-01-01T11:00:00+08:00
> 来源提案：`P-D-02`、`P-D-01`、`P-D-03`、`PR-P401-01`、`P-P401-EV-04`

## 一句话

题关系 live 只到 `secId/typeId/level`，题→考点（`<SUBJ>-GN-*` 知识卡 / `P206-EXAM-*` 考法记录 / knowledge 层回忆单元）正式外键为 **0**；建议 P-401 新增独立只读映射表并在 `question-map.json` 加顶层指针，**空表起步、每条边带证据、候选 163 条不得冒充正式**。

## 现状（2027-01-01 实测，只读）

- `学业工作台/content/learning/question-map.json`（602048 B，`learning/question-map/v1`）：entries **815**、unmapped **76**；GK2026-* 仅 **3** 条 active（SX-06 `/entries/386`、SX-13 `/entries/631`、SX-19 `/entries/291`），GK unmapped **72**（reason 全为「knowledge 未命中别名表」），余 89 absent。
- `entries[].knowledge` 是**字符串考点名**（如 SX-06「函数最值与恒成立…」），不是外键；全文件无 `knowledgeLinks/examIds/knowledgeCardIds/questionKnowledgeRef`。
- v1 `数据互通索引.json#/summary`：`directQuestionKnowledgeLinks=0`、`pendingP401=true`；`学习吸收层.json` knowledge 层 **825** 单元（id=`P206-EXAM-*`，带 `knowledgeCardId`），**0** 个带题号字段。
- v2 `互通扩展索引-v2.json#/summary.relation`：active 3 / unmapped 72 / absent 89 / candidateNotOfficial **163** / candidateOnly 160 / blockedOnP401 161；164 题 `recallUnitIds.knowledge` 非空 **0/164**。
- 候选包 `回执/P-200/p401-candidate-merge-pack-isolated/candidate-question-relations-163.json`：163 个 qid 键，每条仅 `{questionId,subject,secId,typeId,level,unitId}`，无 knowledge/exam 字段、无 status；`candidate-not-official` 由 v2 索引赋予。
- 生成器 `学业工作台/应用/scripts/build-relations.mjs` L331-L348 `questionMapOut` 固定五键、L136 entry 白名单：手改 JSON 会被重生成覆盖，指针须同步生成器。

## 字段级草案（详见 draft.json#fields / #ops）

| 字段·位置 | 现值 | 拟改 | 兼容 | 为什么 |
| --- | --- | --- | --- | --- |
| `question-map.json#/questionKnowledgeRef`（新增顶层对象） | 无 | `{mapPath, schema, status, owner}` 只读指针，指向新文件，不内联正文 | backward-compatible | 消费方从现盘主文件发现外键表与准入状态 |
| `content/learning/question-knowledge-map.v1.json`（**新增**） | 不存在 | schema `learning/question-knowledge-map/v1`；`byQuestionId` / `byKnowledgeCardId` 双向索引 + `summary` + `placeholderExample`；pending 时空对象、占位为 null/[] 且 `pending:true` | backward-compatible（新文件） | 落地 P-D-02 外键契约；P-401 填值，P-209 不伪造 |
| `entries[].knowledge`（如 `/entries/386/knowledge`） | 字符串考点名 | **不改类型**，名称仅用于别名匹配/展示；id 关系只在新文件，判据一处 | backward-compatible | 防止名称被当 id 误 join、避免双写 |
| `build-relations.mjs#L331-L348` `questionMapOut` | 仅五键 | 只读派生 `questionKnowledgeRef` 输出；entry 白名单不扩 | backward-compatible | 防重跑覆盖指针 |

边形状（非空时）：`{knowledgeCardIds:[], knowledgeRecordIds:[], source:"P-401|P-206|v1", confidence:"high|medium|low", promotionStatus:"official", evidenceRef:"<repo路径>#<pointer|行号>"}`；`evidenceRef` 指向的文件必须现盘存在，且不得仅指向候选包。

## 验收：`node check.mjs`（当前 PENDING exit 0，两遍逐字节一致）

```
P209_V4_DRAFT_OK p401-question-knowledge fields=4 ops=5 acceptance=5 state=PENDING
[BASELINE] question-map.json schema=learning/question-map/v1 entries=815 unmapped=76 GK-active=3 GK-unmapped=72（现盘基线 815/76/3/72）
[BASELINE] v1数据互通索引 summary.directQuestionKnowledgeLinks=0 pendingP401=true（基线 0/true）
[BASELINE] v1学习吸收层 knowledge单元=825 带题号外键=0（基线 825/0；id=P206-EXAM-*，字段 knowledgeCardId/p206RecordId）
[BASELINE] P-200候选包=163键 样例字段=[questionId,subject,secId,typeId,level,unitId] 含knowledge/exam字段=false（一律 candidate-not-official，标记由 v2 索引赋予）
[BASELINE] v2索引 summary.relation active=3 unmapped=72 absent=89 candidateNotOfficial=163 candidateOnly=160 blockedOnP401=161
[BASELINE] 生成器 build-relations.mjs questionMapOut 起始行=L331；含 questionKnowledgeRef=false
[A1] PENDING 新增映射文件尚未创建：学业工作台/content/learning/question-knowledge-map.v1.json（op add 未应用）
[A2] PENDING 映射文件不存在，无边可核（待 P-401 填值）
[A3] PENDING 映射文件不存在，双向索引与计数待核
[A4] PENDING question-map.json#/questionKnowledgeRef 不存在，生成器也未同步（L331 questionMapOut）
[A5] PENDING 尚无采纳信号；现状基线已在 BASELINE 记录（815/76，GK active 3），采纳后复核增量不破坏
P209_V4_DRAFT p401-question-knowledge PENDING 0/5 checks
```

A1 文件/schema/空表占位；A2 每条边证据可回溯、候选不冒充；A3 双向一致+summary 计数；A4 指针+生成器同步；A5 既有字段纯增量不破坏。采纳部分字段 → PARTIAL exit 2；全部命中 → PASS exit 0；目标文件缺失/schema 主版本变 → DRIFT exit 2。

## 风险与回滚

风险：160 条候选有 150 个 `secId`、2 个 `typeId` 不可解析（P-D-01），越权填值会造悬空外键；只改 JSON 会被生成器覆盖；名称字符串与 id 两套口径易误 join。回滚：本草案仅新增 `v4/drafts/p401-question-knowledge/` 三文件；采纳后删新映射文件、移除指针与生成器片段并重跑 build-relations 即复原。

## 不做

不裁定/不写入 160 条候选；不伪造任何映射值；不改 P-206 825 条记录与 v1 吸收层；不碰 P-203 掌握判定（R3 自评不计掌握）；不改 `knowledge` 字符串类型；不部署、不打包、不 git。

## 给 P-401 窗的一句话

请在正式题关系裁定后，按 `question-knowledge-map.v1.json` 空表 schema 填**有证据的**题→考点边（候选包只作裁定输入），并让 `build-relations.mjs` 同步输出顶层指针；在此之前 P-209 侧保持 knowledge 层无题号键、一律 null + `pending-official`。
