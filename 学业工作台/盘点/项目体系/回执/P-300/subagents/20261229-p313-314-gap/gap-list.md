# P-313 化学 / P-314 生物 · 内容缺口清单（2026-12-29 · 子智能体 p313-314-gap 回稿，主对话代写落盘 + 补核）

> 主对话补核（node 解析 `experiments-data.js`，2026-12-29）：`labs=103`（WL 24 / HX 40 / SW 39）；**缺 labNote 共 21 张** = WL 11（WL-09、11、13、14、15、16、17、18、19、23、24）+ **HX 7（HX-LAB-6、7、8、10、11、15、18）** + **SW 3（SW-13、SW-16、SW-35）**；`bio-exam` 卡 31 张 **全部带 `visual.mode`**（0 缺），覆盖 `bio-exam.js` 28 个模式 **28/28**；`chem-exam` 卡 34 张全部带 mode，覆盖 `chem-exam.js` 26 个模式 **26/26**。→ 原「4 模式缺 @ 深链键」不成立，改为「模式↔卡映射完整」。

## A 化学（P-313）

- 8 个 subtab 键（`化学演示.html:49-56`）：bench / co2 / prep / titration / balance / limit / planar / chem-exam。
- 深链：`chem-basics.js:305` `activateChemHash()`（取 `@` 前段）；`chem-exam.js:353` `applyHash()`（`#chem-exam@<mode>`，格式见 `lab-exam-shell.js:25-32`）。
- 26 模式在 `chem-exam.js:29` `MODES`（hxcl2、hxfe、hxeq、hxcell、hxester、hxrate、hxflame、hxsalt、hxprecip、hxgroup、hxcolloid、hxion、hxna、hxperox、hxnahco3、hxcl、hxal、hxfeh2o、hxhalogen、hxsulfur、hxethacid、hxhydrolysis、hxplating、hxfuelcell、hxcomplex、hxsugar）；目录链接生成 `catalog.js:20`、`:22`。

| 编号 | 文件:行 | 现状 | 缺什么 | 建议补法 | 验收判据 |
|---|---|---|---|---|---|
| C-1 | `化学演示.html:60-63`；`planar-csv-panel.js`（grep `LabNotebook` 无命中）；`lab-planar-host.js:1-22`；`chem-basics.js:295` | `#chem-planar` 无「保存到记录本」按钮；同页其余 6 台都有（:117/:134/:205/:260/:322/:408）；曲线面板未接 LabNotebook | `#planar` 读数无法进记录本 | 在 `化学演示.html:61` 旁加按钮 `#planarSave`；`chem-basics.js` 末尾仿 :308-312 写 `LabNotebook.add({lab:'化学',experiment:'速率与浓度曲线',summary:…})` | 切「速率与浓度曲线」→ 点保存 → `#nbCount` +1、`#nbList` 新增一行；未选卡给「暂无数据」 |
| C-2 | `experiments-data.js:1`；`catalog.js:141-196`（`openDetail` 不渲染 labNote） | 40 张 HX 卡中 **7 张缺 labNote**：HX-LAB-6、7、8、10、11、15、18（主对话补核） | 7 张卡的 `labNote` | 在对应卡 `"rtype"` 后补 `"labNote":"到实验室「…」…（化学演示.html#…）"` | `labs.filter(l=>l.s==='HX'&&!l.labNote).length===0`，且每条含 `化学演示.html#` 深链 |

## B 生物（P-314）

- 8 个 subtab（`生物演示.html:53-60`）：microscope / plasmolysis / transport / respiration / blood / pigments / planar / bio-exam；`bio-tabs.js:5` `TABS`，`:32-35` `tabFromHash`。
- 28 模式在 `bio-exam.js`（bioassay…bioculture，id 与行号见子智能体回报）；`bio-exam.js:378` `applyHash()`；`catalog.js:20` 生成 `#bio-exam@<mode>`（仅当 `visual.mode` 存在）。
- 主对话补核：31 张 bio-exam 卡全带 mode，28 模式 28/28 有卡（原 B-4「4 模式缺 @ 深链键」不成立，已销）。

| 编号 | 文件:行 | 现状 | 缺什么 | 建议补法 | 验收判据 |
|---|---|---|---|---|---|
| B-1 | `experiments-data.js:1` | SW-13、SW-16、SW-35 三张卡无 `labNote`（主对话补核） | 3 张卡的 `labNote` | 在卡对象 `"rtype"` 后补 `labNote`（含 `生物演示.html#bio-exam@<mode>`） | `labs.filter(l=>l.s==='SW'&&!l.labNote).length===0` |
| B-2 | `生物演示.html:65-68`；`planar-csv-panel.js`；`lab-planar-host.js:4`（`KEYS.bio=['enz']`） | `#bio-planar` 无保存到记录本按钮 | 酶活性曲线读数入记录本 | 加 `#bioPlanarSave` + `LabNotebook.add({lab:'生物',experiment:'酶活性曲线',…})` | 切「酶活性曲线」→ 保存 → `#nbCount` +1 |
| B-3 | `bio-tabs.js:6`（`CARDS` 只含 microscope/plasmolysis/transport/respiration/pigments/bio-exam）、`:10` 回退 | `blood` 与 `planar` 无实验卡映射，`#bioCardLink` 回退为「查看实验目录」 | blood / planar 的卡号映射 | 补 `blood:['SW-0x','血型与输血']`、`planar:['SW-37','酶活性曲线']`（卡号需按目录核实） | 切「血型与输血」后按钮文本为「查看实验卡 SW-0x · …」且 href 为 `实验目录.html#exp-SW-0x` |

## C 6 个交互台运行态抽测建议（初始态期望值）

| 台 | 深链 | 初始读数 | 怎么判 |
|---|---|---|---|
| 溶液混合演示 | `#bench` | 体积 0 mL；温度 25.0 ℃；状态 空；步数 0；默认 10 mL（化学演示.html:84-87,105,121） | 点「加入烧杯」→ `#benchVol=10 mL`、`#benchCount=1` |
| 中和滴定 | `#titration` | HCl 0.00 mL；pH 13.02；颜色 红色；终点 未到达；步骤 1/5（:232-246） | 点「完成润洗装液」→ `#titStep` 前进 |
| 限量反应演示 | `#limit` | 限量反应物 待反应；n(Fe)=0.25、n(CuSO₄)=0.15；Fe + CuSO₄ → FeSO₄ + Cu；1∶1（:369,386-396） | 点「开始反应」→ 读 `#limitLim/#limitProd/#limitLeft`（限量应为 CuSO₄） |
| 高倍显微镜 | `#microscope` | 100×；10× 低倍镜；未对光；1/7（生物演示.html:92-95,98,162-168） | 点「对光」→ `#microState` 不再为「待对光」 |
| 跨膜运输 | `#transport` | 自由扩散；膜外→膜内；5.10 a.u.；不饱和；不消耗 ATP（:320-326,360,365） | 切「主动运输」→ `#transCarriers/#transAtp` 可用 |
| 血型与输血 | `#blood` | A 型 Rh+；供者 B 型 Rh+；待配血；未配血；病例 1/4（:533-547） | 点「交叉配血」→ `#bloodVerdict` 变化 |

## 未核项

U-5 各台运行态数值（只读了 HTML 初始静态文本，未跑 JS）；B-3 的卡号映射需按目录核实；原 U-1—U-4 已由主对话补核销。
