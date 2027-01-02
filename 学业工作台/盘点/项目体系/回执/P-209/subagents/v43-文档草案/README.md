# P-209 · v43 物理 2026 HB-005 整卷限时模考与回炉复测闭环（隔离样板）

> 状态：**隔离样板草案（子智能体 D `v43-文档草案` 起草，尚未经主对话集成、build/verify 未由本智能体实跑）**；未升正式、未接正式链路、未部署、未打包、未 git。唯一验收＝真实考试闭环：真实题源 → 限时作答 → 判分/自评 → 错因归档 → 回炉复测/次日变化。
> 第77棒（2027-01-02）。前序：v40 化学 2024 回炉复测、v41 生物 2026 限时模考（第二学科，8 图 assets/ 相对引用先例）、v42 语文 2026 限时模考（第三学科，整卷闭环外壳）；本包是**第四学科（物理 2026 湖北卷 HB-005）整卷限时模考 + 回炉复测闭环**隔离样板，相对 v42 的三项新增能力：**多选部分分（4/2/0）、题干配图（MD 行序映射 11 题/12 引用）、构建期 KaTeX 公式静态渲染**。
> 本 README 为草案，集成后由主对话复制到 `回执/P-209/隔离试跑/v43-物理2026限时模考闭环/README.md`；字节/sha 与验收计数以主对话实跑的 `reports/build-report.json`、`reports/verify-report.json` 为准（文中 `<<…>>` 为待填占位符）。

## 1. 口径与守恒（SPEC §2，build 期逐条 assert，失败非零退出）

| 项 | 口径（契约值） |
| --- | --- |
| 题量 | **15 题**，`n` = 1..15 不重不漏 |
| 分值序列 | `[4,4,4,4,4,4,4,4,4,4,8,9,9,16,18]`，合计 **100 分**（与源文 MD L31「本试卷满分100分,考试时间75分钟。」一致） |
| 时长 | **75 分钟**（`durationMinutes:75`、`durationMs:4500000`），`durationNote` 引 MD L31 原句 |
| 题型结构 | Q1—Q7 **单选** 7 题×4＝28 分；Q8—Q10 **多选** 3 题×4＝12 分；Q11—Q15 **非选择** 5 题＝60 分（实验题 Q11 8、Q12 9；计算题 Q13 9、Q14 16、Q15 18） |
| 客观/非选择 | 选择题 10 题 **40 分**自动判分（单选 28＋多选 12）；非选择 5 题 **60 分**整题自评，**无均分假设** |
| 答案序列 | 单选 `D,C,B,C,C,B,B`（Q1..Q7）；多选 `AC,BD,AD`（Q8/Q9/Q10）；`answerKey` 字符串 `D,C,B,C,C,B,B | AC,BD,AD` |
| 答案合法性 | 单选 answer ∈ {A,B,C,D} 且唯一；多选为 2—3 个不重复大写字母（字母表升序，如 `AC`/`BD`/`AD`），选项 A—D 齐备且非空 |
| 解析/答案 | `hasAnswer`/`hasSolution` 15/15 true；`answer`、`solution` 15/15 非空（trim 长度 > 0） |
| quality/ocr | `quality` 15/15 = `真题原卷解析版`；`ocr` 15/15 = false |
| 题干规范化 | 非选择题干去掉开头「（N 分）」标记后存纯文本行（原文如 `（8 分）…`）；选择题题干去 `n．` 前缀（题库已无）；不改字、不补写、不删减 |
| 多选规则出处 | `exam.scoringNote` 引 **MD L33 原句**：「每小题全部选对的得4分,选对但不全的得2分,有选错的得0分。」 |

> **多选部分分规则（v43 新增，SPEC §3）**：用户所选集合 S（可空）——
> - S 为空 → **0 分**，判定 `未作答`；
> - S 与答案集合完全相等 → **4 分**，判定 `全对`；
> - S 是答案集合的非空真子集（`S ⊂ answer`）→ **2 分**，判定 `部分`（部分分，**不得给满分**）；
> - S 含任何非答案选项（`S ⊄ answer`）→ **0 分**，判定 `错误`。
>
> 规则常量走 JSON（如 `multiPartial: 2`），不得只写死在渲染函数里；verify 断言判分函数存在且规则取自常量。

**判分与回炉（SPEC §3）**：

- 单选：`user === answer` 得 4，否则 0。
- 非选择：整题自评，0—题分；输入超上限**夹到题分**，负值夹 0。
- 回炉清单：客观题（单选＋多选）中 `得分 < 题分` 的全部进入（单选错/未答；多选 0 分**或 2 分部分分**）；**非选择题不进回炉**。
- 复测通过判据：本次复测**得满分**（单选选对；多选全对＝4 分）。多选只选对一部分（2 分）**不算通过**，记一次未通过 attempt。
- 回炉记录 `review[q] = { reason:<错因码>, attempts:[{picked, score, passed}], passed:bool }`。
- 错因 6 类（与 v42 一致，`reason-select` 的 option value）：`reading` 审题/漏条件、`concept` 概念不清、`calc` 计算失误、`method` 方法不会、`careless` 粗心、`time` 时间不够（标签文字可自拟，value 必须是这 6 个）。
- `R2_RELEARN` 复测原定时间＝交卷后 24h 的本地日期（与 v42 同）。

## 2. 图清单（SPEC §5 唯一映射表；图源只读复制到包内 `assets/`）

图源目录：`数据收集/题库与真题/真题Markdown库-2026-12-20/images/HB-005/`，共 **272 个文件（16 png + 256 jpg）**；本包只复制下表 12 行所列 png（复制前后 sha256 必须一致）。下表字节与 sha256 前 16 位已经子智能体 D 于 2027-01-02 只读复核，与 SPEC §5 完全一致。

| 题 | 文件（`images/HB-005/` → `assets/`） | MD 行 | 字节 | sha256 前 16 | 说明 |
| ---: | --- | ---: | ---: | --- | --- |
| 4 | `doc-0004.png` | 63 | 22,050 | `dd66cc5b92588740` | v-t 图（三段：0→2t₀ 匀加速、2t₀→3t₀ 匀速、3t₀→4t₀ 匀减速） |
| 5 | `doc-0011.png` | 75 | 69,500 | `0380d6f36e77baa2` | 竖直圆环 + 弹簧 + 小球 |
| 7 | `doc-0032.png` | 97 | 15,565 | `87a55fed524713df` | 水平导轨 + 电阻 R + 正方形 abcd 磁场区 |
| 8 | `doc-0042.png` | 103 | 23,468 | `26c035661fb2540c` | 理想变压器（原线圈 + 多副线圈） |
| 9 | `doc-0047.png` | 115 | 100,130 | `de0d8764b3ccab2d` | 竖直圆环轨道内小球 |
| 10 | `doc-0051.png` | 127 | 48,609 | `d418171508dbded5` | 山沟竖直截面 + 圆弧 |
| 11 | `doc-0061.png`（合图：图(a) 电路图 + 图(b) 螺旋测微器） | 149 | 259,753 | `f31e1dac98a032d3` | Q11 第 1 个文件；`figures` 数组按序 |
| 11 | `doc-0073.png`（图(c) U–IL 图） | 161 | 530,275 | `fd3c719cf04bdfb5` | Q11 第 2 个文件；(a)(b)(c) 三标注图对应 2 文件 |
| 12 | `doc-0076.png` | 171 | 147,794 | `334586d19aeb6bf0` | 气垫/光电门装置图 |
| 13 | `doc-0089.png` | 219 | 200,807 | `5e1f3d38a2b841b2` | 波形图（y/cm −1~1，x/m 0~12） |
| 14 | `doc-0101.png` | 231 | 132,317 | `ec83a76f67f77ee1` | xOy 平面：电场 + 半圆磁场 + M/N 点 |
| 15 | `doc-0104.png` | 249 | 30,007 | `df70b56f6aafb2b6` | 两侧 30° 斜面 + 水平轨道 A/B，甲/乙 |

- **无图题：Q1、Q2、Q3、Q6**（`question.figures[]` 为空；verify 断言这 4 题无 figure）。
- 题库把插图改写为 **9 条**「（见图：…）」文字图注（Q4、Q7、Q11×3、Q12、Q13、Q14、Q15），页面原样渲染为 `<p class="fignote">…</p>`，**不改字、不删**；Q5/Q8/Q9/Q10 题干写「如图所示」但题库中无「（见图：…）」注，配图按 MD 行序映射补齐。
- **详解区 3 张图不取**：`doc-0131.png`（MD L353）、`doc-0228.png`（L539）、`doc-0247.png`（L573）属解答配图，本包不复制、不展示，仅在瑕疵清单登记。
- 卷头文件头图 `doc-0001.png`（208 B）不取。

> **⚠ 图计数口径冲突（D 只读复核发现，待主对话终判；本 README 不擅自改 SPEC）**：SPEC §2/§5 末行/§7 `counts.figureFiles=11` 与入口四格、静态断言写「11 图 / `figure.fig` 11 个 / `img.fig-img` 11 个」，但 SPEC §5 映射表实列 **12 个不同文件名**（Q11 占 2 行），12 个文件字节合计恰为 **1,580,275 B**（D 已用计算器复核：12 文件之和＝1,580,275；去掉 `doc-0104.png` 为 1,550,268），且 SPEC §8 步 3 要求 Q11 有 2 个 figure——按「一图一个 `<figure>`」则页面 figure 总数应为 **12**。疑为「11 个有图题（Q4/5/7/8/9/10/11/12/13/14/15）」与「11 个文件/11 个 figure」两种口径混用。**build 与 verify 的实际计数（`<<FIGURE_FILES_ACTUAL>>` / `<<FIGURE_REFS_ACTUAL>>`）、入口第四格文案与静态断言数，由主对话对照 SPEC 勘误统一后填入；在勘误前不得为凑「11」删图或改断言。**

## 3. 公式渲染（SPEC §6：构建期 KaTeX 静态渲染，运行时零依赖）

- KaTeX 源（只读、仓库内已 vendor）：`学业工作台/应用/vendor/katex/`，D 于 2027-01-02 只读核对：
  - `katex.min.js` **275,414 B**，sha256 `e6bfe5deebd4c7ccd272055bab63bd3ab2c73b907b6e6a22d352740a81381fd4`（UMD，`require()` 后取 `katex.renderToString`；js 内版本字面量 **0.16.11**）；
  - `katex.min.css` **23,335 B**，sha256 `717bc9ae7853b61f0f76455dddf0ecd4f527a783f42de2ac24684899c1c46258`；
  - `fonts/` 下 **20 个 `.woff2`，合计 259,792 B**（目录内无 woff/ttf；CSS 中 60 条 `url(fonts/…)` ＝20 字体×woff2/woff/ttf 三格式）；`LICENSE` 1,107 B，**MIT**（Copyright (c) 2013-2020 Khan Academy and other contributors）。
  - ⚠ SPEC §6 写「`fonts/*.woff2`（20 个，合计 480,xxx B）」，与现盘实测 259,792 B 不符（480,xxx 疑为含 woff/ttf 的旧版本或笔误；现盘 fonts 仅 woff2）。**以 build-report 实测字节与主对话复核为准。** 任务书「11→20 个字体」表述含义不明，本包按现盘 20 个 woff2 执行，待主线确认。
- `build.mjs` 用 `createRequire(import.meta.url)` 加载 `katex.min.js`，对 `stem` / `options[].text` / `answer` / `solution` 中每个 `$...$` 段调用 `katex.renderToString(tex,{throwOnError:false, output:'html', displayMode:false, strict:'ignore'})`，包裹 `<span class="tex">…</span>`；非公式文本照常 HTML 转义。**不得把 `$...$` 原样留在页面**（verify 断言页面可见文本中无裸 `$`、无裸 `\dfrac`/`\sqrt`）。
- CSS：把 `katex.min.css` 内联进 `<style>`，其中 `url(fonts/KaTeX_*.woff2)` 全部替换为 `data:font/woff2;base64,…`（只嵌 `.woff2`；`@font-face` 的 woff/ttf `src` 可删）。
- 产物 `index.html` 因此为 **MB 级体积（约 1 MB 量级，具体 `<<INDEX_BYTES>>` B 待主对话填）——允许，体积只作性能观察，不设字节上限**（桌面应用不设网站式字节硬上限，见工程口径）。
- 失败处理：`throwOnError:false` 会把解析失败渲染成红色错误串；build 必须 assert 渲染结果不含 `katex-error`，否则 FAIL 并打印题号与 tex 原文。

## 4. 数据模型字段表（`p209/exam-model/v1`；字段名以 B 稿 `scripts/build.mjs` 实际输出为准）

| 层 | 字段（建议/契约名） | 说明 |
| --- | --- | --- |
| 顶层 | `schema` | 固定 `p209/exam-model/v1` |
| 顶层 | `version` | `v43-wuli2026-exam-v1`（SPEC §7 常量 `VERSION`） |
| 顶层 | `builtAt` | 构建时间；**确定性要求下不得用 `Date.now()`**，固定口径以 B 稿为准（基准日 `BASE_DATE='2027-01-02'`） |
| `exam` | `id` | `HB-005-2026-wuli` |
| `exam` | `durationMinutes` / `durationMs` | `75` / `4500000` |
| `exam` | `durationNote` | MD L31 原句「本试卷满分100分,考试时间75分钟。」 |
| `exam` | `totalScore` / `objectiveScore` / `subjectiveScore` | `100` / `40` / `60` |
| `exam` | `objectiveCount` / `singleCount` / `multiCount` / `subjectiveCount` | `10` / `7` / `3` / `5`（以 B 稿键名为准） |
| `exam` | `answerKey` | `D,C,B,C,C,B,B \| AC,BD,AD` |
| `exam` | `scoringNote` | MD L33 多选规则原句（全对 4／选对不全 2／有错选 0） |
| `exam` | `multiPartial`（或等价常量） | `2`；多选部分分规则走 JSON 常量，verify 断言 |
| `exam` | `review` | `{rule:'R2_RELEARN', dueOffsetHours:24, storage:'localStorage-only', scope:'objective-only'}`；多选 2 分部分分也进回炉、复测须全对才通过 |
| `paper` | `id/subject/subjectName/year/region/sourceTitle/questionCount/durationNote` | `HB-005` / `WL` / `物理` / `2026` / `湖北` / `2026年湖北高考（新高考 I 卷）` / `15` / L31 原句 |
| `questions[]` | `question` / `n` | 题号 1..15 |
| `questions[]` | `kind`（归一后） | `single-choice`（Q1—7）、`multi-choice`（Q8—10）、`subjective`（Q11—15）；**题库原始 `kind`：Q1—7 与 Q8—10 均为 `choice`？——实测 Q8—10 为 `"multi"`，见 §7 疑点 3，build 须归一** |
| `questions[]` | `rawKind` / `type` | 保留题库原值（`choice`/`multi`/`subjective`）与 `单选题`/`多选题`/`实验题`/`计算题` |
| `questions[]` | `answerKind` | 与归一 kind 对应（`single-choice`/`multi-choice`/`reference-answer` 等，以 B 稿为准） |
| `questions[]` | `score` / `scoreText` | 数值分（4/8/9/16/18）＋题库原带「分」字符串（如 `"4 分"`） |
| `questions[]` | `knowledge` / `page` | 题库原字段 |
| `questions[]` | `stem` | 去题号前缀/去非选择「（N 分）」前缀后的题干纯文本行（公式为渲染前 `$...$` 源，或按 B 稿存渲染后 HTML，二选一须与 verify 一致） |
| `questions[]` | `options[]` | `{key, text}`，A—D 齐备非空（非选择题为 `[]`） |
| `questions[]` | `answer` / `solution` | 题库原字段（含 `$...$`）；15/15 非空 |
| `questions[]` | `figures[]` | 图引用数组：`{file, src:'assets/<file>', alt, cap, mdLine, bytes, sha256}`（字段名以 B 稿为准）；全卷合计 12 条引用（文件数口径见 §2 冲突注）；Q1/2/3/6 为 `[]` |
| `questions[]` | `fignotes[]`（或保留在 stem 块内） | 9 条「（见图：…）」原文，渲染为 `p.fignote` |
| `source` | `bankPath/bankBytes/bankSha256` | 题库 pin：41,033 B / `53ef3eb00ce2727644d21c9751a73bee563d34bbc886af7af5b0d0d1b5ad0903` |
| `source` | `mdPath/mdBytes/mdSha256` | MD pin：34,517 B / `1d594311748dda8c2db402f5f52cf494d50a4d662dee6aa5d1031fe118a7889b`（对照＋图源，不参与数据生成） |
| `source` | `katex{path,bytes,sha256}` | `katex.min.js` 275,414 B / `e6bfe5de…81381fd4`；`katex.min.css` 23,335 B / `717bc9ae…9c1c46258`；20 woff2 合计 259,792 B（单文件 sha 以 build-report 为准） |
| `source` | `quality` / `sourceFile` | `真题原卷解析版`；题库 `sourceFile` 原值 |

`reports/build-report.json` 顶层字段（SPEC §7）：`{ok, tool, version, builtAt, inputs:{bank,md,katex}, outputs:{model,html,assets:{count,files[]}}, counts:{questions:15,single:7,multi:3,freeResponse:5,scoreTotal:100,objectiveScore:40,subjectiveScore:60,durationMinutes:75,figures:12,figureFiles:11}, answerKey, assertions:[...], assumptions:[...]}`。
> 注：`counts.figureFiles=11` 为 SPEC 原文契约值；与 §2 表 12 个文件名的冲突见 §2 注，集成时以主线勘误为准，**不得在文档里把两个数强行改成同一个而不留痕**。

## 5. 交付物与验收命令

集成后包根：`回执/P-209/隔离试跑/v43-物理2026限时模考闭环/`（草案阶段各件在 `subagents/v43-构建草案/`、`subagents/v43-验收草案/`，由主对话合并）。

| 文件 | 字节 | sha256 | 说明 |
| --- | ---: | --- | --- |
| `index.html` | `<<INDEX_BYTES>>`（待主对话集成后填；MB 级） | `<<INDEX_SHA>>` | 离线单文件；CSS/JS/KaTeX/字体全部内联；15 作答卡＋15 结果卡＋15 导航；单选 radio 28、多选 checkbox 12、5 textarea、5 self-score、10 reason-select；`figure.fig`/`img.fig-img` 计数 `<<FIGURE_DOM_ACTUAL>>`（SPEC 写 11，见 §2 冲突注）；无外链、无 fetch/XHR |
| `data/exam-model-v1.json` | `<<MODEL_BYTES>>` | `<<MODEL_SHA>>` | `p209/exam-model/v1` · `v43-wuli2026-exam-v1`；页面内嵌同源副本（`#exam-data`） |
| `scripts/build.mjs` | `<<BUILD_MJS_BYTES>>` | `<<BUILD_MJS_SHA>>` | 双 pin＋KaTeX pin 校验、守恒 assert、MD 行序图映射、KaTeX 静态渲染与字体 base64、复制 11/12 图、生成 model/html/build-report；无 `Date.now()`/随机，确定性可复跑；成功打印 `P209_V43_WULI_EXAM_BUILD OK` |
| `scripts/verify.mjs` | `<<VERIFY_MJS_BYTES>>` | `<<VERIFY_MJS_SHA>>` | 静态断言（SPEC 建议 70—100 条，总数 ≥90）＋Edge CDP 无头 1280×980 `file://` 运行态 8 步＋5 截图；内部重跑 build 两次比哈希；写 `reports/verify-report.json`；全过打印 `P209_V43_WULI_EXAM_VERIFY PASS n/n` 退出 0，失败写 FAIL 报告并退出 1 |
| `reports/build-report.json` | `<<BUILD_REPORT_BYTES>>` | `<<BUILD_REPORT_SHA>>` | 输入/输出哈希、counts、assertions、assumptions |
| `reports/verify-report.json` | `<<VERIFY_REPORT_BYTES>>` | `<<VERIFY_REPORT_SHA>>` | `assertions/assertionsPassed/items`、8 步 `steps[]`、5 张截图、static/runtime 明细；`items` 必须等于 `assertions`（「全部断言通过」条在写报告前计入） |
| `README.md` | `<<README_BYTES>>` | `<<README_SHA>>` | 本文件（集成版） |
| `reports/edge-*.png`（5 张） | `<<SCREENSHOT_BYTES>>` | `<<SCREENSHOT_SHA>>` | `edge-entry.png` / `edge-exam-q1.png` / `edge-exam-q4.png` / `edge-result.png` / `edge-retest-pass.png`；`.gitignore` 忽略 `*.png`，只留磁盘 |

验收命令（PowerShell 7；路径以集成后包根为准）：

```powershell
node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v43-物理2026限时模考闭环\scripts\build.mjs"
node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v43-物理2026限时模考闭环\scripts\verify.mjs"
```

期望输出末行（**n 与实跑哈希待主对话填，本草案未执行、不编造**）：

```
P209_V43_WULI_EXAM_BUILD OK
P209_V43_WULI_EXAM_VERIFY PASS <<N>>/<<N>>
```

- 断言总数 SPEC §8 要求 **≥ 90**（建议 100—120；静态建议 70—100）；`n` 以 `reports/verify-report.json` 的 `assertions/assertionsPassed/items` 为准。
- 运行态：Edge 无头 1280×980、`file://`，8 步（`entry-loaded` / `exam-started` / `answered-and-navigated` / `refresh-restore` / `submitted-result` / `retest-flow` / `refresh-result-restore` / `restart-cleared`）＋5 图；0 page error / 0 console error（版本号 `<<EDGE_VERSION>>` 待填）。
- 验收判据（验证 ≠ 确认）：断言全绿只是**验证**；**确认**＝用户能在页面走完「打开 → 点开始 → 做 1 题 → 交卷 → 看自评/回炉 → 刷新 → 第二天再看变化」五步，且周报四数（到期复习完成率/回炉 3 天复错率/建议更换率/容量超支率）有数。本包只写本机 localStorage（键 `p209-v43-wuli2026-exam-v1`），不写 P-204、不写正式产品。

## 6. 闭环行为（v43，SPEC §3—§4）

- **入口**：`#view-entry`；四格统计 15 题 / 100 分 / 75:00 / `<<11 图（SPEC 口径，计数待裁）>>`；`#btn-start`；`#exam-data` 内嵌 model 副本；入口声明必须含：`9 单选 + 3 多选 + 5 非选择`（⚠ 此为 SPEC §7 原文，但与 §2/MD L33 的「7 单选 + 3 多选」矛盾，见 §7 疑点 2；集成文案以主线勘误为准）、`100 分 / 75 分钟`、`单选 4 分自动判分；多选全对 4 分、选对不全 2 分、错选 0 分（自动判分）`、`非选择题整题自评 0—题分`、`只写本地，不写 P-204`、`不等同官方掌握结论`、`错题可重做原题并提交复测，非选择题不进复测`。
- **作答**：一次一题、15 个题号导航、上一题/下一题；单选 radio（`name=q{n}`，4 个/题）、多选 checkbox（`class=multi-input`，4 个/题）即点即存；非选择 5 个 `textarea.ans-text`（简答/计算 5 行）；题干图 `figure.fig > img.fig-img[src^="assets/"] + figcaption` 一图一 figure，图注块 `p.fignote` 原样；刷新不重置 deadline（`deadlineAt` 持久化）。
- **交卷**：`#submit-modal` 文本含「客观题未答 N 题；主观题未填 M 题」；先取消留在 exam，再确认进 result。
- **结果**：`#res-objective`（`26/40` 形）、`#res-subjective`、`#res-total`（`26/100` 形）、`#res-correct` 文本含对/错/未答/部分四项计数（多选另计全对/部分/错）、`#res-status`、`#res-review-line`（`待回炉 N · 已通过 M`）；非选择 `input.self-score[type=number][min=0][max=题分]`，超限夹取；客观错题/未答题显示 `select.reason-select`（6 个 value）与 `div.reason-box`。
- **回炉复测**：`#retest-modal` 标题「回炉复测 · Q{n}（{单选|多选} {题分} 分）」，副标题含原定复测日；`#retest-question` 克隆原题卡 `.stem` 容器（**含 `figure.fig` 与图片 `src` 及公式 HTML**）＋`.options`，radio/checkbox 改名 `retest-q{n}`（id 前缀 `retest-q{n}-`）；未选提示且 attempts 不增；提交追加 `{picked,score,passed}`；多选部分分（2）记未通过；全对才 `passed=true`、`#retest-submit` 禁用/文案「已通过」；`#retest-close` 后克隆子节点归 0；`#review-panel/#review-summary/#review-list` 显示 `.review-item`、`.review-done-btn`、`.review-fail`、`.review-wait`；刷新保持。
- **重做**：`#restart-modal` 确认后回 entry，进度 `0/15`、无选中、文字框空、计时 `75:00`、localStorage 键清除（或值空）。
- **持久化**：单键 `p209-v43-wuli2026-exam-v1`，结构 `{view, deadlineAt, answers:{n:K|"AC"|文本}, selfScores:{n:num}, reasons:{n:code}, review:{n:{...}}, submittedAt}`（字段名以 B 稿为准，verify 只断言可恢复行为，不绑死字段名）。
- **旧样口径不得残留**（SPEC §7）：页面可见文本不得含 `2026 湖北生物` / `v41-` / `HB-006` / `HB-002` / `v42-` / `150 分钟` / `C,D,A,D,C,A,D,D,B` / `文语文`。
- **标题页脚**：标题含「2026 湖北物理 · 限时模考（v43 · 隔离样板）」；页脚注明 v43 / 第77棒 / 隔离样板（不写「正式」）。

## 7. 限制与已知瑕疵

### 7.1 SPEC §10 已知瑕疵（七条，原样登记，只登记不修）

1. 题库 `verification.originalSha256 = f507f08c…` ≠ 源文 MD 的 `1d594311…`：verification 校核块是对**另一个 HTML 源**做的；`sourceRefs` 三条外部 URL 本棒未联网复核（不联网纪律）。
2. 题库**无题图字段**，题干写「如图所示」但无图 → 本包用 MD 行序把 11 张 png 映射到 10 题（SPEC §5；文件/引用计数冲突见 §2 注）；Q5/Q8/Q9/Q10 的题干在题库里没有「（见图：…）」注。
3. 题库把插图改写为「（见图：…）」文字图注（9 条），本包原样展示为 `p.fignote`，不删不改。
4. 详解区 3 张 png（`doc-0131` / `doc-0228` / `doc-0247`）本包不取。
5. `score` 为带「分」字字符串（`"4 分"` 等）；非选择题题干自带「（N 分）」前缀（本包去前缀）。
6. 多选部分分规则不在题库里（只在 MD L33 原文），`exam.scoringNote` 引原文。
7. Q11 三个标注图（a)(b)(c) 对应 2 个文件（`doc-0061` 为 (a)+(b) 合图，`doc-0073` 为 (c)）。

### 7.2 子智能体 D 只读复核新增疑点（2027-01-02；非 SPEC §10 原文，待 A 稿四核与主对话终判）

- **疑 1（图计数，高优先，影响 verify 断言数）**：见 §2 冲突注——SPEC 文字「11 文件/11 figure/四格 11 图」与映射表 12 个不同文件、1,580,275 B 字节和、Q11 双 figure 要求不一致；实际 `assets/` 复制文件数、`figures[]` 引用总数、DOM `figure.fig` 数须以 build 实跑为准并回改 SPEC/断言，不得目测凑数。
- **疑 2（入口声明单选数）**：SPEC §7 要求声明含「`9 单选 + 3 多选 + 5 非选择`」，与 §2 守恒（7 单选）及 MD L33「第1~7题只有一项符合题目要求,第8~10题有多项符合」矛盾；建议文案改为「7 单选 + 3 多选 + 5 非选择」，待主线裁定（verify 步 1 只断言「选对不全 2 分」「不写 P-204」「非选择题不进复测」，未断言「9 单选」串，故不阻断运行态，但页面文案不得自相矛盾）。
- **疑 3（题库多选 kind 实际值）**：题库 15 题实测 `kind` 分布为 `choice/单选题`×7、**`multi/多选题`×3**、`subjective/计算题`×3、`subjective/实验题`×2；SPEC §2 写「Q8—Q10 `choice`(type 多选题)」、§3 判分口径写 `kind='multi-choice'`。build 须把原始 `multi` 归一为判分用 `multi-choice`（建议保留 `rawKind:'multi'`），verify 不得按 `kind==='choice'` 过滤多选题，否则多选 3 题漏判。
- **疑 4（KaTeX 字体字节）**：见 §3——现盘 20 个 woff2 合计 259,792 B，与 SPEC「480,xxx B」不符；`katex.min.js`/`katex.min.css` 字节与 SPEC 一致。
- **疑 5（verification 校核块内容已读）**：题库 `verification`（schema `p209-physics-answer-verification/v1`，date 2026-12-31，method `self-solve + official answer sheet cross-check`）含 **8 条 corrections**（n=1 题干校正；n=7 补题；n=8 `C→AC`；n=9 `CD→BD`；n=11 答案修正＋结构归一；n=12 结构归一；n=14 等价归一；n=15 答案修正），与本包答案序列 `AC/BD/AD` 中 Q8/Q9 一致；该块是对另一 HTML 源的校核，**本包只读不改题库**，corrections 仅作双源对账线索，逐题四核以 `subagents/v43-物理四核/四核表.md`（A 稿）为准。
- **疑 6（轮次编号重号，流程项）**：缺口账文件中「第四十九轮」已被 2027-01-01 并行窗「互通 v4.1 遗留收口」占用；本棒缺口账片段按派单要求仍以「第四十九轮」起草，主线追加前请裁定改号（建议第五十轮），详见 `HANDOFF.md`。

## 8. 五项原则对账（SPEC §9 要求 5 行表）

| 原则 | 本包对应 |
| --- | --- |
| 实用性 | 75 分钟真实整卷：10 选择 40 分自动判分（含多选 4/2/0 部分分）、5 道非选择 60 分整题自评；11 题配图随题可读、公式构建期渲染；客观错题/部分分题可回炉复测，直接服务限时模考闭环 |
| 体系化 | 单一数据源（题库 JSON＋MD 对照 pin＋vendor KaTeX pin）→ `p209/exam-model/v1` → 离线页面 → 静态/运行态断言 → 报告/截图，一条命令链；沿用 `R2_RELEARN`、错因 6 类、localStorage 单键与 v42 状态机；隔离边界清晰，源瑕疵与 SPEC 疑点只登记 |
| 模块化 | build / verify / data / reports / assets / README 各一责；单选、多选、图、公式、自评、回炉弹层独立渲染；KaTeX 仅构建期引用、产物零外链；verify 独立复跑并两次重跑 build 比哈希 |
| 一体化 | 与 v40—v42 同一 schema、同一视觉基底、同一状态机与 CDP 驱动；第四学科只做「换数据源＋换判分（多选部分分）＋加图＋加公式渲染」差异改造，不另造第二套外壳 |
| 工程化 | 验收行 `P209_V43_WULI_EXAM_VERIFY PASS n/n`（n 待实跑填，SPEC 要求 ≥90）；两次 build 三哈希一致；Edge 真运行态 8 步＋5 截图；失败非零退出写 FAIL 报告；图/分值/答案/时长全部可复算，未跑结果一律占位不编造 |

## 9. r42 → v43 复用差异

**复用 v42 整卷闭环外壳（CSS 主题 / 状态机 / localStorage / 计时 / 交卷与重做弹层 / 回炉复测弹层克隆 / 错因 6 类 / R2_RELEARN 24h / 自评夹取 / CDP 驱动 / 报告结构）**，并参照 v41 生物 `assets/` 相对引用 8 图的题干配图先例。

本包新写/改造：

1. **多选判分**：checkbox 作答、集合比较、`全对 4 / 部分 2 / 错误 0 / 未答 0` 四态；2 分部分分进回炉且复测不算通过；结果页四项计数（对/错/未答/部分）与多选全对/部分/错明细。
2. **题干配图**：MD 行序 → `assets/` 复制映射（SPEC §5）、`figure.fig`/`img.fig-img`/`figcaption`/`p.fignote` 渲染、图片 sha 校验、复测克隆保留 figure 与相对 `src`、无图题（Q1/2/3/6）断言为空。
3. **公式渲染**：构建期 KaTeX 0.16.11 静态渲染 `$...$`、`katex.min.css` 内联、20 个 woff2 base64 内联（产物 MB 级，仅性能观察）、`katex-error` 构建断言、页面无裸公式残留。
4. **数据换源与守恒**：15 题/100 分/75 分钟；分值序列 `4×10,8,9,9,16,18`；单选 `D,C,B,C,C,B,B`、多选 `AC,BD,AD`；非选择去「（N 分）」前缀；存储键/版本/标题/旧口径黑名单全部更换（不得残留 v42 语文、v41 生物、HB-002/HB-006、150 分钟、语文答案串等）。
5. **入口声明**：多选规则与「非选择题不进复测」等本卷口径；四格统计改为 15/100/75:00/图数（图数口径待裁）。

无外部开源代码引入到产物运行时：页面纯原生 HTML/CSS/JS；**唯一第三方组件是仓库已 vendor 的 KaTeX（MIT，`学业工作台/应用/vendor/katex`），仅在构建期 `require()` 并把 CSS/字体内联进单文件，运行时无外链、无网络请求**；CDP 驱动仍只用 Node 22 全局 WebSocket 直连本机 Edge。

## 10. 常见坑

1. **多选 kind 不是 `choice`**：题库实测为 `"multi"`，判分归一为 `multi-choice`；按 `kind==='choice'` 过滤会漏掉 Q8—Q10。
2. **部分分不是满分、也不是通过**：Q8 只选 A 得 2 分（`部分`），进回炉；复测只选对一部分仍记未通过，必须全对（Q8 正确集合 `AC`）才 `passed=true`。
3. **图没有题图字段**：不能从题库 JSON 找图；按 SPEC §5 的 MD 行序映射复制；9 条「（见图：…）」是文字图注（`p.fignote`），不要当图片链接解析，也不要删改原文。
4. **Q11 是 2 文件 3 标注图**：`doc-0061.png` 为 (a) 电路图＋(b) 螺旋测微器合图，`doc-0073.png` 为 (c) U–IL 图；`figures[]` 按此顺序两条，不要按 3 个文件找。
5. **详解图不取**：`doc-0131/doc-0228/doc-0247` 与卷头 `doc-0001` 不复制；`assets/` 只允许 §5 清单文件，verify 可断言 assets 文件集合与清单一致（防多拷）。
6. **公式必须在构建期清干净**：页面不得残留裸 `$`、`\dfrac`、`\sqrt`；KaTeX 解析失败默认不抛错（`throwOnError:false`），必须显式 assert 无 `katex-error` 并打印题号/tex。
7. **字体只内联 woff2**：CSS 里 60 条 url 含 woff/ttf，按 SPEC 只把 20 个 woff2 转 base64，删除 woff/ttf `src`；不要把字体留在外部相对路径（离线单文件要求）。
8. **分值是字符串、题干有前缀**：`score="4 分"` 需取数值；非选择题干开头「（8 分）」等要去掉后再与页面「第 n 题」并列；自评 max 用数值题分。
9. **确定性**：禁止 `Date.now()`/随机数；`builtAt` 用固定口径；verify 会重跑两次 build，`data`/`index.html`/`build-report.json` 三者 sha256 必须逐字节一致（`checkedAt`/`durationMs` 等运行态字段只允许出现在 verify-report，不进 build-report）。
10. **旧口径黑名单**：语文/生物旧样特有串（`2026 湖北生物`、`v41-`、`HB-006`、`HB-002`、`v42-`、`150 分钟`、`C,D,A,D,C,A,D,D,B`、`文语文`）不得出现在可见文本；注意不要按单个常用词（如「生物」）误判，应按特有串判。
11. **运行态只读**：不得在 Edge 里读被测页面的内部 JS 变量；只断言 DOM 文本/属性、`localStorage`、`document.title`；截图写 `reports/edge-*.png`。
12. **图计数 SPEC 自相矛盾时不要硬凑**：11 文件/12 引用/11 figure 与 12 行映射表/12 文件字节和/ Q11 双 figure 冲突（§2 注），先由主对话裁定并同步 SPEC、build counts、verify 断言与入口四格，再跑验收；文档侧已全部留痕。

## 11. 状态块

| 字段 | 内容 |
| --- | --- |
| 已用编号 | P-209 第77棒（v43 物理 2026 HB-005 限时模考与回炉复测闭环，隔离样板）；不新增知识点编号；模型 `p209/exam-model/v1` · `v43-wuli2026-exam-v1`；localStorage 键 `p209-v43-wuli2026-exam-v1` |
| 已定粒度 | 1 套整卷（15 题 / 100 分 / 75 分钟）；7 单选×4＋3 多选×4＝40 分自动判分（多选全对 4/选对不全 2/错选 0）＋5 非选择 60 分（8/9/9/16/18）整题自评；错因 6 类；回炉＝客观得分<题分（含多选 2 分部分分），复测须满分；状态键 1 个；断言总数 `<<N>>`（SPEC 要求 ≥90，待实跑填）；图引用 12 条（文件数 11/12 口径待裁） |
| 已用词表 | 第四学科整卷、exam-model-v1、75 分钟 deadline、多选部分分（全对4/部分2/错选0）、集合包含判定、部分分不算通过、整题自评（逐题分值、无均分假设、超限夹取）、错因归档、R2_RELEARN 24h、回炉复测、复测 attempts/passed、题干配图与 MD 行序映射、`（见图：…）`文字图注、figure/fignote、KaTeX 构建期静态渲染、woff2 base64 内联、MB 级体积仅性能观察、本地隔离记录、localStorage 刷新恢复、隔离样板、不升正式 |
| 已定边界 | 在内：`subagents/v43-文档草案/` 本草案目录（5 个文件）；只读核对题库/MD/图源/vendor KaTeX；在外：v43 包目录集成件（主对话写）、A/B/C 子智能体目录、v40—v42 与并行窗产物、题库 JSON 与源 MD/原图只读、正式三源、正式 schema/样例位、`应用/`（KaTeX vendor 只读）、`content/`、法、总表、P-200/P-201/P-203/P-204、部署打包、git 提交、D1—D5 代裁 |
| 对齐声明 | 用户 2027-01-02 第77棒派单（v43 物理 HB-005 隔离样板）；以 `SPEC.md` §1—§10 为唯一契约，数字与 SPEC §2/§5 对齐；题库/MD/图源/KaTeX 均只读，未自造题、未编造解析与分值；未实跑的 build/verify 结果、字节、sha、n 与截图一律 `<<占位>>` 待主对话填，未编造验收通过；发现 SPEC 图计数、入口「9 单选」、多选 kind、字体字节 4 处口径疑点已登记待裁，未擅改 SPEC 与任何输入文件；未 git、未联网、未部署打包 |
