# P-209 · v35 化学 Q15+Q16 小样：2024 湖北化学 HB-016 · Q15 + Q16（30 图）图文混排小样

> 位置：`回执/P-209/隔离试跑/v35-化学2024Q15Q16/`（只写本目录；未改 `v35-化学2024高图题/`、`v35-化学2024简答高图题/`、`v35-化学2024小样/`、任何正式源）
> 结论：**通过（42/42，E1 证据 PASS）**——Q15（单选题 3 分 · 2 图，行内文字选项 A–D、答案 B）与 Q16（简答题 13 分 · 28 图，六问）共 30 张图，按「题面 →（选项）→ 参考答案 → 解析」保序转写；文本块去图去标记后与源段**逐字一致**（Q15 429 字 / Q16 776 字，squash 后）；**源缺陷 14 条（卷级 1 + Q15 7 + Q16 6）如实登记、原样保留不臆补**；**待人工复核 6 项（5 张单图 + 1 组 25 张公式片段），覆盖 30/30 张图**；大题导语「简答题（综合题）」单列 `paperSections`，不混入 Q15 解析。
> 只读源：`数据收集/题库与真题/真题Markdown库-2026-12-20/`（未改动）；未改 v19/v26/物理判断卡/v32/v2-split/content/应用/法/总表/P-200；未部署、未打包、未发布。

## 一、口径

| 项 | 口径 |
| --- | --- |
| 题号切分 | `/(\d{1,2})题型：(单选题\|简答题)\|分值:\s*(\d+)分/g`（全卷切得 19 题、1—19 连续）。本小样只取 **Q15、Q16**；Q15 标记在 L85 行内（前接 Q14 解析末「…故选B 」），Q16 标记在 L89 行内（前接大题导语），Q17 标记在 L125 行内（前接 Q16 解析末图 `![195]`） |
| 题干 / 答案 / 解析三段 | 每题以 `正确答案` 切「题面区 / 参考答案区」、以紧随其后的 `解析` 切「参考答案区 / 解析区」。Q15：题面/选项/答案/解析标记均 L85，解析延伸至 L89；Q16：题面 L89 起、答案 L101 标记、解析 L113 标记 |
| 单选题模型（Q15） | `options.kind="inline-options"`，A–D 四项从同行内联文字按单字母边界切分（无选项图）；`answer:"B"`、`selectedChoice:"B"`（源「正确答案B」与解析末「故选B」一致）；`analysisBlocks` 5 块（首段 + A–D 段），末块保留源文「正确故选B」 |
| 简答题模型（Q16） | `options:null`、`answer:null`、`answerKind:"reference-answer"`；保留 `stemBlocks` / `answerBlocks` / `analysisBlocks` 三段；`subquestions` 从题面文本块提取（（1）—（6））；`answerItems:[1..6]`、`analysisItems:[1..6]`、`missingAnalysisItems:[]` |
| 大题导语 | 「简答题（综合题）本大题共55分。简答应写出文字说明、证明过程或演算步骤。」（L89）在源文紧贴 Q15 解析 D 末「…正确故选B」之后；单列顶层 `paperSections`（`afterQuestion:15`、`beforeQuestion:16`），页面显示在 Q15 与 Q16 之间且随 Q16 显隐，不混入 Q15 解析 |
| 块模型 | `{type:'text', text, srcLine}` 或 `{type:'image', file, width, height, alt, role, srcLine}`；块序即文档顺序 |
| 文本块 | **保留源文逐字**（含「元电子数」、答案/解析粘连标点、解析（6）数字「0」等），只剥离题号/分值/题型/正确答案/解析标记与块首尾空白，按行拆块；不改写、不补写、不合并 |
| 图片块 | 30 张原图**原样拷贝**到 `assets/`，文件名不变（`166.jpg`—`195.jpg`，全 jpg），不裁剪、不压缩、不转码；保留在源文原位；宽高为独立读 JPEG SOF 测得（与源文件重测一致） |
| alt 口径 | 25 张公式/方程式/符号片段未做文字转写，alt 统一为 `公式/符号片段（源图，未转写）`；5 张按图面写 `据图面：…` 并进 `needsHumanReview`：`166.jpg`（“分子客车”结构示意图）、`167.jpg`（三种芳烃结合常数表）、`169.jpg`（提取铍工艺流程图）、`182.jpg` 与 `187.jpg`（1s 轨道表示式） |
| 视觉层级 | 页面顺序 = Q15（题面→选项→答案→解析）→ 大题导语 → Q16（题面→参考答案→解析）；**30 张图全部按原位逐张显示，不折叠、不省略**；答案与解析默认隐藏（双态开关） |
| 源缺陷 | 一律进 `sourceDefects`（`id/where/kind/text`），卷级缺陷进顶层 `sourceDefects`；歧义/未转写图进 `needsHumanReview`，**不静默丢图** |
| 外部资源 | `index.html` 完全离线自包含：内联 CSS/JS，不加载外链、字体、脚本；图片只走 `assets/` 相对路径（`<img src="assets/…">`，不用 `data:image`、不写进 JS 常量） |

## 二、数据 schema（`data/question-sample-v1.json`，`schema: p209/question-sample/v1`）

```
{
  schema:'p209/question-sample/v1', version:'v1', generatedAt:'2027-01-01', title,
  source: { paper, title, markdown, imageDir, splitRegex, questionNumbers:[15,16], policy,
            altPolicy:{untranscribedFormulaAlt, figureAltPrefix, humanReviewKinds}, roleDefinitions },
  sourceDefects: [ { id:'HB016-D0', scope:'卷级', where, kind, text } ],          // 卷级 1 条
  paperSections: [ { id, title, text, afterQuestion:15, beforeQuestion:16, srcLine:89, srcOffset } ],
  imageInventory: [ { question, file, width, height, bytes, sha256, role, section, srcLine, alt } ×30 ],  // 顺序=文档顺序
  questions: [ q15, q16 ]
}
q15 = { question:15, type:"单选题", score:3, stemBlocks, options:{kind:"inline-options", items:[A..D]},
        answer:"B", selectedChoice:"B", answerBlocks, analysisBlocks, counts, sourceRefs, sourceDefects, needsHumanReview }
q16 = { question:16, type:"简答题", score:13, subquestions:["（1）".."（6）"], options:null, answer:null, answerKind:"reference-answer",
        stemBlocks, answerBlocks, analysisBlocks, answerItems:[1..6], analysisItems:[1..6], missingAnalysisItems:[], counts, sourceRefs, sourceDefects, needsHumanReview }
```

### 两题结构总览

| 题 | 题型/分值 | 源行 | 图总数 | 题面 | 选项 | 参考答案 | 解析 | 小问/选项 | 文本字数 |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | --- | ---: |
| Q15 | 单选题 · 3 分 | L85–L89 | 2 | 2（166—167） | 0（行内文字 A–D） | 0（答案字母 B） | 0 | 4 项 A/B/C/D | 429 |
| Q16 | 简答题 · 13 分 | L89–L125 | 28 | 14（168—181） | — | 3（182—184） | 11（185—195） | （1）—（6） | 776 |
| 合计 | | | **30** | 16 | 0 | 3 | 11 | | 1205 |

### role 取值与分布（30 张）

| role | 含义 | 张数 | 文件 |
| --- | --- | ---: | --- |
| stem-figure | 题面：图 / 表 / 流程图（据图面描述） | 3 | 166, 167, 169 |
| stem-formula | 题面：公式 / 符号片段（未转写） | 13 | 168, 170—181 |
| answer-orbital | 答案：轨道表示式（据图面描述） | 1 | 182 |
| answer-formula | 答案：公式 / 符号片段（未转写） | 2 | 183, 184 |
| analysis-formula | 解析：公式 / 符号片段（未转写） | 10 | 185, 186, 188—195 |
| analysis-orbital | 解析：轨道表示式（据图面描述） | 1 | 187 |

## 三、30 图核验表（30/30 与源逐字节一致，合计 66,748 B < 1 MB）

| # | 文件 | 尺寸 | 字节 | 源行 | 区块 | role | 题号 |
| --- | --- | --- | ---: | ---: | --- | --- | ---: |
| 1 | 166.jpg | 432×173 | 11632 | L85 | stem | stem-figure | 15 |
| 2 | 167.jpg | 613×177 | 10583 | L85 | stem | stem-figure | 15 |
| 3 | 168.jpg | 247×63 | 2397 | L89 | stem | stem-formula | 16 |
| 4 | 169.jpg | 576×112 | 9698 | L89 | stem | stem-figure | 16 |
| 5 | 170.jpg | 514×74 | 4221 | L89 | stem | stem-formula | 16 |
| 6 | 171.jpg | 78×64 | 871 | L91 | stem | stem-formula | 16 |
| 7 | 172.jpg | 78×64 | 871 | L95 | stem | stem-formula | 16 |
| 8 | 173.jpg | 72×56 | 786 | L95 | stem | stem-formula | 16 |
| 9 | 174.jpg | 206×48 | 2025 | L97 | stem | stem-formula | 16 |
| 10 | 175.jpg | 144×51 | 1431 | L101 | stem | stem-formula | 16 |
| 11 | 176.jpg | 49×43 | 686 | L101 | stem | stem-formula | 16 |
| 12 | 177.jpg | 46×41 | 648 | L101 | stem | stem-formula | 16 |
| 13 | 178.jpg | 49×44 | 681 | L101 | stem | stem-formula | 16 |
| 14 | 179.jpg | 46×41 | 648 | L101 | stem | stem-formula | 16 |
| 15 | 180.jpg | 43×39 | 648 | L101 | stem | stem-formula | 16 |
| 16 | 181.jpg | 150×37 | 1239 | L101 | stem | stem-formula | 16 |
| 17 | 182.jpg | 97×141 | 1350 | L103 | answer | answer-orbital | 16 |
| 18 | 183.jpg | 755×43 | 5671 | L109 | answer | answer-formula | 16 |
| 19 | 184.jpg | 241×44 | 2148 | L113 | answer | answer-formula | 16 |
| 20 | 185.jpg | 55×34 | 539 | L115 | analysis | analysis-formula | 16 |
| 21 | 186.jpg | 72×47 | 677 | L115 | analysis | analysis-formula | 16 |
| 22 | 187.jpg | 65×113 | 912 | L115 | analysis | analysis-orbital | 16 |
| 23 | 188.jpg | 63×49 | 694 | L119 | analysis | analysis-formula | 16 |
| 24 | 189.jpg | 61×50 | 687 | L119 | analysis | analysis-formula | 16 |
| 25 | 190.jpg | 67×43 | 736 | L119 | analysis | analysis-formula | 16 |
| 26 | 191.jpg | 57×34 | 650 | L119 | analysis | analysis-formula | 16 |
| 27 | 192.jpg | 60×49 | 717 | L121 | analysis | analysis-formula | 16 |
| 28 | 193.jpg | 68×56 | 716 | L121 | analysis | analysis-formula | 16 |
| 29 | 194.jpg | 81×46 | 864 | L121 | analysis | analysis-formula | 16 |
| 30 | 195.jpg | 155×42 | 1322 | L125 | analysis | analysis-formula | 16 |

## 四、源缺陷清单（14 条，全部原样保留只登记）

| 编号 | 位置 | 类型 | 登记 |
| --- | --- | --- | --- |
| HB016-D0 | md front-matter / 说明行 | meta-inconsistent | 源 MD 头部 `images: 325`，而正文首行说明写「配图：0」（L21）；与实际 325 个图引用 / 325 张图不一致，属源元信息缺陷。本小样只登记，不改源。 |
| Q15-D1 | 题号边界 | boundary-glue | 「15题型：单选题\|分值: 3分」紧贴 Q14 解析末「…正确故选B 」之后（L85）；「16题型：简答题\|分值: 13分」紧贴本节导语「…简答应写出文字说明、证明过程或演算步骤。」之后（L89）；已按切分正则剥离题号标记，未改文字。 |
| Q15-D2 | 答案/解析标记 | marker-glue | 「…结合正确答案B解析本题通过提供新型有机分子…」中「正确答案」「B」「解析」与前后文连续无分隔（L85）；解析 D 末「…结合，正确故选B简答题（综合题）…」中「故选B」后紧贴「简答题（综合题）」大题导语（L89）；已按标记剥离并单列 paperSections，未改文字。 |
| Q15-D3 | 选项区 | inline-options | 选项 A–D 同行内联：「…![166]![167]A芳烃与…超分子 B并四苯… C从分子… D芳烃元电子数…」——选项号只有单个字母（无「A.」「A、」），选项之间仅以一个空格分隔，且部分选项末尾有多余空格（L85）；按行内选项 A/B/C/D 拆四项，文字逐字保留。 |
| Q15-D4 | 选项 D / 解析 D | suspect-ocr-residue | 选项 D「芳烃元电子数越多越有利于和“分子客车”的结合」中「元电子数」与解析 D「芘、并四苯、蔻中π电子数逐渐增多…芳烃π电子数越多」不一致，「元」疑为「π」的 OCR 误识；按保留源文原则原样保留，待人工复核。 |
| Q15-D5 | 题干/配图位置 | figure-position | 题干「…下列说法错误的是（ ）」后紧跟图 ![166]（“分子客车”结构示意图）与表 ![167]（结合常数表）两张图，图与图、图与选项 A 之间无标点或换行分隔（L85）；按源顺序归题面区，未拆分。 |
| Q15-D6 | 解析 A–D 段 | sentence-punctuation-missing | 解析首段「本题通过提供新型有机分子，考查了阅读和获取信息的能力」句末无标点且尾随两空格；解析 A/B/C/D 四段分别以「正确」「错误」「正确」「正确」收尾亦均无句末标点（L85–L89）；原样保留。 |
| Q15-D7 | 大题导语 | section-heading-glue | 「简答题（综合题）本大题共55分。简答应写出文字说明、证明过程或演算步骤。」是卷面大题导语，却紧贴 Q15 解析 D 末「…正确故选B」之后、位于 Q15 题块源区间内（L89）；已单列 paperSections（Q15 后、Q16 前），不混入 Q15 解析。 |
| Q16-D1 | 题号边界 | boundary-glue | 「16题型：简答题\|分值: 13分」紧贴 Q15 后的大题导语「…简答应写出文字说明、证明过程或演算步骤。」之后（L89）；「17题型：简答题\|分值: 14分」紧贴 Q16 解析（6）末图 ![195] 之后（L125）；已按切分正则剥离题号标记，未改文字。 |
| Q16-D2 | 答案/解析标记 | marker-glue | 「…其化学式为______________________。正确答案」中「正确答案」紧贴题干（6）末句（L101）；答案（6）「![184]解析」中「解析」紧贴答案图 ![184]（L113）；已按标记剥离，未改文字。 |
| Q16-D3 | 参考答案（1）（6） | answer-image-only | 参考答案（1）只有图 ![182]（1s 轨道表示式）、（6）只有图 ![184]（配合物化学式），无文字答案（L103、L113）；源文如此，未臆补文字。 |
| Q16-D4 | 解析（1）（4）（6） | sentence-punctuation-missing | 解析（1）「基态![185]电子排布为![186]，由泡利原理得为![187]」以图收尾无句末标点；解析（4）「…可以在反萃取分液步再利用」以「再利用」收尾无标点；解析（6）「…Be与Be之间总共有六个![195]」以图收尾无标点（L115、L121、L125）；原样保留。 |
| Q16-D5 | 解析（4）（6） | suspect-ocr-residue | 解析（4）「可以在反萃取分液步再利用」疑脱「骤」字（应为「反萃取分液步骤」）；解析（6）「四面体中心只有一个0」把 O 原子写作数字「0」；源文如此，原样保留，待人工复核。 |
| Q16-D6 | 题干（4） | multi-blank-subquestion | 题干（4）在同一小问内并列两个空（「化学方程式______________________。」与「“滤液2”可以进入______步骤再利用。」），答案以「![183]；反萃取分液」对应两空（L97、L109）；原样保留，未拆成两小问。 |

## 五、待人工复核（6 项，覆盖 30/30 张图）

| # | 对象 | kind | 说明 |
| --- | --- | --- | --- |
| 1 | `166.jpg`（Q15） | figure | 据图面：纳米“分子客车”结构示意图（上下两层平行的环状分子骨架，顶部标注横向尺寸 2.2 nm，左侧标注层间距 0.7 nm，右端标注 4+ 电荷）；未逐原子转写 |
| 2 | `167.jpg`（Q15） | figure | 据图面：三种芳烃与“分子客车”的结合常数表（表头：芳烃、结构、结合常数；列为芘 385、并四苯 3764、蔻 176000，各配稠环芳烃结构简图）；数值按图面读取，结构未逐原子转写 |
| 3 | `169.jpg`（Q16） | figure | 据图面：从铝硅酸盐提取铍的工艺流程图（Be₃Al₂(SiO₃)₆ → 热熔冷却 → 玻璃态 → 稀硫酸酸浸过滤 → 滤液1 → 含HA的煤油萃取分液 → 有机相 → 过量NaOH反萃取分液 → 水相2 → 加热过滤 → Be(OH)₂ → … → Be；分支标注：滤渣、水相1、含NaA的煤油、滤液2）；未逐字转写 |
| 4 | `182.jpg`（Q16） | orbital-diagram | 据图面：1s 轨道表示式（方框内一对自旋相反的箭头 ↑↓，框下标注 1s） |
| 5 | `187.jpg`（Q16） | orbital-diagram | 据图面：1s 轨道表示式（方框内一对自旋相反的箭头 ↑↓，框下标注 1s） |
| 6 | Q16 批量 25 张（`168.jpg`—`195.jpg` 中除去已单列图） | formula-fragments | 公式/符号片段未逐张转写：本题 25 张公式/方程式/符号片段未做文字转写，alt 统一为「公式/符号片段（源图，未转写）」，未逐张目视核对。 |

> 5 张单图 + 25 张批量 = 30 张，不重不漏（断言 32）。**未把任何未转写的图写成公式文字**，也未标为已校核。

## 六、产物

| 路径 | 说明 |
| --- | --- |
| `data/question-sample-v1.json` | 两题数据：题面/选项/答案/解析块序、行锚点、paperSections、源缺陷、待复核（44,181 B；sha256 `11050b5bc2f5c23e…`） |
| `assets/` | 30 张原图原样拷贝（`166.jpg`—`195.jpg`），66,748 B |
| `index.html` | 离线单文件页面：内联 CSS/JS；双态开关（只看题面 / 显示答案与解析，默认隐藏答案）；hash `#all`/`#q15`/`#q16`（`-a` 为答案态）；30 个 `assets/…` 相对图引用；大题导语块在 Q15 与 Q16 之间（26,541 B；sha256 `cfa1046fa4c9347e…`） |
| `scripts/build.mjs` | 从源 MD + 源图确定性重建 `data` / `assets` / `index.html`（两次重建哈希一致） |
| `scripts/verify.mjs` | 42 条断言 + 1 条证据项；写 `reports/verify-report.json` |
| `scripts/write-readme.mjs` | 由数据与产物生成本 README |
| `reports/verify-report.json` | 逐条断言结果（42/42 PASS）与摘要 |
| `reports/edge-q15.png` | Edge 无头渲染证据：`#q15`「只看题面」态（Q15 2 图 + 4 选项，答案隐藏；1100×1360） |
| `reports/edge-q16-answers.png` | Edge 无头渲染证据：`#q16-a`「显示答案与解析」态（大题导语 + Q16 28 图按序；1100×5260） |

## 七、验收命令与实跑输出

```powershell
node "学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v35-化学2024Q15Q16\scripts\build.mjs"
node "学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v35-化学2024Q15Q16\scripts\verify.mjs"
node "学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v35-化学2024Q15Q16\scripts\write-readme.mjs"
```

实跑输出（2027-01-01）：

```
P209_HB016_Q15Q16_BUILD OK
data    …\v35-化学2024Q15Q16\data\question-sample-v1.json 11050b5bc2f5c23e questions 2 images 30 assetsCopied 30
html    …\v35-化学2024Q15Q16\index.html cfa1046fa4c9347e
counts Q15 {"stem":2,"options":0,"answer":0,"analysis":0,"total":2} answer B | Q16 {"stem":14,"answer":3,"analysis":11,"total":28} sub （1）（2）（3）（4）（5）（6）
P209_HB016_Q15Q16_VERIFY PASS 42/42
evidence: E1 Edge 无头渲染证据图（Q15 题面态 / Q16 答案态）=PASS
```

### 42 条断言分组（全部通过）

| 组 | 断言（编号同 `reports/verify-report.json`） |
| --- | --- |
| 结构 | 01 schema/版本/题量/题号表；02 题型/分值/模型（Q15 单选 3 分 inline-options、答案 B；Q16 简答 13 分 options/answer=null、answerKind=reference-answer）；03 源文切分 19 题连续、Q15 L85 / Q16 L89 / Q17 L125 |
| 图片清单 | 04 清单 30 张连续 166—195（全 jpg）、Q15=2 Q16=28（独立扫源 2/28）；05 宽高=独立重测；06 bytes/sha256=源逐字节；07 role 分布 3/13/1/2/10/1；08 section 分布 16/3/11 且 srcLine=源实际行号并落在本题行区间 |
| assets | 09 恰 30 张无多余、名字不变；10 30/30 逐字节一致；11 总字节=清单合计 66,748 B < 1 MB |
| 顺序与引用 | 12 独立扫源 Q15+Q16 区间图序 166—195；13 数据块级文档顺序=源图序；14 引用 30 无重复无缺图且都在 assets；15 图块字段齐全；16 alt 口径（5 张「据图面：」+25 张统一文案） |
| Q15 | 17 图数 2 = 题面 2 + 选项 0 + 答案 0 + 解析 0；18 四个选项各 1 文本块且以 A/B/C/D 开头，含「超分子」「并四苯」「2个芘」「元电子数」；19 题干首块文本 + 末两块 166/167，答案 B/故选B，解析 5 块不含大题导语；20 文本块去图去标记 = 源段（不含导语）逐字 |
| Q16 | 21 三段计数 14/3/11 逐张对齐；22 六小问标签、首块「铍用于宇航器件的构筑」、含「回答下列问题：」「电解熔融氯化铍」「其化学式为」；23 答案（1）—（6）、answerItems 1–6、文字与图 182/183/184；24 解析（1）—（6）齐全、missing=[]、含「由泡利原理得为」「反萃取分液步再利用」「四面体中心只有一个0」；25 文本块去图去标记 = 源段逐字 |
| 锚点与导语 | 26 源锚点 Q15 L85—89（stem/optionsStart/answer/analysis 均 L85）、Q16 L89—125（89/101/113），偏移单调在块内；27 paperSections 1 条（Q15 后 Q16 前 L89）与源切片逐字一致，HTML 中在 #q15 与 #q16 之间恰 1 次 |
| 源缺陷 | 28 条目结构完整、id 唯一（Q15-D1..D7、Q16-D1..D6）；29 Q15 关键词（正确答案/解析、A芳烃、单个字母、元电子数/π电子数、![166]![167]、无句末标点、大题导语、故选B）；30 Q16 关键词（正确答案、![184]、![182]、只有图、无句末标点、反萃取分液步、只有一个0、双空、![195]）；31 卷级「配图：0」vs「images: 325」已登记且 policy/缺陷声明原样保留/未臆补/不改写 |
| 人工复核 | 32 单图 5 条 = 166/167+169/182/187，组 1 条（Q16 25 张），并集 30 不重不漏，Q15 无空组；33 单图 kind figure/orbital-diagram 齐备、组 kind=formula-fragments 且 reason 含「公式/符号片段未逐张转写」 |
| HTML | 34 30 个 `<img>` 且 src 全为 `assets/NNN.jpg`；35 图序=assets/166…195；36 分区计数 #q15 2（正文 2 + 答案解析 0）、#q16 28（正文 14 + 答案解析 14）、Q15 4 个 `class="opt"`；37 无外链/无 `<link>`/无外链 script/无 @import/无 url(http)/无协议相对；38 无 base64 图；39 双态开关 + 默认 `answers-hidden` + `.answers-hidden .solution{display:none}`；40 hash 路由 #all/#q15/#q16 与 -a，sectionhead data-before="q16" 随题显隐；41 30 个 img 的 width/height/alt、30 个 figcaption 与数据一致，Q15/Q16 答案标题齐备且 ansline 恰 1 个 |
| 确定性 | 42 两次重建 data / index.html / assets(30) 哈希一致 |
| 证据 | E1 `edge-q15.png`、`edge-q16-answers.png` 存在且 > 5 KB（PASS，不计入 42 条断言） |

### Edge 无头截图命令（可复跑）

```powershell
$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
$u = ([System.Uri]::new("…\v35-化学2024Q15Q16\index.html")).AbsoluteUri
$prof = Join-Path $env:TEMP "edge-p209-q15q16"   # 必须带唯一临时 profile，否则无头模式可能失败
& $edge --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 "--user-data-dir=$prof" --window-size=1100,3000 "--screenshot=…\reports\edge-q15.png" "$u#q15"
& $edge --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 "--user-data-dir=$prof" --window-size=1100,8200 "--screenshot=…\reports\edge-q16-answers.png" "$u#q16-a"
```

> `edge-q15.png` 由 3000 高窗口截取后裁到内容高度 1100×1360；`edge-q16-answers.png` 由 8200 高窗口截取后裁到内容高度 1100×5260（均按「最后一行亮像素 + 40px」裁切，临时裁片已删）。页面 hash 约定：`#all`（默认，两题）/ `#q15` / `#q16`；加 `-a` 直接进入「显示答案与解析」态（如 `#q16-a`、`#all-a`）。

## 八、判断与下一步建议

- **验证通过的结论**：同一份块模型可同时容纳单选行内文字选项（Q15）与多小问简答（Q16），并支持**大题导语单列**（`paperSections`）而不污染题目解析；Q15 的「选项单字母无标点 + 同行空格分隔」与 Q16 的「题号/答案/解析全部粘连」均按源文保序切片，文本去图去标记后与源段逐字一致。
- **高图题代价**：30 张里 25 张为公式/符号片段，均未做转写，可读性依赖源低清切片；5 张图/表/轨道式只做「据图面」粗描并进人工复核。若做成可检索、可读屏题面，需另立**公式转写单**，本小样不臆造公式文字。
- **源缺陷重点**：Q15 选项 D「元电子数」与解析 D「π电子数」不一致（疑 OCR）；Q15 行内选项无标点、解析 A–D 无句末标点、大题导语粘连在「故选B」后；Q16 答案（1）（6）仅图、解析（1）（4）（6）无句末标点、解析（4）「反萃取分液步」疑脱「骤」、解析（6）「四面体中心只有一个0」把 O 写作 0、题干（4）同问双空。全部原样保留只登记，建议回填题库勘误台账。
- **下一步**：
  1. 2024 化学 HB-016 至此已做隔离小样 10 题 235 图：Q1+Q19（10 图）、Q13+Q14（73 图）、Q15+Q16（30 图）、Q17+Q18（122 图）；余 Q2—Q12（90 图）及整卷 19 题 325 图合并装配待续/待裁（D4）；
  2. `p209/question-sample/v1` 现已有选择题（inline-options / image-table）、简答题（reference-answer / analysisGapNote / paperSections）多类扩展字段，建议交 P-209 裁定是否入正式 schema 与正式存放位；
  3. 5 张「据图面」图（166/167/169/182/187）请学科负责人正式转写校核回填 alt；Q15「元电子数」、Q16「只有一个0」「反萃取分液步」等待题库源修复；
  4. 公式转写仍建议先定规范（谁写、谁复核、置信度状态位），再逐张转写 25 张公式片段。
