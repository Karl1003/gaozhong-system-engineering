# v43 · 2026 湖北物理 HB-005 整卷限时模考与回炉复测闭环 · 共享 SPEC（主对话起草，供 4 个并行子智能体共同遵守）

> **勘误（2027-01-02 主对话，以本节为准）**：① 图：有图题 **11 题**，文件 **12 个**（Q11 = doc-0061 + doc-0073 两个 figure）、figure 引用 12 条、assets 12 个 png、合计 1,580,275 字节；`counts.figures=12`、`counts.figureFiles=12`、`counts.figureQuestions=11`；正文凡「11 文件 / 11 图」按此理解。② 入口声明文案为「**7 单选 + 3 多选 + 5 非选择**」（10 选择 = 7×4 + 3×4 = 40 分），§7 的「9 单选」为笔误。③ 题库 `kind` 实际取值：`choice`×7、**`multi`×3**、`subjective`×5；build 须把 `kind==='multi'` 归一为 `answerKind:'multi-choice'`。④ KaTeX 20 个 woff2 合计 259,792 B（§6 的 480,xxx 为笔误）。

> 本文件由 P-209 主线（第77棒）起草，是 **唯一契约**。所有子智能体以本文件为准，不得各自另立口径。
> 参考实现：**v42 语文** `学业工作台/盘点/项目体系/回执/P-209/隔离试跑/v42-语文2026限时模考闭环/scripts/build.mjs` 与 `verify.mjs`（全部照抄其外壳结构：CSS 主题 / 状态机 / localStorage / 计时 / 弹层 / CDP 驱动），本包只做「换数据源 + 换判分 + 加图 + 加公式渲染」的差异改造。
> 绝对禁止：改 `学业工作台/内容`、`content/`、`应用/`、法、总表、P-200/201/203/204、正式三源、正式 schema 与样例位、任何 v41/v42 文件；禁止部署、打包；禁止 `git` 提交（提交由主对话统一做）。

## 0. 目录约定（各自只写自己的目录）

| 角色 | 可写目录 | 产出 |
| --- | --- | --- |
| 主对话 | `回执/P-209/隔离试跑/v43-物理2026限时模考闭环/`（含本 SPEC）、`状态/P-209.json`、`接力入口/`、回执、缺口账、台账 | 集成、复跑验收、终判、提交 |
| 子智能体 A `v43-物理四核` | `回执/P-209/subagents/v43-物理四核/` | `四核表.md`、`对账.json`、`HANDOFF.md` |
| 子智能体 B `v43-构建草案` | `回执/P-209/subagents/v43-构建草案/` | `scripts/build.mjs`、`data/exam-model-v1.json`、`index.html`、`assets/*.png`、`reports/build-report.json`、`HANDOFF.md` |
| 子智能体 C `v43-验收草案` | `回执/P-209/subagents/v43-验收草案/` | `scripts/verify.mjs`、`HANDOFF.md` |
| 子智能体 D `v43-文档草案` | `回执/P-209/subagents/v43-文档草案/` | `README.md`、`回执草案.md`、`缺口账-第四十九轮.md`、`子智能体台账-第77棒.md`、`HANDOFF.md` |

仓库根 `E:\高中系统工程`（下文相对路径均相对仓库根）。

## 1. 数据源 pins（只读；不满足即 FAIL，不得继续）

| 输入 | 路径 | 字节 | sha256 |
| --- | --- | ---: | --- |
| 题库 JSON（主输入） | `学业工作台/content/quiz/banks/gk2026-hb-WL.json` | 41,033 | `53ef3eb00ce2727644d21c9751a73bee563d34bbc886af7af5b0d0d1b5ad0903` |
| 源文 MD（对照 + 图源，不参与数据生成） | `数据收集/题库与真题/真题Markdown库-2026-12-20/papers/HB/HB-005_2026年高考湖北卷物理高考真题试卷含详解.md` | 34,517 | `1d594311748dda8c2db402f5f52cf494d50a4d662dee6aa5d1031fe118a7889b` |
| 图源目录 | `数据收集/题库与真题/真题Markdown库-2026-12-20/images/HB-005/` | 272 个文件（16 png + 256 jpg） | 见 §5 图清单 |

题库结构：`{schema:"quiz-bank/v1", source:"gk2026-hb", subject:"WL", subjectName:"物理", sourceTitle:"2026年湖北高考（新高考 I 卷）", count:15, items:[15], verification:{...}}`。
每个 item 键：`id, source, subject, n, kind, type, stem, options[{key,text}], answer, solution, score("4 分"), page, knowledge, hasAnswer, hasSolution, ocr, quality("真题原卷解析版"), sourceTitle, sourceFile`。**无 `passage` 字段、无题图字段**；题干中数学用 `$...$` LaTeX 内联；原本的插图位置在题库里被改写为一行一行「（见图：…）」的文字图注（Q4/Q7/Q11（3 处）/Q12/Q13/Q14/Q15 有；Q5/Q8/Q9/Q10 题干写「如图所示」但无「（见图：…）」注）。

## 2. 数据与守恒（build 期必须逐条 assert，失败即非零退出）

| 断言 | 期望 |
| --- | --- |
| 题量 | 15 题，`n` = 1..15 不重不漏 |
| 分值序列 | `[4,4,4,4,4,4,4,4,4,4,8,9,9,16,18]`，合计 **100**（与 MD L31「本试卷满分100分,考试时间75分钟。」一致） |
| kind 序列 | Q1—Q7 `choice`(type 单选题) → 7 题；Q8—Q10 `choice`(type 多选题) → 3 题；Q11—Q15 `subjective`（实验题 8/9、计算题 9/16/18）→ 5 题 |
| 客观 | 选择题 10 题 40 分 = 单选 7×4（28）+ 多选 3×4（12） |
| 非选择 | 5 题 60 分（Q11 8、Q12 9、Q13 9、Q14 16、Q15 18）；**逐题分值整题自评，无均分假设** |
| 答案序列 | 单选 `D,C,B,C,C,B,B`（Q1..Q7）；多选 `AC,BD,AD`（Q8,Q9,Q10）；answerKey 字符串 `D,C,B,C,C,B,B \| AC,BD,AD` |
| 答案合法性 | 单选 answer ∈ {A,B,C,D} 且唯一；多选 answer 为 2—3 个不重复大写字母（字母表升序，如 `AC`/`BD`/`AD`），选项 A—D 齐备且非空 |
| 解析/答案非空 | `hasAnswer`/`hasSolution` 15/15 true；`answer`、`solution` 15/15 非空（trim 后长度 > 0） |
| quality/ocr | quality 15/15 = `真题原卷解析版`；ocr 15/15 = false |
| 时长 | 75 分钟（`durationMinutes: 75`, `durationMs: 4500000`），`durationNote` 引 MD L31 原句「本试卷满分100分,考试时间75分钟。」 |
| 多选规则出处 | `scoringNote` 引 MD L33 原句「每小题全部选对的得4分,选对但不全的得2分,有选错的得0分。」（写进 `exam.scoringNote`） |
| 题干去前缀 | 非选择题题干去掉开头的「（N 分）」标记后存 `stem` 纯文本行（原文 `（8 分）…`）；选择题题干去 `n．` 前缀（题库已无） |
| 图映射 | 见 §5；`question.figures[]` 长度合计 12 条引用 / 11 个唯一文件；每个 `assets/<file>` 实际存在且 sha 与 §5 一致 |

## 3. 判分与回炉口径（**v43 新增多选部分分**）

- **单选**：`user === answer` → 题分（4）；否则 0。
- **多选**（`kind='multi-choice'`）：用户所选集合 S（可空）：
  - `S 为空` → 0，判定 `未作答`
  - `S === answer 集合` → 4，判定 `全对`
  - `S ⊂ answer 集合`（非空真子集）→ **2 分**，判定 `部分`（部分分；不得给满分）
  - `S 含任何非答案选项`（即 S ⊄ answer）→ 0，判定 `错误`
- **非选择**：整题自评，0—题分（输入超限**夹到题分**，负值夹 0）。
- **回炉清单**：客观题（单选 + 多选）中 `得分 < 题分` 的全部进入待回炉（单选错/未答；多选 0 分或 2 分部分分）。非选择题不进回炉。
- **复测通过判据**：本次复测得满分（单选选对；多选全对=4 分）。多选只选对一部分（2 分）**不算通过**，记一次未通过 attempt。
- 回炉记录字段 `review[q]`：`{ reason: <错因码>, attempts: [{ picked: "A"|"AC", score: 2, passed: false }], passed: bool }`。
- 错因 6 类（与 v42 一致，`reason-select` 的 option value）：`reading`（审题/漏条件）、`concept`（概念不清）、`calc`（计算失误）、`method`（方法不会）、`careless`（粗心）、`time`（时间不够）——标签文字自拟但 value 必须是这 6 个。
- `R2_RELEARN` 复测原定时间 = 交卷后 24h 的本地日期（与 v42 同）。

## 4. 页面/DOM 契约（与 v42 完全同名，**新增项以 ★ 标出**）

视图三块：`#view-entry` / `#view-exam` / `#view-result`（`data-view` 状态机，切换加 `hidden`）。
- 入口：`#btn-start`（开始）、统计四格（15 题 / 100 分 / 75:00 / 11 图）、入口声明文案；`#exam-data` 内嵌 `application/json` 的 model 副本。
- 作答：`#exam-progress`（`k / 15`）、`#exam-timer`（`MM:SS` / `已交卷`）、`#timer-state`、`#exam-card-list`（15 张 `.card.exam-card[data-q="n"]`）、`#qnav`（15 个 `.qnav-btn[data-goto="n"]`）、`#btn-prev` / `#btn-next` / `#btn-submit` / `#btn-restart`。
- ★ 单选：`<input type="radio" class="choice-input" name="q{n}" id="q{n}-{K}" value="{K}">`（4 个/题，`label.opt.choice-opt` 包 `span.opt-body`）。
- ★ 多选：`<input type="checkbox" class="choice-input multi-input" name="q{n}" id="q{n}-{K}" value="{K}">`（4 个/题；同样 `label.opt.choice-opt` 包 `span.opt-body`）。
- ★ 图：题干区 `<figure class="fig"><img class="fig-img" src="assets/{file}" alt="第{n}题图{k}" loading="lazy"><figcaption class="fig-cap">…</figcaption></figure>`，一图一个 figure，放在该题题干该图注（或「如图所示」段）之后的题干块内。
- ★ 图注块（「（见图：…）」行）：`<p class="fignote">…</p>`（保留原文，不改字）。
- 非选择题：`<textarea class="ans-text" data-q="n" rows="…">`（简答/计算 5 行）；结果页 `input.self-score[type=number][data-q="n"][min="0"][max="{题分}"]`。
- 结果：`#result-list`（15 张 `.card.result-card[data-q="n"]`）、`#res-objective`（`26/40` 形）、`#res-subjective`、`#res-total`（`26/100`）、`#res-correct`（`对5 错1 未答1`；多选另见 `#res-correct` 文本内附加 `全对1 部分1 错1` 之类，或单列 —— 由 build 定，verify 只断言「文本含对/错/未答/部分四项计数」）、`#res-status`、`#res-review-line`（`待回炉 N · 已通过 M`）。
- 错因：`select.reason-select[data-q="n"]`（仅 `得分 < 题分` 的客观题可见，`div.reason-box`）。
- 回炉：`#retest-modal`（`#retest-title` `回炉复测 · Q{n}（{单选|多选} {题分} 分）`、`#retest-sub` 含原定复测日、`#retest-question`、`#retest-feedback`（.retest-feedback）、`#retest-submit`、`#retest-close`）、`#review-panel` / `#review-summary` / `#review-list`（`.review-item`、`.review-done-btn`、`.review-fail`、`.review-wait`）。
  - 克隆：`#retest-question` 里克隆原题卡的 `.stem` 容器（**含 figure 与公式 HTML**）+ `.options`，radio/checkbox 改名 `retest-q{n}`（id 前缀 `retest-q{n}-`）；`#retest-question` 原有克隆子节点在关闭时清空（子节点归 0）。★ 必须保留 `figure.fig` 与图片 `src`（相对 `assets/…`）。
- 交卷弹层：`#submit-modal`（`#submit-modal-title`、`#submit-modal-text` 含「客观题未答 N 题；主观题未填 M 题」、`#cancel-submit`、`#confirm-submit`）。
- 重做弹层：`#restart-modal`（`#restart-modal-title`、`#cancel-restart`、`#confirm-restart`）。
- 持久化：`localStorage` 单键 `p209-v43-wuli2026-exam-v1`，结构 `{view, deadlineAt, answers:{n:K|"AC"|文本}, selfScores:{n:num}, reasons:{n:code}, review:{n:{...}}, submittedAt}`（字段名以 build 为准，verify 只断言可恢复行为，不绑死字段名）。

## 5. 图清单（★ 唯一映射表，不得改）

| 题 | 文件（`images/HB-005/` → 复制到 `assets/`） | MD 行 | 字节 | sha256 前 16 | 说明 |
| ---: | --- | ---: | ---: | --- | --- |
| 4 | `doc-0004.png` | 63 | 22,050 | `dd66cc5b92588740` | v-t 图（三段：0→2t₀ 匀加速、2t₀→3t₀ 匀速、3t₀→4t₀ 匀减速） |
| 5 | `doc-0011.png` | 75 | 69,500 | `0380d6f36e77baa2` | 竖直圆环 + 弹簧 + 小球 |
| 7 | `doc-0032.png` | 97 | 15,565 | `87a55fed524713df` | 水平导轨 + 电阻 R + 正方形 abcd 磁场区 |
| 8 | `doc-0042.png` | 103 | 23,468 | `26c035661fb2540c` | 理想变压器（原线圈 + 多副线圈） |
| 9 | `doc-0047.png` | 115 | 100,130 | `de0d8764b3ccab2d` | 竖直圆环轨道内小球 |
| 10 | `doc-0051.png` | 127 | 48,609 | `d418171508dbded5` | 山沟竖直截面 + 圆弧 |
| 11 | `doc-0061.png`（合图：图(a) 电路图 + 图(b) 螺旋测微器）、`doc-0073.png`（图(c) U–IL 图） | 149、161 | 259,753 / 530,275 | `f31e1dac98a032d3` / `fd3c719cf04bdfb5` | Q11 有 2 个文件、3 个标注图（a)(b)(c)）；`figures` 数组按此顺序两条 |
| 12 | `doc-0076.png` | 171 | 147,794 | `334586d19aeb6bf0` | 气垫/光电门装置图 |
| 13 | `doc-0089.png` | 219 | 200,807 | `5e1f3d38a2b841b2` | 波形图（y/cm −1~1，x/m 0~12） |
| 14 | `doc-0101.png` | 231 | 132,317 | `ec83a76f67f77ee1` | xOy 平面：电场 + 半圆磁场 + M/N 点 |
| 15 | `doc-0104.png` | 249 | 30,007 | `df70b56f6aafb2b6` | 两侧 30° 斜面 + 水平轨道 A/B，甲/乙 |

- 合计 11 个文件 / 12 条引用 / 1,580,275 字节。Q1、Q2、Q3、Q6 **无图**。
- 详解区还有 3 张图（`doc-0131.png` L353、`doc-0228.png` L539、`doc-0247.png` L573，属解答配图）**本包不取**，在 README/回执的瑕疵清单登记一行即可。
- 文件头图 `doc-0001.png`（208 B，卷头）不取。

## 6. 公式渲染（★ 新增：构建期 KaTeX 静态渲染，运行时零依赖）

- KaTeX 源（只读、仓库内已 vendor）：`学业工作台/应用/vendor/katex/katex.min.js`（275,414 B，UMD，`require()` 后 `katex.renderToString`）、`katex.min.css`（23,335 B）、`fonts/*.woff2`（20 个，合计 480,xxx B）。
- build.mjs 用 `createRequire(import.meta.url)` 加载 `katex.min.js`，对 `stem` / `options[].text` / `answer` / `solution` 中的每个 `$...$` 段调用 `katex.renderToString(tex, { throwOnError:false, output:'html', displayMode:false, strict:'ignore' })`，包裹为 `<span class="tex">…</span>`；非公式文本照常 HTML 转义。**不得把 `$...$` 原样留在页面里**（verify 会断言页面可见文本中 `$` 计数显著下降/无裸 `\dfrac`）。
- CSS：把 `katex.min.css` 内联进 `<style>`，其中 `url(fonts/KaTeX_*.woff2)` 全部替换为 `data:font/woff2;base64,…`（只嵌 `.woff2`，`@font-face` 的 woff/ttf `src` 可删）。构建产物因此约 1 MB 级——允许，**体积只作性能观察**（README 记 `index.html` 字节数即可）。
- 失败处理：若某段 KaTeX 解析失败（`throwOnError:false` 会渲染成红色错误串），build 必须 assert「渲染结果不含 `katex-error`」，否则 FAIL 并打印该题号与 tex 原文。

## 7. build.mjs 契约（子智能体 B）

- 位置：`回执/P-209/subagents/v43-构建草案/scripts/build.mjs`；`ROOT = path.resolve(HERE, '..')`；仓库根 **向上找**（从 HERE 逐级上溯，直到存在 `学业工作台/content/quiz/banks/gk2026-hb-WL.json`）——不得写死层数。
- 常量：`VERSION='v43-wuli2026-exam-v1'`、`STORAGE_KEY='p209-v43-wuli2026-exam-v1'`、`BASE_DATE='2027-01-02'`、`exam.id='HB-005-2026-wuli'`、`durationMinutes=75`。
- 产物：`ROOT/data/exam-model-v1.json`（`schema:'p209/exam-model/v1'`）、`ROOT/index.html`、`ROOT/reports/build-report.json`、`ROOT/assets/*.png`（11 个，从图源目录**复制**，复制前后 sha 必须一致）。
- **确定性**：无 `Date.now()`、无随机；两次运行 `data`、`index.html`、`build-report.json` 三者 sha256 必须一致（verify 会重跑两次比对）。
- `build-report.json` 顶层字段：`{ ok, tool, version, builtAt, inputs:{bank:{path,bytes,sha256}, md:{path,bytes,sha256}, katex:{path,bytes,sha256}}, outputs:{model:{bytes,sha256},html:{bytes,sha256},assets:{count,files:[{file,bytes,sha256}]}}, counts:{questions:15,single:7,multi:3,freeResponse:5,scoreTotal:100,objectiveScore:40,subjectiveScore:60,durationMinutes:75,figures:12,figureFiles:11}, answerKey, assertions:[...], assumptions:[...] }`。
- 成功输出一行：`P209_V43_WULI_EXAM_BUILD OK`；失败非零退出并打印断言原文。
- 题面文案：标题含「2026 湖北物理 · 限时模考（v43 · 隔离样板）」；页脚注明 v43 / 第77棒 / 隔离样板（不写「正式」）；入口声明必须含：`9 单选 + 3 多选 + 5 非选择`、`100 分 / 75 分钟`、`单选 4 分自动判分；多选全对 4 分、选对不全 2 分、错选 0 分（自动判分）`、`非选择题整题自评 0—题分`、`只写本地，不写 P-204`、`不等同官方掌握结论`、`错题可重做原题并提交复测，非选择题不进复测`。
- 旧样口径不得残留：页面可见文本不得含 `2026 湖北生物` / `v41-` / `HB-006` / `HB-002` / `v42-` / `150 分钟` / `C,D,A,D,C,A,D,D,B` / `文语文`。

## 8. verify.mjs 契约（子智能体 C）

- 位置：`回执/P-209/subagents/v43-验收草案/scripts/verify.mjs`；参数：`node verify.mjs [PKG_DIR]`（默认 `path.resolve(HERE,'..')`）；仓库根同样**向上找**。
- 结构照 v42 verify：`assert(cond,msg)` 收集 → 写 `reports/verify-report.json` → 全过打印 `P209_V43_WULI_EXAM_VERIFY PASS n/n` 退出 0；失败写 FAIL 报告、打印首条失败并退出 1。
- 报告顶层：`{ ok, tool, version, checkedAt, pkg, assertions, assertionsPassed, items, failed:[], static:{...}, runtime:{browser, steps:[{name, ok, ...}], screenshots:[...]}, reports:{build, verify} }`；`items` 必须等于 `assertions`（把「全部断言通过」这条算在写报告之前）。
- **静态断言（建议 70—100 条，必须逐条可复现，不依赖联网）**：pins（题库 sha/字节、MD sha/字节、KaTeX sha）；两次 build 复跑同哈希（data/html/report 三者）；model 守恒（15 题、分值序列、kind 序列、100=40+60、答案序列、多选答案字母升序且 ⊆ 选项）；答案/解析非空 15/15；图 11 文件存在且 sha 匹配、`question.figures` 12 条引用、无图题（1/2/3/6）figures 为空；assets 与图源逐字节一致；HTML 结构计数（15 作答卡、15 结果卡、15 导航、单选 radio 28 个、多选 checkbox 12 个、5 个 textarea、5 个 self-score、10 个 reason-select、`figure.fig` 11 个、`img.fig-img` 11 个、`p.fignote` 出现次数 = 题库中「（见图：」行数）；公式已渲染（页面含 `class="katex"` 片段且 ≥ 30 处；可见文本不含 `\dfrac`/`\sqrt`/裸 `$`）；离线（无 `http://`/`https://` 外链 src/href、无 `fetch(`/`XMLHttpRequest`）；三视图初始只有 entry 可见；初始计时 `75:00`；旧口径残留串全无（见 §7 列表）；标题页脚含 v43 / 第77棒 / 隔离样板；多选判分函数存在且规则走 JSON 常量（`multiPartial` 或等价字段 = 2）。
- **运行态（Edge CDP，无头 1280×980，`file://`，与 v42 同驱动写法）8 步 + 5 图**，断言内容必须覆盖以下**固定样例**（在 verify 里写死，逐值断言）：

| 步 | 名称 | 操作与期望 |
| --- | --- | --- |
| 1 | `entry-loaded` | 入口可见；15 导航 / 15 题卡 / 5 文字框；四格 15 / 100 / 75:00 / 11；声明含「选对不全 2 分」「不写 P-204」「非选择题不进复测」。截图 `edge-entry.png` |
| 2 | `exam-started` | 点 `#btn-start` → exam 视图、`计时中`、1.3s 后 `#exam-timer` = `74:59`；只显 Q1；`#exam-progress` 含 `0 / 15` 或 `0/15`；Q1 四个 radio、无 figure；Q4 index 有 `figure.fig`（1 个）且 `img.fig-img[src$="doc-0004.png"]` 自然宽度 > 0。截图 `edge-exam-q1.png`、`edge-exam-q4.png`（切到 Q4 后） |
| 3 | `answered-and-navigated` | 单选：Q1=D、Q2=C、Q3=B、**Q4=A（错，正确 C）**、Q5=C、Q6=B、**Q7 留空**；多选：**Q8 只选 A（部分 2 分）**、Q9 选 B+D（全对）、**Q10 选 A+B（错选 0 分）**；文字：Q11/Q12/Q15 填任意非空文本（Q13/Q14 留空）。`#exam-progress` 含 `12`（单选 6 答 + 多选 3 答 + 文字 3 填 = 12）。导航到 Q11 断言 figure 有 2 个（doc-0061 / doc-0073）。`#btn-prev`/`#btn-next` 可往返。 |
| 4 | `refresh-restore` | `location.reload()` → 仍 exam；Q1 选中 D、Q4 选中 A、Q7 未选、Q8 仅 A、Q9 B+D；Q11/Q12/Q15 文本保留；进度 12；计时未重置（较步 2 的 deadline 不回退）。 |
| 5 | `submitted-result` | `#btn-submit` → 弹层文本含「客观题未答 1 题」与「主观题未填 2 题」→ 先 `#cancel-submit` 仍在 exam → 再 `#confirm-submit` → result 视图：`#res-objective` = `26/40`；`#res-subjective` = `0/60`；`#res-total` = `26/100`；`#res-correct` 含 `对5`、`错1`、`未答1`（单选）与 多选 `全对1`、`部分1`、`错1`；Q4 判错（你的答案 A / 正确答案 C）；Q8 判「部分 +2」；Q10 判错；回炉清单 4 项（Q4、Q7、Q8、Q10）；`#res-review-line` 含 `待回炉 4`、`已通过 0`。截图 `edge-result.png`。 |
| 6 | `retest-flow` | ① Q4 错因选 `careless` → 点其 `review-done-btn` → `#retest-modal` 可见：`#retest-title` 含 `Q4`、`单选`、`4 分`；`#retest-question` 含 `figure.fig`（doc-0004）与 4 个 radio（name `retest-q4`）→ 直接 `#retest-submit` → `#retest-feedback` 含「请先选择」类提示且 attempts 不增 → 选 B（错）→ 未通过（attempts 1、passed false）→ 选 C（对）→ 通过（attempts 2、passed true），`#retest-submit` 变禁用/文案「已通过」→ `#retest-close` 后 `#retest-question` 克隆子节点数 = 0。② Q8 错因选 `concept` → 打开复测：`#retest-title` 含 `Q8`、`多选`、`4 分`；4 个 checkbox（name `retest-q8`）→ 只选 A 提交 → `#retest-feedback` 显示部分（2 分）且**不算通过**（attempts 1、passed false）→ 再选 A+C → 通过（attempts 2、passed true）→ 关闭清克隆。③ `#res-review-line` 含 `待回炉 2`、`已通过 2`。截图 `edge-retest-pass.png`（在 Q4 通过那一屏）。 |
| 7 | `refresh-result-restore` | 先自评：Q11 输入 `99` → 夹到 8（`#res-subjective` `8/60`、`#res-total` `34/100`）；Q12 输 `6`（14/60 → 40/100）；Q15 输 `18`（32/60 → `58/100`）；然后 `location.reload()` → 仍 result：`#res-total` `58/100`、`#res-subjective` `32/60`、Q4 错因 `careless` 保持、Q4/Q8 `passed` 保持、`#res-review-line` 仍 `待回炉 2`、`已通过 2`。 |
| 8 | `restart-cleared` | `#btn-restart` → `#confirm-restart` → 回 entry：进度 `0/15`、无选中、文字框空、计时 `75:00`、`localStorage` 键被清（或值空）。 |

- 断言总数 ≥ 90（建议 100—120）。**不得**在运行态里读取被测页面的内部变量（只读 DOM 文本、属性、localStorage 与 `document.title`）。
- 截图写到 `PKG_DIR/reports/edge-*.png`；报告写 `PKG_DIR/reports/verify-report.json`。

## 9. 文档契约（子智能体 D）

- `README.md`（写到草案目录）：结构与 v42 README 一致（口径 / 数据模型 / 验收命令 / 限制 / 五项原则 / 复用差异 / 常见坑 / 状态块五行）。必须写清：多选部分分规则与出处（MD L33）、图清单（§5）、公式渲染方式（KaTeX 构建期静态 + 字体 base64，`index.html` 体积约 1 MB 级）、不取详解区 3 图、题库无题图字段（图由 MD 行序映射补齐）。
- `回执草案.md`：照 `回执/P-209/20270101-应试专项冲刺-语文2026限时模考闭环.md` 的 7 节体例（一、交付内容+输入 pins+数据模型与守恒+闭环行为；二、验收实跑；三、选科/换代说明；四、物理逐题四核与双源对账（引自子智能体 A 草案，占位注明「以 A 稿为准」）；五、D1—D5 待裁；六、五项原则；七、开源借鉴卡+收工两问+下一步+状态块五行+校验与 Git 存档占位）。所有数字必须先与 §2/§5 一致；不确定处写「以主对话终稿为准」，不得编造。
- `缺口账-第四十九轮.md`：一段可追加的正文（`## 2027-01-02 后续接力更新（第四十九轮：…）` 开头），含样板、守恒、闭环实跑、子智能体并行、主线终判、源瑕疵摘要、待裁不变、边界。
- `子智能体台账-第77棒.md`：一段可追加的条目（`## 2027-01-02 第77棒 · v43 物理 2026 HB-005 …`），列 4 个子智能体与产物、验收行、状态。
- 日期一律 2027-01-02；第 77 棒；v43。

## 10. 已知瑕疵（供文档与四核引用，A 稿可增补）

1. 题库 `verification.originalSha256 = f507f08c…` ≠ 源文 MD 的 `1d594311…`：verification 校核块是对**另一个 HTML 源**做的；`sourceRefs` 三条外部 URL 本棒未联网复核。
2. 题库**无题图字段**，题干写「如图所示」但无图 → 本包用 MD 行序把 11 张 png 映射到 10 题（§5）；Q5/Q8/Q9/Q10 的题干在题库里没有「（见图：…）」注。
3. 题库把插图改写为「（见图：…）」文字图注（9 条），本包原样展示为 `p.fignote`，不删不改。
4. 详解区 3 张 png（doc-0131 / doc-0228 / doc-0247）本包不取。
5. `score` 为带「分」字字符串（`"4 分"` 等）；非选择题题干自带「（N 分）」前缀（本包去前缀）。
6. 多选部分分规则不在题库里（只在 MD L33 原文），`exam.scoringNote` 引原文。
7. Q11 三个标注图（a)(b)(c) 对应 2 个文件（doc-0061 为 (a)+(b) 合图，doc-0073 为 (c)）。
