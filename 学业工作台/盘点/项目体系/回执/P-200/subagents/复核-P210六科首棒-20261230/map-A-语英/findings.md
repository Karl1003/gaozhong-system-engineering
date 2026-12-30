# map-A 语英复核 findings（P-211 语文 YW-1-1 / P-213 英语 YY-0-2）

- 复核日期：2026-12-30｜复核性质：P-200 冻结期只读复核（子智能体 map-A）
- 复核范围：P-211、P-213 首棒回执与状态；YW-1-1、YY-0-2 两节的应用/内容只读数据、P-205 正式 v1.1 映射、P-209 九面数据、P-210 对账材料与两个校验脚本
- 写入边界：本次仅写本文件；未写/改/删 `回执/P-210`、`P-205`、`P-209`、`P-211`—`P-216`、`应用/`、`content/` 等任何其他文件；未运行任何写操作
- 路径前缀（下文证据均用此前缀）：
  - `体系/` = `E:\高中系统工程\学业工作台\盘点\项目体系\`
  - `应用/` = `E:\高中系统工程\学业工作台\应用\`
  - `内容/` = `E:\高中系统工程\学业工作台\content\`
- 行号说明：`应用/data/map.js`、`应用/data/resources.js`、`应用/data/labs.js` 为单行文件，行号均为 L1，另给字符偏移（charOffset）辅助定位。

---

## 一、结论摘要

| 科 | 节 | 总评 | 一句话结论 |
| --- | --- | --- | --- |
| P-211 语文 | `YW-1-1 沁园春·长沙` | **有缺口（事实核对全部属实；结构性运行卡缺口 1 项；另涉 A-02/A-03/A-05，A-06/A-07 为旁证）** | 回执声明的「节存在且有节点、question-map 0 条、无实验挂接、check-four-subjects PASS」经独立重算**全部属实**；但未按《边界与接口冻结.md》§4 交付本科「学习节运行卡 v1」（独立文件、固定字段、位于 `回执/P-211/`），现有样板仅为 P-210 共享汇总表中的一行，属结构性缺口；深链 4 条（可用 1/无配套 3）与正式 v1.1 一致。 |
| P-213 英语 | `YY-0-2 Reading and Thinking`（First Impressions） | **有缺口（事实核对全部属实；结构性运行卡缺口 1 项；另涉 A-02/A-03/A-04/A-05，A-06/A-07 为旁证）** | 回执声明的「节存在且有语篇节点、question-map 0 条、无实验挂接、check-four-subjects PASS」经独立重算**全部属实**；同样缺 §4 运行卡；深链 4 条全部「无配套」（可用 0），与正式 v1.1 一致，四类全无配套是内容现状而非回执失实。 |

- 差异合计 **7 条（A-01—A-07）**：**最高级别＝中**（A-01 运行卡结构性缺口、A-03 旧校验/状态仍用 50 条旧口径未切正式 v1.1）；其余 5 条为低（其中 A-06、A-07 为不影响语英结论的旁证项）。
- 缺口：每科 5 项（G-YW-01—05 / G-YY-01—05），其中运行卡与字段补全为 P-211/P-213 自身有写权后可做；客观题/题型/准入/入口/排程为外部 owner 缺口。
- 口径总览（详见第三节 A-03）：正式 v1.1 全表 **64 条（24/25/1/14）**，P-210 六节 **52 条（21/17/1/13）**；旧脚本与 P-210.json 仍为六节 **50 条（19/17/1/13）**。**YW/YY 两科在新旧口径下数字完全相同**（YW 4：1/0/0/3；YY 4：0/0/0/4），50→52 的变化仅来自 SX-4-4 新增资源 #51、#199 两条可用。
- 九面：两节均为 **9 面有据 / 0 缺口**，但 P-209 同时在 `gaps[]` 列了 3 条结构性缺口（题在隔离区未准入、question-map 0 条、types 未定义）；「9/0」是九面字段填充度，不等于学习节已可学或题目已准入。

---

## 二、逐科声明—事实对照表

### 2.1 P-211 语文（YW-1-1）

回执：`体系/回执/P-211/20261229-P211首棒-只读样板回执.md`（7 行，584 字节）
状态：`体系/状态/P-211.json`（status=`进行中`，updatedAt=2026-12-29，lastReceipt 见下）

| # | 回执/状态声明（原文要点） | 实际核对结果 | 证据路径#字段（行号） | 判定 |
| --- | --- | --- | --- | --- |
| 1 | 首棒回执存在；状态 `lastReceipt` 指向该回执 | 文件存在（584B）；`P-211.json` L10 `"lastReceipt": "回执/P-211/20261229-P211首棒-只读样板回执.md"`，相对路径解析到的文件即本回执 | `体系/回执/P-211/20261229-P211首棒-只读样板回执.md` L1；`体系/状态/P-211.json` L10 | **属实** |
| 2 | `status=进行中`；workItems 现状 | status=`进行中`（L4）；`blockedBy=[]`（L8）、`focus=[]`（L9）；workItems E01—E04（L11-36）**全部 `待启动`**：E01 篇目/题型/必背入口映射、E02 必背背诵证据、E03 首个学习节/必背样板试跑、E04 学习运行缺口清单 | `体系/状态/P-211.json` L4、L8-9、L11-36 | 现状如实记录；但与「回执已交、缺口素材已产出」不同步，见 A-02(b) |
| 3 | 选 `YW-1-1 沁园春·长沙`，核对 `map.js` 书→节与节点；样板称「`YW-C1` 第一节，含节点（湘江秋景→青春抱负）」 | 节存在：`YW-C1 第一单元` 下第 1 节（sectionIndex=0/7，首节即 YW-1-1），title=`沁园春·长沙`，file=`语文/节-1-1-沁园春·长沙.md`；**7 个节点**，首节点为「湘江秋景触发青春抱负与革命豪情」（回执「湘江秋景→青春抱负」为其概括，非逐字引用） | `应用/data/map.js` L1（charOffset=33717；JSON 路径 `subjects[code=YW].chapters[id=YW-C1].sections[id=YW-1-1]`，`nodes.length=7`） | **属实**（概括性转述，建议卡内引原文节点） |
| 4 | `question-map` 无语文客观条目（如实 0） | `entries` 共 **815** 条；按 subject 统计 HX=72、SW=8、SX=672、WL=63，**YW=0**；按 `secId` 精确匹配 `YW-1-1` 亦为 **0**；`counts.bySection`（L18 起）无任何 `YW-*` 键 | `内容/learning/question-map.json` L4-18（`counts.mapped=815` L5；`byStatus` L11；`bySection` L18）；独立 node 统计 `entries.filter(subject==='YW'||secId==='YW-1-1').length=0` | **属实** |
| 5 | 无实验挂接 | `section-labs.json` `links` 共 **46** 条，secId 仅 WL/HX/SW 前缀，**含 YW 的记录 0 条**；另独立检索 `应用/data/labs.js` 全文 `YW` 命中 0 | `内容/learning/section-labs.json` L4（`"links": [`）、L6 起 secId 列表（无 YW）；`应用/data/labs.js` L1 全文检索 0 命中 | **属实** |
| 6 | 证据：`node 回执/P-210/check-four-subjects.mjs` PASS | 本次只读重跑：exit code **0**，stdout 为 `PASS 四科学习节只读样板：map 四节存在；HX-1-2=9 全待修、SW-1-2=5 全待修；语英 0 条如实；实验挂接有据`。但脚本断言范围不含 YW/YY 深链、九面、运行卡字段（见 A-05） | 运行输出见第六节；脚本断言 `体系/回执/P-210/check-four-subjects.mjs` L14-20，PASS 行 L22 | **PASS 属实，但证据范围有限**（A-05） |
| 7 | 下一棒：P-402/P-401 补语文题型/客观小样；P-207/P-202 接题型入口；P-208 扩阶段 scope 后再入排程 | 与外部数据一致：题型/客观确为 0（见 #4 与 P-209 G01/G02）；阶段 scope 现仅 SX-4-4/WL-3-4（共享样板 L14）；P-205 正式 v1.1 已给 YW 四条深链与复评条件，回执未提 P-205（状态 nextAction 反提 P-205，见 A-02(a)） | `体系/回执/P-210/20261229-第二波四科学习节样板.md` L7、L14；`体系/回执/P-209/六科九面样板数据-v0.1.json` L199-214；`体系/回执/P-205/unitId-targetId-map.v1.1.json` L1224-1230 | 方向属实；owner 列表与状态不一致（A-02a） |
| 8 | 阻塞：无 | 状态 `blockedBy=[]`（P-211.json L8）。外部缺口均为「待外部 owner」而非当前执行阻塞，与「暂无可做项」表述相容；但「无可做项」仅在不补运行卡的前提下成立——补卡本身在 P-211 写权内（见第五节） | `体系/状态/P-211.json` L7-8；冻结写权 `体系/回执/P-210/边界与接口冻结.md` L21 | 部分成立（忽略了可自行补卡的工作，见 G-YW-01/02） |

### 2.2 P-213 英语（YY-0-2）

回执：`体系/回执/P-213/20261229-P213首棒-只读样板回执.md`（7 行，617 字节）
状态：`体系/状态/P-213.json`（status=`进行中`，updatedAt=2026-12-29，lastReceipt 见下）

| # | 回执/状态声明（原文要点） | 实际核对结果 | 证据路径#字段（行号） | 判定 |
| --- | --- | --- | --- | --- |
| 1 | 首棒回执存在；状态 `lastReceipt` 指向该回执 | 文件存在（617B）；`P-213.json` L10 `"lastReceipt": "回执/P-213/20261229-P213首棒-只读样板回执.md"`，文件存在 | `体系/回执/P-213/20261229-P213首棒-只读样板回执.md` L1；`体系/状态/P-213.json` L10 | **属实** |
| 2 | `status=进行中`；workItems 现状 | status=`进行中`（L4）；`blockedBy=[]`（L8）、`focus=[]`（L9）；E01—E04（L11-36）**全部 `待启动`**：E01 题型/词汇/阅读写作入口映射、E02 必背/词汇证据、E03 首个学习节样板试跑、E04 缺口清单 | `体系/状态/P-213.json` L4、L8-9、L11-36 | 现状如实；进度同步问题同 A-02(b) |
| 3 | 选 `YY-0-2 Reading and Thinking`（First Impressions），核对 `map.js` 书→节与语篇节点；样板称「`YY-C0` 第二节，含语篇节点」 | 节存在：`YY-C0 WELCOME UNIT` 下第 2 节（sectionIndex=1/6，首节 YY-0-1，第二节即 YY-0-2），title=`Reading and Thinking`，file=`英语/节-0-2-Reading and Thinking.md`；**7 个节点**，首节点「语篇：First Impressions（Han Jing's World）」 | `应用/data/map.js` L1（charOffset=56328；JSON 路径 `subjects[code=YY].chapters[id=YY-C0].sections[id=YY-0-2]`，`nodes.length=7`） | **属实** |
| 4 | `question-map` 无英语客观条目（如实 0） | 815 条中 **YY=0**（subject 与 secId 双口径均 0）；`counts.bySection` 无任何 `YY-*` 键 | `内容/learning/question-map.json` L4-18；独立 node 统计 `entries.filter(subject==='YY'||secId==='YY-0-2').length=0` | **属实** |
| 5 | 无实验挂接 | `section-labs.json` 46 条中含 YY 记录 **0**；`应用/data/labs.js` 全文 `YY` 命中 0 | `内容/learning/section-labs.json` L4 起；`应用/data/labs.js` L1 全文检索 0 命中 | **属实** |
| 6 | 证据：`node 回执/P-210/check-four-subjects.mjs` PASS | 本次重跑 exit 0，输出同 2.1 #6；脚本不覆盖英语深链/九面/运行卡字段（A-05） | 第六节；`体系/回执/P-210/check-four-subjects.mjs` L14-22 | **PASS 属实，证据范围有限**（A-05） |
| 7 | 下一棒：P-402/P-401 补英语题型/必背/客观小样；P-207 接题型与必背入口；P-208 扩 scope 后再入排程 | 与外部数据一致：YY 客观/题型为 0（#4；P-209 G01/G02）；scope 未含英语（共享样板 L14）；正式 v1.1 中 YY 四类目标全无配套，顶层 gap 给了复评条件（words 支持 `?q=` 或补 resources 后复评） | `体系/回执/P-210/20261229-第二波四科学习节样板.md` L8、L14；`体系/回执/P-209/六科九面样板数据-v0.1.json` L346-361；`体系/回执/P-205/unitId-targetId-map.v1.1.json` L1231-1237 | 方向属实；owner 列表与状态不一致（A-02a） |
| 8 | 阻塞：无 | `blockedBy=[]`（P-213.json L8）。同样存在「可自行补运行卡却写暂无可做项」的问题（G-YY-01/02） | `体系/状态/P-213.json` L7-8；冻结写权 `体系/回执/P-210/边界与接口冻结.md` L21 | 部分成立 |

### 2.3 深链逐条重算（正式 v1.1，只读）

数据源：`体系/回执/P-205/unitId-targetId-map.v1.1.json`（`schema=shouzhong/unit-target-map/v1` L2、`version=v1.1` L3、`draftKind="merged（正式 v1.1）"` L4、`status` L7；sha256 实测 `a12edbd44d692feb36c17411d54129d51fa1929a9267314f53f03cb4ba386297`，与 `体系/回执/P-200/proposals/20261230-P210六科学习运行只读对账-v1.1正式口径.md` L5 一致）。
全表 64 条状态分布实测：**可用 24 / 待修 25 / 待接 1 / 无配套 14**（与该提案 L5、L23 及文件内 `mergedChecks.totals` 一致）。

#### YW-1-1（4 条：可用 1 / 待修 0 / 待接 0 / 无配套 3；clickable=1；pairingState=`has_clickable`）

| # | targetType | targetId | params | status | owner（原文摘要） | 行号 | 证据要点（evidence 摘要） |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `lab` | `null` | `{}` | 无配套 | P-205（判定）/ P-402 内容治理 / P-317 外部拓展与实验目录（如需新增） | L565-574（unitId L565、type L566、id L567、status L571、owner L574） | section-labs.json 无任何 YW-* secId；labs.js 前缀仅 HX/SW/WL；zones/lab 无语文实验页 |
| 2 | `model` | `null` | `{}` | 无配套 | P-205（判定）/ P-303 图像数形 | L579-590（status L587、owner L590） | 模型演示 hashRoutes 仅化学/生物/物理模型与元素周期表，无语文模型；lab-app.js models 无语文条目 |
| 3 | `tool` | `null` | `{}` | 无配套 | P-205（判定）/ P-303 图像数形 / P-301 工具布局 | L595-607（status L604、owner L607） | tool-index.json 21 个工具无语文专用条目；topic-tools.js 仅专题级挂 YW-T-GD、无节级边；words/text 无节级参数消费 |
| 4 | `resource` | `"1"` | `{}` | **可用** | P-205 | L612-620（type L613、id L614、status L617、owner L620） | `应用/data/resources.js` 键 `1`：title=沁园春·长沙（站内检索）、platform=国家中小学智慧教育平台、usage=外链·站内检索、sectionId=YW-1-1（本次独立复核在 `应用/data/resources.js` L1 命中同一对象） |

#### YY-0-2（4 条：可用 0 / 待修 0 / 待接 0 / 无配套 4；clickable=0；pairingState=`no_pairing`）

| # | targetType | targetId | params | status | owner（原文摘要） | 行号 | 证据要点（evidence 摘要） |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `lab` | `null` | `{}` | 无配套 | P-205（判定）/ P-402 / P-317 | L625-634（status L631、owner L634） | section-labs.json 无 YY-*；labs.js 无 YY；无英语实验页 |
| 2 | `model` | `null` | `{}` | 无配套 | P-205（判定）/ P-303 | L639-650（status L647、owner L650） | 无英语模型条目 |
| 3 | `tool` | `null` | `{}` | 无配套 | P-205（判定）/ P-303 / P-301 | L655-667（status L664、owner L667） | 无英语专用工具；words 仅专题级挂 YY-T-YD；巧传成范 site/app.js 不消费 `?q=`，无节级直达 |
| 4 | `resource` | `null` | `{}` | 无配套 | P-402 内容治理 / P-205（判定） | L672-681（type L673、id L674、status L678、owner L681） | resources.js 211 条按 sectionId 索引，无 `YY-0-2`（YY 覆盖节为 YY-1-1…YY-5-7，不含 Welcome Unit）；本次独立检索 `应用/data/resources.js` L1 确认 `YY-0-2` 0 命中 |

> 说明：四行 `params` 实测均为 `{}`；`clickable` 仅「可用」行（YW resource #1）为 true，与 v1.1 L8 口径「仅 可用 clickable=true；无配套 targetId=null」一致。

### 2.4 P-209 九面数据核对

数据源：`体系/回执/P-209/六科九面样板数据-v0.1.json`

| 节 | summary 填充/缺口 | 明细 coverage | questionId（kind / 状态） | 结构性 gaps[] |
| --- | --- | --- | --- | --- |
| YW-1-1 | L40-42：`filled=9, gap=0`，`questionId="deepen-KK.v1.json#items[57]"` | L118-119 `filled:9 / gap:0`；节块起 L73；questionId L81；`questionStatus="quarantine（隔离区自编题，未准入）"`、`status="draft"`（L82-84） | `deepen-KK.v1.json#items[57]`，kind=`locator`（L82）。实体已核：`内容/quarantine/quiz/deepen-KK.v1.json` 存在，`items[57]` 标题「沁园春长沙名句默写」，字段为 `title/text/ans/meta`（无独立 id），meta 标「自编题…已核…科目: 语文」 | G01 `no-question-map-entry`（L199-202，returnTo P-402/P-401/P-206）；G02 `no-types-definition`（L205-208，P-206/P-402）；G03 `candidate-in-quarantine`（L211-214，P-400 准入/P-206） |
| YY-0-2 | L45-47：`filled=9, gap=0`，`questionId="QJ-YY-YD-002-01"` | L264-265 `filled:9 / gap:0`；节块起 L219；questionId L227；`questionStatus="quarantine（隔离区，未准入）"`（L228-230） | `QJ-YY-YD-002-01`，kind=`bank-id`（L228）。实体已核：`内容/quarantine/quiz/quiz.json` 存在，该 id 位于题对象 `no` 字段；`bid=YY-B02`、`s=英语`、`bn=阅读理解`、`dim=高考·阅读`、`lv=易`、`src=英语必修第一册 PDF p.10`，`type=单选` | G01 `no-question-map-entry`（L346-349）；G02 `no-types-definition`（L352-355）；G03 `candidate-in-quarantine`（L358-361，P-400/P-206） |

- 两节 `sectionStats.questionMap.count=0`、`types.defined=false/count=0`、`labs=[]`、`examChain.intentForSample=false`（YW sectionStats L92-117，`defined` 在 L107；YY sectionStats L238-263，`defined` 在 L253），与 question-map/section-labs 独立统计一致。
- **解读提示（重要）**：`coverage.gap=0` 仅表示九个面的字段文本均已填（且多为隔离区样题驱动的结构验证）；`gaps[]` 的 G01-G03 才是题目—题型—准入层面的真实缺口。不得把「9/0」读作「该节已有可学客观题/已准入」。

---

## 三、差异清单

> 级别口径：高＝事实错误或阻断验收；中＝口径/交付物不合规、可能误导后续验收或催办；低＝表述、状态同步、旁证勘误类。

| 编号 | 级别 | 差异/问题 | 证据（路径#字段/行号） | 归口建议 |
| --- | --- | --- | --- | --- |
| **A-01** | **中** | **首棒未交付冻结 §4 要求的每科「学习节运行卡 v1」**。§4 规定「每科首棒至少交付一份运行卡（可机读 JSON 或同构 Markdown 表格）」，固定字段 `schema/subject/sectionId/title/book/unit/nodes/types/links/evidence/gaps/sourceRefs`，且「交付位置：`回执/<项目号>/`」。实测 P-211、P-213 目录递归各只有 1 个 7 行回执（无 JSON/MD 卡、无缺口表、无校验脚本）；样板内容寄居在 P-210 共享文件的一行表格 + 一段共用路径中（`20261229-第二波四科学习节样板.md` L7-8、L12-14），字段不全、links 无逐条四要素、gaps 无 `impact/nextCheck`、交付位置也不在本科目录。同群第一波 P-212/P-214 已在各自目录交付独立同构样板卡（`回执/P-212/数学学习节样板-SX-4-4.md`、`回执/P-214/物理学习节样板-WL-3-4.md`），第二波两科形态不一致。 | 冻结要求 `体系/回执/P-210/边界与接口冻结.md` L52-84（字段 L56-80、状态枚举 L82、路径六步 L83、位置/文件数 L84）；现状目录：`体系/回执/P-211/`、`体系/回执/P-213/` 仅回执；共享表 `体系/回执/P-210/20261229-第二波四科学习节样板.md` L5-14；参照 `体系/回执/P-212/数学学习节样板-SX-4-4.md` L1-41 | **P-211/P-213 补卡**（主责，写权仅限本科回执目录与状态文件，冻结 L21）；**P-210 统筹验收**；P-200 复核销项 |
| **A-02** | 低 | **状态与回执的 owner 列表、workItems 进度不同步**。(a) `P-211.json` L7 nextAction 列「P-402/P-401/**P-205**/P-208」，回执 L6 列「P-402/P-401、**P-207/P-202**、P-208」——状态多 P-205（正式 v1.1 已交，语英无待修/待接行，已非等待项）、少 P-207/P-202；P-213 同构（`P-213.json` L7 多 P-205、少 P-207；回执 L6 为 P-402/P-401、P-207、P-208）。(b) 两科 E01—E04 全部 `待启动`（P-211.json L11-36、P-213.json L11-36），但首棒只读样板已交、P-209/P-210 已产出 E04 缺口素材，状态无「进行中/待验收」过渡（未自行标完成是对的，但停在「待启动」不能反映已交棒）。 | `体系/状态/P-211.json` L7、L11-36；`体系/状态/P-213.json` L7、L11-36；`体系/回执/P-211/20261229-P211首棒-只读样板回执.md` L6；`体系/回执/P-213/20261229-P213首棒-只读样板回执.md` L6 | P-211/P-213 状态维护（P-210 统筹复核）；验收前不得标「完成」，建议标「进行中/待验收」并对齐 owner |
| **A-03** | **中** | **旧校验脚本与 P-210 状态仍停留在 50 条旧口径，未切正式 v1.1（六节 52 条）**。`check-p210-reconcile.mjs` L9-11 仍读旧 v1（25 条）+ 四科草案（37 条），L24-28 断言总数 50、可用 19/待修 17/待接 1/无配套 13；本次运行 PASS（exit 0）。`状态/P-210.json` L7 nextAction 同样写「六节 links=50 可用19/待修17/待接1/无配套13」。正式 v1.1（64 条；六节 52＝21/17/1/13）已由 P-200 2026-12-30 口径提案确认，且提案 L11、L66 明确「脚本切换为 P-210 下一棒、本草案未改脚本」。**对语英两科无数字影响**：YW 4：1/0/0/3、YY 4：0/0/0/4 在旧草案与正式 v1.1 中完全相同；50→52 仅 SX-4-4 新增资源 #51、#199 两条可用（v1.1 L8、L12-15、L22-23；`mergedChecks.byUnit.SX-4-4`）。另：P-210 对账表（2026-12-29）L11-12 语英行数字与正式一致，但其 L4 声明的依据仍是「v1 + v1.1-draft」，非现行正式 v1.1。 | 脚本 `体系/回执/P-210/check-p210-reconcile.mjs` L9-11、L24-29、L35；`体系/状态/P-210.json` L7、L13；旧对账表 `体系/回执/P-210/20261229-P210-六科样板对账表.md` L4、L11-12、L17、L19；正式口径 `体系/回执/P-200/proposals/20261230-P210六科学习运行只读对账-v1.1正式口径.md` L5、L11、L17-23、L60、L66；正式映射 `体系/回执/P-205/unitId-targetId-map.v1.1.json` L3-8、L565-683 | **P-210**（有写权时迁移脚本基线为 52/21/17/1/13 并纳入正式 v1.1 校验）；P-200 验收；本次冻结期不代改 |
| **A-04** | 低 | **状态词与 `pairingState` 混用**。P-210 对账表 L12 写「YY-0-2 4：0/0/0/4（no_pairing）」，其中 `no_pairing` 不是冻结 §4 L82 允许的 link `status` 四词（可用/待修/待接/无配套），而是正式 v1.1 `mergedChecks.byUnit["YY-0-2"].pairingState`（单元配对态）；该节 4 行 link 的 `status` 均为「无配套」（L631、L647、L664、L678）。YW 行 `pairingState=has_clickable`（因 resource #1 可用）。建议对账表把「状态四态」与「单元 pairingState」分列，避免误读为第五种状态。 | `体系/回执/P-210/20261229-P210-六科样板对账表.md` L11-12；`体系/回执/P-205/unitId-targetId-map.v1.1.json` L625-683 及 `mergedChecks.byUnit.YY-0-2.pairingState="no_pairing"`（JSON 字段路径）；枚举 `体系/回执/P-210/边界与接口冻结.md` L82 | P-210/P-205（对账表再版时标注） |
| **A-05** | 低 | **回执「check-four-subjects PASS」的证据范围易被外推**。该脚本 L14-20 仅断言：四节 id 出现在 map.js、HX-1-2=9 条全 needs-repair、SW-1-2=5 条全 needs-repair、YW/YY 在 question-map 为 0、3 个实验 labId 存在；**不校验** YW/YY 深链四态分布、P-209 九面、运行卡字段、resources/labs 实体内容。PASS 本身属实，但不能作为「语英样板完整合规」的证据。 | `体系/回执/P-210/check-four-subjects.mjs` L9-22；回执 `体系/回执/P-211/20261229-P211首棒-只读样板回执.md` L5、`体系/回执/P-213/20261229-P213首棒-只读样板回执.md` L5 | P-211/P-213 回执补一句校验范围说明；P-210 后续可把深链/运行卡校验并入脚本（与 A-03 同批） |
| **A-06** | 低（旁证，不影响语英） | **P-200 正式口径提案对 WL-3-1 的附注条数/分布与正式 v1.1 不符**。提案 L25 称「另含 WL-3-1 的 8 条（5 可用 / 3 待修 / 0 待接 / 0 无配套：lab-anchor、lab-phy、lab-catalog、graph、formula 待修，resources #19/#66/#67）」；实测正式 v1.1 中 WL-3-1 **12 条：3 可用 / 8 待修 / 0 待接 / 1 无配套**（`mergedChecks.byUnit.WL-3-1` 同值；旧 v1 `unitId-targetId-map.json` 中 WL-3-1 同为 12 条）。其括号内列举的 5 个工具/锚点 + #19/#66/#67 三资源恰为 8 条**待修**，疑把「8 待修」误写成「8 条（5 可用/3 待修）」。该节不属于 P-210 第二波六节，**不影响六节合计 52 与语英结论**，但可能误导 P-301 等催办条数。 | `体系/回执/P-200/proposals/20261230-P210六科学习运行只读对账-v1.1正式口径.md` L25；`体系/回执/P-205/unitId-targetId-map.v1.1.json` `links[unitId=WL-3-1]`（12 行）与 `mergedChecks.byUnit.WL-3-1`；旧 v1 `体系/回执/P-205/unitId-targetId-map.json`（25 条：WL-3-4 10/SX-4-4 3/WL-3-1 12） | P-200/P-205 勘误附注（归口 P-205 数据主、P-200 提案人） |
| **A-07** | 低（旁证） | **正式 v1.1 文件自身版本措辞并存**：L4 `draftKind="merged（正式 v1.1）"`、L7 `status="v1.1 正式：7 节 64 条；现行 v1 并存保留"`，但 L8 `note` 仍写「本文件为合并草案，不覆盖 v1、不替代现行两份正式导出与第四棒增量草案；合入定稿归验收后/P-200」。数据行（64 条、hash、mergedChecks）自洽，仅状态措辞需在定稿时统一，避免下游误判能否作为唯一依据。 | `体系/回执/P-205/unitId-targetId-map.v1.1.json` L4、L7-8；P-200 口径提案 L5 已称「正式 v1.1」 | P-205/P-200（定稿/验收时统一） |

---

## 四、缺口清单（含 owner）

### 4.1 P-211 语文 YW-1-1

| 缺口编号 | 级别 | 缺口 | 现状证据 | owner（主/协同） | 解除/验收条件 |
| --- | --- | --- | --- | --- | --- |
| G-YW-01 | **中（结构性）** | 缺本科「学习节运行卡 v1」独立主文件，交付位置不符合冻结 §4 | `回执/P-211/` 仅回执 1 个文件（递归核实）；共享表仅 1 行（样板 L7） | **P-211**（P-210 统筹验收） | 在 `回执/P-211/` 交 1 份同构 Markdown 卡（参照 P-212 卡），≤3 个主文件、文件名不带版本号（冻结 L84）；P-210 验收字段齐全 |
| G-YW-02 | 中 | 运行卡固定字段不全：`schema`、`book/unit` 结构化、`nodes` 全量、`types` 计数、`links` 逐条、`evidence.objective/self`、`gaps` 三要素、`sourceRefs` | 共享表 L7 仅概括；book/unit 仅见 P-209 L75-76（语文·必修上册/第一单元）；nodes=7 在 map.js L1（offset 33717）与 P-209 `sectionStats.knowledgeMap.nodes=7`（L92 起）；types `defined=false,count=0`（P-209 L107）；links 明细在 v1.1 L565-623；`evidence` 无结构化字段；v1.1 顶层 gaps L1224-1230 有 1 条含 item/owner/impact/nextCheck，P-209 G01-G03 仅 detail/returnTo（L199-214） | P-211 汇编；P-205（links 权威）、P-209（九面/缺口）、P-207（导航）供数 | 卡内 11 个固定字段可机读或同构表格逐项有值/明确写「无」；links 四态与 v1.1 逐条一致；gaps 每行含 owner/impact/nextCheck；sourceRefs 给路径#锚点 |
| G-YW-03 | 低 | 六步运行路径未逐步标注提供方与「本样板是否已核」 | 共享样板 L14 仅写六步并点名 P-201（todayPlan）、P-204（回炉）、P-201 deferred；未标注 P-202/P-203/P-208 等提供方，也无「已核/未核」列 | P-211；P-201/P-202/P-203/P-204/P-208 接口确认 | 按冻结 L83 出「步骤—提供项目—本样板是否已核—证据」表；未核步骤明确标未核，不得写成已跑通 |
| G-YW-04 | **高（外部内容，非 P-211 写权可解）** | 语文客观题/题型从 0 起步，唯一九面样题在隔离区未准入 | question-map YW=0（L4-18）；types 无 YW-1-1（P-209 G02 L205-208）；`deepen-KK.v1.json#items[57]` 为隔离区自编题（P-209 L82-84、G03 L211-214；实体 meta 已核「自编题」） | **P-402** 内容生产 / **P-401** 准入 / **P-400** 隔离区准入裁定 / **P-206** 考法与 exam chain | 题型定义与客观小样入库并通过准入；隔离区题经 P-400 裁定前不得写入 `evidence.objective.sampleIds`；exam chain 接通（P-206/P-300） |
| G-YW-05 | 中（外部深链/入口/排程） | lab/model/tool 三类无配套，唯一可用目标是站外检索外链；题型/必背入口与阶段 scope 未就绪 | v1.1 L565-610 三行无配套（owner：P-402/P-317、P-303、P-303/P-301）；resource #1 可用（L612-623，外链·站内检索）；入口归 P-207/P-202（回执 L6；冻结 L41、L46）；scope 仅 SX-4-4/WL-3-4（共享样板 L14） | P-402/P-317/P-303/P-301（新增语文工具/模型/实验目录时）；P-207/P-202（入口）；**P-208**（扩 scope 后才能排程） | v1.1 gaps L1229 复评条件：P-303/P-317 增语文条目或 words 支持 `?q=` 后复评；P-208 阶段包纳入语文 scope；P-207/P-202 题型/必背入口可见且不混进页脚（P-211-E01 验收） |

### 4.2 P-213 英语 YY-0-2

| 缺口编号 | 级别 | 缺口 | 现状证据 | owner（主/协同） | 解除/验收条件 |
| --- | --- | --- | --- | --- | --- |
| G-YY-01 | **中（结构性）** | 缺本科「学习节运行卡 v1」独立主文件，交付位置不符合冻结 §4 | `回执/P-213/` 仅回执 1 个文件（递归核实）；共享表仅 1 行（样板 L8） | **P-213**（P-210 统筹验收） | 同 G-YW-01：`回执/P-213/` 交同构卡并通过 P-210 字段验收 |
| G-YY-02 | 中 | 运行卡固定字段不全（同 G-YW-02） | book/unit 见 P-209 L221-222（英语·必修第一册/WELCOME UNIT）；nodes=7（map.js L1 offset 56328；P-209 sectionStats L238 起）；types `defined=false,count=0`（P-209 L253）；links 明细 v1.1 L625-683（4 条全无配套）；顶层 gap L1231-1237 含四要素；P-209 G01-G03 L346-361 | P-213 汇编；P-205/P-209/P-207 供数 | 同 G-YW-02；resource 无配套须如实写「无」，不得硬凑外链 |
| G-YY-03 | 低 | 六步路径提供方/已核标注不全 | 共享样板 L14（同 G-YW-03） | P-213；P-201—P-204/P-208 接口确认 | 同 G-YW-03 |
| G-YY-04 | **高（外部内容）** | 英语客观题/题型/必背从 0 起步；唯一九面样题在隔离区未准入 | question-map YY=0（L4-18）；types 无 YY-0-2（P-209 G02 L352-355）；`quiz.json#QJ-YY-YD-002-01`（题对象 `no` 字段；bid=YY-B02 阅读理解，单选，src 必修一 p.10）在隔离区（P-209 L228-230、G03 L358-361） | **P-402** / **P-401** / **P-400** / **P-206** | 同 G-YW-04；准入前不得作 sampleIds；题型/必背内容按 P-402 计划补 |
| G-YY-05 | 中（外部深链/入口/排程） | lab/model/tool/resource **四类全无配套**（含资源区无本节条目）；题型/必背入口与 scope 未就绪 | v1.1 L625-683；resource 行 L672-681（resources.js 无 YY-0-2，YY 覆盖节不含 Welcome Unit；独立检索 0 命中）；顶层 gap L1231-1237（owner P-402/P-303/P-301，复评条件：words 支持 `?q=` 或补 resources sectionId=YY-0-2）；入口 P-207（回执 L6；冻结 L46）；scope 未含英语（样板 L14） | P-402/P-303/P-301（内容与 words 深链）；P-207（题型/必背入口）；**P-208**（scope） | 满足 v1.1 L1236 复评条件后重评四态；P-207 入口落地（P-213-E01）；P-208 扩 scope 后入排程 |

---

## 五、下一棒建议

> 前提：当前为 P-200 冻结期只读复核，P-200 口径提案明确本轮未改 P-210/P-211—P-216 状态与回执（提案 L3、L67）。以下「P-211/P-213 可做项」须在解冻或 P-210/P-200 有写权调度后，由对应子项目在自身写权内执行（冻结 L21：仅 `回执/<项目号>/` 与自己的 `状态/<项目号>.json`）。

### 5.1 P-211 语文（可做，不依赖外部内容生产）

1. **补运行卡**：在 `回执/P-211/` 新增 `YW-1-1-学习节运行卡.md`（文件名不带版本号；可参照 `回执/P-212/数学学习节样板-SX-4-4.md` 的同构表结构，但须补齐 §4 全部固定字段与 `schema=shouzhong/learning-run-card/v1` 标识）。
2. **直接引用已核数据，不得新造**：
   - 书/单元/节点：`应用/data/map.js` L1（offset 33717，YW-C1 第一单元第 1 节，7 nodes，全量照录）；
   - 题型/题量：question-map YW=0、types 未定义，`types=[]` 且注明「未定义」；
   - links：v1.1 L565-623 四条逐行落表（含 params=`{}`、status、owner、evidence 路径）；
   - evidence：`objective.mode="none"`、`sampleIds=[]`（隔离区题未准入，不得填入）；`self` 自评字段按「未核/无自评证据」如实标注，遵守自评不计掌握红线；
   - 九面：P-209 L73-214（9/0、questionId 与隔离区状态、G01-G03）；
   - gaps：合并 v1.1 顶层 gap L1224-1230（已有 impact/nextCheck）与 P-209 G01-G03（补 impact/nextCheck 两列），owner 照抄。
3. **运行路径表**：按冻结 L83 写六步，每步标提供项目（P-201/P-202/P-203/P-204/P-208）与「本样板是否已核」；未跑通的步骤标未核，不得写成链路已通（P-211-E03 验收要求今日→学习/背诵→收口→次日可见链路跑通，当前无运行证据，不能标完成）。
4. **状态同步**：更新 `状态/P-211.json`——`lastReceipt` 指向新卡；`nextAction` owner 与回执对齐（保留 P-402/P-401/P-207/P-202/P-208；P-205 映射已交正式 v1.1，可从「等待」改为「已供数」）；E04 可标「进行中/待验收」，其余 E01-E03 维持待启动或按实际进展标注，不自行标完成。
5. **回执补范围注记**（A-05）：说明 check-four-subjects.mjs 仅覆盖 map 存在性/题量/实验 id，深链与运行卡以本卡和 v1.1 为准。

### 5.2 P-213 英语（同构）

1. 在 `回执/P-213/` 新增 `YY-0-2-学习节运行卡.md`，字段要求同 5.1。
2. 数据来源：map.js L1（offset 56328，YY-C0 WELCOME UNIT 第 2 节，7 nodes，含 First Impressions 语篇节点）；v1.1 L625-683 四条「无配套」逐行落表（resource 亦为 null，不硬凑）；P-209 L219-362（9/0、`QJ-YY-YD-002-01` 隔离区、G01-G03）；v1.1 顶层 gap L1231-1237；question-map YY=0。
3. 六步路径与状态同步同 5.1（`P-213.json` L7/L10-36）；英语题型/词汇/阅读写作入口（P-213-E01）与必背/词汇证据（E02）在外部入口与内容就绪前不得标完成。
4. 回执补校验范围注记（A-05）。

### 5.3 外部 owner 催办项（按优先级）

1. **P-402 / P-401（高）**：语文、英语客观题与题型/必背/词汇内容从 0 补产并走准入（当前 question-map 两科均 0、types 未定义）；P-402 同时负责 v1.1 中语英无配套行的内容侧评估（语文资源/实验/模型、英语资源补齐）。
2. **P-400（高）**：裁定两道隔离区样题准入——`内容/quarantine/quiz/deepen-KK.v1.json#items[57]`（语文名句默写，自编）与 `内容/quarantine/quiz/quiz.json#QJ-YY-YD-002-01`（英语单选，bid=YY-B02）；准入前仅作九面结构验证，不得进 sampleIds/客观池。
3. **P-206（中）**：补 YW-1-1/YY-0-2 题型定义（types.json）与 `content/exam` chain（P-209 G02/G03；P-200 口径提案 L53）。
4. **P-207 / P-202（中）**：语文篇目/必背、英语题型/词汇/阅读写作的可见入口与学习节承接（P-211-E01、P-213-E01 验收要求不混进章节页脚）。
5. **P-208（中，排程前提）**：阶段包 `scope` 现仅 SX-4-4/WL-3-4（共享样板 L14），需扩到语英后两节才进入阶段排程；扩 scope 前 P-211/P-213 不自行排期。
6. **P-301 / P-303 / P-317（低，语英侧）**：v1.1 中语英**无待修/待接行**（只有「无配套」），当前不占用 R-01/R-02 等解锁优先级；仅在新增语文/英语学科工具、模型、实验目录或 words 支持 `?q=` 节级参数时按 v1.1 gaps L1229/L1236 复评。
7. **P-210（统筹，有写权时）**：① 将 `check-p210-reconcile.mjs` 从「v1+四科草案 50 条」切到正式 `unitId-targetId-map.v1.1.json`，基线改 **52（21/17/1/13）** 并纳入校验（P-200 提案 L66 已列）；② 更新 `状态/P-210.json` L7 nextAction 的 50 旧口径；③ 按 §4 验收 P-211/P-213 补卡（A-01）。
8. **P-200 / P-205（低，勘误）**：修正 P-200 提案 L25 的 WL-3-1 附注（A-06）；统一 v1.1 文件「正式/草案」措辞（A-07）。

---

## 六、只读运行命令与输出摘录

执行目录：`E:\高中系统工程\学业工作台\盘点\项目体系`（PowerShell 7.6.4，node v22.23.2）。以下命令均为只读运行，未产生任何文件写入（脚本本身只 `readFileSync`/`console.log`，无写操作；已人工审读 `check-four-subjects.mjs` L1-22 与 `check-p210-reconcile.mjs` L1-35 确认）。

### 6.1 `node 回执/P-210/check-four-subjects.mjs`

```text
PASS 四科学习节只读样板：map 四节存在；HX-1-2=9 全待修、SW-1-2=5 全待修；语英 0 条如实；实验挂接有据
EXITCODE=0
```

### 6.2 `node 回执/P-210/check-p210-reconcile.mjs`

```text
check-p210-reconcile: PASS 六节 links=50（可用19/待修17/待接1/无配套13），九面=54（有据52/缺口2）
EXITCODE=0
```

> 解读：两个脚本本次均 PASS，但 6.2 校验的是旧口径（v1 25 条 + 四科草案 37 条＝50；脚本 L9-11、L24-29），不读取正式 v1.1；正式 v1.1 六节为 52 条（21/17/1/13），见 A-03。

### 6.3 复核计算摘录（只读 `node -e`，结果供逐条追溯）

```text
v1.1 sha256: a12edbd44d692feb36c17411d54129d51fa1929a9267314f53f03cb4ba386297
ALL status dist: {"可用":24,"待修":25,"无配套":14,"待接":1}
YW-1-1 n=4 dist={"无配套":3,"可用":1}
YY-0-2 n=4 dist={"无配套":4}
WL-3-1 n=12 {"可用":3,"待修":8,"无配套":1}

question-map entries total: 815
by subject: {"HX":72,"SW":8,"SX":672,"WL":63}
YW(subject or secId): 0 ; YY(subject or secId): 0
section-labs links len: 46 ; links containing YW: 0 ; links containing YY: 0
labs.js 全文 YW|YY 命中：0（Grep count=0）
resources.js: YY-0-2 命中=false；YW-1-1 命中=true（键 "1"：沁园春·长沙，外链·站内检索，sectionId=YW-1-1）

map.js: YW-1-1 L1 charOffset=33717 chapter=YW-C1 第一单元 sectionIndex=0/7 nodes=7
        YY-0-2 L1 charOffset=56328 chapter=YY-C0 WELCOME UNIT sectionIndex=1/6 nodes=7

旧 v1 unitId-targetId-map.json: n=25 {"可用":6,"待修":14,"无配套":4,"待接":1}
  byUnit={WL-3-4:10, SX-4-4:3, WL-3-1:12}
四科草案 四科新节-unitId-targetId-map.v1.1-draft.json: n=37 {"无配套":10,"可用":16,"待修":11}
  byUnit={YW-1-1:4, YY-0-2:4, HX-1-2:16, SW-1-2:13}
```

### 6.4 未完成/无证据项声明

- 未运行任何会写入的命令；未修改两个 check 脚本（A-03 的脚本迁移仅为建议）。
- 未独立核验 `应用/data/labs.js` 的实验卡 id 清单结构（正则未匹配到 id 字段格式），语英「无实验」结论以 `section-labs.json`（46 条无 YW/YY）+ `labs.js` 全文 0 命中 + v1.1 行内 P-205 证据三方互证；如需实验卡实体级结论，建议 P-205/P-317 复核。
- 未对 P-212/P-214 运行卡做字段合规性完整审计（不在 map-A 范围）；仅以其文件存在与结构作为 P-211/P-213 补卡的形态参照。
- P-209 九面数据为 v0.1 冻结快照，本次只读引用，未核对其与 P-209 后续版本是否有更新（任务指定 v0.1）。
