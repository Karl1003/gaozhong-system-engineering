# HANDOFF · v43-文档草案（子智能体 D，第77棒，2027-01-02）

## 1. 状态

- **已完成**：按派单与 `SPEC.md` §9 文档契约，在**本目录**产出 5 个草案文件（README、回执草案、缺口账第四十九轮片段、子智能体台账第77棒条目、本 HANDOFF）。
- **未做（纪律）**：未写本目录以外任何路径；未运行 build/verify（无验收结果，全部占位）；未 git；未联网；未修改任何输入文件（题库/MD/图源/vendor KaTeX 均只读）。
- **当前阻塞（需主对话处理）**：
  1. A/B/C 三个子智能体目录在 D 写作时（2027-01-02）尚未落盘；回执第四节与台账中 A/B/C 产物、字节、sha、验收行均为占位，需合并时回填。
  2. SPEC 存在 4 处内部口径冲突（见 §5），建议主对话在集成前先裁定并出 SPEC 勘误，否则 B/C 可能各自实现、verify 假红/假绿。
  3. 缺口账「第四十九轮」与 2027-01-01 并行窗「互通 v4.1 遗留收口（第四十九轮）」重号；片段按派单标题保留，追加前建议改「第五十轮」。

## 2. 完成项与文件路径

目录：`E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\subagents\v43-文档草案\`

| 文件 | 用途 | 集成去向（主对话决定，D 不代写） |
| --- | --- | --- |
| `README.md` | v43 包说明：口径守恒、图清单、KaTeX 渲染、数据模型字段、验收命令、SPEC §10 七瑕疵＋D 复核疑点、五项原则、r42→v43 差异、常见坑、状态块五行 | 复制为 `回执/P-209/隔离试跑/v43-物理2026限时模考闭环/README.md` 后填字节/sha |
| `回执草案.md` | 上一棒 7 节体例＋状态块＋校验/Git 占位（一交付+pins+模型+闭环；二验收实跑+8 步固定样例；三选科换代；四四核双源；五 D1—D5 三选项表；六五项原则；七借鉴卡+两问+下一步+状态块；八校验 Git 占位） | 主对话落盘为 `回执/P-209/20270102-应试专项冲刺-物理2026限时模考闭环.md`，填实 `<<>>` 并终判 |
| `缺口账-第四十九轮.md` | 可直接追加的缺口账正文片段（`## 2027-01-02 …（第四十九轮：…）` 开头；含重号警示行） | 追加到 `回执/P-209/20261230-六科应试覆盖与缺口账.md` 末尾；**先定轮次号** |
| `子智能体台账-第77棒.md` | 可直接追加的台账条目（`## 2027-01-02 第77棒 · …` 开头），列 A/B/C/D 四子智能体 | 追加到 `回执/P-209/subagents/_子智能体台账.md` 末尾 |
| `HANDOFF.md` | 本文件 | 留本目录 |

## 3. 写作时依据的 SPEC 章节

- §0 目录约定（D 可写目录＝本目录）；§1 数据源 pins 与题库结构（19 键、无 passage/题图字段、9 条文字图注）。
- §2 数据与守恒（15 题、分值序列、kind 序列、100=40+60、答案序列、合法性、非空、quality/ocr、75 分钟、MD L31/L33、去前缀、图映射计数）。
- §3 判分与回炉（单选/多选 4·2·0、自评夹取、回炉范围、复测满分通过、review 字段、错因 6 类、R2_RELEARN 24h）。
- §4 页面/DOM 契约（三视图、全部 id/class/name、radio 28/checkbox 12、figure/fignote、自评、reason-select、复测克隆与清节点、交卷/重做弹层、localStorage 单键）。
- §5 图清单（12 行映射、字节、sha16、MD 行号；详解 3 图与卷头图不取）。
- §6 公式渲染（KaTeX 加载、`$...$` 处理、css 内联、woff2 base64、MB 级仅观察、katex-error 断言）。
- §7 build.mjs 契约（常量、产物、确定性、build-report 字段、成功行、入口声明文案、旧口径黑名单、标题页脚）。
- §8 verify.mjs 契约（报告结构、静态建议条数、运行态 8 步固定样例与全部期望值、5 截图、只读 DOM 纪律、断言 ≥90）。
- §9 文档契约（5 个文件与体例、日期/棒次/v43 口径）。
- §10 已知瑕疵七条（README 与回执第四节照录）。
- 体例参考（只读）：v42 `README.md`；`回执/P-209/20270101-应试专项冲刺-语文2026限时模考闭环.md`（7 节＋九校验）；缺口账第四十六—四十八轮段落；`subagents/_子智能体台账.md` 第75—76棒条目。

## 4. 需要主对话填的占位符清单

**产物字节/sha（集成后由 build-report/文件实算填入；D 未生成包，全部未知）**

- `<<INDEX_BYTES>>` / `<<INDEX_SHA>>`（index.html；MB 级）
- `<<MODEL_BYTES>>` / `<<MODEL_SHA>>`（data/exam-model-v1.json）
- `<<BUILD_MJS_BYTES>>` / `<<BUILD_MJS_SHA>>`
- `<<VERIFY_MJS_BYTES>>` / `<<VERIFY_MJS_SHA>>`
- `<<BUILD_REPORT_BYTES>>` / `<<BUILD_REPORT_SHA>>`
- `<<VERIFY_REPORT_BYTES>>` / `<<VERIFY_REPORT_SHA>>`
- `<<README_BYTES>>` / `<<README_SHA>>`（集成版 README）
- 5 张截图：`<<SHOT_ENTRY_BYTES/SHA>>`、`<<SHOT_Q1_BYTES>>`、`<<SHOT_Q4_BYTES>>`、`<<SHOT_RESULT_BYTES>>`、`<<SHOT_RETEST_BYTES>>`（或统一 `<<SCREENSHOT_BYTES/SHA>>`）
- `<<FIGURE_DOM_ACTUAL>>` / `<<FIGURE_FILES_ACTUAL>>` / `<<FIGURE_REFS_ACTUAL>>`（图计数勘误后实测）

**验收实跑（未跑，禁止预填 PASS）**

- `<<N>>/<<N>>`（verify 总断言；SPEC 要求 ≥90，建议 100—120）、`<<N_STATIC>>`、`<<N_RUNTIME>>`
- `<<EDGE_VERSION>>`（Edge 版本，v40—v42 为 157.0.4341.42，仅供参考，以实机为准）
- `<<R1>>`—`<<R8>>`（8 步 observed 结果）、`<<SCREENSHOT_REVIEW>>`（截图目检结论）
- `<<B_BUILD_OK>>`、`<<B_ARTIFACTS>>`、`<<C_STATUS>>`、`<<A_VERIFY>>`、`<<A_STATUS>>`、`<<B_STATUS>>`、`<<D_STATUS>>`

**校验与 Git（主对话执行；D 不跑 git）**

- `<<RELAY_CHECK_RESULT>>`（relay-dispatch.mjs --check）、`<<MINDMAP_RESULT>>`（build-mindmap.mjs，如重跑）
- `<<CONSTITUTION_CHECK>>`（合宪自检.mjs，判定人/日期）
- `<<COMMIT_SHORT>>`（主提交）、`<<RECEIPT_COMMIT_SHORT>>`（回执补记）、`<<PUSH_RESULT>>`（push origin main；v42 曾网络不可达）

**轮次/编号**

- 缺口账轮次：`第四十九轮`（派单指定，与并行窗重号）→ 建议改 `第五十轮`，主对话终定后同步缺口账片段标题与回执引用。
- 回执目标文件名：`20270102-应试专项冲刺-物理2026限时模考闭环.md`（D 仅在本目录写 `回执草案.md`）。

## 5. D 只读复核发现的 SPEC 疑点（建议集成前先裁；均有证据，未改 SPEC）

1. **图文件计数（高优先，影响 build counts/verify 断言/入口四格）**：SPEC §2、§5 末行、§7 `counts.figureFiles=11` 与入口四格、静态断言「11 个 `figure.fig`/`img.fig-img`」一致写 11；但 §5 映射表实列 **12 个不同文件名**（Q11 两行：doc-0061、doc-0073），12 文件字节合计 **1,580,275 B**（D 用计算器复核：12 文件之和＝1,580,275；去掉 doc-0104 为 1,550,268），与 SPEC 末行总字节一致；§8 步 3 又要求 Q11 有 2 个 figure。按「一图一 figure」DOM 总数应为 12。疑为「11 个有图题（Q4/5/7/8/9/10/11/12/13/14/15）」与「11 个文件/figure」口径混用。证据：`images/HB-005/` 实测 12 文件字节/sha16 与 §5 表逐行相符。
2. **入口声明单选数**：SPEC §7 要求含「`9 单选 + 3 多选 + 5 非选择`」，与 §2 守恒（7 单选＋3 多选）及 MD L33 原文「第1~7题只有一项符合题目要求,第8~10题有多项符合题目要求」矛盾；建议改 7。verify 步 1 未断言「9 单选」串，不阻断运行态，但页面文案会自相矛盾。
3. **多选 `kind` 实际值**：题库 JSON 实测 Q1—Q7 `kind="choice"`（type 单选题）、**Q8—Q10 `kind="multi"`**（type 多选题）、Q11—Q15 `kind="subjective"`（实验题 2＋计算题 3）；SPEC §2 写「Q8—Q10 `choice`(type 多选题)」、§3 判分口径写 `kind='multi-choice'`。建议 build 保留 `rawKind`、归一为 `multi-choice`；verify 不得按 `kind==='choice'` 过滤多选。
4. **KaTeX 字体字节**：SPEC §6「`fonts/*.woff2`（20 个，合计 480,xxx B）」与现盘不符：`应用/vendor/katex/fonts/` 仅 20 个 woff2（无 woff/ttf），合计 **259,792 B**；`katex.min.js` 275,414 B、`katex.min.css` 23,335 B 与 SPEC 一致；CSS 内 60 条 `url(fonts/…)`（20×woff2/woff/ttf），按 SPEC 只内联 woff2 并删 woff/ttf src。KaTeX 版本 0.16.11（js 内 version 字面量），LICENSE 为 MIT（1,107 B）。
5. **任务书「11→20 个字体」表述**：含义不明；现盘为 20 个 woff2，D 按 20 执行，待主线确认是否另有所指（如旧版 11 字体）。
6. **缺口账轮次重号（流程）**：见 §1 阻塞 3。

## 6. D 已核验的只读事实（供 A/B/C 交叉校验，勿重复猜测）

- 题库 pin：41,033 B `53ef3eb00ce2727644d21c9751a73bee563d34bbc886af7af5b0d0d1b5ad0903`；MD pin：34,517 B `1d594311748dda8c2db402f5f52cf494d50a4d662dee6aa5d1031fe118a7889b`（Get-FileHash 复核一致）。
- MD L31＝「本试卷满分100分,考试时间75分钟。」；L33＝「一,选择题：本题共10小题,每小题4分,共40分。在每小题给出的四个选项中,第1~7题只有一项符合题目要求,第8~10题有多项符合题目要求。每小题全部选对的得4分,选对但不全的得2分,有选错的得0分。」
- 分值串：`4 分×10, 8 分, 9 分, 9 分, 16 分, 18 分`；答案串：`D|C|B|C|C|B|B|AC|BD|AD|（非选择 5 题参考答案）`。
- 题干「（见图：」共 **9** 处，全部在 `stem`（solution 中 0）：Q4/Q7/Q11×3/Q12/Q13/Q14/Q15。
- `verification`：schema `p209-physics-answer-verification/v1`，date 2026-12-31，method `self-solve + official answer sheet cross-check`，`originalSha256=f507f08c7af2a5cf7f271773af7997ebffcef27ee435993aa2b45156c07978a8`，`sourceRefs` 3 条 URL（未联网），`corrections` 8 条（n=1/7/8/9/11/12/14/15；Q8 C→AC、Q9 CD→BD）。
- 图源目录 272 文件＝16 png＋256 jpg；SPEC §5 12 个 png 的字节与 sha256 前 16 位全部与现盘相符（含 Q11 两文件）。
- KaTeX sha256：js `e6bfe5deebd4c7ccd272055bab63bd3ab2c73b907b6e6a22d352740a81381fd4`；css `717bc9ae7853b61f0f76455dddf0ecd4f527a783f42de2ac24684899c1c46258`；LICENSE `766ccc1f306c885aa45542a9846bbd0a505b27a0374f146778171c2254ce18e3`；20 woff2 排序拼接 sha256 `828407d84173ee0cab8a07f900dc1fe257f9f19fd77cfef835aa9772443677a8`（仅溯源，非 build-report 口径）。

## 7. 给主对话的合并顺序建议

1. 先裁 §5 疑点 1—4 并在 SPEC 出勘误（至少统一图计数、入口单选数、kind 归一、字体字节）。
2. 收 A 稿四核/对账（`subagents/v43-物理四核/`），与 §6 基线交叉核对；收 B/C 草案，按勘误修正后集成到 `隔离试跑/v43-物理2026限时模考闭环/`。
3. 跑 build → verify，回填回执/本 HANDOFF 全部 `<<>>`，目检 5 截图；若 FAIL 按 v40—v42 体例补修复记录。
4. 缺口账先定轮次号再追加；台账追加第77棒条目（占位填实）。
5. 合宪自检、relay 校验、显式路径 git add/commit（不 `git add -A`），推送结果回读；D 子智能体不参与上述写操作与 git。
