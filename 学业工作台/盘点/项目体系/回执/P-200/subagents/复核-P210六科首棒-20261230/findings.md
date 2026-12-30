# P-200 冻结期只读复核 · P-210 六科首棒（P-211—P-216）findings

- 复核日期：2026-12-30｜性质：P-200 冻结期只读复核（只写本目录 `回执/P-200/subagents/复核-P210六科首棒-20261230/`）
- 路径前缀：`项` = `E:\高中系统工程\学业工作台\盘点\项目体系`；`台` = `E:\高中系统工程\学业工作台`
- 复核范围：`回执/P-211`—`P-216` 首棒回执与 `状态/P-211.json`—`P-216.json`；六节（YW-1-1、YY-0-2、SX-4-4、WL-3-4、HX-1-2、SW-1-2）声明与 `项\回执\P-205\unitId-targetId-map.v1.1.json`（正式 v1.1，sha256 `a12edbd44d692feb36c17411d54129d51fa1929a9267314f53f03cb4ba386297`）、`项\回执\P-209\六科九面样板数据-v0.1.json`、`项\回执\P-210\边界与接口冻结.md`（§4 运行卡 v1）是否一致
- 只读边界：未改 `回执/P-210`、`P-211`—`P-216` 状态与回执、`P-205`、`P-209`、`应用/**`、`content/**`；未碰已归档的 P-203/P-204/P-205 与 P-209 冻结快照；本目录只新增 `findings.md`、`HANDOFF.md`、`check-p210-six-subjects-review.mjs` 与三路子复核 `map-A-语英/`、`map-B-数理/`、`map-C-化生/`
- 子复核明细（证据行号、逐条链接表、脚本输出原文）：
  - `项\回执\P-200\subagents\复核-P210六科首棒-20261230\map-A-语英\findings.md`（P-211/P-213）
  - `项\回执\P-200\subagents\复核-P210六科首棒-20261230\map-B-数理\findings.md`（P-212/P-214）
  - `项\回执\P-200\subagents\复核-P210六科首棒-20261230\map-C-化生\findings.md`（P-215/P-216）

---

## 一、总评（一眼结论）

**六科首棒的事实性声明全部属实（无高级别差异、无造假）；但六科 0/6 达到《边界与接口冻结.md》§4「学习节运行卡 v1」的交付要求，且 P-210 自身对账/校验仍停在旧口径 50 条。总判定：可认「六科样板 6/6 已交」，不可认「六科首棒已按冻结契约交付/已验收通过」。**

| 科 | 节 | 首棒形态 | 事实层 | 运行卡 §4 | 正式 v1.1 深链（总：可/修/接/无） | 九面（有据/缺口） | 差异最高级 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P-211 语文 | YW-1-1 | 只读样板（共享表一行＋7 行回执） | 属实 | **缺**（无本科卡） | 4：1/0/0/3 | 9/0 | 中（A-01） |
| P-213 英语 | YY-0-2 | 只读样板（同上） | 属实 | **缺**（无本科卡） | 4：0/0/0/4 | 9/0 | 中（A-01） |
| P-212 数学 | SX-4-4 | 运行样板（独立 MD 卡） | 属实 | **不齐**（无 schema/nodes/types 结构化/links 未对齐 v1.1/evidence/sourceRefs） | 5：2/2/1/0 | 9/0 | 中（B-01—B-03） |
| P-214 物理 | WL-3-4 | 运行样板（独立 MD 卡） | 属实 | **不齐**（同上＋状态合并误标、漏两行） | 10：3/4/0/3 | 7/2 | 中（B-04/B-05） |
| P-215 化学 | HX-1-2 | 只读样板（共享表一行＋7 行回执） | 属实 | **缺**（无本科卡） | 16：9/6/0/1 | 9/0 | 中（C-01） |
| P-216 生物 | SW-1-2 | 只读样板（同上） | 属实 | **缺**（无本科卡） | 13：6/5/0/2 | 9/0 | 中（C-01/C-03） |
| **合计** | 六节 | 6/6 有首棒回执，状态均「进行中」 | 0 失实 | **0/6 完全合规**（4 缺卡＋2 字段不齐） | **52：21/17/1/13** | **54：52/2**（2 gap 全在 WL-3-4） | 无高级别 |

### 差异统计

- 共 **26 条差异**（A-01—A-07、B-01—B-12、C-01—C-07）：**高 0 / 中 12 / 低 14**。
- 归纳为 6 个跨科主题（详见第五节）：
  1. **§4 运行卡未按冻结契约交付（六科全覆盖，中）**：P-211/213/215/216 无本科卡（A-01、C-01）；P-212/214 有同构 MD 但 §4 固定字段不齐（B 组 G-01—G-08）。
  2. **口径差：正式 v1.1（六节 52＝21/17/1/13） vs 旧口径（50＝19/17/1/13，差 SX-4-4 新增 resource #51/#199 可用）**：P-210 对账表、`check-p210-reconcile.mjs`、`状态/P-210.json` nextAction 均停在旧口径（A-03、B-07、C-02）；P-212 样板未覆盖 v1.1 且状态词误标（B-01、B-02）；P-214 样板把待修/无配套合并误标「待接」、漏 `#equilibrium` 与 `#71`（B-04、B-05）。
  3. **状态卫生（中/低）**：六科 `状态/P-21x.json` workItems 全部「待启动」，与「首棒已交、校验 PASS」不同步（A-02、B-06、C-06）。
  4. **证据等级/披露（低）**：九面 52/2 是**字段填充度**，语英化生样例题在隔离区未准入、WL-3-4 2 gap 源于 7 题无答案解析，「9/0」不得读成客观题就绪（A 解读提示、C-07、B-10）；P-212 把 `sx-log`/`VIS-SX-105` 标「可用」证据只到索引存在（B-08）；P-214 未说明两条可用锚点是经实验卡二级进入且 plugin hashRoutes 未登记（B-09）。
  5. **过时/不准确表述（中/低）**：P-212 称「P-315 数学演示无已落盘实现」——`数学演示.html`、`plugin.json#explog`、`math-lab.js` 均在，P-315 已交第一棒回执，v1.1 待接理由是「缺工具登记」（B-03）；P-214 把 P-312 写成「待接/直达 WL-06 模式」——实为 `物理演示.html#equilibrium` 待修、且为「共点力动态平衡（拓展）」非本体（B-05）；P-214 owner 列偏宽含 P-302（B-11）；共享样板「HX/SW 第一节段内」措辞易误读（C-04）。
  6. **旁证勘误（低，不影响六节合计）**：P-200 提案 L25 的 WL-3-1 附注（称 8 条 5/3/0/0）与 v1.1 实测 12 条（3/8/0/1）不符（A-06）；对账表 YY 行混用 `pairingState=no_pairing` 状态词（A-04）；`check-four-subjects.mjs` PASS 证据范围易被外推（A-05）；P-400 对齐清单 IF-24「四科样板字段齐」/IF-21 表述失实（C-05）；v1.1 文件 `note` 仍写「合并草案」措辞（A-07）。

---

## 二、方法、校验与可复现命令

- 复核脚本（本目录，只读断言）：`check-p210-six-subjects-review.mjs` — 从正式 `unitId-targetId-map.v1.1.json` 重算六节 52＝21/17/1/13（含逐节分布）、九面 52/2（summary＋subjects[].faces 明细＋coverage 三口径互证）、六科 `状态/P-21x.json`（进行中 / lastReceipt 可解析 / workItems 非空 / 回执 md 存在），并交叉核对 question-map 题数（SX 38＝29 active/9 待修；WL 7、HX 9、SW 5 全 needs-repair；YW/YY 0）、map.js 节存在、section-labs 挂接（WL-06、HX-LAB-1.2/1.3、SW-01）。
- 正向运行（2026-12-30，exit 0）：

```text
check-p210-six-subjects-review: PASS
六节 links=52（可用21/待修17/待接1/无配套13）
YW-1-1=4(1/0/0/3) · YY-0-2=4(0/0/0/4) · SX-4-4=5(2/2/1/0) · WL-3-4=10(3/4/0/3) · HX-1-2=16(9/6/0/1) · SW-1-2=13(6/5/0/2)
九面=54（有据52/缺口2）
六科回执存在=6/6，六科状态均进行中
 - P-211 进行中 | md=1 | workItems=4 | 回执/P-211/20261229-P211首棒-只读样板回执.md
 - P-212 进行中 | md=2 | workItems=5 | 回执/P-212/20261229-P212首棒-回执.md
 - P-213 进行中 | md=1 | workItems=4 | 回执/P-213/20261229-P213首棒-只读样板回执.md
 - P-214 进行中 | md=2 | workItems=5 | 回执/P-214/20261229-P214首棒-回执.md
 - P-215 进行中 | md=1 | workItems=5 | 回执/P-215/20261229-P215首棒-只读样板回执.md
 - P-216 进行中 | md=1 | workItems=5 | 回执/P-216/20261229-P216首棒-只读样板回执.md
```

- 负向验证：把预期基线临时改为旧口径 50/19 执行副本 → 报 `六节合计 total 期望 50，实得 52`、`可用 期望 19，实得 21`，exit 1（脚本能 FAIL）；临时副本已删。
- 现有脚本只读复跑（均 exit 0）：`回执/P-210/check-four-subjects.mjs` PASS；`回执/P-210/check-p210-reconcile.mjs` PASS（**旧口径 50**）；`回执/P-212/check-math-sample.mjs` PASS；`回执/P-214/check-physics-sample.mjs` PASS。注意：四项 PASS 都不校验 §4 运行卡字段，也不能证明 v1.1 口径。
- 复核中修正自身脚本一处盲点：P-209 `subjects[].faces` 为**对象**（9 面键）非数组，初版 `Array.isArray` 会静默跳过明细校验；已改为兼容对象/数组并加 `faces.length===9` 与 `coverage` 断言后复跑 PASS。

---

## 三、逐科证据摘要（声明—事实）

### 3.1 P-211 语文 YW-1-1（详见 map-A）

- 回执：`项\回执\P-211\20261229-P211首棒-只读样板回执.md`（7 行）；状态 `状态/P-211.json` status=进行中、lastReceipt 可解析、E01—E04 全「待启动」。
- 事实核对：`应用/data/map.js` YW-C1「第一单元」第 1 节 `YW-1-1 沁园春·长沙`，**nodes=7**（证据 charOffset 33717）；question-map 815 条中 **YW=0**；section-labs 46 条无 YW 记录，labs.js 无 YW；`check-four-subjects.mjs` exit 0。全部属实。
- 正式 v1.1（行 L565-623）：4 条＝可用 1（resource #1 沁园春·长沙，外链·站内检索）/ 无配套 3（lab、model、tool，targetId=null）。与对账表 L11 一致。
- 九面：9/0（questionId=`deepen-KK.v1.json#items[57]`，**隔离区自编题未准入**；G01 no-question-map-entry、G02 no-types-definition、G03 candidate-in-quarantine）。
- 运行卡：`回执/P-211/` 仅 1 个回执文件，样板寄居 `回执/P-210/20261229-第二波四科学习节样板.md` L7 一行＋通用路径 → **缺 §4 运行卡**（A-01，中）。

### 3.2 P-213 英语 YY-0-2（详见 map-A）

- 回执：`项\回执\P-213\20261229-P213首棒-只读样板回执.md`；状态 P-213.json 进行中、E01—E04 全「待启动」。
- 事实核对：`YY-C0 WELCOME UNIT` 第 2 节 `YY-0-2 Reading and Thinking`，**nodes=7**（charOffset 56328）；question-map **YY=0**；section-labs/labs.js 无 YY；脚本 exit 0。属实。
- 正式 v1.1（L625-683）：4 条＝**全无配套**（lab/model/tool/resource 均 targetId=null，pairingState=no_pairing，clickable=0）；与对账表 L12 一致。
- 九面：9/0（`QJ-YY-YD-002-01` 在 `content/quarantine/quiz/quiz.json`，隔离区未准入；G01—G03 同构）。
- 运行卡：同 P-211，**缺**（A-01，中）。

### 3.3 P-212 数学 SX-4-4（详见 map-B）

- 回执：`项\回执\P-212\20261229-P212首棒-回执.md`；交付 `数学学习节样板-SX-4-4.md`、`check-math-sample.mjs`、`skills/sz-shuxue-learning-run/SKILL.md`；状态进行中、E01—E05 全「待启动」（与样板 E01/E05 已交、E02/E04 部分、E03 未完成不一致，B-06）。
- 事实核对：question-map SX-4-4 **38 条＝active 29/needs-repair 9**（9 条均 missing-answer+missing-solution）；T1—T5＝2/11/9/12/4；map.js `SX-C4 第四章` `SX-4-4 4.4 对数函数` **nodes=7**；`textbook-SX-61` 存在；figures.js 有 `sx-log`（secId=SX-4-4）；crosswalk 有 `SX-C-1225↔VIS-SX-105`（但 VIS-SX-105 自身状态「待用户终判接入·可预览」）；tool-index 有 graph(reference 无 embed)/formula/solve；section-labs 无 SX。回执硬声明属实，脚本 exit 0。
- 正式 v1.1（L319-391）：**5 条＝可用 2（resource #51、#199）/ 待修 2（graph preset=log、formula q=对数函数）/ 待接 1（数学演示.html#explog）/ 无配套 0**。样板写于 12-29 11:16（v1.1 落盘 15:21），未提 v1.1、#51/#199、#explog；其自建表把 `sx-log`/`VIS-SX-105` 标「可用」（**不在 P-205 links**，不可与 links 可用数混算，B-01/B-08）、把 graph/formula 误标「待接」（应为待修，B-02）、自设「lab 无配套」（v1.1 该节无无配套行）、并列 `solve`（两版映射均无该行）、并称 P-315「无已落盘实现」（页面/锚点/路由已在，P-315 已交第一棒回执，B-03）。SKILL sourceRefs 仍指旧 v1 map。
- 九面：9/0（样例题 TEXTBOOK-SX-57，active）；样板未引用九面（B-10）。
- 运行卡：有同构 MD，但缺 schema、结构化 nodes/types（无分题型状态计数）、逐条 links（与 v1.1 不对齐）、evidence.objective/self、sourceRefs、路径提供方/核验标注（G-01—G-08）。

### 3.4 P-214 物理 WL-3-4（详见 map-B）

- 回执：`项\回执\P-214\20261229-P214首棒-回执.md`；交付 `物理学习节样板-WL-3-4.md`、`check-physics-sample.mjs`、`skills/sz-wuli-learning-run/SKILL.md`；状态进行中、E01—E05 全「待启动」（B-06）。
- 事实核对：question-map WL-3-4 **7 条全 needs-repair**（T1=1/T2=4/T3=2，均 missing-answer+missing-solution）；`node-card.json` 该节 nodes={}、map.js **nodes=0**；section-labs `WL-3-4→WL-06`（nodeIds=[]）；labs.js 含 WL-06（L311）；`check-physics-sample.mjs` exit 0。回执硬声明属实。
- 正式 v1.1（L170-318，与 v1 逐行相同）：**10 条＝可用 3（WL-06、分步演示.html#WL-06、实验目录.html#exp-WL-06）/ 待修 4（物理演示.html#equilibrium、lab-phy、lab-catalog、resource #71）/ 待接 0 / 无配套 3（targetId=null，suggested=lab-model/graph/formula）**。样板把 lab-phy/lab-model/graph/formula/lab-catalog 合并标「待接」（B-04，中）；漏列 `#equilibrium`（实为「共点力动态平衡（拓展）」非本体、待修）与 resource #71（仍挂 WL-2-4，归 P-402 C-01）（B-05，中）；把 P-312 写成「无状态/待接/直达 WL-06 模式」不准确（P-312 有状态文件但无自有回执，B-05）；owner 列偏宽含 P-302（B-11）；两条二级链可用未注 hashRoutes 未登记（B-09）。
- 九面：**7/2**，缺「处理路径」「核心判断依据」，根因 7 题无答案/解析，回填归 P-402/P-401；样板未引用九面（B-10）。
- 运行卡：同 P-212，字段不齐（G-01—G-08）。

### 3.5 P-215 化学 HX-1-2（详见 map-C）

- 回执：`项\回执\P-215\20261229-P215首棒-只读样板回执.md`；状态 P-215.json 进行中、E01—E05 全「待启动」（C-06）。
- 事实核对：map.js `HX-C1 第一章` `HX-1-2 第二节 离子反应` **nodes=8**（charOffset 20209）；question-map **9 条全 needs-repair**；section-labs 有 `HX-LAB-1.2`、`HX-LAB-1.3`（labs.js L1249/L1320 实验卡在）；`check-four-subjects.mjs` exit 0。回执声明属实。
- 正式 v1.1（L686-920）：**16 条＝可用 9 / 待修 6（#chem-exam@hxion、lab-chem、lab-catalog×2、lab-model、graph preset=ionic）/ 待接 0 / 无配套 1（formula 候选）**；与对账表 L15 一致；回执「应用目标待 P-205 核」已由正式 v1.1 闭环，下一棒改为归口 P-301/P-303/P-313。
- 九面：9/0（`deepen-KK.v1.json#items[28]` 隔离区自编题未准入，G01—G04）。
- 运行卡：`回执/P-215/` 仅 1 个回执文件 → **缺 §4 运行卡**（C-01，中）。

### 3.6 P-216 生物 SW-1-2（详见 map-C）

- 回执：`项\回执\P-216\20261229-P216首棒-只读样板回执.md`；状态进行中、E01—E05 全「待启动」（C-06）。
- 事实核对：map.js `SW-C1 第1章` `SW-1-2 第2节 细胞的多样性和统一性` **nodes=[] 空**（charOffset 26868，独立证实对账表说法，但本科回执与四科样板未披露，C-03）；question-map **5 条全 needs-repair**；section-labs `SW-01`（nodeIds=[]；labs.js L471，related 仅 compare-cell 无 prokcell，L501-508）；脚本 exit 0。回执声明属实。
- 正式 v1.1（L920-1111）：**13 条＝可用 6 / 待修 5（生物演示.html#microscope、prokcell、lab-bio、lab-catalog、lab-model）/ 待接 0 / 无配套 2（graph/formula 候选）**；与对账表 L16 一致。
- 九面：9/0（`deepen-KK.v1.json#items[40]` 隔离区自编题未准入，G01—G04）。
- 运行卡：`回执/P-216/` 仅 1 个回执文件 → **缺 §4 运行卡**（C-01，中）。共享样板「HX/SW 第一节段内」措辞易误读为第一节（C-04）。

---

## 四、对照《边界与接口冻结.md》§4 运行卡 v1 的符合度

| 要求（冻结 §4） | P-211 | P-213 | P-212 | P-214 | P-215 | P-216 |
| --- | --- | --- | --- | --- | --- | --- |
| 每科首棒至少 1 份运行卡，交付在 `回执/<项目号>/` | 缺（共享表） | 缺 | 有 MD 卡 | 有 MD 卡 | 缺 | 缺 |
| `schema=shouzhong/learning-run-card/v1` | — | — | 无 | 无 | — | — |
| `subject/sectionId/title/book/unit` | 部分（共享行） | 部分 | 有 | 有 | 部分 | 部分 |
| `nodes` 全量 | 无 | 无 | 未填（实际 7） | 散文 nodes={}（实际 0） | 无（实际 8） | 无（实际 0） |
| `types[{typeId,name,counts}]` | 无（未定义） | 无（未定义） | 仅总数 | 仅总数 | 无 | 无 |
| `links[{targetType,targetId,params,status,evidence}]` 逐条、四态词表 | 无 | 无 | 5 行自建，与 v1.1 不对齐、状态词误用 | 合并行，状态误用、漏 2 行 | 无 | 无 |
| `evidence{objective{mode,sampleIds},self}` | 无 | 无 | 无 | 无 | 无 | 无 |
| `gaps[{item,owner,impact,nextCheck}]` | 单元格叙述 | 单元格叙述 | 有表但无精确 owner（#71→P-402 等） | 有表但 owner 偏宽/漏 #71 | 单元格叙述 | 单元格叙述 |
| `sourceRefs` | 无 | 无 | 无（SKILL 指旧 v1） | 无（SKILL 指 v1 导出） | 无 | 无 |
| 六步运行路径逐步注 P-201—P-208 提供方＋「是否已核」 | 无 | 无 | 散文 | 散文 | 无 | 无 |

结论：**六科 0/6 完全合规；P-212/P-214 有骨架（可补字段），P-211/213/215/216 需在各自回执目录新建卡（可参照 P-212/P-214 骨架并补齐 §4 全字段）。**

---

## 五、差异清单（合并 26 条）

级别口径：高＝事实错误/阻断验收；中＝契约不合规、口径不一致、状态词误用、状态脱节、校验基线过时；低＝表述精度、披露粒度、旁证勘误。**本次无高级别。**

| 合并组 | 原编号 | 级别 | 一句话差异 | 归口 |
| --- | --- | --- | --- | --- |
| 1. §4 运行卡缺失 | A-01（P-211、P-213）、C-01（P-215、P-216） | 中 | 四科仅在 P-210 共享样板表各占 1 行，无本科运行卡；违反冻结 L52-84 | P-211/P-213/P-215/P-216 下一棒补卡；P-210 验收 |
| 2. §4 运行卡字段不齐 | B 组 G-01—G-08（P-212、P-214） | 中 | 有 MD 骨架但缺 schema/nodes/types/逐条 links/evidence/sourceRefs/路径提供方标注 | P-212/P-214 补字段 |
| 3. 旧口径 50 未切 v1.1 | A-03、B-07、C-02 | 中 | `check-p210-reconcile.mjs`、对账表 L4/L17、`状态/P-210.json` nextAction 均写 50（19/17/1/13），正式 v1.1 为 52（21/17/1/13）；语英化生 WL 五行不变，仅 SX +2 | P-210/P-200 有写权时迁移脚本基线 52 并更新对账表与状态 |
| 4. P-212 样板未对齐 v1.1 | B-01、B-02 | 中 | 未覆盖 #51/#199/#explog；`sx-log`/`VIS-SX-105` 不在 links 却计入「可用」；graph/formula 误标待接；`solve` 未入映射；自设 lab 无配套 | P-212 按 v1.1 逐条重写；P-205 评估 figure/crosswalk/solve 是否立行 |
| 5. P-214 样板状态误标与漏行 | B-04、B-05 | 中 | 10 条合并标「待接」（实为待修 4/无配套 3/待接 0）；漏 `#equilibrium`、resource #71；P-312 表述不准 | P-214 按 v1.1 逐条重写 |
| 6. P-212/P-315 表述过时 | B-03 | 中 | 「P-315 无已落盘实现」与实物不符（页面/锚点/路由在，第一棒回执 12-29 11:30 已交）；待接理由应为「缺工具登记」 | P-212 更正；P-301/P-315 推登记 |
| 7. 状态 workItems 未回写 | A-02(b)、B-06、C-06 | 中（B-06）/低（A-02、C-06） | 六科 workItems 全「待启动」，与首棒已交、校验 PASS 不同步；语英 nextAction owner 多 P-205 少 P-207/P-202 | 六科各自状态文件回写；P-210 统一口径 |
| 8. 旁证：P-400 清单表述失实 | C-05 | 中 | `回执/P-400/deliverables/P-402/P-210接口对齐清单.md` IF-24 称「四科样板字段齐」、IF-21 称「第二波尚未发调度」，均与实物不符（只读，不改） | P-400/P-402 更正；P-210 提供事实回执 |
| 9. 证据等级/披露 | C-07、B-08、B-09、A-05、B-10 | 低 | 九面「9/0」≠客观题就绪；隔离区题未准入未在回执提示；sx-log/VIS-SX-105 可用证据只到索引存在（前者还要「待用户终判接入」）；WL 两条可用锚点为二级进入且 hashRoutes 未登记、clickable 实为 3 行；check-four-subjects 证据范围有限；数理样板未消费九面 7/2 | 各科运行卡 evidence/links/gaps 如实标注；P-210 样板修订 |
| 10. 措辞/归口精度 | C-04、C-03、B-11、B-12、A-04、A-07 | 低 | 「第一节段内」易误读；SW-1-2 nodes=[] 未在本科披露；P-214 owner 列含 P-302 偏宽；SX 未给分题型状态与缺陷类型；对账表混用 `no_pairing` 状态词；v1.1 `note` 仍写「合并草案」 | P-210 修订样板/对账表；P-214/P-212 补；P-205/P-200 定稿措辞 |
| 11. 提案附注勘误 | A-06 | 低 | P-200 提案 L25 称 WL-3-1「8 条（5 可用/3 待修/0/0）」；实测 v1.1 WL-3-1 为 12 条（3 可用/8 待修/0/1）；不影响六节合计 52 | P-200/P-205 勘误附注 |

---

## 六、缺口清单（合并归口）

| 缺口 | 现状证据 | 主 owner | 解除条件 |
| --- | --- | --- | --- |
| 六科运行卡不合规（上表组 1、2） | 本 findings §四 | P-211/213/215/216 新建卡；P-212/214 补字段；P-210 验收 | 各科 `回执/P-21x/` 交 1 份 §4 全字段同构卡，≤3 主文件，文件名不带版本号 |
| 17 条待修＋1 条待接深链 | v1.1 六节：SX graph/formula/#explog；WL #equilibrium/lab-phy/lab-catalog/#71；HX #chem-exam@hxion/lab-chem/lab-catalog×2/lab-model/graph；SW #microscope/prokcell/lab-bio/lab-catalog/lab-model | P-301（R-01/R-02 hash/from 透传、R-06 数学演示登记）为主，协同 P-303（R-05 参数/预设）、P-313、P-314、P-312、P-315（保锚点）、P-402（WL #71 错挂 WL-2-4→WL-3-4 合入并 rebuild） | 透传/登记/挂接落地后复跑 P-205 链接校验（只读） |
| 13 条无配套 | YW 3、YY 4、WL 3、HX 1、SW 2 | P-402/P-317/P-303/P-301（内容与工具侧新增）；P-205 判定 | 按 v1.1 gaps 复评条件；不得硬凑入口 |
| 待修题 30 条（SX 9、WL 7、HX 9、SW 5，均 missing-answer+missing-solution）＋语英客观/题型 0 | question-map；P-209 gaps | P-402 修复 / P-401 准入 | 补答案解析并准入；WL 回填后重核九面 2 gap |
| 隔离区样例题未准入（YW `deepen-KK#items[57]`、YY `quiz#QJ-YY-YD-002-01`、SX `TEXTBOOK-SX-57`…、HX `items[28]`、SW `items[40]`） | P-209 questionStatus=quarantine | P-400 准入 / P-206 | 准入前只作九面结构验证，不入 sampleIds/客观池 |
| 节点/节点卡空缺 | SW-1-2 nodes=[] 且 node-card 空；WL-3-4 nodes=0；HX-1-2 3 节点无卡 | P-402 内容 / P-207 导航口径 | 单一结构源补齐并挂运行卡 gaps |
| 六节样板题均缺 `content/exam` chain | P-209 gaps | P-206 考法 / P-300 主线 | 应用消费与 chain 接通 |
| 阶段包 scope 仅 SX-4-4/WL-3-4 | 共享样板 L14 | P-208 | 扩 scope 后语英化生才进排程 |
| P-203 SX 25 候选待独立验收 | P-212 样板；question-map 无 reviewStatus 字段 | P-203 / P-200 验收线 | 独立解 5/5＋抽/全解后合入 active |
| 实跑链路与独立验收缺失 | P-210-E02/E03 待启动；运行路径均未实跑 | P-201/P-202/P-204 + P-300 竖切；P-210 统筹 | 至少 1 条今日→学习节→收口实跑证据，才可认 P-210-E02/E03 |
| P-210 校验/对账口径滞后 | 上表组 3 | P-210/P-200（有写权时） | `check-p210-reconcile.mjs` 切 v1.1、基线 52；对账表/状态更新 |

---

## 七、下一棒建议

### 7.1 解冻/有写权后第一优先（P-210/P-200 口径收口）

1. 把 `回执/P-210/check-p210-reconcile.mjs` 改为只读 `回执/P-205/unitId-targetId-map.v1.1.json`，断言六节 52＝21/17/1/13 并纳入九面逐面校验；更新 `回执/P-210/20261229-P210-六科样板对账表.md`（或加勘误行：合计 50→52、SX 行 5 条 2/2/1/0）与 `状态/P-210.json` nextAction。
2. 直接复用本目录 `check-p210-six-subjects-review.mjs` 作为复核闸门（只读、exit 0/1 有负向验证）。
3. 对账表再把 `pairingState` 与状态四词分列（A-04）；P-200 提案 L25 WL-3-1 附注勘误（A-06）；P-400 清单 IF-21/IF-24 由 P-400 更正（C-05）。

### 7.2 六科下一棒（各自写权内：`回执/P-21x/` 与 `状态/P-21x.json`）

- **P-211 语文 / P-213 英语 / P-215 化学 / P-216 生物**：各在本科回执目录新建 1 份 `*学习节运行卡-<节>.md`，按冻结 §4 全字段：schema、subject/sectionId/title/book/unit、nodes（YW 7、YY 7、HX 8、SW 0 如实）、types（语英 `[]` 并注「未定义」；化生引 P-209 sectionStats，counts active=0/needsRepair=9 或 5）、links 逐条照 v1.1（YW 4、YY 4、HX 16、SW 13，含 params/status/owner/evidence 行号）、evidence.objective.mode="none" 且 sampleIds 只列待修教材题、隔离区题单列「仅结构验证」、self 如实、gaps 合并 v1.1 顶层 gap 与 P-209 G01—G03（含 owner/impact/nextCheck）、sourceRefs（v1.1 行号、map.js、question-map、section-labs、labs.js、P-209）；六步运行路径逐步标提供方与「未核」；回执补一句 `check-four-subjects.mjs` 证据范围说明；状态 workItems 回写为进行中/待验收（不得自标完成）。
- **P-212 数学**：深链表按 v1.1 重写为 5 条（可用 #51/#199；待修 graph/formula；待接 `#explog` 并引 P-315 第一棒回执与 P-301 R-06）；`sx-log`/`VIS-SX-105` 单列「索引证据（未入 links；VIS-SX-105 待用户终判接入）」；修正「P-315 无实现」表述；补 §4 字段（nodes 7、types 分题型状态与 missing-answer+missing-solution 缺陷、evidence P-203 25 候选中立验收前不标 auto、sourceRefs、路径标注、九面 9/0）；增强 `check-math-sample.mjs` 断言 v1.1 分布；回写 workItems。
- **P-214 物理**：按 v1.1 10 条逐条贴入（可用 3、待修 4 含 `#equilibrium` 与 #71、待接 0、无配套 3 不渲染入口）；更正 P-312 行（`#equilibrium` 为「共点力动态平衡（拓展）」非本体，待修 hash 透传；P-312 有状态无自有回执）；owner 拆行（hash→P-301，参数→P-303，锚点/本体→P-312，demo 登记→P-315，P-302 限推荐卡/降级）；注二级进入与 hashRoutes 未登记；补 §4 字段（nodes:[] 附证据、types 3 条全 needsRepair、evidence mode=none、九面 7/2 缺面与回填条件、sourceRefs）；增强 `check-physics-sample.mjs`；回写 workItems。

### 7.3 外部 owner 催办（按解锁量排序）

1. **P-301 工具布局（最高）**：R-01/R-02 `openTool(id,{hash,from})`＋`toolEmbedUrl` 透传 hash、chips `data-hash`；R-06 登记数学演示工具 → 一次解锁六节 17 条待修中的主体（SX 2、WL 3、HX 5、SW 4）与 SX 1 条待接。
2. **P-402/P-401/P-400**：30 条待修题补答案/解析并准入（SX 9、WL 7、HX 9、SW 5）；WL #71 错挂合入 C-01；隔离区样例题准入裁定；WL 回填后重核九面 2 gap。
3. **P-303 图像数形**：R-05 消费 SX graph/formula、HX graph preset 参数；答复 graph `reference`/无 embed 形态；WL/SW/HX 剩余无配套是否立项。
4. **P-313/P-314/P-315/P-312**：保锚点（`#chem-exam@hxion`、`#microscope`、`#explog`、`#equilibrium`）；P-314 给 `SW-01.lab.related` 补 prokcell 入口；P-312 补 `plugin.json` hashRoutes（`#WL-06`、`#exp-WL-06`）并决策力的合成本体演示。
5. **P-206/P-300**：`content/exam` chain 接入。**P-208**：扩 scope 至其余四科。**P-203**：SX 25 候选中立验收。**P-201/P-202/P-204**：运行路径实跑证据。

---

## 八、未核/无证据声明

- 教材 PDF 页码（SX-61 p140/PDF p147）、P-203 25 候选中立解结果、P-402 变更清单 C-01 正文：本次只读范围未展开，标「无本次取证证据」，不判真伪。
- `app.js`/`subject.js`/`toolEmbedUrl` 源码行号来自 P-205 v1.1 `evidence` 字段转引，未逐行打开应用源码复验；直接验证的是数据文件（map.js、figures.js、crosswalk、tool-index、labs.js、resources.js、plugin.json、section-labs.json、question-map.json、node-card.json、quarantine 题源）。
- P-209 九面数据按任务指定读取 v0.1；P-209 后续版本（v5.x）未核。
- 未运行 P-205 的 `check-link-targets.mjs`/`check-merged-v1.1.mjs`（证据已由 P-205 交付，本次未复跑）。

---

## 九、本目录产物

- `check-p210-six-subjects-review.mjs` — 只读复核脚本（PASS 输出见第二节）
- `findings.md` — 本文件（总 findings）
- `HANDOFF.md` — 交接单
- `map-A-语英/findings.md`、`map-B-数理/findings.md`、`map-C-化生/findings.md` — 三路并行子复核原始明细