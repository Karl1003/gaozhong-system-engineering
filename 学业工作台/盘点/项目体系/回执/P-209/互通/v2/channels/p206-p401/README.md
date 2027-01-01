# 通道 p206-p401：P-206 考法索引 × P-401 题关系就绪度（只读消费）

> 归属 P-209 应试专项｜产物：`channel.json`（schema `p209/interop-v2/channel-v1`，`generatedAt=2027-01-01T09:30:00+08:00`）｜复现：`node build-channel.mjs`（确定性，重跑逐字节同哈希）

## 一句话结论

825 条 P-206 考法记录全部对齐 v1 考点卡与 knowledge 层回忆单元（`recallUnitId=recordId`）；164 道 GK2026 题中 P-401 live 仅 **3 条 active**（SX-06/13/19），其余 **161 题 blocked-on-p401**；P-200 候选包 **163 条＝160 条候选-only＋3 条与 active 重合**，一律 `candidate-not-official`，不抬升 effective；**题→考点无正式外键，本通道不制造**。

## 自检数字（2027-01-01 现场重算）

- `entries` **825**（recordId 唯一，集合＝v1 `knowledgeCards` 825；knowledgeCardId/cardId/name 与 P-206 源一致，name 12 条与 v1 短名差异见 G-D-08）。
- `p401Readiness` **164**（题号集合＝v1 `questions`）；`p401Sources` **6 个源块**（live/candidate/admission/types/nodeCard/sectionLabs），`sources[]` **18 个文件**，字节+SHA256 全部与 `_基线-pins.json` 及实况一致。
- 就绪度：active **3** / unmapped **72** / absent **89**；evidence-ready **3** / blocked-on-p401 **161**；其中关系就绪且客观可证 `evidenceReadyForObjective` **1**（仅 GK2026-SX-06；SX-13/SX-19 为主观/自评题）。
- 候选：`candidateCount=163`（数组中 candidate-not-official 行数）＝候选-only **160**＋与 live active 重合 **3**；`candidateNone=1`（GK2026-WL-07）。
- `gaps` 8 条、`proposals` 5 条；channel.json 775,345 B，SHA256 `7112a393ffcb4308d407924378846a62eb1231ac4d73f1da9dd20e2c0af456f6`。
- 注：pin 中 `v1/data/考标对齐审计.json` 已漂移（45,969B→49,441B），本通道不消费、未列入 `sources[]`，见 G-D-07。

## entries 结构（825，P-206 考法记录索引）

每条：`recordId`（P206-EXAM-####）、`cardId`/`knowledgeCardId`（`<SUBJ>-GN-###`，两者实测相等且＝v1）、`name`（P-206 源名）、`subject`/`subjectCode`（code 由分片名派生：SX76/WL363/HX15/SW251/YW46/YY68/unassigned6）、`boardId`、`file`（分片 basename）、`shardPath`、`recallUnitId`、`fieldKeys`、`hasKeyStep`、`reviewStatus`、`originBoardFile`、`sourcePointer`。

- `sourcePointer` 相对 `学业工作台/`：`content/knowledge/exam-structured/<file>#<recordId>`；`sources[].path` 为仓库相对全路径（`学业工作台/…`）。
- `recallUnitId`：v1 `学习吸收层.json#judgmentRecallUnits` 中 `layer=knowledge` 的真实 id，825/825 等于 `recordId`（该层无独立 id 空间）。
- `fieldKeys` 为记录 `fields` 实际键：六规范键 `angles/steps/template/pitfalls/motherQuestions/examples` 恒在；`examplesMissingReason`×192、`stepsMissingReason`×13 仅空数组时出现。`hasKeyStep = steps.length>0`（812 true / 13 false，与 `flags.noKeyStepPhrase` 完全互斥）。源内无 `value/keyStep` 字段（`value` 在 `original.value`），不臆造。

## p401Readiness 结构（164，每题一条）

`{questionId, subjectCode, scoringMode, kind, live, candidate, effective, evidenceReadyForObjective, sourceState}`

- `live.state`：`active`（question-map.entries 中 GK2026 且 status=active，带 secId/typeId/level/status；仅 SX-06/13/19，均 C 级）｜`unmapped`（在 `question-map.unmapped`，带源 `reason/knowledge`）｜`absent`（entries/unmapped 均无）。
- `candidate.state`：候选包命中即 `candidate-not-official`（带 secId/typeId/level、`hasUnitId=true`、`overlapsLiveActive`），否则 `none`。3 条 active 同时在候选包且字段一致，照实标注，但 `effective` 只由 live 决定。
- `effective`：live active → `evidence-ready`，否则 `blocked-on-p401`。`evidenceReadyForObjective` 另要求 `scoringMode=objective-auto`（关系就绪≠客观证据就绪）。
- `sourceState`：原始位置标记（`entries.status=active` / `unmapped[]` / `absent-from-…`）。
- `p401Sources`：`live`（question-map 计数 entries815/active32/unmapped76/gk2026Active3，另含 GK 72 unmapped、89 absent 与 byStatus/byLevel）、`candidate`（163 条、边界声明、missingQuestionIds）、`admissionStatus/types/nodeCard/sectionLabs` 四个伴随源（哈希＋关键计数）。

## 怎么查

```bash
node 学业工作台/盘点/项目体系/回执/P-209/互通/v2/lookup-v2.mjs p206 P206-EXAM-0267
node 学业工作台/盘点/项目体系/回执/P-209/互通/v2/lookup-v2.mjs relation GK2026-SX-06
```

JSON 路径：`entries[?recordId]`、`entries[?knowledgeCardId]`、`p401Readiness[?questionId]`；正文不复制——考法切片回 `sourcePointer` 源文件，回忆正文回 `学习吸收层.json#judgmentRecallUnits[id=recordId]`，正式题关系回 `question-map.json`，候选仅作只读参考。

## 关键缺口（详见 channel.json#gaps，共 8）

1. **G-D-01 P0** 题→考点/recordId 无正式外键，knowledge 回忆层无题号键；本通道不制造。
2. **G-D-02 P0** live 仅 3/164 active；72 unmapped（别名未命中）、89 absent（YW22+YY67 无节定义）。
3. **G-D-03 P1** 160 条候选-only 非正式；3 条重合题官方依据仍是 live。
4. **G-D-04 P1** 150 个候选 secId 不在 types.sections（YW/YY 89 个 EX 节＋61 个 EX-B 考试板 id），HX-4-3-T4/T5 两个 typeId 未定义。
5. **G-D-05 P1** WL-07 在 unmapped 但不在 163 候选包（唯一无候选题）。
6. **G-D-06 P1** SX-13/SX-19 为主观/自评题，active 不等于可走客观证据（仅 SX-06 可证）。
7. **G-D-07 P2** 考标审计源漂移（不消费）；v2/verify.mjs 0.9/5.5/5.8 期望（35 源、71/90、客观 2 题）与现网 33 源、72/89、客观 1 题不一致，属验证器陈旧期望，通道按现场源与 build.mjs 复算口径产出。
8. **G-D-08 P2** 12 条 name 与 v1 短名差异（ID 链无误）；13 steps/192 examples 显式缺失；825 条全「待核」。

## 提案（详见 channel.json#proposals，共 5）

- **P-D-01 →P-401 P0** 裁定 160 条候选-only：先补 YW/YY 节定义、EX-B 考试板→教材节映射、HX-4-3-T4/T5 题型，再合入正式 question-map。
- **P-D-02 →P-401 P1（会同 P-206）** 定义题→考点/recordId 正式外键契约；落地前维持 pending-official。
- **P-D-03 →P-401 P1** 核对 WL-07 漏候选；72 条 unmapped 走别名/节定义补命中后重跑 build-relations。
- **P-D-04 →P-206 P2** 核 12 条 name 差异，维持缺失字段显式声明与待核审定节奏。
- **P-D-05 →P-203 P2** 客观证据消费方仅收 SX-06；SX-13/SX-19 按主观/自评处理，自评不计掌握。

## 边界

只读消费 P-206/P-401/P-200/v1/content；只写本目录。不写题关系或外键、不把候选当正式、不复制考法/学习正文、不 git、不部署。
