# P-313 化学实验演示 · 首棒只读盘点（子智能体 p313-audit）

- 日期：2026-12-29 ｜ 范围：只读 `学业工作台/应用/zones/lab/`，本文件为唯一写入
- 输入：`调度/P-313.md`（全文已读）；`experiments-data.js`、`plugin.json`、`化学演示.html`、`chem-*.js`、`demo-interact.js`、`model-reaction.js`、`lab-info.js`、`catalog.js`、`lab-coach.js`、`demo-player.js`
- 证据口径：静态读取（行号为本文件实测）；运行态未实测（无浏览器）→ 标「待核（需浏览器）」

## 1 40 卡清单（`s==='HX'`）

计数核验（python 解析 `window.LAB_CATALOG`）：`labs.length=103`；`totals={all:103, exclusive:103, bySubject:{WL:24, HX:40, SW:39}}`；`HX 实查 40` ✓。
`window.LAB_EXTERNAL` 为 dict，含 HX 键 15 个（HX-LAB-2.6/2.9/3/5/6/7/8/10/11/13/14/15/16/18/19），另含 WL 20 / SW 12。
`visual.type` 分布：exam 34 ｜ bench 4 ｜ demo 1 ｜ model 1。`labNote`：有 33 ｜ 无 7（#26、27、28、30、32、34、38）。

| # | id | title | visual.type | visual.key / href | labNote |
|---|---|---|---|---|---|
| 1 | HX-LAB-1.1 | 氢氧化铁胶体的制备与丁达尔效应 | exam | chem-exam | 有 |
| 2 | HX-LAB-1.2 | 电解质溶液的导电性 | exam | chem-exam | 有 |
| 3 | HX-LAB-1.3 | 硫酸钠与氯化钡的离子反应 | exam | chem-exam | 有 |
| 4 | HX-LAB-2.1 | 钠的取用、切割与表面氧化 | exam | chem-exam | 有 |
| 5 | HX-LAB-2.2 | 钠在空气中加热 | exam | chem-exam | 有 |
| 6 | HX-LAB-2.3 | 过氧化钠与水反应 | exam | chem-exam | 有 |
| 7 | HX-LAB-2.4 | 碳酸钠与碳酸氢钠的性质对比 | demo | HX-LAB-2.4 | 有 |
| 8 | HX-LAB-2.5 | 碳酸钠与碳酸氢钠的热稳定性 | exam | chem-exam | 有 |
| 9 | HX-LAB-2.6 | 焰色试验 | exam | chem-exam | 有 |
| 10 | HX-LAB-2.7 | 氢气在氯气中燃烧 | exam | chem-exam | 有 |
| 11 | HX-LAB-2.8 | 氯气的漂白实验（干燥与湿润有色纸条对比） | exam | chem-exam | 有 |
| 12 | HX-LAB-2.9 | 氯离子的检验 | exam | chem-exam | 有 |
| 13 | HX-LAB-2.10 | 配制 100 mL 1.00 mol·L⁻¹ NaCl 溶液 | bench | prep | 有 |
| 14 | HX-LAB-1 | 配制一定物质的量浓度的溶液 | bench | prep | 有 |
| 15 | HX-LAB-3.5b | 铁与水蒸气的反应 | exam | chem-exam | 有 |
| 16 | HX-LAB-3.1 | 氢氧化铁与氢氧化亚铁的生成 | exam | chem-exam | 有 |
| 17 | HX-LAB-3.2 | KSCN 检验 Fe³⁺ | exam | chem-exam | 有 |
| 18 | HX-LAB-3.3 | Fe³⁺ 与 Fe²⁺ 的相互转化 | exam | chem-exam | 有 |
| 19 | HX-LAB-3.4 | 铝与盐酸的反应 | bench | limit | 有 |
| 20 | HX-LAB-3.5 | 铝、氧化铝与氢氧化钠溶液的反应 | exam | chem-exam | 有 |
| 21 | HX-LAB-2 | 铁及其化合物的性质 | exam | chem-exam | 有 |
| 22 | HX-LAB-4.1 | 卤素单质间的置换反应 | exam | chem-exam | 有 |
| 23 | HX-LAB-3 | 同周期、同主族元素性质的递变 | exam | chem-exam | 有 |
| 24 | HX-LAB-4 | 用化学沉淀法去除粗盐中的杂质离子 | exam | chem-exam | 有 |
| 25 | HX-LAB-5 | 不同价态含硫物质的转化 | exam | chem-exam | 有 |
| 26 | HX-LAB-6 | 化学能转化成电能（原电池） | exam | chem-exam | 无 |
| 27 | HX-LAB-7 | 化学反应速率的影响因素 | exam | chem-exam | 无 |
| 28 | HX-LAB-8 | 搭建球棍模型认识有机化合物分子结构的特点 | model | ch4 | 无 |
| 29 | HX-LAB-9 | 乙醇、乙酸的主要性质 | exam | chem-exam | 有 |
| 30 | HX-LAB-10 | 探究影响化学平衡移动的因素 | exam | chem-exam | 无 |
| 31 | HX-LAB-16 | 沉淀的生成、溶解与转化 | exam | chem-exam | 有 |
| 32 | HX-LAB-11 | 强酸与强碱的中和滴定 | bench | titration | 无 |
| 33 | HX-LAB-12 | 盐类水解的应用 | exam | chem-exam | 有 |
| 34 | HX-LAB-15 | 电解氯化铜溶液（电解原理） | exam | chem-exam | 无 |
| 35 | HX-LAB-13 | 简单的电镀实验 | exam | chem-exam | 有 |
| 36 | HX-LAB-14 | 制作简单的燃料电池 | exam | chem-exam | 有 |
| 37 | HX-LAB-17 | 简单配合物的形成 | exam | chem-exam | 有 |
| 38 | HX-LAB-18 | 乙酸乙酯的制备与性质 | exam | chem-exam | 无 |
| 39 | HX-LAB-19 | 有机化合物中常见官能团的检验 | exam | chem-exam | 有 |
| 40 | HX-LAB-20 | 糖类的性质 | exam | chem-exam | 有 |

「分步演示可打开」静态证据：`demo-player.js:361`、`:505` 读 `location.hash`，`:500` 监听 `hashchange`，`:312` 写回 hash；但 `plugin.json hashRoutes['分步演示.html']` 只有 3 键（`#WL-01`、`#HX-LAB-1`、`#SW-36`），HX 仅 1 条 → 分步演示对化学的深链覆盖仅 1/40，其余 39 卡无分步演示路由（`实验目录.html` 仅 2 键 `#exp-WL-01`、`#exp-HX-LAB-1`）。

## 2 26 模式（`chem-exam.js` `var MODES=[` L29–L309）

计数核验：`MODES` 块内 `id:'` 与 `title:'` 各 26 次 → **实查 26 = 26** ✓（不凑数）。
`chem-basics.js` 不是模式注册表（只有 `view-chem` 的 CO₂ 分步题与 bench 逻辑，`window.ChemBasics` 在 :316）；`demo-interact.js` 是物理/演示交互层（`supports()` L20：incline/projectile/spring/gas/oilfilm/titration/forces），无化学模式注册；`registerMode` 在 chem-*.js / demo-interact.js 中 0 命中（模式靠 `MODES` 数组 + `mode(id)` 查找，L352–353）。

| # | id | code | 模式名 | 注册点 | plugin 有 @ 键 |
|---|---|---|---|---|---|
| 1 | hxcl2 | HX 实验2-7 / 2-8 | 氯气的实验室制取与性质 | chem-exam.js:31 | 有 |
| 2 | hxfe | HX 实验3-1 / 3-2 / 3-3 | 铁及其化合物的转化与检验 | chem-exam.js:42 | 无（待接） |
| 3 | hxeq | HX 实验活动1 | 影响化学平衡移动的因素 | chem-exam.js:53 | 无（待接） |
| 4 | hxcell | HX 实验6-3 / 4-1 / 4-2 | 原电池与电解池 | chem-exam.js:64 | 无（待接） |
| 5 | hxester | HX 实验7-6 / 活动1 | 乙酸乙酯的制备与性质 | chem-exam.js:76 | 无（待接） |
| 6 | hxrate | HX-LAB-7 | 影响化学反应速率的因素 | chem-exam.js:87 | 有 |
| 7 | hxflame | HX-LAB-2.6 | 焰色试验 | chem-exam.js:97 | 有 |
| 8 | hxsalt | HX-LAB-4 | 用化学沉淀法去除粗盐中的杂质离子 | chem-exam.js:108 | 有 |
| 9 | hxprecip | HX-LAB-16 | 沉淀的生成、溶解与转化 | chem-exam.js:119 | 有 |
| 10 | hxgroup | HX-LAB-19 | 有机化合物中常见官能团的检验 | chem-exam.js:130 | 有 |
| 11 | hxcolloid | HX-LAB-1.1 | 氢氧化铁胶体的制备与丁达尔效应 | chem-exam.js:141 | 有 |
| 12 | hxion | HX-LAB-1.2 / 1.3 | 电解质溶液的导电性与离子反应 | chem-exam.js:152 | 有 |
| 13 | hxna | HX-LAB-2.1 / 2.2 | 钠的取用、切割、表面氧化与加热燃烧 | chem-exam.js:164 | 有 |
| 14 | hxperox | HX-LAB-2.3 | 过氧化钠与水反应 | chem-exam.js:176 | 有 |
| 15 | hxnahco3 | HX-LAB-2.5 | 碳酸钠与碳酸氢钠的热稳定性 | chem-exam.js:188 | 有 |
| 16 | hxcl | HX-LAB-2.7 / 2.9 | 氢气在氯气中燃烧与氯离子检验 | chem-exam.js:199 | 有 |
| 17 | hxal | HX-LAB-3.5 | 铝、氧化铝与氢氧化钠溶液的反应 | chem-exam.js:211 | 有 |
| 18 | hxfeh2o | HX-LAB-3.5b | 铁与水蒸气的反应 | chem-exam.js:222 | 有 |
| 19 | hxhalogen | HX-LAB-4.1 / 3 | 卤素置换与元素性质递变 | chem-exam.js:233 | 有 |
| 20 | hxsulfur | HX-LAB-5 | 不同价态含硫物质的转化 | chem-exam.js:244 | 有 |
| 21 | hxethacid | HX-LAB-9 | 乙醇、乙酸的主要性质 | chem-exam.js:255 | 有 |
| 22 | hxhydrolysis | HX-LAB-12 | 盐类水解的应用 | chem-exam.js:266 | 有 |
| 23 | hxplating | HX-LAB-13 | 简单的电镀实验 | chem-exam.js:277 | 有 |
| 24 | hxfuelcell | HX-LAB-14 | 制作简单的燃料电池 | chem-exam.js:288 | 有 |
| 25 | hxcomplex | HX-LAB-17 | 简单配合物的形成 | chem-exam.js:299 | 有 |
| 26 | hxsugar | HX-LAB-20 | 糖类的性质 | chem-exam.js:310 | 有 |

对照：`MODES` 26 个 id 与 plugin `@` 键（22 个）求差 → 模式有而 plugin 无：hxfe、hxeq、hxcell、hxester（4 个，待接深链）；plugin 有而模式无：0。

## 3 化学交互台

| 台名 | 文件 | 入口 hash | 记录本(LabNotebook) | 读数项 |
|---|---|---|---|---|
| 溶液混合演示 | chem-basics.js（`renderBench`，router L283–L309） | `#bench`（化学演示.html:49） | 有（chem-basics.js:311 benchSave） | 体积/温度/现象/方程式/离子（benchCylText、benchVolInput、benchPhen、chem-basics.js:277 benchCsv） |
| 制取 CO₂ | chem-basics.js（`chemSteps`，L8–） | `#co2`（化学演示.html:50） | 有（:314 co2Save） | 步骤正确数/总步数、进度（chemProgress、chemScore） |
| 配制溶液 | chem-prep.js（:75 prepSave） | `#prep`（:51） | 有 | prepMass、prepVol、prepConc、prepResult（化学演示.html:189–193） |
| 中和滴定 | chem-titration.js（:186 titSave） | `#titration`（:52） | 有 | titV（消耗体积）、titPh、titColor、titResult（:232–262） |
| 配平天平 | chem-balance.js（:258） | `#balance`（:53） | 有 | 左/右盘相对质量 massL/massR、配平状态、formulaString |
| 限量反应演示 | chem-limit.js（:565） | `#limit`（:54） | 有 | n(A)/n(B)、限量物、产物 mol、标况体积/质量、剩余 |
| 速率与浓度曲线 | planar-models.js + lab-planar-host.js（router L295） | `#planar`（:55） | 无（未见 LabNotebook 调用） | 曲线读数（本轮未展开） |
| 教材核心实验台（26 模式） | chem-exam.js（:343 record） | `#chem-exam`、`#chem-exam@<id>`（:352–353） | 有 | chemExamMetrics 每模式 4 项（metric(...)：纯度/吸收率/浓度/现象/Ksp/产率等，按模式取） |
| 反应微观模型 | model-reaction.js（372 行） | 未在 plugin 化学 30 键中（无独立 hash） | 无（无 LabNotebook 引用） | 待核（本轮未展开读数项） |

交互台数：**8 个有 hash 入口**（bench/co2/prep/titration/balance/limit/planar/chem-exam）＋1 个无 hash 入口（model-reaction.js）= 9 个化学交互件。

## 4 深链 30 键与跨科核对（`plugin.json hashRoutes['化学演示.html']`）

`hashRoutes` 共 8 个页面；`化学演示.html` 30 键，去重后 30（0 重复）= 8 基础键 + 22 个 `@` 键。

| 键 | 实现证据 | status |
|---|---|---|
| `#bench` | 化学演示.html:49 `data-chem="bench"`；chem-basics.js router（:293–309） | 可用 |
| `#co2` | 化学演示.html:50 `data-chem="co2"`；chem-basics.js chemSteps/co2Save(:314) | 可用 |
| `#prep` | 化学演示.html:51；chem-prep.js:75 | 可用 |
| `#titration` | 化学演示.html:52；chem-titration.js:186 | 可用 |
| `#balance` | 化学演示.html:53；chem-balance.js:258 | 可用 |
| `#limit` | 化学演示.html:54；chem-limit.js:565 | 可用 |
| `#planar` | 化学演示.html:55；chem-basics.js:295 `LabPlanarHost.show('chem')`；lab-planar-host.js | 可用 |
| `#chem-exam` | 化学演示.html:56；chem-exam.js:352–353（`applyHash`） | 可用 |
| `#chem-exam@hxcl2/hxrate/hxflame/hxsalt/hxprecip/hxgroup/hxcolloid/hxion/hxna/hxperox/hxnahco3/hxcl/hxal/hxfeh2o/hxhalogen/hxsulfur/hxethacid/hxhydrolysis/hxplating/hxfuelcell/hxcomplex/hxsugar`（22 键） | 全部命中 chem-exam.js MODES 26 中的 id；解析 chem-exam.js:352–353 `split('@')[1].split('-')[0]` → `mode(id)` | 可用（静态） |
| （缺）`#chem-exam@hxfe` `@hxeq` `@hxcell` `@hxester` | 模式在 MODES:42/53/64/76，plugin 无对应键 | 待接（4 条） |

- 跨科错挂核对：化学 30 键中无生物/物理键；其他页面键中 chem 类 0（分步演示 3 / 物理 21 / 生物 32 / 数学 24 / 模型 50 / 实验目录 2 均无 chem 键）。唯一例外 `全真实验室.html` 键为 `#chem`、`#bio`、`#phy`（该页按科分 tab，属正常，不构成错挂）。**跨科错挂 = 0 处**。
- `@info-<模块>` 组合：静态链路存在 —— `catalog.js:154` 生成 `href="<页>#<key>@info-<模块>"`；`lab-coach.js:1259` 正则 `/^#[a-z0-9]+@info-([a-z]+)$/`（及 `#info-<模块>`）解析 → `lab-info.js:401 open(key,blockId)`，`window.LabInfo` 导出 :410。**结论：静态可实现；运行态待核（需浏览器）**。

## 5 静态回归

- `node --check`：**9/9 PASS** —— chem-balance.js、chem-basics.js、chem-exam.js、chem-limit.js、chem-prep.js、chem-titration.js、model-reaction.js、reaction-data.js、demo-interact.js。
- hash 键 ↔ `data-chem` 对齐：8 基础键与化学演示.html:49–56 的 8 个 subtab 一一对应（bench/co2/prep/titration/balance/limit/planar/chem-exam），router 见 chem-basics.js:283–295；`@` 参数由 chem-exam.js:352–353 解析。缺 4 个模式的 plugin 键（见 §4）。
- 浏览器运行态回归：**待核（需浏览器）**；本子智能体无浏览器运行态工具（宿主 real browser connector：enabled=false / connected=false），交 P-316 同口径。

## 6 待核项（缺什么工具 / 缺口）

1. 浏览器运行态（hash 切换、`@info-`、分步演示播放）——缺浏览器/无头浏览器工具 → 待核（需浏览器）。
2. `model-reaction.js` 的读数项与入口 hash 未展开（本轮 grep 未覆盖其 UI 读数）。
3. `#planar` 台读数项未展开。
4. 4 个模式（hxfe/hxeq/hxcell/hxester）无 plugin 深链键 → 待接。
5. 分步演示路由仅覆盖 HX-LAB-1（1/40）。
6. 40 卡中 7 卡无 labNote（#26、27、28、30、32、34、38）。

## 7 一句话结论

完成 40 张化学实验卡全量清单（`labs.length=103`、bySubject.HX=40 ✓）、26 个模式全量清单（`chem-exam.js` MODES 实查 26 ✓）、9 个化学交互件（8 个有 hash 入口、7 个有 LabNotebook）、30 键深链逐键核对（30/30 有实现证据，其中 4 模式无 plugin 键、`@info-` 静态链路 catalog.js:154→lab-coach.js:1259→lab-info.js:401 存在）、跨科错挂 0 处、`node --check` 9/9 通过；阻塞项＝浏览器运行态回归（待 P-316 同口径）。
