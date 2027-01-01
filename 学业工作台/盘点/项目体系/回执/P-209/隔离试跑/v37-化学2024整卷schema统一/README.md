# P-209 · v37 化学整卷 schema 统一候选：2024 湖北化学 HB-016（19 题 · 19 小问 · 325 图）

> **定位**：本目录是**隔离试跑候选**（`candidate-not-formal`），把 v36 整卷合并小样中 Q16—Q19 的小问结构统一为同一对象数组 `subQuestions[]`。只统一结构、不改写任何题面/答案/解析内容；不替换 v36、不进入正式三源、不升正式 schema、不部署不打包。是否升正式 schema / 正式样例位由用户在 D4 裁定。

## 一、口径

1. **输入**：`v36-化学2024整卷合并/data/question-sample-v1.json`（`p209/question-sample/v1` · `v1-fullpaper`，401,532 B，sha256 `97d5d2b9f6b01efdc48ebb8cbb794909c8ebea8fc5006ebe29bfbc422c75187b`，只读冻结）；源卷 MD 38,135 B sha256 `54a4b5af…`，325 张源图在 `数据收集/题库与真题/真题Markdown库-2026-12-20/images/HB-016/ext/`。
2. **输出**：`data/question-sample-v2.json`（`p209/question-sample/v2-candidate` · `v2-candidate-1` · `candidate-not-formal` · 2027-01-01，421,958 B，sha256 `5187f9938690cf6408e46e72c28d27c259d9f9370d7d239970d0e356cbc8413d`）+ 离线单页 `index.html`（183,116 B，sha256 `581ff99f693392f4c913ca0597f802c004d4423240969087ca7d5e694c30091f`）+ `assets/` 325 张原图原样拷贝（706,475 B）。
3. **只改结构不改内容**：原题文字、图片顺序、答案字母、解析文字、93 条源缺陷、47 项待人工复核（覆盖 317/325，未列 8 张）、2 条大题导语、5 个合并来源全部保留；缺解析的 Q18（3）与 Q19（1）（4）不臆补，Q18 原 `analysisGapNote` 原文保留。
4. **边界**：只写本目录与共享留痕（回执/缺口账/子智能体台账/状态/接力入口）；不改 v36、v35、源卷 MD/源图、正式三源、应用、法、项目总表、P-200；不跑部署/打包；不代裁 D1—D5。

## 二、统一 schema 设计（候选 v2-candidate-1）

### 顶层：19 题全部使用相同的 19 个字段

| # | 字段 | 说明 |
| --- | --- | --- |
| 1 | `question` | 题号 1—19 |
| 2 | `type` | 单选题 / 简答题 |
| 3 | `score` | 3 / 13 / 14 / 14 / 14 |
| 4 | `stemBlocks` | 顶层题面块；单选题为完整题面（含图），简答题只保留公共引导题干（Q16—Q19 末块含「回答下列问题」），小问题面进各小问对象 |
| 5 | `options` | 单选：inline-options 或 image-table；简答：null |
| 6 | `subQuestions` | **恒为对象数组**：Q1—Q15 为 `[]`；Q16—Q19 依次 6 / 3 / 4 / 6 个对象 |
| 7 | `answer` | 单选：答案字母 C/D/B/B/A/B/A/B/D/C/C/D/C/B/B；简答：null |
| 8 | `selectedChoice` | 单选：答案字母（与 answer 一致）；简答：null |
| 9 | `answerKind` | 统一：单选 `single-choice`，简答 `reference-answer`（Q19 原缺，候选补元数据） |
| 10 | `answerBlocks` | 单选：源答案块（Q1/Q19 图等照旧）；简答：`[]`（内容已进小问对象） |
| 11 | `analysisBlocks` | 单选：源解析块；简答：`[]`（内容已进小问对象） |
| 12 | `answerItems` | 有小问答案的编号数组；单选 `[]`；Q16/Q17/Q18/Q19 = 1..6 / 1..3 / 1..4 / 1..6 |
| 13 | `analysisItems` | 有小问解析的编号数组；单选 `[]`；Q16/Q17/Q18/Q19 = 1..6 / 1..3 / 1,2,4 / 2,3,5,6 |
| 14 | `missingAnalysisItems` | 缺解析小问编号；单选 `[]`；Q18 `[3]`、Q19 `[1,4]`（Q18 原缺该字段，候选补登记） |
| 15 | `analysisGapNote` | Q18 原 gapNote 原文保留；Q16/Q17/Q19 与单选均 null |
| 16 | `counts` | `{stem, options, answer, analysis, total}` 四类图数，全部由统一结构重算并与 v36 逐题一致 |
| 17 | `sourceRefs` | 源 MD 行范围、图片锚点（L 号/章节/选项/小问），与 v36 深等 |
| 18 | `sourceDefects` | 题目级源缺陷数组，与 v36 深等 |
| 19 | `needsHumanReview` | 待人工复核数组，与 v36 深等 |

### 小问对象：统一 8 个字段（19 个小问合计）

| # | 字段 | 说明 |
| --- | --- | --- |
| 1 | `no` | 小问编号 1..N |
| 2 | `label` | 标号 `（1）`…`（n）`；每个小问只存一次，题面/答案/解析统一引用 |
| 3 | `stemBlocks` | 该小问题面块（已剥离开头自身标号；至少一块文字） |
| 4 | `answerBlocks` | 该小问参考答案块（19/19 非空） |
| 5 | `analysisBlocks` | 该小问解析块（缺失小问为 `[]`） |
| 6 | `answerMissing` | 答案缺失布尔（本卷全 false） |
| 7 | `analysisMissing` | 解析缺失布尔（Q18(3)、Q19(1)、Q19(4) 为 true） |
| 8 | `counts` | `{stem, answer, analysis, total}` 该小问图数，total = 三项之和 |

### schemaSpec 规则（7 条，写入数据 `schemaSpec.rules`）

1. 19 个题目对象使用完全相同的 19 个顶层字段。
2. subQuestions 恒为对象数组：Q1—Q15 为 []；Q16—Q19 按小问编号 1..N 给出对象。
3. 每个小问对象含 no / label / stemBlocks / answerBlocks / analysisBlocks / answerMissing / analysisMissing / counts；label 单独存放，原正文中的（n）标号不丢失。
4. 简答题的题面小问、参考答案、解析均进入 subQuestions[]；顶层 stemBlocks 只保留共享引导题干；顶层 answerBlocks / analysisBlocks 置空。
5. 单选题保持顶层 stemBlocks / options / answerBlocks / analysisBlocks；answerKind 统一 single-choice；简答题统一 reference-answer。
6. 缺解析小问不补写内容：analysisBlocks 为 []、analysisMissing 为 true，顶层 missingAnalysisItems 列出编号，原 analysisGapNote 原样保留。
7. counts 统一按题面 / 选项 / 答案 / 解析四类图数计算；answerItems / analysisItems 列出有答案 / 解析的小问编号。

### 页面渲染规则（`index.html`）

- 离线单文件、内联 CSS/JS；无外链/无 `<link>`/无 `@import`/无 `url()`/无 base64。
- 双态开关：**只看题面**（默认）/ **显示答案与解析**；默认 `<body class="answers-hidden">`。
- hash 路由：`#all`、`#q1`…`#q19`（题面态）；题号后加 `-a`（如 `#q16-a`、`#q19-a`）为答案态；单选时同步显隐两条大题导语。
- 19 张题卡；头部全部 + Q1—Q19 共 20 个导航链接；325 个 `<img>` 与 325 个 `<figcaption>` 按 001—325 文档顺序输出。
- Q16—Q19 题面区渲染 `.subqs` 19 个 `.subq`（label 单列）；答案区渲染「参考答案（按小问对象）」19 个 `.subsolution[data-kind=answer]`；解析区渲染 19 个 `.subsolution[data-kind=analysis]`，缺解析小问显示黄色缺口占位（3 处）并保留两条整题 gapnote（Q18、Q19）。
- 页头/说明明示候选身份、schema id、19 题/325 图/100 分/706,475 B/缺陷 93/复核 317/325/小问 6/3/4/6；默认隐藏答案，简答只显示参考答案、本页不判分。

## 三、19 题 / 19 小问结构总览

| 题 | 题型 | 分 | 顶层题面块 | 选项 | 小问数（缺口） | 顶层答案块 | 顶层解析块 | 图数（题/选/答/析） | 总图 | 答案 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Q1 | 单选题 | 3 | 1 | image-table 001.jpg | 0 | 1 | 7 | 0/1/0/1 | **2** | C |
| Q2 | 单选题 | 3 | 1 | inline-options 4 项 | 0 | 1 | 9 | 0/0/0/2 | **2** | D |
| Q3 | 单选题 | 3 | 1 | inline-options 4 项 | 0 | 1 | 5 | 0/3/0/0 | **3** | B |
| Q4 | 单选题 | 3 | 1 | inline-options 4 项 | 0 | 1 | 9 | 0/8/0/2 | **10** | B |
| Q5 | 单选题 | 3 | 1 | inline-options 4 项 | 0 | 1 | 7 | 0/3/0/1 | **4** | A |
| Q6 | 单选题 | 3 | 2 | inline-options 4 项 | 0 | 1 | 16 | 1/2/0/6 | **9** | B |
| Q7 | 单选题 | 3 | 5 | image-table 033.jpg | 0 | 1 | 29 | 2/1/0/12 | **15** | A |
| Q8 | 单选题 | 3 | 1 | image-table 046.jpg | 0 | 1 | 11 | 0/1/0/3 | **4** | B |
| Q9 | 单选题 | 3 | 2 | inline-options 4 项 | 0 | 1 | 5 | 1/4/0/0 | **5** | D |
| Q10 | 单选题 | 3 | 3 | inline-options 4 项 | 0 | 1 | 9 | 2/3/0/2 | **7** | C |
| Q11 | 单选题 | 3 | 6 | inline-options 4 项 | 0 | 1 | 21 | 3/5/0/8 | **16** | C |
| Q12 | 单选题 | 3 | 5 | inline-options 4 项 | 0 | 1 | 19 | 3/5/0/7 | **15** | D |
| Q13 | 单选题 | 3 | 15 | inline-options 4 项 | 0 | 1 | 43 | 8/9/0/19 | **36** | C |
| Q14 | 单选题 | 3 | 24 | inline-options 4 项 | 0 | 1 | 42 | 12/5/0/20 | **37** | B |
| Q15 | 单选题 | 3 | 3 | inline-options 4 项 | 0 | 1 | 5 | 2/0/0/0 | **2** | B |
| Q16 | 简答题 | 13 | 7 | — | 6（全解析） | 0 | 0 | 14/0/3/11 | **28** | — |
| Q17 | 简答题 | 14 | 9 | — | 3（全解析） | 0 | 0 | 24/0/8/22 | **54** | — |
| Q18 | 简答题 | 14 | 15 | — | 4（缺解析 （3）） | 0 | 0 | 25/0/19/24 | **68** | — |
| Q19 | 简答题 | 14 | 3 | — | 6（缺解析 （1）、（4）） | 0 | 0 | 4/0/2/2 | **8** | — |

- 合计：19 题 100 分（15 单选 ×3 = 45；4 简答 13+14+14+14 = 55）；**19 个小问对象**（Q16=6、Q17=3、Q18=4、Q19=6）；325 张图；文本块 475 + label 19（说明见 §四）。
- 选择题 15 个答案序列：`CDBBABABDCCDCBB`（C D B B A B A B D C C D C B B）。
- 选项形态：inline-options 12 题（Q2—Q6、Q9—Q15）；image-table 3 题（Q1=001.jpg、Q7=033.jpg、Q8=046.jpg，占位噪声 `AA BB CC DD` 保留在数据但不显示为选项）。

### 小问迁移对照（v36 → v37）

| 题 | 分 | v36 原形态 | v37 统一后 | answerItems | analysisItems | missingAnalysisItems | answerKind |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Q16 | 13 | subquestions 6 项标签数组；顶层 stem 35 块（标号内嵌）/ answer 10 块 / analysis 26 块 | 6 个对象；顶层 stem 7 块（公共导语）+ 顶层 answer/analysis 0 块 | 1,2,3,4,5,6 | 1,2,3,4,5,6 | — | reference-answer |
| Q17 | 14 | subquestions 3 项标签数组；顶层 stem 52 块（标号内嵌）/ answer 17 块 / analysis 45 块 | 3 个对象；顶层 stem 9 块（公共导语）+ 顶层 answer/analysis 0 块 | 1,2,3 | 1,2,3 | — | reference-answer |
| Q18 | 14 | subquestions 4 项标签数组；顶层 stem 52 块（标号内嵌）/ answer 40 块 / analysis 50 块 | 4 个对象；顶层 stem 15 块（公共导语）+ 顶层 answer/analysis 0 块 | 1,2,3,4 | 1,2,4 | 3 | reference-answer |
| Q19 | 14 | subQuestions 6 项 {no, blocks}；顶层 stem 3 块 + 6 个独立 blocks / answer 8 块 / analysis 7 块 | 6 个对象；顶层 stem 3 块（公共导语）+ 顶层 answer/analysis 0 块 | 1,2,3,4,5,6 | 2,3,5,6 | 1,4 | reference-answer |

### 迁移说明（`migrationNotes`，6 条）

- **V2-MN-01**（`schema`）输入 v36 的 `p209/question-sample/v1`（v1-fullpaper）冻结 data sha256 `97d5d2b9…c75187b`；输出候选 schema `p209/question-sample/v2-candidate`（v2-candidate-1），只改结构不改题目内容。
- **V2-MN-02**（`subquestion-unify`）Q16—Q18 的 `subquestions` 标签数组与扁平 stemBlocks/answerBlocks/analysisBlocks，以及 Q19 的 `subQuestions: [{no, blocks}]`，统一为 `subQuestions: [{no, label, stemBlocks, answerBlocks, analysisBlocks, answerMissing, analysisMissing, counts}]`；19 个小问对象（6/3/4/6）逐项对齐。
- **V2-MN-03**（`label-separation`）原位正文里的（n）标号从文本块剥离到 `label` 字段；构建时按字段重建并做 token 等价校验（文字拼接与图片顺序完全一致），不删除原标号文字。
- **V2-MN-04**（`top-level-answer`）Q16—Q19 顶层 `answerBlocks` / `analysisBlocks` 统一为 []，参考答案与解析全部进入各小问对象；Q1—Q15 顶层结构不变。Q19 原缺 `answerKind` / `counts`，候选统一补为 `reference-answer` 与计算 counts（只补元数据，不改答案内容）。
- **V2-MN-05**（`missing-analysis`）Q18 原 `analysisGapNote` 声明缺（3）解析、无 `missingAnalysisItems` 字段，候选保留原 gapNote 并统一登记 `missingAnalysisItems:[3]`；Q19 保留 `missingAnalysisItems:[1,4]`；缺解析小问 analysisBlocks 为 []，不臆补。
- **V2-MN-06**（`preserve`）19 题图片引用 325 张、imageInventory 325 条、93 条源缺陷（1 卷级 + 92 题目级）、47 项待人工复核（覆盖 317/325，未列 8 张）、15 个单选答案、2 条 paperSections 与 5 个 mergeSources 全部保留；本候选不自动升正式 schema。

### role 取值与分布（21 类，合计 325 张）

| role | 数量 |
| --- | --- |
| `analysis-formula` | 129 |
| `stem-formula` | 80 |
| `option-formula` | 44 |
| `answer-formula` | 29 |
| `stem-figure` | 17 |
| `analysis-structure` | 6 |
| `options-table` | 3 |
| `analysis-figure` | 2 |
| `option-equation` | 2 |
| `analysis-equation` | 2 |
| `analysis-reaction` | 1 |
| `option-figure` | 1 |
| `answer-orbital` | 1 |
| `analysis-orbital` | 1 |
| `stem-route-map` | 1 |
| `subquestion-example` | 1 |
| `subquestion-structure` | 1 |
| `subquestion-formula` | 1 |
| `answer-equation` | 1 |
| `answer-structure` | 1 |
| `analysis-pathway` | 1 |

## 四、无损校验与字符统计口径

### 逐字段 token 等价（构建与验收双重断言）

- **Q16—Q19 题面**：v37 顶层 `stemBlocks` 后依次拼「各小问 `label` + `stemBlocks`」，与 v36 原题面（Q16—Q18 取扁平 `stemBlocks` 字段；Q19 取顶层 `stemBlocks` + `subQuestions[].blocks`）做 token 归一化比对：相邻 text token 合并后逐 token 深等，图块深等。结果 **4/4 全等**（验收 #24）。
- **Q16—Q19 参考答案**：各小问「`label` + `answerBlocks`」（缺答案小问跳过）拼回，与 v36 顶层 `answerBlocks` 逐 token 一致：**4/4 全等**（#25）。
- **Q16—Q19 解析**：各小问「`label` + `analysisBlocks`」（缺解析小问跳过）拼回，与 v36 顶层 `analysisBlocks` 逐 token 一致：**4/4 全等**（#26）。
- **Q1—Q15 单选**：`stemBlocks` / `options` / `answerBlocks` / `analysisBlocks` / `answer` / `selectedChoice` 与 v36 全字段深等：**15/15 深等**（#27）。
- **元数据**：19 题 `type` / `score` / `sourceRefs` / `sourceDefects` / `needsHumanReview` 与 v36 深等（#28）。
- **标号剥离**：19 个小问对象题面/答案/解析首块均不再以自身 label 开头（#13）；Q19 小问（5）内「（亚胺）」不是标号，未被误切（验收实测 stem0 以「已知」开头，见 #13 detail）。
- **缺解析**：Q18(3)、Q19(1)、Q19(4) 的 `analysisBlocks=[]`、`analysisMissing=true`；其余小问解析非空；Q18 `analysisGapNote` 原文保留（#21、#22、#48）。

### 文字统计口径差异（为什么 8,277 ≠ 8,383）

| 指标 | v36 | v37 统一后 | 说明 |
| --- | --- | --- | --- |
| 文本块 `textBlocks` | 482 | 475 | 7 个仅含标号的文本块并入 `label` 字段（未丢文字） |
| 单独存放的标号 `textLabels` | — | 19（57 字） | 每个小问只存一个 `label` |
| 正文块字数 `textCharsBlocks` | — | 8,220 | 按 normText（空白压缩、首尾裁剪）计 |
| 合计 `textChars` | 8,383 | 8,277 | 差 **-106** |

- 差 -106 = v36 在题面/答案/解析三个字段里重复计了同一小问标号共 **108 字**（Q16 多计 12 次×3=36；Q17 6×3=18；Q18 8×3=24；Q19 10×3=30），统一 schema 后每个小问只存一个 label；另有 **+2 字**来自剥离标号后按块 `normText` 的首尾空白处理差异。
- 该差异只影响「计数口径」，不影响文字内容：逐字段 token 等价（§四 上）保留原始字符与空白；数据中 `label` 与正文分离存放，渲染时仍按「label + 正文」显示。

## 五、325 图核验表（与源图逐字节一致，合计 706,475 B）

- 依据：v37 `assets/` 325 张与源图库 `images/HB-016/ext/` 逐字节比对通过；`imageInventory` 与 v36 深等（325 条，323 jpg + 2 gif：292.gif、321.gif）；全表下方 `sha256` 前 12 位用于快速目检，完整哈希见 `data/question-sample-v2.json`。
- 文档顺序 001—325 与 `index.html` 中 325 个 `<img>` 一一对应（验收 #33、#44、#45）。

| # | 文件 | 题 | role | 宽×高 | bytes | sha256（前12） | 渲染位置 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 001.jpg | Q1 | `options-table` | 657×165 | 18,211 | `156abf50a061…` | Q1·选项表 |
| 2 | 002.jpg | Q1 | `analysis-reaction` | 406×49 | 2,941 | `8e604a2e17d2…` | Q1·解析 |
| 3 | 003.jpg | Q2 | `analysis-formula` | 71×41 | 776 | `eb266c1ce05e…` | Q2·解析 |
| 4 | 004.jpg | Q2 | `analysis-formula` | 78×42 | 786 | `21dab0d22fc0…` | Q2·解析 |
| 5 | 005.jpg | Q3 | `option-formula` | 108×44 | 1,080 | `f47c33fc5144…` | Q3·选项A |
| 6 | 006.jpg | Q3 | `option-formula` | 75×43 | 775 | `6d783bf5f7e3…` | Q3·选项A |
| 7 | 007.jpg | Q3 | `option-formula` | 129×46 | 1,356 | `44c0c019ec7e…` | Q3·选项B |
| 8 | 008.jpg | Q4 | `option-formula` | 45×61 | 627 | `642710759450…` | Q4·选项A |
| 9 | 009.jpg | Q4 | `option-formula` | 303×83 | 2,773 | `6b7e56dc4585…` | Q4·选项A |
| 10 | 010.jpg | Q4 | `option-formula` | 55×53 | 748 | `fba7569aea9c…` | Q4·选项B |
| 11 | 011.jpg | Q4 | `option-formula` | 663×72 | 5,595 | `6764cf75708c…` | Q4·选项B |
| 12 | 012.jpg | Q4 | `option-formula` | 77×41 | 859 | `e387b5d0832f…` | Q4·选项C |
| 13 | 013.jpg | Q4 | `option-figure` | 380×59 | 3,621 | `9b3119ce5500…` | Q4·选项C |
| 14 | 014.jpg | Q4 | `option-formula` | 727×105 | 6,274 | `abe99e02305e…` | Q4·选项D |
| 15 | 015.jpg | Q4 | `option-formula` | 448×60 | 4,029 | `35c807536742…` | Q4·选项D |
| 16 | 016.jpg | Q4 | `analysis-formula` | 51×54 | 595 | `fd71b0e23a52…` | Q4·解析 |
| 17 | 017.jpg | Q4 | `analysis-formula` | 88×36 | 634 | `c7e7b841bf04…` | Q4·解析 |
| 18 | 018.jpg | Q5 | `option-formula` | 95×38 | 1,009 | `7eed722f3791…` | Q5·选项A |
| 19 | 019.jpg | Q5 | `option-formula` | 102×40 | 1,048 | `6888772c93fa…` | Q5·选项A |
| 20 | 020.jpg | Q5 | `option-formula` | 43×52 | 636 | `e9e9f31f41f8…` | Q5·选项D |
| 21 | 021.jpg | Q5 | `analysis-formula` | 48×55 | 628 | `36fab99f1fee…` | Q5·解析 |
| 22 | 022.jpg | Q6 | `stem-figure` | 330×262 | 4,445 | `590a0ddb0f3d…` | Q6·题面 |
| 23 | 023.jpg | Q6 | `option-formula` | 87×41 | 988 | `e2cbfc4af024…` | Q6·选项B |
| 24 | 024.jpg | Q6 | `option-formula` | 112×48 | 1,098 | `e816bf1e81fd…` | Q6·选项D |
| 25 | 025.jpg | Q6 | `analysis-figure` | 253×170 | 1,853 | `36ade24b2c84…` | Q6·解析 |
| 26 | 026.jpg | Q6 | `analysis-formula` | 75×37 | 757 | `6bfc3a089c8c…` | Q6·解析 |
| 27 | 027.jpg | Q6 | `analysis-formula` | 88×41 | 885 | `9764ea23a03e…` | Q6·解析 |
| 28 | 028.jpg | Q6 | `analysis-formula` | 220×34 | 1,622 | `f6513ba188ea…` | Q6·解析 |
| 29 | 029.jpg | Q6 | `analysis-formula` | 71×39 | 684 | `913f7434d763…` | Q6·解析 |
| 30 | 030.jpg | Q6 | `analysis-formula` | 103×37 | 931 | `4522f02c3a4d…` | Q6·解析 |
| 31 | 031.jpg | Q7 | `stem-formula` | 66×46 | 798 | `b0df2c657a3d…` | Q7·题面 |
| 32 | 032.jpg | Q7 | `stem-formula` | 142×40 | 1,343 | `af01aaefaade…` | Q7·题面 |
| 33 | 033.jpg | Q7 | `options-table` | 665×294 | 23,488 | `30e449eb8999…` | Q7·选项表 |
| 34 | 034.jpg | Q7 | `analysis-formula` | 30×30 | 506 | `17c1c76aac4e…` | Q7·解析 |
| 35 | 035.jpg | Q7 | `analysis-formula` | 376×39 | 2,661 | `78e475bf965a…` | Q7·解析 |
| 36 | 036.jpg | Q7 | `analysis-formula` | 30×30 | 506 | `17c1c76aac4e…` | Q7·解析 |
| 37 | 037.jpg | Q7 | `analysis-formula` | 96×40 | 888 | `c84afa6550b2…` | Q7·解析 |
| 38 | 038.jpg | Q7 | `analysis-formula` | 88×42 | 853 | `5c5d9c7c1545…` | Q7·解析 |
| 39 | 039.jpg | Q7 | `analysis-formula` | 30×30 | 506 | `17c1c76aac4e…` | Q7·解析 |
| 40 | 040.jpg | Q7 | `analysis-formula` | 517×39 | 3,665 | `b9da0d3ca671…` | Q7·解析 |
| 41 | 041.jpg | Q7 | `analysis-formula` | 30×30 | 506 | `17c1c76aac4e…` | Q7·解析 |
| 42 | 042.jpg | Q7 | `analysis-formula` | 571×44 | 3,627 | `3a680ae671e0…` | Q7·解析 |
| 43 | 043.jpg | Q7 | `analysis-formula` | 48×48 | 625 | `5e07eba58331…` | Q7·解析 |
| 44 | 044.jpg | Q7 | `analysis-formula` | 94×42 | 905 | `5416ed4697e9…` | Q7·解析 |
| 45 | 045.jpg | Q7 | `analysis-formula` | 591×40 | 3,974 | `5520fa88202e…` | Q7·解析 |
| 46 | 046.jpg | Q8 | `options-table` | 664×163 | 16,706 | `fc549977e68a…` | Q8·选项表 |
| 47 | 047.jpg | Q8 | `analysis-structure` | 139×70 | 1,075 | `d606f7e726be…` | Q8·解析 |
| 48 | 048.jpg | Q8 | `analysis-figure` | 128×134 | 2,461 | `e99ed4f6e930…` | Q8·解析 |
| 49 | 049.jpg | Q8 | `analysis-formula` | 52×52 | 594 | `09ec02e5a6de…` | Q8·解析 |
| 50 | 050.jpg | Q9 | `stem-figure` | 289×197 | 3,189 | `cf0b991214d8…` | Q9·题面 |
| 51 | 051.jpg | Q9 | `option-formula` | 90×46 | 856 | `095117908138…` | Q9·选项A |
| 52 | 052.jpg | Q9 | `option-formula` | 243×49 | 1,950 | `007507d7fe56…` | Q9·选项B |
| 53 | 053.jpg | Q9 | `option-formula` | 78×41 | 888 | `10ecf4227df5…` | Q9·选项C |
| 54 | 054.jpg | Q9 | `option-formula` | 109×44 | 1,098 | `243d751aaf71…` | Q9·选项D |
| 55 | 055.jpg | Q10 | `stem-formula` | 143×62 | 1,304 | `9419642da721…` | Q10·题面 |
| 56 | 056.jpg | Q10 | `stem-figure` | 465×178 | 10,108 | `5b42dc184e9a…` | Q10·题面 |
| 57 | 057.jpg | Q10 | `option-formula` | 77×45 | 828 | `f5750bd83252…` | Q10·选项A |
| 58 | 058.jpg | Q10 | `option-formula` | 62×43 | 741 | `42169fdab7ea…` | Q10·选项C |
| 59 | 059.jpg | Q10 | `option-formula` | 380×60 | 2,910 | `7898efb32160…` | Q10·选项D |
| 60 | 060.jpg | Q10 | `analysis-formula` | 118×47 | 1,168 | `b14817aed686…` | Q10·解析 |
| 61 | 061.jpg | Q10 | `analysis-formula` | 369×59 | 2,531 | `ce5531842298…` | Q10·解析 |
| 62 | 062.jpg | Q11 | `stem-formula` | 57×44 | 775 | `1323babcf8fc…` | Q11·题面 |
| 63 | 063.jpg | Q11 | `stem-formula` | 97×42 | 853 | `9b39adc7e335…` | Q11·题面 |
| 64 | 064.jpg | Q11 | `stem-figure` | 440×108 | 7,558 | `45ce48ddbd5d…` | Q11·题面 |
| 65 | 065.jpg | Q11 | `option-formula` | 52×42 | 770 | `47be33cffa53…` | Q11·选项A |
| 66 | 066.jpg | Q11 | `option-formula` | 48×53 | 629 | `4216e7f9bad9…` | Q11·选项B |
| 67 | 067.jpg | Q11 | `option-formula` | 232×44 | 1,837 | `af1d86a56bc3…` | Q11·选项C |
| 68 | 068.jpg | Q11 | `option-formula` | 58×44 | 675 | `d4bf24b03298…` | Q11·选项D |
| 69 | 069.jpg | Q11 | `option-formula` | 54×56 | 684 | `d12c81da3635…` | Q11·选项D |
| 70 | 070.jpg | Q11 | `analysis-formula` | 290×31 | 1,952 | `1758c3b7f75c…` | Q11·解析 |
| 71 | 071.jpg | Q11 | `analysis-formula` | 47×72 | 698 | `268df357f9c1…` | Q11·解析 |
| 72 | 072.jpg | Q11 | `analysis-formula` | 87×31 | 732 | `9fca2d8a04b4…` | Q11·解析 |
| 73 | 073.jpg | Q11 | `analysis-formula` | 129×29 | 1,019 | `1c31c0a48d11…` | Q11·解析 |
| 74 | 074.jpg | Q11 | `analysis-formula` | 129×29 | 1,019 | `1c31c0a48d11…` | Q11·解析 |
| 75 | 075.jpg | Q11 | `analysis-formula` | 144×40 | 1,148 | `2c532b416ea9…` | Q11·解析 |
| 76 | 076.jpg | Q11 | `analysis-formula` | 144×40 | 1,147 | `6afe5ac2140b…` | Q11·解析 |
| 77 | 077.jpg | Q11 | `analysis-formula` | 129×29 | 1,019 | `1c31c0a48d11…` | Q11·解析 |
| 78 | 078.jpg | Q12 | `stem-formula` | 50×56 | 673 | `55ec4569977a…` | Q12·题面 |
| 79 | 079.jpg | Q12 | `stem-formula` | 48×58 | 677 | `c0877889070f…` | Q12·题面 |
| 80 | 080.jpg | Q12 | `stem-figure` | 407×185 | 5,902 | `0a7525bb4b75…` | Q12·题面 |
| 81 | 081.jpg | Q12 | `option-formula` | 50×56 | 673 | `55ec4569977a…` | Q12·选项A |
| 82 | 082.jpg | Q12 | `option-formula` | 48×58 | 677 | `c0877889070f…` | Q12·选项B |
| 83 | 083.jpg | Q12 | `option-formula` | 50×56 | 673 | `55ec4569977a…` | Q12·选项C |
| 84 | 084.jpg | Q12 | `option-formula` | 48×58 | 677 | `c0877889070f…` | Q12·选项C |
| 85 | 085.jpg | Q12 | `option-formula` | 48×58 | 677 | `c0877889070f…` | Q12·选项D |
| 86 | 086.jpg | Q12 | `analysis-formula` | 34×46 | 528 | `d256ed1d0cc7…` | Q12·解析 |
| 87 | 087.jpg | Q12 | `analysis-formula` | 34×46 | 528 | `d256ed1d0cc7…` | Q12·解析 |
| 88 | 088.jpg | Q12 | `analysis-formula` | 40×52 | 551 | `08aa302a3c9c…` | Q12·解析 |
| 89 | 089.jpg | Q12 | `analysis-formula` | 34×46 | 528 | `d256ed1d0cc7…` | Q12·解析 |
| 90 | 090.jpg | Q12 | `analysis-formula` | 40×52 | 551 | `08aa302a3c9c…` | Q12·解析 |
| 91 | 091.jpg | Q12 | `analysis-formula` | 40×52 | 551 | `08aa302a3c9c…` | Q12·解析 |
| 92 | 092.jpg | Q12 | `analysis-formula` | 34×46 | 528 | `d256ed1d0cc7…` | Q12·解析 |
| 93 | 093.jpg | Q13 | `stem-formula` | 73×55 | 818 | `0df30fee5c6f…` | Q13·题面 |
| 94 | 094.jpg | Q13 | `stem-formula` | 145×47 | 1,523 | `5b5620049a20…` | Q13·题面 |
| 95 | 095.jpg | Q13 | `stem-formula` | 26×38 | 509 | `a792c74001e8…` | Q13·题面 |
| 96 | 096.jpg | Q13 | `stem-formula` | 388×52 | 3,129 | `fbaba6ea8950…` | Q13·题面 |
| 97 | 097.jpg | Q13 | `stem-formula` | 245×38 | 2,084 | `d72cd11f03d2…` | Q13·题面 |
| 98 | 098.jpg | Q13 | `stem-formula` | 265×56 | 2,404 | `22d114c1366a…` | Q13·题面 |
| 99 | 099.jpg | Q13 | `stem-formula` | 252×52 | 2,174 | `ff7edf3e8b41…` | Q13·题面 |
| 100 | 100.jpg | Q13 | `stem-figure` | 274×174 | 7,016 | `f700619b7391…` | Q13·题面 |
| 101 | 101.jpg | Q13 | `option-formula` | 117×53 | 1,235 | `5208194ee998…` | Q13·选项A |
| 102 | 102.jpg | Q13 | `option-formula` | 235×78 | 2,277 | `21e7f82c8901…` | Q13·选项A |
| 103 | 103.jpg | Q13 | `option-formula` | 238×48 | 2,130 | `0ea3a04076b9…` | Q13·选项B |
| 104 | 104.jpg | Q13 | `option-formula` | 367×67 | 2,932 | `65b8ff6320e8…` | Q13·选项B |
| 105 | 105.jpg | Q13 | `option-formula` | 83×52 | 955 | `1acd99a36a4b…` | Q13·选项C |
| 106 | 106.jpg | Q13 | `option-formula` | 740×71 | 6,834 | `2d527609f8d5…` | Q13·选项C |
| 107 | 107.jpg | Q13 | `option-formula` | 71×51 | 866 | `0f28f7456996…` | Q13·选项D |
| 108 | 108.jpg | Q13 | `option-formula` | 153×45 | 1,447 | `3b6f128f2e7f…` | Q13·选项D |
| 109 | 109.jpg | Q13 | `option-formula` | 102×55 | 1,125 | `eb5c8bf4d545…` | Q13·选项D |
| 110 | 110.jpg | Q13 | `analysis-formula` | 116×44 | 999 | `4993873c0fb7…` | Q13·解析 |
| 111 | 111.jpg | Q13 | `analysis-formula` | 166×50 | 1,521 | `f0b9914ebae9…` | Q13·解析 |
| 112 | 112.jpg | Q13 | `analysis-formula` | 266×50 | 1,988 | `2f1428afe548…` | Q13·解析 |
| 113 | 113.jpg | Q13 | `analysis-formula` | 647×89 | 5,983 | `d0f5535ee897…` | Q13·解析 |
| 114 | 114.jpg | Q13 | `analysis-formula` | 189×45 | 1,512 | `e3419006a6a7…` | Q13·解析 |
| 115 | 115.jpg | Q13 | `analysis-formula` | 108×44 | 1,119 | `241f09157048…` | Q13·解析 |
| 116 | 116.jpg | Q13 | `analysis-formula` | 295×52 | 2,724 | `d60d0e105b22…` | Q13·解析 |
| 117 | 117.jpg | Q13 | `analysis-formula` | 292×52 | 2,101 | `9f2c4eb18246…` | Q13·解析 |
| 118 | 118.jpg | Q13 | `analysis-formula` | 816×45 | 5,682 | `1a7cc51f2f24…` | Q13·解析 |
| 119 | 119.jpg | Q13 | `analysis-formula` | 174×48 | 1,469 | `d7682bc270f4…` | Q13·解析 |
| 120 | 120.jpg | Q13 | `analysis-formula` | 762×49 | 5,683 | `c857b9b386ed…` | Q13·解析 |
| 121 | 121.jpg | Q13 | `analysis-formula` | 686×49 | 5,093 | `8232c6e174ec…` | Q13·解析 |
| 122 | 122.jpg | Q13 | `analysis-formula` | 119×51 | 1,320 | `c333b15e9d21…` | Q13·解析 |
| 123 | 123.jpg | Q13 | `analysis-formula` | 87×43 | 920 | `7bcd562f8061…` | Q13·解析 |
| 124 | 124.jpg | Q13 | `analysis-formula` | 489×95 | 4,532 | `c3b72bcaeb1d…` | Q13·解析 |
| 125 | 125.jpg | Q13 | `analysis-formula` | 117×50 | 1,291 | `f23c2bad3318…` | Q13·解析 |
| 126 | 126.jpg | Q13 | `analysis-formula` | 102×44 | 1,116 | `d4962d811b35…` | Q13·解析 |
| 127 | 127.jpg | Q13 | `analysis-formula` | 91×39 | 871 | `2c4f506c47ec…` | Q13·解析 |
| 128 | 128.jpg | Q13 | `analysis-formula` | 134×46 | 1,357 | `fded7dee69b3…` | Q13·解析 |
| 129 | 129.jpg | Q14 | `stem-formula` | 80×48 | 948 | `e3486ff1190b…` | Q14·题面 |
| 130 | 130.jpg | Q14 | `stem-formula` | 107×42 | 1,163 | `c6704e9aa265…` | Q14·题面 |
| 131 | 131.jpg | Q14 | `stem-formula` | 108×49 | 1,122 | `5304830bb446…` | Q14·题面 |
| 132 | 132.jpg | Q14 | `stem-formula` | 64×39 | 803 | `1b7508f90780…` | Q14·题面 |
| 133 | 133.jpg | Q14 | `stem-formula` | 43×48 | 594 | `0476640ddec2…` | Q14·题面 |
| 134 | 134.jpg | Q14 | `stem-formula` | 61×42 | 780 | `2b9dcae67cfc…` | Q14·题面 |
| 135 | 135.jpg | Q14 | `stem-formula` | 72×38 | 952 | `6b310ca277d6…` | Q14·题面 |
| 136 | 136.jpg | Q14 | `stem-formula` | 138×47 | 1,435 | `a1a6845e42ba…` | Q14·题面 |
| 137 | 137.jpg | Q14 | `stem-formula` | 440×49 | 3,532 | `d8c3b32fde3a…` | Q14·题面 |
| 138 | 138.jpg | Q14 | `stem-formula` | 58×56 | 733 | `942a19a8c35e…` | Q14·题面 |
| 139 | 139.jpg | Q14 | `stem-formula` | 405×60 | 2,856 | `0f6ed282b9a8…` | Q14·题面 |
| 140 | 140.jpg | Q14 | `stem-figure` | 576×233 | 16,034 | `8c920d08d637…` | Q14·题面 |
| 141 | 141.jpg | Q14 | `option-formula` | 109×63 | 1,142 | `9622ff94b277…` | Q14·选项A |
| 142 | 142.jpg | Q14 | `option-formula` | 336×51 | 2,948 | `e56964532a77…` | Q14·选项B |
| 143 | 143.jpg | Q14 | `option-formula` | 155×55 | 1,435 | `1c04da0d8287…` | Q14·选项B |
| 144 | 144.jpg | Q14 | `option-equation` | 758×60 | 5,481 | `472e2e631bb5…` | Q14·选项C |
| 145 | 145.jpg | Q14 | `option-equation` | 659×67 | 6,583 | `64f79e074f84…` | Q14·选项D |
| 146 | 146.jpg | Q14 | `analysis-formula` | 76×34 | 822 | `e9883f8c5624…` | Q14·解析 |
| 147 | 147.jpg | Q14 | `analysis-structure` | 156×105 | 1,259 | `21ee85759887…` | Q14·解析 |
| 148 | 148.jpg | Q14 | `analysis-formula` | 141×56 | 1,328 | `d67015af3d2e…` | Q14·解析 |
| 149 | 149.jpg | Q14 | `analysis-structure` | 193×93 | 1,520 | `c68b5519f3f5…` | Q14·解析 |
| 150 | 150.jpg | Q14 | `analysis-structure` | 211×117 | 2,027 | `83076406834b…` | Q14·解析 |
| 151 | 151.jpg | Q14 | `analysis-equation` | 329×68 | 2,447 | `5f625e6f217c…` | Q14·解析 |
| 152 | 152.jpg | Q14 | `analysis-structure` | 177×105 | 1,227 | `ad52b1f30fc8…` | Q14·解析 |
| 153 | 153.jpg | Q14 | `analysis-formula` | 145×48 | 1,051 | `c61652df9879…` | Q14·解析 |
| 154 | 154.jpg | Q14 | `analysis-formula` | 190×50 | 2,142 | `8ab42f9b27a9…` | Q14·解析 |
| 155 | 155.jpg | Q14 | `analysis-formula` | 216×53 | 1,856 | `e31409b56ada…` | Q14·解析 |
| 156 | 156.jpg | Q14 | `analysis-equation` | 889×73 | 7,380 | `8ef6734c503c…` | Q14·解析 |
| 157 | 157.jpg | Q14 | `analysis-formula` | 81×33 | 765 | `b26442ea120b…` | Q14·解析 |
| 158 | 158.jpg | Q14 | `analysis-formula` | 79×50 | 829 | `375ca9886e29…` | Q14·解析 |
| 159 | 159.jpg | Q14 | `analysis-formula` | 107×32 | 953 | `2a62d6e7f2a9…` | Q14·解析 |
| 160 | 160.jpg | Q14 | `analysis-formula` | 127×34 | 1,091 | `0bae6bf39bf3…` | Q14·解析 |
| 161 | 161.jpg | Q14 | `analysis-formula` | 120×41 | 1,070 | `f5cf147bfd91…` | Q14·解析 |
| 162 | 162.jpg | Q14 | `analysis-formula` | 86×41 | 821 | `682793516596…` | Q14·解析 |
| 163 | 163.jpg | Q14 | `analysis-formula` | 106×48 | 1,077 | `114e59642dd8…` | Q14·解析 |
| 164 | 164.jpg | Q14 | `analysis-formula` | 152×42 | 1,405 | `70ae04990562…` | Q14·解析 |
| 165 | 165.jpg | Q14 | `analysis-formula` | 601×44 | 4,219 | `24d0fa25377c…` | Q14·解析 |
| 166 | 166.jpg | Q15 | `stem-figure` | 432×173 | 11,632 | `ae8046d7b747…` | Q15·题面 |
| 167 | 167.jpg | Q15 | `stem-figure` | 613×177 | 10,583 | `31f1564a5827…` | Q15·题面 |
| 168 | 168.jpg | Q16 | `stem-formula` | 247×63 | 2,397 | `326d02305f0d…` | Q16·题面 |
| 169 | 169.jpg | Q16 | `stem-figure` | 576×112 | 9,698 | `f21ae323c11c…` | Q16·题面 |
| 170 | 170.jpg | Q16 | `stem-formula` | 514×74 | 4,221 | `4f05b2cea8b9…` | Q16·题面 |
| 171 | 171.jpg | Q16 | `stem-formula` | 78×64 | 871 | `fbf5e64cee1e…` | Q16·小问（1）题面 |
| 172 | 172.jpg | Q16 | `stem-formula` | 78×64 | 871 | `fbf5e64cee1e…` | Q16·小问（3）题面 |
| 173 | 173.jpg | Q16 | `stem-formula` | 72×56 | 786 | `9777a39c515d…` | Q16·小问（3）题面 |
| 174 | 174.jpg | Q16 | `stem-formula` | 206×48 | 2,025 | `d97e28a703fd…` | Q16·小问（4）题面 |
| 175 | 175.jpg | Q16 | `stem-formula` | 144×51 | 1,431 | `e710ce0e8afa…` | Q16·小问（6）题面 |
| 176 | 176.jpg | Q16 | `stem-formula` | 49×43 | 686 | `b5c04e8721a1…` | Q16·小问（6）题面 |
| 177 | 177.jpg | Q16 | `stem-formula` | 46×41 | 648 | `3ea0b71597ae…` | Q16·小问（6）题面 |
| 178 | 178.jpg | Q16 | `stem-formula` | 49×44 | 681 | `f781d389abb7…` | Q16·小问（6）题面 |
| 179 | 179.jpg | Q16 | `stem-formula` | 46×41 | 648 | `3ea0b71597ae…` | Q16·小问（6）题面 |
| 180 | 180.jpg | Q16 | `stem-formula` | 43×39 | 648 | `7e972aa39bcf…` | Q16·小问（6）题面 |
| 181 | 181.jpg | Q16 | `stem-formula` | 150×37 | 1,239 | `290ebf1863dc…` | Q16·小问（6）题面 |
| 182 | 182.jpg | Q16 | `answer-orbital` | 97×141 | 1,350 | `38ef50e68864…` | Q16·小问（1）答案 |
| 183 | 183.jpg | Q16 | `answer-formula` | 755×43 | 5,671 | `7b03e3473d87…` | Q16·小问（4）答案 |
| 184 | 184.jpg | Q16 | `answer-formula` | 241×44 | 2,148 | `efbf34b80708…` | Q16·小问（6）答案 |
| 185 | 185.jpg | Q16 | `analysis-formula` | 55×34 | 539 | `b07c9026d35f…` | Q16·小问（1）解析 |
| 186 | 186.jpg | Q16 | `analysis-formula` | 72×47 | 677 | `13686a343691…` | Q16·小问（1）解析 |
| 187 | 187.jpg | Q16 | `analysis-orbital` | 65×113 | 912 | `d70fe30d6851…` | Q16·小问（1）解析 |
| 188 | 188.jpg | Q16 | `analysis-formula` | 63×49 | 694 | `9d5520f65b9a…` | Q16·小问（3）解析 |
| 189 | 189.jpg | Q16 | `analysis-formula` | 61×50 | 687 | `d9ce883c724e…` | Q16·小问（3）解析 |
| 190 | 190.jpg | Q16 | `analysis-formula` | 67×43 | 736 | `bb68053f5790…` | Q16·小问（3）解析 |
| 191 | 191.jpg | Q16 | `analysis-formula` | 57×34 | 650 | `3d26041b06e7…` | Q16·小问（3）解析 |
| 192 | 192.jpg | Q16 | `analysis-formula` | 60×49 | 717 | `5d4e161d573b…` | Q16·小问（4）解析 |
| 193 | 193.jpg | Q16 | `analysis-formula` | 68×56 | 716 | `22561e100a73…` | Q16·小问（4）解析 |
| 194 | 194.jpg | Q16 | `analysis-formula` | 81×46 | 864 | `079c68632282…` | Q16·小问（4）解析 |
| 195 | 195.jpg | Q16 | `analysis-formula` | 155×42 | 1,322 | `c023a98a307e…` | Q16·小问（6）解析 |
| 196 | 196.jpg | Q17 | `stem-formula` | 116×60 | 1,242 | `f4882aafd1c3…` | Q17·题面 |
| 197 | 197.jpg | Q17 | `stem-formula` | 83×60 | 965 | `9cedcab22d2c…` | Q17·题面 |
| 198 | 198.jpg | Q17 | `stem-formula` | 570×64 | 4,809 | `7660e70c251d…` | Q17·题面 |
| 199 | 199.jpg | Q17 | `stem-formula` | 554×64 | 4,530 | `a571dc059fab…` | Q17·题面 |
| 200 | 200.jpg | Q17 | `stem-formula` | 83×60 | 965 | `9cedcab22d2c…` | Q17·小问（1）题面 |
| 201 | 201.jpg | Q17 | `stem-formula` | 164×65 | 1,609 | `f044b88fc59f…` | Q17·小问（2）题面 |
| 202 | 202.jpg | Q17 | `stem-formula` | 174×81 | 2,130 | `e1e26c786976…` | Q17·小问（2）题面 |
| 203 | 203.jpg | Q17 | `stem-formula` | 65×59 | 840 | `8ecf0339d26e…` | Q17·小问（2）题面 |
| 204 | 204.jpg | Q17 | `stem-formula` | 67×51 | 890 | `5f8dacab32be…` | Q17·小问（2）题面 |
| 205 | 205.jpg | Q17 | `stem-figure` | 599×263 | 16,071 | `1c3789e5abe6…` | Q17·小问（2）题面 |
| 206 | 206.jpg | Q17 | `stem-formula` | 498×52 | 4,345 | `a5b6c4071aa3…` | Q17·小问（2）题面 |
| 207 | 207.jpg | Q17 | `stem-formula` | 72×51 | 799 | `c156e4c5431a…` | Q17·小问（2）题面 |
| 208 | 208.jpg | Q17 | `stem-formula` | 60×44 | 673 | `9bcccfe8d8d6…` | Q17·小问（2）题面 |
| 209 | 209.jpg | Q17 | `stem-formula` | 71×36 | 867 | `d2d2e412f9ed…` | Q17·小问（2）题面 |
| 210 | 210.jpg | Q17 | `stem-formula` | 45×47 | 621 | `d4ad2ad1143a…` | Q17·小问（2）题面 |
| 211 | 211.jpg | Q17 | `stem-formula` | 28×78 | 614 | `f882657b7268…` | Q17·小问（2）题面 |
| 212 | 212.jpg | Q17 | `stem-formula` | 71×36 | 867 | `d2d2e412f9ed…` | Q17·小问（2）题面 |
| 213 | 213.jpg | Q17 | `stem-formula` | 45×47 | 621 | `d4ad2ad1143a…` | Q17·小问（2）题面 |
| 214 | 214.jpg | Q17 | `stem-formula` | 94×42 | 962 | `e22ca06a8b2e…` | Q17·小问（3）题面 |
| 215 | 215.jpg | Q17 | `stem-formula` | 44×35 | 592 | `e2f3b81715ca…` | Q17·小问（3）题面 |
| 216 | 216.jpg | Q17 | `stem-formula` | 72×55 | 806 | `594616824579…` | Q17·小问（3）题面 |
| 217 | 217.jpg | Q17 | `stem-formula` | 94×42 | 954 | `a7c537d28c4b…` | Q17·小问（3）题面 |
| 218 | 218.jpg | Q17 | `stem-formula` | 50×52 | 726 | `2f2eefa83505…` | Q17·小问（3）题面 |
| 219 | 219.jpg | Q17 | `stem-formula` | 99×37 | 1,049 | `136e6aa33fa0…` | Q17·小问（3）题面 |
| 220 | 220.jpg | Q17 | `answer-formula` | 446×41 | 3,220 | `664ec173d156…` | Q17·小问（1）答案 |
| 221 | 221.jpg | Q17 | `answer-formula` | 66×50 | 727 | `a86e63d524da…` | Q17·小问（2）答案 |
| 222 | 222.jpg | Q17 | `answer-formula` | 66×46 | 669 | `d9f2b5700d77…` | Q17·小问（2）答案 |
| 223 | 223.jpg | Q17 | `answer-formula` | 66×46 | 669 | `d9f2b5700d77…` | Q17·小问（2）答案 |
| 224 | 224.jpg | Q17 | `answer-formula` | 65×41 | 772 | `b737559f22cc…` | Q17·小问（3）答案 |
| 225 | 225.jpg | Q17 | `answer-formula` | 90×56 | 894 | `843a5c9096e9…` | Q17·小问（3）答案 |
| 226 | 226.jpg | Q17 | `answer-formula` | 481×45 | 3,506 | `6962b3ccdad3…` | Q17·小问（3）答案 |
| 227 | 227.jpg | Q17 | `answer-formula` | 146×90 | 1,690 | `af29047e4e5a…` | Q17·小问（3）答案 |
| 228 | 228.jpg | Q17 | `analysis-formula` | 446×41 | 3,220 | `664ec173d156…` | Q17·小问（1）解析 |
| 229 | 229.jpg | Q17 | `analysis-formula` | 77×56 | 787 | `a700c4bf1925…` | Q17·小问（1）解析 |
| 230 | 230.jpg | Q17 | `analysis-formula` | 84×54 | 907 | `f17c02f81f36…` | Q17·小问（1）解析 |
| 231 | 231.jpg | Q17 | `analysis-formula` | 444×70 | 3,121 | `8f8c46083d64…` | Q17·小问（1）解析 |
| 232 | 232.jpg | Q17 | `analysis-formula` | 452×52 | 3,626 | `3f75aad09349…` | Q17·小问（2）解析 |
| 233 | 233.jpg | Q17 | `analysis-formula` | 293×65 | 2,611 | `7952aee0c04f…` | Q17·小问（2）解析 |
| 234 | 234.jpg | Q17 | `analysis-formula` | 285×53 | 2,112 | `b0a42ff13cfb…` | Q17·小问（2）解析 |
| 235 | 235.jpg | Q17 | `analysis-formula` | 277×57 | 2,282 | `fb49d771907a…` | Q17·小问（2）解析 |
| 236 | 236.jpg | Q17 | `analysis-formula` | 193×53 | 1,518 | `7fd1a189e21c…` | Q17·小问（2）解析 |
| 237 | 237.jpg | Q17 | `analysis-formula` | 97×48 | 1,016 | `ef43f171632e…` | Q17·小问（2）解析 |
| 238 | 238.jpg | Q17 | `analysis-formula` | 385×68 | 3,217 | `d3e7c010a740…` | Q17·小问（2）解析 |
| 239 | 239.jpg | Q17 | `analysis-formula` | 157×45 | 1,296 | `ca93546ca820…` | Q17·小问（2）解析 |
| 240 | 240.jpg | Q17 | `analysis-formula` | 160×45 | 1,294 | `9e19969382c5…` | Q17·小问（2）解析 |
| 241 | 241.jpg | Q17 | `analysis-formula` | 68×42 | 761 | `d2b228463e7e…` | Q17·小问（3）解析 |
| 242 | 242.jpg | Q17 | `analysis-formula` | 68×42 | 761 | `d2b228463e7e…` | Q17·小问（3）解析 |
| 243 | 243.jpg | Q17 | `analysis-formula` | 128×53 | 1,072 | `6d80253f3d0d…` | Q17·小问（3）解析 |
| 244 | 244.jpg | Q17 | `analysis-formula` | 51×30 | 679 | `3e2e50c65770…` | Q17·小问（3）解析 |
| 245 | 245.jpg | Q17 | `analysis-formula` | 56×38 | 690 | `e071a1885977…` | Q17·小问（3）解析 |
| 246 | 246.jpg | Q17 | `analysis-formula` | 472×52 | 3,521 | `b72ac601a9d3…` | Q17·小问（3）解析 |
| 247 | 247.jpg | Q17 | `analysis-formula` | 60×47 | 618 | `f7a4dfc970e9…` | Q17·小问（3）解析 |
| 248 | 248.jpg | Q17 | `analysis-formula` | 123×65 | 1,358 | `024cbe7c8a4f…` | Q17·小问（3）解析 |
| 249 | 249.jpg | Q17 | `analysis-formula` | 60×47 | 618 | `f7a4dfc970e9…` | Q17·小问（3）解析 |
| 250 | 250.jpg | Q18 | `stem-formula` | 62×50 | 744 | `8efbac4fe0af…` | Q18·题面 |
| 251 | 251.jpg | Q18 | `stem-formula` | 68×51 | 798 | `4e09d11a1bf4…` | Q18·题面 |
| 252 | 252.jpg | Q18 | `stem-formula` | 84×49 | 1,003 | `f23e7ea53daa…` | Q18·题面 |
| 253 | 253.jpg | Q18 | `stem-formula` | 181×72 | 1,797 | `80c103fe9b94…` | Q18·题面 |
| 254 | 254.jpg | Q18 | `stem-formula` | 161×68 | 1,745 | `9e5a6964b85e…` | Q18·题面 |
| 255 | 255.jpg | Q18 | `stem-formula` | 177×53 | 1,766 | `32d5609962d5…` | Q18·题面 |
| 256 | 256.jpg | Q18 | `stem-formula` | 183×65 | 1,807 | `0ce25fa4f79c…` | Q18·题面 |
| 257 | 257.jpg | Q18 | `stem-formula` | 177×56 | 1,461 | `8a5fa5682cce…` | Q18·小问（1）题面 |
| 258 | 258.jpg | Q18 | `stem-formula` | 101×52 | 1,058 | `a8f6c1209ec1…` | Q18·小问（1）题面 |
| 259 | 259.jpg | Q18 | `stem-figure` | 82×134 | 986 | `dc56c14834a2…` | Q18·小问（1）题面 |
| 260 | 260.jpg | Q18 | `stem-figure` | 66×164 | 1,126 | `6f92fb16d163…` | Q18·小问（1）题面 |
| 261 | 261.jpg | Q18 | `stem-figure` | 42×150 | 577 | `13b69e302f47…` | Q18·小问（1）题面 |
| 262 | 262.jpg | Q18 | `stem-figure` | 60×138 | 689 | `040e5f56d123…` | Q18·小问（1）题面 |
| 263 | 263.jpg | Q18 | `stem-figure` | 665×223 | 16,423 | `c6a67fa295aa…` | Q18·小问（1）题面 |
| 264 | 264.jpg | Q18 | `stem-formula` | 194×63 | 1,855 | `a1d31c43f749…` | Q18·小问（2）题面 |
| 265 | 265.jpg | Q18 | `stem-formula` | 75×43 | 786 | `8501f3e78b92…` | Q18·小问（2）题面 |
| 266 | 266.jpg | Q18 | `stem-formula` | 90×44 | 963 | `4ef33640ddc0…` | Q18·小问（2）题面 |
| 267 | 267.jpg | Q18 | `stem-formula` | 189×74 | 1,825 | `b3ef7cf77255…` | Q18·小问（2）题面 |
| 268 | 268.jpg | Q18 | `stem-formula` | 81×47 | 908 | `8d6ed3f6806f…` | Q18·小问（2）题面 |
| 269 | 269.jpg | Q18 | `stem-formula` | 76×44 | 803 | `77e2895ceb15…` | Q18·小问（2）题面 |
| 270 | 270.jpg | Q18 | `stem-formula` | 622×55 | 4,971 | `e5c19238f784…` | Q18·小问（3）题面 |
| 271 | 271.jpg | Q18 | `stem-formula` | 79×55 | 725 | `079cea5e83e7…` | Q18·小问（3）题面 |
| 272 | 272.jpg | Q18 | `stem-formula` | 82×70 | 802 | `cabd265d7813…` | Q18·小问（3）题面 |
| 273 | 273.jpg | Q18 | `stem-formula` | 86×48 | 878 | `abe13f42dbf4…` | Q18·小问（3）题面 |
| 274 | 274.jpg | Q18 | `stem-figure` | 393×149 | 7,058 | `6b2511dae82a…` | Q18·小问（3）题面 |
| 275 | 275.jpg | Q18 | `answer-formula` | 82×70 | 822 | `954e69a401bd…` | Q18·小问（2）答案 |
| 276 | 276.jpg | Q18 | `answer-formula` | 58×52 | 649 | `541112d1d2eb…` | Q18·小问（2）答案 |
| 277 | 277.jpg | Q18 | `answer-formula` | 575×58 | 4,023 | `c2fc5f17bc27…` | Q18·小问（2）答案 |
| 278 | 278.jpg | Q18 | `answer-formula` | 84×52 | 850 | `4b4f119905bc…` | Q18·小问（2）答案 |
| 279 | 279.jpg | Q18 | `answer-formula` | 64×54 | 676 | `3f5e0f2b23b6…` | Q18·小问（2）答案 |
| 280 | 280.jpg | Q18 | `answer-formula` | 692×60 | 4,818 | `112b86997810…` | Q18·小问（2）答案 |
| 281 | 281.jpg | Q18 | `answer-formula` | 413×74 | 3,253 | `8ee9a45e3be7…` | Q18·小问（2）答案 |
| 282 | 282.jpg | Q18 | `answer-formula` | 84×60 | 751 | `b82e1872b7d1…` | Q18·小问（3）答案 |
| 283 | 283.jpg | Q18 | `answer-formula` | 82×64 | 770 | `0e7f14b6e772…` | Q18·小问（3）答案 |
| 284 | 284.jpg | Q18 | `answer-formula` | 80×65 | 766 | `04aeffd94289…` | Q18·小问（3）答案 |
| 285 | 285.jpg | Q18 | `answer-formula` | 184×65 | 1,639 | `e8b7233ec378…` | Q18·小问（3）答案 |
| 286 | 286.jpg | Q18 | `answer-formula` | 80×65 | 766 | `04aeffd94289…` | Q18·小问（3）答案 |
| 287 | 287.jpg | Q18 | `answer-formula` | 141×58 | 1,301 | `12428ab119e6…` | Q18·小问（3）答案 |
| 288 | 288.jpg | Q18 | `answer-formula` | 179×70 | 1,632 | `3fb2ac876a02…` | Q18·小问（3）答案 |
| 289 | 289.jpg | Q18 | `answer-formula` | 170×63 | 1,544 | `ba9bee9de40b…` | Q18·小问（3）答案 |
| 290 | 290.jpg | Q18 | `answer-formula` | 191×54 | 1,662 | `620889b95b02…` | Q18·小问（3）答案 |
| 291 | 291.jpg | Q18 | `answer-formula` | 199×76 | 1,838 | `2d8ce07e1ea8…` | Q18·小问（3）答案 |
| 292 | 292.gif | Q18 | `answer-formula` | 375×28 | 3,849 | `5ab00835ca11…` | Q18·小问（4）答案 |
| 293 | 293.jpg | Q18 | `answer-formula` | 710×72 | 6,350 | `76cc07d1265d…` | Q18·小问（4）答案 |
| 294 | 294.jpg | Q18 | `analysis-formula` | 189×62 | 2,113 | `449eb7d02747…` | Q18·小问（2）解析 |
| 295 | 295.jpg | Q18 | `analysis-formula` | 76×53 | 884 | `cae2de0c2989…` | Q18·小问（2）解析 |
| 296 | 296.jpg | Q18 | `analysis-formula` | 186×55 | 1,682 | `ea1763b6e3b8…` | Q18·小问（2）解析 |
| 297 | 297.jpg | Q18 | `analysis-formula` | 74×52 | 829 | `feb61b319f99…` | Q18·小问（2）解析 |
| 298 | 298.jpg | Q18 | `analysis-formula` | 510×46 | 3,550 | `6ee7a877fe8b…` | Q18·小问（2）解析 |
| 299 | 299.jpg | Q18 | `analysis-formula` | 75×43 | 816 | `249ddf3b445d…` | Q18·小问（2）解析 |
| 300 | 300.jpg | Q18 | `analysis-formula` | 66×63 | 761 | `4e9b23f99513…` | Q18·小问（2）解析 |
| 301 | 301.jpg | Q18 | `analysis-formula` | 91×52 | 985 | `ff71cf254ef8…` | Q18·小问（2）解析 |
| 302 | 302.jpg | Q18 | `analysis-formula` | 91×52 | 985 | `ff71cf254ef8…` | Q18·小问（2）解析 |
| 303 | 303.jpg | Q18 | `analysis-formula` | 66×63 | 761 | `4e9b23f99513…` | Q18·小问（2）解析 |
| 304 | 304.jpg | Q18 | `analysis-formula` | 604×73 | 4,762 | `aa8545bfdb09…` | Q18·小问（2）解析 |
| 305 | 305.jpg | Q18 | `analysis-formula` | 91×52 | 985 | `ff71cf254ef8…` | Q18·小问（2）解析 |
| 306 | 306.jpg | Q18 | `analysis-formula` | 66×63 | 763 | `8034ca844d99…` | Q18·小问（2）解析 |
| 307 | 307.jpg | Q18 | `analysis-formula` | 74×52 | 830 | `be8627377617…` | Q18·小问（2）解析 |
| 308 | 308.jpg | Q18 | `analysis-formula` | 66×63 | 761 | `4e9b23f99513…` | Q18·小问（2）解析 |
| 309 | 309.jpg | Q18 | `analysis-formula` | 91×52 | 985 | `ff71cf254ef8…` | Q18·小问（2）解析 |
| 310 | 310.jpg | Q18 | `analysis-formula` | 184×66 | 1,684 | `ac8440c9c050…` | Q18·小问（2）解析 |
| 311 | 311.jpg | Q18 | `analysis-formula` | 184×66 | 1,684 | `bac5ace232a6…` | Q18·小问（2）解析 |
| 312 | 312.jpg | Q18 | `analysis-formula` | 74×52 | 829 | `feb61b319f99…` | Q18·小问（2）解析 |
| 313 | 313.jpg | Q18 | `analysis-formula` | 74×52 | 829 | `feb61b319f99…` | Q18·小问（2）解析 |
| 314 | 314.jpg | Q18 | `analysis-formula` | 689×68 | 4,951 | `27c45fd63468…` | Q18·小问（2）解析 |
| 315 | 315.jpg | Q18 | `analysis-formula` | 494×92 | 4,381 | `627a2fbe0104…` | Q18·小问（2）解析 |
| 316 | 316.jpg | Q18 | `analysis-formula` | 789×63 | 5,780 | `e6f286a988f2…` | Q18·小问（4）解析 |
| 317 | 317.jpg | Q18 | `analysis-formula` | 461×44 | 4,349 | `4e51a0a60ac5…` | Q18·小问（4）解析 |
| 318 | 318.jpg | Q19 | `stem-route-map` | 576×268 | 10,458 | `b84462d63a11…` | Q19·题面 |
| 319 | 319.jpg | Q19 | `subquestion-example` | 421×123 | 3,131 | `c3fd6befa81b…` | Q19·小问（5）题面 |
| 320 | 320.jpg | Q19 | `subquestion-structure` | 198×163 | 2,103 | `e892ea6e817f…` | Q19·小问（5）题面 |
| 321 | 321.gif | Q19 | `subquestion-formula` | 152×48 | 1,116 | `8a5b9c0ced90…` | Q19·小问（6）题面 |
| 322 | 322.jpg | Q19 | `answer-equation` | 960×224 | 7,141 | `1d86c66ef417…` | Q19·小问（4）答案 |
| 323 | 323.jpg | Q19 | `answer-structure` | 264×168 | 1,525 | `8f587431a71b…` | Q19·小问（6）答案 |
| 324 | 324.jpg | Q19 | `analysis-structure` | 262×206 | 2,470 | `6d81f202d188…` | Q19·小问（5）解析 |
| 325 | 325.jpg | Q19 | `analysis-pathway` | 664×270 | 6,552 | `2598edf87c47…` | Q19·小问（6）解析 |

## 六、源缺陷清单（93 条 = 卷级 1 + 题目级 92；原样保留只登记，不回填源）

### 卷级（1 条）

- **HB016-D0** · `meta-inconsistent` · [md front-matter / 说明行] 源 MD 头部 `images: 325`，而正文首行说明写「配图：0」（L21）；与实际 325 个图引用 / 325 张图不一致，属源元信息缺陷。本小样只登记，不改源。

### 题目级（92 条）

**Q1（3 条）**

- **Q1-D1** · `placeholder-noise` · [stem/options] 选项不是文本，原 Markdown 只有占位「AA BB CC DD」，真实选项表在 001.jpg（已按图显示，未把占位当选项文本）。
- **Q1-D2** · `ocr-glue` · [analysis D] D 项「反应方程式为![图](002.jpg)个，硫磺被还原」中，图后紧跟的「个，」为图占位与正文粘连的噪声；按「保留源文」原样保留，未删改。
- **Q1-D3** · `boundary-glue` · [question boundary] 题号/答案/解析标记与相邻题文粘连（「1题型…分值: 3分劳动人民…」「…正确故选C 2题型…」），已按切分正则剥离标记，题块纯净。

**Q2（3 条）**

- **Q2-D1** · `boundary-glue` · [题号边界] 「2题型：单选题|分值: 3分」紧贴 Q1 解析末「…正确故选C 」之后，且标记后紧接题干「2024年5月8日…」（L33）；已按切分正则剥离题号标记，未改文字。
- **Q2-D2** · `marker-glue` · [答案/解析标记] 「…的是（ ）A发蓝处理…D喷涂油漆正确答案D解析本题结合时事…」中「正确答案」「D」「解析」与选项 D、解析正文连续无分隔（L33）；解析末「…错误故选D」后又紧贴下一题标记；已按标记剥离。
- **Q2-D3** · `inline-options` · [选项区] 选项 A–D 同行内联：「…（ ）A发蓝处理 B阳极氧化 C表面渗镀 D喷涂油漆」——选项号只有单字母（无「A.」「A、」），选项间仅以空格分隔（L33）；按行内选项拆四项，文字逐字保留。

**Q3（3 条）**

- **Q3-D1** · `boundary-glue` · [题号边界] 「3题型：单选题|分值: 3分」紧贴 Q2 解析末「…错误故选D 」之后，标记后紧接「关于物质的分离、提纯…」（L37）；已剥离题号标记，未改文字。
- **Q3-D2** · `marker-glue` · [答案/解析标记] 「…D重结晶法提纯含有少量食盐和泥沙的苯甲酸正确答案B解析本题考查了物质分离提纯的方法…」中「正确答案」「B」「解析」与选项 D、解析正文连续无分隔（L37）；已按标记剥离。
- **Q3-D3** · `inline-options` · [选项区] 选项 A–D 同行内联且含图：A「蒸馏法分离![005]和![006]」、B「过滤法分离苯酚和![007]溶液」、C/D 纯文字，选项间仅以空格分隔、选项号只有单字母（L37）；按行内图文选项拆四项。

**Q4（3 条）**

- **Q4-D1** · `boundary-glue` · [题号边界] 「4题型：单选题|分值: 3分」紧贴 Q3 解析末「…正确故选B 」之后，标记后紧接「化学用语可以表达化学过程…」（L41）；已剥离题号标记，未改文字。
- **Q4-D2** · `marker-glue` · [答案/解析标记] 「…D制备芳纶纤维凯芙拉：![014]![015]正确答案B解析本题考查了化学用语的使用…」中「正确答案」「B」「解析」紧贴选项 D 末图与解析正文（L41）；已按标记剥离。
- **Q4-D3** · `inline-options` · [选项区] 选项 A–D 同行内联且每项含图：A 含 008/009、B 含 010/011、C 含 012/013、D 含 014/015，选项间仅以空格分隔（L41）；按行内图文选项拆四项。

**Q5（3 条）**

- **Q5-D1** · `boundary-glue` · [题号边界] 「5题型：单选题|分值: 3分」紧贴 Q4 解析末「…正确故选B 」之后，标记后紧接「基本概念和理论是化学思维的基石…」（L45）；已剥离题号标记，未改文字。
- **Q5-D2** · `marker-glue` · [答案/解析标记] 「…D![020]杂化轨道由1个s轨道和3个p轨道混杂而成正确答案A解析本题考查了元素、原子和分子的相关理论…」中「正确答案」「A」「解析」连续无分隔（L45）；已按标记剥离。
- **Q5-D3** · `inline-options` · [选项区] 选项 A–D 同行内联且含图：A 以图 ![018] 开头含 ![019]、D 含 ![020]，B/C 为纯文字，选项间仅以空格分隔（L45）；按行内图文选项拆四项。

**Q6（5 条）**

- **Q6-D1** · `boundary-glue` · [题号边界] 「6题型：单选题|分值: 3分」紧贴 Q5 解析末「…正确故选A 」之后，标记后紧接「鹰爪甲素（如图）…」（L49）；已剥离题号标记，未改文字。
- **Q6-D2** · `marker-glue` · [答案/解析标记] 「…D红外光谱中出现了![024]以上的吸收峰正确答案B解析本题考查了陌生有机化合物的结构和性质…」中「正确答案」「B」「解析」连续无分隔（L49）；已按标记剥离。
- **Q6-D3** · `inline-options` · [选项区] 选项 A–D 同行内联且含图：B 含 ![023]、D 含 ![024]，选项间仅以空格分隔（L49）；按行内图文选项拆四项。
- **Q6-D4** · `figure-position` · [题干/解析配图位置] 题干「…下列说法错误的是（ ）」后紧跟图 ![022]（鹰爪甲素结构式）且与选项 A 无分隔；解析 A 段末「…正确」后又紧跟图 ![025]（手性碳标注图）并带行尾空格（L49–L50）；按源顺序保留。
- **Q6-D5** · `suspect-ocr-residue` · [解析 C] 解析 C「…与鹰爪甲素中氢原子数不等额」中「不等额」疑为「不相等」或「不等」之误（L52）；源文如此，原样保留，待人工复核。

**Q7（3 条）**

- **Q7-D1** · `boundary-glue` · [题号边界] 「7题型：单选题|分值: 3分」紧贴 Q6 解析末「…正确故选B 」之后，标记后紧接「过量![031]与以下![032]的溶液反应…」（L53）；已剥离题号标记，未改文字。
- **Q7-D2** · `marker-glue` · [答案/解析标记] 「…AA BB CCDD正确答案A解析本题考查了化学方程式书写…」中「正确答案」「A」「解析」紧贴选项占位噪声与解析正文（L53）；已按标记剥离。
- **Q7-D3** · `placeholder-noise` · [选项区] 选项不是文本：源文在题干图 ![033] 之后只有「AA BB CC DD」占位（L53），真实选项表在 033.jpg 中；本小样按图显示选项表，不把「AA BB CC DD」当选项文本。

**Q8（4 条）**

- **Q8-D1** · `boundary-glue` · [题号边界] 「8题型：单选题|分值: 3分」紧贴 Q7 解析末「…正确故选A 」之后，标记后紧接「结构决定性质，性质决定用途…」（L57）；已剥离题号标记，未改文字。
- **Q8-D2** · `marker-glue` · [答案/解析标记] 「…DD正确答案B解析本题考查了化学物质结构与性质的对应关系…」中「正确答案」「B」「解析」紧贴选项占位噪声与解析正文（L57）；已按标记剥离。
- **Q8-D3** · `placeholder-noise` · [选项区] 选项不是文本：源文在题干图 ![046] 之后只有「AA BB CC DD」占位（L57），真实选项表在 046.jpg 中；本小样按图显示选项表，不把「AA BB CC DD」当选项文本。
- **Q8-D4** · `suspect-ocr-residue` · [解析 D] 解析 D「…在石墨的二维结构平面内，第个碳原子以C-C键与相邻的3个碳原子结合」中「第个碳原子」疑脱「一」字（L60）；源文如此，原样保留，待人工复核。

**Q9（5 条）**

- **Q9-D1** · `boundary-glue` · [题号边界] 「9题型：单选题|分值: 3分」紧贴 Q8 解析末「…正确故选B 」之后，标记后紧接「主族元素W、X、Y、Z原子序数依次增大…」（L61）；已剥离题号标记，未改文字。
- **Q9-D2** · `marker-glue` · [答案/解析标记] 「…D氧化物溶于水所得溶液的![054]正确答案D解析本题考查了元素推断…」中「正确答案」「D」「解析」紧贴选项 D 末图与解析正文（L61）；已按标记剥离。
- **Q9-D3** · `inline-options` · [选项区] 选项 A–D 同行内联且每项末尾含图：A 含 ![051]、B 含 ![052]、C 含 ![053]、D 含 ![054]，选项间仅以空格分隔（L61）；按行内图文选项拆四项。
- **Q9-D4** · `paragraph-merged` · [解析首段] 解析首段「本题考查了元素推断，及相应化合物的性质主族元素W、X、Y、Z…」中「性质」后缺标点，总评句与元素推断过程连排（L61）；原样保留。
- **Q9-D5** · `suspect-ocr-residue` · [解析 A–D] 解析中「所以Y是S，X是0」「4个0一共呈-8价」「H、0基态原子未成对电子数」「0元素」以数字 0 代 O，且 A 项「S元素颠覆性更强」疑为 OCR 残句（L61–L64）；源文如此，原样保留，待人工复核。

**Q10（4 条）**

- **Q10-D1** · `boundary-glue` · [题号边界] 「10题型：单选题|分值: 3分」紧贴 Q9 解析末「…正确故选D 」之后，标记后紧接「碱金属的液氨溶液…」（L65）；已剥离题号标记，未改文字。
- **Q10-D2** · `marker-glue` · [答案/解析标记] 「…D双口烧瓶中发生的变化是![059]正确答案C解析本题考查了实验装置设计及制备过程分析…」中「正确答案」「C」「解析」紧贴选项 D 末图与解析正文（L65）；已按标记剥离。
- **Q10-D3** · `sentence-punctuation-missing` · [题干] 题干「…锂与液氨反应的装置如图（夹持装置略）下列说法错误的是（ ）」中「（夹持装置略）」后缺标点（L65）；原样保留。
- **Q10-D4** · `inline-options` · [选项区] 选项 A–D 同行内联且含图：A 含 ![057]、C 含 ![058]、D 含 ![059]，选项间仅以空格分隔（L65）；按行内图文选项拆四项。

**Q11（4 条）**

- **Q11-D1** · `boundary-glue` · [题号边界] 「11题型：单选题|分值: 3分」紧贴 Q10 解析末「…正确故选C 」之后，标记后紧接「黄金按质量分数分级…」（L69）；已剥离题号标记，未改文字。
- **Q11-D2** · `marker-glue` · [答案/解析标记] 「…与![069]原子个数比依次为1：1、1：3、3：1正确答案C解析本题考查了晶胞结构及原子数目的计算方法…」中「正确答案」「C」「解析」连续无分隔（L69）；已按标记剥离。
- **Q11-D3** · `inline-options` · [选项区] 选项 A–D 同行内联且含图：A 含 ![065]、B 含 ![066]、C 含 ![067]、D 含 ![068] 与 ![069]，选项间仅以空格分隔（L69）；按行内图文选项拆四项。
- **Q11-D4** · `mixed-roman-latin` · [选项与解析] 选项与解析以罗马数字Ⅰ/Ⅱ/Ⅲ和拉丁字母 I 混排（如「AI为」「BⅡ中」「CI中」「DI、Ⅱ、Ⅲ中」），且选项号与内容首字母 I 直接相连（L69–L72）；源文如此，原样保留。

**Q12（4 条）**

- **Q12-D1** · `boundary-glue` · [题号边界] 「12题型：单选题|分值: 3分」紧贴 Q11 解析末「…正确故选C 」之后，标记后紧接「![078]在超高压下转化为…」（L73）；已剥离题号标记，未改文字。
- **Q12-D2** · `marker-glue` · [答案/解析标记] 「…D常压低温下![085]能稳定存在正确答案D解析本题给出了特定反应…」中「正确答案」「D」「解析」连续无分隔（L73）；已按标记剥离。
- **Q12-D3** · `inline-options` · [选项区] 选项 A–D 同行内联且含图：A 含 ![081]、B 含 ![082]、C 含 ![083] 与 ![084]、D 含 ![085]；A 选项文字中「O8」为纯文本（L73）；按行内图文选项拆四项。
- **Q12-D4** · `suspect-ocr-residue` · [解析 A/B] 解析 A「![086]和0g是0元素形成的不同单质」、B「0g分子为平行六面体…0中存在两种氧氧键」以数字 0 代 O，且「O8」「0g」等纯文本与公式图混排（L74–L75）；源文如此，原样保留，待人工复核。

**Q13（6 条）**

- **Q13-D1** · `boundary-glue` · [题号边界] 「13题型：单选题|分值: 3分」紧贴 Q12 解析末句「…错误故选D 」之后（L77），「14题型：单选题|分值: 3分」紧贴 Q13 解析末「…正确故选C 」之后（L81）；已按切分正则剥离题号标记，未改文字。
- **Q13-D2** · `marker-glue` · [答案/解析标记] 「正确答案C解析本题考查了…」中「正确答案」「C」「解析」与解析首字连续无分隔（L77）；已按标记剥离，答案字母取源「正确答案」字段。
- **Q13-D3** · `inline-options` · [选项区] A–D 选项为行内图文混排：选项号只有单个字母（无「A.」「A、」标点），选项之间仅以一个空格分隔（「…![102] B![103]时，![104] C…」）；源文如此，按行内选项 A/B/C/D 四项解析，文字逐字保留。
- **Q13-D4** · `sentence-punctuation-missing` · [解析 A–D 段] 解析 A/B/C/D 四段以「…正确」「…错误」收尾但均无句末标点（L78–L81），末段「…而溶解，正确故选C」中「故选C」与正文无分隔；原样保留。
- **Q13-D5** · `figure-position` · [题干/选项交界] 题干「下列说法错误的是（ ）」后紧跟分布图 ![100] 无分隔符，随后才是选项 A（L77）；100 按源顺序归题面区末尾（36 图 = 题面 8 + 选项 9 + 解析 19）。
- **Q13-D6** · `text-image-mixed` · [解析 C 项] 解析 C 项「…电荷守恒为![118]，pH=7时溶液中![119]，则![120]，那么![121]，错误」中「pH=7」以纯文本写出，同题其余量以图片给出（L80）；原样保留，未统一成图。

**Q14（8 条）**

- **Q14-D1** · `boundary-glue` · [题号边界] 「14题型：单选题|分值: 3分」紧贴 Q13 解析末「…正确故选C 」之后（L81），「15题型：单选题|分值: 3分」紧贴 Q14 解析末「…正确故选B 」之后（L85）；已按切分正则剥离题号标记，未改文字。
- **Q14-D2** · `marker-glue` · [答案/解析标记] 「正确答案B解析本题考查了电解池有关概念及陌生方程式书写首先，…」——「正确答案」「B」「解析」与解析首句连续无分隔（L81）；已按标记剥离，答案字母取源「正确答案」字段。
- **Q14-D3** · `option-separator-inconsistent` · [选项区] 选项分隔不一致：A 项「A电解一段时间后阳极区…」字母与汉字直接相连无空格，B、C 项前为一个空格（「…减小 B理论上…」「…解离 C阳极…」），D 项为空格加「D阴极区存在反应」（「…为![144] D阴极区…」）；源文如此，按行内选项 A/B/C/D 四项解析，文字逐字保留。
- **Q14-D4** · `sentence-punctuation-missing` · [解析首段] 解析首段「本题考查了电解池有关概念及陌生方程式书写首先，有外接电源，…」中「书写」与「首先」之间缺标点（粘连）；原样保留，待人工复核。
- **Q14-D5** · `image-glue` · [解析首段] 解析首段末「…①![150]、![151]![152]![153]阳极区反应物为![154]生成物为![155]方程式为②![156]」：![151]![152]![153] 三图连续相邻无文字、![153] 紧贴「阳极区」，「生成物为![155]」与「方程式为」之间无标点；原样保留。
- **Q14-D6** · `suspect-ocr-residue` · [解析 A 项] 解析 A 项「阳极区消耗KOH溶液中的OH-共12mol，得到解离出的OH-共删除6mol，仍然是净减少6mol，正确」中「共删除6mol」疑为编辑/OCR 残留噪声，且「OH-」「12mol」以纯文本写出；原样保留，待人工复核。
- **Q14-D7** · `terse-analysis` · [解析 C 项] 解析 C 项全句仅「C、见分析，正确」，无推导文本可供机检；源文如此，未臆补。
- **Q14-D8** · `figure-position` · [题干/配图位置] 题干「电化学催化合成甘氨酸，原理如图，…」所述原理图 ![140] 实际排在「下列说法错误的是（ ）」之后、选项「A电解…」之前（L81）；按源顺序把 140 归题面区末尾（37 图 = 题面 12 + 选项 5 + 解析 20）。

**Q15（7 条）**

- **Q15-D1** · `boundary-glue` · [题号边界] 「15题型：单选题|分值: 3分」紧贴 Q14 解析末「…正确故选B 」之后（L85）；「16题型：简答题|分值: 13分」紧贴本节导语「…简答应写出文字说明、证明过程或演算步骤。」之后（L89）；已按切分正则剥离题号标记，未改文字。
- **Q15-D2** · `marker-glue` · [答案/解析标记] 「…结合正确答案B解析本题通过提供新型有机分子…」中「正确答案」「B」「解析」与前后文连续无分隔（L85）；解析 D 末「…结合，正确故选B简答题（综合题）…」中「故选B」后紧贴「简答题（综合题）」大题导语（L89）；已按标记剥离并单列 paperSections，未改文字。
- **Q15-D3** · `inline-options` · [选项区] 选项 A–D 同行内联：「…![166]![167]A芳烃与…超分子 B并四苯… C从分子… D芳烃元电子数…」——选项号只有单个字母（无「A.」「A、」），选项之间仅以一个空格分隔，且部分选项末尾有多余空格（L85）；按行内选项 A/B/C/D 拆四项，文字逐字保留。
- **Q15-D4** · `suspect-ocr-residue` · [选项 D / 解析 D] 选项 D「芳烃元电子数越多越有利于和“分子客车”的结合」中「元电子数」与解析 D「芘、并四苯、蔻中π电子数逐渐增多…芳烃π电子数越多」不一致，「元」疑为「π」的 OCR 误识；按保留源文原则原样保留，待人工复核。
- **Q15-D5** · `figure-position` · [题干/配图位置] 题干「…下列说法错误的是（ ）」后紧跟图 ![166]（“分子客车”结构示意图）与表 ![167]（结合常数表）两张图，图与图、图与选项 A 之间无标点或换行分隔（L85）；按源顺序归题面区，未拆分。
- **Q15-D6** · `sentence-punctuation-missing` · [解析 A–D 段] 解析首段「本题通过提供新型有机分子，考查了阅读和获取信息的能力」句末无标点且尾随两空格；解析 A/B/C/D 四段分别以「正确」「错误」「正确」「正确」收尾亦均无句末标点（L85–L89）；原样保留。
- **Q15-D7** · `section-heading-glue` · [大题导语] 「简答题（综合题）本大题共55分。简答应写出文字说明、证明过程或演算步骤。」是卷面大题导语，却紧贴 Q15 解析 D 末「…正确故选B」之后、位于 Q15 题块源区间内（L89）；已单列 paperSections（Q15 后、Q16 前），不混入 Q15 解析。

**Q16（6 条）**

- **Q16-D1** · `boundary-glue` · [题号边界] 「16题型：简答题|分值: 13分」紧贴 Q15 后的大题导语「…简答应写出文字说明、证明过程或演算步骤。」之后（L89）；「17题型：简答题|分值: 14分」紧贴 Q16 解析（6）末图 ![195] 之后（L125）；已按切分正则剥离题号标记，未改文字。
- **Q16-D2** · `marker-glue` · [答案/解析标记] 「…其化学式为______________________。正确答案」中「正确答案」紧贴题干（6）末句（L101）；答案（6）「![184]解析」中「解析」紧贴答案图 ![184]（L113）；已按标记剥离，未改文字。
- **Q16-D3** · `answer-image-only` · [参考答案（1）（6）] 参考答案（1）只有图 ![182]（1s 轨道表示式）、（6）只有图 ![184]（配合物化学式），无文字答案（L103、L113）；源文如此，未臆补文字。
- **Q16-D4** · `sentence-punctuation-missing` · [解析（1）（4）（6）] 解析（1）「基态![185]电子排布为![186]，由泡利原理得为![187]」以图收尾无句末标点；解析（4）「…可以在反萃取分液步再利用」以「再利用」收尾无标点；解析（6）「…Be与Be之间总共有六个![195]」以图收尾无标点（L115、L121、L125）；原样保留。
- **Q16-D5** · `suspect-ocr-residue` · [解析（4）（6）] 解析（4）「可以在反萃取分液步再利用」疑脱「骤」字（应为「反萃取分液步骤」）；解析（6）「四面体中心只有一个0」把 O 原子写作数字「0」；源文如此，原样保留，待人工复核。
- **Q16-D6** · `multi-blank-subquestion` · [题干（4）] 题干（4）在同一小问内并列两个空（「化学方程式______________________。」与「“滤液2”可以进入______步骤再利用。」），答案以「![183]；反萃取分液」对应两空（L97、L109）；原样保留，未拆成两小问。

**Q17（7 条）**

- **Q17-D1** · `boundary-glue` · [题号边界] 「17题型：简答题|分值: 14分」紧贴 Q16 解析末图 ![195] 之后（L125）；「18题型：简答题|分值: 14分」紧贴 Q17 解析末句「…所以化学反应速率不变。」之后（L143）；已按切分正则剥离题号标记，未改文字。
- **Q17-D2** · `marker-glue` · [答案/解析标记] 「…其原因是______________________。正确答案」中「正确答案」紧贴题干末句（L131）；答案末「…所以化学反应速率不变解析」中「解析」紧贴答案末字（L137）；已按标记剥离，未改文字。
- **Q17-D3** · `inline-equation-glue` · [题干反应式] 「反应I：![198]反应II：![199]」中两反应式图片与「反应II」之间无标点或换行分隔（L125）；原样保留。
- **Q17-D4** · `figure-position` · [配图位置] 图1（lgK 与 T 关系曲线）与图2（BaC₂产率与时间关系曲线）合为一张图 ![205]（599×263，含「图1」「图2」两子图），排在（2）中「见图1」之后；但（3）才引用图2，图2 实际位于（2）的配图处（L127–L129）；按源顺序归题面区，未拆分。
- **Q17-D5** · `subquestion-numbering` · [小问编号] 题干（2）只列①、②两小问，而参考答案（2）与解析（2）均出现①、②、③三条（解析③为「K只受温度影响…改变客积…」）；源文小问编号不一致，原样保留，未补写题干。
- **Q17-D6** · `suspect-ocr-residue` · [OCR/文字] 「反应、Ⅱ的…」（缺「I」）、「只发生反应1」（「1」疑为「I」）、「改变客积」（疑为「容积」）、「己全部消耗」（疑为「已全部消耗」）；源文如此，原样保留，待人工复核。
- **Q17-D7** · `answer-numbering-glue` · [答案（3）] 参考答案（3）「①![224]②速率不变至![225]产率接近100%③容器中只有反应Ⅱ：![226]…」中「①」「②」「③」连续排布、图与文字之间无标点或换行（L133–L135）；原样保留。

**Q18（7 条）**

- **Q18-D1** · `boundary-glue` · [题号边界] 「18题型：简答题|分值: 14分」紧贴 Q17 解析末句（L143）；「19题型：简答题|分值: 14分」紧贴 Q18 解析末图 ![317] 之后（L165）；已按切分正则剥离题号标记，未改文字。
- **Q18-D2** · `marker-glue` · [答案/解析标记] 「…的分子式分别为___________、___________。正确答案」中「正确答案」紧贴题干（L151）；答案末「…②![293]解析」中「解析」紧贴答案图（L159）；已按标记剥离，未改文字。
- **Q18-D3** · `figure-position` · [配图位置] 实验 I–III 三栏实验表 ![263]（665×223）直接排在（1）器材选项「d．![262]」之后无分隔符，且无「图」编号或引出语；按源顺序归题面区，未移位。
- **Q18-D4** · `experiment-numbering-conflict` · [实验编号] 题干开头称「室温下进行了实验I~IV」，（4）却称「实验V中，A到B…」；图 ![274] 图题为「实验 IV」，（4）所述 A→B→C 流程实为实验 IV，源文实验编号前后不一致（L145、L151、L155）；原样保留，待人工复核。
- **Q18-D5** · `analysis-missing` · [解析（3）] 参考答案列有（1）（2）（3）（4），但「解析」部分只有（1）（2）（4），缺（3）的解析（L159–L165）；未臆补，已在页面显式提示。
- **Q18-D6** · `punctuation-glue` · [答案（3）/解析（2）标点] 答案（3）末句「…因此，上述反应能够正向进行.」以英文句点收尾；「导致![288]几乎不能转化为![289]这样使得…」图后缺标点，且「分别与![284]配位时」前文重复「配位时」；解析（2）末「…离子方程式为![314]、![315].」亦用英文句点（L155、L157、L163）；原样保留。
- **Q18-D7** · `text-image-mixed` · [解析（2）] 解析（2）中「CoSO4溶液中存在大量的…」「30%的…」「32：3」等以纯文本写出，同题其余化学式多为图片；源文混排如此，未统一改写。

**Q19（7 条）**

- **Q19-D1** · `missing-analysis` · [analysis] 解析只给出（2）（3）（5）（6），缺（1）（4）的解析；源文如此，未臆补。
- **Q19-D2** · `suspect-ocr-term` · [analysis (5)] 「容易发生垂排反应生成有机物G」中「垂排」疑为「重排」的 OCR 误识；按「保留源文」原样保留，请人工复核。
- **Q19-D3** · `ocr-duplicate` · [answer (6) / analysis (6)] 「氰基与氢气发生加成反应生成亚胺结构生成的亚胺结构更易被还原成氨基」重复「生成亚胺结构」，且「促进反应的 发生」夹有空格；原样保留。
- **Q19-D4** · `ocr-space` · [analysis (2)] 解析（2）「生成有 机玻璃」「a 聚丙烯酸乙二醇酯」等夹有 OCR 空格；原样保留。
- **Q19-D5** · `image-only-answer` · [answer (4)] 答案（4）只有结构式图片 322.jpg，没有文字；解析（4）缺失（见 Q19-D1）。
- **Q19-D6** · `boundary-glue` · [question boundary] 题号标记「19题型：简答题|分值: 14分」紧跟上一题（Q18）解析文字与 317.jpg 之后，答案（6）末尾又紧跟「正确答案」、答案（4）② 后紧跟「解析」；已按标记剥离，未改文字。
- **Q19-D7** · `meta-inconsistent` · [md front-matter] 源 MD 头部写「配图：0」，实际本卷 325 张图片且有 325 个图引用；属源元信息缺陷。

- 校验：93 个 ID 全局唯一（92 个题目级 ID + HB016-D0），逐题分布 3/3/3/3/3/5/3/4/5/4/4/4/6/8/7/6/7/7/7；逐题数组与 v36 深等（#36）。

## 七、待人工复核（47 项，覆盖 317/325 图；未列 8 张 = 001/318/319/320/321/322/323/325）

- 组成：31 个单图项 + 16 个批量组（286 图）= 317 图覆盖；单图与组无重叠；未列 8 张沿用 v36 原始状态（其中 001 选项表、318 路线图、319/320/321/322/323/325 合成题关键图）。
- 原样保留：Q1 的 `002.jpg` 与 Q19 的 `324.jpg` 两条单图项无 `kind` 字段（v36 原样），未补造。
- 逐题与 v36 深等（#37）。

**Q1（1 项）**

- 单图 `002.jpg` · （无 kind，原样保留）仅按源文上下文标注为「D 项火药反应方程式」，未做文字转写校核；图已原样保留显示。

**Q2（1 项）**

- 批量组 2 张（`003.jpg`—`004.jpg`）· `formula-fragments` · 公式/符号片段未逐张转写：本题 2 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。

**Q3（1 项）**

- 批量组 3 张（`005.jpg`—`007.jpg`）· `formula-fragments` · 公式/符号片段未逐张转写：本题 3 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。

**Q4（2 项）**

- 单图 `013.jpg` · `figure` · 图/结构/装置/模型图：alt 为「据图面」描述，未逐字或逐原子转写，需人工复核。
- 批量组 9 张（`008.jpg`—`017.jpg`）· `formula-fragments` · 公式/符号片段未逐张转写：本题 9 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。

**Q5（1 项）**

- 批量组 4 张（`018.jpg`—`021.jpg`）· `formula-fragments` · 公式/符号片段未逐张转写：本题 4 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。

**Q6（3 项）**

- 单图 `022.jpg` · `figure` · 图/结构/装置/模型图：alt 为「据图面」描述，未逐字或逐原子转写，需人工复核。
- 单图 `025.jpg` · `figure` · 图/结构/装置/模型图：alt 为「据图面」描述，未逐字或逐原子转写，需人工复核。
- 批量组 7 张（`023.jpg`—`030.jpg`）· `formula-fragments` · 公式/符号片段未逐张转写：本题 7 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。

**Q7（2 项）**

- 单图 `033.jpg` · `options-table` · 选项表：alt 为「据图面」描述，未逐格逐式转写核对，需人工复核。
- 批量组 14 张（`031.jpg`—`045.jpg`）· `formula-fragments` · 公式/符号片段未逐张转写：本题 14 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。

**Q8（4 项）**

- 单图 `046.jpg` · `options-table` · 选项表：alt 为「据图面」描述，未逐格逐式转写核对，需人工复核。
- 单图 `047.jpg` · `structure` · 二维结构式：alt 为「据图面」描述，未逐原子转写，需人工复核。
- 单图 `048.jpg` · `figure` · 图/结构/装置/模型图：alt 为「据图面」描述，未逐字或逐原子转写，需人工复核。
- 批量组 1 张（`049.jpg`—`049.jpg`）· `formula-fragments` · 公式/符号片段未逐张转写：本题 1 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。

**Q9（2 项）**

- 单图 `050.jpg` · `figure` · 图/结构/装置/模型图：alt 为「据图面」描述，未逐字或逐原子转写，需人工复核。
- 批量组 4 张（`051.jpg`—`054.jpg`）· `formula-fragments` · 公式/符号片段未逐张转写：本题 4 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。

**Q10（2 项）**

- 单图 `056.jpg` · `figure` · 图/结构/装置/模型图：alt 为「据图面」描述，未逐字或逐原子转写，需人工复核。
- 批量组 6 张（`055.jpg`—`061.jpg`）· `formula-fragments` · 公式/符号片段未逐张转写：本题 6 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。

**Q11（2 项）**

- 单图 `064.jpg` · `figure` · 图/结构/装置/模型图：alt 为「据图面」描述，未逐字或逐原子转写，需人工复核。
- 批量组 15 张（`062.jpg`—`077.jpg`）· `formula-fragments` · 公式/符号片段未逐张转写：本题 15 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。

**Q12（2 项）**

- 单图 `080.jpg` · `figure` · 图/结构/装置/模型图：alt 为「据图面」描述，未逐字或逐原子转写，需人工复核。
- 批量组 14 张（`078.jpg`—`092.jpg`）· `formula-fragments` · 公式/符号片段未逐张转写：本题 14 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。

**Q13（2 项）**

- 单图 `100.jpg` · `figure` · 图/装置图：alt 为「据图面」描述，未逐点/逐字转写，需人工复核。
- 批量组 35 张（`093.jpg`—`128.jpg`）· `formula-fragments` · 高图题公式片段未逐张转写：本题 35 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。

**Q14（6 项）**

- 单图 `140.jpg` · `figure` · 图/装置图：alt 为「据图面」描述，未逐点/逐字转写，需人工复核。
- 单图 `147.jpg` · `structure` · 结构式：alt 为「据图面」描述，未逐原子转写，需人工复核。
- 单图 `149.jpg` · `structure` · 结构式：alt 为「据图面」描述，未逐原子转写，需人工复核。
- 单图 `150.jpg` · `structure` · 结构式：alt 为「据图面」描述，未逐原子转写，需人工复核。
- 单图 `152.jpg` · `structure` · 结构式：alt 为「据图面」描述，未逐原子转写，需人工复核。
- 批量组 32 张（`129.jpg`—`165.jpg`）· `formula-fragments` · 高图题公式片段未逐张转写：本题 32 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。

**Q15（2 项）**

- 单图 `166.jpg` · `figure` · 图/表/流程图：alt 为「据图面」描述，未逐字转写，需人工复核。
- 单图 `167.jpg` · `figure` · 图/表/流程图：alt 为「据图面」描述，未逐字转写，需人工复核。

**Q16（4 项）**

- 单图 `169.jpg` · `figure` · 图/表/流程图：alt 为「据图面」描述，未逐字转写，需人工复核。
- 单图 `182.jpg` · `orbital-diagram` · 轨道表示式：alt 为「据图面」描述，未逐笔转写，需人工复核。
- 单图 `187.jpg` · `orbital-diagram` · 轨道表示式：alt 为「据图面」描述，未逐笔转写，需人工复核。
- 批量组 25 张（`168.jpg`—`195.jpg`）· `formula-fragments` · 公式/符号片段未逐张转写：本题 25 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。

**Q17（2 项）**

- 单图 `205.jpg` · `figure` · 图/装置图/仪器图/实验表：alt 为「据图面」描述，未逐字转写，需人工复核。
- 批量组 53 张（`196.jpg`—`249.jpg`）· `formula-fragments` · 高图题公式片段未逐张转写：本题 53 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。

**Q18（7 项）**

- 单图 `259.jpg` · `figure` · 图/装置图/仪器图/实验表：alt 为「据图面」描述，未逐字转写，需人工复核。
- 单图 `260.jpg` · `figure` · 图/装置图/仪器图/实验表：alt 为「据图面」描述，未逐字转写，需人工复核。
- 单图 `261.jpg` · `figure` · 图/装置图/仪器图/实验表：alt 为「据图面」描述，未逐字转写，需人工复核。
- 单图 `262.jpg` · `figure` · 图/装置图/仪器图/实验表：alt 为「据图面」描述，未逐字转写，需人工复核。
- 单图 `263.jpg` · `figure` · 图/装置图/仪器图/实验表：alt 为「据图面」描述，未逐字转写，需人工复核。
- 单图 `274.jpg` · `figure` · 图/装置图/仪器图/实验表：alt 为「据图面」描述，未逐字转写，需人工复核。
- 批量组 62 张（`250.jpg`—`317.jpg`）· `formula-fragments` · 高图题公式片段未逐张转写：本题 62 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。

**Q19（1 项）**

- 单图 `324.jpg` · （无 kind，原样保留）解析（5）亚胺结构片段字迹较细，alt 按图面描述，未作正式转写校核；图已原样保留显示。

## 八、产物

| 路径 | 大小（B） | sha256 / 说明 |
| --- | --- | --- |
| `data/question-sample-v2.json` | 421,958 | `5187f9938690cf6408e46e72c28d27c259d9f9370d7d239970d0e356cbc8413d` |
| `index.html` | 183,116 | `581ff99f693392f4c913ca0597f802c004d4423240969087ca7d5e694c30091f` |
| `assets/（325 张）` | 706,475 | 逐字节与源图库一致（见 325 图核验表） |
| `scripts/build.mjs` | 41,771 | 确定性重建 data / assets / index.html |
| `scripts/verify.mjs` | 41,317 | 56 条断言 + E1 4 图 + 两次重建哈希比对 |
| `scripts/write-readme.mjs` | 27,077 | 数据/报告驱动生成 README |
| `reports/verify-report.json` | 17,944 | 56/56 PASS 明细 |
| `reports/edge-q1.png` | 301,888 | E1 Q1 题面态（1100×1200） |
| `reports/edge-q16-answers.png` | 727,805 | E1 Q16 答案态（1100×6000） |
| `reports/edge-q19-answers.png` | 539,974 | E1 Q19 答案态（1100×4200） |
| `reports/edge-all-top.png` | 324,851 | E1 全部视图顶部（1100×1800） |
| `README.md` | — | 本文件（由 `scripts/write-readme.mjs` 在验收后生成；不参与重建哈希） |

## 九、验收命令与实跑输出

```powershell
# 构建（确定性：从 v36 冻结数据 + 源图重建 data/assets/index.html）
node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v37-化学2024整卷schema统一\scripts\build.mjs"

# 验收（56 条断言 + E1 4 图 + 两次重建联合哈希比对）
node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v37-化学2024整卷schema统一\scripts\verify.mjs"

# README（数据 + verify-report 驱动重建）
node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v37-化学2024整卷schema统一\scripts\write-readme.mjs"
```

### 实跑输出（最近一次）

```
P209_HB016_SCHEMA_UNIFY_BUILD OK
data    …\v37-化学2024整卷schema统一\data\question-sample-v2.json 5187f9938690cf64 questions 19 images 325 assetsCopied 325
html    …\v37-化学2024整卷schema统一\index.html 581ff99f693392f4
schema  p209/question-sample/v2-candidate v2-candidate-1 subQuestions 19 {"Q16":6,"Q17":3,"Q18":4,"Q19":6}
stats   {"textBlocks":475,"textLabels":19,"textCharsBlocks":8220,"textLabelChars":57,"textChars":8277,"legacyV36TextBlocks":482,"legacyV36TextChars":8383,"defects":93,"reviewEntries":47,"reviewCovered":317,"uncovered":8}

P209_HB016_SCHEMA_UNIFY_VERIFY PASS 56/56
evidence: E1 schema 统一候选 Edge 无头渲染证据图（edge-q1.png:PASS, edge-q16-answers.png:PASS, edge-q19-answers.png:PASS, edge-all-top.png:PASS）
```

### 56 条断言明细（`reports/verify-report.json`）

| # | 断言 | 结果 | 说明 |
| --- | --- | --- | --- |
| 01 | v36 输入数据冻结：bytes=401,532、sha256=97d5d2b9…（只读基准） | PASS | 401532 B · 97d5d2b9f6b01efd… |
| 02 | v36 index.html 未改动：sha256=330c30a4… | PASS | 176601 B · 330c30a448bafa27… |
| 03 | 源卷 MD 冻结：bytes=38,135、sha256=54a4b5af… | PASS | 38135 B |
| 04 | 5 个 v35 小样冻结哈希一致（2/11/2/2/2，共 325 图） | PASS | 5/5 |
| 05 | schema 身份：p209/question-sample/v2-candidate · v2-candidate-1 · candidate-not-formal · 2027-01-01 | PASS | p209/question-sample/v2-candidate / v2-candidate-1 / candidate-not-formal |
| 06 | basedOn 指向 v36 数据：v1-fullpaper · 401,532 B · sha256=97d5d2b9…（不替换 v36） | PASS | 401532 B · 97d5d2b9f6b01efd… |
| 07 | 卷级对象 paper / paperSections / mergeSources 与 v36 深等（19 题 100 分 75 分钟） | PASS | paperSections=2 mergeSources=5 |
| 08 | source.policy 声明候选口径，schemaSpec 规则 7 条、迁移说明 6 条（V2-MN-01..06） | PASS | rules=7 notes=6 |
| 09 | title 与顶层键齐全：title 标明候选；顶层含 schema/version/status/basedOn/schemaSpec/stats/questions/migrationNotes | PASS | 16 keys |
| 10 | 19 题逐一存在且顶层 19 个字段键名、顺序完全一致（无 subquestions 旧字段） | PASS | keys=19 |
| 11 | 19 个小问对象键完全一致（8 键：no/label/stemBlocks/answerBlocks/analysisBlocks/answerMissing/analysisMissing/counts），无旧 blocks 字段 | PASS | subQ=19 |
| 12 | 小问编号 1..N 连续、label=（1）..（n）、stem/answer 非空、missing 布尔与空数组一致、小问 counts 等于块内图数 | PASS | Q16=6 Q17=3 Q18=4 Q19=6 |
| 13 | 小问对象正文已剥离自身（n）标号（题面/答案/解析首块均不以本文本小问 label 开头；Q19（5）「（亚胺）」不误切） | PASS | Q19 sub5 stem0=已知 |
| 14 | 题型与分值：15 单选 ×3=45；4 简答 13/14/14/14=55；全卷 100 分 | PASS | choice=45 free=55 |
| 15 | Q1—Q15 单选统一：subQuestions=[]、answerKind=single-choice、answerItems/analysisItems/missing=[]、gapNote=null、answer=selectedChoice | PASS | answers=CDBBABABDCCDCBB |
| 16 | 15 个单选答案序列与 v36 一致（C D B B A B A B D C C D C B B） | PASS | seq=CDBBABABDCCDCBB |
| 17 | 选项结构：12 道 inline-options（A/B/C/D 四项齐全且首块带字母）+ 3 道 image-table | PASS | inline=12 image-table=3 |
| 18 | image-table 三题：Q1=001.jpg、Q7=033.jpg、Q8=046.jpg，占位噪声 AA BB CC DD 保留在数据、不显示为选项 | PASS | Q1:001.jpg Q7:033.jpg Q8:046.jpg |
| 19 | Q16—Q19 简答统一：answer=null、selectedChoice=null、answerKind=reference-answer、顶层 answerBlocks/analysisBlocks=[]；顶层 stemBlocks 仅保留公共导语（含「回答下列问题」） | PASS | Q16:topStem=7 Q17:topStem=9 Q18:topStem=15 Q19:topStem=3 |
| 20 | 小问清单字段：answerItems / analysisItems / missingAnalysisItems 与对象实际空/非空严格一致（Q16 全、Q17 全、Q18 缺 3、Q19 缺 1、4） | PASS | Q18 miss=[3] Q19 miss=[1,4] |
| 21 | 缺口布尔：仅 Q18（3）、Q19（1）、Q19（4）为 analysisMissing=true 且 analysisBlocks=[]；全部小问 answerMissing=false | PASS | analysisMissing=Q18.(3),Q19.(1),Q19.(4) answerMissing=无 |
| 22 | analysisGapNote：Q18 原样保留（含「缺（3）」）、Q19/Q16/Q17 为 null；Q19 统一补 missingAnalysisItems=[1,4] | PASS | Q18=源解析只给（1）（2）（4），缺（3）的解析；此… |
| 23 | 题面文本保真：每个小问题面至少一块文字（未因剥离标号把纯文字小问清空）；Q19 六小问均具备独立题面 | PASS | plainSubQ=7 |
| 24 | 简答题题面 token 等价：顶层导语 + 各小问 label/stemBlocks 拼回，与 v36 逐 token 一致（Q16 6 / Q17 3 / Q18 4 / Q19 6） | PASS | Q16—Q19 全等 |
| 25 | 简答题参考答案 token 等价：各小问 label + answerBlocks 拼回，与 v36 顶层 answerBlocks 逐 token 一致 | PASS | 4/4 全等 |
| 26 | 简答题解析 token 等价：各小问 label + analysisBlocks 拼回（跳过缺解析小问），与 v36 顶层 analysisBlocks 逐 token 一致（Q18 缺3、Q19 缺1/4 保留） | PASS | 4/4 全等 |
| 27 | 单选题内容无损：Q1—Q15 的 stemBlocks / options / answerBlocks / analysisBlocks / 答案与 v36 全字段深等 | PASS | 15/15 深等 |
| 28 | 全部 19 题 type/score/sourceRefs/sourceDefects/needsHumanReview 与 v36 深等（缺陷与复核标记未改） | PASS | 19/19 |
| 29 | 逐题 counts 由统一结构重算一致，且总图数序列 = 2/2/3/10/4/9/15/4/5/7/16/15/36/37/2/28/54/68/8 | PASS | sum=325 |
| 30 | 简答逐题 counts：Q16 {14,0,3,11,28}、Q17 {24,0,8,22,54}、Q18 {25,0,19,24,68}（缺解析 1 图不计）、Q19 {4,0,2,2,8} | PASS | Q16/17/18/19 全等 |
| 31 | imageInventory 与 v36 深等：325 条、顺序 001—325、323 jpg + 2 gif（292.gif、321.gif）、总 706,475 B | PASS | count=325 bytes=706475 |
| 32 | assets/ 325 张与源图库逐字节一致、与 imageInventory 的 bytes/sha256/宽高全部一致（无缺图、无多图） | PASS | assets=706475 B |
| 33 | 统一结构内 325 个图片引用、无重复无缺漏，按文件排序后与 001—325 清单全等，且所属题号与台账一致 | PASS | refs=325 dup=0 |
| 34 | 图片文档顺序测试（占位辅助）：题面/选项/小问/答案/解析各段抽取并集的基数为 325 | PASS | whereKinds=24 |
| 35 | stats.roleCounts 与 imageInventory 重算一致（21 类角色，合计 325） | PASS | roles=21 |
| 36 | 源缺陷：卷级 1 条（HB016-D0 与 v36 深等）+ 题目级 92 条，ID 全局唯一 93 个，逐题分布 3/3/3/3/3/5/3/4/5/4/4/4/6/8/7/6/7/7/7 | PASS | total=93 D0=true |
| 37 | 待人工复核：47 项（31 单图 + 16 组 286 图）覆盖 317/325，单图与组无重叠，未列 8 张 = 001/318/319/320/321/322/323/325；Q1 002.jpg 与 Q19 324.jpg 两条无 kind 原样保留；逐题与 v36 深等 | PASS | entries=47 covered=317 uncovered=8 noKind=002.jpg/324.jpg |
| 38 | 文字统计口径：v37 文本块 475 + label 19（57 字）+ 正文 8,220 字 = 8,277 字；v36 基线 482 块 / 8,383 字，差 -106 已在 textCharsNote 说明（label 去重） | PASS | blocks=475 labels=19 chars=8277 delta=-106 |
| 39 | stats 汇总数字：19 题 / 325 图 / 706,475 B / 323 jpg / 2 gif / 19 小问 / 4 题带小问 / 93 缺陷 / 47 复核项 | PASS | subQ=19 |
| 40 | 两条大题导语源位校验（L28/660 单选、L89/12768 简答）仍成立且与 v36 深等 | PASS | choice=L28 free=L89 |
| 41 | mergeSources 5 条与 v36 深等（来源分布 2/11/2/2/2，题号并集 1—19，图数合计 325） | PASS | sources=5 |
| 42 | HTML 19 张题卡：id/data-q 为 q1..q19，data-subq-count 依次 0（15 单选）+ 6/3/4/6（Q16—Q19） | PASS | cards=19 |
| 43 | 顶部题目筛选：all + q1..q19 共 20 个 hash 链接，顺序正确，默认 all 高亮 | PASS | nav=20 |
| 44 | HTML 325 个 <img> 按 001—325 文档顺序出现，src/宽/高与 imageInventory 一致，alt 原文转义且非空 | PASS | imgs=325 |
| 45 | HTML 325 个 <figure>/<figcaption>：文件·宽高·角色中文名；与图片顺序一一对应 | PASS | figures=325 |
| 46 | HTML 小问题面区：19 个 .subq（data-no/data-label/subq-label 一致，1..N 顺序） | PASS | subq=19 |
| 47 | HTML 答案/解析区按小问对象渲染：19 个 answer 子块 + 19 个 analysis 子块（含缺失占位，不漏小问） | PASS | answer=19 analysis=19 |
| 48 | HTML 缺口提示：2 条整题 gapnote（Q18 缺3、Q19 缺1/4）+ 3 条小问级 subq-gap（Q18(3)、Q19(1)、Q19(4)），均写明未臆补 | PASS | gapnote=2 subq-gap=3 |
| 49 | 答案默认隐藏：body class="answers-hidden"、CSS 规则存在、双按钮 aria-pressed 初始 true/false 与 id=btn-stem/btn-answer 存在 | PASS | css=true |
| 50 | hash 路由：QIDS 19 个、#all/#qN 与 -a 答案态（#qN-a）、hashchange 监听、单题时同步显隐大题导语 | PASS | all-a=true -a=true |
| 51 | 离线单文件：无 http(s) 外链、无 <link>/外链 script/@import/url()/协议相对链接/base64 内嵌图 | PASS | html=183116 B |
| 52 | 端题渲染要点：Q1 选项表 001.jpg 且不把占位噪声显示为选项；Q19 六小问题面/答案/解析齐全（318/321/323/325 在卡内） | PASS | q1=true q19=true |
| 53 | Q16 简答卡采用统一对象渲染：6 个小问题面 + 6 个参考答案子块 + 6 个解析子块，标题为「参考答案（按小问对象）」 | PASS | q16Subq=6 |
| 54 | 页头/页脚/说明口径：候选身份、schema id、100 分、706,475 B、缺陷 93、复核 317/325、小问 6/3/4/6、迁移说明 6 条、数据文件名均有明示 | PASS | header/footer |
| 55 | 确定性：连续两次重建 data / index.html / assets(325) 联合哈希一致 | PASS | digest=44d7e093e489f09e… |
| 56 | 隔离保护：重建后 v36 数据与源卷 MD 哈希未变（本候选只写 v37 目录） | PASS | v36=97d5d2b9f6b0… md=54a4b5af5e95… |

### E1 证据图（`reports/`）

| 文件 | 内容 | 结果 | 尺寸/字节 |
| --- | --- | --- | --- |
| `edge-q1.png` | Q1 题面态（单选导语 + 选项表 001.jpg） | PASS | 1100×1200 · 301888 B |
| `edge-q16-answers.png` | Q16 答案态（统一小问对象：6 小问参考答案/解析） | PASS | 1100×6000 · 727805 B |
| `edge-q19-answers.png` | Q19 答案态（6 小问 + 缺（1）（4）解析提示） | PASS | 1100×4200 · 539974 B |
| `edge-all-top.png` | 全部视图顶部（候选口径页头 + 导航 + Q1 开头） | PASS | 1100×1800 · 324851 B |

### Edge 无头截图命令（可复跑，PowerShell；本机实测 `--headless` 旧模式可正常按窗口尺寸落盘）

```powershell
$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
$dir  = "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v37-化学2024整卷schema统一"
$base = "file:///E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-209/隔离试跑/v37-化学2024整卷schema统一/index.html"
& $edge --headless --disable-gpu --hide-scrollbars --no-first-run --virtual-time-budget=2500 --user-data-dir="D:\Temp\p209_v37_edge_q1"  "--window-size=1100,1200" --screenshot="$dir\reports\edge-q1.png" "$base#q1"
& $edge --headless --disable-gpu --hide-scrollbars --no-first-run --virtual-time-budget=2500 --user-data-dir="D:\Temp\p209_v37_edge_q16" "--window-size=1100,6000" --screenshot="$dir\reports\edge-q16-answers.png" "$base#q16-a"
& $edge --headless --disable-gpu --hide-scrollbars --no-first-run --virtual-time-budget=2500 --user-data-dir="D:\Temp\p209_v37_edge_q19" "--window-size=1100,4200" --screenshot="$dir\reports\edge-q19-answers.png" "$base#q19-a"
& $edge --headless --disable-gpu --hide-scrollbars --no-first-run --virtual-time-budget=2500 --user-data-dir="D:\Temp\p209_v37_edge_all" "--window-size=1100,1800" --screenshot="$dir\reports\edge-all-top.png" "$base#all"
```

- 注：本机 Edge 157 用 `--headless=new` 时首轮曾出现窗口尺寸未生效（746×483）或未及时落盘；改用 `--headless` 并轮询等待文件落盘后，4 张图尺寸正确（见上表）。命令里 `--window-size` 整体加双引号避免 PowerShell 把逗号拆成数组。
- 目检：**edge-q1.png** 显示候选页头、单选导语、Q1 题干、选项表 001.jpg（不显示 AA BB CC DD 占位）与页脚；**edge-q16-answers.png** 显示简答导语、Q16 题面 28 图、6 个小问的「参考答案（按小问对象）」与「解析（按小问对象）」；**edge-q19-answers.png** 显示 Q19 六小问题面、参考答案（含 322.jpg 等）、解析（缺（1）（4）两条黄色占位）；**edge-all-top.png** 显示全部视图顶部导航 20 项、候选口径说明与 Q1 开头。

## 十、判断与下一步建议（候选，不代裁）

1. **统一候选已成立**：v37 用同一 19 字段顶层结构 + 同一 8 字段小问对象，覆盖 19 题（15 单选 `subQuestions: []`，4 简答 19 个小问）；构建与验收双层 token 等价证明未丢任何文字/图片/答案/解析；页面双态、hash 路由、325 图、19 小问答案/解析区、缺口提示均已实渲染。
2. **对下游的价值**：后续若做判分、错题回炉、检索或 AI 解析，可直接按 `questions[].subQuestions[].{no,label,stemBlocks,answerBlocks,analysisBlocks,analysisMissing,counts}` 读取，不再需要同时兼容 `subquestions: string[]` 与 `subQuestions: [{no,blocks}]` 两套形态；Q19 原有的 `answerKind` / `counts` / `missingAnalysisItems` 缺口也已在候选元数据层补齐。
3. **保持候选的边界**：本目录不替换 v36、不进入正式三源、不修改正式 schema / 应用 / 法 / 项目总表；正式 schema 与正式样例位仍待用户在 D4 一并裁定。
4. **仍挂账（未变）**：8 张未列入人工复核（001/318/319/320/321/322/323/325）；Q18 解析缺（3）、Q19 解析缺（1）（4）；325 图未做公式文字转写（含大量公式片段）；93 条源缺陷只登记未回填题库源；G-08 课标全文 diff、英语词表、2025 附录字体等旧账未动。
5. **D4 决策简报（供用户裁定，本窗不投）**：
   - 待决：2024 湖北化学 HB-016 整卷与本次 schema 统一候选的后继处置（正式样例位 / 正式 schema / 正式链路接入）。
   - 可选：**A. 先定正式 schema**——把 `p209/question-sample/v2-candidate` 评审后升为正式 schema，并保留 v36→v37 迁移脚本作为正式兼容层；**B. 双形态过渡**——v36 保持现状、v37 留候选，正式链路暂只读 v36，等教师复核后再定；**C. 暂缓**——本轮只留档，不进行任何正式化。
   - 后果/风险/成本：A 收益最大但需正式 schema 评审与全链路适配（改动面较大）；B 零风险但下游仍需适配两套形态；C 成本最低但候选会搁置。
   - 推荐：先做 **A 的评审前置**（本候选 56/56 已具备评审条件），是否正式化仍由用户签字；D1—D5 其余项维持原推荐（D1-A、D2-A、D3-A、D5-②）未变。
6. **推荐下一步（等用户口令，不自动做）**：若用户同意，再单开正式接入评估（schema 评审、与 v19 判断库/判分回炉的接口映射、教师复核 8 图与缺失解析）；不自动部署、不打包、不改正式三源。

## 十一、借鉴与复用说明

- **复用本工程既有资产**：v36 整卷合并数据（只读冻结，sha256 核对）、v36 的离线单页 CSS/JS 双态模板、hash 路由与 `renderBlocks` / `renderOptions` 写法、v36 verify 的 83 条断言分组方式与确定性双重构建校验。
- **外部开源借鉴**：本轮未引入外部库或外部代码；仅使用本机 Node.js 22 标准库（fs/path/crypto/child_process/url）与 Microsoft Edge 157 无头截图，许可无新增约束；已查无额外引入必要（沿用工程内模板，不硬凑）。
- **可复用产物**：`scripts/build.mjs`（v36 冻结基线校验 → 统一 schema 转换 → token 等价断言 → 资产逐字节拷贝 → 确定性渲染）、`scripts/verify.mjs`（56 条断言 + E1 证据检查 + 两次重建联合哈希）、`scripts/write-readme.mjs`（数据/报告驱动 README）；后续各科整卷 schema 统一可直接换数据源复用。

---

| 字段 | 内容 |
| --- | --- |
| 已用编号 | P-209 · v37-化学2024整卷schema统一（隔离试跑候选，不占正式版本号） |
| 已定粒度 | 19 题统一 19 顶层字段；Q16—Q19 19 个小问对象统一 8 字段（6/3/4/6）；325 图逐字节核验；93 源缺陷 / 47 复核项 / 2 条导语 / 5 个来源保持；点击验收 56/56 + E1 4 图 |
| 已用词表 | `p209/question-sample/v2-candidate` · `v2-candidate-1` · `candidate-not-formal` · `subQuestions`（对象数组） · `label` · `answerMissing` / `analysisMissing` · `answerKind` · `counts` · `migrationNotes` · 隔离试跑 · token 等价 |
| 已定边界 | 在内＝本目录 `data/index.html/assets/scripts/reports/README.md` 与共享留痕（回执/缺口账/子智能体台账/状态/接力入口）/Git；在外＝v36 等 5 个 v35 小样、源卷 MD/源图、正式三源、正式 schema、应用、法、项目总表、P-200、部署打包、D1—D5 代裁 |
| 对齐声明 | 2027-01-01 用户「继续」推进 P-209；以 v36 整卷合并小样为唯一输入做小问 schema 统一**候选**，无损转换 19 题 325 图 19 小问；验收 `P209_HB016_SCHEMA_UNIFY_VERIFY PASS 56/56`，E1 4 张 Edge 证据图 PASS；v36 未被改动 |
