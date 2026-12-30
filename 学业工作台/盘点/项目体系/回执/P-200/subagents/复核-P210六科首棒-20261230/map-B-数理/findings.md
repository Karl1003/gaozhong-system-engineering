# map-B 数理复核 findings · P-212 数学 SX-4-4 / P-214 物理 WL-3-4

- 复核日期：2026-12-30（冻结期只读复核，未改任何输入文件；唯一写入为本文件）
- 复核人：P-200 subagent `map-B-数理`（父级：解行相应-大项目）
- 复核性质：首棒回执/样板/校验脚本/状态与正式 v1.1 映射、P-209 九面、应用与内容只读数据的逐条对账
- 根路径缩写：
  - 【项】=`E:\高中系统工程\学业工作台\盘点\项目体系`
  - 【台】=`E:\高中系统工程\学业工作台`
  - 【P205】=【项】`\回执\P-205`；【P209】=【项】`\回执\P-209`；【P210】=【项】`\回执\P-210`；【P212】=【项】`\回执\P-212`；【P214】=【项】`\回执\P-214`；【P200】=【项】`\回执\P-200`
- 证据约定：`文件#字段` 或 `文件:行号`；JSON 压缩成单行的文件以解析后的字段路径引用，并注明物理行号（多为第 1 行）。凡本次未直接打开复验、仅转述 P-205 映射 `evidence` 字段的，均显式标注「转引 P-205」。

---

## 一、结论摘要

| 科 | 节 | 总判定 | 一句话结论 |
| --- | --- | --- | --- |
| P-212 数学 | SX-4-4「4.4 对数函数」 | **有差异（中）＋有结构缺口** | 题数 38（active 29/待修 9）、题型 T1—T5、`sx-log`/`VIS-SX-105`/`graph`/`formula`/`solve` 存在性、check exit 0 等**硬声明全部属实**；但样板写于正式 v1.1 落盘前（12-29 11:16 vs v1.1 15:21），**未覆盖正式 v1.1 的 5 条映射（可用 2/待修 2/待接 1/无配套 0，含新增资源 #51/#199）**，且把 `graph`/`formula` 的状态由「待修」误标为「待接」、「P-315 无已落盘实现」表述已过时；运行卡 §4 字段不齐、状态 workItems 全为「待启动」。无高危造假。 |
| P-214 物理 | WL-3-4「4 力的合成和分解」 | **有差异（中）＋有结构缺口** | 7 题全 `needs-repair`（T1=1/T2=4/T3=2，均 missing-answer+missing-solution）、`WL-3-4→WL-06` 实验链、`labs.js` WL-06、P-205 导出 10 条（3/4/0/3）与 check exit 0 **均属实**，且 WL-3-4 在 v1→v1.1 **零变化**；但样板把 2 条「待修」（lab-phy/lab-catalog）与 3 条「无配套」（lab-model/graph/formula 候选）合并标成「待接」（正式口径待接=0），未逐条列 10 行，漏列 `#equilibrium` 锚点行与资源 #71 待修行；运行卡 §4 字段不齐、workItems 未回写、未消费九面 7/2（缺处理路径、核心判断依据）。无高危造假。 |

- **差异合计 12 条：高 0 / 中 7（B-01—B-07）/ 低 5（B-08—B-12）；最高级别＝中。**
- 共性结构缺口：两科样板均非《边界与接口冻结.md》§4 要求的同构「学习节运行卡 v1」（缺 `schema`、结构化 `nodes/types/evidence/sourceRefs`，`links` 未逐条、运行路径未逐步标注提供方与核验状态）；两科 `状态/P-21x.json` 的 E01—E05 仍全部「待启动」，与回执「E01/E05 已交、E02/E04 部分、E03 未完成」不一致。
- 脚本侧：`check-math-sample.mjs`、`check-physics-sample.mjs`、`check-p210-reconcile.mjs` 本次只读运行**均 exit 0**；但前两者只校验关键词/题数/目标存在/owner 字符串，不校验映射一致性与运行卡 schema；P-210 脚本仍跑**旧口径 50 条（19/17/1/13）**，不能作为正式 v1.1「52 条（21/17/1/13）」的验收证据（P-200 12-30 草案已记录迁移计划，本次按只读约束未改）。
- 九面：SX-4-4 实测 **9/0**、WL-3-4 实测 **7/2**（缺「处理路径」「核心判断依据」），与 P-210 对账表、P-200 v1.1 正式口径一致；**两科样板正文与回执均未引用九面数字**（无声明可判伪，属未消费）。

---

## 二、逐科声明—事实对照表

### 2.1 P-212 数学 SX-4-4

| # | 声明（出处） | 实际（只读复核） | 证据路径#字段/行号 | 判定 |
| --- | --- | --- | --- | --- |
| M1 | 回执存在；`lastReceipt` 可解析（回执首行/状态） | 回执文件存在（835B，2026-12-29 11:16）；`P-212.json.lastReceipt="回执/P-212/20261229-P212首棒-回执.md"`，相对【项】可解析 | 【P212】`20261229-P212首棒-回执.md:1-7`；【项】`状态/P-212.json:10` | 属实 |
| M2 | 状态 `status=进行中`；workItems 现状（回执未称已回写状态） | `status="进行中"`（行4）；`updatedAt=2026-12-29`（行5）；**E01—E05 全部 `status="待启动"`**（行16、22、28、34、40），与回执「E01 已交/E02 部分/E03 未完成/E04 部分/E05 已交」（样板:41）不一致 | 【项】`状态/P-212.json:4,11-42`；【P212】`数学学习节样板-SX-4-4.md:39-41` | **不一致（B-06，中）** |
| M3 | `question-map.json` SX-4-4 共 **38 条：active 29 / needs-repair 9**（回执:5；样板:10；check 断言） | 实测 38 条：`active=29`、`needs-repair=9`；9 条待修 `statusDefects` 均为 `["missing-answer","missing-solution"]`（id：TEXTBOOK-B-SX-413/429/434、TEXTBOOK-SX-60、TEXTBOOK-B-SX-421/435/438/446、TEXTBOOK-SX-62） | 【台】`content/learning/question-map.json#entries[].secId=SX-4-4`（全文件 815 条；TEXTBOOK-SX-57 在行 7633、TEXTBOOK-SX-61 在行 8098）；统计由 node 只读复算 | 属实（但样板未写 9 条缺陷类型，见 B-12） |
| M4 | 题型 T1=2/T2=11/T3=9/T4=12/T5=4，五题型齐全（样板:11） | 实测 `typeId` 分布完全一致：SX-4-4-T1=2、T2=11、T3=9、T4=12、T5=4（合计 38，算术自洽）；九面 `sectionStats.types.defined=true,count=5` 且含五类名称 | question-map 同上；【P209】`六科九面样板数据-v0.1.json#subjects[SX-4-4].sectionStats.byType/types`（SX 对象起于行 366） | 属实（仅总数，未给各题型 active/repair 拆分，见 G-03） |
| M5 | 25 道 P-203 候选（choice 17/fill 8），`reviewStatus=待核`（样板:12） | question-map 两节 45 条记录**均无 `reviewStatus` 字段**（统计缺失=45/45）；该候选属 P-203 交付，本次按只读约束未展开归档文件，**在本次取证范围内无证据**，不判真伪 | question-map `entries[]` 字段集合：`id,source,subject,secId,typeId,level,reason,knowledge,status,statusReason,statusUpdatedAt,statusDefects`（无 reviewStatus） | 无证据（需 P-203 回执；见 G-05） |
| M6 | L0 教材 `TEXTBOOK-SX-61` 已核（人教A版必修一 p140/PDF p147）（样板:13） | question-map 存在 TEXTBOOK-SX-61（行 8098），`secId=SX-4-4`；页码/PDF 页属教材实体核对，本次未打开 PDF，**页码部分无证据** | question-map:8098 | 题存在属实；页码未复验 |
| M7 | 深链 `figure sx-log`，证据 `应用/data/figures.js` 含 `sx-log` 且锚 `SX-4-4`（样板:19；回执:5） | 属实：`window.WB_FIGURES`（figures.js 行 2 压缩）解析得 `sx-log`：`file=sx/sx-log.svg`、`title=对数函数`、`secId="SX-4-4"`、`kind=concept` | 【台】`应用/data/figures.js:2`（`#sx-log.secId`） | 存在性属实；但未进入 P-205 正式 links，且未验证学习节直达路由（B-08） |
| M8 | `SX-C-1225 → VIS-SX-105`，crosswalk 两条均存在（样板:20） | 属实且互指：crosswalk 行 293-308 为 `anchor=SX-C-1225`、`modelIds=["VIS-SX-105"]`、name「对数函数图像」；行 858-874 为 `id=VIS-SX-105`、`conceptRefs=["SX-C-1225"]`；**但该模型自身 `status="总台独立验收通过（2026-11-22）·待用户终判接入·可预览"`（行 873）** | 【台】`content/indexes/model-tool-crosswalk.v1.json:294-300,859-873` | 存在性属实；标「可用」证据链不完整（B-08） |
| M9 | 工具 `graph`/`formula`/`solve` 均存在；`openTool` 只收 id/opts.view，需 `sectionId` 参数（样板:21） | 三工具均在 tool-index：`graph status=reference, embed=(无)`、`formula status=active, embed=(无)`、`solve status=active, embed=(无)`；`openTool` 参数形态转引 P-205 v1.1 `evidence`（app.js:1044-1057、1046），本次未读 app.js 源码行，标注「转引 P-205」 | 【台】`content/indexes/tool-index.json#tools[graph/formula/solve]`；【P205】`unitId-targetId-map.v1.1.json#links[SX-4-4 graph/formula].evidence`（行 319-349 区间） | 存在性属实；**状态标注错误**：v1.1 中 graph/formula＝**待修**（参数缺失的已存在目标），样板合并标「待接」；`solve` 在 v1/v1.1 均无映射行（B-02） |
| M10 | P-315 数学演示「无已落盘实现」，状态待接（样板:22；缺口表:36） | **表述与事实不符且已过时**：`应用/zones/lab/数学演示.html` 文件存在；`应用/zones/lab/plugin.json:135` hashRoutes 含 `#explog`（另见 :940/:966）；`应用/.../math-lab.js:31` `explog:{...route:'#explog'}`。正式 v1.1 该行＝`lab-anchor 数学演示.html#explog`，状态**待接**，理由是 tool-index/registry 无「数学演示」条目、工具入口未登记（owner P-301 R-06/P-315 保锚点）。另：P-315 已于 2026-12-29 11:30 交第一棒回执（晚样板 14 分钟），其中含 audit 与 `lab-math-registry-entry.json` 草案，**未改 registry.json** | 【P205】`unitId-targetId-map.v1.1.json:350-364`（#explog 行）；【台】`应用/zones/lab/plugin.json:135`；`math-lab.js:31`；【项】`状态/P-315.json:4,10`；【P315】`回执/P-315/20261229-第一棒-数学演示-回执.md:1-12` | **部分不属实/过时（B-03，中）**；「待接」状态与 v1.1 一致但理由应是「缺工具登记」而非「无实现」 |
| M11 | `section-labs.json` 无 SX-4-4 实验链接（样板:23，lab＝无配套） | 属实：该文件 45 条 links 仅 WL/HX/SW 三科，无任何 `secId=SX-*` 行（全文行 4-358） | 【台】`content/learning/section-labs.json:4-358` | 事实属实；但 P-205 v1.1 对 SX-4-4 **无「无配套」行**（口径为匹配即列/错挂不立行），样板自行立「无配套」结论，未与映射口径对齐（B-01） |
| M12 | SX-4-4 的 map.js 定位（SKILL 步骤要求核对书→单元→节；样板抬头给了 book/unit） | 实测 `应用/data/map.js`（行 1 单行 `window.WB_MAP`）：`subjects[SX].chapters[SX-C4 第四章 指数函数与对数函数].sections[SX-4-4]`，`no="4.4"`、`title="4.4 对数函数"`、`file="数学/节-4-4-对数函数.md"`，**nodes 7 个**（y=logₐx 定义、a>1 递增、0<a<1 递减、过定点(1,0)、定义域(0,+∞)、反函数、关于 y=x 对称），另有 `up/down/errors` | 【台】`应用/data/map.js:1`（解析字段 `subjects[SX].chapters[SX-C4].sections[SX-4-4]`） | 节定位属实；样板未引用章节 id SX-C4 与 7 节点（G-02） |
| M13 | 回执称 check 退出码 0（回执:5） | 本次只读运行 `node 【P212】\check-math-sample.mjs` → stdout `PASS 数学学习节样板 SX-4-4：38 题（active 29/待修 9），深链存在，缺口有归属`，**EXIT=0** | 见第六节 | 属实（但覆盖浅，G-09） |
| M14 | 样板对齐 P-205 映射（回执:4 称「深链目标表」；SKILL sourceRefs 指向 v1） | 样板正文**未出现** `unitId-targetId-map` 文件名、版本号、`#51`/`#199`、`#explog`、`v1.1` 字样（全文关键词检索 0 命中）；其深链表为自建 5 行（figure/crosswalk/tool 合并/demo/lab）。SKILL.md:6 的 sourceRefs 仍写旧版 `回执/P-205/unitId-targetId-map.json`（v1） | 【P212】`数学学习节样板-SX-4-4.md:15-23`；`skills/sz-shuxue-learning-run/SKILL.md:6` | **口径差（B-01，中）** |

### 2.2 P-214 物理 WL-3-4

| # | 声明（出处） | 实际（只读复核） | 证据路径#字段/行号 | 判定 |
| --- | --- | --- | --- | --- |
| W1 | 回执存在；`lastReceipt` 可解析（回执首行/状态） | 回执存在（798B，2026-12-29 11:16）；`P-214.json.lastReceipt="回执/P-214/20261229-P214首棒-回执.md"` 可解析 | 【P214】`20261229-P214首棒-回执.md:1-7`；【项】`状态/P-214.json:10` | 属实 |
| W2 | 状态 `status=进行中`；workItems 现状 | `status="进行中"`（行4）；**E01—E05 全部「待启动」**（行16、22、28、34、40），与回执「E01 已交/E02 部分/E03 未完成/E04 部分/E05 已交」（样板:40）不一致 | 【项】`状态/P-214.json:4,11-42`；【P214】`物理学习节样板-WL-3-4.md:38-40` | **不一致（B-06，中）** |
| W3 | `question-map.json` WL-3-4 **7 条全部 needs-repair**，T1=1/T2=4/T3=2，含 missing-answer/missing-solution（回执:5；样板:10） | 实测 7 条均 `needs-repair`；`typeId`：WL-3-4-T1=1、T2=4、T3=2；7 条 `statusDefects` 均为 `["missing-answer","missing-solution"]`（TEXTBOOK-WL-143—149；WL-143 在行 13576、WL-149 在行 13678） | 【台】`content/learning/question-map.json#entries[].secId=WL-3-4` | 属实 |
| W4 | `node-card.json` WL-3-4.nodes={}；map 中 nodes=0（样板:11） | 两处均属实：`content/learning/node-card.json#sections["WL-3-4"].nodes={}`（该文件 `counts.nodes=327/withCards=231/empty=96`，sections 58 个）；`应用/data/map.js` 解析 `WL-C3 第三章 相互作用——力 / WL-3-4` 的 `nodes.length=0`（`file=物理/节-3-4-力的合成和分解.md`） | 【台】`content/learning/node-card.json#sections.WL-3-4`；`应用/data/map.js:1` | 属实（但未按运行卡 `nodes:[]` 字段同构书写，G-02） |
| W5 | `section-labs.json` WL-3-4→WL-06「验证力的平行四边形定则」，`nodeIds=[]`（样板:12） | 属实：links 第 38-43 行 `{secId:"WL-3-4", labId:"WL-06", nodeIds:[], note:"验证力的平行四边形定则"}`（nodeIds 在行 41） | 【台】`content/learning/section-labs.json:38-43` | 属实 |
| W6 | `labs.js` 含 WL-06（回执:5；样板:18） | 属实：`应用/data/labs.js:311` `"id":"WL-06"`（title 行 314；`lab` 块行 333-359）；目录项另见行 2999-3008；行 4192 另有引用 | 【台】`应用/data/labs.js:311-360,2999-3008,4192` | 属实 |
| W7 | 分步演示 `#WL-06`、实验目录 `#exp-WL-06` 为「可用（按 P-205 导出）」（样板:19） | 导出件【P205】`给-P212-P214-学习节links.json`（generated 2026-12-28，`version=v1`、`sourceMapVersion=v1`，行 3-7）WL card `summary` 行 28＝`total10/可用3/待修4/待接0/无配套3/clickable3`；`分步演示.html#WL-06` 行 52-61、`实验目录.html#exp-WL-06` 行 63-73 均 `status=可用,clickable=true`。应用侧 href 亦在 labs.js:346、352。**限制**：二者是经实验卡 WL-06 内按钮进入的二级链（labs.js:342-353），且 P-205 自陈 `plugin.json hashRoutes` 未登记这两个锚点（转引 P-205 evidence；本次直接 grep `plugin.json` 仅见 `#equilibrium`(行33) 与 `#exp-WL-01`(行193)，**未见 `#exp-WL-06`/`#WL-06` 登记**，与该声明一致） | 【P205】`给-P212-P214-学习节links.json:28,52-73`；【台】`应用/data/labs.js:342-353`；`应用/zones/lab/plugin.json:33,193` | 可用判定与导出一致；但样板未说明二级路径与 hashRoutes 未登记缺口（B-09，低） |
| W8 | 工具行 `lab-phy/lab-model/graph/formula/lab-catalog` 存在、直达参数未接，整体标「待接（P-301/P-302/P-303/P-312）」（样板:20） | 工具均存在：tool-index `lab-phy active embed=zones/lab/物理演示.html`、`lab-model active embed=zones/lab/模型演示.html`、`lab-catalog active embed=zones/lab/实验目录.html`（graph/formula 见 M9）。**但正式 v1.1（与 v1 完全相同）逐条状态为**：`lab-phy`=**待修**（行 243-257，hash `#equilibrium` 透传缺失，owner P-301）、`lab-catalog`=**待修**（行 258-273，owner P-301）；`lab-model/graph/formula` 是 3 条 `targetId=null` 的**无配套**行（行 274-305，`suggestedTargets` 分别为 lab-model/graph/formula，禁止渲染入口）；全节**待接=0**。另：P-302 状态为「工具推荐/降级文案」（【项】`状态/P-302.json:7,12-40` E01-E05），并非 hash 透传 owner，样板 owner 列偏宽（B-11） | 【P205】`unitId-targetId-map.v1.1.json:170-318`（WL 10 行，对象起始 170/183/198/213/228/243/258/274/290/306）；`给-P212-P214-学习节links.json:74-131`；tool-index.json | **状态合并标注错误（B-04，中）**；owner 归口偏宽（B-11，低） |
| W9 | 「P-312 物理演示 直达 WL-06 模式｜无可用回执/状态｜待接」（样板:21） | 正式映射中 `物理演示.html#equilibrium` 为 **lab-anchor 待修**（v1.1 行 183-197；导出件行 41-51）：锚点真实存在（`plugin.json:33`、`labs.js:339,356`、`应用/zones/lab/物理演示.html` 文件存在），卡点是 openTool 不能带 hash（P-301 R-01/R-02）；且该锚点是「**共点力动态平衡（拓展）**」（labs.js:337 `visual.label`），**不是「力的合成」本体演示**。P-312 状态文件存在（进行中，updatedAt 2026-12-29），但其 `lastReceipt` 指向 P-300 第十三次接力（`回执/P-300/20261229-第十三次接力-狂暴模式实验室攻坚.md`），无 P-312 独立首棒回执——「无可用回执」在「无独立 P-312 回执」意义上成立，「无状态」不成立 | 【P205】`unitId-targetId-map.v1.1.json:183-197`；【台】`应用/data/labs.js:335-357`；`plugin.json:33`；【项】`状态/P-312.json:4,10` | **表述不准（B-05，中）**：应为「待修（hash 透传）＋拓展演示非本体」，非「待接/直达 WL-06 模式」 |
| W10 | 「其余 P-205 映射行：待修 4、无配套 3；summary 10 条 3/4/0/3」（样板:22） | 数字与正式 v1.1 完全一致（独立复算 WL-3-4：n=10，可用 3/待修 4/待接 0/无配套 3；v1→v1.1 该节 **0 增删改**）。但样板仅汇总，未逐条列 targetType/targetId/params/owner/evidence；4 条待修＝WL-06 之外的 `#equilibrium`(lab-anchor)、`lab-phy`、`lab-catalog`、资源 #71；样板正文**未出现 `#71`**。#71 实测 `应用/data/resources.js#71.sectionId="WL-2-4"`（错挂，P-402 变更清单 C-01 候选改挂 WL-3-4，未合入） | 【P205】`unitId-targetId-map.v1.1.json:170-318`（#71 在行 306-318）；`给-P212-P214-学习节links.json:132-142`；【台】`应用/data/resources.js#71`；【P205】`变更清单.md`（C-01，转引） | 汇总数字属实；逐条缺失且漏 #71（B-05，中；G-04） |
| W11 | 运行路径含「实验入口按 P-205 导出规则仅渲染 clickable=true 的 WL-06 行」（样板:26） | 与导出 `consumeRules` 一致：`仅 clickable=true 渲染（当前=status 可用）；待修/待接不跳转，按 E05 降级；无配套不显示入口，targetId 必须为 null`（导出件行 9-16）。注意：clickable=true 的实为 3 行（WL-06、#WL-06、#exp-WL-06，见行 28 `clickable:3`），样板措辞「WL-06 行」易被理解为仅 1 行 | 【P205】`给-P212-P214-学习节links.json:9-16,28` | 规则引用属实；措辞不精确（低，并入 B-09） |
| W12 | 回执称 check exit 0（回执:5） | 本次运行 `node 【P214】\check-physics-sample.mjs` → `PASS 物理学习节样板 WL-3-4：7 题全待修，WL-06 存在，缺口有归属`，**EXIT=0** | 见第六节 | 属实（覆盖浅，G-09） |
| W13 | 样板标题「对齐 P-205 映射 v1 10 条」（样板:14） | 写作时点（12-29 11:16）正式 v1.1 尚未落盘（12-29 15:21），依据为 v1（12-28 20:37）与 v1 导出（12-28 18:52）；因 WL 两节版本无差异，**当前内容仍与正式 v1.1 同分布**，但文档未标注版本、未声明「v1.1 落盘后未复核」 | 时间戳：`unitId-targetId-map.json` 2026-12-28 20:37、`给-P212-P214-学习节links.json` 2026-12-28 18:52、`unitId-targetId-map.v1.1.json` 2026-12-29 15:21；【P214】样板:14 | 时点口径差（低，并入 B-01 同类；建议补版本注记） |

### 2.3 状态/回执/脚本总览（核对项 1、6）

| 项 | P-212 | P-214 | P-210（统筹旁证） |
| --- | --- | --- | --- |
| 回执文件 | 存在，835B，2026-12-29 11:16 | 存在，798B，2026-12-29 11:16 | `回执/P-210/20261229-P210-六科样板对账表.md`（状态 lastReceipt 指向它，【项】`状态/P-210.json:13`） |
| lastReceipt 可解析 | 是（`状态/P-212.json:10`） | 是（`状态/P-214.json:10`） | 是（`状态/P-210.json:13`） |
| status | 进行中（行4） | 进行中（行4） | 进行中（行4）；`nextAction`（行7）仍写**旧口径 50 条 19/17/1/13**，未更新为 v1.1 的 52/21/17/1/13（B-07） |
| workItems | E01—E05 全「待启动」（行11-42） | E01—E05 全「待启动」（行11-42） | E01 进行中、E02—E04 待启动（行14-39） |
| 本次 check exit | **0**（输出见第六节） | **0** | **0**（但脚本读旧 v1＋四科草案，断言 50，B-07） |

### 2.4 正式 v1.1 映射重算（核对项 3；独立 node 复算，sha256 与 P-200 草案一致）

- 正式文件：【P205】`unitId-targetId-map.v1.1.json`，`version=v1.1`、`updated=2026-12-29`、`status="v1.1 正式：7 节 64 条；现行 v1 并存保留"`；本次实测 sha256＝`a12edbd44d692feb36c17411d54129d51fa1929a9267314f53f03cb4ba386297`，与【P200】`proposals/20261230-P210六科学习运行只读对账-v1.1正式口径.md:5` 记录一致。
- 全表 64 条：**可用 24 / 待修 25 / 待接 1 / 无配套 14**；P-210 六节合计 **52 条：可用 21 / 待修 17 / 待接 1 / 无配套 13**（与 P-200 草案:23 一致）。
- v1→v1.1 diff（仅 SX-4-4/WL-3-4）：**SX-4-4 新增 2 条 resource 可用行（#51、#199），其余 3 行不变；WL-3-4 零变化。**

#### 2.4.1 SX-4-4 正式 v1.1 共 5 条（可用 2 / 待修 2 / 待接 1 / 无配套 0）

| # | targetType | targetId | params | status | clickable | owner（v1.1 原文摘要） | 证据/行号（v1.1 文件） |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | tool | `graph` | `{view:"math",preset:"log"}` | **待修** | false | P-303 图像数形（消费参数/预设）/ P-301 工具布局（透传；graph 登记） | 行 319-334；`evidence`：panel-graph.js 有 `data-graph-preset="log"`，但未见 graphView/preset 查询参数消费点；tool-index `tools[graph].status=reference`、无 embed |
| 2 | tool | `formula` | `{q:"对数函数"}` | **待修** | false | P-303 / P-301 | 行 335-349；`evidence`：moju-formulas.js 含「对数函数」等 3 条，tool-index active 无 embed；`openTool` 只收 id（app.js:1046，转引） |
| 3 | lab-anchor | `数学演示.html#explog` | `{hash:"#explog"}` | **待接** | false | P-301（登记工具/入口）/ P-315（保持 #explog 锚点） | 行 350-364；页面与锚点已存在，tool-index 21 个工具无「数学演示」条目 |
| 4 | resource | `51` | `{}` | **可用** | true | P-205 | 行 365-377；`应用/data/resources.js#51` 实测 `sectionId=SX-4-4`、title「4.4 对数函数（站内检索…）」、平台国家中小学智慧教育平台 |
| 5 | resource | `199` | `{}` | **可用** | true | P-205 | 行 378-391；`resources.js#199` 实测 `sectionId=SX-4-4`、title「对数函数 · 对数函数参考…」、平台数学乐 |

> 旧 v1（`unitId-targetId-map.json`，2026-12-28 20:37）SX-4-4 为 **3 条：可用 0 / 待修 2 / 待接 1 / 无配套 0**（graph、formula、#explog），与 P-205 导出件【P205】`给-P212-P214-学习节links.json:150` 的 `summary{total:3,可用:0,待修:2,待接:1,无配套:0}` 一致。
> **逐字核对提示**：P-212 样板文档自身**没有写过「3 条」或「0/2/1/0」分布数字**；该数字出自【P210】`20261229-P210-六科样板对账表.md:13`（「3：0/2/1/0」）与 P-205 v1 导出。样板用自建 5 行深链表表达，其状态字面为「可用 2（sx-log、VIS-SX-105）、待接 2（tool 合并行、demo）、无配套 1（lab）」，与 v1/v1.1 的 links 口径均不能直接对应（详见 B-01、B-02、B-08）。

#### 2.4.2 WL-3-4 正式 v1.1 共 10 条（可用 3 / 待修 4 / 待接 0 / 无配套 3）

| # | targetType | targetId | params | status | clickable | owner（v1.1 原文摘要） | 证据/行号（v1.1 文件） |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | lab | `WL-06` | `{}` | **可用** | true | P-205 | 行 170-182；section-labs.json:38-43＋labs.js:311 |
| 2 | lab-anchor | `物理演示.html#equilibrium` | `{hash:"#equilibrium"}` | **待修** | false | P-312（保锚点）/ P-301（hash 透传） | 行 183-197；锚点在 plugin.json:33、labs.js:339；语义为「共点力动态平衡（拓展）」非本体 |
| 3 | lab-anchor | `分步演示.html#WL-06` | `{hash:"#WL-06"}` | **可用** | true | P-205 | 行 198-212；labs.js:346；二级入口，plugin hashRoutes 未登记（转引＋本次 grep 佐证） |
| 4 | lab-anchor | `实验目录.html#exp-WL-06` | `{hash:"#exp-WL-06"}` | **可用** | true | P-205 | 行 213-227；labs.js:352；同上声明缺口 |
| 5 | tool | `lab-phy` | `{hash:"#equilibrium"}` | **待修** | false | P-301（入口透传 hash/from） | 行 228-242；tool-index active、embed 物理演示.html；openTool 不能带 hash（转引 app.js:1044-1057） |
| 6 | tool | `lab-catalog` | `{hash:"#exp-WL-06"}` | **待修** | false | P-301 | 行 243-257（注：行号以对象起始计，下同）；tool-index active、embed 实验目录.html |
| 7 | tool | `null`（suggested：`lab-model`） | `{}` | **无配套** | false | P-312（如需本体模型）/ P-303 | 行 258-273；模型演示物理模型仅 #efield/#cap/#deflect/#kinetic，无「力的合成/平行四边形/共点力」 |
| 8 | tool | `null`（suggested：`graph`） | `{}` | **无配套** | false | P-303 | 行 274-289；panel-graph 物理画像无矢量/平行四边形；graph 为 reference 无 embed |
| 9 | tool | `null`（suggested：`formula`） | `{}` | **无配套** | false | P-303 / P-301 | 行 290-305；moju-formulas 无「力的合成/正交分解/共点力」 |
| 10 | resource | `71` | `{}` | **待修** | false | P-402 内容治理/主线合入（变更清单 C-01） | 行 306-318；resources.js#71 实测仍 `sectionId="WL-2-4"`，合入并 rebuild 后转可用 |

> 旧 v1 同节 10 条与上表**逐行同状态同 targetId**（node diff：`onlyV1=[]`、`onlyV11=[]`）；P-214 样板引用的「v1 10 条 3/4/0/3」在正式 v1.1 下仍成立。

### 2.5 P-209 九面核对（核对项 4）

| 节 | 实测 filled/gap | 缺面与根因（九面文件） | 样板/回执是否一致 |
| --- | --- | --- | --- |
| SX-4-4 | **9 / 0**（【P209】`六科九面样板数据-v0.1.json#summary.bySection.SX-4-4` 行 49-53；subject 对象行 366 起，`coverage` 行 428-431；样例题 `TEXTBOOK-SX-57` 行 374，status active） | 无缺口；九面 `sectionStats.questionMap` 38（29/9）、`nodeCardNodes=7`、`labs=[]`，与本次复核一致 | **样板/回执未引用九面**（无数字可比对）；与 P-210 对账表:13「9/0」、P-200 草案:19 一致。属未消费，非矛盾（B-10） |
| WL-3-4 | **7 / 2**（summary 行 54-58；subject 行 532 起；`coverage` 行 591-594） | 缺 **「处理路径」**（行 616-622，status=gap，refs=[]）与 **「核心判断依据」**（行 623-630，status=gap）：根因是 TEXTBOOK-WL-143 等 7 条教材题 `missing-answer/missing-solution`、题库 hasAnswer/hasSolution=false，不能派生；隔离库候选 QD-WL-LX-043-15 未准入未挂节，仅作修复参照 | **样板/回执未引用 7/2 与两个缺面**；样板:10、:32 仅间接说「7 题全待修/无可用练习题」。与 P-210 对账表:14「7/2」、P-200 草案:20,43-47 一致（B-10） |

---

## 三、差异清单（编号 B-nn；级别 高/中/低；归口建议）

> 级别口径：高＝事实造假/目标不存在/脚本与结论系统性失真；中＝口径不一致、状态词误用、关键条目遗漏、状态/回执脱节、校验基线过时；低＝表述精度、版本注记、owner 归口偏宽等不影响首棒事实成立的问题。本次**无高级别差异**。

| 编号 | 级别 | 科/范围 | 差异描述（证据） | 归口建议 |
| --- | --- | --- | --- | --- |
| B-01 | 中 | P-212 | **样板深链口径停留在 v1 时代且未标注版本，与正式 v1.1 不一致**：正式 v1.1 SX-4-4 为 5 条（2 可用/2 待修/1 待接/0 无配套），新增资源 #51、#199 两条 `可用/clickable=true`（v1.1 行 365-391；resources.js 实测挂 SX-4-4）；样板全文无 #51/#199、无映射版本与条数（样板:15-23）。样板自有「可用 2」是 figure `sx-log` 与 crosswalk `VIS-SX-105`，二者**不在 P-205 links**（映射未覆盖 figure/crosswalk targetType），两组「2 可用」数字相同但目标完全不同，禁止合并计数。 | P-212 下一棒按 v1.1 重写 links 并加版本注记；P-205 评估是否把 figure/crosswalk 补立映射行或在导出中另列「索引存在性」分区（唯一映射主人） |
| B-02 | 中 | P-212 | **状态词违反冻结 §4 词表**：`graph`、`formula` 在 v1/v1.1 均为「待修」（目标存在、参数缺失，v1.1 行 319-349），样板:21 合并标「待接（参数接口归 P-303/P-301）」。按 §4「待修＝有目标但挂接错或参数缺失；待接＝目标项目未就绪」，应为待修。另 `solve` 在 tool-index 存在（active/无 embed）但 P-205 两版映射均无该行，样板把它与 graph/formula 并列，属自行扩展评估对象，未标注「未入映射」。 | P-212；P-205 如评估 solve 应补行或在导出说明未评估原因 |
| B-03 | 中 | P-212/P-315 | **「P-315 数学演示无已落盘实现」（样板:22、:36）与事实不符且在复核时点已过时**：`数学演示.html` 存在、`plugin.json:135` 已登记 `#explog`、`math-lab.js:31` 有路由；v1.1 该行状态「待接」的真实含义是**工具条目/入口未登记**（P-301 R-06；registry.json 未改），不是页面不存在。P-315 第一棒回执已于 2026-12-29 11:30 交付（晚样板 14 分钟），含 registry-entry 草案。 | P-212 更正表述并引用 P-315 回执；P-315/P-301 推进登记落地 |
| B-04 | 中 | P-214 | **工具行状态合并标错，与正式分布冲突**：样板:20 把 `lab-phy/lab-model/graph/formula/lab-catalog` 整体标「待接」；正式 v1.1（=v1）为 lab-phy、lab-catalog **待修**（2），lab-model/graph/formula 对应 **3 条无配套**（targetId=null、suggestedTargets 仅候选、禁止渲染入口），全节**待接=0**（v1.1 行 228-305；导出件行 74-131）。样板:22 汇总行又写「待修 4、无配套 3」，同文档内逐行状态与汇总不自洽。 | P-214 按 10 条逐条重写；P-205 导出件可直接复制（含 owner/evidence/clickCondition） |
| B-05 | 中 | P-214 | **关键两行遗漏＋#equilibrium 语义偏差**：① 样板正文无 `#equilibrium`，未说明该锚点＝「共点力动态平衡（拓展）」而非力的合成本体演示，且学习节直点因 hash 透传缺失为「待修」、当前只能经 WL-06 实验卡二级进入（v1.1 行 183-197；labs.js:335-339；样板:21 误写「直达 WL-06 模式/待接」）；② 4 条待修中的资源 **#71**（现错挂 WL-2-4，P-402 变更清单 C-01 待合入）未在样板出现，缺口表:34 仅写「待修 4/无配套 3」汇总，未给 owner 到 P-402。 | P-214 补两行；P-312 保锚点/本体演示决策；P-301 R-01/R-02；P-402 合入 C-01 并 rebuild |
| B-06 | 中 | P-212/P-214 | **状态文件 workItems 与回执脱节**：两科 `状态/P-21x.json` 的 E01—E05 全部「待启动」（P-212 行 16/22/28/34/40；P-214 同构行号），而回执与样板已给出 E01 已交、E05 已交、E02/E04 部分、E03 未完成的逐项结论（样板:41、:40）。项目纪律要求状态/回执为唯一事实源且应一致；`nextAction` 虽写「首棒已交、校验 PASS」，但工作项状态未回写，验收时无法从状态机识别进度。 | P-212/P-214 在各自写权内回写 workItems（建议 E01/E05=进行中或待验收，E02/E04=进行中，E03=阻塞/待外部）；P-210 统筹复核 |
| B-07 | 中 | P-210/P-200 | **P-210 对账脚本与状态 nextAction 仍为旧 v1 口径，check PASS 不能证明 v1.1**：`check-p210-reconcile.mjs:9-10` 只读 `unitId-targetId-map.json`(v1)＋`四科新节-unitId-targetId-map.v1.1-draft.json`（第四棒草案），行 24-28 断言 50 条（19/17/1/13）；本次 exit 0 仅验证旧基线。正式 v1.1 六节为 52 条（21/17/1/13），差异为 SX #51/#199。`状态/P-210.json:7` nextAction 同样停在 50/19/17/1/13。P-200 12-30 草案:66 已明确「由 P-210/P-200 有写权时切换，本草案未改脚本」。 | P-210/P-200 有写权时把脚本切到正式 `unitId-targetId-map.v1.1.json`、基线改 52/21/17/1/13 并纳入九面校验；同步 P-210.json nextAction（本次只读未动） |
| B-08 | 低 | P-212/P-205 | **「可用」证据层级不足**：`sx-log` 仅证明 figures 资源存在且 secId 正确（figures.js:2 解析），`VIS-SX-105` 自身状态为「待用户终判接入·可预览」（crosswalk:873），二者均未验证学习节内直达路由与参数可解析；按冻结 §4「可用＝目标 id 已存在且参数可解析」，现证据只到「索引/文件存在」。 | P-212 标注证据层级（存在/可预览/可直达）；P-205 决定是否纳入正式 links 并补可点性校验 |
| B-09 | 低 | P-214/P-312 | **「2 条导出链可用」未说明二级路径与登记缺口**：`#WL-06`、`#exp-WL-06` 为实验卡 WL-06 内按钮二级进入（labs.js:342-353），`plugin.json` hashRoutes 未登记这两个锚点（本次 grep 仅见 #equilibrium:33、#exp-WL-01:193；与 v1.1 行 212、227 自陈一致），当前依赖 demo-player/catalog 通用 location.hash 解析。样板:19 直接写「可用」易被读成学习节直点。另样板:26「仅渲染 clickable=true 的 WL-06 行」措辞漏列另 2 个 clickable 行（导出 summary clickable=3，行 28）。 | P-214 补二级路径与缺口注记；P-312 补 plugin.json hashRoutes 登记（#WL-06、#exp-WL-06） |
| B-10 | 低 | P-212/P-214/P-210 | **两科样板未消费 P-209 九面数据**：SX 9/0、WL 7/2（缺处理路径、核心判断依据，九面行 616-630）在样板与回执中均无引用；WL 仅以题量间接表达，未点名两个 gap 面及其 P-402/P-401 回填条件。P-210 对账表已用九面，但未回灌到学科样板。 | P-212/P-214 下一棒在运行卡 `evidence`/`gaps` 中引用九面 locator（SX：`subjects[SX-4-4]`；WL：`subjects[WL-3-4].faces`） |
| B-11 | 低 | P-214 | **owner 归口偏宽**：样板:20、:35 把「工具直达参数缺失」写为 P-301/P-302/P-303/P-312；按【项】`状态/P-302.json:7,12-40`，P-302 职责是推荐卡/降级文案/上下文读取，hash 透传主 owner 为 P-301（R-01/R-02，见 v1.1 各待修行 owner），P-303 负责参数消费（graph/formula），P-312 负责演示锚点/本体。建议拆行归口，避免催办分散。 | P-214；P-210 统筹核对 owner 表 |
| B-12 | 低 | P-212 | **题型/待修缺陷只到总数**：样板:11 给 T1—T5 总数，未给各题型 active/needs-repair 拆分；9 条待修经本次统计全部为 `missing-answer+missing-solution`（与 WL 同缺陷类型），样板未写，不利于 P-402/P-401 派修。另 P-203 25 候选 `reviewStatus=待核` 在 question-map 无字段可验（见 M5）。 | P-212 下一棒补分题型状态与缺陷分布；P-203 候选以其独立验收回执为准并在运行卡 evidence.sampleIds 落 id |

---

## 四、结构缺口清单（对照《边界与接口冻结.md》§4「学习节运行卡 v1」）

§4 固定字段：`schema / subject / sectionId / title / book / unit / nodes / types / links / evidence / gaps / sourceRefs`（冻结文件【P210】`边界与接口冻结.md:52-84`）。

| 缺口 | 涉及科 | 现状（证据） | owner |
| --- | --- | --- | --- |
| G-01 缺 `schema="shouzhong/learning-run-card/v1"` 标识 | P-212、P-214 | 两份样板均为自由 Markdown，无 schema 字段/JSON 代码块（全文通读：SX 行 1-41、WL 行 1-40） | P-212 / P-214（可在文内标题下补同构 JSON 块或字段表，不改文件名、不超 3 个主文件限制，冻结:84） |
| G-02 `nodes` 字段未同构 | P-212、P-214 | SX 实际有 7 节点（map.js 解析 SX-C4/SX-4-4；node-card `sections.SX-4-4.nodes` 7 键）但样板未填；WL 仅散文「nodes={}」（样板:11），值为空数组属实但非 `nodes:[]` 字段 | P-212 / P-214；P-207 供导航/节点口径 |
| G-03 `types` 非结构化 | P-212、P-214 | 仅有题型总数表（SX 样板:11；WL 样板:10），缺 `{typeId,name,counts:{active,needsRepair}}`；SX 缺分题型状态拆分（B-12），WL 可由「7 全待修」推出但未显式写 counts；九面已有 type 名称可直接引用（【P209】`sectionStats.types.names`） | P-212 / P-214；P-402 为题状态源 |
| G-04 `links` 未逐条同构 | P-212、P-214 | §4 要求每条 `{targetType,targetId,params,status,evidence}` 且状态仅限四词（冻结:68-82）。SX 为 5 行自建表且与 v1.1 5 条不对齐（B-01/B-02）；WL 为合并行＋汇总，未逐条列 10 行的 targetId/params/owner/evidence（B-04/B-05）。P-205 导出件已是同构 links（【P205】`给-P212-P214-学习节links.json`，含 owner/clickable 附加字段），可原样贴入 | P-212 / P-214；P-205 为映射唯一主人（冻结:44） |
| G-05 `evidence` 结构化缺失 | P-212、P-214 | 无 `evidence.objective={mode,sampleIds}` 与 `evidence.self` 字段。SX 仅在运行路径写「客观证据与自评分开」（样板:27），P-203 25 候选未给 sampleIds 且 question-map 无 reviewStatus（M5）；WL 7 题全待修，应显式 `objective.mode="none"`（无可用客观题），样板未写 | P-212 / P-214；P-203 供候选与验收结论；P-203 未独立验收前不得写 auto |
| G-06 `gaps` 基本同构但条目不全/owner 不精确 | P-212、P-214 | 两科缺口表均有「缺口/来源/影响/归还/下次验收」（SX:31-37、WL:30-36），可映射 item/owner/impact/nextCheck；但 SX 未列「映射版本过时/未消费 v1.1 与九面」自身缺口；WL 漏 #71→P-402、hash 透传→P-301 等精确 owner（B-05/B-11） | P-212 / P-214 |
| G-07 `sourceRefs` 缺失于样板正文 | P-212、P-214 | 样板无来源引用清单；仅各自 `skills/*/SKILL.md:6` 有 sourceRefs，且 P-212 SKILL 仍指向旧 v1 map、P-214 SKILL 指向 v1 导出件。§4 要求运行卡自带 sourceRefs（冻结:78） | P-212 / P-214（更新为 v1.1 map、question-map、section-labs、labs/map/node-card、九面等实际引用） |
| G-08 运行路径未按 §4 逐步标注提供方与核验状态 | P-212、P-214 | 两节路径均为「总览今日→学习节→跟课学/练习→收口→证据回写→次日变化」散文（SX:27、WL:26），未按冻结:83 逐步注明 P-201—P-208 提供方及「本样板是否已核」；`todayPlan`、P-202 跟课学、P-204 回炉/`deferred` 均无本次实跑证据，当前属**路径设计**而非「链路跑通」。P-210-E02 验收（【项】`状态/P-210.json:22-26`「至少 1 条今日→学习节→收口链路跑通」）尚无运行证据 | P-212 / P-214 补「提供方＋已核/未核」列；P-210 统筹；实跑依赖 P-201/P-202/P-204 与应用竖切（P-300/主线） |
| G-09 校验脚本覆盖不足 | P-212、P-214、P-210 | 两科 check 仅断言：关键词存在、题数/status 计数、figures/crosswalk/tool-index/section-labs/labs 字符串存在、owner 字符串出现（`check-math-sample.mjs:10-27`、`check-physics-sample.mjs:9-21`）；**不校验**：映射逐条一致性与状态词表、运行卡 schema 字段、九面引用、links clickable 规则、深链可点性。P-210 check 未切 v1.1（B-07）。P-205 已有 `check-link-targets.mjs`、`check-merged-v1.1.mjs` 等可复用（【P205】目录），本次只读未运行 | P-212 / P-214 增强各自脚本（限本目录写权）；P-210 切基线；P-205 提供复用口径 |

---

## 五、下一棒建议

### 5.1 P-212 数学 SX-4-4（写权内：`回执/P-212/`、`状态/P-212.json`；只读消费 v1.1）

1. **映射对齐 v1.1（优先，消 B-01/B-02/B-03）**：把深链表替换/升级为正式 5 条逐条 `{targetType,targetId,params,status,clickable,owner,evidence}`——可用：resource #51、#199；待修：graph（preset=log）、formula（q=对数函数）；待接：`数学演示.html#explog`（注明页面/锚点已在、缺工具登记，对接 P-301 R-06 与 P-315 第一棒草案）。`sx-log`、`VIS-SX-105` 单列为「索引/图形成分存在性证据（未入 P-205 links；VIS-SX-105 待用户终判接入）」，不与 links 可用数混算；`solve` 标注「未入 P-205 映射」。
2. **补齐运行卡字段（G-01—G-08）**：加 `schema`；填 `nodes`（7 个，来源 map.js SX-C4 与 node-card）；`types` 结构化并补 9 条待修的 `missing-answer+missing-solution` 缺陷分布；`evidence.objective` 写「P-203 25 候选待独立验收，mode 暂不标 auto」并预留 sampleIds；补 `sourceRefs`（v1.1 map、question-map、map.js、node-card.json、figures.js、crosswalk、tool-index、resources.js、九面 SX-4-4）；运行路径逐步标 P-201/P-202/P-203/P-204 提供方与「未实跑」。
3. **引用九面 9/0 与样例题 TEXTBOOK-SX-57**（B-10）；回写 `P-212.json` workItems 实际状态（B-06），lastReceipt 保持指向新回执。
4. **增强 `check-math-sample.mjs`（G-09，仅写本目录）**：断言 v1.1 SX-4-4 为 5 条且分布 2/2/1/0、#51/#199 在文档、状态词仅四值、§4 字段名齐备、九面 9/0 被引用；保留现有题数 38/29/9 断言。
5. **不做**：不改 question-map/应用/P-205/P-210；不把自评当掌握；不在 P-203 独立验收前合入候选。

### 5.2 P-214 物理 WL-3-4（写权内：`回执/P-214/`、`状态/P-214.json`；只读消费 v1.1 与 v1 导出）

1. **逐条贴入 v1.1 10 条 links（优先，消 B-04/B-05）**：3 可用（WL-06、`分步演示.html#WL-06`、`实验目录.html#exp-WL-06`，后两条注明经实验卡二级进入＋plugin hashRoutes 未登记）；4 待修（`物理演示.html#equilibrium`〔拓展演示非本体、hash 透传〕、lab-phy、lab-catalog、resource #71〔P-402 C-01〕）；3 无配套（targetId=null，suggestedTargets=lab-model/graph/formula，不渲染入口）；**待接=0**，删除/更正样板:20 的合并「待接」。
2. **更正 P-312 行（B-05）**：改为「`#equilibrium` 锚点已存在、状态待修（P-301 hash 透传＋P-312 保锚点）；当前为『共点力动态平衡（拓展）』，非力的合成本体；本体模型/演示待 P-312/P-303 决策」；P-312 无独立首棒回执的表述限定为「无 P-312 自有回执（lastReceipt 在 P-300 第十三次接力）」。
3. **补齐运行卡字段（G-01—G-08）**：`nodes:[]`（map.js/node-card 均为 0，附证据）；`types` 三条（T1 合力与分力范围/T2 平行四边形作图计算/T3 斜面与正交分解，counts 全 needsRepair）；`evidence.objective.mode="none"`（7 题全待修）；`sourceRefs` 加 section-labs、labs.js、resources #71、plugin.json、九面 WL-3-4；运行路径标提供方与未核状态；缺口表补 #71→P-402、hash→P-301、hashRoutes 登记→P-312，并把 P-302 限定为推荐卡/降级（B-11）。
4. **引用九面 7/2（B-10）**：写明缺「处理路径」「核心判断依据」，根因 7 题 missing-answer/missing-solution，回填条件＝P-402/P-401 补答案解析后重核（隔离候选 QD-WL-LX-043-15 仅作修复参照、不替代）。
5. **增强 `check-physics-sample.mjs`（G-09）**：断言 10 条分布 3/4/0/3、文档含 `#equilibrium`/`#71`/`#exp-WL-06`、无配套行不得出现可点入口表述、§4 字段齐备、九面 7/2 被引用；保留 7 题全待修与 WL-06 断言。
6. **回写 `P-214.json` workItems（B-06）**。

### 5.3 外部 owner 催办项（P-212/P-214 自身不可完成，按 P-200 v1.1 草案第二节归口）

- **P-402 内容治理 / P-401 内容准入**：① SX 9 条、WL 7 条 `missing-answer+missing-solution` 修复与准入（WL 回填后才能补九面 2 个 gap 面）；② WL resource **#71 错挂 WL-2-4→WL-3-4**（变更清单 C-01）合入并 rebuild；③ 另据 P-205 gaps，#77/#205 现错挂 WL-3-4（实为 WL-2-4，C-04/C-05），合入后 WL-3-4 资源区才不显示自由落体错挂资源（转引【P205】`unitId-targetId-map.v1.1.json#gaps`，本次未打开变更清单正文）。
- **P-301 工具布局**：R-01/R-02 `openTool(id,{hash,from})`＋`toolEmbedUrl` 透传 hash、学习节 chips 带 `data-hash`（一次解锁 WL `#equilibrium`/lab-phy/lab-catalog 与 SX graph/formula 参数；并支撑返回来源节 R-07）；R-06 登记数学演示工具/入口（解锁 SX `#explog` 待接行）；答复 graph `status=reference`/无 embed 的产品形态。
- **P-303 图像数形**：R-05 消费 SX `graphView=math&preset=log`、`formula ?q=对数函数`；WL 矢量图/公式配套在补内容前维持「无配套」，不硬塞。
- **P-312 物理演示**：保留 `#equilibrium` 锚点；补 `plugin.json` hashRoutes 对 `#exp-WL-06`、`#WL-06` 的登记（B-09）；决策是否新建「力的合成/平行四边形」本体演示或模型（当前仅拓展平衡演示）。
- **P-315 数学演示**：保持 `#explog` 锚点；与 P-301 R-06 对接把 `lab-math-registry-entry.json` 草案转为正式登记（第一棒回执 2026-12-29 11:30 已交，需 P-300/主线验收）。
- **P-203 客观题与学习证据**：SX 25 道候选独立验收（独立解 5/5＋抽/全解，按 P-200 验收线）后才合入 active；WL 当前无客观候选、mode=none。
- **P-208 阶段包与学习运营**：当前 `scope/slice` 仅 SX-4-4/WL-3-4（P-212 样板:37 已列「下一节阶段范围未更新」），学完后下一节排程需更新。
- **P-206/P-300**：六节样板题均缺 `content/exam` chain（P-200 草案:53）；**P-400** 隔离区样板题准入（如九面 YW 用题在隔离区，与数理无直接关系，列公共项）。
- **P-205**：正式 v1.1 已落盘（64 条，sha256 已验）；评估 figure/crosswalk 类型是否补立映射行（B-08）；P-210 check 迁移由 P-210/P-200 有写权时执行（B-07）。
- **P-201/P-202/P-204**：运行路径实跑（todayPlan 唯一源、跟课学/收口、回炉 `dueQueue` 与 `deferred`），在应用竖切（P-300/主线）具备前，G-08 的「链路跑通」验收无法闭环。

---

## 六、只读运行命令与输出摘录

> 运行环境：Windows 本机 PowerShell 7.6.4、node v22.23.2；脚本以绝对路径调用，root 由脚本自身 `import.meta.url` 解析，与当前目录无关；全程仅 `readFileSync`/`console`，无写操作。

### 6.1 `node 【项】\回执\P-212\check-math-sample.mjs`

```
PASS 数学学习节样板 SX-4-4：38 题（active 29/待修 9），深链存在，缺口有归属
EXIT=0
```

脚本断言（`check-math-sample.mjs:10-27`）：样板含 7 个关键词；question-map SX-4-4 总数 38、active 29、needs-repair 9；figures.js 含 `sx-log` 与 `SX-4-4`；crosswalk 含 `VIS-SX-105`；tool-index 含 `"graph"/"formula"/"solve"`；样板含 P-402/P-401/P-303/P-315/P-208/P-203。

### 6.2 `node 【项】\回执\P-214\check-physics-sample.mjs`

```
PASS 物理学习节样板 WL-3-4：7 题全待修，WL-06 存在，缺口有归属
EXIT=0
```

脚本断言（`check-physics-sample.mjs:9-21`）：样板含 8 个关键词（含 WL-06）；WL-3-4 共 7 条且全部 needs-repair；section-labs 存在 `secId=WL-3-4 && labId=WL-06`；labs.js 含 `WL-06`；样板含 P-402/P-401/P-205/P-301/P-302/P-303/P-312。

### 6.3 `node 【项】\回执\P-210\check-p210-reconcile.mjs`

```
check-p210-reconcile: PASS 六节 links=50（可用19/待修17/待接1/无配套13），九面=54（有据52/缺口2）
EXIT=0
```

注意：该脚本读取旧 `unitId-targetId-map.json`(v1) 与 `四科新节-unitId-targetId-map.v1.1-draft.json`（`check-p210-reconcile.mjs:9-10`），断言旧基线 50/19/17/1/13（行 24-28）；**不是**正式 v1.1 的 52/21/17/1/13（B-07）。九面 52/2 断言（行 29）与正式文件一致。

### 6.4 本次只读复算命令（node 内联，未写脚本文件）

- v1.1 全表：`n=64，{可用:24, 待修:25, 待接:1, 无配套:14}`；六节：`n=52，{可用:21, 待修:17, 待接:1, 无配套:13}`；分节 SX=5{2/2/1/0}、WL=10{3/4/0/3}。
- v1→v1.1 差异：SX 仅新增 `resource|51|可用`、`resource|199|可用`；WL 无差异。
- question-map：SX 38{active:29,needs-repair:9}、T1-5=2/11/9/12/4；WL 7{needs-repair:7}、T1-3=1/4/2；两节 45 条待修记录 `statusDefects` 均为 `missing-answer+missing-solution`；均无 `reviewStatus` 字段。
- 哈希：`Get-FileHash unitId-targetId-map.v1.1.json -Algorithm SHA256` → `a12edbd44d692feb36c17411d54129d51fa1929a9267314f53f03cb4ba386297`（与 P-200 草案:5 一致）。

---

## 附：本次复核的只读边界与未决项

1. 未运行 P-205 `check-link-targets.mjs`/`check-merged-v1.1.mjs` 与 P-210 `check-four-subjects.mjs`（任务指定三个脚本已全部运行；其余仅在证据需要时转引其结论，未执行）。
2. `app.js`/`subject.js`/`toolEmbedUrl` 等应用源码行号（如 app.js:1044-1057、subject.js:310-316）来自 P-205 v1.1 `evidence` 字段转引，本次未逐行打开源码复验；本次直接验证的是工具索引、数据文件、labs.js、plugin.json 锚点与 HTML 文件存在性。
3. 教材 PDF 页码（SX-61 p140/PDF p147）、P-203 25 候选独立解结果、P-402 变更清单 C-01/C-04/C-05 合入状态，本次未展开归档/内容文件，标注为「无本次取证证据」，不判真伪。
4. 未修改、移动、删除任何输入文件；唯一写入为本 `findings.md`（输出目录为本次新建）。
