# P-314 生物实验演示 · 首棒只读盘点（子智能体 p314-audit）

- 执行：p314-audit（P-300 巧传成范-大项目派出，只读）｜日期：2026-12-29
- 依据任务卡：`学业工作台/盘点/项目体系/调度/P-314.md`
- 数据来源（均在 `学业工作台/应用/zones/lab/`）：`experiments-data.js`、`plugin.json`、`bio-*.js`、`生物演示.html`、`demo-interact.js`
- 方法：`experiments-data.js` 用 node vm 沙箱执行后读 `window.LAB_CATALOG` / `window.LAB_EXTERNAL`（未直接 JSON.parse 全文）；其余为 grep/静态读码 + `node --check`。无浏览器运行态。

## 1 39 卡清单（`s==='SW'`，共 39 张）

核对：`labs.length = 103`，`totals.all = 103`，`totals.bySubject = {WL:24, HX:40, SW:39}`；按 `s` 字段实算计数 = {WL:24, HX:40, SW:39}，与 totals 一致 ✅。

| # | id | title | visual.type | visual.key / href | labNote |
|---|---|---|---|---|---|
| 1 | SW-01 | 使用高倍显微镜观察几种细胞 | bench | microscope | 有 |
| 2 | SW-02 | 检测生物组织中的糖类、脂肪和蛋白质 | exam | bio-exam | 有 |
| 3 | SW-06 | 用高倍显微镜观察叶绿体和细胞质的流动 | exam | bio-exam | 有 |
| 4 | SW-07 | 尝试制作真核细胞的三维结构模型 | exam | bio-exam | 有 |
| 5 | SW-08 | 探究植物细胞的吸水和失水 | bench | plasmolysis | 有 |
| 6 | SW-09 | 比较过氧化氢在不同条件下的分解 | reaction | enzyme | 有 |
| 7 | SW-37 | 淀粉酶对淀粉和蔗糖的水解作用 | exam | bio-exam | 有 |
| 8 | SW-38 | 影响酶活性的条件 | exam | bio-exam | 有 |
| 9 | SW-10 | 探究酵母菌细胞呼吸的方式 | bench | respiration | 有 |
| 10 | SW-11 | 绿叶中色素的提取和分离 | bench | pigments | 有 |
| 11 | SW-39 | 探究环境因素对光合作用强度的影响 | exam | bio-exam | 有 |
| 12 | SW-12 | 观察根尖分生区组织细胞的有丝分裂 | exam | bio-exam | 有 |
| 13 | SW-03 | 观察 DNA 和 RNA 在细胞中的分布（旧教材拓展） | compare | dnarna | 有 |
| 14 | SW-04 | 检测细胞中的无机盐与水分（拓展） | exam | bio-exam | 有 |
| 15 | SW-05 | 体验制备细胞膜的方法（旧教材拓展） | demo | SW-05，href=`分步演示.html#SW-05` | 有 |
| 16 | SW-13 | 性状分离比的模拟实验 | exam | bio-exam | **无** |
| 17 | SW-14 | 观察蝗虫精母细胞减数分裂装片 | exam | bio-exam | 有 |
| 18 | SW-15 | 建立减数分裂中染色体变化的模型 | exam | bio-exam | 有 |
| 19 | SW-16 | 制作 DNA 双螺旋结构模型 | model | dna | **无** |
| 20 | SW-17 | 低温诱导植物细胞染色体数目的变化 | exam | bio-exam | 有 |
| 21 | SW-18 | 调查人群中的遗传病 | exam | bio-exam | 有 |
| 22 | SW-19 | 探究自然选择对种群基因频率变化的影响 | exam | bio-exam | 有 |
| 23 | SW-20 | 探究抗生素对细菌的选择作用 | exam | bio-exam | 有 |
| 24 | SW-21 | 模拟生物体维持 pH 的稳定 | exam | bio-exam | 有 |
| 25 | SW-22 | 探索植物生长调节剂的应用 | exam | bio-exam | 有 |
| 26 | SW-23 | 调查草地中某种双子叶植物的种群密度 | exam | bio-exam | 有 |
| 27 | SW-24 | 培养液中酵母菌种群数量的变化 | exam | bio-exam | 有 |
| 28 | SW-25 | 研究土壤中小动物类群的丰富度 | exam | bio-exam | 有 |
| 29 | SW-26 | 调查当地某个生态系统中的能量流动 | exam | bio-exam | 有 |
| 30 | SW-27 | 探究土壤微生物的分解作用 | exam | bio-exam | 有 |
| 31 | SW-28 | 设计制作生态缸，观察其稳定性 | exam | bio-exam | 有 |
| 32 | SW-29 | 调查当地的环境状况，提出保护环境的建议或行动计划 | exam | bio-exam | 有 |
| 33 | SW-30 | 搜集保护生物多样性的实例 | exam | bio-exam | 有 |
| 34 | SW-31 | 制作传统发酵食品 | exam | bio-exam | 有 |
| 35 | SW-32 | 酵母菌的纯培养 | exam | bio-exam | 有 |
| 36 | SW-33 | 土壤中分解尿素的细菌的分离与计数 | exam | bio-exam | 有 |
| 37 | SW-34 | 菊花的组织培养 | exam | bio-exam | 有 |
| 38 | SW-35 | DNA 的粗提取与鉴定 | exam | bio-exam | **无** |
| 39 | SW-36 | DNA 片段的扩增及电泳鉴定 | exam | bio-exam | 有 |

统计：visual.type 分布 = exam 31｜bench 4（SW-01/08/10/11）｜reaction 1（SW-09）｜compare 1（SW-03）｜demo 1（SW-05）｜model 1（SW-16）。labNote 缺 = 3 张（SW-13、SW-16、SW-35），有 = 36 张。
落点结论：31 张 `exam/bio-exam` 落 `#bio-exam`；5 张有专属台（microscope/plasmolysis/respiration/pigments）；SW-05 走 `分步演示.html#SW-05`；SW-03（compare/dnarna）、SW-09（reaction/enzyme）、SW-16（model/dna）落其他演示页，非 `生物演示.html`。
另：`window.LAB_EXTERNAL` 共 46 键，其中 SW 键 12 个（SW-01/03/07/08/12/13/16/19/20/26/28/34），为外部工具（slug/name/note 结构），非实验卡本体。

## 2 28 个教材核心实验模式

来源：`bio-exam.js` 的 `var MODES=[`（L35 起，数组结束 L345），每项 `id/code/title` 见下。`bio-exam.js:351` syncChips 逐项生成芯片；`:381` `window.BioExam={version:'1.1.0',keys:MODES.map(...)}`。

| # | 模式 id | 卡号 code | 标题 | 注册行 |
|---|---|---|---|---|
| 1 | bioassay | SW-02 | 检测生物组织中的糖类、脂肪、蛋白质 | bio-exam.js:37 |
| 2 | bioenzyme | SW-37 / 38 | 探究酶的特性与影响酶活性的条件 | bio-exam.js:48 |
| 3 | biophoto | SW-39 | 探究环境因素对光合作用强度的影响 | bio-exam.js:60 |
| 4 | biomitosis | SW-12 | 观察根尖分生组织细胞的有丝分裂 | bio-exam.js:71 |
| 5 | biogenetics | SW-13 | 性状分离比的模拟实验 | bio-exam.js:82 |
| 6 | biodna | SW-35 | DNA 的粗提取与鉴定 | bio-exam.js:93 |
| 7 | bioph | SW-21 | 探究血浆对 pH 变化的调节作用 | bio-exam.js:103 |
| 8 | yeast | SW-24 | 探究培养液中酵母菌种群数量的变化 | bio-exam.js:114 |
| 9 | pcrgel | SW-36 | DNA 片段的 PCR 扩增与电泳鉴定 | bio-exam.js:125 |
| 10 | quadrat | SW-23 | 用样方法调查草地中某种双子叶植物的种群密度 | bio-exam.js:136 |
| 11 | biowater | SW-04 | 检测细胞中的无机盐与水分 | bio-exam.js:147 |
| 12 | biochloro | SW-06 | 观察叶绿体和细胞质流动 | bio-exam.js:158 |
| 13 | biocell3d | SW-07 | 制作真核细胞三维结构模型 | bio-exam.js:169 |
| 14 | biomeiosis | SW-14 / SW-15 | 减数分裂装片观察与染色体变化模型 | bio-exam.js:180 |
| 15 | biooct | SW-17 | 低温诱导植物细胞染色体数目的变化 | bio-exam.js:191 |
| 16 | bioevolve | SW-19 / SW-20 | 自然选择与抗生素选择 | bio-exam.js:202 |
| 17 | biosurvey | SW-18 | 调查人群中的遗传病 | bio-exam.js:214 |
| 18 | bioauxin | SW-22 | 探索植物生长调节剂的应用 | bio-exam.js:225 |
| 19 | biosoil | SW-25 | 研究土壤中小动物类群的丰富度 | bio-exam.js:236 |
| 20 | bioenergy | SW-26 | 调查生态系统中的能量流动 | bio-exam.js:247 |
| 21 | biodecomp | SW-27 | 探究土壤微生物的分解作用 | bio-exam.js:258 |
| 22 | bioeco | SW-28 | 设计制作生态缸并观察稳定性 | bio-exam.js:269 |
| 23 | bioenv | SW-29 | 调查当地的环境状况并提出保护建议 | bio-exam.js:280 |
| 24 | biobiodiv | SW-30 | 搜集保护生物多样性的实例 | bio-exam.js:291 |
| 25 | bioferment | SW-31 | 制作传统发酵食品 | bio-exam.js:302 |
| 26 | biopure | SW-32 | 酵母菌的纯培养 | bio-exam.js:313 |
| 27 | bioaurea | SW-33 | 土壤中分解尿素的细菌的分离与计数 | bio-exam.js:324 |
| 28 | bioculture | SW-34 | 菊花的组织培养 | bio-exam.js:335 |

计数结论：**实查 28 = 目标 28 ✅**（无需写待核）。
`demo-interact.js` 生物部分：**实查 0**——grep `bio|生物` 无命中；该文件 `supports()` 仅覆盖 incline/projectile/spring/gas/oilfilm/titration/forces（物理/化学场景，L23-27），不含生物模式。故「28 模式」全部来自 `bio-exam.js` 单文件，不是 bio-exam + demo-interact 两处合计。
容器证据：`生物演示.html:69` `<div id="bio-exam" style="display:none"></div>`。

## 3 交互台（6 台 + 页签协调）

| 台名 | 入口 hash | window 全局 | 记录本 | 读数项（`生物演示.html` 内 metric 标签） | 证据 |
|---|---|---|---|---|---|
| 高倍显微镜（SW-01） | `#microscope` | `window.BioMicroscope` | 有：`window.LabNotebook.add({lab:'生物',experiment:'用高倍显微镜观察多种细胞',...})` | 放大倍数 / 当前物镜 / 视野 / 观察状态 | bio-microscope.js:367, :380；生物演示.html:92-95 |
| 质壁分离与复原（SW-08） | `#plasmolysis` | `window.BioPlasmolysis` | 有：`experiment:'探究植物细胞的吸水和失水（质壁分离与复原）'` | 外界溶液 / 水分子净流向 / 液泡体积（相对）/ 液泡颜色 / 原生质层位置 / 细胞活性 | bio-plasmolysis.js:522, :534, :550；生物演示.html:221-226 |
| 跨膜运输（SW-05 卡面） | `#transport` | `window.BioTransport` | 有：`experiment:'跨膜运输实验台'`，另有「读数记录」表 + CSV 导出 | 运输方式 / 净运输方向 / 相对速率 / 是否饱和受限 / 能量供应 / 浓度差 / 限制因素 | bio-transport.js:97, :118, :135-142, :463, :467；生物演示.html:320-326 |
| 酵母菌细胞呼吸（SW-10） | `#respiration` | `window.BioRespiration` | 有：`experiment:'探究酵母菌细胞呼吸的方式'` | 有氧组·CO₂ 检测 / 无氧组·CO₂ 检测 / 有氧组·酒精检测 / 无氧组·酒精检测 / 实验变量 / 反应进度 | bio-respiration.js:426, :437, :451；生物演示.html:435-440 |
| ABO 与 Rh 配血（模拟输血） | `#blood` | `window.BioBlood` | 有：`experiment:'ABO 与 Rh 血型及输血相容性（模拟配血）'`，另有「配血记录」表 + 配血 CSV | 受血者 / 供者血袋 / 主侧 / 次侧 / 配血结论 / Rh 安全评估 | bio-blood.js:288, :688, :715；生物演示.html:533-538, 604-608 |
| 绿叶色素提取与分离（SW-11） | `#pigments` | `window.BioPigments` | 有：`experiment:'绿叶中色素的提取和分离'` | 提取质量 / 滤液颜色 / 滤液细线 / 层析进度 / 色素带数 / 最宽的色素带 | bio-pigments.js:484, :498, :513；生物演示.html:648-653 |
| （页签协调，非独立台） | — | `window.BioTabs` | — | — | bio-tabs.js:47（`{set,active,ids}`）；TABS 表约 L5 = microscope/plasmolysis/transport/respiration/blood/pigments/bio-exam/planar；hashchange 监听约 L46 |

计数：**独立交互台 6 个**（microscope、plasmolysis、transport、respiration、blood、pigments），加 `bio-exam` 教材核心实验台（28 模式）与 `planar` 平面数据面板（`window.LabPlanarHost`，见 §4），页签共 8 项。

## 4 深链 32 键与跨科核对（`plugin.json hashRoutes['生物演示.html']`）

32 键 = 6 独立台 + `#planar` 1 + `#bio-exam` 1 + `#bio-exam@<mode>` 24。

| 键 | 实现证据（文件:行号） | status |
|---|---|---|
| `#microscope` | bio-tabs.js:5 TABS + :32 tabFromHash；bio-microscope.js:380 `BioMicroscope` | 有实现（静态） |
| `#plasmolysis` | bio-tabs.js:5；bio-plasmolysis.js:550 `BioPlasmolysis` | 有实现（静态） |
| `#respiration` | bio-tabs.js:5；bio-respiration.js:451 | 有实现（静态） |
| `#pigments` | bio-tabs.js:5；bio-pigments.js:513 | 有实现（静态） |
| `#transport` | bio-tabs.js:5；bio-transport.js:463 | 有实现（静态） |
| `#blood` | bio-tabs.js:5；bio-blood.js:715 | 有实现（静态） |
| `#planar` | bio-tabs.js:5 TABS 含 planar→`LabPlanarHost`；lab-planar-host.js `show('bio')`（`#bio-planar` DOM） | 有实现（静态）；**共享键**：同键也出现在 `化学演示.html`（30 键含 `#planar`），宿主按 `#bio-planar` 存在与否选 bio/chem |
| `#bio-exam` | 生物演示.html:69 容器；bio-exam.js:378 applyHash / :377 onShow / :381 `BioExam` | 有实现（静态） |
| `#bio-exam@bioassay` | bio-exam.js:37（MODES 项）+ :378 applyHash 解析 `@` 后 `split('-')[0]` | 有实现（静态） |
| `#bio-exam@biodna` | bio-exam.js:93 | 有实现（静态） |
| `#bio-exam@bioph` | bio-exam.js:103 | 有实现（静态） |
| `#bio-exam@yeast` | bio-exam.js:114 | 有实现（静态） |
| `#bio-exam@pcrgel` | bio-exam.js:125 | 有实现（静态） |
| `#bio-exam@quadrat` | bio-exam.js:136 | 有实现（静态） |
| `#bio-exam@biowater` | bio-exam.js:147 | 有实现（静态） |
| `#bio-exam@biochloro` | bio-exam.js:158 | 有实现（静态） |
| `#bio-exam@biocell3d` | bio-exam.js:169 | 有实现（静态） |
| `#bio-exam@biomeiosis` | bio-exam.js:180 | 有实现（静态） |
| `#bio-exam@biooct` | bio-exam.js:191 | 有实现（静态） |
| `#bio-exam@bioevolve` | bio-exam.js:202 | 有实现（静态） |
| `#bio-exam@biosurvey` | bio-exam.js:214 | 有实现（静态） |
| `#bio-exam@bioauxin` | bio-exam.js:225 | 有实现（静态） |
| `#bio-exam@biosoil` | bio-exam.js:236 | 有实现（静态） |
| `#bio-exam@bioenergy` | bio-exam.js:247 | 有实现（静态） |
| `#bio-exam@biodecomp` | bio-exam.js:258 | 有实现（静态） |
| `#bio-exam@bioeco` | bio-exam.js:269 | 有实现（静态） |
| `#bio-exam@bioenv` | bio-exam.js:280 | 有实现（静态） |
| `#bio-exam@biobiodiv` | bio-exam.js:291 | 有实现（静态） |
| `#bio-exam@bioferment` | bio-exam.js:302 | 有实现（静态） |
| `#bio-exam@biopure` | bio-exam.js:313 | 有实现（静态） |
| `#bio-exam@bioaurea` | bio-exam.js:324 | 有实现（静态） |
| `#bio-exam@bioculture` | bio-exam.js:335 | 有实现（静态） |

对齐缺口（重要）：28 个模式中只有 **24** 个有 `#bio-exam@` 深链键；缺 4 个——`bioenzyme`(:48)、`biophoto`(:60)、`biomitosis`(:71)、`biogenetics`(:82) 在 plugin.json 中**无对应 hash 键**（键存在与否不影响页面内芯片切换，但深链清单少 4 条）。→ status：待补键。

跨科错挂核对：
- `生物演示.html` 32 键全部为生物家族（microscope/plasmolysis/respiration/pigments/transport/blood/planar/bio-exam*），**无化学专属键（chem-*）或物理专属键（phy-* / wl*）混入 → 错挂 0**。
- 反向抽查：`化学演示.html` 30 键中无 `bio-*`；`物理演示.html` 21 键中无 `bio-*`；`模型演示.html` 50 键含 `#compare-transport`、`#compare-biomacro`、`#compare-respiration` 3 条**生物模型对比键挂在模型演示页**（属模型对比页，不是生物页，需登记为跨页生物入口，非错挂）；`全真实验室.html` 3 键含 `#bio`。
- `#planar` 双页共享（生物页 + 化学页各挂一次），属共享键，非错挂，但深链清单须标注「双归属」。
- `@info-<模块>` 组合（K-04 LabInfo）与 `#compare` 模型模式结论：静态仅见 `bio-exam.js:357` 调 `window.LabInfo.register(key,{...})`、`model-compare.js` 存在 `#compare-*` 路由 → **待核（需浏览器）**，无法静态证实组合是否渲染。

## 5 静态回归

`node --check`（8 文件全过，通过 8/8）：

| 文件 | 结果 |
|---|---|
| bio-blood.js | PASS |
| bio-exam.js | PASS |
| bio-microscope.js | PASS |
| bio-pigments.js | PASS |
| bio-plasmolysis.js | PASS |
| bio-respiration.js | PASS |
| bio-tabs.js | PASS |
| bio-transport.js | PASS |

hash 键对齐（脚本核对，非人工）：
- plugin.json `生物演示.html` 32 键 vs bio-tabs.js TABS 8 键：8/8 命中（含 planar、bio-exam）。
- plugin.json 24 个 `#bio-exam@` 键 vs MODES 28 id：24/28 命中，缺 4（见 §4）。
- 生物页键跨科检查：化学/物理专属键 0 条。
- 未跑：`relay-dispatch.mjs --check`（不在本子任务范围，交主对话）；浏览器运行态未测（本机无浏览器工具通道，仅静态）。

## 6 待核项

1. **待核（需浏览器）**：`#bio-exam@bioassay` 等 24 条深链的实际跳转与模式切换（`applyHash` 静态逻辑为 `h[0]==='bio-exam'`，`h[1].split('-')[0]` 取 mode id，未见运行态验证）。
2. **待核（需浏览器）**：`@info-<模块>` 组合（LabInfo K-04）是否对每个模式渲染信息卡；`#compare` 模型对比模式（`模型演示.html#compare-transport/biomacro/respiration`）是否与生物台联动。
3. **待核**：4 个无深链键的模式（bioenzyme/biophoto/biomitosis/biogenetics）是否应补进 plugin.json hashRoutes。
4. **待核**：`#planar` 双页共享时的行为（`LabPlanarHost.onShow` 以 `#bio-planar` 存在与否判定 bio/chem）。
5. **证据缺口**：本子任务未读 `model-compare-data.js`、`lab-info.js` 正文，仅按 grep 线索记录；`demo-interact.js` 未逐行读全文，只做了 bio 关键词与 `supports()` 核对。

## 7 一句话结论

生物 39 卡（SW 39/103，bySubject 实算一致）、教材核心模式 28 个（全在 bio-exam.js，demo-interact.js 生物部分为 0）、交互台 6 台 + bio-exam 台 + planar 面板、plugin.json 生物深链 32 键静态全部有实现且无化学/物理键错挂（错挂 0；但 `#planar` 双页共享，且 28 模式中 4 个缺 `@` 深链键），8/8 bio-*.js `node --check` 通过；运行态与 `@info-`/`#compare` 组合待浏览器实测。

---
状态块：已用编号 无｜已定粒度 39卡/28模式/6台/32键/8文件静态｜已用词表 深链键、共享键、跨科错挂、待核（需浏览器）｜已定边界 只读盘点，未改应用文件｜对齐声明 数字均来自脚本/文件实读，未实测项已标「待核」
