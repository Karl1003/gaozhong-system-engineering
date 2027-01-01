# P-209 · v35 化学高图题小样：2024 湖北化学 HB-016 · Q13 + Q14（73 图）图文混排小样

> 位置：`回执/P-209/隔离试跑/v35-化学2024高图题/`（只写本目录；未改 `v35-化学2024小样/`、未改任何正式源）
> 结论：**通过（42/42）**——Q13（单选题 3 分 · 36 图）与 Q14（单选题 3 分 · 37 图）共 73 张图，按「题面 → 选项（A–D 行内图文）→ 答案 → 解析」保序转写；文本块去图去标记后与源段**逐字一致**（Q13 245 字 / Q14 427 字，squash 后）；答案 C（Q13）、B（Q14）与源「正确答案」字段及解析末「故选X」一致；**源缺陷 15 条（卷级 1 + Q13 6 + Q14 8）如实登记、原样保留不臆补**；**待人工复核 8 项（6 张单图 + 2 组共 67 张公式片段），覆盖 73/73 张图**。
> 只读源：`数据收集/题库与真题/真题Markdown库-2026-12-20/`（未改动）；未改 v19/v26/物理判断卡/v32/v2-split/content/应用/法/总表/P-200；未跑 git、未部署、未打包、未发布。

## 一、口径

| 项 | 口径 |
| --- | --- |
| 题号切分 | `/(\d{1,2})题型：(单选题\|简答题)\|分值:\s*(\d+)分/g`（全卷切得 19 题、1—19 连续）。本小样只取 **Q13、Q14**；题号标记嵌在行内：`13题型：单选题\|分值: 3分` 在 L77 中段（前接 Q12 解析末「…错误故选D 」），`14题型…` 在 L81 中段（前接 Q13 解析末「…正确故选C 」），`15题型…` 在 L85 中段（前接 Q14 解析末「…正确故选B 」） |
| 题干 / 答案 / 解析三段 | 每题以 `正确答案` 切「题面区 / 答案区」、以紧随其后的 `解析` 切「答案区 / 解析区」。Q13：答案区=`C`；Q14：答案区=`B` |
| 选项区（行内图文） | 题面区在**第一个选项字母**处切开：`stemBlocks` = 题面；`options = {kind:'inline-options', items:[{label, blocks}×4]}`。选项起点判定：字母 `A`→`B`→`C`→`D` 顺序出现，前一字符为空白或图占位、后一字符为图占位（Q13：`A![101]`）或汉字（Q14：`A电解`、` B理论上`、` C阳极`、` D阴极`）；断言恰 4 项且顺序为 A/B/C/D、每项首块为以本项字母开头的文本块、每项至少 1 张图 |
| 块模型 | `{type:'text', text, srcLine}` 或 `{type:'image', file, width, height, alt, role, srcLine}`；块序即文档顺序 |
| 文本块 | **保留源文逐字**（含源 OCR 噪声「共删除6mol」「书写首先」「pH=7」「OH-共12mol」等），只剥离题号/分值/题型/正确答案/解析标记与块首尾空白，按行拆块；不改写、不补写、不合并 |
| 图片块 | 73 张原图**原样拷贝**到 `assets/`，文件名不变（`093.jpg`—`165.jpg`），不裁剪、不压缩、不转码；保留在源文原位；宽高为独立读 JPEG SOF 测得（与源文件重测一致） |
| alt 口径（高图题） | 73 张均**未做公式/文字转写**：67 张公式·方程式·符号片段 alt 统一为 `公式/符号片段（源图，未转写）`；6 张图/结构式按图面写 `据图面：…`（不臆造公式文字）并进 `needsHumanReview`：`100.jpg` 铅物种分布图（图表）、`140.jpg` 电化学装置原理图（装置图）、`147.jpg`/`150.jpg` 二维键线结构式（草酸类二羧酸骨架）、`149.jpg`/`152.jpg` 二维结构式（HO–C(=O)–CH₂–N⁺H₃ 形态的两性离子） |
| 视觉层级 | 页面顺序 = 题面 → 选项（A/B/C/D 各一块，行内图文）→ 答案 → 解析；**36/37 张公式图全部按原位逐张显示，不折叠、不省略**；答案与解析默认隐藏（双态开关） |
| 答案 | 取源「正确答案」字段（Q13=C、Q14=B）；与解析末「故选X」互校一致；`answerBlocks` 为答案区原文块 |
| 源缺陷 | 一律进 `sourceDefects`（`id/where/kind/text`），卷级缺陷进顶层 `sourceDefects`；歧义图/未转写图进 `needsHumanReview`，**不静默丢图** |
| 外部资源 | `index.html` 完全离线自包含：内联 CSS/JS，不加载外链、字体、脚本；图片只走 `assets/` 相对路径（`<img src="assets/…">`，不写进 JS 常量、不用 `data-src/srcset/poster`、不 base64） |

## 二、数据 schema（`data/question-sample-v1.json`，`schema: p209/question-sample/v1`）

```
{
  schema:'p209/question-sample/v1', version:'v1', generatedAt:'2027-01-01', title,
  source: { paper, title, markdown, imageDir, splitRegex, questionNumbers:[13,14], policy,
            altPolicy:{untranscribedFormulaAlt, figureAltPrefix, humanReviewKinds},
            roleDefinitions:{ role → 中文说明 } },
  sourceDefects: [ { id:'HB016-D0', scope:'卷级', where, kind, text } ],          // 卷级 1 条
  imageInventory: [ { question, file, width, height, bytes, sha256, role, section, option?, srcLine, alt } ×73 ],  // 顺序=文档顺序
  questions: [ q13, q14 ]
}
question = {
  question, type, score,
  stemBlocks: [ block… ],
  options: { kind:'inline-options', label, items:[ { label:'A', blocks:[block…] }, … ] },
  answer:'C'|'B', selectedChoice:'C'|'B',
  answerBlocks: [ block… ],
  analysisBlocks: [ block… ],
  counts: { stem, options, answer, analysis, total },
  sourceRefs: { mdStartLine, mdEndLine, mdStartOffset, mdEndOffset,
                anchors:{stem, optionsStart, answer, analysis}, images:[{file,line,section,option?}] },
  sourceDefects: [ { id, where, kind, text } ],
  needsHumanReview: [ { file, kind, reason } | { file:null, files:[…], count, kind:'formula-fragments', reason } ]
}
```

### 两题结构总览

| 题 | 题型/分值 | 源行 | 图总数 | 题面 | 选项 | 解析 | 答案/故选 | 文本字数 |
| --- | --- | --- | ---: | ---: | ---: | ---: | --- | ---: |
| Q13 | 单选题 · 3 分 | L77–L81 | 36 | 8（093—100） | 9（A 101,102｜B 103,104｜C 105,106｜D 107,108,109） | 19（110—128） | C / C | 245 |
| Q14 | 单选题 · 3 分 | L81–L85 | 37 | 12（129—140） | 5（A 141｜B 142,143｜C 144｜D 145） | 20（146—165） | B / B | 427 |
| 合计 | | | **73** | 20 | 14 | 39 | | 672 |

### role 取值与分布（73 张）

| role | 含义 | 张数 | 文件 |
| --- | --- | ---: | --- |
| stem-figure | 题面：图表 / 装置图（据图面描述） | 2 | 100, 140 |
| stem-formula | 题面：公式 / 符号片段（未转写） | 18 | Q13 093—099（7 张）｜Q14 129—139（11 张） |
| option-formula | 选项：公式片段（未转写） | 12 | Q13 101—109（9 张）｜Q14 141, 142, 143 |
| option-equation | 选项：方程式图片（未转写） | 2 | 144, 145 |
| analysis-formula | 解析：公式 / 符号片段（未转写） | 33 | Q13 110—128（19 张）｜Q14 146, 148, 153, 154, 155, 157—165（14 张） |
| analysis-equation | 解析：方程式图片（未转写） | 2 | 151, 156 |
| analysis-structure | 解析：二维结构式（据图面描述） | 4 | 147, 149, 150, 152 |

> role 只对**目视区分过的 6 张图/结构式**与 **4 张方程式**做细分，其余一律保守标 `*-formula`；未做转写的图不写任何公式文字。

## 三、73 图核验表（73/73 与源逐字节一致，合计 170,569 B < 1 MB）

| # | 文件 | 尺寸 | 字节 | 源行 | 区块 | role | 题号 |
| --- | --- | --- | ---: | ---: | --- | --- | ---: |
| 1 | 093.jpg | 73×55 | 818 | L77 | stem | stem-formula | 13 |
| 2 | 094.jpg | 145×47 | 1523 | L77 | stem | stem-formula | 13 |
| 3 | 095.jpg | 26×38 | 509 | L77 | stem | stem-formula | 13 |
| 4 | 096.jpg | 388×52 | 3129 | L77 | stem | stem-formula | 13 |
| 5 | 097.jpg | 245×38 | 2084 | L77 | stem | stem-formula | 13 |
| 6 | 098.jpg | 265×56 | 2404 | L77 | stem | stem-formula | 13 |
| 7 | 099.jpg | 252×52 | 2174 | L77 | stem | stem-formula | 13 |
| 8 | 100.jpg | 274×174 | 7016 | L77 | stem | stem-figure | 13 |
| 9 | 101.jpg | 117×53 | 1235 | L77 | options A | option-formula | 13 |
| 10 | 102.jpg | 235×78 | 2277 | L77 | options A | option-formula | 13 |
| 11 | 103.jpg | 238×48 | 2130 | L77 | options B | option-formula | 13 |
| 12 | 104.jpg | 367×67 | 2932 | L77 | options B | option-formula | 13 |
| 13 | 105.jpg | 83×52 | 955 | L77 | options C | option-formula | 13 |
| 14 | 106.jpg | 740×71 | 6834 | L77 | options C | option-formula | 13 |
| 15 | 107.jpg | 71×51 | 866 | L77 | options D | option-formula | 13 |
| 16 | 108.jpg | 153×45 | 1447 | L77 | options D | option-formula | 13 |
| 17 | 109.jpg | 102×55 | 1125 | L77 | options D | option-formula | 13 |
| 18 | 110.jpg | 116×44 | 999 | L78 | analysis | analysis-formula | 13 |
| 19 | 111.jpg | 166×50 | 1521 | L78 | analysis | analysis-formula | 13 |
| 20 | 112.jpg | 266×50 | 1988 | L78 | analysis | analysis-formula | 13 |
| 21 | 113.jpg | 647×89 | 5983 | L78 | analysis | analysis-formula | 13 |
| 22 | 114.jpg | 189×45 | 1512 | L79 | analysis | analysis-formula | 13 |
| 23 | 115.jpg | 108×44 | 1119 | L79 | analysis | analysis-formula | 13 |
| 24 | 116.jpg | 295×52 | 2724 | L79 | analysis | analysis-formula | 13 |
| 25 | 117.jpg | 292×52 | 2101 | L79 | analysis | analysis-formula | 13 |
| 26 | 118.jpg | 816×45 | 5682 | L80 | analysis | analysis-formula | 13 |
| 27 | 119.jpg | 174×48 | 1469 | L80 | analysis | analysis-formula | 13 |
| 28 | 120.jpg | 762×49 | 5683 | L80 | analysis | analysis-formula | 13 |
| 29 | 121.jpg | 686×49 | 5093 | L80 | analysis | analysis-formula | 13 |
| 30 | 122.jpg | 119×51 | 1320 | L81 | analysis | analysis-formula | 13 |
| 31 | 123.jpg | 87×43 | 920 | L81 | analysis | analysis-formula | 13 |
| 32 | 124.jpg | 489×95 | 4532 | L81 | analysis | analysis-formula | 13 |
| 33 | 125.jpg | 117×50 | 1291 | L81 | analysis | analysis-formula | 13 |
| 34 | 126.jpg | 102×44 | 1116 | L81 | analysis | analysis-formula | 13 |
| 35 | 127.jpg | 91×39 | 871 | L81 | analysis | analysis-formula | 13 |
| 36 | 128.jpg | 134×46 | 1357 | L81 | analysis | analysis-formula | 13 |
| 37 | 129.jpg | 80×48 | 948 | L81 | stem | stem-formula | 14 |
| 38 | 130.jpg | 107×42 | 1163 | L81 | stem | stem-formula | 14 |
| 39 | 131.jpg | 108×49 | 1122 | L81 | stem | stem-formula | 14 |
| 40 | 132.jpg | 64×39 | 803 | L81 | stem | stem-formula | 14 |
| 41 | 133.jpg | 43×48 | 594 | L81 | stem | stem-formula | 14 |
| 42 | 134.jpg | 61×42 | 780 | L81 | stem | stem-formula | 14 |
| 43 | 135.jpg | 72×38 | 952 | L81 | stem | stem-formula | 14 |
| 44 | 136.jpg | 138×47 | 1435 | L81 | stem | stem-formula | 14 |
| 45 | 137.jpg | 440×49 | 3532 | L81 | stem | stem-formula | 14 |
| 46 | 138.jpg | 58×56 | 733 | L81 | stem | stem-formula | 14 |
| 47 | 139.jpg | 405×60 | 2856 | L81 | stem | stem-formula | 14 |
| 48 | 140.jpg | 576×233 | 16034 | L81 | stem | stem-figure | 14 |
| 49 | 141.jpg | 109×63 | 1142 | L81 | options A | option-formula | 14 |
| 50 | 142.jpg | 336×51 | 2948 | L81 | options B | option-formula | 14 |
| 51 | 143.jpg | 155×55 | 1435 | L81 | options B | option-formula | 14 |
| 52 | 144.jpg | 758×60 | 5481 | L81 | options C | option-equation | 14 |
| 53 | 145.jpg | 659×67 | 6583 | L81 | options D | option-equation | 14 |
| 54 | 146.jpg | 76×34 | 822 | L81 | analysis | analysis-formula | 14 |
| 55 | 147.jpg | 156×105 | 1259 | L81 | analysis | analysis-structure | 14 |
| 56 | 148.jpg | 141×56 | 1328 | L81 | analysis | analysis-formula | 14 |
| 57 | 149.jpg | 193×93 | 1520 | L81 | analysis | analysis-structure | 14 |
| 58 | 150.jpg | 211×117 | 2027 | L81 | analysis | analysis-structure | 14 |
| 59 | 151.jpg | 329×68 | 2447 | L81 | analysis | analysis-equation | 14 |
| 60 | 152.jpg | 177×105 | 1227 | L81 | analysis | analysis-structure | 14 |
| 61 | 153.jpg | 145×48 | 1051 | L81 | analysis | analysis-formula | 14 |
| 62 | 154.jpg | 190×50 | 2142 | L81 | analysis | analysis-formula | 14 |
| 63 | 155.jpg | 216×53 | 1856 | L81 | analysis | analysis-formula | 14 |
| 64 | 156.jpg | 889×73 | 7380 | L81 | analysis | analysis-equation | 14 |
| 65 | 157.jpg | 81×33 | 765 | L82 | analysis | analysis-formula | 14 |
| 66 | 158.jpg | 79×50 | 829 | L82 | analysis | analysis-formula | 14 |
| 67 | 159.jpg | 107×32 | 953 | L82 | analysis | analysis-formula | 14 |
| 68 | 160.jpg | 127×34 | 1091 | L82 | analysis | analysis-formula | 14 |
| 69 | 161.jpg | 120×41 | 1070 | L83 | analysis | analysis-formula | 14 |
| 70 | 162.jpg | 86×41 | 821 | L83 | analysis | analysis-formula | 14 |
| 71 | 163.jpg | 106×48 | 1077 | L85 | analysis | analysis-formula | 14 |
| 72 | 164.jpg | 152×42 | 1405 | L85 | analysis | analysis-formula | 14 |
| 73 | 165.jpg | 601×44 | 4219 | L85 | analysis | analysis-formula | 14 |

> 核验方式：`scripts/build.mjs` 把 73 张源图 `copyFileSync` 到 `assets/`（不改名、不改字节），`scripts/verify.mjs` 对 73 张逐张比 `sha256 + 字节数`、并用独立 JPEG 解析重测宽高；断言 04/05/06/09/10/11 覆盖。

## 四、源缺陷清单（15 条，均原样保留、只登记，不臆补）

### 卷级（顶层 `sourceDefects`，1 条）

- **HB016-D0**（md front-matter / 说明行 · meta-inconsistent）：源 MD 头部 `images: 325`，而正文首行说明写「配图：0」（L21）；与实际 325 个图引用 / 325 张图不一致，属源元信息缺陷。本小样只登记，不改源。

### Q13（`sourceDefects` 6 条）

- **Q13-D1**（题号边界 · boundary-glue）：「13题型：单选题|分值: 3分」紧贴 Q12 解析末句「…错误故选D 」之后（L77），「14题型…」紧贴 Q13 解析末「…正确故选C 」之后（L81）；已按切分正则剥离题号标记，未改文字。
- **Q13-D2**（答案/解析标记 · marker-glue）：「正确答案C解析本题考查了…」中「正确答案」「C」「解析」与解析首字连续无分隔（L77）；已按标记剥离，答案字母取源「正确答案」字段。
- **Q13-D3**（选项区 · inline-options）：A–D 选项为行内图文混排，选项号只有单个字母（无「A.」「A、」标点），选项之间仅以一个空格分隔（`…![102] B![103]时，![104] C…`）；按行内选项 A/B/C/D 四项解析，文字逐字保留。
- **Q13-D4**（解析 A–D 段 · sentence-punctuation-missing）：解析 A/B/C/D 四段以「…正确」「…错误」收尾但均无句末标点（L78–L81）；末段「…而溶解，正确故选C」中「故选C」与正文无分隔；原样保留。
- **Q13-D5**（题干/选项交界 · figure-position）：题干「下列说法错误的是（ ）」后紧跟分布图 `![100]` 无分隔符，随后才是选项 A（L77）；100 按源顺序归题面区末尾。
- **Q13-D6**（解析 C 项 · text-image-mixed）：「…电荷守恒为![118]，pH=7时溶液中![119]，则![120]，那么![121]，错误」中「pH=7」以纯文本写出，同题其余量以图片给出（L80）；原样保留，未统一成图。

### Q14（`sourceDefects` 8 条）

- **Q14-D1**（题号边界 · boundary-glue）：「14题型：单选题|分值: 3分」紧贴 Q13 解析末「…正确故选C 」之后（L81），「15题型…」紧贴 Q14 解析末「…正确故选B 」之后（L85）；已按切分正则剥离题号标记，未改文字。
- **Q14-D2**（答案/解析标记 · marker-glue）：「正确答案B解析本题考查了电解池有关概念及陌生方程式书写首先，…」——「正确答案」「B」「解析」与解析首句连续无分隔（L81）。
- **Q14-D3**（选项区 · option-separator-inconsistent）：选项分隔不一致：A 项「A电解一段时间后阳极区…」字母与汉字直接相连无空格，B、C 项前为一个空格，D 项为空格加「D阴极区存在反应」（L81）；按行内选项 A/B/C/D 四项解析，文字逐字保留。
- **Q14-D4**（解析首段 · sentence-punctuation-missing）：「…陌生方程式书写首先，有外接电源，…」中「书写」与「首先」之间缺标点（粘连）；原样保留，待人工复核。
- **Q14-D5**（解析首段 · image-glue）：「…①![150]、![151]![152]![153]阳极区反应物为![154]生成物为![155]方程式为②![156]」：`![151]![152]![153]` 三图连续相邻无文字、`![153]` 紧贴「阳极区」，「生成物为![155]」与「方程式为」之间无标点；原样保留。
- **Q14-D6**（解析 A 项 · suspect-ocr-residue）：「阳极区消耗KOH溶液中的OH-共12mol，得到解离出的OH-共删除6mol，仍然是净减少6mol，正确」中「共删除6mol」疑为编辑/OCR 残留噪声，且「OH-」「12mol」以纯文本写出；原样保留，待人工复核。
- **Q14-D7**（解析 C 项 · terse-analysis）：解析 C 项全句仅「C、见分析，正确」，无推导文本可供机检；源文如此，未臆补。
- **Q14-D8**（题干/配图位置 · figure-position）：题干「电化学催化合成甘氨酸，原理如图，…」所述原理图 `![140]` 实际排在「下列说法错误的是（ ）」之后、选项「A电解…」之前（L81）；按源顺序把 140 归题面区末尾。

## 五、待人工复核（`needsHumanReview`，8 项，覆盖 73/73 张图，图均已原样保留显示）

| # | 范围 | kind | 说明 |
| --- | --- | --- | --- |
| 1 | `100.jpg`（Q13 题面） | figure | 铅物种分布图：alt 为「据图面」描述（横轴 pH 约 4—10、纵轴 δ/% 约 0—100，曲线 Pb²⁺/Pb(OH)⁺/PbCO₃(s)/Pb(CO₃)₂²⁻），未读点转写数值 |
| 2 | `140.jpg`（Q14 题面） | figure | 电化学装置原理图：alt 为「据图面」描述（外接电源、PbCu 电极/H₂SO₄ 溶液、双极膜、Cu 电极/KOH 溶液，左侧附 Pb 面/Cu 面两步表面转化示意），未逐字转写 |
| 3–4 | `147.jpg`、`150.jpg`（Q14 解析） | structure | 二维键线结构式（HO–C(=O)–C(=O)–OH 形态，草酸类二羧酸骨架），未逐原子转写 |
| 5–6 | `149.jpg`、`152.jpg`（Q14 解析） | structure | 二维结构式（HO–C(=O)–CH₂–N⁺H₃ 形态的氨基酸两性离子），未逐原子转写 |
| 7 | Q13 批量 35 张（`093.jpg`—`128.jpg` 中除去 100） | formula-fragments | 高图题公式片段未逐张转写：alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对 |
| 8 | Q14 批量 32 张（`129.jpg`—`165.jpg` 中除去 140/147/149/150/152） | formula-fragments | 同上 |

> 6 张单图 + 35 + 32 = 73，不重不漏（断言 31）。**未把任何未转写的图写成公式文字**，也未标为已校核。

## 六、产物

| 路径 | 说明 |
| --- | --- |
| `data/question-sample-v1.json` | 两题数据：题面/选项/答案/解析块序、行锚点、源缺陷、待复核（78,520 B；sha256 `4e4b1528…b88c482`） |
| `assets/` | 73 张原图原样拷贝（`093.jpg`—`165.jpg`），170,569 B |
| `index.html` | 离线单文件页面：内联 CSS/JS；双态开关（只看题面 / 显示答案与解析，默认隐藏答案）；hash `#all`/`#q13`/`#q14`（`-a` 为答案态）；73 个 `assets/…` 相对图引用（36,390 B；sha256 `ac4d02db…49a1866`） |
| `scripts/build.mjs` | 从源 MD + 源图确定性重建 `data` / `assets` / `index.html`（两次重建哈希一致） |
| `scripts/verify.mjs` | 42 条断言 + 1 条证据项；写 `reports/verify-report.json` |
| `reports/verify-report.json` | 逐条断言结果（42/42 PASS）与摘要 |
| `reports/edge-q13.png` | Edge 无头渲染证据：`#q13`「只看题面」态（题面 8 图 + 选项 9 图，答案隐藏；1100×3300） |
| `reports/edge-q14-answers.png` | Edge 无头渲染证据：`#q14-a`「显示答案与解析」态（37 图按序 + 「正确故选B」；1100×6450） |

## 七、验收命令与实跑输出

```powershell
node "学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v35-化学2024高图题\scripts\build.mjs"
node "学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v35-化学2024高图题\scripts\verify.mjs"
```

实跑输出（2027-01-01）：

```
P209_HB016_DENSE_BUILD OK
data    …\v35-化学2024高图题\data\question-sample-v1.json 4e4b15280055980e questions 2 images 73 assetsCopied 73
html    …\v35-化学2024高图题\index.html ac4d02db8e910e4b
counts Q13 {"stem":8,"options":9,"answer":0,"analysis":19,"total":36} answer C | Q14 {"stem":12,"options":5,"answer":0,"analysis":20,"total":37} answer B
P209_HB016_DENSE_VERIFY PASS 42/42
evidence: E1 Edge 无头渲染证据图（Q13 题面态 / Q14 答案态）=PASS
```

### 42 条断言分组（全部通过）

| 组 | 断言（编号同 `reports/verify-report.json`） |
| --- | --- |
| 结构 | 01 schema/版本/题量/题号表；02 两题单选题 3 分且与源题号标记一致；03 源文切分 19 题连续、Q13 标记 L77 / Q14 L81 / Q15 L85 |
| 图片清单 | 04 清单 73 张连续 093—165、Q13=36 Q14=37（独立扫源 36/37）；05 宽高=独立重测；06 bytes/sha256=源逐字节；07 role 分布；08 section 分布 20/14/39 且 srcLine=源实际行号并落在本题行区间 |
| assets | 09 恰 73 张无多余、名字不变；10 73/73 逐字节一致；11 总字节=清单合计 170,569 B < 1 MB |
| 顺序与引用 | 12 独立扫源 Q13+Q14 区间图序 093—165；13 数据块级文档顺序=源图序；14 引用 73 无重复无缺图且都在 assets；15 图块字段齐全；16 alt 口径（6 张「据图面：」+ 67 张统一文案） |
| Q13 | 17 题面 8 图 093—100、以 100 收尾、含「下列说法错误的是（ ）」；18 选项 4 项 A–D 图分布 101+102｜103+104｜105+106｜107+108+109，首块以本项字母开头；22 解析 19 图 110—128、A、B、C、D 四段、首文本与「故选C」 |
| Q14 | 19 题面 12 图 129—140 以 140 收尾，选项 A 141｜B 142+143｜C 144｜D 145；23 解析 20 图 146—165、A、B、C、D 四段、C 项=「C、见分析，正确」、含「故选B」 |
| 答案 | 20 答案字母=源「正确答案」字段（Q13=C、Q14=B）、=「故选X」、∈A—D；21 answerBlocks=[「C」@L77] / [「B」@L81] |
| 逐字重建 | 24 Q13 文本块去图去标记 = 源段逐字（245 字）；25 Q14 同（427 字）；26 行锚点 Q13 L77—81 / Q14 L81—85，anchors 行号 77×4 / 81×4，偏移单调在块内 |
| 源缺陷 | 27 条目结构完整、id 唯一（Q13-D1..D6、Q14-D1..D8）；28 Q13 关键词（「故选D」「正确答案C解析」「行内图文」「故选C」「![100]」「pH=7」）；29 Q14 关键词（「正确答案B解析」「A电解」「书写首先」「![151]![152]![153]」「共删除6mol」「C、见分析，正确」「![140]」）；30 卷级「配图：0」vs「images: 325」已登记且全篇声明原样保留/未臆补/未改源 |
| 人工复核 | 31 单图 6 条 = 100/140/147/149/150/152 + 组 2 条（35+32）。并集 73 不重不漏；32 kind ∈ {figure, structure} 与 formula-fragments，reason 齐备 |
| HTML | 33 73 个 `<img>` 且 src 全为 `assets/NNN.jpg`；34 图序=assets/093…165；35 分区计数 #q13 36（正文区 17+解析 19）、#q14 37（17+20）、两题各 4 个选项容器；36 无外链/无 `<link>`/无外链 script/无 @import/无 url(http) /无协议相对；37 无 base64 图；38 双态开关 + 默认 `answers-hidden` + `.answers-hidden .solution{display:none}`；39 hash 路由 #all/#q13/#q14 与 -a；40 73 个 img 的 width/height/alt 与数据一致；41 73 个 figcaption=「file · W×H · role 中文名」 |
| 确定性 | 42 两次重建 data / index.html / assets(73) 哈希一致 |
| 证据 | E1 `edge-q13.png`、`edge-q14-answers.png` 存在且 > 5 KB（PASS，不计入 42 条断言） |

### Edge 无头截图命令（可复跑）

```powershell
$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
$u = ([System.Uri]::new("…\v35-化学2024高图题\index.html")).AbsoluteUri
Start-Process $edge -ArgumentList @('--headless','--disable-gpu','--hide-scrollbars','--no-first-run',
  "--user-data-dir=$env:TEMP\edge-shot-v35dense",'--window-size=1100,3300',
  "--screenshot=…\reports\edge-q13.png","$u#q13") -Wait -WindowStyle Hidden
Start-Process $edge -ArgumentList @('--headless','--disable-gpu','--hide-scrollbars','--no-first-run',
  "--user-data-dir=$env:TEMP\edge-shot-v35dense",'--window-size=1100,6450',
  "--screenshot=…\reports\edge-q14-answers.png","$u#q14-a") -Wait -WindowStyle Hidden
```

页面 hash 约定：`#all`（默认，两题）/ `#q13` / `#q14`；加 `-a` 直接进入「显示答案与解析」态（如 `#q14-a`、`#all-a`）。

## 八、判断与下一步建议

- **验证通过的结论**：「高图题」（单题 36—37 张 30×50 px 级公式图）可按同一块模型无损转题——图片原位、逐张显示、不折叠；文本块与源段去图去标记后逐字一致；行内选项（单字母 + 图 + 文字，Q14 甚至字母直接贴汉字）可用「字母 + 前后字符边界」稳定切成 A/B/C/D 四项，且断言可机检。
- **高图题特有的代价**：73 张里 67 张是公式/方程式/符号片段，均未做转写，学生可读性依赖原图分辨率（源图就是低清切片）；6 张图/结构式只做了「据图面」粗描。若要做成「可检索、可读屏」的题面，需另立**公式转写单**（LaTeX/MathML 或纯文本转写 + 人工复核），本小样不臆造公式文字。
- **源缺陷集中在粘连与标点**：题号/答案/解析标记与正文无分隔（两题各有 boundary-glue、marker-glue）、解析段末无句号且「故选X」贴正文、Q14 选项分隔不一致、解析首段「书写首先」缺标点、连续三图无文字、「共删除6mol」疑 OCR 残留、Q14 解析 C 项仅「见分析」。这些是**源的问题**，建议按另单回填 `题库与真题` 勘误台账，本小样不代改源。
- **下一步**：
  1. 把 `build.mjs` 同一套骨架推广到同卷其余高图题（Q17/Q18 等 36—68 图题），只需替换 `IMG_META`（图/结构式目录）与 `*_DEFECTS` 登记表；
  2. 对 6 张 `据图面` 图（100/140/147/149/150/152）请学科负责人做正式转写校核，回填 alt；
  3. 若走「公式转写」路线：先定转写规范（谁写、谁复核、置信度标注），再把 67 张公式片段逐张转写，alt 由统一文案换成转写文本 + 「源图，未转写→已转写」状态位；
  4. 与 `v35-化学2024小样`（Q1+Q19，10 图，41/41）合并时，schema 完全同族（`p209/question-sample/v1`），差异只有 `options.kind = 'inline-options'` 与 `needsHumanReview` 的组条目；建议由 P-209 统一裁定 options 两种 kind 是否进正式 schema。
