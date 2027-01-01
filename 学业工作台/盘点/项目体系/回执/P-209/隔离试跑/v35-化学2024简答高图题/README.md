# P-209 · v35 化学简答高图题小样：2024 湖北化学 HB-016 · Q17 + Q18（122 图）图文混排小样

> 位置：`回执/P-209/隔离试跑/v35-化学2024简答高图题/`（只写本目录；未改 `v35-化学2024高图题/`、`v35-化学2024小样/`、任何正式源）
> 结论：**通过（42/42，E1 证据 PASS）**——Q17（简答题 14 分 · 54 图）与 Q18（简答题 14 分 · 68 图）共 122 张图，按「题面 → 参考答案 → 解析」保序转写；简答题无选项（`options=null`）；文本块去图去标记后与源段**逐字一致**（Q17 801 字 / Q18 802 字，squash 后）；**源缺陷 15 条（卷级 1 + Q17 7 + Q18 7）如实登记、原样保留不臆补**；**待人工复核 9 项（7 张单图 + 2 组共 115 张公式片段），覆盖 122/122 张图**。
> 只读源：`数据收集/题库与真题/真题Markdown库-2026-12-20/`（未改动）；未改 v19/v26/物理判断卡/v32/v2-split/content/应用/法/总表/P-200；未部署、未打包、未发布。

## 一、口径

| 项 | 口径 |
| --- | --- |
| 题号切分 | `/(\d{1,2})题型：(单选题\|简答题)\|分值:\s*(\d+)分/g`（全卷切得 19 题、1—19 连续）。本小样只取 **Q17、Q18**；题号标记均嵌在行内：`17题型：简答题\|分值: 14分` 在 L125 中段（前接 Q16 解析末图 `![195]`），`18题型…` 在 L143 中段（前接 Q17 解析末句），`19题型…` 在 L165 中段（前接 Q18 解析末图 `![317]`） |
| 题干 / 答案 / 解析三段 | 每题以 `正确答案` 切「题面区 / 参考答案区」、以紧随其后的 `解析` 切「参考答案区 / 解析区」。Q17：题面 L125 起、答案 L131 标记、解析 L137 标记；Q18：题面 L143 起、答案 L151 标记、解析 L159 标记 |
| 简答题模型（无选项） | 不设 `options`（`options:null`）；不把参考答案拆成 A/B/C/D；`answer:null`、`answerKind:"reference-answer"`；答案原文块在 `answerBlocks`，解析原文块在 `analysisBlocks`；`subquestions` 从题面文本块提取小问标签（Q17 三个（1）（2）（3）；Q18 四个（1）—（4）） |
| 块模型 | `{type:'text', text, srcLine}` 或 `{type:'image', file, width, height, alt, role, srcLine}`；块序即文档顺序 |
| 文本块 | **保留源文逐字**（含源 OCR 噪声「反应、Ⅱ」「反应1」「客积」「己全部消耗」、答案 `正向进行.` 等），只剥离题号/分值/题型/正确答案/解析标记与块首尾空白，按行拆块；不改写、不补写、不合并 |
| 图片块 | 122 张原图**原样拷贝**到 `assets/`，文件名不变（`196.jpg`—`317.jpg`，其中 `292.gif`），不裁剪、不压缩、不转码；保留在源文原位；宽高为独立读 JPEG SOF / GIF 头测得（与源文件重测一致） |
| alt 口径（高图题） | 122 张均**未做公式/文字转写**：115 张公式·方程式·符号片段 alt 统一为 `公式/符号片段（源图，未转写）`；7 张图表/仪器图/实验表按图面写 `据图面：…`（不臆造公式文字）并进 `needsHumanReview`：`205.jpg`（图1+图2 双曲线图）、`259.jpg`—`262.jpg`（四种仪器图）、`263.jpg`（实验 I–III 三栏表）、`274.jpg`（实验 IV 流程图） |
| 视觉层级 | 页面顺序 = 题面 → 参考答案 → 解析；**122 张图全部按原位逐张显示，不折叠、不省略**；答案与解析默认隐藏（双态开关）；Q18 解析缺（3）在解析末尾显式黄框提示，不臆补 |
| 源缺陷 | 一律进 `sourceDefects`（`id/where/kind/text`），卷级缺陷进顶层 `sourceDefects`；歧义图/未转写图进 `needsHumanReview`，**不静默丢图** |
| 外部资源 | `index.html` 完全离线自包含：内联 CSS/JS，不加载外链、字体、脚本；图片只走 `assets/` 相对路径（`<img src="assets/…">`，不用 `data:image`、不写进 JS 常量） |

## 二、数据 schema（`data/question-sample-v1.json`，`schema: p209/question-sample/v1`）

```
{
  schema:'p209/question-sample/v1', version:'v1', generatedAt:'2027-01-01', title,
  source: { paper, title, markdown, imageDir, splitRegex, questionNumbers:[17,18], policy,
            altPolicy:{untranscribedFormulaAlt, figureAltPrefix, humanReviewKinds},
            roleDefinitions:{ role → 中文说明 } },
  sourceDefects: [ { id:'HB016-D0', scope:'卷级', where, kind, text } ],          // 卷级 1 条
  imageInventory: [ { question, file, width, height, bytes, sha256, role, section, srcLine, alt } ×122 ],  // 顺序=文档顺序
  questions: [ q17, q18 ]
}
question = {
  question, type, score, subquestions:[ '（1）', … ],
  options: null, answer: null, answerKind: 'reference-answer',
  stemBlocks: [ block… ], answerBlocks: [ block… ], analysisBlocks: [ block… ],
  analysisGapNote?: string,                                                    // Q18 专用：缺（3）提示
  counts: { stem, answer, analysis, total },
  sourceRefs: { mdStartLine, mdEndLine, mdStartOffset, mdEndOffset,
                anchors:{stem, answer, analysis}, images:[{file,line,section}] },
  sourceDefects: [ { id, where, kind, text } ],
  needsHumanReview: [ { file, kind, reason } | { file:null, files:[…], count, kind:'formula-fragments', reason } ]
}
```

### 两题结构总览

| 题 | 题型/分值 | 源行 | 图总数 | 题面 | 参考答案 | 解析 | 小问 | 文本字数 |
| --- | --- | --- | ---: | ---: | ---: | ---: | --- | ---: |
| Q17 | 简答题 · 14 分 | L125–L143 | 54 | 24（196—219） | 8（220—227） | 22（228—249） | （1）（2）（3） | 801 |
| Q18 | 简答题 · 14 分 | L143–L165 | 68 | 25（250—274） | 19（275—293，含 292.gif） | 24（294—317） | （1）—（4） | 802 |
| 合计 | | | **122** | 49 | 27 | 46 | | 1,603 |

### role 取值与分布（122 张）

| role | 含义 | 张数 | 文件 |
| --- | --- | ---: | --- |
| stem-figure | 题面：图表 / 仪器图 / 实验表（据图面描述） | 7 | 205, 259, 260, 261, 262, 263, 274 |
| stem-formula | 题面：公式 / 符号片段（未转写） | 42 | Q17 196—204, 206—219（23 张）｜Q18 250—258, 264—273（19 张） |
| answer-formula | 答案：公式 / 符号片段（未转写） | 27 | Q17 220—227（8 张）｜Q18 275—293（19 张） |
| analysis-formula | 解析：公式 / 符号片段（未转写） | 46 | Q17 228—249（22 张）｜Q18 294—317（24 张） |

> role 只对 7 张目视过的图表/仪器图/实验表标 `stem-figure`，其余 115 张保守标 `*-formula`；未做转写的图不写任何公式文字。

## 三、122 图核验表（122/122 与源逐字节一致，合计 236,231 B < 1 MB）

| # | 文件 | 尺寸 | 字节 | 源行 | 区块 | role | 题号 |
| --- | --- | --- | ---: | ---: | --- | --- | ---: |
| 1 | 196.jpg | 116×60 | 1242 | L125 | stem | stem-formula | 17 |
| 2 | 197.jpg | 83×60 | 965 | L125 | stem | stem-formula | 17 |
| 3 | 198.jpg | 570×64 | 4809 | L125 | stem | stem-formula | 17 |
| 4 | 199.jpg | 554×64 | 4530 | L125 | stem | stem-formula | 17 |
| 5 | 200.jpg | 83×60 | 965 | L127 | stem | stem-formula | 17 |
| 6 | 201.jpg | 164×65 | 1609 | L129 | stem | stem-formula | 17 |
| 7 | 202.jpg | 174×81 | 2130 | L129 | stem | stem-formula | 17 |
| 8 | 203.jpg | 65×59 | 840 | L129 | stem | stem-formula | 17 |
| 9 | 204.jpg | 67×51 | 890 | L129 | stem | stem-formula | 17 |
| 10 | 205.jpg | 599×263 | 16071 | L129 | stem | stem-figure | 17 |
| 11 | 206.jpg | 498×52 | 4345 | L129 | stem | stem-formula | 17 |
| 12 | 207.jpg | 72×51 | 799 | L129 | stem | stem-formula | 17 |
| 13 | 208.jpg | 60×44 | 673 | L129 | stem | stem-formula | 17 |
| 14 | 209.jpg | 71×36 | 867 | L129 | stem | stem-formula | 17 |
| 15 | 210.jpg | 45×47 | 621 | L129 | stem | stem-formula | 17 |
| 16 | 211.jpg | 28×78 | 614 | L129 | stem | stem-formula | 17 |
| 17 | 212.jpg | 71×36 | 867 | L129 | stem | stem-formula | 17 |
| 18 | 213.jpg | 45×47 | 621 | L129 | stem | stem-formula | 17 |
| 19 | 214.jpg | 94×42 | 962 | L131 | stem | stem-formula | 17 |
| 20 | 215.jpg | 44×35 | 592 | L131 | stem | stem-formula | 17 |
| 21 | 216.jpg | 72×55 | 806 | L131 | stem | stem-formula | 17 |
| 22 | 217.jpg | 94×42 | 954 | L131 | stem | stem-formula | 17 |
| 23 | 218.jpg | 50×52 | 726 | L131 | stem | stem-formula | 17 |
| 24 | 219.jpg | 99×37 | 1049 | L131 | stem | stem-formula | 17 |
| 25 | 220.jpg | 446×41 | 3220 | L133 | answer | answer-formula | 17 |
| 26 | 221.jpg | 66×50 | 727 | L135 | answer | answer-formula | 17 |
| 27 | 222.jpg | 66×46 | 669 | L135 | answer | answer-formula | 17 |
| 28 | 223.jpg | 66×46 | 669 | L135 | answer | answer-formula | 17 |
| 29 | 224.jpg | 65×41 | 772 | L137 | answer | answer-formula | 17 |
| 30 | 225.jpg | 90×56 | 894 | L137 | answer | answer-formula | 17 |
| 31 | 226.jpg | 481×45 | 3506 | L137 | answer | answer-formula | 17 |
| 32 | 227.jpg | 146×90 | 1690 | L137 | answer | answer-formula | 17 |
| 33 | 228.jpg | 446×41 | 3220 | L139 | analysis | analysis-formula | 17 |
| 34 | 229.jpg | 77×56 | 787 | L139 | analysis | analysis-formula | 17 |
| 35 | 230.jpg | 84×54 | 907 | L139 | analysis | analysis-formula | 17 |
| 36 | 231.jpg | 444×70 | 3121 | L139 | analysis | analysis-formula | 17 |
| 37 | 232.jpg | 452×52 | 3626 | L141 | analysis | analysis-formula | 17 |
| 38 | 233.jpg | 293×65 | 2611 | L141 | analysis | analysis-formula | 17 |
| 39 | 234.jpg | 285×53 | 2112 | L141 | analysis | analysis-formula | 17 |
| 40 | 235.jpg | 277×57 | 2282 | L141 | analysis | analysis-formula | 17 |
| 41 | 236.jpg | 193×53 | 1518 | L141 | analysis | analysis-formula | 17 |
| 42 | 237.jpg | 97×48 | 1016 | L141 | analysis | analysis-formula | 17 |
| 43 | 238.jpg | 385×68 | 3217 | L141 | analysis | analysis-formula | 17 |
| 44 | 239.jpg | 157×45 | 1296 | L141 | analysis | analysis-formula | 17 |
| 45 | 240.jpg | 160×45 | 1294 | L141 | analysis | analysis-formula | 17 |
| 46 | 241.jpg | 68×42 | 761 | L143 | analysis | analysis-formula | 17 |
| 47 | 242.jpg | 68×42 | 761 | L143 | analysis | analysis-formula | 17 |
| 48 | 243.jpg | 128×53 | 1072 | L143 | analysis | analysis-formula | 17 |
| 49 | 244.jpg | 51×30 | 679 | L143 | analysis | analysis-formula | 17 |
| 50 | 245.jpg | 56×38 | 690 | L143 | analysis | analysis-formula | 17 |
| 51 | 246.jpg | 472×52 | 3521 | L143 | analysis | analysis-formula | 17 |
| 52 | 247.jpg | 60×47 | 618 | L143 | analysis | analysis-formula | 17 |
| 53 | 248.jpg | 123×65 | 1358 | L143 | analysis | analysis-formula | 17 |
| 54 | 249.jpg | 60×47 | 618 | L143 | analysis | analysis-formula | 17 |
| 55 | 250.jpg | 62×50 | 744 | L143 | stem | stem-formula | 18 |
| 56 | 251.jpg | 68×51 | 798 | L143 | stem | stem-formula | 18 |
| 57 | 252.jpg | 84×49 | 1003 | L143 | stem | stem-formula | 18 |
| 58 | 253.jpg | 181×72 | 1797 | L143 | stem | stem-formula | 18 |
| 59 | 254.jpg | 161×68 | 1745 | L143 | stem | stem-formula | 18 |
| 60 | 255.jpg | 177×53 | 1766 | L143 | stem | stem-formula | 18 |
| 61 | 256.jpg | 183×65 | 1807 | L143 | stem | stem-formula | 18 |
| 62 | 257.jpg | 177×56 | 1461 | L145 | stem | stem-formula | 18 |
| 63 | 258.jpg | 101×52 | 1058 | L145 | stem | stem-formula | 18 |
| 64 | 259.jpg | 82×134 | 986 | L145 | stem | stem-figure | 18 |
| 65 | 260.jpg | 66×164 | 1126 | L145 | stem | stem-figure | 18 |
| 66 | 261.jpg | 42×150 | 577 | L145 | stem | stem-figure | 18 |
| 67 | 262.jpg | 60×138 | 689 | L145 | stem | stem-figure | 18 |
| 68 | 263.jpg | 665×223 | 16423 | L145 | stem | stem-figure | 18 |
| 69 | 264.jpg | 194×63 | 1855 | L147 | stem | stem-formula | 18 |
| 70 | 265.jpg | 75×43 | 786 | L147 | stem | stem-formula | 18 |
| 71 | 266.jpg | 90×44 | 963 | L147 | stem | stem-formula | 18 |
| 72 | 267.jpg | 189×74 | 1825 | L147 | stem | stem-formula | 18 |
| 73 | 268.jpg | 81×47 | 908 | L147 | stem | stem-formula | 18 |
| 74 | 269.jpg | 76×44 | 803 | L147 | stem | stem-formula | 18 |
| 75 | 270.jpg | 622×55 | 4971 | L149 | stem | stem-formula | 18 |
| 76 | 271.jpg | 79×55 | 725 | L149 | stem | stem-formula | 18 |
| 77 | 272.jpg | 82×70 | 802 | L149 | stem | stem-formula | 18 |
| 78 | 273.jpg | 86×48 | 878 | L149 | stem | stem-formula | 18 |
| 79 | 274.jpg | 393×149 | 7058 | L149 | stem | stem-figure | 18 |
| 80 | 275.jpg | 82×70 | 822 | L155 | answer | answer-formula | 18 |
| 81 | 276.jpg | 58×52 | 649 | L155 | answer | answer-formula | 18 |
| 82 | 277.jpg | 575×58 | 4023 | L155 | answer | answer-formula | 18 |
| 83 | 278.jpg | 84×52 | 850 | L155 | answer | answer-formula | 18 |
| 84 | 279.jpg | 64×54 | 676 | L155 | answer | answer-formula | 18 |
| 85 | 280.jpg | 692×60 | 4818 | L155 | answer | answer-formula | 18 |
| 86 | 281.jpg | 413×74 | 3253 | L155 | answer | answer-formula | 18 |
| 87 | 282.jpg | 84×60 | 751 | L157 | answer | answer-formula | 18 |
| 88 | 283.jpg | 82×64 | 770 | L157 | answer | answer-formula | 18 |
| 89 | 284.jpg | 80×65 | 766 | L157 | answer | answer-formula | 18 |
| 90 | 285.jpg | 184×65 | 1639 | L157 | answer | answer-formula | 18 |
| 91 | 286.jpg | 80×65 | 766 | L157 | answer | answer-formula | 18 |
| 92 | 287.jpg | 141×58 | 1301 | L157 | answer | answer-formula | 18 |
| 93 | 288.jpg | 179×70 | 1632 | L157 | answer | answer-formula | 18 |
| 94 | 289.jpg | 170×63 | 1544 | L157 | answer | answer-formula | 18 |
| 95 | 290.jpg | 191×54 | 1662 | L157 | answer | answer-formula | 18 |
| 96 | 291.jpg | 199×76 | 1838 | L157 | answer | answer-formula | 18 |
| 97 | 292.gif | 375×28 | 3849 | L159 | answer | answer-formula | 18 |
| 98 | 293.jpg | 710×72 | 6350 | L159 | answer | answer-formula | 18 |
| 99 | 294.jpg | 189×62 | 2113 | L163 | analysis | analysis-formula | 18 |
| 100 | 295.jpg | 76×53 | 884 | L163 | analysis | analysis-formula | 18 |
| 101 | 296.jpg | 186×55 | 1682 | L163 | analysis | analysis-formula | 18 |
| 102 | 297.jpg | 74×52 | 829 | L163 | analysis | analysis-formula | 18 |
| 103 | 298.jpg | 510×46 | 3550 | L163 | analysis | analysis-formula | 18 |
| 104 | 299.jpg | 75×43 | 816 | L163 | analysis | analysis-formula | 18 |
| 105 | 300.jpg | 66×63 | 761 | L163 | analysis | analysis-formula | 18 |
| 106 | 301.jpg | 91×52 | 985 | L163 | analysis | analysis-formula | 18 |
| 107 | 302.jpg | 91×52 | 985 | L163 | analysis | analysis-formula | 18 |
| 108 | 303.jpg | 66×63 | 761 | L163 | analysis | analysis-formula | 18 |
| 109 | 304.jpg | 604×73 | 4762 | L163 | analysis | analysis-formula | 18 |
| 110 | 305.jpg | 91×52 | 985 | L163 | analysis | analysis-formula | 18 |
| 111 | 306.jpg | 66×63 | 763 | L163 | analysis | analysis-formula | 18 |
| 112 | 307.jpg | 74×52 | 830 | L163 | analysis | analysis-formula | 18 |
| 113 | 308.jpg | 66×63 | 761 | L163 | analysis | analysis-formula | 18 |
| 114 | 309.jpg | 91×52 | 985 | L163 | analysis | analysis-formula | 18 |
| 115 | 310.jpg | 184×66 | 1684 | L163 | analysis | analysis-formula | 18 |
| 116 | 311.jpg | 184×66 | 1684 | L163 | analysis | analysis-formula | 18 |
| 117 | 312.jpg | 74×52 | 829 | L163 | analysis | analysis-formula | 18 |
| 118 | 313.jpg | 74×52 | 829 | L163 | analysis | analysis-formula | 18 |
| 119 | 314.jpg | 689×68 | 4951 | L163 | analysis | analysis-formula | 18 |
| 120 | 315.jpg | 494×92 | 4381 | L163 | analysis | analysis-formula | 18 |
| 121 | 316.jpg | 789×63 | 5780 | L165 | analysis | analysis-formula | 18 |
| 122 | 317.jpg | 461×44 | 4349 | L165 | analysis | analysis-formula | 18 |

## 四、源缺陷清单（15 条，全部原样保留只登记）

| 编号 | 位置 | 类型 | 登记 |
| --- | --- | --- | --- |
| HB016-D0 | md front-matter / 说明行 | meta-inconsistent | 源 MD 头部 `images: 325`，而正文首行说明写「配图：0」（L21）；与实际 325 个图引用 / 325 张图不一致，属源元信息缺陷。本小样只登记，不改源。 |
| Q17-D1 | 题号边界 | boundary-glue | 「17题型：简答题\|分值: 14分」紧贴 Q16 解析末图 ![195] 之后（L125）；「18题型：简答题\|分值: 14分」紧贴 Q17 解析末句「…所以化学反应速率不变。」之后（L143）；已按切分正则剥离题号标记，未改文字。 |
| Q17-D2 | 答案/解析标记 | marker-glue | 「…其原因是______________________。正确答案」中「正确答案」紧贴题干末句（L131）；答案末「…所以化学反应速率不变解析」中「解析」紧贴答案末字（L137）；已按标记剥离，未改文字。 |
| Q17-D3 | 题干反应式 | inline-equation-glue | 「反应I：![198]反应II：![199]」中两反应式图片与「反应II」之间无标点或换行分隔（L125）；原样保留。 |
| Q17-D4 | 配图位置 | figure-position | 图1（lgK 与 T 关系曲线）与图2（BaC₂产率与时间关系曲线）合为一张图 ![205]（599×263，含「图1」「图2」两子图），排在（2）中「见图1」之后；但（3）才引用图2，图2 实际位于（2）的配图处（L127–L129）；按源顺序归题面区，未拆分。 |
| Q17-D5 | 小问编号 | subquestion-numbering | 题干（2）只列①、②两小问，而参考答案（2）与解析（2）均出现①、②、③三条（解析③为「K只受温度影响…改变客积…」）；源文小问编号不一致，原样保留，未补写题干。 |
| Q17-D6 | OCR/文字 | suspect-ocr-residue | 「反应、Ⅱ的…」（缺「I」）、「只发生反应1」（「1」疑为「I」）、「改变客积」（疑为「容积」）、「己全部消耗」（疑为「已全部消耗」）；源文如此，原样保留，待人工复核。 |
| Q17-D7 | 答案（3） | answer-numbering-glue | 参考答案（3）「①![224]②速率不变至![225]产率接近100%③容器中只有反应Ⅱ：![226]…」中「①」「②」「③」连续排布、图与文字之间无标点或换行（L133–L135）；原样保留。 |
| Q18-D1 | 题号边界 | boundary-glue | 「18题型：简答题\|分值: 14分」紧贴 Q17 解析末句（L143）；「19题型：简答题\|分值: 14分」紧贴 Q18 解析末图 ![317] 之后（L165）；已按切分正则剥离题号标记，未改文字。 |
| Q18-D2 | 答案/解析标记 | marker-glue | 「…的分子式分别为___________、___________。正确答案」中「正确答案」紧贴题干（L151）；答案末「…②![293]解析」中「解析」紧贴答案图（L159）；已按标记剥离，未改文字。 |
| Q18-D3 | 配图位置 | figure-position | 实验 I–III 三栏实验表 ![263]（665×223）直接排在（1）器材选项「d．![262]」之后无分隔符，且无「图」编号或引出语；按源顺序归题面区，未移位。 |
| Q18-D4 | 实验编号 | experiment-numbering-conflict | 题干开头称「室温下进行了实验I~IV」，（4）却称「实验V中，A到B…」；图 ![274] 图题为「实验 IV」，（4）所述 A→B→C 流程实为实验 IV，源文实验编号前后不一致（L145、L151、L155）；原样保留，待人工复核。 |
| Q18-D5 | 解析（3） | analysis-missing | 参考答案列有（1）（2）（3）（4），但「解析」部分只有（1）（2）（4），缺（3）的解析（L159–L165）；未臆补，已在页面显式提示。 |
| Q18-D6 | 答案（3）/解析（2）标点 | punctuation-glue | 答案（3）末句「…因此，上述反应能够正向进行.」以英文句点收尾；「导致![288]几乎不能转化为![289]这样使得…」图后缺标点，且「分别与![284]配位时」前文重复「配位时」；解析（2）末「…离子方程式为![314]、![315].」亦用英文句点（L155、L157、L163）；原样保留。 |
| Q18-D7 | 解析（2） | text-image-mixed | 解析（2）中「CoSO4溶液中存在大量的…」「30%的…」「32：3」等以纯文本写出，同题其余化学式多为图片；源文混排如此，未统一改写。 |

## 五、待人工复核（9 项，覆盖 122/122 张图）

| # | 对象 | kind | 说明 |
| --- | --- | --- | --- |
| 1 | `205.jpg`（Q17） | figure | 据图面：图1 lgK 与 T 的关系曲线（横轴 T/K 约 1200—2000，纵轴 lgK 约 -4—4；实线标注反应I并标出 (1320, 0)、(1585, 2.5)，虚线标注反应II并标出 (1585, -1.5)）；图2 BaC₂产率与时间的关系曲线（横轴时间 t₁—t₃，纵轴 BaC₂产率/% 0—100；实线 1823 K 升至接近 100%，虚线 1400 K 接近 0）；未读点转写数值 |
| 2 | Q17 批量 53 张（`196.jpg`—`249.jpg` 中除去已单列图） | formula-fragments | 高图题公式片段未逐张转写：本题 53 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。 |
| 3 | `259.jpg`（Q18） | figure | 据图面：实验仪器图（带塞圆底烧瓶，选项 a）；未转写文字 |
| 4 | `260.jpg`（Q18） | figure | 据图面：实验仪器图（带塞容量瓶，选项 b）；未转写文字 |
| 5 | `261.jpg`（Q18） | figure | 据图面：实验仪器图（胶头滴管，选项 c）；未转写文字 |
| 6 | `262.jpg`（Q18） | figure | 据图面：实验仪器图（试管，选项 d）；未转写文字 |
| 7 | `263.jpg`（Q18） | figure | 据图面：实验 I/II/III 三栏实验表（上行操作示意、下行现象：实验I无明显变化；实验II溶液变为红色并伴有气泡产生；实验III溶液变为墨绿色并持续产生能使带火星木条复燃的气体）；未逐字转写 |
| 8 | `274.jpg`（Q18） | figure | 据图面：实验 IV 流程图（A 管新制 1 mol·L⁻¹ 钴配合物溶液，慢慢加入稀硫酸酸化得到 B，稍长时间放置得到 C）；未逐字转写 |
| 9 | Q18 批量 62 张（`250.jpg`—`317.jpg` 中除去已单列图） | formula-fragments | 高图题公式片段未逐张转写：本题 62 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。 |

> 7 张单图 + 115 张批量 = 122 张，不重不漏（断言 30）。**未把任何未转写的图写成公式文字**，也未标为已校核。

## 六、产物

| 路径 | 说明 |
| --- | --- |
| `data/question-sample-v1.json` | 两题数据：题面/参考答案/解析块序、行锚点、源缺陷、待复核（118,784 B；sha256 `582ef4d08f65eb17…`） |
| `assets/` | 122 张原图原样拷贝（`196.jpg`—`317.jpg`，含 `292.gif`），236,231 B |
| `index.html` | 离线单文件页面：内联 CSS/JS；双态开关（只看题面 / 显示答案与解析，默认隐藏答案）；hash `#all`/`#q17`/`#q18`（`-a` 为答案态）；122 个 `assets/…` 相对图引用（52,108 B；sha256 `7659f2722be5e075…`） |
| `scripts/build.mjs` | 从源 MD + 源图确定性重建 `data` / `assets` / `index.html`（两次重建哈希一致） |
| `scripts/verify.mjs` | 42 条断言 + 1 条证据项；写 `reports/verify-report.json` |
| `scripts/write-readme.mjs` | 由数据与产物生成本 README |
| `reports/verify-report.json` | 逐条断言结果（42/42 PASS）与摘要 |
| `reports/edge-q17.png` | Edge 无头渲染证据：`#q17`「只看题面」态（题面 24 图，答案隐藏；1100×4200） |
| `reports/edge-q18-answers.png` | Edge 无头渲染证据：`#q18-a`「显示答案与解析」态（68 图按序 + Q18 解析缺（3）提示；1100×11400） |

## 七、验收命令与实跑输出

```powershell
node "学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v35-化学2024简答高图题\scripts\build.mjs"
node "学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v35-化学2024简答高图题\scripts\verify.mjs"
node "学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v35-化学2024简答高图题\scripts\write-readme.mjs"
```

实跑输出（2027-01-01）：

```
P209_HB016_FREE_BUILD OK
data    …\v35-化学2024简答高图题\data\question-sample-v1.json 582ef4d08f65eb17 questions 2 images 122 assetsCopied 122
html    …\v35-化学2024简答高图题\index.html 7659f2722be5e075
counts Q17 {"stem":24,"answer":8,"analysis":22,"total":54} | Q18 {"stem":25,"answer":19,"analysis":24,"total":68}
P209_HB016_FREE_VERIFY PASS 42/42
evidence: E1 Edge 无头渲染证据图（Q17 题面态 / Q18 答案态）=PASS
```

### 42 条断言分组（全部通过）

| 组 | 断言（编号同 `reports/verify-report.json`） |
| --- | --- |
| 结构 | 01 schema/版本/题量/题号表；02 两题简答题 14 分、options/answer=null、answerKind=reference-answer；03 源文切分 19 题连续、Q17 标记 L125 / Q18 L143 / Q19 L165 |
| 图片清单 | 04 清单 122 张连续 196—317（292.gif）、Q17=54 Q18=68（独立扫源 54/68）；05 宽高=独立重测；06 bytes/sha256=源逐字节；07 role 分布 7/42/27/46；08 section 分布 49/27/46 且 srcLine=源实际行号并落在本题行区间 |
| assets | 09 恰 122 张无多余、名字不变；10 122/122 逐字节一致；11 总字节=清单合计 236,231 B < 1 MB |
| 顺序与引用 | 12 独立扫源 Q17+Q18 区间图序 196—317；13 数据块级文档顺序=源图序；14 引用 122 无重复无缺图且都在 assets；15 图块字段齐全；16 alt 口径（7 张「据图面：」+115 张统一文案） |
| Q17 | 17 三段计数 24/8/22 逐张对齐；18 小问（1）（2）（3）、首块文本「用」+次块 196 图、含「反应I：」「反应II：」「回答下列问题：」「图1」「图2」、末块「其原因是」空栏文本 |
| Q18 | 19 三段计数 25/19/24 逐张对齐；20 小问（1）—（4）、首块「学习小组为探究」、倒二块 274 图、末块（4）「实验V中」文本、含「室温下进行了实验I~IV」 |
| 答案与解析 | 21 Q17 答案含（1）（2）（3）、「速率不变至」「产率接近100%」「所以化学反应速率不变」；答案块 17、解析块 45；22 Q18 答案含（1）—（4）、「b、c；」「上述反应能够正向进行.」、解析有（1）（2）（4）无（3）、analysisGapNote 提示缺（3） |
| 逐字重建 | 23 Q17 文本块去图去标记 = 源段逐字（801 字）；24 Q18 同（802 字）；25 行锚点 Q17 L125—143 anchors 125/131/137、Q18 L143—165 anchors 143/151/159，偏移单调在块内 |
| 源缺陷 | 26 条目结构完整、id 唯一（Q17-D1..D7、Q18-D1..D7）；27 Q17 关键词（「正确答案」「解析」「反应I：![198]反应II：![199]」「图2」「①、②、③」「反应、Ⅱ」「客积」「己全部消耗」「①![224]②」「![195]」）；28 Q18 关键词（「正确答案」「293」「![263]」「d．![262]」「实验V」「实验 IV」「缺（3）」「正向进行.」「CoSO4」「![317]」）；29 卷级「配图：0」vs「images: 325」已登记且 policy/缺陷声明原样保留/未臆补/不改写 |
| 人工复核 | 30 单图 7 条 = 205/259/260/261/262/263/274 + 组 2 条（53+62）；并集 122 不重不漏；31 单图 kind=figure、组 kind=formula-fragments，reason 齐备 |
| HTML | 32 122 个 `<img>` 且 src 全为 `assets/NNN.jpg` 或 `assets/292.gif`；33 图序=assets/196…317；34 分区计数 #q17 54（正文 24+答案解析 30）、#q18 68（正文 25+答案解析 43）、无选项容器 `class="opt"`；35 无外链/无 `<link>`/无外链 script/无 @import/无 url(http)/无协议相对；36 无 base64 图；37 双态开关 + 默认 `answers-hidden` + `.answers-hidden .solution{display:none}`；38 hash 路由 #all/#q17/#q18 与 -a + gapnote；39 122 个 img 的 width/height/alt 与数据一致；40 122 个 figcaption=「file · W×H · role 中文名」（含 292.gif）；41 「参考答案」「解析」双标题 + Q17 末块空栏文本 |
| 确定性 | 42 两次重建 data / index.html / assets(122) 哈希一致 |
| 证据 | E1 `edge-q17.png`、`edge-q18-answers.png` 存在且 > 5 KB（PASS，不计入 42 条断言） |

### Edge 无头截图命令（可复跑）

```powershell
$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
$u = ([System.Uri]::new("…\v35-化学2024简答高图题\index.html")).AbsoluteUri
Start-Process $edge -ArgumentList @('--headless=new','--disable-gpu','--hide-scrollbars','--no-first-run',
  "--user-data-dir=$env:TEMP\edge-shot-v35free",'--window-size=1100,4200',
  "--screenshot=…\reports\edge-q17.png","$u#q17") -Wait -WindowStyle Hidden
Start-Process $edge -ArgumentList @('--headless=new','--disable-gpu','--hide-scrollbars','--no-first-run',
  "--user-data-dir=$env:TEMP\edge-shot-v35free",'--window-size=1100,16000',
  "--screenshot=…\reports\edge-q18-answers.png","$u#q18-a") -Wait -WindowStyle Hidden
```

> `edge-q18-answers.png` 为 16000 高窗口截取后裁掉底部空白至 1100×11400；页面 hash 约定：`#all`（默认，两题）/ `#q17` / `#q18`；加 `-a` 直接进入「显示答案与解析」态（如 `#q18-a`、`#all-a`）。

## 八、判断与下一步建议

- **验证通过的结论**：简答题（14 分、54—68 图、多小问、含实验表/仪器图/流程图）可按同一块模型无损转题——无选项时不硬造 `options`，题面/参考答案/解析三段保序、逐张图原位显示；文本块与源段去图去标记后逐字一致；Q18 解析缺（3）这类**源内容缺口**用 `analysisGapNote` 显式提示且不臆补，可作为缺口登记范式。
- **高图题代价**：122 张里 115 张是公式/方程式/符号片段，均未做转写，可读性依赖源低清切片；7 张图/表只做「据图面」粗描。若要做成可检索、可读屏题面，需另立**公式转写单**（LaTeX/MathML 或纯文本转写 + 人工复核），本小样不臆造公式文字。
- **源缺陷集中在粘连、编号矛盾与缺解析**：Q17 题号/答案/解析标记粘连、图2 合在（2）的 205 图里、题干（2）仅①②而答案/解析有③、OCR「反应、Ⅱ」「客积」「己全部消耗」；Q18 标记粘连、263 实验表接在 d 选项后、题干「实验V」与图 274「实验 IV」编号冲突、**解析缺（3）**、答案（3）英文句点与缺标点、CoSO4 纯文本混排。建议按另单回填 `题库与真题` 勘误台账，本小样不代改源。
- **下一步**：
  1. 2024 化学 HB-016 已覆盖 Q1+Q19（10 图）、Q13+Q14（73 图）、Q17+Q18（122 图）共 8 题 205 图；按 D4 推荐 A，可继续铺 Q15/Q16（同卷剩余高图选择题）或先做**整卷 19 题 325 图合并装配**（需补 Q2—Q12 等）；
  2. 把 `p209/question-sample/v1` 的 free-response 扩展字段（`options:null`、`answerKind`、`answerBlocks`、`analysisBlocks`、`analysisGapNote`）与选择题 `inline-options` 一并交 P-209 裁定是否入正式 schema；
  3. 7 张「据图面」图（205/259—263/274）请学科负责人正式转写校核回填 alt；Q18 解析缺（3）待题库源修复（与 HB-016 Q19 解析缺(1)(4) 同单跟进）；
  4. 公式转写仍建议先定规范（谁写、谁复核、置信度状态位），再逐张转写 115 张公式片段。
