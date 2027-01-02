# P-209 第78棒 · v44 2026 湖北数学 HB-001 整卷闭环 · B 组构建草案 HANDOFF

- 状态：**构建草案完成，本地静态自检 441/441 通过；连跑两次 `data/exam-model-v1.json`、`index.html`、`reports/build-report.json` 三哈希一致（确定性 OK）。未做浏览器运行时点击（属 C 组）。**
- 草案根（唯一写入目录）：`E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\subagents\v44-构建草案\`
- 基底：v43 物理 `scripts/build.mjs`（单文件 ESM、零第三方运行时依赖；仅 `createRequire` 加载仓库内 vendor KaTeX）。未改动 v43、v44 正式包、化学 `v44-化学2024正式化/`、题库、MD、图源、vendor 与任何共享留痕。
- 构建命令：`node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\subagents\v44-构建草案\scripts\build.mjs"`
- 自检命令：`node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\subagents\v44-构建草案\scripts\spotcheck.mjs"`（失败非零退出）

## 1. 产物字节 / SHA256（最终一次构建）

| 文件 | 字节 | SHA256 |
| --- | ---: | --- |
| `index.html` | 2,421,212 | `008e383a229bb17f97c3766b2047335a9bfc1b19351e41d8484464da2dd22c48` |
| `data/exam-model-v1.json` | 76,623 | `b6692c9fcbce90ae2e7d7160d5f87816df308170cade11686efbf40993272ff2` |
| `reports/build-report.json` | 13,393 | `f00f6e9d6562d740406622e2aa8ee3d61e732bb1e69d26314b8eb024a5713f58` |
| `assets/doc-0115.png` | 98,952 | `13c4acaddbd21c1253e72357ab2b5ea1fd10ea6ab818e72296844350456315a5` |
| `scripts/build.mjs` | 89,215 | `217f41aad3bdb4127d641973ae7c498c13cfde11afd147c2211c585d8cefb6d6` |
| `scripts/spotcheck.mjs` | 17,654 | `9652d81106dbcff57762703b9b08df600e7f34e0c7104847940243d33afad2b9` |

> `reports/build-report.json` 内含 html/data/assets 的字节与 sha256；report 自身哈希不写入 report。`assets/` 恰好 1 个文件。

## 2. counts（report.counts，build 断言 103 条）

`questions 19 / single 8 / multi 3 / fill 3 / subjective 5 / choice 11 / selfScore 8`
`scoreTotal 150 / objectiveScore 58（单选 40 + 多选 18）/ subjectiveScore 92（填空 15 + 解答 77）`
`durationMinutes 120（durationMs 7,200,000）`
`figures 1 / figureFiles 1 / figureQuestions 1 / fignotes 0`
`katexRendered 1298 / katexErrors 0 / displayMath 0`
`stemCharsMin 16（Q9）/ stemCharsMax 406（Q19）`（按题库原始 `stem` 码点，含 LaTeX 源码/空白/换行；主对话勘误 2）
答案串：`B,A,C,D,D,B,B,A | ACD,BC,BCD`
`storageKey=p209-v44-shuxue2026-exam-v1`，`version=v44-shuxue2026-exam-v1`，`exam.id=HB-001-2026-shuxue`，`paper.id=HB-001`。

## 3. KaTeX 与离线

- 全卷题干+选项+参考答案+解析共 **1,298** 个 `$…$`，构建期用仓库 vendor KaTeX 0.16.11 `throwOnError:true` 渲染，**0 失败**；脚本用 SPEC 同口径正则 `/\$\$?([^$\n]+?)\$/g` 独立复算也是 1298，原始 `$` 总数 2596（=2×1298），`$$` 0。
- `katex.min.css` 23,335 B 内联，20 个 woff2（259,792 B）全部 base64；KaTeX `<svg>` 的 `xmlns` 已正则移除；全页无 `http(s)://` 字面量、无外链 `src/href`、无 `fetch/XMLHttpRequest`（spotcheck 全量断言）。
- `\n→<br>` 只在 `esc()` 之后的**纯文本切片**执行，绝不对含 KaTeX `<svg><path d>` 的整段替换（v43 Edge `Expected path command` 坑已防回归：spotcheck 逐块扫描 `.tex` 内 `<br>` 数=0）。
- 内嵌 `#exam-data` JSON 对 `$`、反斜杠、`<>&` 做 `\u0024/\u005c/\u003c…` 转义，构建期 `JSON.parse` 深等校验通过；故 HTML 源码里 `.tex` 之外无裸 `$`、无字面 `\dfrac/\sqrt`（spotcheck 用 span 深度配对剔除 KaTeX 块后扫描，0 命中）。

## 4. DOM / 图 / 交互（静态已核，数量按 SPEC §4）

- 19 `section.card.exam-card.q-card[data-q]` 作答卡、19 `article.result-card`、19 `button.qnav-btn.nav-btn`（同时带 `data-goto` 与 `data-q`，兼容 v43 JS 与 SPEC 选择器）。
- 32 radio `name="q{n}"`（Q1—Q8 各 4）、12 checkbox `class="choice-input multi-input"`（Q9—Q11 各 4）、8 `textarea.ans-text[name=ans12..ans19]`、8 `input.self-score[data-q]`（min 0；max=5,5,5,13,15,15,17,17）、11 `select.reason-select[data-q]`（空选项+审题/概念/计算/方法/粗心/时间 6 类，共 77 个 option）。
- 初始仅 `#view-entry` 可见、`body[data-view="entry"]`、`#exam-timer=120:00`、`#exam-progress=已答 0/19`；入口四格 `19 / 150 / 120:00 / 1`，声明含「8 单选 40 分 + 3 多选 18 分 + 3 填空 15 分 + 5 解答 77 分」「6×选对个数」「多选全对 6 分、部分选对按 6×选对个数÷正确项数 折算（待核官方评分细则）、有错选 0 分」「填空与解答 8 题共 92 分整题自评，不自动判分」「只写本地，不写 P-204」「填空与解答不进复测」；标题/页脚含 2026 湖北·数学、v44、隔离样板、第78棒。
- 结果四格初始 `0 / 58`、`0 / 92`、`0 / 150`、判定 `—`；`#review-summary=待回炉 0 · 已通过 0`。
- 图：仅 Q15 一个 `figure.fig[data-q="15"] > img.fig-img[src="assets/doc-0115.png"]`（相对路径，未 base64），位置在 Q15 题干导入段与「（见图：…）」说明段之后、首个 `(1)` 小问块之前（实测 fig#2 < sub#3）；无 `p.fignote`、无 `figcaption`。Q15 题干内「（见图：直三棱柱…）」按普通 `p.txt` 保留不删字。
- 回炉：仅 11 道客观题 `得分<题分` 入清单（多选比例部分分 `<6` 也入）；复测须 `verdict=full`（单选 5 / 多选 6），部分分不算通过且记一次未通过 attempt；自评 8 题不进回炉。回炉弹层克隆原题 `.stem`（含 figure 机制）与 `.options`，input 改名 `retest-qN`、去 `data-choice-*`，并移除克隆 label 的 `for`。重做清空 `localStorage.removeItem(STORAGE_KEY)`。
- 交卷弹层文案由 JS 生成：`客观题未答 N 题；主观题未填 M 题。…`；N=11 道客观题未答数，M=8 道自评题中「既无文字且无正自评分数」者。
- 已答口径（主对话勘误 3）：沿用 v43——客观有选中、自评有文字即已答，**自评分数不作为已答依据**；固定样例 13/19（Q1—Q6/Q8 七单选 + Q9/Q10/Q11 三多选 + Q12/Q15/Q16 三文字）。`isAnswered` 实现与该口径一致，spotcheck 有正则断言。
- spotcheck 还从产物 HTML 中提取真实 `gradePicked` 做了固定样例运行级验证：Q9 AC=4/A=2/ACD=6/AB 含错=0、Q10 B=3/BD=0/BC=6、Q11 BC=4/B=2/BCD=6；样例客观总分 40/58，判定（合计）全对 7·部分 1·错 2·未答 1，回炉集合 `[5,7,9,10]`。

## 5. 踩过的坑（供 C 组/主对话避坑）

1. **base64 误报旧版本号**：20 个 woff2 转 base64 后约 346 KB，随机串里会命中纯字母数字 token `v43`（`v41-`/`v42-` 因含连字符、`75:00`/`100 分`/`物理` 因含冒号/空格/中文不会命中）。构建内旧口径扫描与 spotcheck 都先剥离 `data:font/woff2;base64,…` 再查 `v43` 等；**C 组若用裸 `html.includes('v43')` 做断言会误判**，请同样剥 base64 或只扫可见文本/`#exam-data`。
2. **question 级 figure ref 漏 `question` 字段**：首跑渲染成 `data-q="undefined"`，已补 `question:n`；顶层 `model.figures` 与 `question.figures` 是两份结构，勿混。
3. **入口分值串被 `<b>` 标签打断**：连续句「8 单选 40 分 + 3 多选 18 分 + …」必须放在无内联标签的纯文本节点里，否则去标签后也可能因标签边界不连续而匹配失败；已在声明区首行补整句。
4. **MD 行号以内容定位为准（主对话勘误 1 已同步）**：实测单选 **L39**、多选 **L73**、填空 **L91**、解答 **L99**（SPEC 初稿 L33/35/37/39 偏移，因图片引用占位）；构建用正则定位并断言这四个行号，`report.inputs.md` 输出 `singleRuleLine/multiRuleLine/fillSectionLine/answerSectionLine`，页面与 assumptions 全部用动态值，旧错误行号已清零（spotcheck 断言无 L33/L35/L37）。
5. **进度 12/19 系 SPEC 笔误（主对话勘误 3 已裁定）**：固定样例自然口径为 **13/19**，弹层「客观未答 1；主观未填 5」也隐含 13；JS 不做特殊计数。注意进度口径（只看文字/选中，不看自评分数）与交卷弹层 M 口径（文字与正自评分数都看）不同，属设计如此。
6. **Q17 解析含 Markdown 管道表**（分布列 `| $X$ | 1 |…|`）：本包不引 markdown 解析器，按纯文本段保留（其中公式仍正常 KaTeX 渲染），不影响判分；如需表格化留待后续。
7. **Q15 题干自带「（见图：…）」说明段**：v43 会把行首 `（见图：` 转成 `p.fignote`，v44 SPEC 要求 `fignoteCount=0`，故 v44 所有题干块一律 `type:text`，该说明保留为普通 `<p class="txt">`，不删字、不造 figcaption。
8. **确定性**：无 `Date.now()/Math.random`，`builtAt` 固定 `2027-01-02`；字体目录排序读取；运行时 `Date.now()` 仅存浏览器 localStorage，不进产物。连跑两次三哈希 SAME（本次最终复跑 `DET data=True html=True report=True`）。

## 6. 未决风险 / 待主对话或 C 组确认（不阻塞静态交付）

- **U-Multi（多选比例细则）**：源 MD L73 仅写「部分选对的得部分分」，`6×选对个数÷正确项数` 为本包细化（非空真子集、含错选/空=0、全对 6），**待核官方评分细则**；页面与 report 均标注「待核」。
- **U-Time（时长）**：源 MD 全文「分钟」0 次，120 分钟按 2026 新课标Ⅰ卷数学科目设定，非源卷引文，待核（D 项）。
- **U-Fill（填空自评）**：Q12—Q14 答案为 LaTeX（含双空 ①②、`\sqrt[3]{12}` 等），无法文本等价比对，按「参考答案 + 整题自评 0—5」处理，不自动判分、不进回炉；与解答 5 题合计自评 8 题 92 分，口径待用户确认。
- **U-Vis（取图范围）**：仅取题干 Q15 `doc-0115.png`；详解区 9 张唯一图（doc-0257/doc-0367/doc-0428.jpeg/doc-0510/doc-0522/doc-0551/doc-0562/doc-0617 两处）与卷头 `doc-0001.png`（206 B）按 SPEC 不取，解析文字保留，可能影响部分题可读性。
- **D-HB017 / D-EN**：HB-017、312 图属 2024 数学且 `images/HB-017` 为空；2026 数学实为 HB-001。英语 HB-003 未选（听力无音频、七选五 type/kind 不一致、作文 40 分需大段输入）。
- **C 组浏览器实测建议**：重点跑固定样例全流程（含 Q5/Q9 复测两次 attempt、Q12 自评 99 夹到 5、Q15/Q16 等自评输入、交卷弹层 N=1/M=5、结果四格 40/92→36/92、76/150、回炉行 4→2）；本草案未启动浏览器，运行时 DOM 行为以 C 组实测为准。`#exam-data` 内嵌 JSON 可直接 `JSON.parse` 还原为 `data/exam-model-v1.json`（构建期已深等校验）。

## 7. 复用与产物边界

- 本棒只交付草案目录内 7 个文件（含本 HANDOFF）。`scripts/build.mjs` 可直接复跑；`scripts/spotcheck.mjs` 为 B 组自用静态+纯函数检查，不参与 build。
- 未生成上线包/zip，未部署，未写 P-204，未改任何源文件或共享留痕。
