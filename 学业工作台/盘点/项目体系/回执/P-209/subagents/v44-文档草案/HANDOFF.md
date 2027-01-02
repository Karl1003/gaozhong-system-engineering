# HANDOFF · v44-文档草案（子智能体 D，第78棒，2027-01-02）

## 1. 状态

- **已完成**：按派单与 `SPEC.md` §9 文档契约，在**本目录**产出 5 个草案文件：`README.md`、`回执草案.md`、`缺口账-第五十二轮.md`、`子智能体台账-第78棒.md`、本 `HANDOFF.md`。
- **未做（纪律）**：未写本目录以外任何路径；未运行 build/verify（无验收结果，回执中 15 个占位符全部待主对话复跑填写）；未 git；未联网；未修改任何输入文件（题库/MD/图源/vendor KaTeX/v43 包/缺口账/台账本体均只读）。
- **当前阻塞（需主对话处理）**：
  1. A/B/C 三个子智能体目录在 D 写作时已建（`v44-数学候选与四核`、`v44-构建草案`、`v44-验收草案`），但结论/产物未合并；回执第四、二节与台账 A/B/C 状态以各稿为准，D 未代填。
  2. SPEC 存在 5 处建议勘误/裁定点（§5 P1—P5，其中 P1 行号、P2 进度口径会直接导致 verify 假红或文案错误），建议集成前先出 SPEC 勘误并同步 B/C。
  3. 缺口账已有两个「第五十一轮」标题（本体 L483、L495），本棒按 SPEC §9 用「第五十二轮」起草；轮次号是否顺延由主线终定（D 不改本体）。
  4. `隔离试跑/v44-化学2024正式化/`（并行窗 D4 候选）与本棒 `v44-数学2026限时模考闭环/` 前缀双用，token/存储键不撞，建议台账留痕。

## 2. 交付文件与字节（2027-01-02 落盘实测；HANDOFF 自身字节以 `Get-Item` 复算为准，自引用不写入）

目录：`E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\subagents\v44-文档草案\`

| 文件 | 字节 | 集成去向（主对话决定，D 不代写） |
| --- | ---: | --- |
| `README.md` | 29,434 | 合并为 `隔离试跑/v44-数学2026限时模考闭环/README.md`（集成后按实跑补体积/字节与验收行） |
| `回执草案.md` | 30,791 | 主对话落盘为 `回执/P-209/20270102-应试专项冲刺-数学2026限时模考闭环.md`，填实 15 个占位符并终判 |
| `缺口账-第五十二轮.md` | 10,019 | 追加到 `回执/P-209/20261230-六科应试覆盖与缺口账.md` 末尾；**先定轮次号**（见 §5 P8） |
| `子智能体台账-第78棒.md` | 8,044 | 追加到 `回执/P-209/subagents/_子智能体台账.md` 末尾 |
| `HANDOFF.md` | 见落盘实测 | 留本目录 |

> 上表前 4 个文件字节为写入完成后、本文件写入前的 `Get-ChildItem` 实测；主对话若编辑内容需重新统计。

## 3. 占位符清单（共 15 个，全部在 `回执草案.md`，每个仅出现 1 次；本清单用反引号列 token 名，不重复双尖括号写法；其余 4 文件无待填占位符）

| # | 占位符 | 填什么 / 何时填 |
| ---: | --- | --- |
| 1 | `HTML_BYTES_SHA` | 集成后 `index.html` 字节 + sha256（build-report `files.html`） |
| 2 | `DATA_BYTES_SHA` | `data/exam-model-v1.json` 字节 + sha256 |
| 3 | `BUILD_MJS_BYTES_SHA` | `scripts/build.mjs` 字节 + sha256 |
| 4 | `VERIFY_MJS_BYTES_SHA` | `scripts/verify.mjs` 字节 + sha256 |
| 5 | `BUILD_REPORT_BYTES_SHA` | `reports/build-report.json` 字节 + sha256 |
| 6 | `VERIFY_REPORT_BYTES_SHA` | `reports/verify-report.json` 字节 + sha256 |
| 7 | `BUILD_ASSERTIONS` | build-report 自报断言条数（`assertions`） |
| 8 | `VERIFY_NN` | verify 总断言 `n/n`（成功行 `P209_V44_SHUXUE_EXAM_VERIFY PASS n/n`） |
| 9 | `VERIFY_SPLIT` | 静态/运行态断言条数构成（如「静态 X + 运行态 Y」） |
| 10 | `VERIFY_BROWSER` | 实跑 Edge 版本（v43 为 Edg/157.0.4341.42，仅供参考） |
| 11 | `SCREENSHOT_COUNT` | 实际截图张数（SPEC 列 6 个名单，允许合图，以 C 稿为准） |
| 12 | `GIT_COMMIT_SHORT` | 本棒主提交短哈希（主对话 git 后填） |
| 13 | `GIT_PUSH_STATUS` | `git push origin main` 结果（v43 曾连接重置） |
| 14 | `RELAY_CHECK` | `node 学业工作台/盘点/项目体系/relay-dispatch.mjs --check` 结果 |
| 15 | `HEXIAN_RESULT` | `node 学业工作台/法/执行器/合宪自检.mjs` 结果（判定人：P-209 第78棒 Organizer/主对话；日期 2027-01-02） |

- 占位符计数命令：`[regex]::Matches((Get-Content 回执草案.md -Raw),'<<[^>]+>>').Count` → 15（去重后亦 15）。
- 回执 §八 合宪自检与 Git 段均为「待主对话执行」口径；D 未跑合宪脚本、未跑 relay、未 git，不代填结果。

## 4. 写作依据（SPEC 章节与体例参考）

- SPEC §0 目录约定；§1 pins/选科事实（含 §1.1 HB-001 实测、§1.2 英语未选、§1.3 题库实测）；§2 守恒；§3 判分回炉；§4 DOM 契约；§5 图清单；§6 KaTeX；§7 build 契约；§8 verify 契约（8 步固定样例）；§9 文档契约；§10 待裁 D 项。
- 体例参考（只读）：`隔离试跑/v43-物理2026限时模考闭环/README.md`、`回执/P-209/20270102-应试专项冲刺-物理2026限时模考闭环.md`（7 节 + 状态块 + 九校验 Git）、`subagents/v43-文档草案/{回执草案,缺口账-第四十九轮,子智能体台账-第77棒,HANDOFF}.md`、缺口账 L473—502（第五十/五十一轮）、台账 L217—224（第77棒）。

## 5. D 只读复核发现的 SPEC 问题（逐条；均有证据，未改 SPEC 与任何源）

### P1（高，行号错误，影响按行取原文的断言）：多选/填空/解答规则行号整体错位

- SPEC §1 pin 表：「含 L33 单选规则、L35 多选规则、L37 填空、L39 解答 77 分」；SPEC §3：多选规则来源「HB-001 MD L35『二,选择题：本题共3小题,每小题6分,共18分．…』」。
- D 实测（`Get-Content` 行号）：
  - L33＝「1．答卷前,考生务必将自己的姓名,考生号,考场号,座位号填写在答题卡上．」
  - L35＝「2．回答选择题时,选出每小题答案后,用铅笔把答题卡上对应题目的答案标号涂黑…」
  - L37＝「3．考试结束后,将本试卷和答题卡一并交回．」
  - **L39**＝「一,选择题：本题共8小题,每小题5分,共40分．…只有一项是符合题目要求的．」（单选规则）
  - **L73**＝「二,选择题：本题共3小题,每小题6分,共18分．…全部选对的得6分,部分选对的得部分分,有选错的得0分．」（多选规则；SPEC §3 引文文字与 L73 完全一致，仅行号 L35 错）
  - **L91**＝「三,填空题：本题共3小题,每小题5分,共15分．」
  - **L99**＝「四,解答题：本题共5小题,共77分．…」
- 建议：SPEC 勘误把 L33/L35/L37/L39 改为 L39/L73/L91/L99；C 组若按行号断言原文必须用 L73。

### P2（高，进度计数与样例算术差 1，且 fill-in 已答判定缺定义）：步 3/步 4「12/19」vs 复算 13/19

- SPEC §8 步 3：Q1—Q8 中 Q7 留空（7 道单选已答）；Q9/Q10/Q11 全答（3）；Q12 填「x」、Q15/Q16 填文字（3）；写「进度 `12/19`」；步 4 刷新恢复同样写「进度 12」。
- D 按 v43 现网实现复算：`v43-物理2026限时模考闭环/scripts/build.mjs` L695—699 `isAnswered(q)`：`reference-answer` 看文本 trim 非空，其余看 `state.answers[q]` 真值；L700 `answeredCount()` 过滤计数。v43 verify.mjs L864 断言文案「步3 进度=12/15（6 单选+3 多选+3 文字）」可反证 textarea 文本计入。v44 步 3 同理应为 **7+3+3=13/19**。
- 可能的自洽解释：若主线意图是「填空 Q12 仅在填入自评分数后才算已答」，则 7+3+Q15+Q16=12；但 SPEC 未定义 `fill-in` 的 `isAnswered`（v43 无此 answerKind，B 必须新增分支），且步 5 交卷弹层 M=5 的定义是「8 道自评题中既无文字又无自评分数者」——Q12 有文字，不计入未填（M=Q13/Q14/Q17/Q18/Q19=5 正确）。**进度口径与弹层未填口径若一个只看分数、一个看文字+分数，会不一致**。
- 建议：主线二选一并回写 SPEC §4/§8：A（D 推荐）沿用 v43「文本或分数任一非空即已答」，步 3/4 改 13/19；B 填空须有自评分数才计进度，同时把弹层 M 定义与进度口径统一写明。C 组在裁定前不要把 12 或 13 写死成「已验证」。

### P3（中，题干字数下限）：SPEC §1.3「题干 29—406 字」与实测 16—406 不符

- D 按 code point（`[...stem].length`）统计题库 `items[].stem`：最小 **16＝Q9**（`设 $z=3+2i$，则（　　）`，含 LaTeX 原文），最大 406＝Q19；29 恰为 Q1（`样本数据 6, 8, 4, 5, 12 的中位数为（　　）`）。解析 66—4,413、合计 26,033 与 SPEC 一致。
- 若 A 组采用「剔除 `$…$` 公式与题号前缀」口径，需在四核表写明；否则建议 SPEC 改为「含公式原文 16—406 字」。

### P4（中，断言目标表述冲突）：静态 70—110 条 vs 总断言 ≥120 条

- SPEC §8 开头：「静态断言（分 6 组，目标 70—110 条）」；同节末：「断言目标 ≥ 120 条（v43 为 220）」。若后者指静态+运行态总数，建议写明「静态 70—110、总计 ≥120」；若指静态，则区间与下限矛盾。C 组按裁定执行。

### P5（低，字段命名歧义）：`subjectiveScore=92` 与 `subjectiveCount=5` 同名不同口径

- SPEC §2/§7：`subjectiveCount=5`（仅 Q15—Q19 解答题），而 `subjectiveScore=92`＝填空 15+解答 77 的**自评总分**（§4 结果四格称「自评 y/92」）。v43 无填空，`subjective` 同时指 5 道非选择与 60 分，不产生歧义；v44 新增 fill-in 后二者不再同延。建议 build-report/model 增加 `selfScore:92`（或把 `subjectiveScore` 改名 `selfScoreTotal`），并在 schema 注释说明 92 含 fill-in；verify 不要用 `subjectiveCount×题分` 反推。

### P6（低，表述歧义，总数无误）：SPEC §1.1「其余 9 个（…8 个文件名…）」

- 实测 `![图]` 共 11 次引用/10 唯一文件：入包 doc-0115 1 个；卷头 doc-0001（206 B，L25）1 个；详解区 **8 个唯一文件、9 次引用**（doc-0617.png 在 L789 与 L815 各一次；其余 doc-0257 L263、doc-0367 L407、doc-0428.jpeg L481、doc-0510 L589、doc-0522 L617、doc-0551 L665、doc-0562 L683 各一次）。SPEC「其余 9 个」若指引用次数可成立，但括号只列 8 个文件名且紧接 doc-0001，易被读成 9 个详解文件。建议改写为「详解区 8 个唯一文件（9 次引用，doc-0617 两引）＋卷头图 1 个」。

### P7（流程，编号撞名提醒）：`v44` 目录前缀双用

- `隔离试跑/` 已存在并行窗 `v44-化学2024正式化/`（D4 化学 HB-016 候选，其 verify token 为 `P209_V44_VERIFY`，见缺口账 L498、台账 L229）；本棒为 `v44-数学2026限时模考闭环/`，token `P209_V44_SHUXUE_EXAM_*`、存储键 `p209-v44-shuxue2026-exam-v1`，三者不撞。建议主对话在回执/台账注明「v44 前缀双用：化学正式化候选（D4）与数学整卷闭环（第78棒）」，不建议本棒改已提交目录名（断链成本高）。

### P8（流程，轮次重号）：缺口账两个「第五十一轮」

- 缺口账本体 L483＝「第五十一轮：v43 物理 220/220」；L495＝「第五十一轮：D2/D3/D5 v34 结构候选 · D4 化学 HB-016 …」。SPEC §9 指定本棒用「第五十二轮」。D 草案照此起草；主线可选择：① 维持，本棒第五十二轮（两个 51 并存，靠棒次号区分）；② 把 L495 改标第五十二轮、本棒顺延第五十三轮。D 不改本体。

### P9（低，与 P5 同源）：build-report `counts` 同时含 `subjective:5` 与 `subjectiveScore:92`

- SPEC §7 counts 样例：`{…,fill:3,subjective:5,scoreTotal:150,objectiveScore:58,subjectiveScore:92,…}`。建议随 P5 一并明确字段语义；不影响守恒数值（150=58+92 成立，D 复算）。

### 已核实**不构成问题**的关键数字（避免重复排查）

- pins 六行字节/sha 全部一致（题库 58,230/`4bbca92f…`；MD 67,521/`a0a52ca6…`；doc-0115 98,952/`13c4acad…`；katex.js 275,414/`e6bfe5de…`；css 23,335/`717bc9ae…`；20 woff2=259,792 B）。
- 分值序列、总分 150、58+92、kind/type 分布、答案串与 answerKey、Q12—Q14 填空答案、Q15=13/Q19=17；19/19 质量标记；choice/multi 各 4 选项，fill/subjective 无 options 字段。
- 1,298 段公式 KaTeX 0.16.11 `throwOnError:true` 渲染 0 失败；`$` 2,596 个成对、段外残留 0、`$$`=0、段外 `\dfrac`/`\sqrt`=0。
- 多选比例分举例与固定样例总分：Q9 选 2 项=4、Q10 选 1 项=3；样例客观 40/58（单选 6 对=30＋Q9 4＋Q11 6，Q10=0）、自评 36/92、总分 76/150；弹层 N=1/M=5；回炉 4→复测后 2。
- HB-017：22,733 B/117 行/312 次 `![`，`images/HB-017/` 0 文件；HB-003：67 题，分值分组 30/37.5/12.5/15/15/40=150，七选五 n=36—40 为 `kind=subjective`+`type=填空题`，`images/HB-003/` 4 个 png，真题目录树 `*.mp3/*.wav/*.m4a/*.aac/*.flac/*.ogg` 无 HB-003 命中（音频是否在其他目录/外链待 A 终核）。
- 环境：`node -v`＝v22.23.2（与派单一致）；`images/HB-001/` 801 文件/3,563,751 B（791 jpg+9 png+1 jpeg）；MD 1,048 行、「分钟」0 次、图片引用 1,205＝1,194 `![式]`+11 `![图]`。

## 6. 可复现命令（PowerShell 7；D 组临时核数脚本已删除，以下为等价命令）

```powershell
# pins 字节/sha
Get-Item 'E:\高中系统工程\学业工作台\content\quiz\banks\gk2026-hb-SX.json' | Select Length
(Get-FileHash -LiteralPath 'E:\高中系统工程\学业工作台\content\quiz\banks\gk2026-hb-SX.json' -Algorithm SHA256).Hash.ToLower()
# 其余 4 个 pin 同法（路径见 README §2）

# MD 行数/分钟/图片引用/规则行
$md='E:\高中系统工程\数据收集\题库与真题\真题Markdown库-2026-12-20\papers\HB\HB-001_2026年全国1卷数学高考真题含详解.md'
$l=Get-Content -LiteralPath $md; $l.Count
(Select-String -LiteralPath $md -Pattern '分钟' -AllMatches | ForEach-Object {$_.Matches.Count} | Measure-Object -Sum).Sum
[regex]::Matches((Get-Content -LiteralPath $md -Raw),'!\[').Count
foreach($n in 39,73,91,99,103){ "L${n}: " + $l[$n-1] }

# 题库结构/答案/字数/公式（node；KaTeX 渲染关键行）
node -e "const b=require('E:/高中系统工程/学业工作台/content/quiz/banks/gk2026-hb-SX.json');console.log(b.count,b.items.map(x=>x.score).join(','),b.items.map(x=>x.answer).join('|'))"
# 公式：遍历 stem/options[].text/answer/solution 拼接，正则 /\$\$?([^$\n]+?)\$/g 计数，
# const katex=require('E:/高中系统工程/学业工作台/应用/vendor/katex/katex.min.js');
# 逐段 katex.renderToString(tex,{throwOnError:true,displayMode:false,strict:'ignore'})
# D 组实测：segments=1298 fail=0，$ 总数=2596，残留=0

# 图片目录与字体
(Get-ChildItem 'E:\高中系统工程\数据收集\题库与真题\真题Markdown库-2026-12-20\images\HB-001' -File | Measure-Object Length -Sum).Sum
(Get-ChildItem 'E:\高中系统工程\学业工作台\应用\vendor\katex\fonts' -Filter *.woff2 | Measure-Object Length -Sum).Sum
```

## 7. 给主对话的合并顺序建议

1. 先裁 §5 P1—P5 并在 SPEC 出勘误（至少：规则行号、进度 12/13 口径与 fill-in `isAnswered`、题干字数、断言条数、subjective 命名），同步 B/C；P6—P9 为表述/流程项，可在回执与台账注明。
2. 收 A 稿四核/对账与 B/C 草案，按勘误修正后集成到 `隔离试跑/v44-数学2026限时模考闭环/`；跑 build→verify，回填回执 15 个占位符，目检截图；FAIL 按 v40—v43 体例补修复记录。
3. 缺口账按裁定轮次追加（第五十二或顺延五十三）；台账追加第78棒条目并填 A/B/C 状态与验收行。
4. 合宪自检、relay 校验、显式路径 `git add`（不 `git add -A`、不代提交并行窗 v44-化学候选），推送并回读 `git rev-parse --short HEAD origin/main`。
5. U-Multi/U-Fill/U-Time 与进度口径按回执 §五决策简报提交用户；U-Vis 与 A 组逐题瑕疵交学科负责人。

## 8. 边界

D 组仅写 `subagents/v44-文档草案/` 内 5 个文件；未改 SPEC、题库、源 MD、图源、vendor、v43 包、缺口账/台账本体与任何其他目录；未运行 build/verify、未 git、未联网、未部署打包。本 HANDOFF 与全部草案中的「期望/待跑」均不是验收结论。
