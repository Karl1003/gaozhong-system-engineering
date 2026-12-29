# P-206 首棒 · schema v0.1 定稿 + 100 卡试点抽样与迁移 dry-run

- 执行：P-200 子智能体（只读源 + 草案）
- 日期：2026-12-29
- 输入：预研 `回执/P-200/subagents/P206首棒-考法schema/{findings.md,schema.draft.json,gold-10.draft.json,check-draft.mjs}`、调度 `调度/P-206.md`（任务 1—5）、数据源 `content/knowledge/boards/*.json`（43 个）+ `unassigned.json`
- 产物目录：`回执/P-200/subagents/P206首棒-100卡试点/`

| 文件 | 说明 |
| --- | --- |
| `schema.v0.1.json` | 机器可读 schema 定稿草案（含 3 类边界口径、命名边界、硬约束、校验规则） |
| `sampling-rule.md` | 100 卡试点抽样规则（配额、强制边界、哈希排序、复现） |
| `sample-100.json` | 100 条抽样清单（cardId/subject/boardId/gaokaoLen/入选理由/flags）+ summary |
| `build-pilot.mjs` | 迁移 dry-run 原型（默认 dry-run，`--write` 才写 `pilot-100.draft.json`；只读 content） |
| `pilot-100.draft.json` | 100 条结构化记录草案（由 build-pilot 生成） |
| `check-pilot.mjs` | 只读校验（100 条逐条 + 样本一致 + 源卡 sha256 + 复跑预研 check-draft） |
| `findings.md` | 本文件 |

---

## 1. 范围与命名口径（已按调度任务 1 写入 schema.meta）

- **只做 `gsrc.gaokao`**：825 条 = `content/knowledge/boards/*.json`（43 个，1670 卡，819 条 >150）+ `content/knowledge/unassigned.json`（16 卡，6 条 >150）。`gsrc.value`（全体 795 条 >150）**另立一轮，不混入**。
- 与 `content/schemas/exam-chain.schema.json`（K-SK 技能 / K-PATH 路径 / X-INTENT 意图）互不替代、不共用 id 空间；与 `topics[].exam`（专题级短考型数组）粒度不同、互不替代。已写入 `schema.meta.namingBoundary`。
- 迁移落点只出草案：建议旁挂 `content/knowledge/exam-structured/<subject>.json`（或应用侧派生），**本棒未写 `content/`**；向 content 主控的确认清单见 §6。

## 2. schema v0.1 定稿草案（`schema.v0.1.json`）

记录结构（每卡一条）：`schema / id（P206-EXAM-0001）/ cardId / name / subject / boardId / source{file,cardId,field=gsrc.gaokao,anchor,disp,src_type,src_name,note} / original{gaokao,value,note,src_type,src_name} / flags / fields / reviewStatus=待核`。

`fields` 六字段（显示名 ↔ 键）：考察角度 `angles`、解题步骤 `steps`、模板 `template`、易错 `pitfalls`、母题 `motherQuestions`、示例 `examples`；每项为 `{text, evidence}`（原文逐字子串）。

**三类边界口径（调度点名 + 示例边界）**：
1. `steps`：原文有「关键一步是」→ 按顶层逗号/分号切出 1..n 条（**允许 1 条**）；原文无「关键一步是」（825 中 13 条）→ `steps: []` + `fields.stepsMissingReason`（≥4 字），`template: null`；**不得补写**。
2. `pitfalls`：原文「常见易错是」按顶层顿号切；原文用「易错：」「易错在」「边界：」等其他措辞时按句/分句逐字切；原文完全无易错段 → `pitfalls: []` + `fields.pitfallsMissingReason`；**不得编造**。
3. `motherQuestions`：优先取「」/“”内带设问线索的引号题干 → 无引号时取原文逐字题干句（含「题干」分句或首句载体描述）→ 仍无则 `[]` + `fields.motherQuestionsMissingReason`。
4. `examples`：取首句/题型段带示例线索（引号/如/例/情境/图/表/数据）的逐字片段 → 无则 `[]` + `fields.examplesMissingReason`。
5. 硬约束不变：`original` 5 字段与源卡 gsrc **逐字 equal** 且 `gaokao.length > 150`；切片/模板 parts 必须原文逐字子串；`template.text === parts.join(' → ')`；旁挂不改旧字段（回滚 = 删新增文件）。

## 3. 100 卡试点抽样（`sampling-rule.md` + `sample-100.json`）

- 总体 825；种子 `P206-100-pilot-v0.1`（确定性 sha256 排序，可复现）。
- 学科配额（Hamilton + 未分科保底 1）：物理 44、生物 30、数学 9、英语 8、语文 6、化学 2、未分科 1 = **100**。
- 学科内 board 按超长条数比例最大余数分配；强制边界条目先占板配额。
- **覆盖结果**：前 5 大板 WL-B01 **14**、WL-B04 **13**、SW-B01 **10**、WL-B06 **8**、SW-B04 **6**；unassigned **1** 条。
- **边界条目（强制 5 条 + 随机补足）**：
  - 无「关键一步是」：**5** 条（SW-GN-313、SW-GN-315、SW-GN-233、WL-GN-416 + 随机 1 条）
  - 无「常见易错是」：**7** 条（含上述 5 条 + SX-GN-075 + 随机 1 条）
  - 无「」/“”引号：37 条（英语 8 条全部在内）
- 全量背景：无「关键一步是」13 条（生物 12 + 物理 1）；无「常见易错是」30 条（生物 12 + 数学 17 + 物理 1）。

## 4. 迁移 dry-run 原型（`build-pilot.mjs` + `pilot-100.draft.json`）

- 默认 **dry-run**：不写任何文件（实测 `pilot exists after dry-run: False`）；`--write` 才写本目录 `pilot-100.draft.json`（512,080 B）。
- 只读 `content/knowledge/`，写盘前/后各计算 44 个源文件 sha256：`sourceHashesUnchanged=true`，前后与当前磁盘三方一致。
- 抽取算法（逐字切片，全量 825 预演 bad=0）：分句 → 定位「关键一步是 / 常见易错是 / 易错：/易错在 / 边界：」→ 逐字切 steps / pitfalls；首句载体+题型段作 angles；引号题干或「题干」分句或首段作 motherQuestions；示例线索片段作 examples；空则写 `*MissingReason`。
- 100 条生成统计：

| 指标 | 数 |
| --- | ---: |
| 记录数 | 100 |
| `stepsMissing`（无「关键一步是」，写 stepsMissingReason） | 5 |
| `stepsSingle`（1 条步骤，允许） | 14 |
| `pitfallsMissing`（空 pitfalls + reason） | 0 |
| `motherQuestionsMissing` | 0 |
| `examplesMissing`（空 examples + reason） | 22 |
| `noKeyStepPhrase` / `noCommonPitfallPhrase` / `noQuote` | 5 / 7 / 37 |

- 说明：`pitfallsMissing=0` 是因为 825 中所有无「常见易错是」条目仍有「易错：」「易错在」或「边界：」段，按口径逐字抽取为 pitfalls；schema 与校验脚本仍保留 `pitfalls: [] + pitfallsMissingReason` 的显式分支（本棒 100 条未触发，建议正式窗补一条人工边界用例）。

## 5. 只读校验结果（`check-pilot.mjs`）

```
源文件 sha256：44 个，前后一致=true
sample-100：100 条；学科={"物理":44,"生物":30,"数学":9,"英语":8,"语文":6,"化学":2,"未分科":1}；
            前5板={"WL-B01":14,"WL-B04":13,"SW-B01":10,"WL-B06":8,"SW-B04":6}；unassigned=1
pilot 边界统计：{"stepsMissing":5,"stepsSingle":14,"pitfallsMissing":0,"motherMissing":0,"examplesMissing":22,"noKeyStepPhrase":5,"noCommonPitfallPhrase":7,"noQuote":37}
预研 check-draft 复跑：check-draft: PASS（通过 1083 / 共 1083）
check-pilot: PASS（通过 9652 / 共 9652）  exit=0
```

校验内容：schema 版本/字段/边界口径；44 源文件 sha256 与 build 记录三方一致；sample-100 配额/前 5 板/unassigned/边界；pilot 100 条与 sample-100 顺序/cardId/id 一一对应；逐条字段齐、来源存在（文件+卡+anchor/disp/src_*/note）、`original` 与源卡 gsrc 5 字段逐字相等、`original.gaokao` 长度与 sample 一致且 >150、每个 slice.text/evidence 与 template.parts 归一空白后为原文子串、template.text === parts.join(' → ')、空数组必有对应 `*MissingReason`；并复跑预研 `check-draft.mjs` 保持 PASS。

## 6. 给 P-206 正式窗的交接提示

1. **需向 content 主控确认的清单**：① 旁挂落点（建议 `content/knowledge/exam-structured/`）及是否影响 `contentHash`/生成器；② 原卡 `gsrc` 是否完全不动（建议不动，回滚=删新增）；③ 是否将 `pilot-100.draft.json` 作为 100 卡试点输入；④ 是否批准把同一抽取器扩到 825 全量（本棒未做）。
2. **验收命令**：`node <本目录>/build-pilot.mjs`（dry-run 必须不写文件）→ `node <本目录>/build-pilot.mjs --write` → `node <本目录>/check-pilot.mjs`（应 exit 0）；预研 `node ../P206首棒-考法schema/check-draft.mjs` 保持 PASS。
3. **schema 待定稿点**：`schema.v0.1.json` 的 `meta.migrationLandingDraft` 需正式窗确认后定稿；`flags` 仅提示字段；`id` 用 `P206-EXAM-NNNN`（100 卡 = 0001—0100，按 sample slot 顺序，全量迁移需另定编号与幂等键，建议以 `cardId` 为幂等键）。
4. **已知边界与注意**：
   - 无「关键一步是」的 5 条在试点中 `steps: [] + stepsMissingReason`，前端需显示「原文无步骤句」占位而非空白；
   - `examples` 缺失 22 条（22%）→ 需确认 UI 是否隐藏空字段或显示原因；
   - 母题无引号时回退为整句题干（可能偏长），正式窗可评审是否加长度阈值；
   - 抽取是句式启发式（依赖「关键一步是/常见易错是/易错：/易错在/边界：」等措辞），若全量迁移遇新措辞会落入 `*MissingReason`，须以覆盖率报表先扫全 825 再决定是否扩规则；
   - 英语 8 条无引号题干，母题回退「题干多为……设问」类原句，属预期。
5. **未做**：未写 `content/`、`应用/`、`法/`、`项目总表.json`、`状态/`；未改预研目录；未批量迁 825 条；前端分块渲染与回归留给后续棒。

## 7. 越界声明

本次只写入本目录 7 个文件（`schema.v0.1.json`、`sampling-rule.md`、`sample-100.json`、`build-pilot.mjs`、`pilot-100.draft.json`、`check-pilot.mjs`、`findings.md`）；`content/knowledge` 源文件 sha256 前后一致（44 个），预研目录 `P206首棒-考法schema/` 4 个文件未改；`应用/`、`法/`、`项目总表.json`、`状态/` 未触碰。
