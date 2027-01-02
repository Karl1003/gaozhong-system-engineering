# v44 · 2026 数学 HB-001 整卷限时模考与回炉复测闭环 · 共享 SPEC（主对话起草，供 4 个并行子智能体共同遵守）

> 本包是 P-209 隔离试跑第 78 棒的**第五学科整卷闭环隔离样板**。外壳、DOM id/class、状态机、localStorage 结构、CDP 驱动方式**全部沿用 v43**（`隔离试跑/v43-物理2026限时模考闭环/`），本文件只写**差异 + 必须逐条断言的事实**。凡本文件未写到的细节，以 v43 的 `SPEC.md` / `scripts/build.mjs` / `scripts/verify.mjs` 为参照实现；两者冲突以本文件为准。
>
> 结论先说：**第五科取 2026 数学（HB-001 + `gk2026-hb-SX.json`）**；英语 2026（HB-003）不选（见 §1.4）。

## 0. 目录约定（各自只写自己的目录）

| 角色 | 只写这里 |
| --- | --- |
| A 候选评估与逐题四核 | `回执/P-209/subagents/v44-数学候选与四核/` |
| B 构建草案 | `回执/P-209/subagents/v44-构建草案/`（`scripts/build.mjs`、生成物 `index.html`/`data/`/`assets/`/`reports/`、`HANDOFF.md`） |
| C 验收草案 | `回执/P-209/subagents/v44-验收草案/`（`scripts/verify.mjs`、`reports-dry/`、`HANDOFF.md`） |
| D 文档草案 | `回执/P-209/subagents/v44-文档草案/`（`README.md`、`回执草案.md`、`缺口账-第五十二轮.md`、`子智能体台账-第78棒.md`、`HANDOFF.md`） |
| 主对话 | `回执/P-209/隔离试跑/v44-数学2026限时模考闭环/`（集成副本、SPEC、最终 README）+ P-209 共享留痕/状态/接力入口/Git |

- 任何子智能体**不得**写 v41/v42/v43 目录、题库 JSON、源 MD、图源、`应用/`、`content/`、法、总表、状态文件、接力入口、其他 `subagents/` 目录。
- 只读 pin 输入：任何写入都不得改变 §1 的 pin 文件的字节。

## 1. 数据源 pins（只读；不满足即 FAIL，不得继续）

| 输入 | 字节 | sha256 |
| --- | ---: | --- |
| `学业工作台/content/quiz/banks/gk2026-hb-SX.json`（`quiz-bank/v1`，`count=19`，`source=gk2026-hb`，`sourceTitle=2026年湖北高考（新高考 I 卷）`） | 58,230 | `4bbca92f6456417e8c00b8f79f0189f9211ce942dea6b9a4a2cf55acd1b28a89` |
| `数据收集/题库与真题/真题Markdown库-2026-12-20/papers/HB/HB-001_2026年全国1卷数学高考真题含详解.md`（1048 行；docx-omml 解析，公式为 jpg 图；**图** 11 次引用 / 10 唯一；含 L39 单选规则、L73 多选规则、L91 填空、L99 解答 77 分） | 67,521 | `a0a52ca66eff521c7d9f7bbc51b67b49b6d11fa2c866b9da76b0615d3e411a2d` |
| `数据收集/题库与真题/真题Markdown库-2026-12-20/images/HB-001/doc-0115.png`（**唯一题干图**，Q15 直三棱柱） | 98,952 | `13c4acaddbd21c1253e72357ab2b5ea1fd10ea6ab818e72296844350456315a5` |
| `学业工作台/应用/vendor/katex/katex.min.js`（0.16.11，MIT） | 275,414 | `e6bfe5deebd4c7ccd272055bab63bd3ab2c73b907b6e6a22d352740a81381fd4` |
| `学业工作台/应用/vendor/katex/katex.min.css` | 23,335 | `717bc9ae7853b61f0f76455dddf0ecd4f527a783f42de2ac24684899c1c46258` |
| `学业工作台/应用/vendor/katex/fonts/*.woff2`（20 个，合计 259,792 B） | — | 构建期内联 base64 |

### 1.1 选科事实（主对话 2027-01-02 实测，A 组复核）

- **数学 2026 = HB-001**：`papers/HB/HB-001_2026年全国1卷数学高考真题含详解.md`，67,521 B，1048 行；`images/HB-001/` 801 个文件（3,563,751 B，`.jpg` 791/`.png` 9/`.jpeg` 1）。
- **用户提示里的 HB-017 / 312 图 指的是 2024 数学**：`HB-017_2024-湖北高考-全国一卷-数学-网页正文.md`（2024 年，22,733 B，117 行，312 次图片引用），而 `images/HB-017/` **为空（0 文件）** → 图全部不可用；且它是 2024 年卷，与「2026 湖北」口径不符。**故候选改写为 HB-001（2026 数学）**，A 组必须把这条更正核实并写进报告。
- HB-001 的 1205 次图片引用里 1194 次是 `![式]`（docx 公式转出的 jpg）——**题库 JSON 已带 LaTeX，公式一律用题库文本，不取公式图片**；10 个唯一 `![图]` 文件里 **只有 doc-0115.png（MD L103）是题干图**（Q15「如图，在直三棱柱…」下方），其余 9 个（doc-0257.png L263、doc-0367.png L407、doc-0428.jpeg L481、doc-0510.png L589、doc-0522.png L617、doc-0551.png L665、doc-0562.png L683、doc-0617.png L789 与 L815 各一次）都在**详解区**，doc-0001.png（206 B，L25）是卷头图 → **均不取**，登记 D 项。

### 1.2 英语 2026（HB-003）为何不选（A 组要核实并写清）

- `gk2026-hb-YY.json` 67 题（听力 20 题 30 分 + 阅读 15 单选 37.5 + 七选五 5 题 12.5 + 完形 15 题 15 + 语法填空 10 题 15 + 应用文 15 + 读后续写 25 = 150 分）；`type` 字段里七选五标成「填空题」而 `kind=subjective`（节计数/题型口径不一致）；听力 20 题**无音频文件**（源 MD 标题写「含听力音频」，但 `images/HB-003/` 只有 4 个 png，无音频；题库解析里给了录音原文）；是否回忆版、节结构是否与真卷一致，需要 A 组用 HB-003 MD 核对并写进「未选原因」。
- 结论（主对话初判，A 组不翻案即照此登记）：**未选英语**——听力 30 分无音频无标答（只能裁剪为笔试 120 分），且读后续写/应用文无法自动判分需大段文字输入；而数学 19 题 150 分全部有标答与解析、可自动判分的客观选择 58 分 + 整题自评 92 分，更完整。

### 1.3 数学题库实测（主对话已验，build/verify 必须再次断言）

- 19 题：Q1—Q8 `kind=choice` `type=单选题` 5 分；Q9—Q11 `kind=multi` `type=多选题` 6 分；Q12—Q14 `kind=fill` `type=填空题` 5 分；Q15—Q19 `kind=subjective` `type=解答题` 13/15/15/17/17 分。
- 分值合计 **150**：单选 8×5=40，多选 3×6=18，填空 3×5=15，解答 13+15+15+17+17=77。**客观自动判分 11 题 58 分；自评 8 题 92 分。**
- 答案：单选 `B,A,C,D,D,B,B,A`；多选 `ACD,BC,BCD`；填空 Q12 `$\dfrac{\sqrt{66}}{6}$`、Q13 `① $\dfrac{3\pi}{2}$　② 1`、Q14 `$\dfrac{\sqrt[3]{12}}{2}$`；Q15—Q19 为参考解答文本（含 LaTeX）。`answerKey` = `B,A,C,D,D,B,B,A | ACD,BC,BCD`。
- `hasAnswer=true` 19/19、`hasSolution=true` 19/19、`quality=真题原卷解析版` 19/19、`ocr=false` 19/19；每题 `options`：choice/multi 4 个（key A—D），fill/subjective 无 `options` 字段；`knowledge`/`page` 齐全。
- 答案与解析长度：题干 16—406 字；解析 66—4,413 字（总 26,033 字）；`$…$` 片段按 `\$\$?([^$\n]+?)\$` 计 **1,298 段**，主对话已用 vendor KaTeX 0.16.11 逐段 `renderToString(throwOnError:true)` 实测 **1,298/1,298 通过、0 失败**；文本内无残留 `$`。
- 无时长字段：源 MD **不含「分钟」字样**（0 次）。→ `durationMinutes=120`、`durationMs=7200000`，`durationNote` 写「源 MD 未载考试时长；按 2026 新课标Ⅰ卷数学科目 120 分钟设定（待核 U-Time，D 项）」，**不得**写成源卷引文。

## 2. 数据与守恒（build 期必须逐条 assert，失败即非零退出）

- 题数 19；`singleCount=8`、`multiCount=3`、`fillCount=3`、`subjectiveCount=5`；`choiceCount=11`（自动判分）、`selfScoreCount=8`。
- 分值序列 `[5,5,5,5,5,5,5,5,6,6,6,5,5,5,13,15,15,17,17]` 合计 150；`objectiveScore=58`、`subjectiveScore=92`。
- `kind` 序列 `choice×8, multi×3, fill×3, subjective×5`；`answerKind` 归一：`choice→single-choice`、`multi→multi-choice`、`fill→fill-in`、`subjective→reference-answer`。
- 答案守恒见 §1.3；`answerKey` 一致。
- 图：`figureQuestionCount=1`、`figureReferenceCount=1`、`figureFileCount=1`、`fignoteCount=0`；`assets/` 下**恰好 1 个文件** `doc-0115.png`，字节与 sha 与 §1 同。
- 公式：全卷（题干 + 选项 + 参考答案 + 解析）渲染 `katexRendered` 段 = **1,298** 的同一口径（build 统计 `katexRendered` 与 `katexErrors=0`）；HTML 内不得有 `katex-error` 类；不得出现裸 `$`、`\dfrac`、`\sqrt` 文本（在 `<span class="tex">` 之外）。

## 3. 判分与回炉口径（**v44 变化：多选按比例部分分；填空也纳入自评**）

| 题型 | 判分 | 说明 |
| --- | --- | --- |
| 单选 Q1—Q8 | 5 / 0 | 自动判分 |
| 多选 Q9—Q11 | 全对 6；非空真子集（所选 ⊆ 正确集）**部分分 = 6 × 选对个数 ÷ 正确选项总数**（Q9 ACD→选1=2、选2=4；Q10 BC→选1=3；Q11 BCD→选1=2、选2=4）；含错选或空 = 0 | 自动判分。规则来源：HB-001 MD L73「二,选择题：本题共3小题,每小题6分,共18分．…全部选对的得6分,部分选对的得部分分,有选错的得0分．」；**细则（按比例 6k/n）未在源卷写明，标 U-Multi 待裁**，页面与 README 必须如实写「按 6×选对个数÷正确项数 折算，待核官方评分细则」 |
| 填空 Q12—Q14 | 自评 0—5 整题（夹取） | 答案含 LaTeX（如 `$\dfrac{\sqrt{66}}{6}$`、Q13 双空 ①②），文本输入无法等价比对 → 不自动判分，作「参考答案 + 整题自评」，**不进回炉** |
| 解答 Q15—Q19 | 自评 0—13 / 0—15 / 0—15 / 0—17 / 0—17 整题（夹取） | 不拆小问均分，不代表官方评分细则，**不进回炉** |

- **回炉 = 客观题（11 题）得分 < 题分** → 单选错/未答；多选 0 分、部分分（<6）均进回炉。**复测须满分才通过**（单选对 5；多选全对 6；部分分不算通过且记一次未通过 attempt）。
- 只写 `localStorage` 键 **`p209-v44-shuxue2026-exam-v1`**；不写 P-204、不写 `content/`/`应用/`。
- 错因 6 类与 v43 相同：`reading / concept / calc / method / careless / time`（标签同 v43）。

## 4. 页面/DOM 契约（与 v43 同名同结构，只改数量与下列差异）

- `body[data-view]` 三态 `entry|exam|result`；`#view-entry`、`#view-exam`、`#view-result` 初始只是 entry 可见；`#exam-timer` 初始 `120:00`（`MM:SS`）。
- 入口：标题含「2026 湖北·数学」「v44」「隔离样板」；四格 `19 / 150 / 120:00 / 1`（题 / 分 / 时 / 图）；副文案「8 单选 40 分 + 3 多选 18 分 + 3 填空 15 分 + 5 解答 77 分」；声明块必须含：「多选全对 6 分、部分选对按 6×选对个数÷正确项数 折算（待核官方评分细则）、有错选 0 分」「填空与解答 8 题共 92 分整题自评，不自动判分」「只写本地，不写 P-204」「填空与解答不进复测」；`details` 口径块可折叠；`#btn-start` 开始。
- 19 张作答卡 `section.q-card[data-q="n"]`（`n` 取题号 1—19，与 v43 一致用 `data-q`），19 张结果卡（同 v43 结果区结构），19 个导航 `button.nav-btn[data-q]`。
- 单选：`input[type=radio][name="q{n}"][value="A|B|C|D"]`（8×4=32 个，`class="choice-input"`）。
- 多选：`input[type=checkbox][name="q{n}"][value="A|B|C|D"]`（3×4=12 个，`class="choice-input multi-input"`）。
- 自评题（Q12—Q19，8 题）：`textarea.ans-text[name="ans{n}"]` + `input.self-score[data-q="n"]`（`type=number`，`min=0`，`max=` 题分 5/5/5/13/15/15/17/17，8 个）。
- 错因：`select.reason-select[data-q="n"]` ×11（仅客观题；`<option value="">` + 6 类）。
- 图：`figure.fig[data-q="15"]` 1 个，内含 `img.fig-img[src="assets/doc-0115.png"]`；**无** `p.fignote`。位置：Q15 题干块（`stemBlocks` 里 `如图…` 段）**之后**、`(1)` 小问之前（用一个 `stemBlocks` 块的自然顺序即可；v43 的「fignote 之后」规则在本包简化为「题干块结束之后」）。
- 公式：构建期 KaTeX → `<span class="tex">…</span>`（`katex.min.css` 内联 + 20 woff2 base64），KaTeX `<svg>` 去 `xmlns`；全页无 `http(s)` 字面量、无外链 `src`/`href`、无 `fetch`/`XMLHttpRequest`。
- 回炉弹层与结果页行为、按钮文案、`review[q].attempts/passed/attemptsLog` 等 storage 结构、克隆清空（`<label for>` 去 `for`）——**全部照 v43**。结果页四格：客观 `x/58`、自评 `y/92`、总分 `z/150`、客观判定 `对N·错N·未答N ｜ 多选 全对N·部分N·错N·未答N`；回炉行 `待回炉 N · 已通过 M`。
- 交卷确认弹层文案照 v43：「客观题未答 N 题；主观题未填 M 题」（N = 11 道客观题中未答数；M = 8 道自评题中既无文字又无自评分数者）。

## 5. 图清单（唯一映射，不得改）

| 文件 | 题 | 位置 | 字节 | sha256 |
| --- | --- | --- | ---: | --- |
| `doc-0115.png` | Q15 | Q15 题干块之后（`(1)` 之前） | 98,952 | `13c4acaddbd21c1253e72357ab2b5ea1fd10ea6ab818e72296844350456315a5` |

- 来源：`数据收集/题库与真题/真题Markdown库-2026-12-20/images/HB-001/doc-0115.png`，MD L103（Q15「如图，在直三棱柱…」）。复制到包内 `assets/doc-0115.png`，页面相对引用 `assets/doc-0115.png`。
- 不取：doc-0001.png（卷头，206 B）与 9 处详解图（见 §1.1）→ 登记 D 项（解析文字保留，辅助图缺）。

## 6. 公式渲染（构建期 KaTeX，运行时零依赖）

- 同 v43：`katex.renderToString(tex, {throwOnError:true, displayMode:false, strict:'ignore'})`，失败即抛（build 非零退出，不得静默降级）；`$$…$$` 若出现按 displayMode 处理（本卷实测无 `$$` 计数需 build 自报）。
- 全卷 1,298 段已由主对话实测全部可渲染（§1.3）。
- 解析里的分段：`\n` 在纯文本段转 `<br>`（**不得**对含 KaTeX 输出的整段做全局 `\n→<br>`，v43 踩过的坑：会打断 `<svg><path d>`）；v43 修法——`\n→<br>` 只在 `esc()` 之后的纯文本段做。
- 体积：预期 `index.html` 约 2—3.5 MB（1,298 段 KaTeX + 内联字体），**体积只作性能观察**，无字节硬上限；build 报告必须写 `html` 字节数。

## 7. build.mjs 契约（子智能体 B）

- 单文件 ESM、零第三方依赖（Node v22，`createRequire` 加载 vendor `katex.min.js`）；输出 `P209_V44_SHUXUE_EXAM_BUILD OK …`，失败非零退出。
- 输入只读 §1 pins（逐条校验 sha/bytes，不符即 FAIL）；输出（在**草案目录**内）：`index.html`、`data/exam-model-v1.json`、`assets/doc-0115.png`、`reports/build-report.json`。
- 确定性：连跑两次 `data`/`index.html`/`build-report.json` 三哈希一致（不得写时间戳/随机数；`builtAt: "2027-01-02"` 固定）。
- model 结构与 v43 同：顶层 `schema/version/builtAt/exam/paper/figures/source/questions`；`version="v44-shuxue2026-exam-v1"`、`exam.id="HB-001-2026-shuxue"`、`exam.storageKey="p209-v44-shuxue2026-exam-v1"`；`exam` 必须有 `durationMinutes:120,durationMs:7200000,totalScore:150,objectiveScore:58,subjectiveScore:92,objectiveCount:11,singleCount:8,multiCount:3,fillCount:3,subjectiveCount:5,selfScoreCount:8,singleFullScore:5,multiFullScore:6,multiPartialRule`（字符串，含「6×选对个数÷正确项数」）、`answerKey:"B,A,C,D,D,B,B,A | ACD,BC,BCD"`、`durationNote`、`scoringNote`、`scoreNote`、`review{rule:"R2_RELEARN",label,dueOffsetHours:24,storage:"localStorage-only",scope}`；`paper` 含 `id:"HB-001",subject:"数学",year:2026,region:"湖北",questionCount:19,totalScore:150,scoreBreakdown,figureQuestionCount:1,figureReferenceCount:1,figureFileCount:1,fignoteCount:0,durationMinutes:120,durationNote,scoringNote`；`figures:[{file:"doc-0115.png",question:15,bytes:98952,sha256:"13c4ac…5a5",placement:"after-stem"}]`；`source{bankPath,bankBytes,bankSha256,mdPath,mdBytes,mdSha256,quality:"真题原卷解析版",ocr:false,sourceFile,schema:"quiz-bank/v1",katexVersion:"0.16.11",katexJsSha256,katexCssSha256,fontCount:20,fontBytes:259792}`；`questions[]` 每项含 `question(n),id,kind,type,answerKind,score(number),knowledge,page,stemBlocks,figures,options,subQuestions,answer,answerBlocks,analysisBlocks`（照 v43 命名；fill/subjective 的 `options` 为 `[]`）。
- `reports/build-report.json`：`ok:true`，`counts{questions:19,single:8,multi:3,fill:3,subjective:5,scoreTotal:150,objectiveScore:58,subjectiveScore:92,durationMinutes:120,figures:1,figureFiles:1,figureQuestions:1,fignotes:0,katexRendered:1298,katexErrors:0}`、`files`（html/data/assets 字节与 sha256）、`assertions`（条数自报）、`assumptions`（含 multiPartialRule、U-Time、U-Multi、解析图不取）。
- 自测：B 自己写 `scripts/spotcheck.mjs`（静态抽样）够用即可；不要求 B 写 Edge 冒烟（C 负责真运行态）。**（如 B 愿意跑 CDP 需自行保证不写 v44 正式目录——只在草案目录内。）**

## 8. verify.mjs 契约（子智能体 C）

- 单文件 ESM，零三方依赖（Node 22 内置 `WebSocket` 直连 Edge CDP）；默认 `PKG_DIR = path.resolve(HERE,'..')`；Edge：`C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`，无头 `--headless=new --window-size=1280,980 --user-data-dir=<临时> --remote-debugging-port=0`，`file://` 打开 `<PKG_DIR>/index.html`；**只读** DOM/属性/localStorage/title；不得写 v44 包目录以外的任何位置（截图与报告写 `<PKG_DIR>/reports/`）。
- 静态断言（分 6 组，目标 70—110 条）：pins/build 确定性（重跑两次 build 比三哈希）；题库守恒（19/分值/kind/answerKind/答案/quality）；model（§7 列的全部常量 + 1,298 KaTeX + 无残留 `$`）；图与 assets（1 文件字节 sha、恰好 1 个 png、`figureQuestionCount=1`）；HTML 结构（19 卡/19 结果卡/19 导航/32 radio/12 checkbox `multi-input`/8 textarea/8 self-score max=5,5,5,13,15,15,17,17/11 reason-select 6 错因/1 `figure.fig`/1 `img.fig-img[src$="doc-0115.png"]`/0 `p.fignote`/初始只 entry 可见/初始 `120:00`/无外链/无 http 字面量/无 `katex-error`/入口文案含「6×选对个数」「P-204」「不进复测」/v44 与「第78棒」字样/旧口径残留如「75:00」「100 分」「v43」「物理」为 0）。
- 运行态 8 步固定样例（**逐值写死**）：

| 步 | 名 | 固定样例与必须断言 |
| --- | --- | --- |
| 1 | `entry-loaded` | 入口可见；19 导航/19 卡/8 textarea；四格 19 / 150 / 120:00 / 1；声明含「选对个数」「不写 P-204」「不进复测」。截图 `edge-entry.png` |
| 2 | `exam-started` | 点开始 → `body[data-view=exam]`；`计时中`；约 1.3 s 后 `119:59`；只显 Q1（4 radio、无 `figure.fig`）；切 Q15 → `figure.fig` 1 个、`img[src$="doc-0115.png"]` 自然宽度 > 0。截图 `edge-exam-q1.png`、`edge-exam-q15.png` |
| 3 | `answered-and-navigated` | Q1=B、Q2=A、Q3=C、Q4=D、**Q5=B（错，正解 D）**、Q6=B、**Q7 留空**、Q8=A；**Q9=A+C（ACD，部分 4 分）**、**Q10=B+D（BC，含错选 0 分）**、**Q11=B+C+D（全对 6 分）**；Q12 填「x」、Q15 填「见解析 1」、Q16 填「见解析 2」（其余 Q13/Q14/Q17/Q18/Q19 空）；进度 `13/19`；Q15 卡内 `figure.fig` 在第 4 步前可见（Q15 切到该题时检查）；上一题/下一题往返 |
| 4 | `refresh-restore` | 刷新后仍 exam；Q1=B / Q5=B / Q7 未选 / Q9 含 A 与 C 且不含 B、D / Q10 含 B 与 D / Q11 含 B、C、D；Q12/Q15/Q16 文本保留；进度 13；计时未重置 |
| 5 | `submitted-result` | 弹层文案「客观题未答 1 题；主观题未填 5 题」→ 取消仍 exam → 确认 → result：**`40/58`、`0/92`、`40/150`**；`#res-correct` 含 `对6`、`错1`、`未答1` 与多选 `全对1`、`部分1`、`错1`；Q5 判错（你的答案 B / 正确答案 D）；Q9 判「部分」且 +4；Q10 判错 0；Q11 判全对 +6；回炉 4 项（Q5/Q7/Q9/Q10）；`待回炉 4`、`已通过 0`。截图 `edge-result.png` |
| 6 | `retest-flow` | ① Q5 错因 `careless` → 弹层含 `Q5`/`单选`/`5 分`、4 radio `name="retest-q5"`、无 figure、克隆自 Q5 卡；未选提交 → 提示且 attempts 不增 → 选 B → 未通过（attempts 1、passed false）→ 选 D → 通过（attempts 2、passed true）→ 按钮「已通过」禁用 → 关层克隆子节点 0；② Q9 错因 `concept` → 弹层 `Q9`/`多选`/`6 分`、4 checkbox `name="retest-q9"` → 选 A+C → 得 4 分（部分）**不算通过**、attempts 1 → 选 A+C+D → 6 分通过、attempts 2 → 关层清克隆；③ `待回炉 2`、`已通过 2`。截图 `edge-retest-partial.png`（Q9 部分分反馈）与 `edge-retest-pass.png`（Q5 通过反馈，可合为一张则只留 1 张，文件名单在 HANDOFF 说明） |
| 7 | `refresh-result-restore` | 自评：Q12 输 `99` 夹到 5、Q13 输 5、Q14 留 0、Q15 输 8、Q16 输 6、Q17 留 0、Q18 输 12、Q19 留 0 → **`36/92`、`76/150`**；刷新后仍 result：`76/150`、`36/92`、Q5 错因 `careless` 与 passed 保持、Q9 错因 `concept` 与 passed 保持、`待回炉 2`、`已通过 2` |
| 8 | `restart-cleared` | 重做确认 → 回 entry、进度 `0/19`、无选中、文字空、自评空、计时 `120:00`、localStorage 键清空 |

- 报告 `reports/verify-report.json`：`ok`、`assertions`、`assertionsPassed`、`failed`、`items[]`、`runtime{steps[],screenshots[],browser,pageErrors,consoleErrors}`、`checkedAt`；成功打印 `P209_V44_SHUXUE_EXAM_VERIFY PASS n/n` 退 0；失败写 FAIL 报告、打印首条失败、退 1；`--dry` 对 v43 页面干跑可用（只写 `reports-dry/`）。
- 断言目标 ≥ 120 条（v43 为 220）。

## 9. 文档契约（子智能体 D）

- `README.md`：口径 / 守恒 / 图清单 / KaTeX / 命令 / 限制与 D 项 / 五项原则 / 复用差异（v43→v44：多选比例部分分、填空归自评、19 题 150 分 120 分钟、1 张图、1,298 段 KaTeX）/ 常见坑 / 状态块。
- `回执草案.md`：体例照 `回执/P-209/20270102-应试专项冲刺-物理2026限时模考闭环.md`（7 节 + 状态块 + 校验与 Git 存档 + 合宪自检判定人/日期），**占位符用 `<<…>>` 并尽量少**，真实数字用本 SPEC。
- `缺口账-第五十二轮.md`（第五十/五十一轮已被占用，本棒用**第五十二轮**）；`子智能体台账-第78棒.md`。
- 不写正式回执、不改缺口账/台账本体（主对话负责）。

## 10. 待裁与已知瑕疵（D 项，登记不改源；A 组可增补）

- **U-Time**：源 MD 不含考试时长（「分钟」0 次）；`durationMinutes=120` 按 2026 新课标Ⅰ卷数学科目时长设定，待核。
- **U-Multi**：多选部分分按 `6 × 选对个数 ÷ 正确项数` 折算（官方细则未在源 MD 写明，仅「部分选对的得部分分」一句），待核。
- **U-Fill**：填空 3 题作整题自评（答案含 LaTeX，无法文本等价比对），非自动判分，待用户确认口径。
- **U-Vis**：9 张详解辅助图不取（详解文字保留），可能影响解析可读性。
- **D-HB017**：用户提示的「HB-017，312 图」为 **2024 数学**且 `images/HB-017/` 为空；2026 数学实为 **HB-001**（1205 次图引用 / 801 文件 / 10 唯一「图」）。
- **D-EN**：英语 2026 HB-003 未选（听力 30 分无音频；七选五 `type`/`kind` 不一致；作文 40 分需大段输入无法机评）。
- 其余逐题双源对账（HB-001 MD 为公式图片渲染体，无法逐字比公式；可比题号/题量/分值/答案字母）由 A 组核对并列出。
