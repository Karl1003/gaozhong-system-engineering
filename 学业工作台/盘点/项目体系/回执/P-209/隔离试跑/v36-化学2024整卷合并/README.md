# P-209 · v36 化学整卷合并小样：2024 湖北化学 HB-016（19 题 325 图）

> 生成日期：2027-01-01（固定值，构建/验收确定性）｜隔离试跑目录：`学业工作台/盘点/项目体系/回执/P-209/隔离试跑/v36-化学2024整卷合并/`
> 本页由 `scripts/write-readme.mjs` 从 `data/question-sample-v1.json`、`reports/verify-report.json` 与磁盘文件生成；判据以数据与验收脚本为准。

## 一、口径

- **定位**：把已交付的 5 个 v35 隔离小样合并为一张可独立打开、可逐题筛选的**整卷入口**，覆盖 2024 湖北化学 HB-016 全卷 19 题、325 图；用于验证“整卷装配 + 双态浏览 + 合并元数据”的形态，不替代任何正式三源。
- **来源（只读）**：`v35-化学2024小样`（Q1、Q19，10 图）、`v35-化学2024Q2Q12`（Q2—Q12，90 图）、`v35-化学2024高图题`（Q13、Q14，73 图）、`v35-化学2024Q15Q16`（Q15、Q16，30 图）、`v35-化学2024简答高图题`（Q17、Q18，122 图）；合并只读这 5 个小样的 `data/question-sample-v1.json` 与图片，**未改动**它们。
- **不改写**：19 个 `question` 对象逐题与来源小样**深度相等**（不增删字段、不改文字、不改块结构）；合并只新增卷级元数据（`paper` / `mergeSources` / `paperSections` / `stats` / `mergeNotes`）。
- **不越界**：未改正式三源（v19 / v26 / 物理判断卡 / v32 / v2-split）、`content`、应用、法、项目总表与 P-200；未部署、未打包；未替用户裁定 D1—D5。
- **页面**：离线单文件 `index.html`（内联 CSS/JS，无外链、无 base64 内嵌图）+ `assets/` 325 张原图原样拷贝；答案与解析默认隐藏，提供「只看题面 / 显示答案与解析」双态开关；支持 `#all`、`#q1`…`#q19` 与 `-a` 答案态 hash。
- **答案口径**：Q1—Q15 为单选题（每题 3 分，共 45 分），答案以来源小样为准（15 个字母）；Q16—Q19 为简答题（13/14/14/14，共 55 分），`answer: null`，以 `answerBlocks` 承载参考答案，页面不判分。
- **缺口与复核如实保留**：Q18 解析缺（3）由 `analysisGapNote` 声明；Q19 `missingAnalysisItems: [1, 4]` 由页面生成缺口提示；5 源小样 `needsHumanReview` 合计 47 项（31 单图 + 16 组 286 图），并集覆盖 317/325 图，**未列入复核的 8 张**（001、318、319、320、321、322、323、325）沿用 `v35-化学2024小样` 原始标记，不新增判定。
- **源缺陷只登记不改源**：卷级 `HB016-D0` 在 4 个后续小样中各存 1 条，合并去重为 1 条；19 题题目级缺陷 92 条原样保留，合计 93 条唯一 ID。
- **图片未转写**：325 张图均按源图原样显示，除来源小样的 alt 外不做公式文字转写；可检索题面需另立公式转写单。

## 二、数据 schema 与合并策略

| 项 | 内容 |
| --- | --- |
| schema / version | `p209/question-sample/v1` / `v1-fullpaper` |
| generatedAt | `2027-01-01` |
| 标题 | P-209 v36 · 2024 湖北化学 HB-016 · 整卷合并小样（19 题 325 图） |
| 卷面 | HB-016 · 化学 · 2024 · 湖北 · 19 题（15 单选 + 4 简答）· 100 分（45 + 55） |
| 限时备注 | 75 分钟：湖北省教育考试院 2024 年普通高考考试时间表核定化学 75 分钟（详见回执/P-209/20261231-湖北高考六科考试时长官方核定.md）；本隔离小样不做限时、不判分。 |
| 源 MD | `数据收集/题库与真题/真题Markdown库-2026-12-20/papers/HB/HB-016_2024-湖北高考-湖北卷-化学-网页正文.md` · 38135 B · sha256 `54a4b5af5e956eb141c22c5e8527fe736cdbf6d5d242839161fa97a16f7e52d8` |
| 源图目录 | `数据收集/题库与真题/真题Markdown库-2026-12-20/images/HB-016/ext`（325 张：323 jpg + 292.gif / 321.gif） |
| 合并来源数 | 5 个 v35 小样（下表） |
| 数据字节 / 哈希 | 401532 B / `97d5d2b9f6b01efdc48ebb8cbb794909c8ebea8fc5006ebe29bfbc422c75187b` |
| 页面字节 / 哈希 | 176601 B / `330c30a448bafa27d4cf35da8a91d8247097ee41c4540c498766607f3ddc116d` |

### 合并来源（5 个只读小样）

| # | 来源小样 | 题号 | 图数 | data 字节 | data sha256（前 16） | 冻结完整 sha256 |
| ---: | --- | --- | ---: | ---: | --- | --- |
| 1 | `v35-化学2024小样` | Q1、Q19 | 10 | 22093 | `5e91b2779d70a79c` | `5e91b2779d70a79c0e789b956a4411b6c6b7ceaf22936eed9a9cde13c4d67a9b` |
| 2 | `v35-化学2024Q2Q12` | Q2、Q3、Q4、Q5、Q6、Q7、Q8、Q9、Q10、Q11、Q12 | 90 | 140421 | `bd426be131f400a7` | `bd426be131f400a7db3a8817bb0cae512ca780c0ab4b7fc845579e6c02873d51` |
| 3 | `v35-化学2024高图题` | Q13、Q14 | 73 | 78520 | `4e4b15280055980e` | `4e4b15280055980e1733a36d196f93b01d1527ab5c6c7f8a0bae2c458b88c482` |
| 4 | `v35-化学2024Q15Q16` | Q15、Q16 | 30 | 44181 | `11050b5bc2f5c23e` | `11050b5bc2f5c23ef3fb8e57f27d05df257f592a970ee0ea9798c0b94f78025e` |
| 5 | `v35-化学2024简答高图题` | Q17、Q18 | 122 | 118784 | `582ef4d08f65eb17` | `582ef4d08f65eb172d15d38a30deb0b05496a86a2c1be30d3f6a4da94a9ce957` |

### 试卷大题导语（`paperSections`，2 条）

| id | 标题 | 文本 | 位于 | 源行 | 源偏移 |
| --- | --- | --- | --- | ---: | ---: |
| section-choice | 单选题 | 本大题共15小题，每小题3分，共45分。在每小题给出的4个选项中，有且只有一项是符合题目要求。 | Q0 后 / Q1 前 | L28 | 660 |
| section-free | 简答题（综合题） | 本大题共55分。简答应写出文字说明、证明过程或演算步骤。 | Q15 后 / Q16 前 | L89 | 12768 |

- `section-choice`（单选题，L28/660）与 `section-free`（简答题（综合题），L89/12768）均从源 MD 重新核对偏移；`section-free` 与 `v35-化学2024Q15Q16` 的 `paperSections[0]` 完全一致。
- 两条导语不混入题目解析；页面在 `#all` 顺序显示，单题视图仅在 Q1 / Q16 头部显示所属大题导语。

### 19 题结构总览（合计 325 图）

| 题 | 源小样 | 题型/分值 | 源行 | 图总数 | 题面 | 选项 | 答案图 | 解析 | 选项形态 | 答案 | 文本字数 | 源缺陷 | 待复核 |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | --- | --- | ---: | ---: | --- |
| Q1 | `v35-化学2024小样` | 单选题 · 3 分 | L28–L33 | 2 | 0 | 1 | 0 | 1 | image-table（001.jpg） | C | 275 | 3 | 单1 + 组0 |
| Q2 | `v35-化学2024Q2Q12` | 单选题 · 3 分 | L33–L37 | 2 | 0 | 0 | 0 | 2 | inline-options（文字） | D | 356 | 3 | 单0 + 组1（2 张） |
| Q3 | `v35-化学2024Q2Q12` | 单选题 · 3 分 | L37–L41 | 3 | 0 | 3 | 0 | 0 | inline-options（图文） | B | 322 | 3 | 单0 + 组1（3 张） |
| Q4 | `v35-化学2024Q2Q12` | 单选题 · 3 分 | L41–L45 | 10 | 0 | 8 | 0 | 2 | inline-options（图文） | B | 289 | 3 | 单1 + 组1（9 张） |
| Q5 | `v35-化学2024Q2Q12` | 单选题 · 3 分 | L45–L49 | 4 | 0 | 3 | 0 | 1 | inline-options（图文） | A | 391 | 3 | 单0 + 组1（4 张） |
| Q6 | `v35-化学2024Q2Q12` | 单选题 · 3 分 | L49–L53 | 9 | 1 | 2 | 0 | 6 | inline-options（图文） | B | 320 | 5 | 单2 + 组1（7 张） |
| Q7 | `v35-化学2024Q2Q12` | 单选题 · 3 分 | L53–L57 | 15 | 2 | 1 | 0 | 12 | image-table（033.jpg） | A | 233 | 3 | 单1 + 组1（14 张） |
| Q8 | `v35-化学2024Q2Q12` | 单选题 · 3 分 | L57–L61 | 4 | 0 | 1 | 0 | 3 | image-table（046.jpg） | B | 439 | 4 | 单3 + 组1（1 张） |
| Q9 | `v35-化学2024Q2Q12` | 单选题 · 3 分 | L61–L65 | 5 | 1 | 4 | 0 | 0 | inline-options（图文） | D | 489 | 5 | 单1 + 组1（4 张） |
| Q10 | `v35-化学2024Q2Q12` | 单选题 · 3 分 | L65–L69 | 7 | 2 | 3 | 0 | 2 | inline-options（图文） | C | 370 | 4 | 单1 + 组1（6 张） |
| Q11 | `v35-化学2024Q2Q12` | 单选题 · 3 分 | L69–L73 | 16 | 3 | 5 | 0 | 8 | inline-options（图文） | C | 404 | 4 | 单1 + 组1（15 张） |
| Q12 | `v35-化学2024Q2Q12` | 单选题 · 3 分 | L73–L77 | 15 | 3 | 5 | 0 | 7 | inline-options（图文） | D | 258 | 4 | 单1 + 组1（14 张） |
| Q13 | `v35-化学2024高图题` | 单选题 · 3 分 | L77–L81 | 36 | 8 | 9 | 0 | 19 | inline-options（图文） | C | 246 | 6 | 单1 + 组1（35 张） |
| Q14 | `v35-化学2024高图题` | 单选题 · 3 分 | L81–L85 | 37 | 12 | 5 | 0 | 20 | inline-options（图文） | B | 428 | 8 | 单5 + 组1（32 张） |
| Q15 | `v35-化学2024Q15Q16` | 单选题 · 3 分 | L85–L89 | 2 | 2 | 0 | 0 | 0 | inline-options（文字） | B | 430 | 7 | 单2 + 组0 |
| Q16 | `v35-化学2024Q15Q16` | 简答题 · 13 分 | L89–L125 | 28 | 14 | 0 | 3 | 11 | — | 参答 | 776 | 6 | 单3 + 组1（25 张） |
| Q17 | `v35-化学2024简答高图题` | 简答题 · 14 分 | L125–L143 | 54 | 24 | 0 | 8 | 22 | — | 参答 | 801 | 7 | 单1 + 组1（53 张） |
| Q18 | `v35-化学2024简答高图题` | 简答题 · 14 分 | L143–L165 | 68 | 25 | 0 | 19 | 24 | — | 参答 | 813 | 7 | 单6 + 组1（62 张） |
| Q19 | `v35-化学2024小样` | 简答题 · 14 分 | L165–L197 | 8 | 4 | 0 | 2 | 2 | — | 参答 | 743 | 7 | 单1 + 组0 |
| **合计** | 5 个小样 | 19 题 · 100 分 | — | **325** | 101 | 50 | 32 | 142 | 12 行内 + 3 选项表 | 15 字母 + 4 参答 | 8383 | 92+卷级1=93 | 31 单 + 16 组（286 张） |

### 小问结构差异（合并只兼容、不改写）

| 题 | 小问字段 | 形态 | 小问数 | 说明 |
| --- | --- | --- | ---: | --- |
| Q1 | `subQuestions: []` | 空数组 | 0 | 继承 v35-化学2024小样；无小问 |
| Q16 | `subquestions: [string]` + 扁平 `stemBlocks` | 标签数组 | 6 | 小问正文/图片已扁平在 blocks 中 |
| Q17 | `subquestions: [string]` + 扁平 blocks | 标签数组 | 3 | 同上 |
| Q18 | `subquestions: [string]` + 扁平 blocks | 标签数组 | 4 | 同上；另有 `analysisGapNote` 声明解析缺（3） |
| Q19 | `subQuestions: [{no, blocks}]` | 对象数组（独立 blocks） | 6 | 与 Q16—Q18 不同构；页面按 `subq` 容器逐问渲染；`missingAnalysisItems=[1,4]` |

### role 取值与分布（325 张）

| role | 含义 | 张数 | 文件（数字编号） |
| --- | --- | ---: | --- |
| analysis-equation | 解析方程式 | 2 | 151、156 |
| analysis-figure | 解析图/模型/标注图 | 2 | 025、048 |
| analysis-formula | 解析公式/符号片段 | 129 | 003—004、016—017、021、026—030、034—045、049、060—061、070—077、086—092、110—128、146、148、153—155、157—165、185—186、188—195、228—249、294—317 |
| analysis-orbital | 解析轨道表示式 | 1 | 187 |
| analysis-pathway | 解析流程 | 1 | 325 |
| analysis-reaction | 解析反应式 | 1 | 002 |
| analysis-structure | 解析结构 | 6 | 047、147、149—150、152、324 |
| answer-equation | 答案方程式 | 1 | 322 |
| answer-formula | 答案公式/符号片段 | 29 | 183—184、220—227、275—293 |
| answer-orbital | 答案轨道表示式 | 1 | 182 |
| answer-structure | 答案结构 | 1 | 323 |
| option-equation | 选项方程式 | 2 | 144—145 |
| option-figure | 选项示意图/结构图 | 1 | 013 |
| option-formula | 选项公式/符号片段 | 44 | 005—012、014—015、018—020、023—024、051—054、057—059、065—069、081—085、101—109、141—143 |
| options-table | 选项表 | 3 | 001、033、046 |
| stem-figure | 题面图/表/装置/结构 | 17 | 022、050、056、064、080、100、140、166—167、169、205、259—263、274 |
| stem-formula | 题面公式/符号片段 | 80 | 031—032、055、062—063、078—079、093—099、129—139、168、170—181、196—204、206—219、250—258、264—273 |
| stem-route-map | 合成路线图 | 1 | 318 |
| subquestion-example | 题干已知（小问） | 1 | 319 |
| subquestion-formula | 题干分子式（小问） | 1 | 321 |
| subquestion-structure | 题干结构（小问） | 1 | 320 |

> 区块分布：options 50 · analysis 142 · stem 98 · answer 32 · subQuestions 3。注意：Q19 的 3 张题面图位于 `subQuestions` 区块（section=subQuestions），已计入题面总览的「题面」列。

## 三、325 图核验表（325/325 与源逐字节一致，合计 706,475 B）

| # | 文件 | 题 | 区块 | 选项/小问 | role | 尺寸 | 字节 | 源行 | alt（截断） |
| ---: | --- | ---: | --- | --- | --- | --- | ---: | ---: | --- |
| 1 | 001.jpg | Q1 | options | — | options-table | 657×165 | 18211 | L28 | Q1 选项表（据图转录）：A 制墨｜关键操作「松木在窑内焖烧」｜化学原理「发生不完全… |
| 2 | 002.jpg | Q1 | analysis | — | analysis-reaction | 406×49 | 2941 | L33 | Q1 解析 D 项配图：火药反应的化学方程式（源图 406×49；未做 OCR 转写… |
| 3 | 003.jpg | Q2 | analysis | — | analysis-formula | 71×41 | 776 | L34 | 公式/符号片段（源图，未转写） |
| 4 | 004.jpg | Q2 | analysis | — | analysis-formula | 78×42 | 786 | L34 | 公式/符号片段（源图，未转写） |
| 5 | 005.jpg | Q3 | options | A | option-formula | 108×44 | 1080 | L37 | 公式/符号片段（源图，未转写） |
| 6 | 006.jpg | Q3 | options | A | option-formula | 75×43 | 775 | L37 | 公式/符号片段（源图，未转写） |
| 7 | 007.jpg | Q3 | options | B | option-formula | 129×46 | 1356 | L37 | 公式/符号片段（源图，未转写） |
| 8 | 008.jpg | Q4 | options | A | option-formula | 45×61 | 627 | L41 | 公式/符号片段（源图，未转写） |
| 9 | 009.jpg | Q4 | options | A | option-formula | 303×83 | 2773 | L41 | 公式/符号片段（源图，未转写） |
| 10 | 010.jpg | Q4 | options | B | option-formula | 55×53 | 748 | L41 | 公式/符号片段（源图，未转写） |
| 11 | 011.jpg | Q4 | options | B | option-formula | 663×72 | 5595 | L41 | 公式/符号片段（源图，未转写） |
| 12 | 012.jpg | Q4 | options | C | option-formula | 77×41 | 859 | L41 | 公式/符号片段（源图，未转写） |
| 13 | 013.jpg | Q4 | options | C | option-figure | 380×59 | 3621 | L41 | 据图面：p 轨道“肩并肩”重叠形成 π 键的示意图（两组 p 轨道接近并重叠，最后形… |
| 14 | 014.jpg | Q4 | options | D | option-formula | 727×105 | 6274 | L41 | 公式/符号片段（源图，未转写） |
| 15 | 015.jpg | Q4 | options | D | option-formula | 448×60 | 4029 | L41 | 公式/符号片段（源图，未转写） |
| 16 | 016.jpg | Q4 | analysis | — | analysis-formula | 51×54 | 595 | L42 | 公式/符号片段（源图，未转写） |
| 17 | 017.jpg | Q4 | analysis | — | analysis-formula | 88×36 | 634 | L44 | 公式/符号片段（源图，未转写） |
| 18 | 018.jpg | Q5 | options | A | option-formula | 95×38 | 1009 | L45 | 公式/符号片段（源图，未转写） |
| 19 | 019.jpg | Q5 | options | A | option-formula | 102×40 | 1048 | L45 | 公式/符号片段（源图，未转写） |
| 20 | 020.jpg | Q5 | options | D | option-formula | 43×52 | 636 | L45 | 公式/符号片段（源图，未转写） |
| 21 | 021.jpg | Q5 | analysis | — | analysis-formula | 48×55 | 628 | L49 | 公式/符号片段（源图，未转写） |
| 22 | 022.jpg | Q6 | stem | — | stem-figure | 330×262 | 4445 | L49 | 据图面：鹰爪甲素的二维键线结构式（含六元环与五元环稠合骨架、过氧桥 —O—O—、环外… |
| 23 | 023.jpg | Q6 | options | B | option-formula | 87×41 | 988 | L49 | 公式/符号片段（源图，未转写） |
| 24 | 024.jpg | Q6 | options | D | option-formula | 112×48 | 1098 | L49 | 公式/符号片段（源图，未转写） |
| 25 | 025.jpg | Q6 | analysis | — | analysis-figure | 253×170 | 1853 | L50 | 据图面：鹰爪甲素结构式加注图（在骨架的 5 个碳位点上标有黑色圆点，用以标示手性碳）… |
| 26 | 026.jpg | Q6 | analysis | — | analysis-formula | 75×37 | 757 | L51 | 公式/符号片段（源图，未转写） |
| 27 | 027.jpg | Q6 | analysis | — | analysis-formula | 88×41 | 885 | L52 | 公式/符号片段（源图，未转写） |
| 28 | 028.jpg | Q6 | analysis | — | analysis-formula | 220×34 | 1622 | L52 | 公式/符号片段（源图，未转写） |
| 29 | 029.jpg | Q6 | analysis | — | analysis-formula | 71×39 | 684 | L53 | 公式/符号片段（源图，未转写） |
| 30 | 030.jpg | Q6 | analysis | — | analysis-formula | 103×37 | 931 | L53 | 公式/符号片段（源图，未转写） |
| 31 | 031.jpg | Q7 | stem | — | stem-formula | 66×46 | 798 | L53 | 公式/符号片段（源图，未转写） |
| 32 | 032.jpg | Q7 | stem | — | stem-formula | 142×40 | 1343 | L53 | 公式/符号片段（源图，未转写） |
| 33 | 033.jpg | Q7 | options | — | options-table | 665×294 | 23488 | L53 | 据图面：Q7 选项表（列：溶液、现象、化学方程式；A Na₂S 产生淡黄色沉淀；B … |
| 34 | 034.jpg | Q7 | analysis | — | analysis-formula | 30×30 | 506 | L54 | 公式/符号片段（源图，未转写） |
| 35 | 035.jpg | Q7 | analysis | — | analysis-formula | 376×39 | 2661 | L54 | 公式/符号片段（源图，未转写） |
| 36 | 036.jpg | Q7 | analysis | — | analysis-formula | 30×30 | 506 | L54 | 公式/符号片段（源图，未转写） |
| 37 | 037.jpg | Q7 | analysis | — | analysis-formula | 96×40 | 888 | L54 | 公式/符号片段（源图，未转写） |
| 38 | 038.jpg | Q7 | analysis | — | analysis-formula | 88×42 | 853 | L54 | 公式/符号片段（源图，未转写） |
| 39 | 039.jpg | Q7 | analysis | — | analysis-formula | 30×30 | 506 | L55 | 公式/符号片段（源图，未转写） |
| 40 | 040.jpg | Q7 | analysis | — | analysis-formula | 517×39 | 3665 | L55 | 公式/符号片段（源图，未转写） |
| 41 | 041.jpg | Q7 | analysis | — | analysis-formula | 30×30 | 506 | L56 | 公式/符号片段（源图，未转写） |
| 42 | 042.jpg | Q7 | analysis | — | analysis-formula | 571×44 | 3627 | L56 | 公式/符号片段（源图，未转写） |
| 43 | 043.jpg | Q7 | analysis | — | analysis-formula | 48×48 | 625 | L57 | 公式/符号片段（源图，未转写） |
| 44 | 044.jpg | Q7 | analysis | — | analysis-formula | 94×42 | 905 | L57 | 公式/符号片段（源图，未转写） |
| 45 | 045.jpg | Q7 | analysis | — | analysis-formula | 591×40 | 3974 | L57 | 公式/符号片段（源图，未转写） |
| 46 | 046.jpg | Q8 | options | — | options-table | 664×163 | 16706 | L57 | 据图面：Q8 选项表（列：事实、解释；A 甘油是黏稠液体——甘油分子间的氢键较强；B… |
| 47 | 047.jpg | Q8 | analysis | — | analysis-structure | 139×70 | 1075 | L58 | 据图面：甘油的二维键线结构式（HO—CH₂—CH(OH)—CH₂—OH，三碳链两端与… |
| 48 | 048.jpg | Q8 | analysis | — | analysis-figure | 128×134 | 2461 | L60 | 据图面：冰晶体中水分子有序排列的球棍模型图（多个水分子以氢键相连成立体网状结构，空隙… |
| 49 | 049.jpg | Q8 | analysis | — | analysis-formula | 52×52 | 594 | L61 | 公式/符号片段（源图，未转写） |
| 50 | 050.jpg | Q9 | stem | — | stem-figure | 289×197 | 3189 | L61 | 据图面：离子结构示意式 Z⁺[X—Y—X—W]⁻（中心 Y 的上下各以双键连接一个 … |
| 51 | 051.jpg | Q9 | options | A | option-formula | 90×46 | 856 | L61 | 公式/符号片段（源图，未转写） |
| 52 | 052.jpg | Q9 | options | B | option-formula | 243×49 | 1950 | L61 | 公式/符号片段（源图，未转写） |
| 53 | 053.jpg | Q9 | options | C | option-formula | 78×41 | 888 | L61 | 公式/符号片段（源图，未转写） |
| 54 | 054.jpg | Q9 | options | D | option-formula | 109×44 | 1098 | L61 | 公式/符号片段（源图，未转写） |
| 55 | 055.jpg | Q10 | stem | — | stem-formula | 143×62 | 1304 | L65 | 公式/符号片段（源图，未转写） |
| 56 | 056.jpg | Q10 | stem | — | stem-figure | 465×178 | 10108 | L65 | 据图面：锂与液氨反应实验装置图（分液漏斗盛浓氨水，滴入碱石灰；经干燥管进入干冰-丙酮… |
| 57 | 057.jpg | Q10 | options | A | option-formula | 77×45 | 828 | L65 | 公式/符号片段（源图，未转写） |
| 58 | 058.jpg | Q10 | options | C | option-formula | 62×43 | 741 | L65 | 公式/符号片段（源图，未转写） |
| 59 | 059.jpg | Q10 | options | D | option-formula | 380×60 | 2910 | L65 | 公式/符号片段（源图，未转写） |
| 60 | 060.jpg | Q10 | analysis | — | analysis-formula | 118×47 | 1168 | L69 | 公式/符号片段（源图，未转写） |
| 61 | 061.jpg | Q10 | analysis | — | analysis-formula | 369×59 | 2531 | L69 | 公式/符号片段（源图，未转写） |
| 62 | 062.jpg | Q11 | stem | — | stem-formula | 57×44 | 775 | L69 | 公式/符号片段（源图，未转写） |
| 63 | 063.jpg | Q11 | stem | — | stem-formula | 97×42 | 853 | L69 | 公式/符号片段（源图，未转写） |
| 64 | 064.jpg | Q11 | stem | — | stem-figure | 440×108 | 7558 | L69 | 据图面：Au–Cu 合金的三种晶胞结构图（I/II/III；图例：实心球 Au、空心… |
| 65 | 065.jpg | Q11 | options | A | option-formula | 52×42 | 770 | L69 | 公式/符号片段（源图，未转写） |
| 66 | 066.jpg | Q11 | options | B | option-formula | 48×53 | 629 | L69 | 公式/符号片段（源图，未转写） |
| 67 | 067.jpg | Q11 | options | C | option-formula | 232×44 | 1837 | L69 | 公式/符号片段（源图，未转写） |
| 68 | 068.jpg | Q11 | options | D | option-formula | 58×44 | 675 | L69 | 公式/符号片段（源图，未转写） |
| 69 | 069.jpg | Q11 | options | D | option-formula | 54×56 | 684 | L69 | 公式/符号片段（源图，未转写） |
| 70 | 070.jpg | Q11 | analysis | — | analysis-formula | 290×31 | 1952 | L70 | 公式/符号片段（源图，未转写） |
| 71 | 071.jpg | Q11 | analysis | — | analysis-formula | 47×72 | 698 | L72 | 公式/符号片段（源图，未转写） |
| 72 | 072.jpg | Q11 | analysis | — | analysis-formula | 87×31 | 732 | L72 | 公式/符号片段（源图，未转写） |
| 73 | 073.jpg | Q11 | analysis | — | analysis-formula | 129×29 | 1019 | L73 | 公式/符号片段（源图，未转写） |
| 74 | 074.jpg | Q11 | analysis | — | analysis-formula | 129×29 | 1019 | L73 | 公式/符号片段（源图，未转写） |
| 75 | 075.jpg | Q11 | analysis | — | analysis-formula | 144×40 | 1148 | L73 | 公式/符号片段（源图，未转写） |
| 76 | 076.jpg | Q11 | analysis | — | analysis-formula | 144×40 | 1147 | L73 | 公式/符号片段（源图，未转写） |
| 77 | 077.jpg | Q11 | analysis | — | analysis-formula | 129×29 | 1019 | L73 | 公式/符号片段（源图，未转写） |
| 78 | 078.jpg | Q12 | stem | — | stem-formula | 50×56 | 673 | L73 | 公式/符号片段（源图，未转写） |
| 79 | 079.jpg | Q12 | stem | — | stem-formula | 48×58 | 677 | L73 | 公式/符号片段（源图，未转写） |
| 80 | 080.jpg | Q12 | stem | — | stem-figure | 407×185 | 5902 | L73 | 据图面：O₈ 分子的平行六面体结构示意图（8 个 O 原子位于平行六面体顶点，以实线… |
| 81 | 081.jpg | Q12 | options | A | option-formula | 50×56 | 673 | L73 | 公式/符号片段（源图，未转写） |
| 82 | 082.jpg | Q12 | options | B | option-formula | 48×58 | 677 | L73 | 公式/符号片段（源图，未转写） |
| 83 | 083.jpg | Q12 | options | C | option-formula | 50×56 | 673 | L73 | 公式/符号片段（源图，未转写） |
| 84 | 084.jpg | Q12 | options | C | option-formula | 48×58 | 677 | L73 | 公式/符号片段（源图，未转写） |
| 85 | 085.jpg | Q12 | options | D | option-formula | 48×58 | 677 | L73 | 公式/符号片段（源图，未转写） |
| 86 | 086.jpg | Q12 | analysis | — | analysis-formula | 34×46 | 528 | L74 | 公式/符号片段（源图，未转写） |
| 87 | 087.jpg | Q12 | analysis | — | analysis-formula | 34×46 | 528 | L76 | 公式/符号片段（源图，未转写） |
| 88 | 088.jpg | Q12 | analysis | — | analysis-formula | 40×52 | 551 | L76 | 公式/符号片段（源图，未转写） |
| 89 | 089.jpg | Q12 | analysis | — | analysis-formula | 34×46 | 528 | L77 | 公式/符号片段（源图，未转写） |
| 90 | 090.jpg | Q12 | analysis | — | analysis-formula | 40×52 | 551 | L77 | 公式/符号片段（源图，未转写） |
| 91 | 091.jpg | Q12 | analysis | — | analysis-formula | 40×52 | 551 | L77 | 公式/符号片段（源图，未转写） |
| 92 | 092.jpg | Q12 | analysis | — | analysis-formula | 34×46 | 528 | L77 | 公式/符号片段（源图，未转写） |
| 93 | 093.jpg | Q13 | stem | — | stem-formula | 73×55 | 818 | L77 | 公式/符号片段（源图，未转写） |
| 94 | 094.jpg | Q13 | stem | — | stem-formula | 145×47 | 1523 | L77 | 公式/符号片段（源图，未转写） |
| 95 | 095.jpg | Q13 | stem | — | stem-formula | 26×38 | 509 | L77 | 公式/符号片段（源图，未转写） |
| 96 | 096.jpg | Q13 | stem | — | stem-formula | 388×52 | 3129 | L77 | 公式/符号片段（源图，未转写） |
| 97 | 097.jpg | Q13 | stem | — | stem-formula | 245×38 | 2084 | L77 | 公式/符号片段（源图，未转写） |
| 98 | 098.jpg | Q13 | stem | — | stem-formula | 265×56 | 2404 | L77 | 公式/符号片段（源图，未转写） |
| 99 | 099.jpg | Q13 | stem | — | stem-formula | 252×52 | 2174 | L77 | 公式/符号片段（源图，未转写） |
| 100 | 100.jpg | Q13 | stem | — | stem-figure | 274×174 | 7016 | L77 | 据图面：铅物种分布图（横轴 pH 约 4—10，纵轴 δ/% 约 0—100；曲线标… |
| 101 | 101.jpg | Q13 | options | A | option-formula | 117×53 | 1235 | L77 | 公式/符号片段（源图，未转写） |
| 102 | 102.jpg | Q13 | options | A | option-formula | 235×78 | 2277 | L77 | 公式/符号片段（源图，未转写） |
| 103 | 103.jpg | Q13 | options | B | option-formula | 238×48 | 2130 | L77 | 公式/符号片段（源图，未转写） |
| 104 | 104.jpg | Q13 | options | B | option-formula | 367×67 | 2932 | L77 | 公式/符号片段（源图，未转写） |
| 105 | 105.jpg | Q13 | options | C | option-formula | 83×52 | 955 | L77 | 公式/符号片段（源图，未转写） |
| 106 | 106.jpg | Q13 | options | C | option-formula | 740×71 | 6834 | L77 | 公式/符号片段（源图，未转写） |
| 107 | 107.jpg | Q13 | options | D | option-formula | 71×51 | 866 | L77 | 公式/符号片段（源图，未转写） |
| 108 | 108.jpg | Q13 | options | D | option-formula | 153×45 | 1447 | L77 | 公式/符号片段（源图，未转写） |
| 109 | 109.jpg | Q13 | options | D | option-formula | 102×55 | 1125 | L77 | 公式/符号片段（源图，未转写） |
| 110 | 110.jpg | Q13 | analysis | — | analysis-formula | 116×44 | 999 | L78 | 公式/符号片段（源图，未转写） |
| 111 | 111.jpg | Q13 | analysis | — | analysis-formula | 166×50 | 1521 | L78 | 公式/符号片段（源图，未转写） |
| 112 | 112.jpg | Q13 | analysis | — | analysis-formula | 266×50 | 1988 | L78 | 公式/符号片段（源图，未转写） |
| 113 | 113.jpg | Q13 | analysis | — | analysis-formula | 647×89 | 5983 | L78 | 公式/符号片段（源图，未转写） |
| 114 | 114.jpg | Q13 | analysis | — | analysis-formula | 189×45 | 1512 | L79 | 公式/符号片段（源图，未转写） |
| 115 | 115.jpg | Q13 | analysis | — | analysis-formula | 108×44 | 1119 | L79 | 公式/符号片段（源图，未转写） |
| 116 | 116.jpg | Q13 | analysis | — | analysis-formula | 295×52 | 2724 | L79 | 公式/符号片段（源图，未转写） |
| 117 | 117.jpg | Q13 | analysis | — | analysis-formula | 292×52 | 2101 | L79 | 公式/符号片段（源图，未转写） |
| 118 | 118.jpg | Q13 | analysis | — | analysis-formula | 816×45 | 5682 | L80 | 公式/符号片段（源图，未转写） |
| 119 | 119.jpg | Q13 | analysis | — | analysis-formula | 174×48 | 1469 | L80 | 公式/符号片段（源图，未转写） |
| 120 | 120.jpg | Q13 | analysis | — | analysis-formula | 762×49 | 5683 | L80 | 公式/符号片段（源图，未转写） |
| 121 | 121.jpg | Q13 | analysis | — | analysis-formula | 686×49 | 5093 | L80 | 公式/符号片段（源图，未转写） |
| 122 | 122.jpg | Q13 | analysis | — | analysis-formula | 119×51 | 1320 | L81 | 公式/符号片段（源图，未转写） |
| 123 | 123.jpg | Q13 | analysis | — | analysis-formula | 87×43 | 920 | L81 | 公式/符号片段（源图，未转写） |
| 124 | 124.jpg | Q13 | analysis | — | analysis-formula | 489×95 | 4532 | L81 | 公式/符号片段（源图，未转写） |
| 125 | 125.jpg | Q13 | analysis | — | analysis-formula | 117×50 | 1291 | L81 | 公式/符号片段（源图，未转写） |
| 126 | 126.jpg | Q13 | analysis | — | analysis-formula | 102×44 | 1116 | L81 | 公式/符号片段（源图，未转写） |
| 127 | 127.jpg | Q13 | analysis | — | analysis-formula | 91×39 | 871 | L81 | 公式/符号片段（源图，未转写） |
| 128 | 128.jpg | Q13 | analysis | — | analysis-formula | 134×46 | 1357 | L81 | 公式/符号片段（源图，未转写） |
| 129 | 129.jpg | Q14 | stem | — | stem-formula | 80×48 | 948 | L81 | 公式/符号片段（源图，未转写） |
| 130 | 130.jpg | Q14 | stem | — | stem-formula | 107×42 | 1163 | L81 | 公式/符号片段（源图，未转写） |
| 131 | 131.jpg | Q14 | stem | — | stem-formula | 108×49 | 1122 | L81 | 公式/符号片段（源图，未转写） |
| 132 | 132.jpg | Q14 | stem | — | stem-formula | 64×39 | 803 | L81 | 公式/符号片段（源图，未转写） |
| 133 | 133.jpg | Q14 | stem | — | stem-formula | 43×48 | 594 | L81 | 公式/符号片段（源图，未转写） |
| 134 | 134.jpg | Q14 | stem | — | stem-formula | 61×42 | 780 | L81 | 公式/符号片段（源图，未转写） |
| 135 | 135.jpg | Q14 | stem | — | stem-formula | 72×38 | 952 | L81 | 公式/符号片段（源图，未转写） |
| 136 | 136.jpg | Q14 | stem | — | stem-formula | 138×47 | 1435 | L81 | 公式/符号片段（源图，未转写） |
| 137 | 137.jpg | Q14 | stem | — | stem-formula | 440×49 | 3532 | L81 | 公式/符号片段（源图，未转写） |
| 138 | 138.jpg | Q14 | stem | — | stem-formula | 58×56 | 733 | L81 | 公式/符号片段（源图，未转写） |
| 139 | 139.jpg | Q14 | stem | — | stem-formula | 405×60 | 2856 | L81 | 公式/符号片段（源图，未转写） |
| 140 | 140.jpg | Q14 | stem | — | stem-figure | 576×233 | 16034 | L81 | 据图面：电化学装置原理图（外接电源；左侧 PbCu 电极浸于 H₂SO₄ 溶液，右侧… |
| 141 | 141.jpg | Q14 | options | A | option-formula | 109×63 | 1142 | L81 | 公式/符号片段（源图，未转写） |
| 142 | 142.jpg | Q14 | options | B | option-formula | 336×51 | 2948 | L81 | 公式/符号片段（源图，未转写） |
| 143 | 143.jpg | Q14 | options | B | option-formula | 155×55 | 1435 | L81 | 公式/符号片段（源图，未转写） |
| 144 | 144.jpg | Q14 | options | C | option-equation | 758×60 | 5481 | L81 | 公式/符号片段（源图，未转写） |
| 145 | 145.jpg | Q14 | options | D | option-equation | 659×67 | 6583 | L81 | 公式/符号片段（源图，未转写） |
| 146 | 146.jpg | Q14 | analysis | — | analysis-formula | 76×34 | 822 | L81 | 公式/符号片段（源图，未转写） |
| 147 | 147.jpg | Q14 | analysis | — | analysis-structure | 156×105 | 1259 | L81 | 据图面：二维键线结构式（HO–C(=O)–C(=O)–OH 形态，草酸类二羧酸骨架）… |
| 148 | 148.jpg | Q14 | analysis | — | analysis-formula | 141×56 | 1328 | L81 | 公式/符号片段（源图，未转写） |
| 149 | 149.jpg | Q14 | analysis | — | analysis-structure | 193×93 | 1520 | L81 | 据图面：二维结构式（HO–C(=O)–CH₂–N⁺H₃ 形态的氨基酸两性离子）；未逐… |
| 150 | 150.jpg | Q14 | analysis | — | analysis-structure | 211×117 | 2027 | L81 | 据图面：二维键线结构式（HO–C(=O)–C(=O)–OH 形态，草酸类二羧酸骨架）… |
| 151 | 151.jpg | Q14 | analysis | — | analysis-equation | 329×68 | 2447 | L81 | 公式/符号片段（源图，未转写） |
| 152 | 152.jpg | Q14 | analysis | — | analysis-structure | 177×105 | 1227 | L81 | 据图面：二维结构式（HO–C(=O)–CH₂–N⁺H₃ 形态的氨基酸两性离子）；未逐… |
| 153 | 153.jpg | Q14 | analysis | — | analysis-formula | 145×48 | 1051 | L81 | 公式/符号片段（源图，未转写） |
| 154 | 154.jpg | Q14 | analysis | — | analysis-formula | 190×50 | 2142 | L81 | 公式/符号片段（源图，未转写） |
| 155 | 155.jpg | Q14 | analysis | — | analysis-formula | 216×53 | 1856 | L81 | 公式/符号片段（源图，未转写） |
| 156 | 156.jpg | Q14 | analysis | — | analysis-equation | 889×73 | 7380 | L81 | 公式/符号片段（源图，未转写） |
| 157 | 157.jpg | Q14 | analysis | — | analysis-formula | 81×33 | 765 | L82 | 公式/符号片段（源图，未转写） |
| 158 | 158.jpg | Q14 | analysis | — | analysis-formula | 79×50 | 829 | L82 | 公式/符号片段（源图，未转写） |
| 159 | 159.jpg | Q14 | analysis | — | analysis-formula | 107×32 | 953 | L82 | 公式/符号片段（源图，未转写） |
| 160 | 160.jpg | Q14 | analysis | — | analysis-formula | 127×34 | 1091 | L82 | 公式/符号片段（源图，未转写） |
| 161 | 161.jpg | Q14 | analysis | — | analysis-formula | 120×41 | 1070 | L83 | 公式/符号片段（源图，未转写） |
| 162 | 162.jpg | Q14 | analysis | — | analysis-formula | 86×41 | 821 | L83 | 公式/符号片段（源图，未转写） |
| 163 | 163.jpg | Q14 | analysis | — | analysis-formula | 106×48 | 1077 | L85 | 公式/符号片段（源图，未转写） |
| 164 | 164.jpg | Q14 | analysis | — | analysis-formula | 152×42 | 1405 | L85 | 公式/符号片段（源图，未转写） |
| 165 | 165.jpg | Q14 | analysis | — | analysis-formula | 601×44 | 4219 | L85 | 公式/符号片段（源图，未转写） |
| 166 | 166.jpg | Q15 | stem | — | stem-figure | 432×173 | 11632 | L85 | 据图面：纳米“分子客车”结构示意图（上下两层平行的环状分子骨架，顶部标注横向尺寸 2… |
| 167 | 167.jpg | Q15 | stem | — | stem-figure | 613×177 | 10583 | L85 | 据图面：三种芳烃与“分子客车”的结合常数表（表头：芳烃、结构、结合常数；列为芘 38… |
| 168 | 168.jpg | Q16 | stem | — | stem-formula | 247×63 | 2397 | L89 | 公式/符号片段（源图，未转写） |
| 169 | 169.jpg | Q16 | stem | — | stem-figure | 576×112 | 9698 | L89 | 据图面：从铝硅酸盐提取铍的工艺流程图（Be₃Al₂(SiO₃)₆ → 热熔冷却 → … |
| 170 | 170.jpg | Q16 | stem | — | stem-formula | 514×74 | 4221 | L89 | 公式/符号片段（源图，未转写） |
| 171 | 171.jpg | Q16 | stem | — | stem-formula | 78×64 | 871 | L91 | 公式/符号片段（源图，未转写） |
| 172 | 172.jpg | Q16 | stem | — | stem-formula | 78×64 | 871 | L95 | 公式/符号片段（源图，未转写） |
| 173 | 173.jpg | Q16 | stem | — | stem-formula | 72×56 | 786 | L95 | 公式/符号片段（源图，未转写） |
| 174 | 174.jpg | Q16 | stem | — | stem-formula | 206×48 | 2025 | L97 | 公式/符号片段（源图，未转写） |
| 175 | 175.jpg | Q16 | stem | — | stem-formula | 144×51 | 1431 | L101 | 公式/符号片段（源图，未转写） |
| 176 | 176.jpg | Q16 | stem | — | stem-formula | 49×43 | 686 | L101 | 公式/符号片段（源图，未转写） |
| 177 | 177.jpg | Q16 | stem | — | stem-formula | 46×41 | 648 | L101 | 公式/符号片段（源图，未转写） |
| 178 | 178.jpg | Q16 | stem | — | stem-formula | 49×44 | 681 | L101 | 公式/符号片段（源图，未转写） |
| 179 | 179.jpg | Q16 | stem | — | stem-formula | 46×41 | 648 | L101 | 公式/符号片段（源图，未转写） |
| 180 | 180.jpg | Q16 | stem | — | stem-formula | 43×39 | 648 | L101 | 公式/符号片段（源图，未转写） |
| 181 | 181.jpg | Q16 | stem | — | stem-formula | 150×37 | 1239 | L101 | 公式/符号片段（源图，未转写） |
| 182 | 182.jpg | Q16 | answer | — | answer-orbital | 97×141 | 1350 | L103 | 据图面：1s 轨道表示式（方框内一对自旋相反的箭头 ↑↓，框下标注 1s） |
| 183 | 183.jpg | Q16 | answer | — | answer-formula | 755×43 | 5671 | L109 | 公式/符号片段（源图，未转写） |
| 184 | 184.jpg | Q16 | answer | — | answer-formula | 241×44 | 2148 | L113 | 公式/符号片段（源图，未转写） |
| 185 | 185.jpg | Q16 | analysis | — | analysis-formula | 55×34 | 539 | L115 | 公式/符号片段（源图，未转写） |
| 186 | 186.jpg | Q16 | analysis | — | analysis-formula | 72×47 | 677 | L115 | 公式/符号片段（源图，未转写） |
| 187 | 187.jpg | Q16 | analysis | — | analysis-orbital | 65×113 | 912 | L115 | 据图面：1s 轨道表示式（方框内一对自旋相反的箭头 ↑↓，框下标注 1s） |
| 188 | 188.jpg | Q16 | analysis | — | analysis-formula | 63×49 | 694 | L119 | 公式/符号片段（源图，未转写） |
| 189 | 189.jpg | Q16 | analysis | — | analysis-formula | 61×50 | 687 | L119 | 公式/符号片段（源图，未转写） |
| 190 | 190.jpg | Q16 | analysis | — | analysis-formula | 67×43 | 736 | L119 | 公式/符号片段（源图，未转写） |
| 191 | 191.jpg | Q16 | analysis | — | analysis-formula | 57×34 | 650 | L119 | 公式/符号片段（源图，未转写） |
| 192 | 192.jpg | Q16 | analysis | — | analysis-formula | 60×49 | 717 | L121 | 公式/符号片段（源图，未转写） |
| 193 | 193.jpg | Q16 | analysis | — | analysis-formula | 68×56 | 716 | L121 | 公式/符号片段（源图，未转写） |
| 194 | 194.jpg | Q16 | analysis | — | analysis-formula | 81×46 | 864 | L121 | 公式/符号片段（源图，未转写） |
| 195 | 195.jpg | Q16 | analysis | — | analysis-formula | 155×42 | 1322 | L125 | 公式/符号片段（源图，未转写） |
| 196 | 196.jpg | Q17 | stem | — | stem-formula | 116×60 | 1242 | L125 | 公式/符号片段（源图，未转写） |
| 197 | 197.jpg | Q17 | stem | — | stem-formula | 83×60 | 965 | L125 | 公式/符号片段（源图，未转写） |
| 198 | 198.jpg | Q17 | stem | — | stem-formula | 570×64 | 4809 | L125 | 公式/符号片段（源图，未转写） |
| 199 | 199.jpg | Q17 | stem | — | stem-formula | 554×64 | 4530 | L125 | 公式/符号片段（源图，未转写） |
| 200 | 200.jpg | Q17 | stem | — | stem-formula | 83×60 | 965 | L127 | 公式/符号片段（源图，未转写） |
| 201 | 201.jpg | Q17 | stem | — | stem-formula | 164×65 | 1609 | L129 | 公式/符号片段（源图，未转写） |
| 202 | 202.jpg | Q17 | stem | — | stem-formula | 174×81 | 2130 | L129 | 公式/符号片段（源图，未转写） |
| 203 | 203.jpg | Q17 | stem | — | stem-formula | 65×59 | 840 | L129 | 公式/符号片段（源图，未转写） |
| 204 | 204.jpg | Q17 | stem | — | stem-formula | 67×51 | 890 | L129 | 公式/符号片段（源图，未转写） |
| 205 | 205.jpg | Q17 | stem | — | stem-figure | 599×263 | 16071 | L129 | 据图面：图1 lgK 与 T 的关系曲线（横轴 T/K 约 1200—2000，纵轴… |
| 206 | 206.jpg | Q17 | stem | — | stem-formula | 498×52 | 4345 | L129 | 公式/符号片段（源图，未转写） |
| 207 | 207.jpg | Q17 | stem | — | stem-formula | 72×51 | 799 | L129 | 公式/符号片段（源图，未转写） |
| 208 | 208.jpg | Q17 | stem | — | stem-formula | 60×44 | 673 | L129 | 公式/符号片段（源图，未转写） |
| 209 | 209.jpg | Q17 | stem | — | stem-formula | 71×36 | 867 | L129 | 公式/符号片段（源图，未转写） |
| 210 | 210.jpg | Q17 | stem | — | stem-formula | 45×47 | 621 | L129 | 公式/符号片段（源图，未转写） |
| 211 | 211.jpg | Q17 | stem | — | stem-formula | 28×78 | 614 | L129 | 公式/符号片段（源图，未转写） |
| 212 | 212.jpg | Q17 | stem | — | stem-formula | 71×36 | 867 | L129 | 公式/符号片段（源图，未转写） |
| 213 | 213.jpg | Q17 | stem | — | stem-formula | 45×47 | 621 | L129 | 公式/符号片段（源图，未转写） |
| 214 | 214.jpg | Q17 | stem | — | stem-formula | 94×42 | 962 | L131 | 公式/符号片段（源图，未转写） |
| 215 | 215.jpg | Q17 | stem | — | stem-formula | 44×35 | 592 | L131 | 公式/符号片段（源图，未转写） |
| 216 | 216.jpg | Q17 | stem | — | stem-formula | 72×55 | 806 | L131 | 公式/符号片段（源图，未转写） |
| 217 | 217.jpg | Q17 | stem | — | stem-formula | 94×42 | 954 | L131 | 公式/符号片段（源图，未转写） |
| 218 | 218.jpg | Q17 | stem | — | stem-formula | 50×52 | 726 | L131 | 公式/符号片段（源图，未转写） |
| 219 | 219.jpg | Q17 | stem | — | stem-formula | 99×37 | 1049 | L131 | 公式/符号片段（源图，未转写） |
| 220 | 220.jpg | Q17 | answer | — | answer-formula | 446×41 | 3220 | L133 | 公式/符号片段（源图，未转写） |
| 221 | 221.jpg | Q17 | answer | — | answer-formula | 66×50 | 727 | L135 | 公式/符号片段（源图，未转写） |
| 222 | 222.jpg | Q17 | answer | — | answer-formula | 66×46 | 669 | L135 | 公式/符号片段（源图，未转写） |
| 223 | 223.jpg | Q17 | answer | — | answer-formula | 66×46 | 669 | L135 | 公式/符号片段（源图，未转写） |
| 224 | 224.jpg | Q17 | answer | — | answer-formula | 65×41 | 772 | L137 | 公式/符号片段（源图，未转写） |
| 225 | 225.jpg | Q17 | answer | — | answer-formula | 90×56 | 894 | L137 | 公式/符号片段（源图，未转写） |
| 226 | 226.jpg | Q17 | answer | — | answer-formula | 481×45 | 3506 | L137 | 公式/符号片段（源图，未转写） |
| 227 | 227.jpg | Q17 | answer | — | answer-formula | 146×90 | 1690 | L137 | 公式/符号片段（源图，未转写） |
| 228 | 228.jpg | Q17 | analysis | — | analysis-formula | 446×41 | 3220 | L139 | 公式/符号片段（源图，未转写） |
| 229 | 229.jpg | Q17 | analysis | — | analysis-formula | 77×56 | 787 | L139 | 公式/符号片段（源图，未转写） |
| 230 | 230.jpg | Q17 | analysis | — | analysis-formula | 84×54 | 907 | L139 | 公式/符号片段（源图，未转写） |
| 231 | 231.jpg | Q17 | analysis | — | analysis-formula | 444×70 | 3121 | L139 | 公式/符号片段（源图，未转写） |
| 232 | 232.jpg | Q17 | analysis | — | analysis-formula | 452×52 | 3626 | L141 | 公式/符号片段（源图，未转写） |
| 233 | 233.jpg | Q17 | analysis | — | analysis-formula | 293×65 | 2611 | L141 | 公式/符号片段（源图，未转写） |
| 234 | 234.jpg | Q17 | analysis | — | analysis-formula | 285×53 | 2112 | L141 | 公式/符号片段（源图，未转写） |
| 235 | 235.jpg | Q17 | analysis | — | analysis-formula | 277×57 | 2282 | L141 | 公式/符号片段（源图，未转写） |
| 236 | 236.jpg | Q17 | analysis | — | analysis-formula | 193×53 | 1518 | L141 | 公式/符号片段（源图，未转写） |
| 237 | 237.jpg | Q17 | analysis | — | analysis-formula | 97×48 | 1016 | L141 | 公式/符号片段（源图，未转写） |
| 238 | 238.jpg | Q17 | analysis | — | analysis-formula | 385×68 | 3217 | L141 | 公式/符号片段（源图，未转写） |
| 239 | 239.jpg | Q17 | analysis | — | analysis-formula | 157×45 | 1296 | L141 | 公式/符号片段（源图，未转写） |
| 240 | 240.jpg | Q17 | analysis | — | analysis-formula | 160×45 | 1294 | L141 | 公式/符号片段（源图，未转写） |
| 241 | 241.jpg | Q17 | analysis | — | analysis-formula | 68×42 | 761 | L143 | 公式/符号片段（源图，未转写） |
| 242 | 242.jpg | Q17 | analysis | — | analysis-formula | 68×42 | 761 | L143 | 公式/符号片段（源图，未转写） |
| 243 | 243.jpg | Q17 | analysis | — | analysis-formula | 128×53 | 1072 | L143 | 公式/符号片段（源图，未转写） |
| 244 | 244.jpg | Q17 | analysis | — | analysis-formula | 51×30 | 679 | L143 | 公式/符号片段（源图，未转写） |
| 245 | 245.jpg | Q17 | analysis | — | analysis-formula | 56×38 | 690 | L143 | 公式/符号片段（源图，未转写） |
| 246 | 246.jpg | Q17 | analysis | — | analysis-formula | 472×52 | 3521 | L143 | 公式/符号片段（源图，未转写） |
| 247 | 247.jpg | Q17 | analysis | — | analysis-formula | 60×47 | 618 | L143 | 公式/符号片段（源图，未转写） |
| 248 | 248.jpg | Q17 | analysis | — | analysis-formula | 123×65 | 1358 | L143 | 公式/符号片段（源图，未转写） |
| 249 | 249.jpg | Q17 | analysis | — | analysis-formula | 60×47 | 618 | L143 | 公式/符号片段（源图，未转写） |
| 250 | 250.jpg | Q18 | stem | — | stem-formula | 62×50 | 744 | L143 | 公式/符号片段（源图，未转写） |
| 251 | 251.jpg | Q18 | stem | — | stem-formula | 68×51 | 798 | L143 | 公式/符号片段（源图，未转写） |
| 252 | 252.jpg | Q18 | stem | — | stem-formula | 84×49 | 1003 | L143 | 公式/符号片段（源图，未转写） |
| 253 | 253.jpg | Q18 | stem | — | stem-formula | 181×72 | 1797 | L143 | 公式/符号片段（源图，未转写） |
| 254 | 254.jpg | Q18 | stem | — | stem-formula | 161×68 | 1745 | L143 | 公式/符号片段（源图，未转写） |
| 255 | 255.jpg | Q18 | stem | — | stem-formula | 177×53 | 1766 | L143 | 公式/符号片段（源图，未转写） |
| 256 | 256.jpg | Q18 | stem | — | stem-formula | 183×65 | 1807 | L143 | 公式/符号片段（源图，未转写） |
| 257 | 257.jpg | Q18 | stem | — | stem-formula | 177×56 | 1461 | L145 | 公式/符号片段（源图，未转写） |
| 258 | 258.jpg | Q18 | stem | — | stem-formula | 101×52 | 1058 | L145 | 公式/符号片段（源图，未转写） |
| 259 | 259.jpg | Q18 | stem | — | stem-figure | 82×134 | 986 | L145 | 据图面：实验仪器图（带塞圆底烧瓶，选项 a）；未转写文字 |
| 260 | 260.jpg | Q18 | stem | — | stem-figure | 66×164 | 1126 | L145 | 据图面：实验仪器图（带塞容量瓶，选项 b）；未转写文字 |
| 261 | 261.jpg | Q18 | stem | — | stem-figure | 42×150 | 577 | L145 | 据图面：实验仪器图（胶头滴管，选项 c）；未转写文字 |
| 262 | 262.jpg | Q18 | stem | — | stem-figure | 60×138 | 689 | L145 | 据图面：实验仪器图（试管，选项 d）；未转写文字 |
| 263 | 263.jpg | Q18 | stem | — | stem-figure | 665×223 | 16423 | L145 | 据图面：实验 I/II/III 三栏实验表（上行操作示意、下行现象：实验I无明显变化… |
| 264 | 264.jpg | Q18 | stem | — | stem-formula | 194×63 | 1855 | L147 | 公式/符号片段（源图，未转写） |
| 265 | 265.jpg | Q18 | stem | — | stem-formula | 75×43 | 786 | L147 | 公式/符号片段（源图，未转写） |
| 266 | 266.jpg | Q18 | stem | — | stem-formula | 90×44 | 963 | L147 | 公式/符号片段（源图，未转写） |
| 267 | 267.jpg | Q18 | stem | — | stem-formula | 189×74 | 1825 | L147 | 公式/符号片段（源图，未转写） |
| 268 | 268.jpg | Q18 | stem | — | stem-formula | 81×47 | 908 | L147 | 公式/符号片段（源图，未转写） |
| 269 | 269.jpg | Q18 | stem | — | stem-formula | 76×44 | 803 | L147 | 公式/符号片段（源图，未转写） |
| 270 | 270.jpg | Q18 | stem | — | stem-formula | 622×55 | 4971 | L149 | 公式/符号片段（源图，未转写） |
| 271 | 271.jpg | Q18 | stem | — | stem-formula | 79×55 | 725 | L149 | 公式/符号片段（源图，未转写） |
| 272 | 272.jpg | Q18 | stem | — | stem-formula | 82×70 | 802 | L149 | 公式/符号片段（源图，未转写） |
| 273 | 273.jpg | Q18 | stem | — | stem-formula | 86×48 | 878 | L149 | 公式/符号片段（源图，未转写） |
| 274 | 274.jpg | Q18 | stem | — | stem-figure | 393×149 | 7058 | L149 | 据图面：实验 IV 流程图（A 管新制 1 mol·L⁻¹ 钴配合物溶液，慢慢加入稀… |
| 275 | 275.jpg | Q18 | answer | — | answer-formula | 82×70 | 822 | L155 | 公式/符号片段（源图，未转写） |
| 276 | 276.jpg | Q18 | answer | — | answer-formula | 58×52 | 649 | L155 | 公式/符号片段（源图，未转写） |
| 277 | 277.jpg | Q18 | answer | — | answer-formula | 575×58 | 4023 | L155 | 公式/符号片段（源图，未转写） |
| 278 | 278.jpg | Q18 | answer | — | answer-formula | 84×52 | 850 | L155 | 公式/符号片段（源图，未转写） |
| 279 | 279.jpg | Q18 | answer | — | answer-formula | 64×54 | 676 | L155 | 公式/符号片段（源图，未转写） |
| 280 | 280.jpg | Q18 | answer | — | answer-formula | 692×60 | 4818 | L155 | 公式/符号片段（源图，未转写） |
| 281 | 281.jpg | Q18 | answer | — | answer-formula | 413×74 | 3253 | L155 | 公式/符号片段（源图，未转写） |
| 282 | 282.jpg | Q18 | answer | — | answer-formula | 84×60 | 751 | L157 | 公式/符号片段（源图，未转写） |
| 283 | 283.jpg | Q18 | answer | — | answer-formula | 82×64 | 770 | L157 | 公式/符号片段（源图，未转写） |
| 284 | 284.jpg | Q18 | answer | — | answer-formula | 80×65 | 766 | L157 | 公式/符号片段（源图，未转写） |
| 285 | 285.jpg | Q18 | answer | — | answer-formula | 184×65 | 1639 | L157 | 公式/符号片段（源图，未转写） |
| 286 | 286.jpg | Q18 | answer | — | answer-formula | 80×65 | 766 | L157 | 公式/符号片段（源图，未转写） |
| 287 | 287.jpg | Q18 | answer | — | answer-formula | 141×58 | 1301 | L157 | 公式/符号片段（源图，未转写） |
| 288 | 288.jpg | Q18 | answer | — | answer-formula | 179×70 | 1632 | L157 | 公式/符号片段（源图，未转写） |
| 289 | 289.jpg | Q18 | answer | — | answer-formula | 170×63 | 1544 | L157 | 公式/符号片段（源图，未转写） |
| 290 | 290.jpg | Q18 | answer | — | answer-formula | 191×54 | 1662 | L157 | 公式/符号片段（源图，未转写） |
| 291 | 291.jpg | Q18 | answer | — | answer-formula | 199×76 | 1838 | L157 | 公式/符号片段（源图，未转写） |
| 292 | 292.gif | Q18 | answer | — | answer-formula | 375×28 | 3849 | L159 | 公式/符号片段（源图，未转写） |
| 293 | 293.jpg | Q18 | answer | — | answer-formula | 710×72 | 6350 | L159 | 公式/符号片段（源图，未转写） |
| 294 | 294.jpg | Q18 | analysis | — | analysis-formula | 189×62 | 2113 | L163 | 公式/符号片段（源图，未转写） |
| 295 | 295.jpg | Q18 | analysis | — | analysis-formula | 76×53 | 884 | L163 | 公式/符号片段（源图，未转写） |
| 296 | 296.jpg | Q18 | analysis | — | analysis-formula | 186×55 | 1682 | L163 | 公式/符号片段（源图，未转写） |
| 297 | 297.jpg | Q18 | analysis | — | analysis-formula | 74×52 | 829 | L163 | 公式/符号片段（源图，未转写） |
| 298 | 298.jpg | Q18 | analysis | — | analysis-formula | 510×46 | 3550 | L163 | 公式/符号片段（源图，未转写） |
| 299 | 299.jpg | Q18 | analysis | — | analysis-formula | 75×43 | 816 | L163 | 公式/符号片段（源图，未转写） |
| 300 | 300.jpg | Q18 | analysis | — | analysis-formula | 66×63 | 761 | L163 | 公式/符号片段（源图，未转写） |
| 301 | 301.jpg | Q18 | analysis | — | analysis-formula | 91×52 | 985 | L163 | 公式/符号片段（源图，未转写） |
| 302 | 302.jpg | Q18 | analysis | — | analysis-formula | 91×52 | 985 | L163 | 公式/符号片段（源图，未转写） |
| 303 | 303.jpg | Q18 | analysis | — | analysis-formula | 66×63 | 761 | L163 | 公式/符号片段（源图，未转写） |
| 304 | 304.jpg | Q18 | analysis | — | analysis-formula | 604×73 | 4762 | L163 | 公式/符号片段（源图，未转写） |
| 305 | 305.jpg | Q18 | analysis | — | analysis-formula | 91×52 | 985 | L163 | 公式/符号片段（源图，未转写） |
| 306 | 306.jpg | Q18 | analysis | — | analysis-formula | 66×63 | 763 | L163 | 公式/符号片段（源图，未转写） |
| 307 | 307.jpg | Q18 | analysis | — | analysis-formula | 74×52 | 830 | L163 | 公式/符号片段（源图，未转写） |
| 308 | 308.jpg | Q18 | analysis | — | analysis-formula | 66×63 | 761 | L163 | 公式/符号片段（源图，未转写） |
| 309 | 309.jpg | Q18 | analysis | — | analysis-formula | 91×52 | 985 | L163 | 公式/符号片段（源图，未转写） |
| 310 | 310.jpg | Q18 | analysis | — | analysis-formula | 184×66 | 1684 | L163 | 公式/符号片段（源图，未转写） |
| 311 | 311.jpg | Q18 | analysis | — | analysis-formula | 184×66 | 1684 | L163 | 公式/符号片段（源图，未转写） |
| 312 | 312.jpg | Q18 | analysis | — | analysis-formula | 74×52 | 829 | L163 | 公式/符号片段（源图，未转写） |
| 313 | 313.jpg | Q18 | analysis | — | analysis-formula | 74×52 | 829 | L163 | 公式/符号片段（源图，未转写） |
| 314 | 314.jpg | Q18 | analysis | — | analysis-formula | 689×68 | 4951 | L163 | 公式/符号片段（源图，未转写） |
| 315 | 315.jpg | Q18 | analysis | — | analysis-formula | 494×92 | 4381 | L163 | 公式/符号片段（源图，未转写） |
| 316 | 316.jpg | Q18 | analysis | — | analysis-formula | 789×63 | 5780 | L165 | 公式/符号片段（源图，未转写） |
| 317 | 317.jpg | Q18 | analysis | — | analysis-formula | 461×44 | 4349 | L165 | 公式/符号片段（源图，未转写） |
| 318 | 318.jpg | Q19 | stem | — | stem-route-map | 576×268 | 10458 | L165 | Q19 合成路线图：A（丙酮）→HCN、催化剂→B（含 OH 与 CN）→Al₂O₃… |
| 319 | 319.jpg | Q19 | subQuestions | — | subquestion-example | 421×123 | 3131 | L175 | 题干（5）配图：已知信息——亚胺生成通式（C=O 与 R—NH₂ 生成 C=N—R） |
| 320 | 320.jpg | Q19 | subQuestions | — | subquestion-structure | 198×163 | 2103 | L175 | 题干（5）配图：E 在室温下主要生成的 G 的结构简式（含 C=C 双键与 NH 的… |
| 321 | 321.gif | Q19 | subQuestions | — | subquestion-formula | 152×48 | 1116 | L177 | 题干（6）配图：化合物 H 的分子式 C₁₀H₁₉NO₂ |
| 322 | 322.jpg | Q19 | answer | — | answer-equation | 960×224 | 7141 | L185 | 答案（4）配图：C→D 的化学方程式（甲基丙烯腈 + 乙酰乙酸乙酯，K₂CO₃ 条件… |
| 323 | 323.jpg | Q19 | answer | — | answer-structure | 264×168 | 1525 | L189 | 答案（6）②配图：化合物 H 的结构简式（六元环上连 —NH₂、—CH₃ 与 —CO… |
| 324 | 324.jpg | Q19 | analysis | — | analysis-structure | 262×206 | 2470 | L195 | 解析（5）配图：亚胺结构片段（六元环内含 C=N 双键，环上带 CH₃ 与 —COO… |
| 325 | 325.jpg | Q19 | analysis | — | analysis-pathway | 664×270 | 6552 | L197 | 解析（6）配图：不加酸时生成 H 的可能流程（6 个结构式依次转化） |

- 合计 **325 张 / 706,475 B**（323 jpg + 2 gif：292.gif、321.gif）；文件序列 001—325 连续唯一；与原始图库 `HB-016/ext` 及 5 个来源小样的 `assets/` 三方逐字节一致（sha256 + 字节数）。
- 宽高为独立重测值；所有图片在数据块中的引用顺序 = 001—325，无重无漏；页面 325 个 `<img>` 的 `width/height/alt` 与清单一致，325 个 `figcaption` = `file · W×H · 中文角色`。

## 四、源缺陷清单（93 条 = 卷级 1 + 题目级 92；全部原样保留只登记）

### 卷级（1 条，4 份重复去重）

| id | 范围 | where | kind | 文本 |
| --- | --- | --- | --- | --- |
| HB016-D0 | 卷级 | md front-matter / 说明行 | meta-inconsistent | 源 MD 头部 `images: 325`，而正文首行说明写「配图：0」（L21）；与实际 325 个图引用 / 325 张图不一致，属源元信息缺陷。本小样只登记，不改源。 |

### 题目级（92 条，逐题原样保留）

| 题 | # | id | where | kind | 文本 |
| ---: | ---: | --- | --- | --- | --- |
| Q1 | 1 | Q1-D1 | stem/options | placeholder-noise | 选项不是文本，原 Markdown 只有占位「AA BB CC DD」，真实选项表在 001.jpg（已按图显示，未把占位当选项文本）。 |
| Q1 | 2 | Q1-D2 | analysis D | ocr-glue | D 项「反应方程式为![图](002.jpg)个，硫磺被还原」中，图后紧跟的「个，」为图占位与正文粘连的噪声；按「保留源文」原样保留，未删改。 |
| Q1 | 3 | Q1-D3 | question boundary | boundary-glue | 题号/答案/解析标记与相邻题文粘连（「1题型…分值: 3分劳动人民…」「…正确故选C 2题型…」），已按切分正则剥离标记，题块纯净。 |
| Q2 | 1 | Q2-D1 | 题号边界 | boundary-glue | 「2题型：单选题\|分值: 3分」紧贴 Q1 解析末「…正确故选C 」之后，且标记后紧接题干「2024年5月8日…」（L33）；已按切分正则剥离题号标记，未改文字。 |
| Q2 | 2 | Q2-D2 | 答案/解析标记 | marker-glue | 「…的是（ ）A发蓝处理…D喷涂油漆正确答案D解析本题结合时事…」中「正确答案」「D」「解析」与选项 D、解析正文连续无分隔（L33）；解析末「…错误故选D」后又紧贴下一题标记；已按标记剥离。 |
| Q2 | 3 | Q2-D3 | 选项区 | inline-options | 选项 A–D 同行内联：「…（ ）A发蓝处理 B阳极氧化 C表面渗镀 D喷涂油漆」——选项号只有单字母（无「A.」「A、」），选项间仅以空格分隔（L33）；按行内选项拆四项，文字逐字保留。 |
| Q3 | 1 | Q3-D1 | 题号边界 | boundary-glue | 「3题型：单选题\|分值: 3分」紧贴 Q2 解析末「…错误故选D 」之后，标记后紧接「关于物质的分离、提纯…」（L37）；已剥离题号标记，未改文字。 |
| Q3 | 2 | Q3-D2 | 答案/解析标记 | marker-glue | 「…D重结晶法提纯含有少量食盐和泥沙的苯甲酸正确答案B解析本题考查了物质分离提纯的方法…」中「正确答案」「B」「解析」与选项 D、解析正文连续无分隔（L37）；已按标记剥离。 |
| Q3 | 3 | Q3-D3 | 选项区 | inline-options | 选项 A–D 同行内联且含图：A「蒸馏法分离![005]和![006]」、B「过滤法分离苯酚和![007]溶液」、C/D 纯文字，选项间仅以空格分隔、选项号只有单字母（L37）；按行内图文选项拆四项。 |
| Q4 | 1 | Q4-D1 | 题号边界 | boundary-glue | 「4题型：单选题\|分值: 3分」紧贴 Q3 解析末「…正确故选B 」之后，标记后紧接「化学用语可以表达化学过程…」（L41）；已剥离题号标记，未改文字。 |
| Q4 | 2 | Q4-D2 | 答案/解析标记 | marker-glue | 「…D制备芳纶纤维凯芙拉：![014]![015]正确答案B解析本题考查了化学用语的使用…」中「正确答案」「B」「解析」紧贴选项 D 末图与解析正文（L41）；已按标记剥离。 |
| Q4 | 3 | Q4-D3 | 选项区 | inline-options | 选项 A–D 同行内联且每项含图：A 含 008/009、B 含 010/011、C 含 012/013、D 含 014/015，选项间仅以空格分隔（L41）；按行内图文选项拆四项。 |
| Q5 | 1 | Q5-D1 | 题号边界 | boundary-glue | 「5题型：单选题\|分值: 3分」紧贴 Q4 解析末「…正确故选B 」之后，标记后紧接「基本概念和理论是化学思维的基石…」（L45）；已剥离题号标记，未改文字。 |
| Q5 | 2 | Q5-D2 | 答案/解析标记 | marker-glue | 「…D![020]杂化轨道由1个s轨道和3个p轨道混杂而成正确答案A解析本题考查了元素、原子和分子的相关理论…」中「正确答案」「A」「解析」连续无分隔（L45）；已按标记剥离。 |
| Q5 | 3 | Q5-D3 | 选项区 | inline-options | 选项 A–D 同行内联且含图：A 以图 ![018] 开头含 ![019]、D 含 ![020]，B/C 为纯文字，选项间仅以空格分隔（L45）；按行内图文选项拆四项。 |
| Q6 | 1 | Q6-D1 | 题号边界 | boundary-glue | 「6题型：单选题\|分值: 3分」紧贴 Q5 解析末「…正确故选A 」之后，标记后紧接「鹰爪甲素（如图）…」（L49）；已剥离题号标记，未改文字。 |
| Q6 | 2 | Q6-D2 | 答案/解析标记 | marker-glue | 「…D红外光谱中出现了![024]以上的吸收峰正确答案B解析本题考查了陌生有机化合物的结构和性质…」中「正确答案」「B」「解析」连续无分隔（L49）；已按标记剥离。 |
| Q6 | 3 | Q6-D3 | 选项区 | inline-options | 选项 A–D 同行内联且含图：B 含 ![023]、D 含 ![024]，选项间仅以空格分隔（L49）；按行内图文选项拆四项。 |
| Q6 | 4 | Q6-D4 | 题干/解析配图位置 | figure-position | 题干「…下列说法错误的是（ ）」后紧跟图 ![022]（鹰爪甲素结构式）且与选项 A 无分隔；解析 A 段末「…正确」后又紧跟图 ![025]（手性碳标注图）并带行尾空格（L49–L50）；按源顺序保留。 |
| Q6 | 5 | Q6-D5 | 解析 C | suspect-ocr-residue | 解析 C「…与鹰爪甲素中氢原子数不等额」中「不等额」疑为「不相等」或「不等」之误（L52）；源文如此，原样保留，待人工复核。 |
| Q7 | 1 | Q7-D1 | 题号边界 | boundary-glue | 「7题型：单选题\|分值: 3分」紧贴 Q6 解析末「…正确故选B 」之后，标记后紧接「过量![031]与以下![032]的溶液反应…」（L53）；已剥离题号标记，未改文字。 |
| Q7 | 2 | Q7-D2 | 答案/解析标记 | marker-glue | 「…AA BB CCDD正确答案A解析本题考查了化学方程式书写…」中「正确答案」「A」「解析」紧贴选项占位噪声与解析正文（L53）；已按标记剥离。 |
| Q7 | 3 | Q7-D3 | 选项区 | placeholder-noise | 选项不是文本：源文在题干图 ![033] 之后只有「AA BB CC DD」占位（L53），真实选项表在 033.jpg 中；本小样按图显示选项表，不把「AA BB CC DD」当选项文本。 |
| Q8 | 1 | Q8-D1 | 题号边界 | boundary-glue | 「8题型：单选题\|分值: 3分」紧贴 Q7 解析末「…正确故选A 」之后，标记后紧接「结构决定性质，性质决定用途…」（L57）；已剥离题号标记，未改文字。 |
| Q8 | 2 | Q8-D2 | 答案/解析标记 | marker-glue | 「…DD正确答案B解析本题考查了化学物质结构与性质的对应关系…」中「正确答案」「B」「解析」紧贴选项占位噪声与解析正文（L57）；已按标记剥离。 |
| Q8 | 3 | Q8-D3 | 选项区 | placeholder-noise | 选项不是文本：源文在题干图 ![046] 之后只有「AA BB CC DD」占位（L57），真实选项表在 046.jpg 中；本小样按图显示选项表，不把「AA BB CC DD」当选项文本。 |
| Q8 | 4 | Q8-D4 | 解析 D | suspect-ocr-residue | 解析 D「…在石墨的二维结构平面内，第个碳原子以C-C键与相邻的3个碳原子结合」中「第个碳原子」疑脱「一」字（L60）；源文如此，原样保留，待人工复核。 |
| Q9 | 1 | Q9-D1 | 题号边界 | boundary-glue | 「9题型：单选题\|分值: 3分」紧贴 Q8 解析末「…正确故选B 」之后，标记后紧接「主族元素W、X、Y、Z原子序数依次增大…」（L61）；已剥离题号标记，未改文字。 |
| Q9 | 2 | Q9-D2 | 答案/解析标记 | marker-glue | 「…D氧化物溶于水所得溶液的![054]正确答案D解析本题考查了元素推断…」中「正确答案」「D」「解析」紧贴选项 D 末图与解析正文（L61）；已按标记剥离。 |
| Q9 | 3 | Q9-D3 | 选项区 | inline-options | 选项 A–D 同行内联且每项末尾含图：A 含 ![051]、B 含 ![052]、C 含 ![053]、D 含 ![054]，选项间仅以空格分隔（L61）；按行内图文选项拆四项。 |
| Q9 | 4 | Q9-D4 | 解析首段 | paragraph-merged | 解析首段「本题考查了元素推断，及相应化合物的性质主族元素W、X、Y、Z…」中「性质」后缺标点，总评句与元素推断过程连排（L61）；原样保留。 |
| Q9 | 5 | Q9-D5 | 解析 A–D | suspect-ocr-residue | 解析中「所以Y是S，X是0」「4个0一共呈-8价」「H、0基态原子未成对电子数」「0元素」以数字 0 代 O，且 A 项「S元素颠覆性更强」疑为 OCR 残句（L61–L64）；源文如此，原样保留，待人工复核。 |
| Q10 | 1 | Q10-D1 | 题号边界 | boundary-glue | 「10题型：单选题\|分值: 3分」紧贴 Q9 解析末「…正确故选D 」之后，标记后紧接「碱金属的液氨溶液…」（L65）；已剥离题号标记，未改文字。 |
| Q10 | 2 | Q10-D2 | 答案/解析标记 | marker-glue | 「…D双口烧瓶中发生的变化是![059]正确答案C解析本题考查了实验装置设计及制备过程分析…」中「正确答案」「C」「解析」紧贴选项 D 末图与解析正文（L65）；已按标记剥离。 |
| Q10 | 3 | Q10-D3 | 题干 | sentence-punctuation-missing | 题干「…锂与液氨反应的装置如图（夹持装置略）下列说法错误的是（ ）」中「（夹持装置略）」后缺标点（L65）；原样保留。 |
| Q10 | 4 | Q10-D4 | 选项区 | inline-options | 选项 A–D 同行内联且含图：A 含 ![057]、C 含 ![058]、D 含 ![059]，选项间仅以空格分隔（L65）；按行内图文选项拆四项。 |
| Q11 | 1 | Q11-D1 | 题号边界 | boundary-glue | 「11题型：单选题\|分值: 3分」紧贴 Q10 解析末「…正确故选C 」之后，标记后紧接「黄金按质量分数分级…」（L69）；已剥离题号标记，未改文字。 |
| Q11 | 2 | Q11-D2 | 答案/解析标记 | marker-glue | 「…与![069]原子个数比依次为1：1、1：3、3：1正确答案C解析本题考查了晶胞结构及原子数目的计算方法…」中「正确答案」「C」「解析」连续无分隔（L69）；已按标记剥离。 |
| Q11 | 3 | Q11-D3 | 选项区 | inline-options | 选项 A–D 同行内联且含图：A 含 ![065]、B 含 ![066]、C 含 ![067]、D 含 ![068] 与 ![069]，选项间仅以空格分隔（L69）；按行内图文选项拆四项。 |
| Q11 | 4 | Q11-D4 | 选项与解析 | mixed-roman-latin | 选项与解析以罗马数字Ⅰ/Ⅱ/Ⅲ和拉丁字母 I 混排（如「AI为」「BⅡ中」「CI中」「DI、Ⅱ、Ⅲ中」），且选项号与内容首字母 I 直接相连（L69–L72）；源文如此，原样保留。 |
| Q12 | 1 | Q12-D1 | 题号边界 | boundary-glue | 「12题型：单选题\|分值: 3分」紧贴 Q11 解析末「…正确故选C 」之后，标记后紧接「![078]在超高压下转化为…」（L73）；已剥离题号标记，未改文字。 |
| Q12 | 2 | Q12-D2 | 答案/解析标记 | marker-glue | 「…D常压低温下![085]能稳定存在正确答案D解析本题给出了特定反应…」中「正确答案」「D」「解析」连续无分隔（L73）；已按标记剥离。 |
| Q12 | 3 | Q12-D3 | 选项区 | inline-options | 选项 A–D 同行内联且含图：A 含 ![081]、B 含 ![082]、C 含 ![083] 与 ![084]、D 含 ![085]；A 选项文字中「O8」为纯文本（L73）；按行内图文选项拆四项。 |
| Q12 | 4 | Q12-D4 | 解析 A/B | suspect-ocr-residue | 解析 A「![086]和0g是0元素形成的不同单质」、B「0g分子为平行六面体…0中存在两种氧氧键」以数字 0 代 O，且「O8」「0g」等纯文本与公式图混排（L74–L75）；源文如此，原样保留，待人工复核。 |
| Q13 | 1 | Q13-D1 | 题号边界 | boundary-glue | 「13题型：单选题\|分值: 3分」紧贴 Q12 解析末句「…错误故选D 」之后（L77），「14题型：单选题\|分值: 3分」紧贴 Q13 解析末「…正确故选C 」之后（L81）；已按切分正则剥离题号标记，未改文字。 |
| Q13 | 2 | Q13-D2 | 答案/解析标记 | marker-glue | 「正确答案C解析本题考查了…」中「正确答案」「C」「解析」与解析首字连续无分隔（L77）；已按标记剥离，答案字母取源「正确答案」字段。 |
| Q13 | 3 | Q13-D3 | 选项区 | inline-options | A–D 选项为行内图文混排：选项号只有单个字母（无「A.」「A、」标点），选项之间仅以一个空格分隔（「…![102] B![103]时，![104] C…」）；源文如此，按行内选项 A/B/C/D 四项解析，文字逐字保留。 |
| Q13 | 4 | Q13-D4 | 解析 A–D 段 | sentence-punctuation-missing | 解析 A/B/C/D 四段以「…正确」「…错误」收尾但均无句末标点（L78–L81），末段「…而溶解，正确故选C」中「故选C」与正文无分隔；原样保留。 |
| Q13 | 5 | Q13-D5 | 题干/选项交界 | figure-position | 题干「下列说法错误的是（ ）」后紧跟分布图 ![100] 无分隔符，随后才是选项 A（L77）；100 按源顺序归题面区末尾（36 图 = 题面 8 + 选项 9 + 解析 19）。 |
| Q13 | 6 | Q13-D6 | 解析 C 项 | text-image-mixed | 解析 C 项「…电荷守恒为![118]，pH=7时溶液中![119]，则![120]，那么![121]，错误」中「pH=7」以纯文本写出，同题其余量以图片给出（L80）；原样保留，未统一成图。 |
| Q14 | 1 | Q14-D1 | 题号边界 | boundary-glue | 「14题型：单选题\|分值: 3分」紧贴 Q13 解析末「…正确故选C 」之后（L81），「15题型：单选题\|分值: 3分」紧贴 Q14 解析末「…正确故选B 」之后（L85）；已按切分正则剥离题号标记，未改文字。 |
| Q14 | 2 | Q14-D2 | 答案/解析标记 | marker-glue | 「正确答案B解析本题考查了电解池有关概念及陌生方程式书写首先，…」——「正确答案」「B」「解析」与解析首句连续无分隔（L81）；已按标记剥离，答案字母取源「正确答案」字段。 |
| Q14 | 3 | Q14-D3 | 选项区 | option-separator-inconsistent | 选项分隔不一致：A 项「A电解一段时间后阳极区…」字母与汉字直接相连无空格，B、C 项前为一个空格（「…减小 B理论上…」「…解离 C阳极…」），D 项为空格加「D阴极区存在反应」（「…为![144] D阴极区…」）；源文如此，按行内选项 A/B/C/D 四项解析，文字逐字保留。 |
| Q14 | 4 | Q14-D4 | 解析首段 | sentence-punctuation-missing | 解析首段「本题考查了电解池有关概念及陌生方程式书写首先，有外接电源，…」中「书写」与「首先」之间缺标点（粘连）；原样保留，待人工复核。 |
| Q14 | 5 | Q14-D5 | 解析首段 | image-glue | 解析首段末「…①![150]、![151]![152]![153]阳极区反应物为![154]生成物为![155]方程式为②![156]」：![151]![152]![153] 三图连续相邻无文字、![153] 紧贴「阳极区」，「生成物为![155]」与「方程式为」之间无标点；原样保留。 |
| Q14 | 6 | Q14-D6 | 解析 A 项 | suspect-ocr-residue | 解析 A 项「阳极区消耗KOH溶液中的OH-共12mol，得到解离出的OH-共删除6mol，仍然是净减少6mol，正确」中「共删除6mol」疑为编辑/OCR 残留噪声，且「OH-」「12mol」以纯文本写出；原样保留，待人工复核。 |
| Q14 | 7 | Q14-D7 | 解析 C 项 | terse-analysis | 解析 C 项全句仅「C、见分析，正确」，无推导文本可供机检；源文如此，未臆补。 |
| Q14 | 8 | Q14-D8 | 题干/配图位置 | figure-position | 题干「电化学催化合成甘氨酸，原理如图，…」所述原理图 ![140] 实际排在「下列说法错误的是（ ）」之后、选项「A电解…」之前（L81）；按源顺序把 140 归题面区末尾（37 图 = 题面 12 + 选项 5 + 解析 20）。 |
| Q15 | 1 | Q15-D1 | 题号边界 | boundary-glue | 「15题型：单选题\|分值: 3分」紧贴 Q14 解析末「…正确故选B 」之后（L85）；「16题型：简答题\|分值: 13分」紧贴本节导语「…简答应写出文字说明、证明过程或演算步骤。」之后（L89）；已按切分正则剥离题号标记，未改文字。 |
| Q15 | 2 | Q15-D2 | 答案/解析标记 | marker-glue | 「…结合正确答案B解析本题通过提供新型有机分子…」中「正确答案」「B」「解析」与前后文连续无分隔（L85）；解析 D 末「…结合，正确故选B简答题（综合题）…」中「故选B」后紧贴「简答题（综合题）」大题导语（L89）；已按标记剥离并单列 paperSections，未改文字。 |
| Q15 | 3 | Q15-D3 | 选项区 | inline-options | 选项 A–D 同行内联：「…![166]![167]A芳烃与…超分子 B并四苯… C从分子… D芳烃元电子数…」——选项号只有单个字母（无「A.」「A、」），选项之间仅以一个空格分隔，且部分选项末尾有多余空格（L85）；按行内选项 A/B/C/D 拆四项，文字逐字保留。 |
| Q15 | 4 | Q15-D4 | 选项 D / 解析 D | suspect-ocr-residue | 选项 D「芳烃元电子数越多越有利于和“分子客车”的结合」中「元电子数」与解析 D「芘、并四苯、蔻中π电子数逐渐增多…芳烃π电子数越多」不一致，「元」疑为「π」的 OCR 误识；按保留源文原则原样保留，待人工复核。 |
| Q15 | 5 | Q15-D5 | 题干/配图位置 | figure-position | 题干「…下列说法错误的是（ ）」后紧跟图 ![166]（“分子客车”结构示意图）与表 ![167]（结合常数表）两张图，图与图、图与选项 A 之间无标点或换行分隔（L85）；按源顺序归题面区，未拆分。 |
| Q15 | 6 | Q15-D6 | 解析 A–D 段 | sentence-punctuation-missing | 解析首段「本题通过提供新型有机分子，考查了阅读和获取信息的能力」句末无标点且尾随两空格；解析 A/B/C/D 四段分别以「正确」「错误」「正确」「正确」收尾亦均无句末标点（L85–L89）；原样保留。 |
| Q15 | 7 | Q15-D7 | 大题导语 | section-heading-glue | 「简答题（综合题）本大题共55分。简答应写出文字说明、证明过程或演算步骤。」是卷面大题导语，却紧贴 Q15 解析 D 末「…正确故选B」之后、位于 Q15 题块源区间内（L89）；已单列 paperSections（Q15 后、Q16 前），不混入 Q15 解析。 |
| Q16 | 1 | Q16-D1 | 题号边界 | boundary-glue | 「16题型：简答题\|分值: 13分」紧贴 Q15 后的大题导语「…简答应写出文字说明、证明过程或演算步骤。」之后（L89）；「17题型：简答题\|分值: 14分」紧贴 Q16 解析（6）末图 ![195] 之后（L125）；已按切分正则剥离题号标记，未改文字。 |
| Q16 | 2 | Q16-D2 | 答案/解析标记 | marker-glue | 「…其化学式为______________________。正确答案」中「正确答案」紧贴题干（6）末句（L101）；答案（6）「![184]解析」中「解析」紧贴答案图 ![184]（L113）；已按标记剥离，未改文字。 |
| Q16 | 3 | Q16-D3 | 参考答案（1）（6） | answer-image-only | 参考答案（1）只有图 ![182]（1s 轨道表示式）、（6）只有图 ![184]（配合物化学式），无文字答案（L103、L113）；源文如此，未臆补文字。 |
| Q16 | 4 | Q16-D4 | 解析（1）（4）（6） | sentence-punctuation-missing | 解析（1）「基态![185]电子排布为![186]，由泡利原理得为![187]」以图收尾无句末标点；解析（4）「…可以在反萃取分液步再利用」以「再利用」收尾无标点；解析（6）「…Be与Be之间总共有六个![195]」以图收尾无标点（L115、L121、L125）；原样保留。 |
| Q16 | 5 | Q16-D5 | 解析（4）（6） | suspect-ocr-residue | 解析（4）「可以在反萃取分液步再利用」疑脱「骤」字（应为「反萃取分液步骤」）；解析（6）「四面体中心只有一个0」把 O 原子写作数字「0」；源文如此，原样保留，待人工复核。 |
| Q16 | 6 | Q16-D6 | 题干（4） | multi-blank-subquestion | 题干（4）在同一小问内并列两个空（「化学方程式______________________。」与「“滤液2”可以进入______步骤再利用。」），答案以「![183]；反萃取分液」对应两空（L97、L109）；原样保留，未拆成两小问。 |
| Q17 | 1 | Q17-D1 | 题号边界 | boundary-glue | 「17题型：简答题\|分值: 14分」紧贴 Q16 解析末图 ![195] 之后（L125）；「18题型：简答题\|分值: 14分」紧贴 Q17 解析末句「…所以化学反应速率不变。」之后（L143）；已按切分正则剥离题号标记，未改文字。 |
| Q17 | 2 | Q17-D2 | 答案/解析标记 | marker-glue | 「…其原因是______________________。正确答案」中「正确答案」紧贴题干末句（L131）；答案末「…所以化学反应速率不变解析」中「解析」紧贴答案末字（L137）；已按标记剥离，未改文字。 |
| Q17 | 3 | Q17-D3 | 题干反应式 | inline-equation-glue | 「反应I：![198]反应II：![199]」中两反应式图片与「反应II」之间无标点或换行分隔（L125）；原样保留。 |
| Q17 | 4 | Q17-D4 | 配图位置 | figure-position | 图1（lgK 与 T 关系曲线）与图2（BaC₂产率与时间关系曲线）合为一张图 ![205]（599×263，含「图1」「图2」两子图），排在（2）中「见图1」之后；但（3）才引用图2，图2 实际位于（2）的配图处（L127–L129）；按源顺序归题面区，未拆分。 |
| Q17 | 5 | Q17-D5 | 小问编号 | subquestion-numbering | 题干（2）只列①、②两小问，而参考答案（2）与解析（2）均出现①、②、③三条（解析③为「K只受温度影响…改变客积…」）；源文小问编号不一致，原样保留，未补写题干。 |
| Q17 | 6 | Q17-D6 | OCR/文字 | suspect-ocr-residue | 「反应、Ⅱ的…」（缺「I」）、「只发生反应1」（「1」疑为「I」）、「改变客积」（疑为「容积」）、「己全部消耗」（疑为「已全部消耗」）；源文如此，原样保留，待人工复核。 |
| Q17 | 7 | Q17-D7 | 答案（3） | answer-numbering-glue | 参考答案（3）「①![224]②速率不变至![225]产率接近100%③容器中只有反应Ⅱ：![226]…」中「①」「②」「③」连续排布、图与文字之间无标点或换行（L133–L135）；原样保留。 |
| Q18 | 1 | Q18-D1 | 题号边界 | boundary-glue | 「18题型：简答题\|分值: 14分」紧贴 Q17 解析末句（L143）；「19题型：简答题\|分值: 14分」紧贴 Q18 解析末图 ![317] 之后（L165）；已按切分正则剥离题号标记，未改文字。 |
| Q18 | 2 | Q18-D2 | 答案/解析标记 | marker-glue | 「…的分子式分别为___________、___________。正确答案」中「正确答案」紧贴题干（L151）；答案末「…②![293]解析」中「解析」紧贴答案图（L159）；已按标记剥离，未改文字。 |
| Q18 | 3 | Q18-D3 | 配图位置 | figure-position | 实验 I–III 三栏实验表 ![263]（665×223）直接排在（1）器材选项「d．![262]」之后无分隔符，且无「图」编号或引出语；按源顺序归题面区，未移位。 |
| Q18 | 4 | Q18-D4 | 实验编号 | experiment-numbering-conflict | 题干开头称「室温下进行了实验I~IV」，（4）却称「实验V中，A到B…」；图 ![274] 图题为「实验 IV」，（4）所述 A→B→C 流程实为实验 IV，源文实验编号前后不一致（L145、L151、L155）；原样保留，待人工复核。 |
| Q18 | 5 | Q18-D5 | 解析（3） | analysis-missing | 参考答案列有（1）（2）（3）（4），但「解析」部分只有（1）（2）（4），缺（3）的解析（L159–L165）；未臆补，已在页面显式提示。 |
| Q18 | 6 | Q18-D6 | 答案（3）/解析（2）标点 | punctuation-glue | 答案（3）末句「…因此，上述反应能够正向进行.」以英文句点收尾；「导致![288]几乎不能转化为![289]这样使得…」图后缺标点，且「分别与![284]配位时」前文重复「配位时」；解析（2）末「…离子方程式为![314]、![315].」亦用英文句点（L155、L157、L163）；原样保留。 |
| Q18 | 7 | Q18-D7 | 解析（2） | text-image-mixed | 解析（2）中「CoSO4溶液中存在大量的…」「30%的…」「32：3」等以纯文本写出，同题其余化学式多为图片；源文混排如此，未统一改写。 |
| Q19 | 1 | Q19-D1 | analysis | missing-analysis | 解析只给出（2）（3）（5）（6），缺（1）（4）的解析；源文如此，未臆补。 |
| Q19 | 2 | Q19-D2 | analysis (5) | suspect-ocr-term | 「容易发生垂排反应生成有机物G」中「垂排」疑为「重排」的 OCR 误识；按「保留源文」原样保留，请人工复核。 |
| Q19 | 3 | Q19-D3 | answer (6) / analysis (6) | ocr-duplicate | 「氰基与氢气发生加成反应生成亚胺结构生成的亚胺结构更易被还原成氨基」重复「生成亚胺结构」，且「促进反应的 发生」夹有空格；原样保留。 |
| Q19 | 4 | Q19-D4 | analysis (2) | ocr-space | 解析（2）「生成有 机玻璃」「a 聚丙烯酸乙二醇酯」等夹有 OCR 空格；原样保留。 |
| Q19 | 5 | Q19-D5 | answer (4) | image-only-answer | 答案（4）只有结构式图片 322.jpg，没有文字；解析（4）缺失（见 Q19-D1）。 |
| Q19 | 6 | Q19-D6 | question boundary | boundary-glue | 题号标记「19题型：简答题\|分值: 14分」紧跟上一题（Q18）解析文字与 317.jpg 之后，答案（6）末尾又紧跟「正确答案」、答案（4）② 后紧跟「解析」；已按标记剥离，未改文字。 |
| Q19 | 7 | Q19-D7 | md front-matter | meta-inconsistent | 源 MD 头部写「配图：0」，实际本卷 325 张图片且有 325 个图引用；属源元信息缺陷。 |

- 逐题条数：Q1=3、Q2=3、Q3=3、Q4=3、Q5=3、Q6=5、Q7=3、Q8=4、Q9=5、Q10=4、Q11=4、Q12=4、Q13=6、Q14=8、Q15=7、Q16=6、Q17=7、Q18=7、Q19=7；93 个 ID 唯一。
- 卷级 D0 文本：源 MD 头部 `images: 325`，而正文首行说明写「配图：0」（L21）；与实际 325 个图引用 / 325 张图不一致，属源元信息缺陷。本小样只登记，不改源。

## 五、待人工复核（47 项，覆盖 317/325 图）

- 合计 **47 项**：单图 31 项 + 批量组 16 项（286 张）；并集覆盖 **317/325** 图，单图与批量组无重叠。
- 未列入复核的 8 张：**001.jpg、318.jpg、319.jpg、320.jpg、321.gif、322.jpg、323.jpg、325.jpg**（沿用 `v35-化学2024小样` 原始标记，未新增判定）。
- 说明：Q1 小样的 2 条单图复核条目原始只有 `file/reason`，没有 `kind` 字段；合并原样保留，不补写（页面按原样显示）。

| # | 题 | 类型 | 文件 / 范围 | kind | reason |
| ---: | ---: | --- | --- | --- | --- |
| 1 | Q1 | 单图 | 002.jpg | （源无 kind 字段） | 仅按源文上下文标注为「D 项火药反应方程式」，未做文字转写校核；图已原样保留显示。 |
| 2 | Q2 | 批量组 | 003.jpg—004.jpg（2 张） | formula-fragments | 公式/符号片段未逐张转写：本题 2 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。 |
| 3 | Q3 | 批量组 | 005.jpg—007.jpg（3 张） | formula-fragments | 公式/符号片段未逐张转写：本题 3 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。 |
| 4 | Q4 | 单图 | 013.jpg | figure | 图/结构/装置/模型图：alt 为「据图面」描述，未逐字或逐原子转写，需人工复核。 |
| 5 | Q4 | 批量组 | 008.jpg—017.jpg（9 张） | formula-fragments | 公式/符号片段未逐张转写：本题 9 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。 |
| 6 | Q5 | 批量组 | 018.jpg—021.jpg（4 张） | formula-fragments | 公式/符号片段未逐张转写：本题 4 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。 |
| 7 | Q6 | 单图 | 022.jpg | figure | 图/结构/装置/模型图：alt 为「据图面」描述，未逐字或逐原子转写，需人工复核。 |
| 8 | Q6 | 单图 | 025.jpg | figure | 图/结构/装置/模型图：alt 为「据图面」描述，未逐字或逐原子转写，需人工复核。 |
| 9 | Q6 | 批量组 | 023.jpg—030.jpg（7 张） | formula-fragments | 公式/符号片段未逐张转写：本题 7 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。 |
| 10 | Q7 | 单图 | 033.jpg | options-table | 选项表：alt 为「据图面」描述，未逐格逐式转写核对，需人工复核。 |
| 11 | Q7 | 批量组 | 031.jpg—045.jpg（14 张） | formula-fragments | 公式/符号片段未逐张转写：本题 14 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。 |
| 12 | Q8 | 单图 | 046.jpg | options-table | 选项表：alt 为「据图面」描述，未逐格逐式转写核对，需人工复核。 |
| 13 | Q8 | 单图 | 047.jpg | structure | 二维结构式：alt 为「据图面」描述，未逐原子转写，需人工复核。 |
| 14 | Q8 | 单图 | 048.jpg | figure | 图/结构/装置/模型图：alt 为「据图面」描述，未逐字或逐原子转写，需人工复核。 |
| 15 | Q8 | 批量组 | 049.jpg—049.jpg（1 张） | formula-fragments | 公式/符号片段未逐张转写：本题 1 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。 |
| 16 | Q9 | 单图 | 050.jpg | figure | 图/结构/装置/模型图：alt 为「据图面」描述，未逐字或逐原子转写，需人工复核。 |
| 17 | Q9 | 批量组 | 051.jpg—054.jpg（4 张） | formula-fragments | 公式/符号片段未逐张转写：本题 4 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。 |
| 18 | Q10 | 单图 | 056.jpg | figure | 图/结构/装置/模型图：alt 为「据图面」描述，未逐字或逐原子转写，需人工复核。 |
| 19 | Q10 | 批量组 | 055.jpg—061.jpg（6 张） | formula-fragments | 公式/符号片段未逐张转写：本题 6 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。 |
| 20 | Q11 | 单图 | 064.jpg | figure | 图/结构/装置/模型图：alt 为「据图面」描述，未逐字或逐原子转写，需人工复核。 |
| 21 | Q11 | 批量组 | 062.jpg—077.jpg（15 张） | formula-fragments | 公式/符号片段未逐张转写：本题 15 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。 |
| 22 | Q12 | 单图 | 080.jpg | figure | 图/结构/装置/模型图：alt 为「据图面」描述，未逐字或逐原子转写，需人工复核。 |
| 23 | Q12 | 批量组 | 078.jpg—092.jpg（14 张） | formula-fragments | 公式/符号片段未逐张转写：本题 14 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。 |
| 24 | Q13 | 单图 | 100.jpg | figure | 图/装置图：alt 为「据图面」描述，未逐点/逐字转写，需人工复核。 |
| 25 | Q13 | 批量组 | 093.jpg—128.jpg（35 张） | formula-fragments | 高图题公式片段未逐张转写：本题 35 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。 |
| 26 | Q14 | 单图 | 140.jpg | figure | 图/装置图：alt 为「据图面」描述，未逐点/逐字转写，需人工复核。 |
| 27 | Q14 | 单图 | 147.jpg | structure | 结构式：alt 为「据图面」描述，未逐原子转写，需人工复核。 |
| 28 | Q14 | 单图 | 149.jpg | structure | 结构式：alt 为「据图面」描述，未逐原子转写，需人工复核。 |
| 29 | Q14 | 单图 | 150.jpg | structure | 结构式：alt 为「据图面」描述，未逐原子转写，需人工复核。 |
| 30 | Q14 | 单图 | 152.jpg | structure | 结构式：alt 为「据图面」描述，未逐原子转写，需人工复核。 |
| 31 | Q14 | 批量组 | 129.jpg—165.jpg（32 张） | formula-fragments | 高图题公式片段未逐张转写：本题 32 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。 |
| 32 | Q15 | 单图 | 166.jpg | figure | 图/表/流程图：alt 为「据图面」描述，未逐字转写，需人工复核。 |
| 33 | Q15 | 单图 | 167.jpg | figure | 图/表/流程图：alt 为「据图面」描述，未逐字转写，需人工复核。 |
| 34 | Q16 | 单图 | 169.jpg | figure | 图/表/流程图：alt 为「据图面」描述，未逐字转写，需人工复核。 |
| 35 | Q16 | 单图 | 182.jpg | orbital-diagram | 轨道表示式：alt 为「据图面」描述，未逐笔转写，需人工复核。 |
| 36 | Q16 | 单图 | 187.jpg | orbital-diagram | 轨道表示式：alt 为「据图面」描述，未逐笔转写，需人工复核。 |
| 37 | Q16 | 批量组 | 168.jpg—195.jpg（25 张） | formula-fragments | 公式/符号片段未逐张转写：本题 25 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。 |
| 38 | Q17 | 单图 | 205.jpg | figure | 图/装置图/仪器图/实验表：alt 为「据图面」描述，未逐字转写，需人工复核。 |
| 39 | Q17 | 批量组 | 196.jpg—249.jpg（53 张） | formula-fragments | 高图题公式片段未逐张转写：本题 53 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。 |
| 40 | Q18 | 单图 | 259.jpg | figure | 图/装置图/仪器图/实验表：alt 为「据图面」描述，未逐字转写，需人工复核。 |
| 41 | Q18 | 单图 | 260.jpg | figure | 图/装置图/仪器图/实验表：alt 为「据图面」描述，未逐字转写，需人工复核。 |
| 42 | Q18 | 单图 | 261.jpg | figure | 图/装置图/仪器图/实验表：alt 为「据图面」描述，未逐字转写，需人工复核。 |
| 43 | Q18 | 单图 | 262.jpg | figure | 图/装置图/仪器图/实验表：alt 为「据图面」描述，未逐字转写，需人工复核。 |
| 44 | Q18 | 单图 | 263.jpg | figure | 图/装置图/仪器图/实验表：alt 为「据图面」描述，未逐字转写，需人工复核。 |
| 45 | Q18 | 单图 | 274.jpg | figure | 图/装置图/仪器图/实验表：alt 为「据图面」描述，未逐字转写，需人工复核。 |
| 46 | Q18 | 批量组 | 250.jpg—317.jpg（62 张） | formula-fragments | 高图题公式片段未逐张转写：本题 62 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。 |
| 47 | Q19 | 单图 | 324.jpg | （源无 kind 字段） | 解析（5）亚胺结构片段字迹较细，alt 按图面描述，未作正式转写校核；图已原样保留显示。 |

## 六、产物

| 路径 | 说明 | 字节 | sha256 |
| --- | --- | ---: | --- |
| `data/question-sample-v1.json` | 合并数据（schema p209/question-sample/v1，version v1-fullpaper） | 401532 | `97d5d2b9f6b01efdc48ebb8cbb794909c8ebea8fc5006ebe29bfbc422c75187b` |
| `index.html` | 离线单文件页面（内联 CSS/JS，无外链） | 176601 | `330c30a448bafa27d4cf35da8a91d8247097ee41c4540c498766607f3ddc116d` |
| `assets/` | 325 张原图原样拷贝（合计 706,475 B；git 忽略留本地） | 706,475 | —（325 张，已并入 E1/verify） |
| `scripts/build.mjs` | 确定性构建脚本：读 5 小样 → 合并数据 / 重拷 325 图 / 渲染页面 | 30717 | `ab39ae498cc5ad3996b2762ad6cef8a605989b389f5ded44c01feb0677dc022a` |
| `scripts/verify.mjs` | 83 条断言 + E1 证据检查 + 确定性重跑 | 37827 | `f3b41b0c8b062b4d7af4b7f778616cb98c9052c3ccb20d55c099b81693b4ee02` |
| `scripts/write-readme.mjs` | 从数据与报告生成本 README | 26994 | `cc61e71e0e1a655177046e47601a87060a33fcd1f586f05e26aa183f7013fd42` |
| `reports/verify-report.json` | 验收报告（83/83 PASS） | 24117 | `005a678cb73dfbdf2871b7f7ed10cccd7cd8e7065dfdae48d0b014b385e319cd` |
| `reports/edge-q1.png` | Edge 证据：Q1 题面态（含单选题导语 + 选项表） | 266545 | `f200caa6dd69ecc12fd30923d6dbed865dae317bafe3bdc637e50fe4c182d441` |
| `reports/edge-q16.png` | Edge 证据：Q16 题面态（含简答题导语 + 长题干） | 442606 | `c2f090bf6eb8b534e187c0104080a4a4eecb5d19b75bcf95afa89a50a12bc364` |
| `reports/edge-q19-answers.png` | Edge 证据：Q19 答案态（6 小问 + 参考答案/解析 + 缺口提示） | 559320 | `cabd95eaf20a73763c8ec5148c3317ae02a9a15e2ed5431730a8e2d169c665f4` |
| `reports/edge-all-top.png` | Edge 证据：全部视图顶部（整卷导航 + 导语 + Q1/Q2 开头） | 322809 | `af140fe82e9e01ed20182877355ad9b84ca638b7a9832f9dfe67b93669f2ae95` |

- 页面四张截图尺寸：edge-q1.png（1100×1072 · 266545 B）、edge-q16.png（1100×2964 · 442606 B）、edge-q19-answers.png（1100×3740 · 559320 B）、edge-all-top.png（1100×1800 · 322809 B）。
- 隔离边界：本目录是本轮唯一写入目录；5 个 v35 小样、源 MD、源图库、正式三源均未改。

## 七、验收命令与实跑输出

```powershell
Set-Location "E:\高中系统工程"
node "学业工作台/盘点/项目体系/回执/P-209/隔离试跑/v36-化学2024整卷合并/scripts/build.mjs"
node "学业工作台/盘点/项目体系/回执/P-209/隔离试跑/v36-化学2024整卷合并/scripts/verify.mjs"
node "学业工作台/盘点/项目体系/回执/P-209/隔离试跑/v36-化学2024整卷合并/scripts/write-readme.mjs"
```

### 实跑输出（最近一次）

```text
P209_HB016_FULLPAPER_BUILD OK
data    …\v36-化学2024整卷合并\data\question-sample-v1.json 97d5d2b9f6b01efd questions 19 images 325 assetsCopied 325
html    …\v36-化学2024整卷合并\index.html 330c30a448bafa27
paper   choice=15/45 free=4/55 total=100
stats   {"textBlocks":482,"textChars":8383,"defects":93,"reviewEntries":47,"reviewCovered":317,"uncovered":8}
P209_HB016_FULLPAPER_VERIFY PASS 83/83
evidence: E1 整卷合并 Edge 无头渲染证据图（edge-q1.png:PASS, edge-q16.png:PASS, edge-q19-answers.png:PASS, edge-all-top.png:PASS）
```

### 83 条断言分组（全部 PASS）

| 组 | 条数 | 通过 | 断言编号/名称前缀 |
| --- | ---: | ---: | --- |
| 源冻结与卷面元数据 | 5 | 5 | 01、02、03、04、05 |
| 逐题与来源小样深度相等（Q1—Q19） | 19 | 19 | Q01—Q19 |
| 题型/答案/小问结构/解析缺口/选项模型 | 6 | 6 | 06、07、08、09、10、11 |
| 逐题清单图数与连续性（IMG-Q1—Q19） | 19 | 19 | Q01—Q19 |
| 清单/资产/块引图/尺寸/字节/role | 10 | 10 | 12、13、14、15、16、17、18、19、20、21 |
| 文本统计/源缺陷/待复核/stats | 5 | 5 | 22、23、24、25、26 |
| 大题导语/合并来源/合并说明 | 3 | 3 | 27、28、29 |
| HTML 结构/导航/图序/双态/hash/离线/端题 | 15 | 15 | 30、31、32、33、34、35、36、37、38、39、40、41、42、43、44 |
| 确定性（两次重建联合哈希一致） | 1 | 1 | 45 |
| **合计** | **83** | **83** | 明细见 `reports/verify-report.json`（classified=83） |

说明：`reports/verify-report.json` 的 `checks` 保留每条断言的完整名称、pass 与 detail；`summary` 记录逐题图数/计数/文本字数/缺陷/复核/role 分布与数据、页面 sha256。

### Edge 无头截图命令（可复跑）

```powershell
$dir = "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v36-化学2024整卷合并"
$base = ([Uri](Resolve-Path "$dir\index.html").Path).AbsoluteUri
$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
$prof = Join-Path $env:TEMP "edge-p209-v36-repro"
& $edge --headless=new --disable-gpu --hide-scrollbars --no-first-run --user-data-dir="$prof" --window-size=1100,1800 --virtual-time-budget=4000 --screenshot="$dir\reports\edge-q1.png" ($base + "#q1")
& $edge --headless=new --disable-gpu --hide-scrollbars --no-first-run --user-data-dir="$prof" --window-size=1100,6500 --virtual-time-budget=4000 --screenshot="$dir\reports\edge-q16.png" ($base + "#q16")
& $edge --headless=new --disable-gpu --hide-scrollbars --no-first-run --user-data-dir="$prof" --window-size=1100,9000 --virtual-time-budget=4000 --screenshot="$dir\reports\edge-q19-answers.png" ($base + "#q19-a")
& $edge --headless=new --disable-gpu --hide-scrollbars --no-first-run --user-data-dir="$prof" --window-size=1100,1800 --virtual-time-budget=4000 --screenshot="$dir\reports\edge-all-top.png" ($base + "#all")
```

- 截后处理：`edge-q1.png` 裁至 1100×1072、`edge-q16.png` 裁至 1100×2964、`edge-q19-answers.png` 裁至 1100×3740（裁掉底部空白、保留内容与页脚）；`edge-all-top.png` 保留 1100×1800 视口顶部。
- 目检结论：Q1 显示单选题导语 + image-table 001.jpg 选项表且不显示 AA BB CC DD 占位；Q16 显示简答题导语与 14 张题面图（答案区隐藏）；Q19 答案态显示 6 个小问、参考答案/解析与「缺（1）（4）」缺口提示；全部视图顶部导航 20 项（全部 + Q1—Q19）齐全、Q1 与 Q2 开头正常。

## 八、判断与下一步建议

1. **整卷入口已成形**：19 题 325 图在单一离线页内按源顺序完整呈现，双态、hash 路由、题号导航、两条大题导语、Q19 小问对象渲染、Q18/Q19 解析缺口提示均可用；`data/question-sample-v1.json` 可作为后续整卷接入的数据候选。
2. **小问 schema 不统一是首要待决**：Q19 用 `subQuestions: [{no, blocks}]`，Q16—Q18 用 `subquestions: [string]` 且正文扁平；本页已兼容两种形态但下游工具（判分、错题回炉、检索）需要统一适配。**建议**：在 D4 / schema 裁定中决定是否统一为对象数组（或双写适配层），本窗不代裁、不改写来源题。
3. **复核与缺口仍待内容侧处理**：8 张未列入复核（001/318/319/320/321/322/323/325）、Q18 缺（3）解析、Q19 缺（1）（4）解析、Q19 无 `answerKind` 字段，均为来源小样原始状态；本窗原样保留，建议内容 owner/教师复核后按流程回写，不在隔离小样内臆补。
4. **公式未转写**：325 张图均未做公式文字转写（含 251 张左右公式片段）；若后续需要全文搜索/自动判分，需另立「公式转写单」，不要在本页硬编码转写文本。
5. **待用户拍板（未代裁）**：D1（v33 78 edits 回写正式三源，推荐 A）、D2（13 条 pending 按 fixRoute 交内容 owner/教师，推荐 A）、D3（范围外联动卡并入 v34，推荐 A）、D4（2024 化学整卷铺开；本轮已完成合并小样，后续是否升正式样例位/接入与 schema 统一仍待定）、D5（0276 改名并入 0286，推荐②）；另 `p209/question-sample/v1` 是否升正式 schema 与正式存放位未定。
6. **推荐下一步（等用户口令，不自动做）**：先保留本 v36 隔离目录作验收样板；如用户同意，再在独立任务中处理 schema 统一适配与正式接入评估；不自动部署、不打包、不改正式三源。

## 九、借鉴与复用说明

- **复用本工程既有资产**：5 个 v35 小样（数据冻结哈希、题对象与图片逐字节复用）；CSS/JS 双态模板与 hash 路由沿用 `v35-化学2024Q15Q16` / `v35-化学2024Q2Q12` 的离线单页写法；Q19 旧 `subQuestions` 渲染参考 `v35-化学2024小样`。
- **外部开源借鉴**：本轮未引入外部库/外部代码；仅使用本机 Node.js 标准库与 Microsoft Edge 无头截图，许可无新增约束。来源 URL/仓库：无（已查无额外引入必要，沿用工程内模板）。
- **可复用产物**：`scripts/build.mjs`（合并 + 冻结基线校验 + 确定性地重拷贝/渲染）、`scripts/verify.mjs`（83 条断言 + 证据检查 + 两次重建哈希比对）、`scripts/write-readme.mjs`（数据/报告驱动 README 生成）；后续各科整卷可复用同一脚本骨架。

---

| 字段 | 内容 |
| --- | --- |
| 已用编号 | P-209 · v36-化学2024整卷合并（隔离试跑，不占正式版本号） |
| 已定粒度 | 19 题逐题对象与来源小样深度相等；325 图逐字节/尺寸核验；卷级 2 导语、93 缺陷、47 复核项、9 字段 stats |
| 已用词表 | `p209/question-sample/v1` · `v1-fullpaper` · `mergeSources` · `paperSections` · `mergeNotes` · `subQuestions` / `subquestions` · `analysisGapNote` · `missingAnalysisItems` · `needsHumanReview` · 隔离试跑 |
| 已定边界 | 在内＝本目录构建/验收/README/证据/回执/台账/Git；在外＝正式三源、应用、法、项目总表、P-200、部署打包、D1—D5 代裁 |
| 对齐声明 | 2027-01-01 用户「继续」推进 P-209；沿用 5 个小样只读合并，不重做内容；所有新增仅落本目录与共享留痕文件；验收 83/83 PASS + E1 4 图 PASS |
