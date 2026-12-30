# map-C 化生（P-215 化学 HX-1-2 / P-216 生物 SW-1-2）首棒只读复核 findings

- 复核日期：2026-12-30（冻结期只读复核）
- 复核人：P-200 子智能体 map-C（化生）
- 复核范围：P-215/P-216 首棒回执与状态、question-map/section-labs/map.js/labs.js 实物、P-205 正式 v1.1 映射、P-209 九面样板、P-210 对账表与两个 check 脚本、《边界与接口冻结.md》§4 运行卡契约
- 路径前缀：`WB = E:\高中系统工程\学业工作台`；`PS = WB\盘点\项目体系`
- 只读声明：本次仅执行读取与 `node` 只读校验；除本文件所在目录（新建 `map-C-化生\` 并写入本 findings.md）外，未写/改/删任何文件；未触碰 P-203/P-204/P-205 正式文件、P-209 冻结快照、`应用\`、`content\`。

---

## 一、结论摘要

| 科 / 节 | 总判定 | 一句话结论 |
| --- | --- | --- |
| P-215 化学 `HX-1-2` | **有缺口**（事实层 PASS） | 回执声明的 9 题全 needs-repair、2 条实验挂接、map.js 定位、v1.1 映射 16 条（9/6/0/1）、九面 9/0 全部与实物一致，两个 check 脚本 exit 0；但**未按《边界与接口冻结.md》§4 交付每科首棒至少一份的「学习节运行卡」**（C-01，结构性缺口），另有披露粒度、状态卫生等低级别问题。 |
| P-216 生物 `SW-1-2` | **有差异（低）＋有缺口**（事实层 PASS） | 回执声明的 5 题全 needs-repair、SW-01 挂接、v1.1 映射 13 条（6/5/0/2）、九面 9/0 均一致；独立证实 `map.js` 中 **SW-1-2 `nodes=[]` 为空数组**，但 P-216 本科回执与四科样板未披露（同日 P-210 对账表 L16 已记录，C-03）；同样缺 §4 运行卡（C-01）。 |

- 差异合计 **7 条（C-01—C-07）**：**中 3 条（C-01/C-02/C-05）、低 4 条（C-03/C-04/C-06/C-07）**，无高级别差异；事实性数字（题数、状态、映射条数、九面）**零差错**。
- 缺口合计 **10 项（G-01—G-10）**，其中运行卡 G-01 为结构性交付缺口；其余为 P-301/P-303/P-313/P-314/P-317/P-402/P-401/P-400/P-208/P-206/P-300 等外部 owner 依赖。
- 口径提醒：P-210 对账表（2026-12-29 13:38）与 `check-p210-reconcile.mjs` 仍基于「v1 + 四科草案」旧口径（六节 50：19/17/1/13）；P-205 正式 v1.1（2026-12-29 15:21，sha256 与 P-200 v1.1 正式口径文档 L5 一致）为六节 **52：21/17/1/13**，差异仅在 SX-4-4 新增 2 条可用资源；**HX-1-2、SW-1-2 两行新旧口径完全相同**（C-02）。

---

## 二、逐科声明-事实对照表

### 2.1 P-215 化学 `HX-1-2`

| # | 回执/样板声明（出处） | 实际核查结果 | 证据路径#字段（行号） | 判定 |
| --- | --- | --- | --- | --- |
| H-1 | 首棒回执存在：`回执/P-215/20261229-P215首棒-只读样板回执.md`（回执 L1 标题，2026-12-29 11:34，615B） | 文件存在，内容 7 行，含完成/证据/下一棒/阻塞四段 | `PS\回执\P-215\20261229-P215首棒-只读样板回执.md` L1-L7 | 属实 |
| H-2 | 状态 `status=进行中`；`lastReceipt` 指向本回执；workItems 现状（状态文件 L4/L10/L11-L42） | `status="进行中"`（L4）；`lastReceipt="回执/P-215/20261229-P215首棒-只读样板回执.md"`（L10），相对 `PS` 根解析后文件存在；`blockedBy=[]`（L8）、`focus=[]`（L9）；workItems 5 项 E01-E05（L11-L42）**全部 `status="待启动"`**（L16/L21/L26/L31/L36），与「首棒已交、校验 PASS」的 nextAction（L7）不同步 | `PS\状态\P-215.json` L4、L7-L10、L11-L42 | 指向属实；WI 状态未更新见 C-06 |
| H-3 | 选 `HX-1-2`，核对 `map.js` 定位（回执 L4；样板 L9） | 节存在：`WB\应用\data\map.js` 为单行 JSON（`window.WB_MAP`，generated 2026-12-14，counts 158 节/947 节点）；`subjects[code=HX].chapters[HX-C1「第一章 物质及其变化」].sections[id=HX-1-2]`，title=「第二节 离子反应」、no=「第二节」、file=`化学/节-1-2-离子反应.md`，**nodes 8 个**（电解质/电离/电离方程式/自由移动的离子/离子反应/离子方程式/原子守恒与电荷守恒/离子共存判断），charOffset=20209；up 2、down 3、errors 4 | `WB\应用\data\map.js` L1（字段路径 `subjects[0?].chapters[0?].sections[id="HX-1-2"]`，字符偏移 20209） | 存在且定位属实；回执未报节点数，披露粒度见 C-03 |
| H-4 | `question-map` 9 条全部 `needs-repair`（回执 L4；样板 L9；check 脚本 L16） | `entries` 共 815 条；`secId="HX-1-2"` 过滤 **n=9，status 全为 `needs-repair`**（9/9）；`counts.bySection["HX-1-2"]=9`；样例 TEXTBOOK-HX-167（L132，secId L135，status L140，statusReason=missing-answer、missing-solution，L141），另有 HX-168/HX-171 等；`counts.byStatus` 全库 active 32/needs-repair 771/quarantined 12 | `WB\content\learning\question-map.json` L20（counts）、L132-L143（样例）；字段 `entries[].secId/status` | **属实，9 条全待修** |
| H-5 | `section-labs` 有 HX-LAB-1.2、HX-LAB-1.3 两条实验挂接（回执 L4；样板 L9） | 两条均在且 `secId=HX-1-2`：HX-LAB-1.2「电解质溶液导电性」nodeIds=[电解质,电离,自由移动的离子]（L68-L77）；HX-LAB-1.3「硫酸钠与氯化钡的离子反应」nodeIds=[离子反应,离子方程式]（L78-L86）。实验卡实物亦在 `labs.js`：`WB_LABS.labs[21]` HX-LAB-1.2（L1249）、`labs[22]` HX-LAB-1.3（L1320），名称一致；`catalog[103]` 中同 id 为目录镜像（L3191 等），非 labs 重复 | `WB\content\learning\section-labs.json` L68-L86；`WB\应用\data\labs.js` L1249、L1320（`WB_LABS.labs[]`） | 属实；「应用目标待 P-205 核」在回执时点（11:34）成立，正式 v1.1（15:21）已将两条 lab 标为「可用」（见 H-7） |
| H-6 | 证据：`node 回执/P-210/check-four-subjects.mjs` PASS（回执 L5） | 2026-12-30 只读复跑：stdout `PASS 四科学习节只读样板：map 四节存在；HX-1-2=9 全待修、SW-1-2=5 全待修；语英 0 条如实；实验挂接有据`，**exit code 0** | `PS\回执\P-210\check-four-subjects.mjs` L14-L22；运行记录见本 findings 第六节 | 属实（脚本断言仅覆盖存在性/题数/挂接 id，不覆盖运行卡字段与 v1.1 链接状态） |
| H-7 | 样板与缺口见 `回执/P-210/20261229-第二波四科学习节样板.md`（回执 L4）；下一棒 P-402/P-401 修 9 题、P-205/P-313 核实验深链、P-208 扩 scope（回执 L6） | 样板 L9 有 HX-1-2 一行（题数/实验挂接与实物一致）；L14 说明当前阶段包 scope 仅 SX-4-4/WL-3-4，化生入排程需 P-208 扩 scope。P-205 正式 v1.1 已完成存在性核对：HX-1-2 共 16 条，**可用 9/待修 6/待接 0/无配套 1**（L686-L920）；6 条待修与 1 条无配套的 owner 与回执方向一致（P-301/P-303/P-313；formula 无配套归 P-303/P-301），但回执写「P-205 核实验深链」在正式 v1.1 后应更新为「P-301/P-303/P-313 解待修」 | `PS\回执\P-210\20261229-第二波四科学习节样板.md` L9、L14；`PS\回执\P-205\unitId-targetId-map.v1.1.json` L686-L920、gaps L1239-L1271 | 方向属实且部分已闭环；但共享样板行≠§4 运行卡（C-01）；下一棒口径需随 v1.1 更新 |
| H-8 | P-210 对账表：HX-1-2「16：9/6/0/1」、九面 9/0、最大缺口「6 条待修（演示入口/模型/图谱）」（对账表 L15） | 用正式 v1.1 重算：16 条＝可用 9/待修 6/待接 0/无配套 1；九面 summary 与 subjects 明细均 9 filled/0 gap（questionId=`deepen-KK.v1.json#items[28]`）。旧口径源（v1＋四科草案）同节复算亦为 16（9/6/0/1），**两行数字一致**；6 待修构成：化学演示锚点 1、lab-chem/lab-catalog×2/lab-model 4、graph 1 | `PS\回执\P-210\20261229-P210-六科样板对账表.md` L15；`PS\回执\P-205\unitId-targetId-map.v1.1.json` L686-L920；`PS\回执\P-209\六科九面样板数据-v0.1.json` L59-L63、L699-L761 | 数字一致；对账表整体口径滞后见 C-02 |
| H-9 | 「阻塞：无」（回执 L7） | `P-215.json.blockedBy=[]`（L8）与回执一致；但运行卡缺失（C-01）、9 题待修（G-04）、6 条深链待修（G-02）等外部依赖已在他处列出，本科回执未自列缺口清单 | `PS\回执\P-215\20261229-P215首棒-只读样板回执.md` L7；`PS\状态\P-215.json` L8 | 「无阻塞」指无流程阻塞，可成立；但缺口归还不完整，见 C-01/G-01 |

### 2.2 P-216 生物 `SW-1-2`

| # | 回执/样板声明（出处） | 实际核查结果 | 证据路径#字段（行号） | 判定 |
| --- | --- | --- | --- | --- |
| S-1 | 首棒回执存在：`回执/P-216/20261229-P216首棒-只读样板回执.md`（L1，615B） | 文件存在，7 行，结构同 P-215 | `PS\回执\P-216\20261229-P216首棒-只读样板回执.md` L1-L7 | 属实 |
| S-2 | 状态 `进行中`；`lastReceipt` 指向本回执；workItems 现状（L4/L10/L11-L42） | `status="进行中"`（L4）；`lastReceipt="回执/P-216/20261229-P216首棒-只读样板回执.md"`（L10），文件存在；`blockedBy=[]`（L8）、`focus=[]`（L9）；E01-E05 共 5 项**全部「待启动」**（L16/L21/L26/L31/L36） | `PS\状态\P-216.json` L4、L7-L10、L11-L42 | 指向属实；WI 未更新见 C-06 |
| S-3 | 选 `SW-1-2`，核对 `map.js` 定位（回执 L4；样板 L10） | 节存在：`subjects[code=SW].chapters[SW-C1「第1章 走近细胞」].sections[id=SW-1-2]`，title=「第2节 细胞的多样性和统一性」、book=`必修1`、file=`生物/节-1-2-细胞的多样性和统一性.md`；**`nodes=[]`（空数组，长度 0）**，up 2/down 2/errors 4；charOffset=26868。对账表 L16「map.js nodes 为空」经独立核实**属实** | `WB\应用\data\map.js` L1（字段路径 `subjects[code=SW].chapters[SW-C1].sections[id="SW-1-2"].nodes`，字符偏移 26868）；`PS\回执\P-210\20261229-P210-六科样板对账表.md` L16 | 存在且定位属实；**本科回执/四科样板未披露 nodes 为空**，见 C-03 |
| S-4 | `question-map` 5 条全部 `needs-repair`（回执 L4；样板 L10；check L17） | `secId="SW-1-2"` 过滤 **n=5，status 全为 `needs-repair`**（5/5）；`counts.bySection["SW-1-2"]=5`（L30）；样例 TEXTBOOK-SW-238（L1308，secId/status 同对象）、SW-239/SW-240，statusReason 同为 missing-answer、missing-solution；P-209 九面 sectionStats 记录 byType T1=3/T2=1/T3=1 | `WB\content\learning\question-map.json` L30、L1308 起；`PS\回执\P-209\六科九面样板数据-v0.1.json` L892-L927（sectionStats） | **属实，5 条全待修** |
| S-5 | `section-labs` 有 SW-01 实验挂接（回执 L4；样板 L10） | 存在：`secId=SW-1-2`、`labId=SW-01`、**`nodeIds=[]`（空）**、note=「用高倍显微镜观察多种细胞」（L255-L260）。实验卡实物：`WB_LABS.labs[8]` SW-01（`labs.js` L471，名称一致）；`labs[8].lab.related` 仅 1 条 `compare-cell`（L501-L508，href=`zones/lab/模型演示.html#compare-cell`），**无 prokcell 相关入口**；catalog 镜像在 L3035（其 href 已含 `生物演示.html?embed=1#microscope`，L3042） | `WB\content\learning\section-labs.json` L255-L260；`WB\应用\data\labs.js` L471-L508（related L501-L508）、L3035-L3043 | 挂接存在属实；回执未提 `nodeIds=[]` 与 related 缺口（G-03） |
| S-6 | 证据：`check-four-subjects.mjs` PASS（回执 L5） | 2026-12-30 只读复跑 exit 0、PASS 行同 H-6（脚本 L17 断言 SW=5 全待修，L20 断言 SW-01 存在） | `PS\回执\P-210\check-four-subjects.mjs` L17、L20、L22 | 属实（脚本不校验 nodeIds/related/链接状态） |
| S-7 | 下一棒 P-402/P-401 修 5 题、P-205/P-314 核实验深链、P-208 扩 scope（回执 L6） | 正式 v1.1：SW-1-2 共 13 条，**可用 6/待修 5/待接 0/无配套 2**（L920-L1111）；待修含 `生物演示.html#microscope`（P-314/P-301）、model `prokcell`（P-314 补 related/P-301）、lab-bio/lab-catalog/lab-model（P-301）；2 条无配套为 graph 生物视图与 formula 生物条目（gaps L1295）。P-205 存在性核对已完成，「P-205 核深链」应更新为解待修归口 | `PS\回执\P-205\unitId-targetId-map.v1.1.json` L920-L1111、gaps L1274-L1309；样板 L10、L14 | 方向属实且部分闭环；运行卡仍缺（C-01） |
| S-8 | P-210 对账表：SW-1-2「13：6/5/0/2」、九面 9/0、最大缺口「5 条待修＋map.js nodes 为空」（对账表 L16） | 正式 v1.1 重算 13＝6/5/0/2；旧口径源复算同为 13（6/5/0/2）；九面 9/0、questionId=`deepen-KK.v1.json#items[40]`；nodes=[] 已证实（S-3）；5 待修构成与对账表「生物演示 #microscope、prokcell 入口、lab-bio/lab-catalog/lab-model」一致（P-200 v1.1 口径 L22 同） | `PS\回执\P-210\20261229-P210-六科样板对账表.md` L16；`PS\回执\P-205\unitId-targetId-map.v1.1.json` L920-L1111；`PS\回执\P-209\六科九面样板数据-v0.1.json` L64-L68、L870-L931 | 数字与缺口描述一致；整体口径滞后见 C-02 |
| S-9 | 「阻塞：无」（回执 L7） | `blockedBy=[]`（L8）；运行卡缺失、5 题待修、5 条深链待修、节点卡空等未在本科回执列成缺口表 | `PS\回执\P-216\20261229-P216首棒-只读样板回执.md` L7；`PS\状态\P-216.json` L8 | 流程阻塞可称无；缺口归还不完整，见 C-01/G-01 |

### 2.3 正式 v1.1 映射逐条重算（任务项 3；数据源 `PS\回执\P-205\unitId-targetId-map.v1.1.json`，64 条 7 节，meta L3/L5/L7）

**HX-1-2：16 条＝可用 9 / 待修 6 / 待接 0 / 无配套 1**（行号为该 link 对象 `unitId` 所在行；owner 为 JSON 原文摘要）

| # | 行号 | targetType | targetId | status | owner（原文摘要） |
| --- | --- | --- | --- | --- | --- |
| 1 | L686 | lab | HX-LAB-1.2 | 可用 | P-205 |
| 2 | L699 | lab | HX-LAB-1.3 | 可用 | P-205 |
| 3 | L712 | lab-anchor | 化学演示.html#chem-exam@hxion | 待修 | P-313 化学实验演示（保留锚点）/ P-301 工具布局（hash 透传） |
| 4 | L727 | lab-anchor | 分步演示.html#HX-LAB-1.2 | 可用 | P-205 |
| 5 | L742 | lab-anchor | 分步演示.html#HX-LAB-1.3 | 可用 | P-205 |
| 6 | L757 | lab-anchor | 实验目录.html#exp-HX-LAB-1.2 | 可用 | P-205 |
| 7 | L772 | lab-anchor | 实验目录.html#exp-HX-LAB-1.3 | 可用 | P-205 |
| 8 | L787 | model | nacl | 可用 | P-205 |
| 9 | L802 | tool | lab-chem | 待修 | P-301（入口透传 hash/from） |
| 10 | L817 | tool | lab-catalog | 待修 | P-301（入口透传 hash） |
| 11 | L832 | tool | lab-catalog | 待修 | P-301（入口透传 hash） |
| 12 | L847 | tool | lab-model | 待修 | P-301（入口透传 hash） |
| 13 | L862 | tool | graph | 待修 | P-303 图像数形（消费参数/预设深链）/ P-301（参数透传；graph 登记） |
| 14 | L878 | tool | `null`（无 targetId；gaps L1260 注 suggestedTargets=["formula"]） | 无配套 | P-303 图像数形 / P-301 工具布局 |
| 15 | L894 | resource | 22 | 可用 | P-205 |
| 16 | L907 | resource | 84 | 可用 | P-205 |

**SW-1-2：13 条＝可用 6 / 待修 5 / 待接 0 / 无配套 2**

| # | 行号 | targetType | targetId | status | owner（原文摘要） |
| --- | --- | --- | --- | --- | --- |
| 1 | L920 | lab | SW-01 | 可用 | P-205 |
| 2 | L933 | lab-anchor | 生物演示.html#microscope | 待修 | P-314 生物实验演示（保留锚点）/ P-301（hash 透传） |
| 3 | L948 | lab-anchor | 分步演示.html#SW-01 | 可用 | P-205 |
| 4 | L963 | lab-anchor | 实验目录.html#exp-SW-01 | 可用 | P-205 |
| 5 | L978 | model | compare-cell | 可用 | P-205 |
| 6 | L993 | model | prokcell | 待修 | P-314（补相关入口）/ P-301（hash 透传） |
| 7 | L1008 | tool | lab-bio | 待修 | P-301（入口透传 hash/from） |
| 8 | L1023 | tool | lab-catalog | 待修 | P-301（入口透传 hash） |
| 9 | L1038 | tool | lab-model | 待修 | P-301（入口透传 hash） |
| 10 | L1053 | tool | `null`（gaps L1295：graph 生物视图无细胞主题） | 无配套 | P-303 图像数形 / P-301 工具布局 |
| 11 | L1069 | tool | `null`（gaps L1295：formula 无生物条目） | 无配套 | P-303 图像数形 / P-301 工具布局 |
| 12 | L1085 | resource | 27 | 可用 | P-205 |
| 13 | L1098 | resource | 95 | 可用 | P-205 |

- 与 P-210 对账表核对：对账表 L15（HX 16：9/6/0/1）、L16（SW 13：6/5/0/2）与正式 v1.1 **逐数一致**；旧口径脚本 `check-p210-reconcile.mjs` 所读 v1＋四科草案对这两节的复算结果也相同（本次只读复算：OLD-SRC HX-1-2 16 {可用9,待修6,无配套1}；SW-1-2 13 {可用6,待修5,无配套2}）。
- 全表 64 条分布 24/25/1/14（P-200 正式口径 L25），其中 WL-3-1 8 条不属 P-210 六节；六节合计正式口径 52：21/17/1/13（P-200 口径 L23）。

### 2.4 P-209 九面数据核对（任务项 4）

| 节 | summary.filled/gap（行号） | questionId（行号） | subjects 明细复核 | 判定 |
| --- | --- | --- | --- | --- |
| HX-1-2 | **9 / 0**（`六科九面样板数据-v0.1.json` L59-L63：filled L60、gap L61、questionId L62） | `deepen-KK.v1.json#items[28]`（L62；subjects 记录 L699，questionId L707） | `coverage={filled:9,gap:0}`（L758-L761）；`faces` 对象 9 个面（L762 起：核心考察/考察方向/处理路径/核心判断依据/高中语境/涉及概念/备考提示/主导因素/影响因素）逐条 `status="filled"` 且有内容 | 一致，9/0 |
| SW-1-2 | **9 / 0**（L64-L68：filled L65、gap L66、questionId L67） | `deepen-KK.v1.json#items[40]`（L67；subjects 记录 L870，questionId L878） | `coverage={filled:9,gap:0}`（L928-L931）；`faces` 9 面（L932 起）全部 `status="filled"` | 一致，9/0 |

- 证据等级提示（非数字差异）：两节 `questionStatus="quarantine（隔离区自编题，未准入）"`（HX L711、sourceStatus L713；SW L882、sourceStatus L884；字段路径 `subjects[].questionStatus/sourceStatus`）。题源实物存在：`WB\content\quarantine\quiz\deepen-KK.v1.json` `items[28]`=「离子大量共存判断」、`items[40]`=「原核生物判断」，meta 均标「自编题／已核」。P-209 已明示「仅作九面字段结构验证，不作为准入题；准入归 P-400」。即 9/0 是**字段结构有据**，不等于客观题证据或可练题就绪（见 C-07、G-04）。
- P-209 自带 gap 清单（只读引用，不修改）：HX `gaps[]` HX-1-2-G01 隔离区候选 / G02 9 题 needs-repair（missing-answer、missing-solution）/ G03 无 content/exam chain / G04 三个节点无卡（电离方程式、自由移动的离子、原子守恒与电荷守恒）；SW G01 隔离区候选 / G02 5 题待修 / G03 无节点卡（`node-card.json` SW-1-2 nodes={}、`content/knowledge/map.json` nodes=[]）/ G04 无 exam chain。

### 2.5 运行卡交付核对（任务项 5，对照《边界与接口冻结.md》§4，L52-L84）

- 契约要求（L54）：每科首棒至少交付一份「学习节运行卡」，可机读 JSON 或同构 Markdown 表格；固定字段 `schema=shouzhong/learning-run-card/v1`、`subject/sectionId/title/book/unit/nodes/types[{typeId,name,counts{active,needsRepair}}]/links[{targetType,targetId,params,status,evidence}]/evidence{objective{mode,sampleIds},self}/gaps[{item,owner,impact,nextCheck}]/sourceRefs`（L56-L79）；链接 status 仅四值（L82）；运行路径六步且每步注明 P-201—P-208 提供方与本样板是否已核（L83）；交付位置 `回执/<项目号>/`，每科 ≤3 个主文件（L84）。
- 实物盘点（2026-12-30 递归列目录）：
  - `PS\回执\P-215\` 仅 1 个文件：7 行首棒回执（615B），**无运行卡 JSON/MD、无缺口表、无校验脚本**；
  - `PS\回执\P-216\` 仅 1 个文件：7 行首棒回执（591B），同上；
  - 共享件 `PS\回执\P-210\20261229-第二波四科学习节样板.md`（2137B）每科仅 1 行汇总表（L7-L10）＋一段通用运行路径（L12-L14）：无 schema 标识，无 title/book/unit/nodes 明细，无 types 与 counts，无逐条 links/params/evidence，无 evidence.objective/self 字段，gaps 仅单元格叙述，无 sourceRefs；运行路径未按 L83 逐注 P-201—P-208 owner 与「是否已核」。
  - 对照第一波：`PS\回执\P-214\物理学习节样板-WL-3-4.md`（3174B）与 `PS\回执\P-212\数学学习节样板-SX-4-4.md`（3130B）虽也非严格 JSON，但为**同构 Markdown 样板卡**（标识行 L4、内容核对表、深链表、运行路径、缺口表、E01-E05 对照），化生两科无对应物。
- 全局检索 `learning-run-card/v1`：仅命中冻结文档自身、P-205 skill、P-400 两份对齐文档；**不存在 P-215/P-216 运行卡实例**。
- 判定：**P-215、P-216 首棒均未满足 §4「每科首棒至少一份运行卡」的交付要求，列为结构性缺口 G-01（对应差异 C-01）**。回执所称「样板与缺口见 P-210 四科样板.md」是共享汇总表，不能替代交付位置在 `回执/P-215/`、`回执/P-216/` 的同构运行卡（L84）。

---

## 三、差异清单（C-nn）

| 编号 | 级别 | 差异描述 | 证据 | 归口建议 |
| --- | --- | --- | --- | --- |
| C-01 | **中** | P-215/P-216 首棒未按《边界与接口冻结.md》§4（L52-L84）交付「学习节运行卡」：`回执/P-215/`、`回执/P-216/` 各仅 1 份 7 行回执；共享四科样板 MD 缺 schema/nodes/types/逐条 links/evidence/gaps 字段化/sourceRefs 与逐步 owner 标注，不构成「同构 Markdown 表格」运行卡。属冻结契约符合性缺口（事实数据本身无误）。 | 冻结 L54、L56-L79、L83-L84；目录递归清单；样板 L5-L14；对照 P-214 样板卡 L1-L40 | P-210 统筹（P-200 角色模拟）牵头；由 P-215/P-216 下一棒在各自 `回执/P-215/`、`回执/P-216/` 补卡（写权符合冻结 L21）；P-200 验收 |
| C-02 | **中** | P-210 对账表与 `check-p210-reconcile.mjs` 仍为旧口径（v1 `unitId-targetId-map.json`＋第四棒草案 `四科新节-unitId-targetId-map.v1.1-draft.json`；脚本 L9-L10、L14、L24-L28 断言六节 50＝19/17/1/13）；正式 v1.1（64 条 7 节，sha256 `a12edbd4…86297`，meta L3/L7）六节为 **52＝21/17/1/13**（SX-4-4 新增资源 #51/#199 两条可用）。对账表 L17 合计 50、L4 依据旧版，已被 P-200《20261230-P210六科学习运行只读对账-v1.1正式口径.md》L11/L23/L60 修正；脚本迁移建议见该文档 L66（本复核不改脚本）。**化生两行数字新旧一致，不受影响。** | 对账表 L4、L17、L19；check-p210-reconcile.mjs L9-L10、L24-L35；正式 v1.1 L3-L8；P-200 口径 L5、L9-L11、L23、L66 | P-210/P-200（有写权时）把校验脚本切到 `unitId-targetId-map.v1.1.json`、基线改 52（21/17/1/13）并更新对账表；迁移前该脚本 PASS 仅代表旧口径 |
| C-03 | 低 | P-216 本科回执（L4）与四科样板（L10）只写「核对 map.js 定位」，**未披露 SW-1-2 `nodes=[]` 空节点**这一关键运行事实；同日 13:38 对账表 L16 已记录「map.js nodes 为空」，但早于对账表 2 小时的回执与样板未同步。P-215 回执同样未给 HX-1-2 nodes=8 的核对结果（非错误，属披露粒度不足）。 | P-216 回执 L4；样板 L10；map.js charOffset=26868 处 `nodes:[]`；对账表 L16；HX 对照 map.js charOffset=20209（nodes 8） | P-215/P-216 下一棒运行卡 `nodes[]` 字段如实填写（空数组保留并在 gaps 挂 P-402/P-206）；P-210 统筹在样板修订时补齐 |
| C-04 | 低 | 四科样板 L9-L10 措辞「`map.js` HX 第一节段内」「`map.js` SW 第一节段内」与实际节次易误读：HX-1-2 实为 HX-C1 第一章**第二节**「离子反应」（map.js title=第二节 离子反应），SW-1-2 实为 SW-C1 第1章**第2节**「细胞的多样性和统一性」。若「第一节段」指「第一章区段」应显式改写，避免被读成「第一节」。 | 样板 L9-L10；map.js 两节 title/no 字段 | P-210 统筹修订样板措辞（建议改为「HX-C1 第一章内，第二节」「SW-C1 第1章内，第2节」） |
| C-05 | 低 | 外部文档 `PS\回执\P-400\deliverables\P-402\P-210接口对齐清单.md` IF-24（L76）称「P-214/P-212/**四科样板字段齐**」，与 P-215/P-216 无 §4 运行卡实物（C-01）不符；同文件 IF-21（L73）Q9 仍称「第二波尚未发调度」，亦被 2026-12-29 11:34 后回执与统筹回执证伪（该文为 P-400 只读件，本次不改）。 | P-400 对齐清单 L73、L76；`PS\回执\P-210\20261229-第二波四科首棒统筹回执.md` L4-L5；本 findings 2.5 | P-400/P-402 复核更正 IF-21/IF-24 表述；P-210 提供「运行卡补齐前不得称字段齐」的事实回执 |
| C-06 | 低 | P-215/P-216 状态文件 `workItems` E01-E05 全部「待启动」（各 L16/L21/L26/L31/L36），与 `nextAction`「首棒只读样板已交、校验 PASS」（L7）及 lastReceipt（L10）不同步；首棒实际部分覆盖 E01（映射定位）与 E05（缺口核对）。P-212/P-214 同为全「待启动」（P-214.json L16-L40），属六科共性状态卫生问题，非化生独有。 | `PS\状态\P-215.json` L7、L11-L42；`PS\状态\P-216.json` L7、L11-L42；对照 `PS\状态\P-214.json` L11-L42 | P-215/P-216 状态维护（P-200 角色模拟，写权限本项目状态文件）；P-210 统筹统一刷新六科 WI 状态或在验收口径中说明「首棒不计 WI 完成」 |
| C-07 | 低 | P-215/P-216 回执引用九面/题数时未提示证据等级：九面 9/0 的内容题是隔离区自编题 `deepen-KK.v1.json#items[28]/[40]`（`questionStatus=quarantine`，未准入），9 条/5 条教材题全部 needs-repair 且无答案解析；易被误读为「客观题证据已就绪」。P-209 源数据本身已如实标注，故仅为回执披露缺口。 | P-209 HX `questionStatus` L711/`sourceStatus` L713、SW L882/L884；`WB\content\quarantine\quiz\deepen-KK.v1.json` items[28]/[40]；question-map HX/SW 状态 | P-215/P-216 下一棒运行卡 `evidence.objective.mode` 填 `none`、`sampleIds` 列 9/5 条教材题并标 needs-repair，另列隔离区题仅作结构验证；P-210 统筹统一口径 |

> 复核工具备注（不计入 C 编号，归口 P-200 复核统筹）：父级脚本 `PS\回执\P-200\subagents\复核-P210六科首棒-20261230\check-p210-six-subjects-review.mjs` L75 用 `Array.isArray(rec.faces)` 判断，但 P-209 的 `subjects[].faces` 实际是**对象**（9 个面键，非数组），导致 L76-L78 的逐面 filled/gap 明细校验被静默跳过（仅 summary 校验 L59-L65 生效）。本次已用独立只读解析逐面确认 HX/SW 均 9 个 `status="filled"`；建议父级修正该判断后复跑。

---

## 四、缺口清单（owner）

| 编号 | 缺口 | 现状证据 | 主 owner / 协同 | 解除条件（摘要） |
| --- | --- | --- | --- | --- |
| G-01 | **化生两科缺 §4 学习节运行卡**（结构性，同 C-01） | `回执/P-215/`、`回执/P-216/` 仅回执；冻结 L52-L84 | P-210 统筹（P-200 角色模拟）；P-215/P-216 下一棒起草 | 各在本科回执目录交 1 份同构 MD/JSON：全字段＋16/13 条 links 逐条＋evidence＋gaps＋sourceRefs；运行路径六步注 owner 与已核状态；≤3 主文件（冻结 L84） |
| G-02 | HX-1-2 六条待修深链 | v1.1 L712（#chem-exam@hxion）、L802/L817/L832/L847（lab-chem、lab-catalog×2、lab-model）、L862（graph）；gaps L1239-L1259 | P-301（R-01/R-02 `openTool(id,{hash,from})`＋`toolEmbedUrl` 透传、chips `data-hash`）；P-313（保留 #chem-exam@hxion 锚点）；P-303（R-05 graph `graphView=chemistry&preset=ionic`，并答复 reference/无 embed 形态） | hash/from 透传落地、graph 离子预设可消费后复跑 `回执/P-205/check-four-subjects-links.mjs`（只读复跑，不改 P-205） |
| G-03 | SW-1-2 五条待修深链＋prokcell 入口缺失 | v1.1 L933（#microscope）、L993（prokcell）、L1008/L1023/L1038（lab-bio/lab-catalog/lab-model）；`labs.js` L501-L508 `SW-01.lab.related` 仅 compare-cell；gaps L1274-L1294 | P-301（hash 透传）；P-314（保留 #microscope；给 SW-01.lab.related 补「原核细胞模型」prokcell 入口，或经 lab-model 带 hash） | 直点可带锚点；prokcell 有实验卡/学习节入口；复跑链接校验 |
| G-04 | HX 9 题 / SW 5 题全部 needs-repair（missing-answer、missing-solution），0 条 active；隔离区样板题未准入 | question-map HX-1-2 9、SW-1-2 5（L20/L30；样例 L141）；P-209 HX-G02/SW-G02；隔离题 `deepen-KK.v1.json#items[28]/[40]` | P-402 内容治理（答案/解析修复）；P-401 内容准入；P-400 隔离区准入（items[28]/[40]） | 修复后按 P-401 判据准入；准入前不计客观掌握、不进 evidence.sampleIds 可用集 |
| G-05 | 分步演示/实验目录 hashRoutes 声明登记不全（功能可通用解析，故映射标「可用」） | P-205 gaps HX L1267、SW L1302；涉及 #HX-LAB-1.2/#HX-LAB-1.3/#SW-01/#exp-* | P-317 外部拓展与实验目录（主）；P-313/P-314/P-312 配合 | plugin.json hashRoutes 补登记；补后复评是否立映射行 |
| G-06 | 化生未入阶段排程：P-208 scope 仅 SX-4-4/WL-3-4 | 样板 L14；P-215/P-216 回执 L6 | P-208 阶段包与学习运营（扩 scope/slice）；P-210 提需求 | scope 扩至 HX-1-2/SW-1-2 后阶段包再生效，否则运行卡仅为样板不进今日调度 |
| G-07 | 六节样板题均缺 `content/exam` chain（考法元数据已落 825 条但应用消费未接） | P-209 HX-G03/SW-G04；P-200 口径 L53 | P-206 考法结构化；P-300 主线/应用层 | exam intents/paths/skills 与题目、学习节接通；P-209 九面「处理路径/核心判断依据」类面才有题级支撑 |
| G-08 | SW-1-2 知识节点与节点卡为空；HX-1-2 三个节点无卡 | map.js SW `nodes=[]`（charOffset 26868）；P-209 SW-G03（`node-card.json` SW-1-2 nodes={}、`content/knowledge/map.json` nodes=[]）；HX-G04（电离方程式/自由移动的离子/原子守恒与电荷守恒无卡） | P-402 内容生产（节点/节点卡）；P-206 结构与考法挂载 | 节点补齐并与 map.js 单一结构源对齐；空节点在运行卡 gaps 保留至补齐 |
| G-09 | P-215/P-216 workItems E01-E05 全「待启动」，首棒进展未回写（同 C-06） | P-215.json L11-L42；P-216.json L11-L42 | P-215/P-216 状态维护（P-200 角色模拟，限本科状态文件写权） | 按实际交付更新 E01/E05 状态或在验收口径中统一说明 |
| G-10 | P-210 校验脚本/对账表口径未切正式 v1.1（同 C-02） | check-p210-reconcile.mjs L9-L10/L24-L28；对账表 L17；P-200 口径 L66 | P-210/P-200（有写权时） | 脚本改读 `unitId-targetId-map.v1.1.json`，基线 52（21/17/1/13），纳入 P-200 v1.1 口径表校验；对账表换版或加勘误行 |

---

## 五、下一棒建议

### 5.1 P-215 化学（HX-1-2）可做项（写权限 `回执/P-215/` 与 `状态/P-215.json`；只读消费 P-205/P-209/应用/content）

1. **补运行卡（G-01/C-01，最高优先）**：在 `PS\回执\P-215\` 新增 1 份同构 Markdown（建议名 `化学学习节运行卡-HX-1-2.md`，文件名不带版本号、版本写文内标题行，符合冻结 L84），字段按冻结 L56-L79 齐套：
   - 标识：`schema=shouzhong/learning-run-card/v1`、subject=HX、sectionId=HX-1-2、title=第二节 离子反应、book=必修第一册、unit=第一章 物质及其变化（证据 map.js HX-C1）；
   - `nodes` 8 个照抄 map.js（charOffset 20209）；`types` 用 P-209 sectionStats 的 HX-1-2-T1=3/T2=1/T3=5，并与 question-map 按 typeId 复核 counts（active=0、needsRepair=9；隔离题不计入）；
   - `links` 16 条照本 findings 2.3 表逐条落 `targetType/targetId/params/status/evidence`，status 仅用四值，证据指向 v1.1 行号与 labs.js/section-labs；
   - `evidence.objective.mode="none"`、`sampleIds` 列 9 条 TEXTBOOK-HX-* 并标 needs-repair；`self=true`（自评不计掌握红线）；隔离区 items[28] 仅作九面结构验证并注明 quarantine；
   - `gaps[]` 合并 P-205 gaps 5 条（v1.1 L1239-L1271）、P-209 HX-G01-G04、本 findings G-02/G-04/G-06/G-07/G-08，每条带 owner/impact/nextCheck；
   - `sourceRefs` 列全路径＋行号（map.js、question-map.json L20/L132、section-labs.json L68-L86、labs.js L1249/L1320、v1.1 L686-L920、P-209 L59-L63/L699-L761）。
2. **运行路径**按冻结 L83 写六步并逐注 owner 与已核状态：总览今日（P-201，未核：scope 未含 HX）→ 学习节 HX-1-2（P-202，只读核对）→ 跟课学/练习（P-203 客观池无可用题，mode=none；P-402/P-401 待修准入）→ 收口（P-202）→ 证据回写（客观/自评分开，P-203；当前无客观样本）→ 次日变化（P-204 回炉＋P-201 deferred，未核）。
3. 状态卫生（G-09）：若获写权，把 E01/E05 按「部分完成/待验收」更新并在 nextAction 指向运行卡；否则在回执注明「WI 状态由 P-210 统筹统一刷新」。
4. 复跑只读校验并把输出贴入回执：`node 回执/P-210/check-four-subjects.mjs`（应仍 exit 0）；P-210 口径迁移后复跑 `check-p210-reconcile.mjs`（基线 52）；可选用 `PS\回执\P-205\check-four-subjects-links.mjs` 做链接级只读复核（不改 P-205）。
5. 不做：不改 9 题内容与准入状态（P-402/P-401）、不改实验/工具实现（P-301/P-303/P-313）、不扩 P-208 scope、不建第二张映射表（冻结 L19/L44/L47）。

### 5.2 P-216 生物（SW-1-2）可做项

1. **补运行卡（G-01/C-01）**：`PS\回执\P-216\生物学习节运行卡-SW-1-2.md`，字段同 5.1；特别如实写：
   - `nodes=[]`（map.js charOffset 26868）且 node-card/knowledge map 双空（P-209 SW-G03），gaps 挂 P-402/P-206（G-08）；
   - `types` SW-1-2-T1=3/T2=1/T3=1（P-209 L892-L927），counts active=0/needsRepair=5；
   - `links` 13 条照 2.3 表（v1.1 L920-L1111）；SW-01 主实验链可用但 `section-labs.nodeIds=[]`（L258）、`labs.js` related 仅 compare-cell（L501-L508），prokcell 待 P-314 补入口（G-03）；
   - evidence 同口径：mode=none、5 条 TEXTBOOK-SW-* 待修、隔离题 items[40] 仅结构验证（C-07）；
   - gaps 合并 P-205 SW 5 条（L1274-L1309）、P-209 SW-G01-G04 与 G-03/G-04/G-06/G-07/G-08。
2. 运行路径六步同 5.1 第 2 条（P-201 scope 未含 SW；P-203 无可用客观题；P-204 未核）。
3. 状态卫生同 5.1 第 3 条；复跑脚本同 5.1 第 4 条。
4. 不做事项同 5.1 第 5 条（生物演示/模型归 P-314/P-301，题目归 P-402/P-401）。

### 5.3 外部 owner 催办项（按解锁优先级）

| 优先级 | Owner | 催办内容 | 解锁范围 |
| --- | --- | --- | --- |
| 高 | P-301 工具布局 | R-01/R-02：`openTool(id,{hash,from})`＋`toolEmbedUrl` 透传 hash、学习节 chips 带 `data-hash`；R-06 登记规则协同 | 一次解锁 HX 6 待修中 5 条、SW 5 待修中 4 条（演示锚点/工具入口），并影响六科合计 17 待修的主体 |
| 高 | P-402 / P-401 | HX-1-2 9 题、SW-1-2 5 题补答案/解析并按 P-401 准入；P-400 处理隔离区 items[28]/[40] 准入（G-04） | 客观证据从 mode=none 变为可评；九面题级证据（含 exam chain 后）可回填 |
| 中 | P-303 图像数形 | R-05：HX graph 支持 `graphView=chemistry&preset=ionic`；答复 graph `status=reference`/无 embed 形态；SW graph 生物视图与 formula 生物条目是否立项（当前 2 条无配套，不渲染假入口） | HX graph 1 待修＋HX/SW 共 3 条无配套的去留 |
| 中 | P-313 化学演示 | 保留 `#chem-exam@hxion` 锚点；配合 P-317 补 hashRoutes（G-02/G-05） | HX 演示直点 |
| 中 | P-314 生物演示 | 保留 `#microscope`；给 `SW-01.lab.related` 补「原核细胞模型 prokcell」入口或经 lab-model 带 hash（现状仅 compare-cell，labs.js L501-L508） | SW 演示直点＋prokcell 入口（G-03） |
| 中 | P-317 外部拓展与实验目录 | 补登记分步演示/实验目录 hashRoutes（#HX-LAB-1.2/#HX-LAB-1.3/#SW-01/#exp-* 等） | 声明完整性；功能已可通用解析，不阻塞当前可用判定 |
| 中 | P-208 阶段包运营 | 扩 scope/slice 纳入 HX-1-2、SW-1-2（当前仅 SX-4-4/WL-3-4，样板 L14） | 化生样板进入今日调度与排程 |
| 低 | P-206 / P-300 | 接 `content/exam` chain；P-206/P-402 补 SW 空节点与 HX 3 张缺卡（G-07/G-08） | 考法层与节点卡消费、九面题级支撑 |
| 低 | P-210 / P-200 | check-p210-reconcile.mjs 与对账表切正式 v1.1 基线 52（21/17/1/13）；更正 P-400 IF-21/IF-24 表述（C-02/C-05）；统一刷新六科 workItems 状态（C-06/G-09） | 校验闸门与对外口径一致性 |

---

## 六、只读运行命令与输出摘录

工作目录：`E:\高中系统工程\学业工作台`（脚本按 `import.meta.url` 自解析根目录，cwd 不影响）；Node v22.23.2；全程只读，未产生除本 findings.md 外的任何文件。

### 6.1 `node 盘点\项目体系\回执\P-210\check-four-subjects.mjs`（任务项 6 之一）

- exit code：**0**
- stdout 原文：

```text
PASS 四科学习节只读样板：map 四节存在；HX-1-2=9 全待修、SW-1-2=5 全待修；语英 0 条如实；实验挂接有据
```

- 脚本断言位置：`PS\回执\P-210\check-four-subjects.mjs` L11（map 四节）、L14-L17（HX=9/SW=5 全 needs-repair、语英 0 条）、L19-L20（HX-LAB-1.2/HX-LAB-1.3/SW-01）、L22（PASS 输出）。

### 6.2 `node 盘点\项目体系\回执\P-210\check-p210-reconcile.mjs`（任务项 6 之二）

- exit code：**0**
- stdout 原文：

```text
check-p210-reconcile: PASS 六节 links=50（可用19/待修17/待接1/无配套13），九面=54（有据52/缺口2）
```

- 口径说明：该脚本 L9-L10 读取的是旧版 `回执/P-205/unitId-targetId-map.json`（v1）与 `回执/P-205/四科新节-unitId-targetId-map.v1.1-draft.json`（第四棒草案），L24-L28 断言旧基线 50/19/17/1/13；**PASS 不代表正式 v1.1 口径**（正式为 52/21/17/1/13，见 C-02）。脚本 L29 校验 P-209 summary 52/2。

### 6.3 附加只读交叉验证（非任务指定脚本，供父级复核参考）

- `node 盘点\项目体系\回执\P-200\subagents\复核-P210六科首棒-20261230\check-p210-six-subjects-review.mjs` → exit **0**，输出：

```text
check-p210-six-subjects-review: PASS
六节 links=52（可用21/待修17/待接1/无配套13）
YW-1-1=4(1/0/0/3) · YY-0-2=4(0/0/0/4) · SX-4-4=5(2/2/1/0) · WL-3-4=10(3/4/0/3) · HX-1-2=16(9/6/0/1) · SW-1-2=13(6/5/0/2)
九面=54（有据52/缺口2）
六科回执存在=6/6，六科状态均进行中
 - P-215 进行中 | md=1 | workItems=5 | 回执/P-215/20261229-P215首棒-只读样板回执.md
 - P-216 进行中 | md=1 | workItems=5 | 回执/P-216/20261229-P216首棒-只读样板回执.md
```

- 正式 v1.1 哈希校验：`Get-FileHash unitId-targetId-map.v1.1.json -Algorithm SHA256` = `a12edbd44d692feb36c17411d54129d51fa1929a9267314f53f03cb4ba386297`（小写），与 `PS\回执\P-200\proposals\20261230-P210六科学习运行只读对账-v1.1正式口径.md` L5 记载一致。
- 旧口径源化生两节复算（node 只读解析 v1＋草案）：`OLD-SRC HX-1-2 16 {"可用":9,"待修":6,"无配套":1}`；`OLD-SRC SW-1-2 13 {"可用":6,"待修":5,"无配套":2}`，与正式 v1.1 及 P-210 对账表 L15-L16 一致。
- 数据解析方式：JSON 用 `JSON.parse` 只读加载；`map.js`/`labs.js` 为 `window.WB_MAP`/`window.WB_LABS` 赋值脚本，用 Node `vm` 沙箱只读执行后读取，未写入任何文件。
