# P-209 第65棒 · v35 化学 2024 小样：2024 湖北化学 HB-016 · Q1 + Q19 十图图文混排小样

> 位置：`回执/P-209/隔离试跑/v35-化学2024小样/`（只写本目录）
> 结论：**通过**——Q1（表格选项在图中）与 Q19（合成路线图 / 条件结构式 / 答案与解析片段）共 10 张图，按「图转题面 / 选项 / 答案 / 解析」保序转写，文本逐字重建一致；**源解析残缺（Q19 缺（1）（4））与 OCR 噪声如实登记，未臆补**。
> 只读源：`数据收集/题库与真题/真题Markdown库-2026-12-20/`（未改动）；未改正式 v19/v26/v2-split/content/应用/法/总表；未跑 git、未部署打包、未发布。

## 一、口径

| 项 | 口径 |
| --- | --- |
| 题号切分 | `/(\d{1,2})题型：(单选题\|简答题)\|分值:\s*(\d+)分/g`（全卷切得 19 题、1—19 连续；本小样只取 Q1、Q19） |
| 题干 / 答案 / 解析三段 | 每块以 `正确答案` 切「题面区 / 答案区」、以紧随其后的 `解析` 切「答案区 / 解析区」 |
| 文本块 | **保留源文逐字**（含源 OCR 噪声「个，」「有 机玻璃」「垂排」「生成亚胺结构」重复等），只剥离题号/分值/正确答案/解析标记；只做首尾空白裁剪与按行拆分，不改写、不补写 |
| 图片块 | 原样拷贝到 `assets/`，文件名不变；记录 `file / width / height / alt / role / srcLine`；alt 为「据图面」描述（001 表格按图转录；002 未做 OCR 转写，只按源文上下文标注用途） |
| Q1 选项 | 选项不是文本：原 Markdown 的 `AA BB CC DD` 是占位噪声，**不当选项文本**；真实选项表在 `001.jpg`，`options = {kind:'image-table', image:'001.jpg'}`。001 只记在 `options`（不重复进 `stemBlocks`），渲染顺序 = 题干 → 选项 → （答案 / 解析），天然保序 |
| Q19 小问 | 题面区按行内 `（N）` 标签拆 6 个小问；`（5）` 为 319→320 两图夹文，`（6）` 含 321.gif；答案区 / 解析区同样按 `（N）` 归 `item`，顺序与原图一致 |
| 顺序 | 全文图片序列 = `001, 002`（Q1）→ `318, 319, 320, 321, 322, 323, 324, 325`（Q19 题面→小问→答案→解析），与源 MD 中出现顺序完全一致 |
| 源缺陷 | 一律进 `sourceDefects`（id / where / kind / text）并写入 README 第三节；歧义图或未转写图进 `needsHumanReview`，**不静默丢图** |
| 外部资源 | `index.html` 完全离线自包含：内联 CSS/JS，不加载任何外链、字体、脚本；图片只走 `assets/` 相对路径（`<img src="assets/…">`） |

## 二、数据 schema（`data/question-sample-v1.json`，`schema: p209/question-sample/v1`）

```
{
  schema, version, generatedAt, title,
  source: { paper, title, markdown, imageDir, splitRegex, questionNumbers:[1,19], policy },
  imageInventory: [ { question, file, width, height, bytes, sha256, role, section, srcLine, alt } ×10 ],   // 顺序=文档出现顺序
  questions: [ question1, question19 ]
}
question = {
  question, type, score,
  stemBlocks: [ block… ]           // 顺序即渲染顺序
  options: null | { kind:'image-table', image, width, height, alt, role, srcLine, placeholderNoise, note }
  subQuestions: [ { no, blocks:[block…] } ]        // Q1 为 []
  answer: 'C' | null               // 选择题答案字母；Q19 为 null
  selectedChoice: 'C' | null       // 解析末「故选X」
  answerBlocks: [ block… ]         // Q19 每块带 item（小问号）
  analysisBlocks: [ block… ]       // Q19 每块带 item
  answerItems / analysisItems / missingAnalysisItems   // 仅 Q19：答案覆盖 1—6，解析覆盖 2/3/5/6，缺 1、4
  sourceRefs: { mdStartLine, mdEndLine, mdStartOffset, mdEndOffset, anchors{stem, optionsImage?, answer, analysis}, images:[{file,line,section,item?}] }
  sourceDefects: [ { id, where, kind, text } ]
  needsHumanReview: [ { file, reason } ]
}
block = { type:'text', text, srcLine } | { type:'image', file, width, height, alt, role, srcLine }
```

`role` 取值：`options-table` / `analysis-reaction` / `stem-route-map` / `subquestion-example` / `subquestion-structure` / `subquestion-formula` / `answer-equation` / `answer-structure` / `analysis-structure` / `analysis-pathway`。

### 10 张图核验表（10/10 与源逐字节一致，合计 55,648 B < 1 MB）

| # | 文件 | 尺寸 | 字节 | 位置（源行） | 用途 role | 出现在 |
| --- | --- | --- | ---: | ---: | --- | --- |
| 1 | 001.jpg | 657×165 | 18,211 | L28 | options-table | Q1 选项表（图） |
| 2 | 002.jpg | 406×49 | 2,941 | L33 | analysis-reaction | Q1 解析 D 项反应方程式（图） |
| 3 | 318.jpg | 576×268 | 10,458 | L165 | stem-route-map | Q19 题干合成路线图 |
| 4 | 319.jpg | 421×123 | 3,131 | L175 | subquestion-example | Q19 小问（5）已知亚胺通式 |
| 5 | 320.jpg | 198×163 | 2,103 | L175 | subquestion-structure | Q19 小问（5）G 的结构 |
| 6 | 321.gif | 152×48 | 1,116 | L177 | subquestion-formula | Q19 小问（6）H 的分子式 C₁₀H₁₉NO₂ |
| 7 | 322.jpg | 960×224 | 7,141 | L185 | answer-equation | Q19 答案（4）C→D 化学方程式 |
| 8 | 323.jpg | 264×168 | 1,525 | L189 | answer-structure | Q19 答案（6）② H 的结构 |
| 9 | 324.jpg | 262×206 | 2,470 | L195 | analysis-structure | Q19 解析（5）亚胺结构 |
| 10 | 325.jpg | 664×270 | 6,552 | L197 | analysis-pathway | Q19 解析（6）H 的可能生成流程 |

## 三、源缺陷清单（均未臆补，只登记）

单题登记（`sourceDefects`）：
- **Q1-D1**（stem/options）：选项非文本，只有占位 `AA BB CC DD`；真实选项表在 `001.jpg`。
- **Q1-D2**（analysis D）：`反应方程式为![图](002.jpg)个，硫磺被还原…` 中图后「个，」为图占位与正文粘连噪声，原样保留。
- **Q1-D3**（题号边界）：`1题型…分值: 3分劳动人民…`、`…正确故选C 2题型…` 与邻题文字粘连；已按切分正则剥离标记。
- **Q19-D1**（analysis）：**解析只给出（2）（3）（5）（6），缺（1）（4）**；`missingAnalysisItems = [1,4]`，未替它补写。
- **Q19-D2**（analysis (5)）：「容易发生**垂排**反应生成有机物G」疑为「重排」的 OCR 误识；原样保留，待人工复核。
- **Q19-D3**（answer/analysis (6)）：「氰基与氢气发生加成反应**生成亚胺结构生成的亚胺结构**更易被还原成氨基」重复「生成亚胺结构」，「促进反应的 发生」夹空格；原样保留。
- **Q19-D4**（analysis (2)）：「生成有 机玻璃」「a 聚丙烯酸乙二醇酯」等夹 OCR 空格；原样保留。
- **Q19-D5**（answer (4)）：答案（4）只有结构式图 322.jpg、无文字；解析（4）缺失（见 Q19-D1）。
- **Q19-D6**（题号边界）：「19题型：简答题|分值: 14分」紧跟 Q18 解析与 317.jpg 之后；答案（6）末紧跟「正确答案」；答案（4）② 后紧跟「解析」；已按标记剥离，未改文字。
- **Q19-D7**（源 MD 头）：`配图: 0` 与实际 325 图 / 325 个图引用不符（元信息缺陷）。

需人工复核（`needsHumanReview`，图均已原样保留显示）：
- **002.jpg**：未做文字转写，alt 仅按源文上下文标注为「D 项火药反应方程式」。
- **324.jpg**：亚胺结构片段线条较细，alt 按图面描述，未作正式转写校核。

## 四、产物

| 路径 | 说明 |
| --- | --- |
| `data/question-sample-v1.json` | 两题数据：块序、选项、小问、答案、解析、源锚点、源缺陷（22,093 B，sha256 `5e91b277…d67a9b`） |
| `assets/` | 10 张原图原样拷贝（001/002/318/319/320/321.gif/322/323/324/325），55,648 B |
| `index.html` | 离线单文件页面：内联 CSS/JS；「只看题面 / 显示答案与解析」双态开关；`#q1` / `#q19` 筛选；10 个 `assets/` 相对图引用；无外链（sha256 `155b6e34…26fe37`） |
| `scripts/build.mjs` | 从源 MD + 图片确定性重建 data / assets / index.html（两次构建哈希一致） |
| `scripts/verify.mjs` | 41 条断言 + 1 条证据项；写 `reports/verify-report.json` |
| `reports/verify-report.json` | 逐条断言结果（41/41 PASS） |
| `reports/edge-q1.png` | Edge 无头渲染证据：Q1「只看题面」态（001 表格选项） |
| `reports/edge-q19-answers.png` | Edge 无头渲染证据：Q19「显示答案与解析」态（318—325 全 8 图按序） |

## 五、验收命令与实跑输出

```powershell
node 学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v35-化学2024小样\scripts\build.mjs
node 学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v35-化学2024小样\scripts\verify.mjs
```

实跑输出（2027-01-01）：

```
P209_HB016_SAMPLE_BUILD OK
data    …\v35-化学2024小样\data\question-sample-v1.json 5e91b2779d70a79c questions 2 images 10 assetsCopied 10
html    …\v35-化学2024小样\index.html 155b6e3470a3d151
P209_HB016_SAMPLE_VERIFY PASS 41/41
evidence: E1 Edge 无头渲染证据图（Q1 / Q19 答案态）=PASS
```

### 41 条断言分组（全部通过）

| 组 | 断言（编号同 report） |
| --- | --- |
| 结构 | 01 schema/版本/题量；02 题号 1、19 与题型分值；03 源文切分 19 题连续 |
| 图片清单 | 04 清单 10 张/顺序；05 宽高与独立测量一致；06 role/section；07 sha256/bytes 与源一致 |
| assets | 08 恰为 10 张无多余；09 10/10 逐字节一致；10 总大小 55,648 B < 1 MB |
| 引用 | 11 图片引用总数 = 10（块 9 + Q1 选项 1）无缺图；12 顺序 001,002,318…325；13 块字段齐全 alt 非空；14 引用图均在 assets |
| Q1 | 15 题干无图；16 选项是图片表 001（占位 AA BB CC DD 不当选项）；17 答案 C/故选 C/answerBlocks=C；18 解析 A/B/C/D 四段、002 位于「D、反应方程式为」与「个，」之间 |
| Q19 | 19 无 options、题干图=[318]；20 318 位于「探索：」与「回答下列问题：」之间；21 六小问 1—6；22 小问图 5:319,320 / 6:321.gif；23 小问（5）块序 T>319>T>320>T；24 答案覆盖 1—6 且图 322,323；25 解析仅 2/3/5/6、缺 1/4 已登记；26 324 在第（5）问、325 在第（6）问 |
| 逐字重建 | 27 Q1 文本块重建 = 源段去图去标记（274 字）；28 Q19 同（726 字）；29 Q1 答案区源文=C；30 行锚点 28–33 / 165–197 且图行号有序 |
| 源缺陷与复核 | 31 Q1 占位/粘连 + Q19 缺（1）（4）「未臆补」/垂排/配图：0 已登记；32 needsHumanReview 只标疑点不丢图（10 图仍在） |
| HTML | 33 含 10 个图引用；34 图序=001…325 均为 assets/ 相对路径；35 Q1 2 图 / Q19 8 图；36 无外链/外资源；37 无 base64；38 双态开关默认隐藏答案；39 6 个小问容器 + hash 筛选；40 img 宽高属性与数据一致 |
| 确定性 | 41 两次重建 data / index.html / assets 哈希一致 |
| 证据 | E1 Edge 无头渲染两张证据图存在且 > 5 KB（PASS） |

### Edge 无头截图命令（可复跑）

```powershell
$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
$u = ([System.Uri]::new("…\v35-化学2024小样\index.html")).AbsoluteUri
Start-Process $edge -ArgumentList @('--headless','--disable-gpu','--hide-scrollbars','--no-first-run',
  "--user-data-dir=$env:TEMP\edge-shot-v35",'--window-size=1100,1300',
  "--screenshot=…\reports\edge-q1.png","$u#q1") -Wait -WindowStyle Hidden
# Q19 答案态：hash 用 #q19-a，--window-size=1100,3900 → reports\edge-q19-answers.png
```

页面 hash 约定：`#all`（默认，两题）/ `#q1` / `#q19`；加 `-a` 直接进入「显示答案与解析」态（如 `#q19-a`）。

## 六、判断与下一步建议

- **验证通过的结论**：图文混排转题**可行且不失真**——Q1 的表格选项与 Q19 的 8 张图（路线图 / 通式 / 结构式 / 分子式 / 方程式 / 流程）全部按源顺序进入题面、选项、答案、解析四个区块；文本块与源段去图去标记后**逐字一致**（Q1 274 字、Q19 726 字），源 OCR 噪声原样保留并被登记。
- **仍存在的源问题（不是转换问题）**：Q19 解析缺（1）（4）、「垂排」疑 OCR、答案（6）重复句；Q1 选项「AA BB CC DD」占位噪声；源 MD 头「配图: 0」元信息错误。若要「学生可用」，建议在题库线修源（另单），本小样不代为改写。
- **下一步**：
  1. 全卷铺开按 v34 评估结论分包（Q13/Q14/Q17/Q18 含 36—68 图，优先；可复用本 `build.mjs` 的块模型与 `verify.mjs` 断言骨架，只需补每题的分区标签）。
  2. `002.jpg` 与 `324.jpg` 两处 `needsHumanReview` 需教师/人工确认 alt（不阻塞渲染）。
  3. 若要把该小样接入学业工作台「应试判断/真题」面，建议先由 P-209 决定「图转题数据」的正式 schema 命名与存放位（本文件现为 `p209/question-sample/v1` 隔离草案）。
  4. 源缺陷清单回填到 `题库与真题` 源的勘误台账（另单，本棒不动源）。
