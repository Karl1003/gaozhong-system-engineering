# P-209 题卷样例 schema 评审包（第72棒，v38）

> 对象：`p209/question-sample/v2-candidate`（`v2-candidate-1`，`candidate-not-formal`）  
> **状态：评审前置材料，不升正式、不改 v37、不改正式 schema。**  
> 本包把 v37 的隔离候选结构固化为「JSON Schema + 语义校验器 + 负向自测 + 评审问题 + D4 决策简报」，供用户评审 D4；D4 的裁定权仍在用户。

---

## 一、为什么做这一包（目的 / 判据 / 证据）

- **目的**：D4 问的是「是否把 v2-candidate 评审并升为正式 schema」。直接让用户对一份 42 万 B 的 JSON 说“行/不行”不成立；本轮先把「若升正式，到底约束什么、怎么验收、有什么兼容代价、还缺什么」变成可机检的评审包，**只做评审前置，不代用户作 D4 裁定**。
- **判据**：① 一份可读的机器结构契约；② 一个可重复运行的校验器能把 v37 候选判 PASS，并把 30 种典型坏数据判 FAIL；③ 静态 pin 证明未改 v37/v36 与 325 张源图；④ 评审问题与 A/B/C 决策简报明确。
- **证据**：`P209_QUESTION_SCHEMA_REVIEW_SELFTEST PASS baseline=PASS rules=48 negative=30/30 pins=PASS`；`reports/validation-report.json`（13,922 B，`43959aac…10ba`）。

### 系统工程五步三刀（本包口径）

| 步 / 刀 | 本包落实 |
| --- | --- |
| 定边界 | 只管 v2-candidate 的机器结构契约与评审证据；不管正式 schema 发布、正式链路接入、v33 回写（D1）、v37 文字/公式转写 |
| 拆结构 | JSON Schema 管**结构**（16 顶层键 / 19 题键 / 8 小问键 / 块与选项形态）；`validate.mjs` 管**跨字段语义**（题号、计数、图库、缺陷、复核、统计）；`selftest.mjs` 管**基线 + 负向变异 + 哈希 pin** |
| 找接口 | 下游只消费 `questions[]` 与 `subQuestions[]` 对象数组；`counts` / `stats` / `imageInventory` 作为派生核对接口；资产目录通过 `--assets` 可选核对字节与 sha256；不读写正式产品 |
| 看反馈 | 30 条负向用例覆盖「字段缺失、额外字段、枚举越界、小问断档、计数被改、图库重复、缺陷重号、统计被改」等真实漂移；每条必须由指定错误码拦截 |
| 算权衡 | 不新建第二套 schema、不引入 npm 依赖、不改 v37；选「文件内声明 + 无依赖校验」换低成本与可重复，代价是本包 `schema-lite` 只覆盖本 schema 用到的 JSON Schema 关键字子集（见 §八） |

- **目的论**：一切校验都服务「评审者能判断 v2-candidate 配不配当正式 schema」，不做 UI、不堆功能。
- **定义论**：`candidate-not-formal` 是候选身份；本包不因校验 PASS 就把它变成 formal；`semantic` 规则与 `schema` 结构规则分层，错误码可区分。
- **层级论**：结构错误在 schema 文件；跨字段错误在语义校验器；不可变事实用 sha256/字节数 pin 在报告；评审问题在本文档，不写进数据。

---

## 二、产物与冻结 pin

目录：`学业工作台/盘点/项目体系/回执/P-209/隔离试跑/v38-题卷schema评审包/`

| 文件 | 字节 | sha256 | 作用 |
| --- | ---: | --- | --- |
| `schema/question-sample-v2.schema.json` | 21,751 | `248286e27200f5a9c79f6e79350dd64becbfc620b7fb3ba065e32dc3da9da6e6` | 结构契约（draft 2020-12 书写，候选） |
| `scripts/schema-lite.mjs` | 6,945 | `c4f054120f4eed7fdc99d21d039b98f9141fa2918f5d2e9e94d2e65636ff2601` | 本地 JSON Schema 关键字子集求值器（无依赖） |
| `scripts/validate.mjs` | 25,817 | `3e5f493b36de7336d0aee148e6847de23fc5b16e85a37181a4ec96daad53bef4` | 结构 + 跨字段语义 + 可选资产哈希校验；可作 CLI 复用 |
| `scripts/selftest.mjs` | 14,157 | `331a8de6ffcd4ed9a47a3df24a4c663478f819b116cd1d9741448fbc4f41368e` | 基线校验 + 8 个额外不变量 + 30 条负向变异 + 4 个源 pin |
| `reports/validation-report.json` | 13,922 | `43959aaca93d46db44dadf281a0f8df48b1e7b0c34aa114e462ee683816310ba` | 验收报告（确定性输出，无运行时间戳，`baseDate=2027-01-01`） |
| `README.md` | 本文件 | — | 评审说明、规范摘要、问题清单、决策简报、五项原则、开源卡 |

**输入/只读 pin（selftest 实跑核对，全部 PASS）**

| 对象 | 字节 | sha256 |
| --- | ---: | --- |
| v37 候选数据 `../v37-化学2024整卷schema统一/data/question-sample-v2.json` | 421,958 | `5187f9938690cf6408e46e72c28d27c259d9f9370d7d239970d0e356cbc8413d` |
| v37 页面 `../v37-化学2024整卷schema统一/index.html` | 183,116 | `581ff99f693392f4c913ca0597f802c004d4423240969087ca7d5e694c30091f` |
| v36 冻结输入 `../v36-化学2024整卷合并/data/question-sample-v1.json` | 401,532 | `97d5d2b9f6b01efdc48ebb8cbb794909c8ebea8fc5006ebe29bfbc422c75187b` |
| v37 assets 目录 | 325 个文件，706,475 B | 清单聚合 sha256 `44cc9a8d015ccfb03cf2d71baa6005c37c953b883d65eb4dd9990ac8431e57f0`（按 `file:bytes:sha256` 排序拼接） |

- 本包**只写** `v38-题卷schema评审包/` 与 P-209 共享留痕（回执/缺口账/子智能体台账/状态/接力入口）；未写 v37、v36、v35、正式三源、`content`、应用、法、总表、P-200；未部署、未打包。

---

## 三、规范摘要（v2-candidate-1 审阅口径）

### 3.1 顶层（16 个必填键，`additionalProperties:false`）

`schema`（const `p209/question-sample/v2-candidate`）、`version`（const `v2-candidate-1`）、`status`（const `candidate-not-formal`）、`generatedAt`、`title`、`basedOn`、`paper`、`source`、`mergeSources`、`paperSections`、`schemaSpec`、`stats`、`sourceDefects`、`imageInventory`、`questions`、`migrationNotes`。

### 3.2 题目对象（19 个键，canonical 顺序；校验器同时检查键序）

`question, type, score, stemBlocks, options, subQuestions, answer, selectedChoice, answerKind, answerBlocks, analysisBlocks, answerItems, analysisItems, missingAnalysisItems, analysisGapNote, counts, sourceRefs, sourceDefects, needsHumanReview`。

- `type ∈ {单选题, 简答题}`；`answerKind ∈ {single-choice, reference-answer}`。
- **单选题**：`options` 非 null；`answerKind=single-choice`；`subQuestions=[]`；`answer` 为 `A–D` 且 `selectedChoice===answer`；`answerBlocks` 恰为 1 个 text 块且文本等于 `answer`；`analysisBlocks` 非空；`answerItems/analysisItems/missingAnalysisItems=[]`；`analysisGapNote=null`。
  - `options.kind="inline-options"`：4 个选项，标签按 `A,B,C,D` 顺序，每项 `blocks` 非空；`options.label` 为非空说明串。
  - `options.kind="image-table"`：单张图 `image`，含 `width/height/alt/role/srcLine/placeholderNoise/note`。
- **简答题**：`answerKind=reference-answer`；`options=null`；`answer=null`；`selectedChoice=null`；顶层 `answerBlocks=[]`、`analysisBlocks=[]`；`subQuestions` 非空；顶层 `stemBlocks` 非空；`answerItems/analysisItems/missingAnalysisItems` 与各小问的 `answerMissing/analysisMissing` 严格对应；`analysisGapNote` 可为 null 或非空串。
- 每个小问（8 个键，canonical 顺序检查）：
  `no, label, stemBlocks, answerBlocks, analysisBlocks, answerMissing, analysisMissing, counts`。
  - `no` 为连续 `1..N`；`label` 为 `（no）`（中文全角括号）；`stemBlocks` 非空。
  - `answerMissing === (answerBlocks.length===0)`；`analysisMissing === (analysisBlocks.length===0)`。
  - `counts` 为 `{stem, answer, analysis, total}`，由该小问块内图片数重算；`total=stem+answer+analysis`。
- **块**（oneOf）：
  - text：`{type:"text", text(非空), srcLine(≥1), item?(≥1)}`，`additionalProperties:false`；
  - image：`{type:"image", file(###.jpg|gif), width, height, alt(非空), role(kebab-case), srcLine, item?}`，`additionalProperties:false`。
- **顶部 counts**：`{stem, options, answer, analysis, total}`，由块重算（图片口径）：`stem` = 顶层 stem 图 + 小问 stem 图；`options` = inline-options 内图 + image-table 1 张；`answer` = 顶层 answer 图 + 小问 answer 图；`analysis` 同理；`total=四者之和`。

### 3.3 图像与来源元数据

- `imageInventory[]` 每项 10 或 11 键：必填 `question,file,width,height,bytes,sha256,role,section,srcLine,alt`；可选 `option`（`A–H`，用于行内选项图，共 47 张）。`section ∈ {stem, options, answer, analysis, subQuestions}`。
- `imageInventory` 文件按 001..N 递增无缺号、无重复；每张图恰好被题目块引用一次；`sourceRefs.images[]` 的集合必须等于该题图片块集合，且 `sourceRefs.images` 每条的 `section/line/option` 须与 `imageInventory` 一致；块内 `question/width/height/alt/role/srcLine/option` 与库存记录一致。
- **注**：`imageInventory.section` 沿用 v36 的来源分区词汇，允许出现 `subQuestions`（本候选为 Q19 的 319/320/321.jpg，共 3 张）；语义校验**不要求**它与统一后块所在结构字段一一同名，只要求同一图的 `sourceRefs.section` 与 `imageInventory.section` 一致、且库存元数据（题号/宽高/alt/role/行号/option）与块一致。这是刻意的「来源溯源」与「展示结构」分层。
- 可选 `--assets <dir>`：校验 `assets` 目录文件集合与 `imageInventory` 完全一致，并逐张复算字节数与 sha256。

### 3.4 统计与派生字段（全部重算核对）

`stats` 27 个字段必须与数据一致，含：
`questions`、`images`、`imageBytes`、`jpgImages`、`gifImages`、`subQuestionsTotal`、`questionsWithSubQuestions`、`subQuestionsByQuestion`、`textBlocks`、`textLabels`、`textCharsBlocks`、`textLabelChars`、`textChars`、`legacyV36TextBlocks`、`legacyV36TextChars`、`textCharsDeltaFromLegacy`、`textCharsNote`、`sourceDefectsTotal`、`sourceDefectsPaperLevel`、`sourceDefectsQuestionLevel`、`needsHumanReviewEntries`、`needsHumanReviewSingles`、`needsHumanReviewGroups`、`needsHumanReviewGroupFiles`、`needsHumanReviewCoveredImages`、`needsHumanReviewUncoveredImages`、`roleCounts`。
- 文本口径：`normText(s)=s.replace(/\s+/g,' ').trim()`；`textBlocks` 计入顶层 stem/answer/analysis 与 inline-options 块、各小问 stem/answer/analysis；`textLabels` 计小问数；`textChars = textCharsBlocks + textLabelChars`。
- 缺陷：卷级 1 + 题目级 92 = 93，ID 全局唯一；复核：47 项（31 单图 + 16 组 286 图），覆盖 317/325，未列 8 张写入 `needsHumanReviewUncoveredImages`。

### 3.5 试卷与合并元数据

- `paper`：19 题、15 单选 + 4 简答、100 分（45+55）、`scoreBreakdown.byQuestion` 与逐题分值一致；`paperSections` 边界有序且在题号范围内。
- `source.questionNumbers=1..19`；`mergeSources` 5 项，`questions` 不重叠且并集为 1..19，`images` 合计 = 325。
- `schemaSpec.unifiedQuestionKeys`/`subQuestionKeys` 必须等于规范数组；`schemaSpec.rules` 非空。

---

## 四、怎么验证（可复跑）

在 `E:\高中系统工程` 下：

```powershell
node "学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v38-题卷schema评审包\scripts\selftest.mjs"
```

实跑输出：

```text
P209_QUESTION_SCHEMA_REVIEW_SELFTEST PASS baseline=PASS rules=48 negative=30/30 pins=PASS
```

单独跑校验 CLI（含 325 图字节与 sha256）：

```powershell
node "学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v38-题卷schema评审包\scripts\validate.mjs" `
  --data "学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v37-化学2024整卷schema统一\data\question-sample-v2.json" `
  --assets "学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v37-化学2024整卷schema统一\assets"
```

实跑输出：

```text
P209_QUESTION_SAMPLE_VALIDATE PASS errors=0 structural=0 semantic=0
summary questions=19 subQuestions=19 images=325 score=100 defects=93 review=47/317
```

### 报告内容（`reports/validation-report.json`）

- `pins`：schema / v37 data / v37 index / v36 data / assets 的字节与 sha256（全部与 pin 一致）。
- `baseline`：`ok=true`，`errorCount=0`，`ruleCount=48`（结构由 schema 文件约束，语义规则 48 个码全部执行）。
- `extraInvariants`：8 条独立不变量全 true：19 题、19 小问、6/3/4/6 分布、Q18(3)/Q19(1)(4) 缺解析清单、counts 合计 101/50/32/142/325、未列图 8 张、93 缺陷 ID 唯一、候选身份 `candidate-not-formal`。
- `negativeCases`：**30/30 PASS**，每组变异均被对应的结构或语义错误码拦截：
  - 结构类 13 条：顶层缺键/多键/schema id 改值/status 改 formal/rules 清空；题目缺键/多键/题型越界；小问错类型/缺键/标签坏/多键；图块形态坏。
  - 语义类 17 条：引用未知图、小问序号断档、单选塞小问、简答带 options、答案越界、selectedChoice 不一致、missingAnalysisItems 被清空、analysisMissing 标志被改、顶层 counts 改数、小问 counts 改数、题号重复、总分改数、stats 改数、缺陷重号、图库重复、复核分组 count 改数、mergeSources 题号重叠。

---

## 五、评审问题（需评审者回答，不替用户代答）

1. **候选是否升正式（D4）**：接受 `v2-candidate-1` 为正式 schema 并给正式 id（如 `p209/question-sample/v2`），还是继续候选/双形态？
2. **适用范围**：本 schema 当前枚举只覆盖 `单选题` 与 `简答题`，单选答案只允许 `A–D`、行内选项固定 4 项。这是 2024 化学 HB-016 样板口径；若正式 schema 要服务六科，是否先按「化学样板级 v2」升正式，另开通用化任务扩展多选题/填空题/实验题？还是先扩成通用 v2 再升？
3. **字段顺序**：本包把 19 题键与 8 小问键的 canonical 顺序也纳入校验（有利于确定性哈希）；正式 schema 是否保留这一约束，还是仅约束键集合、把顺序降为生成器建议？
4. **`imageInventory.section` 语义**：是否继续保留「来源分区」取值 `subQuestions`（推荐，因为它是 v36 溯源事实），并在正式文档里明确它不等于展示结构分区？还是正式化时另加 normalized section 字段？
5. **标题/文案与错别字**：v37 的 93 条源缺陷（含 Q18 实验编号冲突、Q14「共删除 6mol」等）与本包无关但仍在候选中原样保留；正式化是否要求先回填题库源修正，还是允许 schema 升正式与内容回填并行？
6. **外部元校验**：本包未引入 npm/Python 第三方校验库，`schema-lite` 只实现本 schema 用到的 JSON Schema 关键字子集。正式化前是否要求用 Ajv / Python jsonschema 做一次独立 meta-schema + instance 复核？

---

## 六、D4 决策简报（未代裁）

- **待决问题**：v37 的 `p209/question-sample/v2-candidate`（`v2-candidate-1`）是否评审后升为正式 schema；v36/v37 是否升正式样例位并接入正式链路。
- **本包已完成的评审前置**：结构契约、48 条语义规则、30 条负向用例、325 图与资产 pin、v36/v37 未改 pin、评审问题清单——**不改变候选身份**。

| 选项 | 怎么做 | 后果 / 成本 / 风险 |
| --- | --- | --- |
| **A（推荐，前提是用户签字）** | 先评审接受本包，再把 v2-candidate 升为正式 schema（明确「化学 HB-016 样板级」范围；保留 v1 读取兼容，正式化只增不改 v36）；另开任务扩展六科通用题型 | 需要用户签字与一次正式 schema 版本发布；需同步改正式链路的 schema 版本/校验；风险可控，因为基线 48 规则 + 30 负向 + 资产 pin 已可机检；不阻断 v33 等既有 D1—D3 |
| **B（双形态过渡）** | v1 继续作正式读取，v2-candidate 与 v38 评审包并行，等教师复核/其他科样例后再统一升正式 | 不改现有链路、风险最低；但长期要维护两套结构，下游无法只认一套 `subQuestions[]` |
| **C（暂缓）** | 不升正式，v2-candidate 保持只读候选，v38 评审包存档 | 零风险、零改动；但 2024 化学整卷仍不能进正式样例位，本轮评审包不产生正式收益 |

**推荐**：**A**，但建议把正式化的第一步限定为「化学 HB-016 样板级 v2 正式 schema + v1 兼容层」，同时在正式 schema 发布前补做 Ajv/Python 外部 meta 校验与用户签字；不要在本轮把 `candidate-not-formal` 暗示成已正式。裁定前 D4 保持待决。

---

## 七、五项原则验收表

| 层 | 依据成立？ | 证据 | 档位 |
| --- | --- | --- | --- |
| 实用性 | 成立 | 直接回答 D4 评审所需：结构约束、语义校验、反例测试、兼容风险与决策简报齐备；评审者可一条命令复跑 | 通过 |
| 体系化 | 成立 | 三层分工清晰：schema 结构 / `validate.mjs` 语义 / `selftest.mjs` 基线与反例；pin 冻结 v37/v36/index/assets；未改任何正式源 | 通过 |
| 模块化 | 成立 | `schema/`、`scripts/{schema-lite,validate,selftest}.mjs`、`reports/`、`README.md` 各一责；校验器可独立 CLI 复用，不依赖网络与第三方包 | 通过 |
| 一体化 | 成立 | 直接消费 v37 候选目录（只读），校验结果与 v37 data/index 哈希、325 图字节/sha256 对齐；字段命名与 v37 完全同源，无第二套数据事实 | 通过 |
| 工程化 | 成立 | 基线 PASS、48 语义规则、30 负向 30/30、8 不变量、4 源 pin；确定性报告无时间戳；全套命令可复跑；限制（schema-lite 非全量元校验）已如实登记 | 通过 |

---

## 八、限制与未覆盖（如实登记）

1. `schema-lite.mjs` 是手写 JSON Schema 2020-12 关键字子集求值器（支持 `$ref/$defs`、`type`、`const`、`enum`、`oneOf/anyOf/allOf`、`required`、`properties`、`additionalProperties`、`patternProperties`、`propertyNames`、`items`、`minItems/maxItems`、`uniqueItems`、`minProperties`、`minLength/pattern`、`minimum/maximum`）；未实现 `format`、`unevaluatedProperties`、`if/then/else` 等本 schema 未用关键字，也未用 Ajv / Python jsonschema 做外部 meta-schema 复核（本机 Python 无 `jsonschema` 包）。正式化前建议补一次外部校验。
2. 本 schema/校验器按 2024 化学 HB-016 的已观察形态编写：题型仅单选/简答、单选答案 A–D、行内选项恰 4 项、图片文件名为三位数字 jpg/gif；未覆盖其他科可能出现的多选题、填空题、实验题、更多选项等形态。此为评审问题 2，不隐藏、不硬扩。
3. `imageInventory.section` 保留 `subQuestions` 溯源值，与统一后块结构字段不强求同名（见 §3.3、评审问题 4）。
4. 未做内容层质量改动：v37 的 93 条源缺陷、47 项复核标记、8 张未列图、Q18(3) 与 Q19(1)(4) 缺解析、325 图公式未转写均原样保留在 v37，不在本包修复范围。
5. 未跑 `git add -A`、未改任何正式 schema/正式样例位、未部署、未打包。

---

## 九、开源借鉴卡

| 层级 | 查了什么 | 命中什么 | 借用级别 |
| --- | --- | --- | --- |
| 项目 | 仓库内 P-209 既有隔离产物与项目约定 | `v37-化学2024整卷schema统一/` 的候选数据与 README；`v35/v36` 验证脚本的 pin / 确定性 / 负向测试做法；P-209 技能 `p209-exam-workbench-evolution` 的「构建—断言—证据—留痕」流程 | L1 结构复用（仅方法，无代码复制） |
| 子项目 | 外部开源 schema 校验实现/许可检索 | 只参考公开标准 JSON Schema Draft 2020-12 的概念；未复制任何外部仓库代码，未引入第三方依赖、无第三方许可证文件 | 无外部代码借用 |
| 模块 | 校验器与 schema 写法 | 手写 `schema-lite.mjs` 与 `validate.mjs`；schema 关键字按公开规范自行组织 | 无外部代码借用 |
| 小模块 | 反例与哈希 pin | 沿用 v37/v35 的 pin/负向测试风格；具体 30 条变异为本包新写 | L1 结构复用 |

---

## 十、状态块

| 字段 | 内容 |
| --- | --- |
| 已用编号 | P-209 第72棒（v38 评审包）；不新增知识点编号；候选 schema id `p209/question-sample/v2-candidate`（`v2-candidate-1`，`candidate-not-formal`） |
| 已定粒度 | 16 顶层键 / 19 题键 / 8 小问键 / 2 题型 / 2 选项形态 / 5 种 section / 48 语义规则 / 30 负向用例 / 8 额外不变量 / 4 源 pin |
| 已用词表 | 题卷 schema 评审包、`v2-candidate-1`、`candidate-not-formal`、机器结构契约、跨字段语义、负向变异、确定性报告、来源溯源 vs 展示结构、D4 决策简报、不升正式 |
| 已定边界 | 在内：v38 评审包、P-209 共享留痕；在外：v37/v36/v35/正式三源/正式 schema/正式样例位/content/应用/法/总表/P-200、部署打包、D1—D5 代裁 |
| 对齐声明 | 用户 2027-01-01「继续」；以 v37 冻结候选为唯一被测对象，只做评审前置不改候选、不升正式；数据放 `回执/P-209/隔离试跑/` 下，校验 `P209_QUESTION_SCHEMA_REVIEW_SELFTEST PASS`（48 规则 + 30/30 负向 + 4 pin） |
