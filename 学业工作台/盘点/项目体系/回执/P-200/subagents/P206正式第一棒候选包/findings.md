# P-206 正式第一棒候选包 · findings（P-200 子智能体，2026-12-29）

## 1. 结论

- **候选包可直接采纳**：6 项交付齐备；`check-formal-pack.mjs` 实测 **PASS 1026 / 1026，失败 0，exit 0**。
- **825 全量只读复演全过**：`total=825`、`gatePass=825`、`gateFail=0`、`extractionFailures=0`、`emptyWithoutReason=0`、模板异常 0；按学科 化学 15 / 生物 251 / 数学 76 / 物理 363 / 语文 46 / 英语 68 / 未分科 6。
- **E05 阈值 120 达标**：v0.2 抽取层切分后 **超 120 字切片 = 0**、**`longSlice=true` = 0**，最大切片 **118 字**（`YY-B01-08 / angles`，≤120 未触发重切）；模板 parts 直方图 `1:98, 2:470, 3:214, 4:28, 5:2, null:13`。
- **试点 100 卡 0 差异**：`pilot-100.v0.2.draft.json` 与 v0.1 `pilot-100.draft.json` items **逐字段 100/100 一致（0 差异）**，与 v0.2 快照 `pilot-100.v0.2.draft.json` 也 0 差异；字段门禁（原文逐字 equal/子串、空字段 reason、模板、longSlice）全过。
- **源数据只读**：44 个源文件（`content/knowledge/boards/*.json` 43 + `content/knowledge/unassigned.json` 1）sha256 前后一致，且与 v0.2 报告基线逐项相同；mtime 均早于 2026-12-29。
- **schema v0.2 是向后兼容增量**：仅加可选 `longSlice?: boolean` 与两条门禁（长度 + `original.gaokao` 逐字子串）；`record.props.schema.const` 仍 `shouzhong/p206/exam-method/v0.1` 以保 100 卡 0 差异；`reviewStatus:'待核'` 等未改；不新增 `templateMissingReason`。
- **4 张 YY-B02 卡 motherQuestions 与 angles 同文**：如实定性为「无引号母题回退原文首句（schema v0.1 明文允许）」的预期行为，非编造、不破坏逐字 evidence；**推荐最小改动 A：数据层不动，说明注明 + 消费端可按需折叠展示**；B/C 需另开一棒，不推荐首棒做。全量 `motherQuestions⊆angles` 593/825 卡（含 pilot 100 中 73 条），范围已在 README §5 写明，供正式窗拍板。

## 2. 产物清单（本目录 `回执/P-200/subagents/P206正式第一棒候选包/`）

| 文件 | 字节 | sha256 | 说明 |
| --- | ---: | --- | --- |
| `schema.v0.2.draft.json` | 17,536 | `72e65570c9e14993037fd95b3fadb99aeb45fa06cb87ceaa3f2b5e2503060aee` | 基于 `schema.v0.1.json`（sha256 `5a4236ae250ddad372274ff5c93b0043228436d043e1fa80166cfd1fb00f1d9b`）升版；`schema` 文件标识 `shouzhong/p206/exam-method/v0.2`、`meta.version=0.2.0`；`record.props.schema.const` 仍 `…/v0.1`；`hardConstraints` 4→6 条（前 4 条逐字同 v0.1）、`validatorRules` 6→9 条（前 6 条逐字同 v0.1）；新增 `fields.slice.props.longSlice`、`fields.longSliceRule`、`fields.extraction`、`fields.templateMissingReasonNote`、`sourceData.gaokaoOnlySubstring`；`record.required`/`reviewStatus`/`fields.labels`/`fields.definition`/`fields.reasonFields`/`fields.slice.required`/`meta.scope`/`meta.namingBoundary`/`sourceData.totals` 与 v0.1 逐字一致。 |
| `build-formal-candidate.mjs` | 7,953 | `3f04b787bcba8f2fee1e82cfa1f1427f535b1003b405e551e87d6dea67b8a807` | 以 `P206-抽取器v0.2候选/pipeline-v0.2.mjs` 为准（动态 import 其 `buildPilotFromSample` 等，不改源）；可 import（`buildCandidatePack`/`resolvePaths`/`findWorkspace`/`loadPipeline`）也可 CLI；默认写本目录 `pilot-100.v0.2.draft.json`（写入前校验 v0.1/v0.2 快照 0 差异、源哈希不变、路径仅限本目录），`--dry-run` 不落盘；向上自动定位工作台与 P-200 基线（支持环境变量覆盖）。 |
| `check-formal-pack.mjs` | 34,830 | `27373446327345a3689eef8ffbc7ded944f7be85aef770d5cc44fe656d3f57e9` | 真校验，见 §4；只读 content 与前棒基线，仅 spawn 本目录 `build-formal-candidate.mjs`（dry-run + 默认写）与 P-200 前棒只读校验 `check-pilot.mjs`、`check-rehearsal.mjs`。 |
| `pilot-100.v0.2.draft.json` | 512,454 | `cfacea8bb86608c76ff444fff485e07c0100a8da41c5afb0651a918bf78839f3` | `--write`（默认）生成；100 条，items 与 v0.1 / v0.2 快照 0 差异；meta 记录 schemaId/recordSchema/extractorVersion/threshold/双 0 差异/44 源哈希前后/ stats。 |
| `README-给P206正式窗.md` | 13,161 | `50bebaed867861ddcd0bc97821e5a5a0b65cbc4a6a891ed4764f20c2a9837348` | 正式第一棒操作单：落位文件、依赖、复跑命令与期望输出、采纳顺序（schema → 100 卡 → 825 全量 → E04 导入）、4 卡同文选项与推荐、缺失口径、content 迁移闸门、rollback、决策项、边界。 |
| `findings.md` | 本文档 | 以 `Get-FileHash findings.md` 为准 | 本文件。 |

（目录内仅此 6 个文件，check 断言无越界产物。）

## 3. 实测数字（2026-12-29，`check-formal-pack.mjs` 实跑）

### 3.1 schema 与门禁
- `schema.v0.2.draft.json` 文件标识 `shouzhong/p206/exam-method/v0.2`、`meta.version=0.2.0`、`meta.basedOnSha256`＝v0.1 文件 sha256；`record.props.schema.const='shouzhong/p206/exam-method/v0.1'`（与 v0.1 一致，note 已说明沿用理由）。
- 门禁文本包含：「切片 length>120 ⇒ 必须 `longSlice===true`」与「片文本必须是 `original.gaokao` 逐字子串」（hardConstraints 第 5–6 条、validatorRules 第 7–9 条，外加 `fields.longSliceRule.gate` / `fields.extraction`）。
- `reviewStatus` enum `["已核","待核"]`、default `待核` 未改；`record.required` 等 9 个未改子树与 v0.1 深等通过。
- `templateMissingReason`：v0.1 无、v0.2 **不新增**（仅加 `fields.templateMissingReasonNote` 说明）；理由：`template=null ⇔ steps=[]`，已由 `fields.stepsMissingReason`（≥4 字）说明；强加新必填字段会改已有 100 条数据形状、破坏 0 差异。列为决策项。

### 3.2 试点 100 卡（`pilot-100.v0.2.draft.json`）
- items 100 条；v0.1 差异 **0/100**、v0.2 快照差异 **0/100**；`schema` 字段全为 `…/v0.1`、`reviewStatus` 全 `待核`；学科 物理 44 / 生物 30 / 数学 9 / 英语 8 / 语文 6 / 化学 2 / 未分科 1。
- 切片 953 + 模板 parts 209 = **1,162 项**，全部为 `original.gaokao` 逐字子串（text、evidence、parts 全过，0 失败）；`validateFields`（pipeline v0.2）与 v0.2 严格门禁 100 条全 0 fail。
- 切片统计：angles 203 / steps 209 / pitfalls 312 / motherQuestions 108 / examples 121；字段最大长 angles 98 / steps 73 / pitfalls 56 / motherQuestions 97 / examples 81；**最大切片 98 字（YW-B06-01/angles）**；超 120 = 0；`longSlice` = 0。
- 模板直方图 `1:14, 2:50, 3:29, 4:2, null:5`（null 5 = stepsMissing 5）；模板异常 0。
- stats：`stepsMissing 5, stepsSingle 14, pitfallsMissing 0, motherMissing 0, examplesMissing 22, noKeyStepPhrase 5, noCommonPitfallPhrase 7, noQuote 37, longSlice 0`（与 v0.1 同 + longSlice 0）。
- 源哈希：三处（head v0.1/当前/after）逐项一致，44 文件。

### 3.3 825 全量只读复演（不落全量文件）
- `total=825`、`gatePass=825`、`gateFail=0`、`extractionFailures=0`、`emptyWithoutReason=0`、模板异常 0、严格门禁失败 0。
- 分布：化学 15 / 生物 251 / 数学 76 / 物理 363 / 语文 46 / 英语 68 / 未分科 6。
- 切片 **7,934** + 模板 parts **1,802** = **9,736 项**，全部为 `original.gaokao` 逐字子串（text/evidence/parts 全过）。
- 字段：angles 1666（max 118）/ steps 1802（max 89）/ pitfalls 2640（max 71）/ motherQuestions 884（max 118）/ examples 942（max 81）；**最大切片 118 字（YY-B01-08/angles）**；**超 120 = 0**；**`longSlice` = 0**。
- stats：`stepsMissing 13, stepsSingle 98, pitfallsMissing 0, motherMissing 0, examplesMissing 192, noKeyStepPhrase 13, noCommonPitfallPhrase 30, noQuote 335, longSlice 0`。
- 模板直方图 `1:98, 2:470, 3:214, 4:28, 5:2, null:13`（null 13 = stepsMissing 13）；steps 直方图 `0:13, 1:98, 2:470, 3:214, 4:28, 5:2`。
- 与 `P206-抽取器v0.2候选/v02-report.json` 基线逐项一致：totals（含 bySubject）、stats、maxSlice（长度/cardId/fieldKey）、totalSlices 7934、模板直方图、resplit（raw 超 120=8 切片/4 卡、重切后 max=102、重切后超 120=0）、sourceHashesBefore 44 项。
- 重切 8 条明细（4 卡 × angles+motherQuestions，before→pieces）：
  - `YY-B02-01` 133 → [21,99,11]（angles 另多题型片 19）；`YY-B02-06` 127 → [11,102,12]（+19）；`YY-B02-07` 134 → [35,86,11]（+19）；`YY-B02-10` 124 → [33,79,10]（+19）。
  - 重切后 8/8 条 `longSlice=false`（≤120），全量长片 0。
- 源文件：44 个 sha256 前后一致，且等于 v0.2 报告 `sourceHashesBefore`；`p.listSourceFiles` mtime 均早于 2026-12-29。
- 注：825 全量复演只做只读统计，未写任何全量数据文件。

### 3.4 dry-run 与确定性
- spawn `build-formal-candidate.mjs --dry-run`：exit 0，stdout 含 `DRY-RUN（未写文件…）`、`v01ItemsDiff=0`、`v02SnapshotItemsDiff=0`；pilot 文件 sha256 未变。
- spawn `build-formal-candidate.mjs`（默认写）：exit 0，stdout 含 `WROTE pilot-100.v0.2.draft.json`、双 0 差异；重写后 sha256 与之前一致（`cfacea8b…`，确定性）；pipeline-v0.2.mjs、build 脚本、schema、44 源文件均未改，目录文件集仍为 6 个。

### 3.5 check-formal-pack 汇总
- 实测：**PASS 1026 / 1026，失败 0，exit 0**。
- 其中：产物/目录 7 项；schema 与门禁 50 项；试点 100 卡 100 条 × 8 断言（源存在/合法性、id 唯一、source+original 逐字、flags、validateFields、严格门禁、template 门禁、reason 门禁、六键无强制新键）+ 元信息/统计/对比 ~40 项；825 复演 ~45 项；dry-run/确定性/哈希 ~13 项；外部回归：`P206首棒-100卡试点/check-pilot.mjs` 退出 0 且 `check-pilot: PASS`（其内部 `check-draft 1083/1083`、`check-pilot 9652/9652`）、`P206-825全量预演/check-rehearsal.mjs` 退出 0。

## 4. check-formal-pack 覆盖清单（摘要）

1. 6 项产物存在、目录文件集恰为 6 个；
2. schema v0.2 标识/版本/basedOnSha256/changelog/record 沿用 v0.1/未改子树深等/longSlice 定义/两条门禁/无强制 templateMissingReason/extraction 三规则/硬约束与校验规则增量/实测计数；
3. 试点 100：recordCount、schema 字段、双 0 差异、meta 对齐、44 源哈希、stats、学科分布、逐条 8 断言、1,162 项原文子串、最大 98、超 120=0、longSlice=0、模板直方图；
4. 825：population、唯一性、分布、gatePass/gateFail、extractionFailures、空字段无 reason=0、模板异常=0、9,736 项原文子串、7,934 切片+1,802 parts、字段数/最大长、最大 118（YY-B01-08/angles）、超 120=0、longSlice=0、模板直方图、重切 8 条明细（4 卡）、与 v02-report 基线逐项一致、44 源 sha256 前后一致、mtime 未触；
5. dry-run 不落盘、默认写确定性（sha256 复现）、spawn 后源/管线/schema/目录均未变；
6. 外部回归（前棒只读校验：check-pilot 9652/9652、check-rehearsal）。

## 5. 4 张 YY-B02 卡与 593 条同文实况（供决策）

- `YY-B02-01/-06/-07/-10`（英语，`content/knowledge/boards/YY-B02.json`）：原文无 `「」/“”` 引号题干 → `extractRawV02` 使 `motherQuestions=[载体句]`（回退首句）、`angles=[载体句, 题型句]`；v0.2 重切后 `motherQuestions` = `angles` 前 3 片（逐字同文，见 §3.3），angles 第 4 片为 19 字题型句。四卡 `ga` 长 272/259/273/237，均不在 pilot 100。
- 全量范围：`motherQuestions⊆angles` 593/825（72%，其中 pilot 100 占 73 条）；232 条为带引号母题不重叠。该同文是 v0.1 schema `motherQuestions.boundary` 明文允许的回退，不是编造，且每片仍是 `original.gaokao` 逐字子串。
- 选项与推荐：**A 推荐**（数据层不动，schema/README 注明回退预期，消费端按需折叠展示）→ 0 改动、保 0 差异；B（置 `[] + motherQuestionsMissingReason`）改 593 卡/73 pilot 卡、破坏 0 差异基线，不推荐首棒；C（新增 flag/字段）需另开一棒并会审。详见 README §5。

## 6. 风险与注意

1. **`record.schema` 标识口径**：文件/schema 级为 `v0.2`，记录内 `schema` 仍 `…/v0.1`（为保 100 卡 0 差异）。若正式窗要求记录内也写 v0.2，需重写 100 条 `schema` 字段并更新 0 差异基线——会打破本棒 0 差异，建议维持，待正式定稿再统一升。
2. **检查器依赖 P-200 前棒目录**：`build`/`check` 通过 WS 路径解析 `P200/subagents/...` 的 `pipeline-v0.2.mjs`、`sample-100.json`、`pilot-100.draft.json`、`schema.v0.1.json`、`v02-report.json` 与 v0.2 快照；正式窗落 `回执/P-206/` 时需保证这些只读基线在 P-200 目录仍存在，或用环境变量指定。
3. **`check-formal-pack.mjs` 会 spawn 前棒 `check-pilot.mjs` 与 `check-rehearsal.mjs`**（只读；已核实不写盘，mtime 未变）。前棒目录被移走时这两项会跳过（通过数相应少）；本地实测 1026/1026 含这两项。
4. **全量 825 的 `examplesMissing=192` 占比 23%** 属源文无示例片段的抽取口径（`[]+examplesMissingReason`），不是抽取失败；`stepsMissing=13`（=模板 null 13）同理。下游展示需按占位处理（E04 已按 schema 占位）。
5. **`longSlice` 与消费端**：本轮全量 longSlice=0、超 120=0；若未来数据触发 longSlice:true，schema 只要求标记不截断，前端降级规则待正式窗定（列决策项）。
6. **4 张 YY-B02 同文**：若未来选 B/C，需同步更新 schema boundary、pilot 0 差异基线与 v02-report。
7. **Node 环境**：脚本仅用 Node 内置模块（ESM，`.mjs`），要求 Node ≥ 18（顶层 await/structuredClone）；本机已验证。

## 7. 越界声明

- 本棒只在 `E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\P206正式第一棒候选包\` 写文件（6 个）；**未写** `content/`、`应用/`、`法/`、`项目总表.json`、`状态/`；**未改** `回执/P-206/`、`回执/P-200/subagents/` 任何其它前棒目录（100 卡/Schema/825/E04/v0.2 候选/P205 等）、未改 44 个源文件。
- 期间只对前棒目录做了只读运行（`check-pilot.mjs`、`check-rehearsal.mjs`），已核对其 mtime 未变、只读；`content/knowledge` 44 源 sha256 前后一致。
- 全量 825 仅做内存复演与统计，未落全量数据文件；试点只落本目录 `pilot-100.v0.2.draft.json`。

## 8. 给 P-206 正式窗的采纳步骤（同 README §4，摘要）

1. 复制本包 6 件到 `回执/P-206/`（schema 可保留 `.draft` 名或改 `schema.v0.2.json`，脚本兼容两者）；
2. `cd 回执/P-206 && node build-formal-candidate.mjs --dry-run` → `node build-formal-candidate.mjs`（期望 `WROTE pilot-100.v0.2.draft.json bytes=512454 sha256=cfacea8b…`、`v01ItemsDiff=0`、`v02SnapshotItemsDiff=0`）；
3. `node check-formal-pack.mjs`（期望 PASS 且 exit 0；本地基线 1026/1026）；
4. 复制 `P206-E04前端分块原型/` 到 `回执/P-206/`，把 `check-e04-e05.mjs` 输入改指同目录 `pilot-100.v0.2.draft.json` 并复跑（items 逐字一致，应 0 回归；E05 阈值 120 保留）；
5. 报 P-200 验收线；content 迁移须另获 P-200/content 主控批准，按 README §7 闸门执行，不在首棒。

## 9. 待正式窗拍板的决策项

1. 4 卡/593 卡 `motherQuestions` 与 `angles` 同文：**推荐 A（数据不动 + 说明）**；B/C 需另开一棒。
2. `record.schema` 标识保持 v0.1 还是升 v0.2（**建议保持**，否则破坏 100 卡 0 差异）。
3. `templateMissingReason` 是否新增独立可选字段（**v0.2 不加**，由 `stepsMissingReason` 承担；要加则下个版本，不影响现有数据）。
4. schema 正式文件名是否由 `.draft` 改名 `schema.v0.2.json`（两者兼容，建议验收后改）。
5. E04 原型落 `回执/P-206/` 的输入切换与 `longSlice:true` 未来前端降级规则。
6. content 迁移时点/旁挂或合并方式（须 P-200/content 主控批准）。
7. `stepsMissing=13`/`examplesMissing=192` 在正式验收中按 `[] + MissingReason` 口径确认无异议。