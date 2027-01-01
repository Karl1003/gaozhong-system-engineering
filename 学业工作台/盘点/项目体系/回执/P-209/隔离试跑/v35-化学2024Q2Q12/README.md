# P-209 · v35 化学 Q2—Q12 小样：2024 湖北化学 HB-016 · Q2—Q12（11 题 90 图）图文混排小样

> 位置：`回执/P-209/隔离试跑/v35-化学2024Q2Q12/`（只写本目录；未改 `v35-化学2024小样/`（Q1+Q19）、`v35-化学2024高图题/`（Q13+Q14）、`v35-化学2024Q15Q16/`、`v35-化学2024简答高图题/`（Q17+Q18）、任何正式三源、`content`、应用、法、项目总表与 P-200）
> 结论：**通过（49/49，E1 证据 PASS）**——11 道单选题（每题 3 分，Q2—Q12）共 90 图，按「题面 → 选项 → 答案 → 解析」保序转写；文本块去图去标记后与源段**逐字一致**（11 题合计 3860 字，squash 后）；**源缺陷 42 条（卷级 1 + 各题 41）如实登记、原样保留不臆补**；**待人工复核 22 项（11 张单图 + 11 组 79 张公式片段），覆盖 90/90 张图**；Q2 为行内文字选项，Q3—Q6/Q9—Q12 为行内图文选项，Q7/Q8 为选项表图片（源文「AA BB CC DD」占位噪声不显示）。
> 只读源：`数据收集/题库与真题/真题Markdown库-2026-12-20/`（未改动）；未部署、未打包、未发布。
> 覆盖进度：此前 HB-016 已做 Q1+Q19（10 图）、Q13+Q14（73 图）、Q15+Q16（30 图）、Q17+Q18（122 图）；本轮补齐 Q2—Q12（90 图）后，**HB-016 全 19 题 325 图已分布在 5 个隔离小样中全覆盖**（整卷 19 题 325 图合并装配尚未做）。

## 一、口径

| 项 | 口径 |
| --- | --- |
| 题号切分 | `/(\d{1,2})题型：(单选题\|简答题)\|分值:\s*(\d+)分/g`（全卷切得 19 题、1—19 连续）。本小样取 **Q2—Q12**；标记行号依次 L33/L37/L41/L45/L49/L53/L57/L61/L65/L69/L73（步进 4），下一题 Q13 标记在 L77；题块以本题标记后至下一题标记前为界 |
| 题干 / 答案 / 解析三段 | 每题以 `正确答案` 切「题面区（含选项）/ 答案区」、以紧随其后的 `解析` 切「答案区 / 解析区」。Q2—Q12 全部为「`正确答案X解析`」连续串且答案均单字母；题号标记前均紧贴前题解析末「…故选X 」，标记后紧接本题题干（无空白） |
| 单选题模型（行内选项 9 题） | Q2—Q6、Q9—Q12：`options.kind="inline-options"`，A–D 四项从同行内联文本按单字母边界（前为空白/换行/图末/「）」、后为图/罗马数字/汉字）切分；Q2 为纯文字选项（题面 0 图、选项 0 图、解析 2 图），其余 8 题选项含图（`option-formula` 或 `option-figure`）；`options.label` 标明文字/图文；`answer:"X"`、`selectedChoice:"X"` 与源「正确答案X」及解析末「故选X」一致 |
| 选项表模型（Q7/Q8） | `options:{kind:"image-table", image:"033.jpg"\|"046.jpg", width, height, alt, role:"options-table", srcLine, placeholderNoise:"AA BB CC DD", note}`；源文在题干图之后只有「AA BB CC DD」占位噪声，真实选项表在 033/046.jpg 中；**不把占位噪声当选项文本**，HTML 选项容器只显示选项表图；该图入清单 `section:"options"`、`role:"options-table"`，不进 `stemBlocks` |
| 块模型 | `{type:'text', text, srcLine}` 或 `{type:'image', file, width, height, alt, role, srcLine}`；块序即文档顺序：`stemBlocks` → `options.items[].blocks` → `answerBlocks` → `analysisBlocks` |
| 文本块 | **保留源文逐字**（含「不等额」「第个碳原子」「X是0」「4个0」「0g」「0中存在两种氧氧键」「（夹持装置略）」「AI为」「A电解」等原样字句），只剥离题号/分值/题型标记、`正确答案`、`解析` 标记与块首尾空白，按行拆块；不改写、不补写、不合并；Q7/Q8 占位噪声「AA BB CC DD」不进文本块 |
| 图片块 | 90 张原图**原样拷贝**到 `assets/`，文件名不变（`003.jpg`—`092.jpg`，全 jpg），不裁剪、不压缩、不转码；保留在源文原位；宽高为独立读 JPEG SOF 测得（与源文件重测一致） |
| alt 口径 | 79 张公式/方程式/符号片段未做文字转写，alt 统一为 `公式/符号片段（源图，未转写）`；11 张按图面写 `据图面：…` 并进 `needsHumanReview`：`013.jpg`（Q4 选项图：p 轨道肩并肩重叠形成 π 键示意）、`022.jpg`（Q6 题面：鹰爪甲素二维键线结构式）、`025.jpg`（Q6 解析：手性碳加注图）、`033.jpg`（Q7 选项表）、`046.jpg`（Q8 选项表）、`047.jpg`（Q8 解析：甘油二维键线结构式）、`048.jpg`（Q8 解析：冰晶体水分子有序排列球棍模型）、`050.jpg`（Q9 题面：离子结构示意式）、`056.jpg`（Q10 题面：锂与液氨反应装置图）、`064.jpg`（Q11 题面：Au–Cu 合金三种晶胞）、`080.jpg`（Q12 题面：O₈ 平行六面体分子结构图） |
| 视觉层级 | 页面顺序 = Q2 → Q3 → … → Q12（11 题连续）；**90 张图全部按原位逐张显示，不折叠、不省略**；答案与解析默认隐藏（双态开关：只看题面 / 显示答案与解析）；11 个分题导航 + 全部题链接 |
| 源缺陷 | 一律进 `sourceDefects`（`id/where/kind/text`），卷级缺陷进顶层 `sourceDefects`；题内按 `Qn-D1…` 编号；歧义/未转写图进 `needsHumanReview`，**不静默丢图、不臆补** |
| 外部资源 | `index.html` 完全离线自包含：内联 CSS/JS，不加载外链、字体、脚本；图片只走 `assets/` 相对路径（`<img src="assets/…">`，不用 `data:image`、不写进 JS 常量） |
| 范围声明 | 未改正式三源（v19 / v26 / 物理判断卡 / v32 / v2-split）、未改 `content`、应用、法、项目总表与 P-200；未部署、未打包、不上线；未替用户裁定 D1—D5 |

## 二、数据 schema（`data/question-sample-v1.json`，`schema: p209/question-sample/v1`）

```
{
  schema:'p209/question-sample/v1', version:'v1', generatedAt:'2027-01-01', title,
  source: { paper, title, markdown, imageDir, splitRegex, questionNumbers:[2..12], policy,
            altPolicy:{untranscribedFormulaAlt, figureAltPrefix, humanReviewKinds}, roleDefinitions },
  sourceDefects: [ { id:'HB016-D0', scope:'卷级', where, kind, text } ],          // 卷级 1 条
  imageInventory: [ { question, file, width, height, bytes, sha256, role, section, option?, srcLine, alt } ×90 ],
  questions: [ q2, q3, …, q12 ]
}
qN = { question, type:"单选题", score:3, stemBlocks,
       options: { kind:"inline-options", label, items:[ {label:"A".."D", blocks} ] }
              | { kind:"image-table", image, width, height, alt, role:"options-table", srcLine, placeholderNoise:"AA BB CC DD", note },
       answer:"A".."D", selectedChoice:"A".."D", answerBlocks:[{type:"text", text:"答案字母"}], analysisBlocks, counts,
       sourceRefs: { mdStartLine, mdEndLine, mdStartOffset, mdEndOffset,
                     anchors:{ stem, optionsStart|optionsImage, answer, analysis }, images:[{file,line,section,option?}] },
       sourceDefects, needsHumanReview }
```

### 11 题结构总览（合计 90 图；题面 12 · 选项 35 · 解析 43）

| 题 | 题型/分值 | 源行 | 图总数 | 题面 | 选项 | 解析 | 选项形态 | 答案 | 文本字数 | 源缺陷 | 待复核 |
| --- | --- | --- | ---: | ---: | ---: | ---: | --- | --- | ---: | ---: | --- |
| Q2 | 单选题 · 3 分 | L33–L37 | 2 | 0 | 0 | 2 | inline-options（纯文字） | D | 355 | 3 | 单0 + 组2 |
| Q3 | 单选题 · 3 分 | L37–L41 | 3 | 0 | 3 | 0 | inline-options（图文） | B | 321 | 3 | 单0 + 组3 |
| Q4 | 单选题 · 3 分 | L41–L45 | 10 | 0 | 8 | 2 | inline-options（图文） | B | 288 | 3 | 单1 + 组9 |
| Q5 | 单选题 · 3 分 | L45–L49 | 4 | 0 | 3 | 1 | inline-options（图文） | A | 390 | 3 | 单0 + 组4 |
| Q6 | 单选题 · 3 分 | L49–L53 | 9 | 1 | 2 | 6 | inline-options（图文） | B | 319 | 5 | 单2 + 组7 |
| Q7 | 单选题 · 3 分 | L53–L57 | 15 | 2 | 1 | 12 | image-table（033.jpg） | A | 232 | 3 | 单1 + 组14 |
| Q8 | 单选题 · 3 分 | L57–L61 | 4 | 0 | 1 | 3 | image-table（046.jpg） | B | 438 | 4 | 单3 + 组1 |
| Q9 | 单选题 · 3 分 | L61–L65 | 5 | 1 | 4 | 0 | inline-options（图文） | D | 488 | 5 | 单1 + 组4 |
| Q10 | 单选题 · 3 分 | L65–L69 | 7 | 2 | 3 | 2 | inline-options（图文） | C | 369 | 4 | 单1 + 组6 |
| Q11 | 单选题 · 3 分 | L69–L73 | 16 | 3 | 5 | 8 | inline-options（图文） | C | 403 | 4 | 单1 + 组15 |
| Q12 | 单选题 · 3 分 | L73–L77 | 15 | 3 | 5 | 7 | inline-options（图文） | D | 257 | 4 | 单1 + 组14 |
| 合计 | 单选题 ×11（33 分） | L33–L77 | **90** | 12 | 35 | 43 | 9 题行内 + 2 题选项表 | 11 字母 | 3860 | 42 | 11 单 + 79 张 / 11 组 |

### role 取值与分布（90 张）

| role | 含义 | 张数 | 文件 |
| --- | --- | ---: | --- |
| stem-figure | 题面：图/表/装置图/结构图（据图面描述） | 5 | 022、050、056、064、080 |
| stem-formula | 题面：公式/符号片段（源图，未转写） | 7 | 031—032、055、062—063、078—079 |
| option-figure | 选项：示意图/结构图（据图面描述） | 1 | 013 |
| option-formula | 选项：公式/符号片段（源图，未转写） | 32 | 005—012、014—015、018—020、023—024、051—054、057—059、065—069、081—085 |
| options-table | 选项：选项表图片（据图面描述） | 2 | 033、046 |
| analysis-figure | 解析：图/模型/标注图（据图面描述） | 2 | 025、048 |
| analysis-structure | 解析：二维结构式（据图面描述） | 1 | 047 |
| analysis-formula | 解析：公式/符号片段（源图，未转写） | 40 | 003—004、016—017、021、026—030、034—045、049、060—061、070—077、086—092 |

> 区块分布：题面 stem 12 · 选项 options 35 · 解析 analysis 43；答案区 0 图（答案均为单字母）。

## 三、90 图核验表（90/90 与源逐字节一致，合计 177,279 B < 1 MB）

| # | 文件 | 尺寸 | 字节 | 源行 | 区块 | role | 题号 | 选项 |
| --- | --- | --- | ---: | ---: | --- | --- | ---: | --- |
| 1 | 003.jpg | 71×41 | 776 | L34 | analysis | analysis-formula | Q2 | — |
| 2 | 004.jpg | 78×42 | 786 | L34 | analysis | analysis-formula | Q2 | — |
| 3 | 005.jpg | 108×44 | 1080 | L37 | options | option-formula | Q3 | A |
| 4 | 006.jpg | 75×43 | 775 | L37 | options | option-formula | Q3 | A |
| 5 | 007.jpg | 129×46 | 1356 | L37 | options | option-formula | Q3 | B |
| 6 | 008.jpg | 45×61 | 627 | L41 | options | option-formula | Q4 | A |
| 7 | 009.jpg | 303×83 | 2773 | L41 | options | option-formula | Q4 | A |
| 8 | 010.jpg | 55×53 | 748 | L41 | options | option-formula | Q4 | B |
| 9 | 011.jpg | 663×72 | 5595 | L41 | options | option-formula | Q4 | B |
| 10 | 012.jpg | 77×41 | 859 | L41 | options | option-formula | Q4 | C |
| 11 | 013.jpg | 380×59 | 3621 | L41 | options | option-figure | Q4 | C |
| 12 | 014.jpg | 727×105 | 6274 | L41 | options | option-formula | Q4 | D |
| 13 | 015.jpg | 448×60 | 4029 | L41 | options | option-formula | Q4 | D |
| 14 | 016.jpg | 51×54 | 595 | L42 | analysis | analysis-formula | Q4 | — |
| 15 | 017.jpg | 88×36 | 634 | L44 | analysis | analysis-formula | Q4 | — |
| 16 | 018.jpg | 95×38 | 1009 | L45 | options | option-formula | Q5 | A |
| 17 | 019.jpg | 102×40 | 1048 | L45 | options | option-formula | Q5 | A |
| 18 | 020.jpg | 43×52 | 636 | L45 | options | option-formula | Q5 | D |
| 19 | 021.jpg | 48×55 | 628 | L49 | analysis | analysis-formula | Q5 | — |
| 20 | 022.jpg | 330×262 | 4445 | L49 | stem | stem-figure | Q6 | — |
| 21 | 023.jpg | 87×41 | 988 | L49 | options | option-formula | Q6 | B |
| 22 | 024.jpg | 112×48 | 1098 | L49 | options | option-formula | Q6 | D |
| 23 | 025.jpg | 253×170 | 1853 | L50 | analysis | analysis-figure | Q6 | — |
| 24 | 026.jpg | 75×37 | 757 | L51 | analysis | analysis-formula | Q6 | — |
| 25 | 027.jpg | 88×41 | 885 | L52 | analysis | analysis-formula | Q6 | — |
| 26 | 028.jpg | 220×34 | 1622 | L52 | analysis | analysis-formula | Q6 | — |
| 27 | 029.jpg | 71×39 | 684 | L53 | analysis | analysis-formula | Q6 | — |
| 28 | 030.jpg | 103×37 | 931 | L53 | analysis | analysis-formula | Q6 | — |
| 29 | 031.jpg | 66×46 | 798 | L53 | stem | stem-formula | Q7 | — |
| 30 | 032.jpg | 142×40 | 1343 | L53 | stem | stem-formula | Q7 | — |
| 31 | 033.jpg | 665×294 | 23488 | L53 | options | options-table | Q7 | — |
| 32 | 034.jpg | 30×30 | 506 | L54 | analysis | analysis-formula | Q7 | — |
| 33 | 035.jpg | 376×39 | 2661 | L54 | analysis | analysis-formula | Q7 | — |
| 34 | 036.jpg | 30×30 | 506 | L54 | analysis | analysis-formula | Q7 | — |
| 35 | 037.jpg | 96×40 | 888 | L54 | analysis | analysis-formula | Q7 | — |
| 36 | 038.jpg | 88×42 | 853 | L54 | analysis | analysis-formula | Q7 | — |
| 37 | 039.jpg | 30×30 | 506 | L55 | analysis | analysis-formula | Q7 | — |
| 38 | 040.jpg | 517×39 | 3665 | L55 | analysis | analysis-formula | Q7 | — |
| 39 | 041.jpg | 30×30 | 506 | L56 | analysis | analysis-formula | Q7 | — |
| 40 | 042.jpg | 571×44 | 3627 | L56 | analysis | analysis-formula | Q7 | — |
| 41 | 043.jpg | 48×48 | 625 | L57 | analysis | analysis-formula | Q7 | — |
| 42 | 044.jpg | 94×42 | 905 | L57 | analysis | analysis-formula | Q7 | — |
| 43 | 045.jpg | 591×40 | 3974 | L57 | analysis | analysis-formula | Q7 | — |
| 44 | 046.jpg | 664×163 | 16706 | L57 | options | options-table | Q8 | — |
| 45 | 047.jpg | 139×70 | 1075 | L58 | analysis | analysis-structure | Q8 | — |
| 46 | 048.jpg | 128×134 | 2461 | L60 | analysis | analysis-figure | Q8 | — |
| 47 | 049.jpg | 52×52 | 594 | L61 | analysis | analysis-formula | Q8 | — |
| 48 | 050.jpg | 289×197 | 3189 | L61 | stem | stem-figure | Q9 | — |
| 49 | 051.jpg | 90×46 | 856 | L61 | options | option-formula | Q9 | A |
| 50 | 052.jpg | 243×49 | 1950 | L61 | options | option-formula | Q9 | B |
| 51 | 053.jpg | 78×41 | 888 | L61 | options | option-formula | Q9 | C |
| 52 | 054.jpg | 109×44 | 1098 | L61 | options | option-formula | Q9 | D |
| 53 | 055.jpg | 143×62 | 1304 | L65 | stem | stem-formula | Q10 | — |
| 54 | 056.jpg | 465×178 | 10108 | L65 | stem | stem-figure | Q10 | — |
| 55 | 057.jpg | 77×45 | 828 | L65 | options | option-formula | Q10 | A |
| 56 | 058.jpg | 62×43 | 741 | L65 | options | option-formula | Q10 | C |
| 57 | 059.jpg | 380×60 | 2910 | L65 | options | option-formula | Q10 | D |
| 58 | 060.jpg | 118×47 | 1168 | L69 | analysis | analysis-formula | Q10 | — |
| 59 | 061.jpg | 369×59 | 2531 | L69 | analysis | analysis-formula | Q10 | — |
| 60 | 062.jpg | 57×44 | 775 | L69 | stem | stem-formula | Q11 | — |
| 61 | 063.jpg | 97×42 | 853 | L69 | stem | stem-formula | Q11 | — |
| 62 | 064.jpg | 440×108 | 7558 | L69 | stem | stem-figure | Q11 | — |
| 63 | 065.jpg | 52×42 | 770 | L69 | options | option-formula | Q11 | A |
| 64 | 066.jpg | 48×53 | 629 | L69 | options | option-formula | Q11 | B |
| 65 | 067.jpg | 232×44 | 1837 | L69 | options | option-formula | Q11 | C |
| 66 | 068.jpg | 58×44 | 675 | L69 | options | option-formula | Q11 | D |
| 67 | 069.jpg | 54×56 | 684 | L69 | options | option-formula | Q11 | D |
| 68 | 070.jpg | 290×31 | 1952 | L70 | analysis | analysis-formula | Q11 | — |
| 69 | 071.jpg | 47×72 | 698 | L72 | analysis | analysis-formula | Q11 | — |
| 70 | 072.jpg | 87×31 | 732 | L72 | analysis | analysis-formula | Q11 | — |
| 71 | 073.jpg | 129×29 | 1019 | L73 | analysis | analysis-formula | Q11 | — |
| 72 | 074.jpg | 129×29 | 1019 | L73 | analysis | analysis-formula | Q11 | — |
| 73 | 075.jpg | 144×40 | 1148 | L73 | analysis | analysis-formula | Q11 | — |
| 74 | 076.jpg | 144×40 | 1147 | L73 | analysis | analysis-formula | Q11 | — |
| 75 | 077.jpg | 129×29 | 1019 | L73 | analysis | analysis-formula | Q11 | — |
| 76 | 078.jpg | 50×56 | 673 | L73 | stem | stem-formula | Q12 | — |
| 77 | 079.jpg | 48×58 | 677 | L73 | stem | stem-formula | Q12 | — |
| 78 | 080.jpg | 407×185 | 5902 | L73 | stem | stem-figure | Q12 | — |
| 79 | 081.jpg | 50×56 | 673 | L73 | options | option-formula | Q12 | A |
| 80 | 082.jpg | 48×58 | 677 | L73 | options | option-formula | Q12 | B |
| 81 | 083.jpg | 50×56 | 673 | L73 | options | option-formula | Q12 | C |
| 82 | 084.jpg | 48×58 | 677 | L73 | options | option-formula | Q12 | C |
| 83 | 085.jpg | 48×58 | 677 | L73 | options | option-formula | Q12 | D |
| 84 | 086.jpg | 34×46 | 528 | L74 | analysis | analysis-formula | Q12 | — |
| 85 | 087.jpg | 34×46 | 528 | L76 | analysis | analysis-formula | Q12 | — |
| 86 | 088.jpg | 40×52 | 551 | L76 | analysis | analysis-formula | Q12 | — |
| 87 | 089.jpg | 34×46 | 528 | L77 | analysis | analysis-formula | Q12 | — |
| 88 | 090.jpg | 40×52 | 551 | L77 | analysis | analysis-formula | Q12 | — |
| 89 | 091.jpg | 40×52 | 551 | L77 | analysis | analysis-formula | Q12 | — |
| 90 | 092.jpg | 34×46 | 528 | L77 | analysis | analysis-formula | Q12 | — |

## 四、源缺陷清单（42 条，全部原样保留只登记）

| 编号 | 位置 | 类型 | 登记 |
| --- | --- | --- | --- |
| HB016-D0 | md front-matter / 说明行 | meta-inconsistent | 源 MD 头部 `images: 325`，而正文首行说明写「配图：0」（L21）；与实际 325 个图引用 / 325 张图不一致，属源元信息缺陷。本小样只登记，不改源。 |
| Q2-D1 | 题号边界 | boundary-glue | 「2题型：单选题\|分值: 3分」紧贴 Q1 解析末「…正确故选C 」之后，且标记后紧接题干「2024年5月8日…」（L33）；已按切分正则剥离题号标记，未改文字。 |
| Q2-D2 | 答案/解析标记 | marker-glue | 「…的是（ ）A发蓝处理…D喷涂油漆正确答案D解析本题结合时事…」中「正确答案」「D」「解析」与选项 D、解析正文连续无分隔（L33）；解析末「…错误故选D」后又紧贴下一题标记；已按标记剥离。 |
| Q2-D3 | 选项区 | inline-options | 选项 A–D 同行内联：「…（ ）A发蓝处理 B阳极氧化 C表面渗镀 D喷涂油漆」——选项号只有单字母（无「A.」「A、」），选项间仅以空格分隔（L33）；按行内选项拆四项，文字逐字保留。 |
| Q3-D1 | 题号边界 | boundary-glue | 「3题型：单选题\|分值: 3分」紧贴 Q2 解析末「…错误故选D 」之后，标记后紧接「关于物质的分离、提纯…」（L37）；已剥离题号标记，未改文字。 |
| Q3-D2 | 答案/解析标记 | marker-glue | 「…D重结晶法提纯含有少量食盐和泥沙的苯甲酸正确答案B解析本题考查了物质分离提纯的方法…」中「正确答案」「B」「解析」与选项 D、解析正文连续无分隔（L37）；已按标记剥离。 |
| Q3-D3 | 选项区 | inline-options | 选项 A–D 同行内联且含图：A「蒸馏法分离![005]和![006]」、B「过滤法分离苯酚和![007]溶液」、C/D 纯文字，选项间仅以空格分隔、选项号只有单字母（L37）；按行内图文选项拆四项。 |
| Q4-D1 | 题号边界 | boundary-glue | 「4题型：单选题\|分值: 3分」紧贴 Q3 解析末「…正确故选B 」之后，标记后紧接「化学用语可以表达化学过程…」（L41）；已剥离题号标记，未改文字。 |
| Q4-D2 | 答案/解析标记 | marker-glue | 「…D制备芳纶纤维凯芙拉：![014]![015]正确答案B解析本题考查了化学用语的使用…」中「正确答案」「B」「解析」紧贴选项 D 末图与解析正文（L41）；已按标记剥离。 |
| Q4-D3 | 选项区 | inline-options | 选项 A–D 同行内联且每项含图：A 含 008/009、B 含 010/011、C 含 012/013、D 含 014/015，选项间仅以空格分隔（L41）；按行内图文选项拆四项。 |
| Q5-D1 | 题号边界 | boundary-glue | 「5题型：单选题\|分值: 3分」紧贴 Q4 解析末「…正确故选B 」之后，标记后紧接「基本概念和理论是化学思维的基石…」（L45）；已剥离题号标记，未改文字。 |
| Q5-D2 | 答案/解析标记 | marker-glue | 「…D![020]杂化轨道由1个s轨道和3个p轨道混杂而成正确答案A解析本题考查了元素、原子和分子的相关理论…」中「正确答案」「A」「解析」连续无分隔（L45）；已按标记剥离。 |
| Q5-D3 | 选项区 | inline-options | 选项 A–D 同行内联且含图：A 以图 ![018] 开头含 ![019]、D 含 ![020]，B/C 为纯文字，选项间仅以空格分隔（L45）；按行内图文选项拆四项。 |
| Q6-D1 | 题号边界 | boundary-glue | 「6题型：单选题\|分值: 3分」紧贴 Q5 解析末「…正确故选A 」之后，标记后紧接「鹰爪甲素（如图）…」（L49）；已剥离题号标记，未改文字。 |
| Q6-D2 | 答案/解析标记 | marker-glue | 「…D红外光谱中出现了![024]以上的吸收峰正确答案B解析本题考查了陌生有机化合物的结构和性质…」中「正确答案」「B」「解析」连续无分隔（L49）；已按标记剥离。 |
| Q6-D3 | 选项区 | inline-options | 选项 A–D 同行内联且含图：B 含 ![023]、D 含 ![024]，选项间仅以空格分隔（L49）；按行内图文选项拆四项。 |
| Q6-D4 | 题干/解析配图位置 | figure-position | 题干「…下列说法错误的是（ ）」后紧跟图 ![022]（鹰爪甲素结构式）且与选项 A 无分隔；解析 A 段末「…正确」后又紧跟图 ![025]（手性碳标注图）并带行尾空格（L49–L50）；按源顺序保留。 |
| Q6-D5 | 解析 C | suspect-ocr-residue | 解析 C「…与鹰爪甲素中氢原子数不等额」中「不等额」疑为「不相等」或「不等」之误（L52）；源文如此，原样保留，待人工复核。 |
| Q7-D1 | 题号边界 | boundary-glue | 「7题型：单选题\|分值: 3分」紧贴 Q6 解析末「…正确故选B 」之后，标记后紧接「过量![031]与以下![032]的溶液反应…」（L53）；已剥离题号标记，未改文字。 |
| Q7-D2 | 答案/解析标记 | marker-glue | 「…AA BB CCDD正确答案A解析本题考查了化学方程式书写…」中「正确答案」「A」「解析」紧贴选项占位噪声与解析正文（L53）；已按标记剥离。 |
| Q7-D3 | 选项区 | placeholder-noise | 选项不是文本：源文在题干图 ![033] 之后只有「AA BB CC DD」占位（L53），真实选项表在 033.jpg 中；本小样按图显示选项表，不把「AA BB CC DD」当选项文本。 |
| Q8-D1 | 题号边界 | boundary-glue | 「8题型：单选题\|分值: 3分」紧贴 Q7 解析末「…正确故选A 」之后，标记后紧接「结构决定性质，性质决定用途…」（L57）；已剥离题号标记，未改文字。 |
| Q8-D2 | 答案/解析标记 | marker-glue | 「…DD正确答案B解析本题考查了化学物质结构与性质的对应关系…」中「正确答案」「B」「解析」紧贴选项占位噪声与解析正文（L57）；已按标记剥离。 |
| Q8-D3 | 选项区 | placeholder-noise | 选项不是文本：源文在题干图 ![046] 之后只有「AA BB CC DD」占位（L57），真实选项表在 046.jpg 中；本小样按图显示选项表，不把「AA BB CC DD」当选项文本。 |
| Q8-D4 | 解析 D | suspect-ocr-residue | 解析 D「…在石墨的二维结构平面内，第个碳原子以C-C键与相邻的3个碳原子结合」中「第个碳原子」疑脱「一」字（L60）；源文如此，原样保留，待人工复核。 |
| Q9-D1 | 题号边界 | boundary-glue | 「9题型：单选题\|分值: 3分」紧贴 Q8 解析末「…正确故选B 」之后，标记后紧接「主族元素W、X、Y、Z原子序数依次增大…」（L61）；已剥离题号标记，未改文字。 |
| Q9-D2 | 答案/解析标记 | marker-glue | 「…D氧化物溶于水所得溶液的![054]正确答案D解析本题考查了元素推断…」中「正确答案」「D」「解析」紧贴选项 D 末图与解析正文（L61）；已按标记剥离。 |
| Q9-D3 | 选项区 | inline-options | 选项 A–D 同行内联且每项末尾含图：A 含 ![051]、B 含 ![052]、C 含 ![053]、D 含 ![054]，选项间仅以空格分隔（L61）；按行内图文选项拆四项。 |
| Q9-D4 | 解析首段 | paragraph-merged | 解析首段「本题考查了元素推断，及相应化合物的性质主族元素W、X、Y、Z…」中「性质」后缺标点，总评句与元素推断过程连排（L61）；原样保留。 |
| Q9-D5 | 解析 A–D | suspect-ocr-residue | 解析中「所以Y是S，X是0」「4个0一共呈-8价」「H、0基态原子未成对电子数」「0元素」以数字 0 代 O，且 A 项「S元素颠覆性更强」疑为 OCR 残句（L61–L64）；源文如此，原样保留，待人工复核。 |
| Q10-D1 | 题号边界 | boundary-glue | 「10题型：单选题\|分值: 3分」紧贴 Q9 解析末「…正确故选D 」之后，标记后紧接「碱金属的液氨溶液…」（L65）；已剥离题号标记，未改文字。 |
| Q10-D2 | 答案/解析标记 | marker-glue | 「…D双口烧瓶中发生的变化是![059]正确答案C解析本题考查了实验装置设计及制备过程分析…」中「正确答案」「C」「解析」紧贴选项 D 末图与解析正文（L65）；已按标记剥离。 |
| Q10-D3 | 题干 | sentence-punctuation-missing | 题干「…锂与液氨反应的装置如图（夹持装置略）下列说法错误的是（ ）」中「（夹持装置略）」后缺标点（L65）；原样保留。 |
| Q10-D4 | 选项区 | inline-options | 选项 A–D 同行内联且含图：A 含 ![057]、C 含 ![058]、D 含 ![059]，选项间仅以空格分隔（L65）；按行内图文选项拆四项。 |
| Q11-D1 | 题号边界 | boundary-glue | 「11题型：单选题\|分值: 3分」紧贴 Q10 解析末「…正确故选C 」之后，标记后紧接「黄金按质量分数分级…」（L69）；已剥离题号标记，未改文字。 |
| Q11-D2 | 答案/解析标记 | marker-glue | 「…与![069]原子个数比依次为1：1、1：3、3：1正确答案C解析本题考查了晶胞结构及原子数目的计算方法…」中「正确答案」「C」「解析」连续无分隔（L69）；已按标记剥离。 |
| Q11-D3 | 选项区 | inline-options | 选项 A–D 同行内联且含图：A 含 ![065]、B 含 ![066]、C 含 ![067]、D 含 ![068] 与 ![069]，选项间仅以空格分隔（L69）；按行内图文选项拆四项。 |
| Q11-D4 | 选项与解析 | mixed-roman-latin | 选项与解析以罗马数字Ⅰ/Ⅱ/Ⅲ和拉丁字母 I 混排（如「AI为」「BⅡ中」「CI中」「DI、Ⅱ、Ⅲ中」），且选项号与内容首字母 I 直接相连（L69–L72）；源文如此，原样保留。 |
| Q12-D1 | 题号边界 | boundary-glue | 「12题型：单选题\|分值: 3分」紧贴 Q11 解析末「…正确故选C 」之后，标记后紧接「![078]在超高压下转化为…」（L73）；已剥离题号标记，未改文字。 |
| Q12-D2 | 答案/解析标记 | marker-glue | 「…D常压低温下![085]能稳定存在正确答案D解析本题给出了特定反应…」中「正确答案」「D」「解析」连续无分隔（L73）；已按标记剥离。 |
| Q12-D3 | 选项区 | inline-options | 选项 A–D 同行内联且含图：A 含 ![081]、B 含 ![082]、C 含 ![083] 与 ![084]、D 含 ![085]；A 选项文字中「O8」为纯文本（L73）；按行内图文选项拆四项。 |
| Q12-D4 | 解析 A/B | suspect-ocr-residue | 解析 A「![086]和0g是0元素形成的不同单质」、B「0g分子为平行六面体…0中存在两种氧氧键」以数字 0 代 O，且「O8」「0g」等纯文本与公式图混排（L74–L75）；源文如此，原样保留，待人工复核。 |

## 五、待人工复核（22 项，覆盖 90/90 张图）

| # | 对象 | kind | 说明 |
| --- | --- | --- | --- |
| 1 | Q2 批量 2 张（`003.jpg`—`004.jpg` 中除去已单列图） | formula-fragments | 公式/符号片段未逐张转写：本题 2 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。 |
| 2 | Q3 批量 3 张（`005.jpg`—`007.jpg` 中除去已单列图） | formula-fragments | 公式/符号片段未逐张转写：本题 3 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。 |
| 3 | `013.jpg`（Q4） | figure | 据图面：p 轨道“肩并肩”重叠形成 π 键的示意图（两组 p 轨道接近并重叠，最后形成环状电子云）；未逐图转写 |
| 4 | Q4 批量 9 张（`008.jpg`—`017.jpg` 中除去已单列图） | formula-fragments | 公式/符号片段未逐张转写：本题 9 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。 |
| 5 | Q5 批量 4 张（`018.jpg`—`021.jpg` 中除去已单列图） | formula-fragments | 公式/符号片段未逐张转写：本题 4 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。 |
| 6 | `022.jpg`（Q6） | figure | 据图面：鹰爪甲素的二维键线结构式（含六元环与五元环稠合骨架、过氧桥 —O—O—、环外双键侧链及 —OH 羟基，图上方另标 HO—）；未逐原子转写 |
| 7 | `025.jpg`（Q6） | figure | 据图面：鹰爪甲素结构式加注图（在骨架的 5 个碳位点上标有黑色圆点，用以标示手性碳）；未逐原子转写 |
| 8 | Q6 批量 7 张（`023.jpg`—`030.jpg` 中除去已单列图） | formula-fragments | 公式/符号片段未逐张转写：本题 7 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。 |
| 9 | `033.jpg`（Q7） | options-table | 据图面：Q7 选项表（列：溶液、现象、化学方程式；A Na₂S 产生淡黄色沉淀；B FeCl₃ 溶液由棕黄色变浅绿色；C CuCl₂ 溶液褪色、产生白色沉淀；D Na₂CO₃（含酚酞）溶液由红色变无色）；表中化学方程式未逐符号转写核对 |
| 10 | Q7 批量 14 张（`031.jpg`—`045.jpg` 中除去已单列图） | formula-fragments | 公式/符号片段未逐张转写：本题 14 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。 |
| 11 | `046.jpg`（Q8） | options-table | 据图面：Q8 选项表（列：事实、解释；A 甘油是黏稠液体——甘油分子间的氢键较强；B 王水溶解铂——浓盐酸增强了浓硝酸的氧化性；C 冰的密度小于干冰——冰晶体中水分子的空间利用率相对较低；D 石墨能导电——未杂化的 p 轨道重叠使电子可在整个碳原子平面内运动） |
| 12 | `047.jpg`（Q8） | structure | 据图面：甘油的二维键线结构式（HO—CH₂—CH(OH)—CH₂—OH，三碳链两端与中间各带一个羟基）；未逐原子转写 |
| 13 | `048.jpg`（Q8） | figure | 据图面：冰晶体中水分子有序排列的球棍模型图（多个水分子以氢键相连成立体网状结构，空隙较大）；未逐原子转写 |
| 14 | Q8 批量 1 张（`049.jpg`—`049.jpg` 中除去已单列图） | formula-fragments | 公式/符号片段未逐张转写：本题 1 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。 |
| 15 | `050.jpg`（Q9） | figure | 据图面：离子结构示意式 Z⁺[X—Y—X—W]⁻（中心 Y 的上下各以双键连接一个 X，右侧 X 连 W；方括号左上标 Z⁺、右上标 −）；未代入元素 |
| 16 | Q9 批量 4 张（`051.jpg`—`054.jpg` 中除去已单列图） | formula-fragments | 公式/符号片段未逐张转写：本题 4 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。 |
| 17 | `056.jpg`（Q10） | figure | 据图面：锂与液氨反应实验装置图（分液漏斗盛浓氨水，滴入碱石灰；经干燥管进入干冰-丙酮冷却体系（−77℃）中的双口烧瓶，瓶内有锂片；末端接干燥管）；未逐部件转写 |
| 18 | Q10 批量 6 张（`055.jpg`—`061.jpg` 中除去已单列图） | formula-fragments | 公式/符号片段未逐张转写：本题 6 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。 |
| 19 | `064.jpg`（Q11） | figure | 据图面：Au–Cu 合金的三种晶胞结构图（I/II/III；图例：实心球 Au、空心球 Cu；I 为立方体顶点与体心，II 为顶点与面心，III 为顶点与内部/面心组合）；未逐个原子计数 |
| 20 | Q11 批量 15 张（`062.jpg`—`077.jpg` 中除去已单列图） | formula-fragments | 公式/符号片段未逐张转写：本题 15 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。 |
| 21 | `080.jpg`（Q12） | figure | 据图面：O₈ 分子的平行六面体结构示意图（8 个 O 原子位于平行六面体顶点，以实线和虚线表示两种氧氧键）；未逐键转写 |
| 22 | Q12 批量 14 张（`078.jpg`—`092.jpg` 中除去已单列图） | formula-fragments | 公式/符号片段未逐张转写：本题 14 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。 |

> 11 张单图 + 79 张批量（11 组）= 90 张，不重不漏（断言 39）。**未把任何未转写的图写成公式文字**，也未标为已校核。

## 六、产物

| 路径 | 说明 |
| --- | --- |
| `data/question-sample-v1.json` | 11 题数据：题面/选项/答案/解析块序、行锚点、源缺陷、待复核（140,421 B；sha256 `bd426be131f400a7db3a8817bb0cae512ca780c0ab4b7fc845579e6c02873d51`） |
| `assets/` | 90 张原图原样拷贝（`003.jpg`—`092.jpg`），177,279 B |
| `index.html` | 离线单文件页面：内联 CSS/JS；双态开关（只看题面 / 显示答案与解析，默认隐藏答案）；hash `#all`/`#q2`…`#q12`（`-a` 为答案态，如 `#q12-a`）；90 个 `assets/…` 相对图引用；36 个 `.opt` 选项容器；Q7/Q8 选项表图（71,468 B；sha256 `98db53c7c5d939e075cc2a734004b02050cd2a2eb00ab483e73abde4eb23e86f`） |
| `scripts/build.mjs` | 从源 MD + 源图确定性重建 `data` / `assets` / `index.html`（两次重建哈希一致） |
| `scripts/verify.mjs` | 49 条断言 + 1 条证据项；写 `reports/verify-report.json` |
| `scripts/write-readme.mjs` | 由数据与产物生成本 README |
| `reports/verify-report.json` | 逐条断言结果（49/49 PASS）与摘要（15,117 B） |
| `reports/edge-q2.png` | Edge 无头渲染证据：#q2「只看题面」态（Q2 行内文字选项，答案隐藏）（1100×910） |
| `reports/edge-q3.png` | Edge 无头渲染证据：#q3「只看题面」态（Q3 行内图文选项，005/006/007 原位显示）（1100×1239） |
| `reports/edge-q7.png` | Edge 无头渲染证据：#q7「只看题面」态（Q7 题面 031/032 + 选项表 033，占位噪声不显示）（1100×1278） |
| `reports/edge-q12-answers.png` | Edge 无头渲染证据：#q12-a「显示答案与解析」态（Q12 全部 15 图按序 + 答案 D / 解析）（1100×3202） |

## 七、验收命令与实跑输出

```powershell
node "学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v35-化学2024Q2Q12\scripts\build.mjs"
node "学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v35-化学2024Q2Q12\scripts\verify.mjs"
node "学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v35-化学2024Q2Q12\scripts\write-readme.mjs"
```

实跑输出（2027-01-01）：

```
P209_HB016_Q2Q12_BUILD OK
data    …\v35-化学2024Q2Q12\data\question-sample-v1.json bd426be131f400a7 questions 11 images 90 assetsCopied 90
html    …\v35-化学2024Q2Q12\index.html 98db53c7c5d939e0
counts Q2 {"stem":0,"options":0,"answer":0,"analysis":2,"total":2} D | Q3 {"stem":0,"options":3,"answer":0,"analysis":0,"total":3} B | Q4 {"stem":0,"options":8,"answer":0,"analysis":2,"total":10} B | Q5 {"stem":0,"options":3,"answer":0,"analysis":1,"total":4} A | Q6 {"stem":1,"options":2,"answer":0,"analysis":6,"total":9} B | Q7 {"stem":2,"options":1,"answer":0,"analysis":12,"total":15} A | Q8 {"stem":0,"options":1,"answer":0,"analysis":3,"total":4} B | Q9 {"stem":1,"options":4,"answer":0,"analysis":0,"total":5} D | Q10 {"stem":2,"options":3,"answer":0,"analysis":2,"total":7} C | Q11 {"stem":3,"options":5,"answer":0,"analysis":8,"total":16} C | Q12 {"stem":3,"options":5,"answer":0,"analysis":7,"total":15} D
P209_HB016_Q2Q12_VERIFY PASS 49/49
evidence: E1 Edge 无头渲染证据图（Q2 行内文字题面态 / Q3 行内图文选项题面态 / Q7 选项表题面态 / Q12 答案与解析态）=PASS
README written OK
```

### 49 条断言分组（全部通过）

| 组 | 断言（编号同 `reports/verify-report.json`） |
| --- | --- |
| 结构 01–04 | 01 schema/版本/题量/题号表；02 11 题均单选 3 分，答案 D/B/B/A/B/A/B/D/C/C/D 与 selectedChoice、源文一致；03 源文切分 19 题连续、标记行号 33…73、Q13 L77；04 源文粘连事实（前题「故选X」紧贴标记、标记后紧跟题干、每题「正确答案X解析」连续串） |
| 图片清单 05–11 | 05 清单 90 张连续 003—092（全 jpg）、各题数量=独立扫源；06 宽高=独立重测（90/90）；07 bytes/sha256=源逐字节（90/90）；08 role 分布 5/7/1/32/2/2/1/40；09 section 分布 12/35/0/43 且 srcLine=源实际行号并落在本题行区间；10 各题 options 图数 0/3/8/3/2/1/1/4/3/5/5；11 各题三段计数与预期一致、合计 90 图 |
| assets 12–14 | 12 恰 90 张无多余、名字不变；13 90/90 逐字节一致；14 总字节=清单合计 177,279 B < 1 MB |
| 顺序与引用 15–20 | 15 独立扫源 Q2—Q12 区间图序 003—092；16 块级文档顺序=源图序；17 引用 90 无重复无缺图且都在 assets；18 图块字段齐全；19 alt 口径（11 张「据图面：」+ 79 张统一文案）；20 清单↔块级 role/alt/尺寸/行号一致，选项图带 A/B/C/D 标记 |
| 选项模型 21–22 | 21 Q2 行内文字 4 项、Q3–Q6/Q9–Q12 行内图文 4 项（共 9 题 36 项）、Q7/Q8 选项表 033/046 且占位噪声=AA BB CC DD；22 A–D 顺序且首块以选项字母开头、Q2 全纯文本/其余行内题均含图、选项表 alt 以「据图面：」开头 |
| 逐题内容 23–33 | 23 Q2（003/004，福建舰防锈、发蓝/阳极氧化/表面渗镀/喷涂油漆）；24 Q3（005—007，蒸馏法/过滤法/青蒿素/苯甲酸）；25 Q4（008—017，凯芙拉、亚铜氨 +1/+2 价、013 属选项 C）；26 Q5（018—021，A 首块「A」接 018、VSEPR/元素周期律/泡利原理）；27 Q6（022—030，鹰爪甲素/手性碳/同分异构体、保留「不等额」）；28 Q7（031—045，选项表 033、文本块无占位噪声、碳酸钠/酚酞）；29 Q8（046—049，选项表 046、保留「第个碳原子」、甘油/石墨）；30 Q9（050—054，主族元素 W/X/Y/Z、保留「X是0」）；31 Q10（055—061，液氨/碱石灰/双口烧瓶、保留「（夹持装置略）下列说法」）；32 Q11（062—077，选项 A 首块「AI为」、晶胞/配位数/质量分数 75%）；33 Q12（078—092，同素异形体/熵减、保留「0g分子」「0中存在两种氧氧键」） |
| 文本与锚点 34–35 | 34 文本逐字重建 11/11 与源段一致（Q2:355 Q3:321 Q4:288 Q5:390 Q6:319 Q7:232 Q8:438 Q9:488 Q10:369 Q11:403 Q12:257）；35 mdStartLine/mdEndLine、stem/options/answer/analysis 锚点行号与偏移递增且在题块内 |
| 源缺陷 36–38 | 36 共 42 条（卷级 1 + 各题 3/3/3/3/5/3/4/5/4/4/4）、id 唯一、where/kind/text 非空；37 逐题关键词（题号/正确答案/具体缺陷词）；38 卷级 D0（images: 325 vs 配图：0）+ policy 原样拷贝/不改写/不臆补 + 缺陷声明原样保留/只登记 |
| 人工复核 39–40 | 39 11 张单图（013/022/025/033/046/047/048/050/056/064/080，分布 Q4/Q7/Q9/Q10/Q11/Q12 各 1、Q6 2、Q8 3）+ 11 组 79 张公式片段，并集 90 不重不漏；40 单图 kind=figure/options-table/structure 分类正确、组 kind=formula-fragments 且 reason 含「公式/符号片段未逐张转写」 |
| HTML 41–48 | 41 恰 90 个 `<img>` 且 src 全为 `assets/NNN.jpg`；42 图序=assets/003…092；43 逐题分区计数（正文=题面+选项、解答=解析）正确、Q7/Q8 选项容器内为选项表图且无占位噪声、36 个 `class="opt"`、11 个分题链接+all；44 无外链/无 `<link>`/无外链 script/无 @import/无 url(http)/无协议相对；45 无 base64 图；46 双态开关 + 默认 `answers-hidden` + `.answers-hidden .solution{display:none}`；47 hash 路由 QIDS q2..q12 + all-a + `-a` + hashchange；48 90 个 img 的 width/height/alt、90 个 figcaption 与数据一致，11 组答案/解析标题与 ansline（正确答案 <b>字母</b>）齐全 |
| 确定性 49 | 49 两次重建 data / index.html / assets(90) 哈希一致 |
| 证据 E1 | 4 张 Edge 无头渲染截图存在且 > 5 KB（PASS，不计入 49 条断言） |

### Edge 无头截图命令（可复跑）

```powershell
$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
$dir  = "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v35-化学2024Q2Q12"
$u    = ([System.Uri]::new("$dir\index.html")).AbsoluteUri
$prof = Join-Path $env:TEMP ("edge-p209-" + [guid]::NewGuid().ToString("N"))   # 每次唯一临时 profile，事毕删除
& $edge --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 "--user-data-dir=$prof" --window-size=1100,1300 "--screenshot=$dir\reports\edge-q2.png" "$u#q2"
& $edge --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 "--user-data-dir=$prof" --window-size=1100,1700 "--screenshot=$dir\reports\edge-q3.png" "$u#q3"
& $edge --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 "--user-data-dir=$prof" --window-size=1100,2400 "--screenshot=$dir\reports\edge-q7.png" "$u#q7"
& $edge --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 "--user-data-dir=$prof" --window-size=1100,5600 "--screenshot=$dir\reports\edge-q12-answers.png" "$u#q12-a"
Remove-Item -LiteralPath $prof -Recurse -Force
```

> 截图后用 Pillow 按「最后一行亮像素 + 44px」裁掉底部空白：`edge-q2.png` 1300→910、`edge-q3.png` 1700→1239、`edge-q7.png` 2400→1278、`edge-q12-answers.png` 5600→3202（均宽 1100；临时拼图 `contact_01..06.png` 已删）。页面 hash 约定：`#all`（默认，11 题全显示）/ `#q2`…`#q12`；加 `-a` 进入「显示答案与解析」态（如 `#q12-a`、`#all-a`）。

## 八、判断与下一步建议

- **验证通过的结论**：同一份块模型可同时容纳行内纯文字选项（Q2）、行内图文选项（Q3—Q6/Q9—Q12 共 8 题）与选项表图片（Q7/Q8），11 题 90 图全部保序、逐字节一致；文本块去图去标记后与源段逐字一致（11/11，合计 3,860 字）；Q7/Q8 的「AA BB CC DD」占位噪声被隔离在 `options.placeholderNoise` + 缺陷登记，未进入选项文本、选项容器或文本块；36 个行内选项首块均以 A/B/C/D 开头。
- **源缺陷重点**：Q2—Q12 每个题号标记均紧贴前题解析末「故选X」、每题均为「正确答案X解析」连续串（11/11）；Q2—Q6/Q9—Q12 九题选项均同行内联、仅空格分隔且单字母无点号；Q7/Q8 选项表在源文只有 `AA BB CC DD` 占位；Q9 解析以数字 0 代 O（「X是0」「4个0」「H、0基态原子」「0元素」）、A 项「S元素颠覆性更强」疑 OCR 残句、解析总评与推断连排；Q12 解析「0g」「0中存在两种氧氧键」以 0 代 O；Q6 解析「不等额」、Q8 解析「第个碳原子」疑 OCR；Q10 题干「（夹持装置略）」缺标点；Q11 罗马数字Ⅰ/Ⅱ/Ⅲ与拉丁 I 混排（「AI为」「BⅡ中」「CI中」）。全部原样保留只登记，建议回填题库勘误台账。
- **公式片段与据图面图**：79 张公式/符号片段未做文字转写（alt 统一、未臆造），可读性依赖源图；11 张据图面图（013 p轨道π键图、022 鹰爪甲素结构式、025 手性碳标注、033/046 选项表、047 甘油结构式、048 冰晶球棍模型、050 离子结构式、056 装置图、064 Au–Cu 晶胞、080 O₈ 结构图）需学科负责人正式转写校核回填 alt。
- **HB-016 覆盖进度**：本轮完成后 HB-016 全 19 题 325 图已分布在 5 个隔离小样——Q1+Q19（10 图）、Q13+Q14（73 图）、Q15+Q16（30 图）、Q17+Q18（122 图）、Q2—Q12（90 图）；**整卷 19 题 325 图合并装配尚未做**。
- **下一步**：
  1. 建议下一步做「HB-016 整卷 19 题 325 图合并装配」隔离小样（只读 5 个既有小样，统一按题号 1—19 排序、保留各题源锚点/缺陷/复核与 `p209/question-sample/v1`，不改正式源）；
  2. 请学科负责人校核 11 张「据图面」图并回填 alt；请题库源修复 Q6「不等额」、Q8「第个碳原子」、Q9/Q12 数字 0 代 O、Q9「颠覆性更强」、Q10 标点、Q11 罗马数字/拉丁 I 混排等疑点；
  3. 公式转写仍建议先定规范（谁写、谁复核、置信度状态位），再逐张转写 79 张公式片段；
  4. `p209/question-sample/v1` 已覆盖单选行内文字/行内图文/选项表、简答参考答案/大题导语等形态，建议交 P-209 裁定是否升正式 schema 与正式存放位；D1—D5 仍待用户裁定（本棒未代裁、未改正式三源、未部署未打包）。

## 九、借鉴与复用说明

- 复用本窗既有 `v35-化学2024Q15Q16` 的 `build/verify/write-readme` 结构、离线深色页面模板与双态/hash 路由；复用 `v35-化学2024小样`（Q1）的 `image-table` 选项表字段先例；复用 `v35-化学2024高图题` 的 role/据图面/复核口径。
- 未新增外部依赖或开源代码；未改任何正式三源、既有小样或应用；本轮仅新增/写入 `回执/P-209/隔离试跑/v35-化学2024Q2Q12/`。
