# P-209 · v42 语文 2026 限时模考与回炉复测闭环（隔离样板）

> 状态：隔离样板，**未升正式、未接正式链路、未部署、未打包**。唯一验收＝真实考试闭环：真实题源 → 限时作答 → 判分/自评 → 错因归档 → 回炉/次日变化。
> 第76棒（2027-01-01）。前两棒：v40 化学 2024 回炉复测闭环、v41 生物 2026 限时模考闭环（第一/第二学科）；本包是**第三学科（语文 2026 湖北卷 HB-002）整卷限时模考 + 回炉复测闭环**隔离样板。

---

## 0. Q10 口径对齐候选（2027-01-02 用户裁定；本目录为隔离候选，非 v42 正式化）

> 裁定原文要点：v42 语文 Q10 统一以正式 `prototype/v2-split` 的 **multi-exact** 为准——答案 **B、E、H 集合全等自动判分**；语文客观 **10 题 30 分**、非选择 **12 题 120 分**。v42 隔离样板若未对齐，**不作为正式化依据，仅候选对齐**；进入正式化评审时改齐题库/内容源（源瑕疵 D2）并走 v29 整卷 pack 口径。
>
> 本目录是 v42 原目录的**完整复制候选**，所有改动只在本目录内；正式 v42、正式 v2-split、题库 JSON、HB-002 MD 均未修改（构建仍校验双 pin）。

### 0.1 前后差异（构建层归一化，不改只读题库）

| 项 | v42 原样（复制留痕） | 本候选（对齐 v2-split） |
| --- | --- | --- |
| Q10 题型 | `kind=subjective` / `type=简答题` / `options=null`，答案文本 `"B E H"`，A—H 标号内嵌题干（源瑕疵 **D2**） | 构建层覆盖为 `kind=duanju`、`scoringMode=multi-exact`、`answer="B、E、H（三处）"`、`acceptedLetters=["B","E","H"]`、8 个 A—H 位置标号 checkbox（题干内 A—H 即断句位置标记；候选仅作作答控件，选项说明为占位文案，**不冒充原文选项文本**；正式化时按 v29 pack 的 A—H options 文本替换），3 分 |
| Q10 判分 | 无自动判分，进入 13 题整题自评（3 分） | 集合全等自动判分：规范化（大写/仅留 A-Z/去重/排序）后与 `BEH` 全等得 3 分；少选 `BE`、错选 `BEG`、重复 `BEHH`（去重后 BEH）等按正式口径；空答 `blank` 0 分，无部分分 |
| 客观题 | 9 单选 ×3 = **27 分**（Q1/2/3/6/7/11/12/15/19） | **10 题 30 分**＝9 单选 27 + Q10 断句多选 3 |
| 非选择 | 13 题 **123 分**（含 Q10 3 分） | **12 题 120 分**（Q10 移出；Q4 4/Q5 6/Q8 6/Q9 8/Q13 8/Q14 3/Q16 6/Q17 6/Q18 4/Q20 4/Q21 5/Q22 60） |
| 页面控件 | 36 radio + 13 文字框 + 13 自评框 | 36 radio + **8 checkbox（Q10）** + **12 文字框/12 自评框**；结果区 Q10 显示判定且无自评框；客观统计“对 8 · 错 1 · 未答 1”（全对路径） |
| 存储/版本键 | `v42-yuwen2026-exam-v1` / `p209-v42-yuwen2026-exam-v1` | `v42-yuwen2026-exam-v1-q10align-candidate` / `p209-v42-yuwen2026-exam-v1-q10align-candidate`（避免与原样板 localStorage 串写） |
| 原始分值序列 | 22 题源标分 `[3,3,3,4,6,3,3,6,8,3,3,3,8,3,3,6,6,4,3,4,5,60]` | **保留不动**，build-report 以 `rawBankObjectiveScore=27 / rawBankSubjectiveScore=123` 留痕；候选口径另列 30/120 |

### 0.2 改动文件（均为候选目录内一等源码/构建链，非生成物手改）

- `scripts/build.mjs`：新增 `Q10_ALIGNMENT` provenance（裁定日期、正式判分器相对路径与 sha256、D2 来源）；Q10 归一化函数（选项还原 + multi-exact 字段覆盖）；分值/计数重算；渲染层新增多选 checkbox、`gradeObjective`/`normLetters` 浏览器端同口径实现并挂 `window.__v42Exam`；结果文案、入口/页脚、版本键、build-report `q10Alignment` 与 raw/candidate 双计数。
- `scripts/verify.mjs`：旧 27/123/13 题/11/22 等断言更新为 30/120/12 题/12/22；新增 Q10 静态结构、运行态勾选、判分钩子、刷新恢复、交卷/结果/自评钳分/总分（24/30、0/120、24/150；自评 70 后 94/150）等断言；接入 parity 脚本与双 pin 校验。
- `scripts/parity-v2-split.mjs`（新增）：**直接 import 正式 `prototype/v2-split/源码/应试/判分.mjs` 的 `gradeOne`/`gradeAll`**，对 Q10 跑 8 个用例（BEH/HBE/“B E H”/小写带空格/BE/BEG/BEHH/空），并以 v42 候选模型跑 `gradeAll` 总量 parity（objectiveCount=10、objectiveMax=30、subjectiveMax=120、全对 autoScore=30/correctCount=10），写 `reports/v2-split-parity.json`。
- 重新生成（由 build 产出，非手改）：`data/exam-model-v1.json`、`index.html`、`reports/build-report.json`、`reports/verify-report.json`、5 张 `reports/edge-*.png`。
- `验收输出.log`、`build输出.log`：2027-01-02 真实运行留痕。

### 0.3 门禁真实结果（node v22.23.2 + Edge headless 内置 CDP）

- `node scripts/build.mjs`：`P209_V42_YUWEN_EXAM_BUILD OK`，counts `{questions:22, singleChoice:9, multiExact:1, objectiveAuto:10, freeResponse:12, totalScore:150, objectiveScore:30, subjectiveScore:120, rawBankObjectiveScore:27, rawBankSubjectiveScore:123, multiAnswerKey:"BEH"}`。
- `node scripts/parity-v2-split.mjs`：`P209_V42_Q10_PARITY PASS formal=v2-split/判分.mjs totals={"objectiveCount":10,"objectiveMax":30,"subjectiveMax":120,"autoScoreAllCorrect":30,"correctCount":10} q10Cases=8/8`；`reports/v2-split-parity.json` `result=PASS`（正式判分器 sha256 `ee2e7c5ad6fbebc626f932425cd86bd120891f80920ce188f36e3b5cbddd90ab`）。
- `node scripts/verify.mjs`：`P209_V42_YUWEN_EXAM_VERIFY PASS`，**assertions 108 / runtimeSteps 8 / screenshots 5 / 8453ms**；两次 build 哈希一致（确定性）；题库 JSON 与 HB-002 MD 双 pin 未变；运行期 0 pageerror、0 console error。
- 截图：`reports/edge-exam-q10.png`（Q10 断句多选卡，进度 12/22）、`reports/edge-result.png`（24/30、0/120、24/150、对 8·错 1·未答 1）。

### 0.4 边界与正式化待办

- 本候选**仅候选对齐**：v42 原版仍不作为正式化依据；正式化评审须先修只读题库 D2（Q10 `kind=duanju`/`scoringMode=multi-exact`/`acceptedLetters`/A—H options，答案去空格），并同步 `v29-语文22题整卷/data/chinese-exam-pack.json` 与 v2-split 语文 pack、`验收-应试模块.mjs` 断言基线（正式侧已为 30/120 与 BEH 集合判分，见报告引用行号）。
- D1、D3—D23 等源文瑕疵只登记不改源（见 `回执/P-209/subagents/信号层-v42口径/报告.md` 附表），交内容审定，不阻塞本候选。

---

## 1. 数据源（只读，未改动）

| 输入 | 字节 | sha256 | 角色 |
| --- | ---: | --- | --- |
| `学业工作台/content/quiz/banks/gk2026-hb-YW.json`（题库 `quiz-bank/v1`，2026 湖北新高考 I 卷语文，22 题，`quality=真题原卷解析版`，`sourceFile=2026高考湖北新高考I卷-语文-打印版.html`） | 131,043 | `d6698b3402a06a240904d13689564c65d74ad8617a078245e6ebd7a1179e8e65` | 构建主输入 |
| `数据收集/题库与真题/真题Markdown库-2026-12-20/papers/HB/HB-002_2026年全国1卷语文高考真题含详解.md`（详解合卷） | 57,810 | `d739064f76107684410e2b5840503279131dd4a90336f2019e5eac9846a42442` | 对照 pin（只读，不参与生成） |

题库 22 题：单选 9（Q1/Q2/Q3/Q6/Q7/Q11/Q12/Q15/Q19，各 3 分 = 27 分）+ 简答 11 + 默写 1（Q17，6 分）+ 作文 1（Q22，60 分）；非选择题 13 题共 123 分；合计 150 分，150 分钟。
5 份阅读材料（同组共用、一份只存一次）：m1 Q1—Q5（1,956 字）· m2 Q6—Q9（2,377 字）· m3 Q10—Q14（801 字）· m4 Q15—Q17（94 字）· m5 Q18—Q21（768 字）；Q22 作文材料即题干。
7 个板块（按 `knowledge` 前缀归并）：信息类文本阅读 · 文学类文本阅读 · 文言文阅读 · 古代诗歌阅读 · 名篇名句默写 · 语言文字运用 · 写作。
单选答案序列：`C,D,A,D,C,A,D,D,B`（每题与解析【答案】一致）。

## 2. 交付物

| 文件 | 说明 |
| --- | --- |
| `index.html` | 离线单文件页面；CSS/JS 内联；无外链、无 fetch/XHR；22 张作答卡 + 22 张结果卡 + 22 个题号导航；21 处阅读材料折叠块；36 个 radio（9 题×4）；13 个文字作答框；13 个自评输入；9 个错因选择；回炉复测弹层 |
| `data/exam-model-v1.json` | `p209/exam-model/v1` · `v42-yuwen2026-exam-v1` · `builtAt=2027-01-01`；`exam`/`paper`/`sections`/`passages`/`questions`/`source`；页面内嵌同源副本 |
| `scripts/build.mjs` | 校验题库 JSON 与 HB-002 MD pin → 解析题库 → 生成 model（答案、解析、分值、材料分组、分区）→ 渲染 index.html → 写 build-report；无时间戳，确定性可复跑 |
| `scripts/verify.mjs` | 静态断言 + Edge CDP 运行态断言（无头 1280×980 file://）；内部重跑 build 两次比哈希；写 verify-report 与 5 张截图；失败非零退出写 FAIL 报告 |
| `reports/build-report.json` | `PASS`；输入/输出哈希、counts、假设、features |
| `reports/verify-report.json` | 断言明细（含 observed）、8 步流程、5 张截图 |
| `reports/edge-*.png` | entry / exam-q1 / exam-q10 / result / retest-pass 五张（不入 Git，`.gitignore` 忽略 `*.png`） |
| `README.md` | 本文件 |

## 3. 数据模型（`p209/exam-model/v1`）

- `exam`：`id=HB-002-2026-yuwen`、`durationMinutes=150`、`durationMs=9000000`、`totalScore=150`、`objectiveScore=27`、`subjectiveScore=123`、`objectiveCount=9`、`subjectiveCount=13`、`answerKey`、`review{rule:R2_RELEARN,dueOffsetHours:24,storage:localStorage-only,scope:single-choice-only}`、`scoreNote`。
- `paper`：`id=HB-002`、`subject=语文`、`year=2026`、`region=湖北`、`sourceTitle`、`questionCount=22`、`passageCount=5`、`sectionCount=7`、`durationNote`。
- `sections[]`：`{id,title,questionIds}`，题号 1—22 不重不漏。
- `passages[]`：`{id,questionIds,chars,blocks[]}`，材料只存一份、挂多题；`question.passageId` 指向所属材料，Q22 为 `null`。
- `questions[]`：`{question,kind,type,answerKind,score,knowledge,page,stemBlocks[],options|null,answerBlocks[],analysisBlocks[],passageId,sectionId,subQuestions:[]}`；`choice → single-choice`，`subjective/fill → reference-answer`；`fill` 题 `type=默写题`；题干去掉源文题号前缀（`4. ` 等）。
- `source`：`bankPath/bankBytes/bankSha256 + mdPath/mdBytes/mdSha256 + quality + sourceFile`。

## 4. 闭环行为（v42）

- 入口页：22 题 / 150 分 / 150:00 / 5 份材料；声明单选 27 分自动判分、非选择 123 分对照参考答案整题自评、错题/未答单选可重做原题并提交复测、非选择题只自评不进复测、不写 P-204、不等同于官方掌握；无考试日期文字。
- 作答：一次一题、22 个题号导航、上一题/下一题、左右方向键；单选即点即存；13 个文字框（简答 5 行、作文 12 行）即输即存；材料折叠块随题展开（同组共用）；刷新不重置 deadline。
- 交卷：确认弹层显示「客观题未答 n 题；主观题未填 m 题」；确认后进入结果页：单选 9×3 自动判分；13 道非选择题整题自评（0—该题分值，超限夹到题分；作文 0—60）。
- 结果页：单选逐题判定（正确/错误/未作答）、你的答案 vs 正确答案、错因 6 类（仅错/未答显示错因框）、解析；非选择题显示参考答案 + 解析 + 自评输入。
- 回炉：单选错题/未答进入清单（`R2_RELEARN`；原定复测 = 交卷 + 24h 的本地日期）；「进入回炉复测 / 继续回炉复测」打开弹层克隆原题 `.material`（若有，展开）+ `.stem`+`.options`（radio 改名 `retest-q{n}`，不污染原作答）；未选提示不记次数；提交追加 attempt；答错可继续；答对 `passed=true`、按钮禁用「已通过」；关层清 DOM（克隆子节点归 0）；刷新保持；重做清空回入口 150:00。非选择题不进复测。

## 5. 验收（一条命令链）

```powershell
node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v42-语文2026限时模考闭环\scripts\build.mjs"
node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v42-语文2026限时模考闭环\scripts\verify.mjs"
```

预期输出末行：`P209_V42_YUWEN_EXAM_VERIFY PASS 103/103`（静态 + 运行态断言合计 103，Edge 无头 8 步、5 张截图、0 page error / 0 console error）。验证值以 `reports/verify-report.json` 的 `assertions/assertionsPassed` 与 `reports/build-report.json` 的哈希为准。

验收判据（验证 ≠ 确认）：
- 断言全绿只是**验证**；**确认**＝用户能在页面上走完「打开 → 点开始 → 做 1 题 → 交卷 → 看自评/回炉 → 刷新 → 第二天再看变化」五步，且周报四数有数。
- 本包不写 P-204、不写正式产品、不写 `content/`；回炉通过只记本机 localStorage。

## 6. 口径与限制（不编造）

1. **时长**：题库 JSON 无时长字段；HB-002 源文 L31 原句「本试卷共10页,22小题,满分150分。考试用时150分钟。」→ 取 150 分钟（已写入 `paper.durationNote`、页面与回执）。
1.1 **分值口径冲突（只登记不改）**：源文 L239「（三）阅读III（本题共5小题,22分）」与题库该板块逐题分值合计 20 分（Q10 3 + Q11 3 + Q12 3 + Q13 8 + Q14 3）差 2 分；页面按题库逐题分值显示（全卷合计 150 与 L31「满分150分」一致），待学科负责人对照官方评分细则核定。
2. **分值**：逐题分值全部取自源文每题标分（如 `4 分`、`60 分`），未做均分假设；单选 3 分来自源标 `3 分`。
3. **自评**：非选择题不自动判分；自评只作页面显示与学生自评，不代表官方评分细则；作文 `answer` 字段为指路文本（见解析），解析含命题解读、行文思路、原卷示例文与优秀文题，原样展示。
4. **题意原样**：题干、选项、材料、答案、解析全部来自题库 JSON 原字段，只去题号前缀、按空行分段；不改字、不补写、不删减。
5. **源文瑕疵只登记不修**：见回执「源文瑕疵/缺口清单」。
6. **隔离边界**：不升正式、不接 `content/` 与 `应用/`、不动法律与总表、不代裁 D1—D5。

## 7. 五项原则对账

| 原则 | 本包对应 |
| --- | --- |
| 实用性 | 150 分钟真实整卷闭环；客观 27 分自动判分、主观 123 分整题自评；材料随题可读 |
| 体系化 | 单一数据源（题库 JSON）→ 模型 → 离线页面 → 断言 → 报告；沿用 `p209/exam-model/v1` 与 `R2_RELEARN`；隔离边界清晰 |
| 模块化 | build / verify / data / reports / README 各一责；材料、选项、答案、解析独立块；无第三方依赖 |
| 一体化 | 与 v39—v41 同一 schema、同一视觉、同一状态机；第三学科只换数据源与渲染差异（材料折叠块、文字作答框、整题自评） |
| 工程化 | 103 条断言、两次 build 同哈希、Edge 真运行态、截图目检、失败写 FAIL 报告 |

## 8. 复用与借鉴（v41 → v42）

- 复用 v41 / v40 的：视觉基底与 CSS 变量、状态机（started/deadline/current/choices/texts/submitted/selfScores/reasons/review）、localStorage 刷新恢复、回炉复测弹层克隆原题、错因 6 类、R2_RELEARN 次日复测口径、CDP 验收驱动。
- 本包新写：题库 JSON 解析与守恒断言（22 题分值序列、答案序列、材料分组与字数、分区覆盖）；阅读材料「一份多挂」渲染；文字作答框（简答/作文）；整题自评（逐题分值、超限夹取）；作文参考答案指路说明；回炉复测克隆带阅读材料（语文题离开材料无法重做）。
- 无外部开源代码引入；全部原生 HTML/CSS/JS + Node 22 内置模块。

## 9. 常见坑

- 单选答案序列不是「1—9 连续题号」：语文单选题号是 1/2/3/6/7/11/12/15/19，取答案要按 `answerKind==='single-choice'` 过滤，不能按索引推算。
- 题库 `kind` 只有 `choice / subjective / fill`；`fill` 的 `type` 在题库里仍写作「简答题」，本包按 `kind=fill` 归一为「默写题」。
- 材料会随题库重复挂在同组每一题上，建模时必须按文本去重（否则 4—5 份重复材料）。
- 题干带题号前缀（`4. `、`10. ` 等），去前缀后才能与页面「第 n 题」并列显示。
- 源文里出现「生物」一词（材料内容「化能生物走廊」），校验「无旧口径残留」不能按词「生物」判，要按旧样特有串（`2026 湖北生物`/`v41-`/`HB-006`）判。

## 10. 状态块

| 字段 | 内容 |
| --- | --- |
| 已用编号 | P-209 第76棒（v42 语文2026限时模考闭环）；不新增知识点编号；模型 `p209/exam-model/v1` · `v42-yuwen2026-exam-v1` |
| 已定粒度 | 1 套整卷（22 题 / 5 份材料 / 7 板块 / 150 分 / 150 分钟）；9 单选×3 自动判分 + 13 非选择逐题分值整题自评；错因 6 类；回炉＝单选错/未答；状态键 1 个；103 条断言 |
| 已用词表 | 第三学科整卷、exam-model-v1、150 分钟 deadline、材料一份多挂、单选自动判分、非选择题整题自评、错因归档、R2_RELEARN、回炉复测、复测次数、已通过/未通过、本地隔离记录、localStorage 刷新恢复、隔离样板、不升正式 |
| 已定边界 | 在内：v42 隔离目录 + P-209 共享留痕 + Git；在外：v39—v41 与并行窗产物、题库 JSON 与源 MD 只读、正式三源、正式 schema/样例位、`content/`、`应用/`、法、总表、P-204、部署打包、D1—D5 代裁 |
| 对齐声明 | 用户 2027-01-01「继续」；真实考试闭环为唯一验收；只读语文题库 JSON 与本卷 MD，无自造题/无编造解析/无编造分值；回炉通过只记本地不写 P-204；未部署打包 |
