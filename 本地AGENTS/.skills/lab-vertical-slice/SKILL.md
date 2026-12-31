---
name: lab-vertical-slice
version: 0.6.2
maturity: 可交接
status: installed-可交接
description: 在实验室统一内核（lab-kernel v1）上新增/改造一条可计算、可操作、可观测、可恢复、只发 B 类仿真证据的实验垂直切片，也覆盖数理深潜/数理进阶等跨页支持模块。覆盖契约要点、GLM-5.4 七步流水线、页面挂载与三层验证、坑清单。适用于新增物理/化学等实验切片、接实验室宿主、复制到新学科。触发词：垂直切片、实验切片、lab-kernel、切片、力学实验、WL、数理深潜、数理进阶。
---

# LAB 垂直切片（v0.6.2 · 内核 v1 + GLM-5.4 工作法 · 可交接）

## 何时使用

已有实验目录卡（`zones/lab/experiments-data.js` 的 LAB_CATALOG）、演示或器材，但缺统一定义 / 运行会话 / 可信观测 / 活动回执时用。**不要**把“新增页面 / 器材数 / 覆盖率”当成实验闭环。

## 当前落地状态（2026-12-30 更新）

- 内核 v1：`zones/lab/lab-kernel/lab-kernel.js`（`K.validateSlice / K.mount`，VERSION `lab-kernel-1.0.0`）、`lab-kernel-persistence.js`（`KP.storageKey / createStore / memoryStorage`）、`lab-kernel-views.js`（`V.toolBridge / graph / table / feedback / closure / summary`）、`lab-kernel-panel.js`（`LabKernelPanel.mount`，DOM 全带 `data-lk` 钩子）。
- 参考切片：`slices/ohm-law.js`（电学）、`slices/chem-titration.js`（化学）、`slices/wl-tape-speed.js`（WL-01 纸带测速度）、`slices/wl-cart-acceleration.js`（WL-02 小车速度随时间变化）、`slices/wl-free-fall.js`（WL-03 自由落体测 g）、`slices/wl-spring-hooke.js`（WL-04 胡克定律）、`slices/wl-friction.js`（WL-05 滑动摩擦力）、`slices/wl-force-composition.js`（WL-06 力的合成）、`slices/wl-newton-second.js`（WL-07 牛顿第二定律）、`slices/wl-overweight.js`（WL-08 超重与失重）、`slices/wl-projectile.js`（WL-09 平抛运动特点）、`slices/wl-centripetal.js`（WL-10 向心力表达式）、`slices/wl-mechanical-energy.js`（WL-11 验证机械能守恒）、`slices/wl-momentum-conservation.js`（WL-16 验证动量守恒）、`slices/wl-pendulum-g.js`（WL-17 用单摆测 g）、`slices/wl-sensor-control.js`（WL-22 传感器与自动控制）、`slices/wl-gas-law.js`（WL-24 气体定律与 p–V 图）。3D 器材视窗（P-316）：`3d/lab-3d-core.js` + `3d/lab-3d-mechanics.js`（9 器材）+ `3d/lab-3d-slice-link.js`（切片只读联动，9 器材全部映射）+ `3d/全真3D实验台.html`。
- 页面挂载样板：`slices/wl-kinematics-app.js` + `物理演示.html` 的 subtab `wl-kinematics`（host `#wl-tape-host` / `#wl-cart-host`）+ `phy-basics.js` 一行 toggle。
- 模型/数据互通：`model-kit.js` v1.4.0（28 模块 / 31 模板，含 Cs 与 9 个离子/离子化合物模板 + NaCl 面心立方晶胞 27 离子 54 键 + CsCl 体心立方晶胞 9 离子 8 键；`maxValence` 支持 N 4 / S 6 / P 5 / Cl 7 最高价键数；晶胞走 `lattice:true` 专用核验；模板按 molecule 15 / ion 9 / atom 5 / lattice 2 分组，5 个筛选按钮；v1.4 新增 `expandSupercell(model)` 与 `#mkSuper` 按钮：NaCl 2×2×2 超胞 125 离子 300 键（Cl 63 / Na 62）、CsCl 2×2×2 超胞 35 离子 64 键（Cs 27 / Cl 8），仅晶胞模板显示按钮、自动 zoom 0.46、再点返回单胞；保存同步写 `LabDataBridge.record3D`，`source:model-kit`）；`model-builder.js` 保存写 `source:model-builder`；`lab-data-bridge.js` v1.4.0（`MODEL_SOURCES`、`modelRecords`、`recordsModel/bySource/latestModelRecord`、`sourceLabel`、`subjectLabel`、`countBy`、`recordChartHtml` 来源分色条形图+学科汇总、`snapshot` 增加 `recordsBySubject/modelBySubject`、`filterRecords`、`stationDeepLink`、`modelBarHtml` 来源徽标与「回链全真工位」、全真页来源/工位双下拉筛选、`#station-<id>` 自动进 3D 工位；四页互鉴条自动挂载，模型互鉴条与全真记录详情均内嵌来源统计图）。测试：`check-model-kit.cjs` 57/0、`check-lab-data-bridge.cjs` 18/18；八页体检脚本 `验收/audit-lab-pages.mjs` 实测 8 页 × 1440/390：无页面级横向溢出、无 console/log 错误、模型页与全真页/物理页状态条齐全（模型页移动端模板 chip 与全真页学科 chip 在各自横向滚动容器内，不是页面溢出）。
- 契约：`契约 contracts/lab-modules.json` 的 `suites.lab-mechanics → scripts/check-lab-mechanics.cjs`，`modules` 每条切片登记 `api / source / page / pages / suite`。
- 测试：`slices/test-mechanics.cjs`（76 项）、`test-mechanics-b2.cjs`（74 项）、`test-mechanics-b3.cjs`（72 项）、`test-mechanics-b4.cjs`（76 项）、`test-mechanics-b5.cjs`（64 项，WL-16/17）、`test-electro-b6.cjs`（135 项，WL-12—15 电学 4 切片）、`test-optics-b7.cjs`（174 项，WL-18—21 光学/电磁 4 切片）、`test-thermal-b8.cjs`（93 项，WL-22 传感器与自动控制 / WL-24 气体定律与 p–V 图 2 切片）、`3d/test-3d.cjs`（55 项）、`scripts/check-shuli-lab.cjs`（63 项，`zones/lab/shuli-lab.js` + `shuli-lab-draw.js` + `shuli-lab-view.js` 数理深潜：7 族函数动态参数 + 运动 x–t/v–t 联动 + 数理互译 + 记录本/全真桥）、`scripts/check-shuli-adv.cjs`（66 项，`shuli-lab.js` v1.1 函数变换工坊 A·f(B(x−h))+k + `shuli-lab-adv-draw.js` + `shuli-lab-adv.js` 追及相遇实验室）；契约机检 `scripts/check-lab-contract.mjs`（2026-12-30 数理进阶后 PASS：modules 103 / support 57 / pages 18 / runtime 169 / legacy 5）；互通桥离线测试 `scripts/check-lab-data-bridge.cjs`（13 项，`zones/lab/lab-data-bridge.js` v1.1：25 条切片键按 6 工位汇总 + 切片直达链接 + 3D 实验记录 200 条 + 两页状态条/清单 + 工位面板只读互鉴块 + `open3DStation` 进 3D 工位）；真实 Edge 冒烟在 `项目空间/00-总装/实验室扩容/20261230-力学切片第一/二/三/四/五批/验收/`、`…/20261230-电学切片第六批/验收/`、`…/20261230-光学电磁切片第七批/验收/`、`…/20261230-热学传感切片第八批/验收/`、`…/20261230-数理深潜/验收/`、`…/20261230-数理进阶/验收/` 与 `…/20261230-3D全真视窗/验收/`。
- 可交接证据（2026-12-30 升 v0.3.0）：同一流水线连续 8 批稳定通过——B1（WL-01—03，76）、B2（WL-04—05，74，委派子智能体）、B3（WL-06—08，72）、B4（WL-09—11，76）、B5（WL-16—17，64）、B6（WL-12—15 电学 4 切片，135，委派子智能体）、B7（WL-18—21 光学/电磁 4 切片，174，委派子智能体）、B8（WL-22 传感器与自动控制 / WL-24 气体定律与 p–V 图，93，WL 目录收尾），每批均含 node --check + 套件测试 + 契约机检 + 真实 Edge 冒烟三空。WL 目录 24 张卡已全部有切片或既有实验台覆盖；后续批次的验收命令：`node scripts/check-lab-<suite>.cjs` + `node scripts/check-lab-contract.mjs` + 冒烟脚本三空。
- 切片族规矩（三批实测后固化）：每个切片都要有「未操作闸门」（`pulled/chosen/set` 之类布尔，run 时 status 非 ok 且 observationEligible=false）；每个读数取值来自 `state` 的可枚举档位（枚举集合外抛错，非整数抛错）；closure 给「不同结论码」而非只给 pass/fail（如 same-direction/right-angle/opposite-direction/parallelogram、balanced/overweight/weightless、hooke-ok/beyond-elastic-limit）。
- 边界：全部切片仍为 `contentStatus: demo-not-curriculum` 演示 Unit；`evidence {grade:'B',kind:'simulation',masteryEligible:false}` 不能写成已掌握或 A 类。

## 内核契约要点（写切片前必须对照）

- **definition**：`schema:'lab/experiment-definition/v2'`，`id` ∈ `^(demo|wl|hx|sw)-[a-z0-9-]+$`；`steps` 必须 5 个、相位固定 `orient → predict → operate → observe → explain`；`evidence` 硬规则 `{grade:'B', kind:'simulation', masteryEligible:false}`；`readings[].metricId` 形如 `域.量`（`^[a-z][a-zA-Z0-9]*(\.[a-z][a-zA-Z0-9]*)*$`）；`controls/actions` 动作为 `domain/operation`（如 `tape/set-segment`）；`completion {minValidObservations, requireExplanation:true, requirePrediction:true}`；`limitations` 至少 1 条；`persistence.key` = `wb-lab-slice-<id>-v1`（必须等于 `KP.storageKey(def)`）；`readings[].predictable:false` 表示辅助量（时间、周期等），不得调 `predict`。
- **runner**：`VERSION === definition.engine.version`（不等 `mount` 直接抛）；`run(state)` 返回 `{engineVersion, status, observationEligible, metrics[], diagnostics[], residual}`；声明了 controls 就必须有 `apply(state, payload)`；可选 `closure(state, session)` 返回 `{code, summary, pass, details}`。
- **会话流**：`predict({metricId,value,rationale})`（rationale 非空）→ `dispatch({type,payload})`（未声明动作抛错；改参数会把 `pendingRun` 置 null）→ `run()` → `observe()`（必须 `pendingRun && observationEligible && status==='ok'`，一个观测只绑一个新预测，命中按 `reading.tolerance`）→ `explain({text:≥8字, observationIds:[]})` → `canComplete()` → `complete()` → `toLabDone()`（`masteryEligible:false`）。
- **view**：`view.tool {id, view:'physics'|…}` 走 `V.toolBridge`；`view.graph {x, y}` 轴用 `{metricId}` 或 `{stateKey}`（stateKey 必须先写进 `view.stateColumns`）；`V.table / feedback / closure / summary` 供面板投影。
- **面板**：`LabKernelPanel.mount(container, kernel, slice, {controls:[{label,onClick}], after, onComplete, onReset, onRefresh})`；`refresh()` 重绘；**面板控件点击后自动 `kernel.save()`**，直接调 `kernel.*` 不会保存，脚本里要显式 `k.save()`。

## GLM-5.4 工作法 · 七步流水线（本 skill 核心，照做即可复现）

> 来源：Lab-1（GLM-5.4 外援单，内核 v1 + 三科切片）与力学第一批（WL-01/02）两轮实测。核心思想：**先把契约写成机器能拒的校验器，再一条一条薄切片复制；不碰内核、不碰宿主。**

1. **先冻契约，后写代码**：开工先写死 definition schema、engine version、5 相位、存储键、B 类证据硬规则、closure 返回结构，并落进 `validateSlice`——让错误切片在 `mount` 前就被拒，而不是靠人看。
2. **单切片薄竖切**：一个切片 = `definition + runner + view` 三件套，写在 `zones/lab/slices/<id>.js`（UMD：`(function(root,factory){…})(this,function(){… return {definition, runner, view, …导出纯函数 }})`）；导出模型纯函数（`dotX / speedAt / pHAt`）供测试。**不新建平行注册表、不改内核、不改宿主页**；切片必须可独立 URL/iframe 打开，不要求外层壳（I-03）。
3. **模型 + 反例**：参数模型（如纸带 `T=0.02 s, v0=0.10 m/s, a=0.50 m/s²`）必须配至少一个“能推翻简单假设”的反例参数（WL-01 的 2→8 非中点 → `not-midpoint`；WL-02 的 n=1/2/5 三种计数间隔 → 同一 `accel`）。
4. **会话流与持久化**：预测→动作→运行→观测（绑新预测）→解释→闭环；每次动作后 `save()`；页面启动 `kernel.restore() || kernel.reset()`；`persistence.key` 与 `KP.storageKey` 对齐。
5. **页面挂载最小侵入**：新 subtab 一个按钮 + 一个面板 div（2 个 `.card` + host 子 div）+ `<link>` 一份 `lab-kernel-panel.css` + `</body>` 前按序 7 个 `<script>`（内核 4 件 → 切片 2 件 → app 1 件）+ 既有 tab 切换脚本里加 1 行 `display` 切换；交互全部经 `LabKernelPanel` 的 `controls` 注入，页面不写业务逻辑。
6. **三层验证（缺一不算完成）**：
   - ① `node --check` 全部 js；
   - ② 纯函数测试 `slices/test-<suite>.cjs`：每个读数、非法动作/越界/非整数/非允许枚举、predictable:false 拒绝、预测不命中仍可完成、刷新恢复、`toolBridge`、`graph` 轴、各 closure 分支；入口 `scripts/check-lab-<suite>.cjs`（spawn 透传退出码）；失败即 exit 1；
   - ③ 契约机检 `node scripts/check-lab-contract.mjs` 必须 PASS；
   - ④ 真实 Edge 冒烟（`node:http` 127.0.0.1 静态服务 + CDP headless，profile 放 `os.tmpdir()`）：页面加载 → 新 tab 可见且其它面板隐藏 → 经内核走完整闭环（verdict 正确）→ `localStorage` 出现 `wb-lab-slice-*` → 刷新后观测/闭环/行数恢复 → `exceptions / consoleErrors / logErrors` 三空。
7. **登记与回交**：`contracts/lab-modules.json` 三处改（`suites` 增项、`modules` 每条切片与 app 各一条含 `api/source/page/pages/suite`、`updated` 日期）；写回执（公式、参数、闭环分支、测试数、冒烟 JSON、耗时/卡点）；把新坑补回本 skill。

## 支持模块扩展模式（非切片的跨页模块，2026-12-30 LabUnits 实测）

> 适用于「最小单位 / 配方 / 对比」这类跨页共享能力：不改内核、不做新切片，用「纯数据引擎 + 共享视图 + 页面接线」三层。

1. **数据/规则引擎**：独立 UMD 文件（如 `lab-units.js`）放纯数据与可 Node `require` 的 API，浏览器挂 `window.LabUnits`；数据字段先自检（ID 全局唯一、跨科引用、配方自动组装通过、反例可失败）。
2. **共享视图**：`lab-*-view.js` 自动挂载 `[data-lab-*]` host，按学科锁定或可切换；进度写自己的 `localStorage` 键（`wb-lab-<模块>-v1:<subject>`），四页同源可互通；状态持久化 key 与测试断言对应。
3. **页面接线**：可改原页的直接加按钮/面板/脚本（生物页要同步 `bio-tabs.js` 的 TABS 与 `window.BioUnits`）；不便改控制器的用 embed 脚本（`lab-*-embed.js`）动态追加 tab 与面板，监听自己的点击隐藏原面板、监听原 tab 点击隐藏自己，不改原控制器。
4. **契约登记**：`support` 每条只能挂一个 `source` + 可选 `style/data`；多文件模块拆成多条 support（`lab-units` / `lab-units-view` / `lab-units-embed`）共用一个 `suite` 即可；新增顶层 js/css 会进 `runtime` 计数，必须同步登记。
5. **数据互通**：只读 `LabDataBridge.snapshot()`，写只走 `LabDataBridge.record3D()`；不伪造切片键；冒烟在 A 页写入后到 B 页读同一 `localStorage` 键验证跨页可见。
6. **验收三层**：① `node --check` 全 js；② 套件 `scripts/check-lab-<模块>.cjs` 覆盖数据/反例/自由模式/页面接线字符串（含脚本顺序与脚本引用）；③ 契约机检 PASS；④ 真实 Edge 冒烟覆盖四页打开/切换/组装/对比/记录互通/刷新恢复与三空。
7. **数理深潜样板（2026-12-30，单文件 800 行上限实测）**：一个跨页模块拆三层——`shuli-lab.js`（纯数据/求值 API，Node `require` + 浏览器 `window.ShuliLab`）、`shuli-lab-draw.js`（画布绘制 `ShuliLabDraw`，只接收 `{root, family, p, pair, progress, hoverX}` / `{root, motion, t, summary}`，不碰 DOM、不读闭包 state）、`shuli-lab-view.js`（状态/DOM/事件/存储/动效，≤800 行）。页面按 `shuli-lab.js → shuli-lab-draw.js → shuli-lab-view.js` 顺序引入；`contracts/lab-modules.json` 的 `support` 三条各挂一个 `source` + 共用 `suite`。跨页记忆用同源 `localStorage`（`wb-shuli-v1`），全真记录写 `LabDataBridge.record3D({source:'shuli-lab', subject, stationId, experiment, summary})`。
8. **数理进阶扩展模式（2026-12-30，在既有模块上继续深入而不撑炸视图）**：原模型 `shuli-lab.js` 升 v1.1.0 增纯函数（函数变换工坊 `TRANSFORM_* / normalizeTransform / transformBase / transformEval / transformFormula / transformInfo / transformCurve`、追及相遇 `PURSUIT_* / pursuitState / pursuitSeries / pursuitMeetTimes / pursuitSummary`），既有 7 族与运动 API 保持兼容；新增视图与绘制另起文件 `shuli-lab-adv-draw.js`（`ShuliLabAdvDraw`）+ `shuli-lab-adv.js`（`ShuliLabAdvView`，独立 `#sl-adv-root`、`#mathTabAdv`/`#phyTabAdv`、`#shuli-adv` 深链、`wb-shuli-adv-v1`、source=`shuli-adv`），不往原 795 行视图里加。激活时显式调 `ShuliLabView.deactivate()` 让位，标签互斥；新增套件 `check-shuli-adv.cjs` 并同步把旧套件里的版本断言从 1.0.0 改为 1.1.0；`support` 只登记新视图与绘制两条（模型沿用原 `shuli-lab` 条目），契约数字同步 support 57 / runtime 169。
9. **交互实验模块样板（PhyLens v1.1.0 / PhyEM v1.0.0 / PhyTransformer v1.0.0，2026-12-30—31）**：独立学科实验演示用「纯函数模型 + 单文件 UI + 独立 CSS + 页面面板」四件套，不改切片内核：① JS 顶部暴露对应 `window.Phy*` 且 `module.exports=api`，纯函数（如 `calc / instantAt / recordOf / csvOf`）= 全部测试点，`if(typeof window==='undefined'||typeof document==='undefined') return;` 之后才是 DOM；② CSS 只作用域本模块根（如 `#phy-em` / `#phy-transformer`），canvas 高 390（≤640px 330），不依赖主题文字令牌时显式写深底浅字（`select` 的 `color/background/option` 要写死并加 `color-scheme:dark`，否则浅色主题下黑字压深底）；③ 页面加 subtab、隐藏面板、`<link>`、`<script>` 在 `phy-basics.js` 前，控制器加 display 切换 + onHide/onShow 三行；④ `LabDataBridge` 加 `SOURCE_LABELS/COLORS/TERMINAL_SOURCE_LABELS` 并升版本（不计入 `MODEL_SOURCES`），`LabUnits` 可同时加 3 个单位 + 1 个配方 + `linkTab` 指向新页签；⑤ 套件断言写死页面控件 id/script 顺序/契约条目，真实 Edge 冒烟覆盖初始、运行/暂停、拖拽、四模式、测量表/CSV、保存入全真桥（`source/stationId`）、窄屏无溢出与三空。
10. **全真电子终端回跳（2026-12-31 接力 13）**：`lab-data-bridge.js` 的 `TERMINAL_VERSION` 随终端展示升级（0.2.0→0.3.0），新增 `TERMINAL_DEMO_LINKS` 把演示来源映射到页签深链（如 `phy-em→物理演示.html#em`、`phy-transformer→物理演示.html#transformer`、`phy-lens→物理演示.html#lens`、`chem-electrochem→化学演示.html#electrochem`）；`terminalData().recent` 附 `href/backLabel`，`terminalHtml()` 每条记录渲染 `.flterm-rec-back` 回跳链接，样式落 `full-lab-terminal.css`；验收脚本同时断言全真终端展示记录与点回链后目标页签激活。
11. **交变电流 · 交流发电机样板（PhyAC v1.0.0，2026-12-31 接力 14）**：`phy-ac.js`（478 行）+ `phy-ac.css`，页签 `#ac` 插在 `em` 与 `transformer` 之间（教材顺序：电磁感应→交变电流→变压器），归 `BOOK_CFG.phy.tabs` 的 `x2`（「第三章 交变电流 · 交流发电机」）；纯函数 `calc(N,B,S,f,angleDeg)` 以 cm² 输入换 m²，`Em=NBSω`、`Erms=Em/√2`、`T=1/f`、`PhiMax=B·S·1e-4`、`e=Em·sinθ`、`Φ=Φm·cosθ`，`angleDeg` 归一化 0–360，`positionCode` 用 `|sinθ|<1e-9` 判中性面、`||sinθ|-1|<1e-9` 判峰值位置；默认 N=100 / B=0.5 T / S=200 cm² / f=50 Hz / θ=0° → Em≈314.2 V、E≈222.1 V、T=0.020 s、Φm=0.0100 Wb。动画慢放系数 `SLOW=0.012`，rAF 中 `updateUi(true)` 跳过节流后的 `LabPageNotes.sync`（非 quick 时 220 ms debounce）；拖 `acAngle` 滑杆先 `stopRun()` 再改角度、按钮回「▶ 开始转动演示」。Canvas 桌面左俯视图（N/S 磁极 + 磁场线 + 倾斜线圈 + 法线 n + θ 弧 + 中性面/峰值 pill）右双曲线（e–t 正弦/Φ–t 余弦 + 当前点标线）；`W<560` 直接切单列（线圈在上、仅 e–t 图在下、状态文字一行），不强行保留双图。`LabDataBridge` v1.10.0 加 `phy-ac`（交变电流 / `#22d3ee` / 终端 `物理演示.html#ac`）；`LabUnits` v1.6.0 加 2 单位 + `phy-ac` 配方（物理 26/9/3），`LabUnitsView` v1.5.0 把 `ac` 归 `elec`；按课本选择器冒烟 `x2` 计数改 4 并新增 `ac` 卡片断言。
12. **UI 动效与负载深化样板（PhyAC v1.1.0 + PhyLenz v1.0.0，2026-12-31 接力 15）**：① `PhyAC` 升 v1.1.0：`DEFAULT/RANGE/state/calc/recordOf/trialOf/csvOf` 全链增加负载电阻 `R`（10–100 Ω step 5，默认 20 Ω，非法 R≤0 返回 null），`calc` 兼容旧 5 参调用并返回 `R/Irms/P/iInst/pInst`（`I=E/R`、`P=E²/R`、`p=e²/R`，注意 R 减半时 P 变为 2 倍而不是 4 倍）；画布增加磁场流动光点、线圈光晕随 `|e|/Em` 脉动、电流光点按 `e` 正负换向、底部 `drawPowerStrip` 小灯泡亮度 `(e/Em)^2` 脉动 + `p`/`P` 条；画布 `pointerdown/move/up` 在发电机圆形命中区拖动直接改 `θ`（`atan2(py-cy,px-cx)*180/π-90` 归一化），拖动/滑杆都暂停自动转动；读数卡 9 项排成 **4 列主指标 + 5 列次指标**（`#phy-ac .ac-metrics-2{grid-template-columns:repeat(5,...)}`，≤760px 两列），测量表/CSV 13 列。② `PhyLenz v1.0.0`（`phy-lenz.js` + `phy-lenz.css`，页签 `#lenz` 位于 `em` 与 `ac` 之间，归 `x2`「第二章 电磁感应 · 楞次定律 · 动态磁通」）：纯函数 `fluxMagnitude(x)=Φ₀·e^(−x²/W²)`（Φ₀=0.02 Wb、W=20 cm）、`calc(pole,x,turns,vCmS,closed)` 返回 `phi/phiMag/dPhiDx/dPhiDt/dMagDt/emfSigned/emfAbs/E/trend/trendLabel/indCode/indLabel/pointer/ruleCode`；默认 N 极靠近、N=200、v=12 cm/s、x=−30 cm、闭合 → `|E|≈0.76 V`、逆时针、指针左偏；四向规则 `N-in→ccw / N-out→cw / S-in→cw / S-out→ccw`，`v=0→rest`，`closed=false→open`（有电动势无电流）；支持靠近/远离/往复/静止四模式、磁极/匝数/速度/闭合开关、开始/暂停/复位、画布直接拖动磁铁（`xFromPx` + `dragV` 限幅 ±24，松手归零）、Φ–t 滚动曲线（最多 160 点）、6 行方向速查高亮、测量表 11 列与 CSV、保存入 `LabDataBridge`（`source:'phy-lenz'`）；`ResizeObserver` 监听 canvas 尺寸变化重绘避免抽屉/滚动条出现后画布拉伸发虚。`LabDataBridge` v1.11.0、`LabUnits` v1.7.0（物理 26/10/3，新增 `phy-lenz` 配方）、`LabUnitsView` v1.6.0（`lenz` 归 `elec`）、`BOOK_CFG.phy` 选择性必修二 4→5 张卡片（`em,lenz,ac,transformer,wl-b7`）。

13. **电磁振荡 · 电磁波样板（PhyOsc v1.0.0，2026-12-31 接力 16）**：phy-osc.js（约 615 行）+ phy-osc.css，页签 #osc 插在 	ransformer 与 problem 之间，归 BOOK_CFG.phy.tabs 的 x2（「第四章 电磁振荡与电磁波 · LC 振荡与电磁波」；x2 描述改「电磁感应、交变电流与电磁波」，卡片 5→6）。纯函数 calc(L,C,U0,damp,cycles)：L 以 μH、C 以 pF、U₀ 以 V 输入，内部 Lh=L*1e-6 / Cf=C*1e-12；ω=1/√(LC)、T=2π/ω、=1/T、λ=c/f（C_LIGHT=3e8）、Q₀=C·U₀、Imax=Q₀ω、Zc=√(L/C)、E₀=½CU₀²；N=cycles（0–2 可拖）、α=damp?0.16:0、q=Q₀e^(−αN)cos(2πN)、i=−Imaxe^(−αN)sin(2πN)、E_C=q²/(2C)、E_L=½Li²、E_tot=E_C+E_L=E₀e^(−2αN)；默认 200 μH / 200 pF / 6 V 无阻尼 → T=1.256637 μs、=795.7747 kHz、λ=376.991 m、Q₀=1.2 nC、Imax=6.0 mA、E₀=3.6 nJ、Zc=1000 Ω、中波。相位码 qmax（q 最大 · i=0）/imax（i 最大 · q=0）/xchange（能量互换），q 与 i 恒差 T/4，不要用 q=0 直接判 imax 而对无阻尼初态漏判。频段边界：30k–526.5k 长波、526.5k–1.6065M 中波、2.3M–26.1M 短波，默认中波。画布三面板 + 图上按住拖动改 state.cycles（暂停自动振荡，按钮显示「继续振荡」）；draw 中波形初态提示与  = c 必须避开 E/B 波峰与 λ 胶囊，初态提示居中于 (waveStart+waveEnd)/2、 = c 画在波形之后基线下方。LabDataBridge v1.12.0（phy-osc / #a78bfa / lec / 终端 物理演示.html#osc）、LabUnits v1.8.0 新增 phy-capacitor + phy-inductor 与 phy-osc 配方（物理 28/11/3）、LabUnitsView v1.7.0（osc 归 lec）；check-phy-osc 11 项、check-lab-data-bridge 27 项、check-lab-units 82/0；按课本选择器冒烟同步 x2:6 并新增 osc 断言（22/22）。
14. **悬浮实时便签 + 回旋加速器样板（PhyCyclo v1.0.0，2026-12-31 接力 18）**：① 实时便签必须是 body 级 fixed 单例：`lab-page-notes.js` v1.1.1 创建 `#labLiveNotesDock` 并 `LabLiveNotes.mount(dock,{float:true,fixed:true,collapsed:true,collapseKey:'labLiveNotesDockCollapsed',posKey:'labLiveNotesDockPos'})`，默认收起为约 162×32 小胶囊、可拖动、展开 298×242、不占文档流、不改 `.page-head`/`.canvas-wrap` 坐标；四页共用一份 localStorage。`lab-live-notes.js` 升 v1.1.0 支持 `fixed/posKey/collapseKey`（拖动写 left/top，缩放夹回视口）。② 每个新物理实验必须在 `lab-procedures.js` 的 PROCEDURES 与 `lab-coach-data.js` 的 LABS 同时登记 `phy:<key>`，否则 `#labSticky` 会被 `display:none` 隐藏；当前 `lab-procedures.js` 约 790 行（上限 800），再加实验前先拆分子文件或压缩。③ 回旋加速器 `phy-cyclo.js`（567 行）纯函数 `calc(particle,B,R,U)` 粒子 proton/deuteron/alpha，默认 proton/B=1.0/R=0.5/U=100 → f=15.25 MHz、T=65.58 ns、vmax=4.790×10⁷ m/s、Ek=11.96 MeV、nCrossRaw=119.76、turnsRaw=59.5；`buildPath(r)` 交替左右 D 形盒半圆半径 r_k=√k·r₁，nCross>180 抽稀 180 段并标 `sampled:true`，`progressAt(r,path,p)` 按进度映射当前半径/动能。UI：双 D 形盒 + × 磁场 + 窄缝电场箭头 + 当前半圈高亮 + 粒子发光/窄缝闪光 + 可拖进度条 + 同步 u(t)/粒子回旋双波形 + 动能进度条 + 速查表 4 行高亮 + 10 列测量表/CSV + 全真桥 `source:phy-cyclo`（电学工位、终端回跳 `物理演示.html#cyclo`）；物理 36 单位/13 配方/3 对比，x2 卡片 7→8。桌面指标 5 列（三行各 5 张，≤760px 两列），速查表 `.table-wrap` 必须 `max-height:none` 显示 4 行；信息面板同步框高 66，标签放波形左侧行内、不要压在波形上方。
15. **流程拆分 + 安培力样板（PhyAmpere v1.0.0，2026-12-31 接力 19）**：① `lab-procedures.js` 已到 790/800 行，先按学科拆：`lab-procedures.js`（505 行）只留化学/生物 12 条流程 + `LabStepMap`，新建 `lab-procedures-phy.js`（303 行）放物理 16 条流程（含 `phy:ampere`），用 `window.LabProcedures=window.LabProcedures||{}; Object.assign(window.LabProcedures,{...})` 合并；物理/化学/生物/分步四页都在 `lab-procedures.js` 之后、`lab-coach-data.js`/`demo-player.js` 之前引入 `lab-procedures-phy.js`；契约新增 support `lab-procedures-phy`（data-service，四页）。新物理流程只写 `lab-procedures-phy.js`，并在 `lab-coach-data.js` LABS 登记 `phy:<key>`。② `phy-ampere.js`（581 行）+ `phy-ampere.css`，页签 `#ampere` 位于 `comm` 与 `cyclo` 之间，归 `x2` 第一章「安培力与洛伦兹力 · 安培力方向与大小」（x2 卡片 8→9）：俯视图 N 极左/S 极右、水平磁场 B 向右，导体在纸面内绕中心转动，安培力垂直纸面用 ⊗/⊙ 符号；纯函数 `calc(B,I,L,thetaDeg,dir)` 返回 `F=BIL|sinθ| / BIL / ratio / sinAbs / dirCode(in|out|none) / dirText / zeroReason`，`theta` 归一化 0–180，`dir` 归一化为 ±1；默认 `B=0.50 T、I=5.0 A、L=0.20 m、θ=90°、dir=+1` → `F=0.50 N、⊗ 垂直纸面向里`；范围 B 0.1–1.0 T（0.1）、I 0–10 A（0.5）、L 0.05–0.50 m（0.05）、θ 0–180°（1）；反向电流翻转 ⊗↔⊙ 而 F 不变；θ=0°/180°、I=0、B=0 时 F=0 且无方向。③ UI/动效：N/S 磁极 + 流动磁场箭头/光点 + 导体渐变发光与流动电流粒子 + 可拖端点圆形手柄（`PhyAmpere.handleOf()` 给冒烟坐标）+ θ 虚线半圆轨道/橙色夹角弧 + 中心 ⊗/⊙ 脉冲力符号（半径随 F/BIL）+ 左上信息徽章 + 底部俯视图说明；「开始扫角演示」在 90±78° 正弦摆动；「电流方向」正向/反向切换；滑杆输入 `onParamChange` 要 `state.started=true`，否则零角/零电流时状态仍写「待演示」不显示零力原因；复位才回「待演示」且保留测量表；5+5 指标、速查表 4 行 `data-am-row="dir|formula|zero|reverse"` 高亮、公式/结论联动；9 列测量表与 CSV `次数,B/T,I/A,L/m,θ/°,sinθ,F/N,方向,结论`；`recordOf` 写桥 `source:'phy-ampere' / subject:'phy' / stationId:'elec'`，终端回跳 `物理演示.html#ampere`，配色 `#fb923c`；`LabUnits` 增 `phy-conductor` + `phy-ampere` 配方 6 槽（物理 37 单位/14 配方/3 对比），`LabUnitsView` 将 `ampere` 归 `elec`。④ 契约最终计数 modules 104 / support 69 / pages 19 / runtime 195 / legacy 5（`lab-procedures-phy.js`、`phy-ampere.js`、`phy-ampere.css` 三个新运行时文件）。
## 悬浮实验便签与按课本选实验规范（2026-12-31 用户定，所有交互实验共用）

- `lab-coach.js` 的 `#labSticky` 一律为悬浮可拖动浮层，**不得收起后消失**，也**不得只纵向收起、横向仍留长条**：`.lab-sticky.collapsed` 必须可见且纵横都收成约 89×30 px 小胶囊，只显示 `📌`（`#lsHead b`）+ 当前步数 `#lsPos`（`x/y`）+ `#lsToggle` 的 `▸`；`#lsNow` 收起时由 CSS 隐藏，步骤名写入 `#lsHead.title`（`实验便签 · 第 x/y 步 · 步骤名（单击展开/收起 · 拖动移动）`）与 `#lsToggle` 的 `aria-label`（展开实验便签/收起实验便签）；展开态才显示「📌 实验便签」与「收起」。用户 2026-12-31 纠正旧版「收起仍带步骤名」口径已作废。
- **不占布局、不影响视觉中心**：展开时浮在内容上，禁止在宽屏用 `body.has-sticky` 加 `padding-right` 为便签让位；实测展开前后正文 `.page-head` 与 `.canvas-wrap` 的 x/宽不变。断点 ≤720px 时展开/收起都停靠右下浮层，不抢占顶部全宽。
- 交互：点 `#lsToggle` 或胶囊头部（无拖动）展开/收起，`N` 键切换；拖动 `#lsHead` 写入 `localStorage['labStickyPos']` 并在刷新/缩放时夹回视口；拖拽坐标取整，避免 `style.left` 与存储值差亚像素。
- **按课本分组选实验**（物理/化学/生物/数学四页共用）：`lab-v2.js` 的 `initBookPicker()` 自动识别 `#view-{phy,chem,bio,math}`，把原 `.subtabs` 增强为 `.lab-book-picker[data-book-picker]`——顶部 `.lbp-books` 课本页签（带数量角标），`.lbp-bar` 当前课本标题与「按课本分组 · N 个实验 · 点击卡片切换」，`.lbp-groups > .lbp-group[data-book]` 内是 `.subtab.lbp-card` 卡片（实验名 + 板块 `.lbp-tag` + 教材章节 `.lbp-card-meta`）；不改四个演示 HTML、不新建 JS/CSS、不加契约条目，`window.LabBookPicker = {version, refresh, getActiveBook}`。
- 配置在 `lab-v2.js` 的 `BOOK_CFG`（书目录 + `tabs` 的 `[book, 板块标签, 章节元信息, 可选标题]`）：物理 `p1/p2/p3/x1/x2/x3/zh`，化学 `h1/hx1/zh`，生物 `s1/sx1/zh`，数学 `m1/m2/mx1/mx2/mx3/zh`；新 tab 按 `data-<subj>` 归类，`mathTabFamily` 等走 `BOOK_ALIAS`，单位页签（`*-tab-units` / `*TabUnits`）归 `units`，未知键回落「综合」。
- 交互约定：点 `.lbp-book` 只切换 `.lbp-group` 显隐，**不改变当前实验的 `.on`**；点可见卡片照常由原控制器切实验；脚本点到隐藏组的 `.subtab` 时自动切到它的课本组；`lab-units-embed.js` 的宿主清理只选 `button.subtab`，不能清掉 `.lbp-book.on`。
- **Observer 纪律**：`MutationObserver` 只在当前活动 `button.subtab.on` 的 `data-lbp-key` 发生变化时调用 `ensureActive()`（`st.lastOnKey`）；绝不能每次 `class` 变更都同步。点课本按钮会切换 `.lbp-book.on` 的 class，如果无条件 `ensureActive()` 会把书签立刻弹回当前实验所属课本。
- 验收：便签 `20261231-悬浮实验便签/验收/smoke-lab-sticky.mjs`（15 项：桌面收起 89×30/展开 254×371、换步、键盘、拖动、刷新、390、跨化学/生物、三空）+ `20261231-课本分组与便签横向收起/验收/smoke-lab-book-picker.mjs`（22 项：四科书目录与计数、卡片元信息、点课本不改当前实验、隐藏卡片脚本点击自动切组、units 不破坏书签、冷光/苏维埃双基底、390 无溢出、三空）。改了 `lab-coach.js` 行数要同步 `contracts/lab-modules.json` 的 `limits.legacy` 棘轮；`lab-v2.js` 保持 ≤800 行（本轮 643）。

## 坑清单（实测，勿再踩）

- `git apply` 在非仓库根静默无效（exit 0、0 文件）：必须在仓库根 + `--directory="学业工作台/应用"`。
- runner 的 `VERSION` 与 `definition.engine.version` 不一致 → `mount` 直接抛。
- 对 `predictable:false` 的读数调 `predict` 会被拒；测试里要专门断言这一点。
- `dispatch` 改参数后 `pendingRun = null`，必须重新 `run()` 才能 `observe()`。
- 一个预测只能绑一个观测；`explain` 的 `observationIds` 必须引用已存在观测，文本 ≥8 字。
- `controls` 的 `apply` 必须自己校验 payload（越界、非整数、不在枚举里都抛错），别依赖调用方。
- `contract` 机检：`runtime` 只数 `zones/lab` 顶层 html/js/css（`slices/`、`lab-kernel/` 不计入）；`legacy` 行数是棘轮（逐字节比对，非必要不改）；`modules` 的 `js` 条目 `api` 名必须出现在源文件里。
- 冒烟脚本：直接调 `kernel.*` 不会 `save`，要显式 `k.save()`；`favicon.ico` 服务返回 204 免得 `logErrors` 误报。
- 模型页/数学页的互鉴冒烟：静态服务根必须放在 `应用/`（页面地址 `/zones/lab/模型演示.html`），否则 `../toolbox/index.html` 会解析到根而 404；`zones/toolbox/` 在源目录不存在，脚本里映射到 `desktop/build/web-runtime/zones/toolbox/`，`/api/site` 给 200 `{}` 桩即可三空。
- 冒烟里 `complete()` 后要 `k.save()` 再 `refresh()`，否则刷新后 `closure` 丢失（真实 UI 由面板控件自动保存，不受影响）。
- 画布配色必须取舞台令牌（`--stage-text/--stage-muted/--stage-line/--stage-panel/--stage-panel2/--stage-acc*`），不能取页面令牌（`--text/--muted/--panel*`）：舞台底 `--stage-bg` 在两套基底里都是暗色，苏维埃波（浅色页面）用页面令牌会得到深字压暗底、几乎读不出。
- 共享视图超 800 行会被 `check-lab-contract` 拒绝：把绘制函数整体迁到 `*-draw.js` 时连带 `colors/withAlpha/num/clamp/EPS` 一起迁，视图只留包装调用；迁移后逐条检查残留的 `state.`、`$(`、`document.`（绘制层应为零）。
- 横向滚动的标签条在窄卡片里会把第 7 个标签裁掉（且截图上不易发现）；7 族函数标签改用 4 列网格换行（≤680px 两列），并给 `b/small` 加 `text-overflow:ellipsis`。
- `LabDataBridge.records3D()` 新记录 `unshift` 在数组**头部**：冒烟断言最新记录要取 `recs[0]`，不是 `recs[length-1]`。
- 冒烟捕获的 `Runtime.exceptionThrown` 会因 rAF 重复堆积同一异常：先修根因（如绘制层缺 `EPS`）再看三空，不要只看 pass 字段。
- 读数/公式字符串用 `formatNumber` 会去掉尾零（`9.00 m` → `9 m`）：冒烟断言按实际格式写，别按手算小数位写。
- 物理口径：打点计时器 50 Hz → 相邻点 `T=0.02 s`；计数间隔 n 个点 → `T₀ = n×T`；`v_中间时刻 = 平均速度` 仅对匀变速成立（closure 判据据此）。
- 扩展旧模型升版本时，旧套件里写死的版本断言（如 `L.VERSION === '1.0.0'`）必须同步升级，否则回归挂；模型纯函数新增时保留旧导出不动。
- `getElementById()` 只接受纯 id，不能传 CSS 选择器（如 `'#sla-mv-props .sl-prop b'`）；这类选择器在冒烟脚本里要用 `querySelector`，否则报 null 读 `textContent`。
- 全页截图 helper 做窄屏截图时必须用当前 `window.innerWidth/innerHeight` 设置/恢复 `Emulation.setDeviceMetricsOverride`，不要硬编码 1280：否则重排成桌面宽后被 `clip` 裁右半边，且高度按窄屏算导致大片空白。
- 追及相遇的「最小 |Δx|」候选集含相遇时刻零点；两次相遇时最小 |Δx|=0，更有信息量的是最大 |Δx| 与符号（如 3−6t+t² 在 t=3 取 −6 m），summary 同时给 `minGap/maxGap/maxGapSigned/maxGapTime`。
- 画布内多段图布局要给底部操作提示留 `captionH`（16px），否则提示文字会压在 Δx–t 图的边框和刻度上。
- 离子晶格不能用共价价键数校验：NaCl 晶胞里每个 Na⁺/Cl⁻ 最近邻配位 6 个，直接走 `valenceReport` 会误报超价；晶胞模板必须带 `lattice:true` 并走晶胞专用核验（电荷比 + 配位数），`formulaOf` 也要短路返回模板化学式，否则 3×3×3 点阵会算成 Na₁₃Cl₁₄。
- 模型模板按钮标题已含化学式（如「氯化钠 NaCl」）时不要再拼一遍 `<small>` 化学式，用 `name.indexOf(formula) === -1` 判断，否则界面上会出现「氯化钠 NaCl NaCl」双份。
- 晶胞超胞（2×2×2）不要让用户自己拼点阵：NaCl 5×5×5 格点共 125 离子 300 根最近邻键、Cl 63/Na 62；CsCl 为 3×3×3 顶点 Cs（27）+ 8 个体心 Cl、64 键；`expandSupercell` 返回全新对象不改模板，`valenceReport` 继续走 `lattice:true` 短路；超胞物理尺度是单胞 2 倍，缩放 `zoom` 用 0.46（单胞 1），否则画布顶部会裁掉原子。
- ModelKit 的 `pushAtom/add` 返回的是 1-based 序号，网格 `map` 存的就是它；不要再 `+1` 或 `-1`，否则会出现 `a125`/`a35` 这类不存在的球棍端点（本轮曾因此失败 1 项测试）。
- `model-kit.js` 已逼近契约 800 行上限：新增功能后要压行（合并纯函数/单行化小函数或迁出共享视图），本轮从 844 压到 793；`check-lab-contract.mjs` 必须实跑看 `modules/support/runtime` 三个数。
- 视图激活时如页面已有其它互斥标签模块（如 `ShuliLabView`），新模块要显式调用对方的 `deactivate()`，仅靠各自监听「其它 subtab 点击」在深链直达 `#shuli-adv` 时会漏关旧模块。
- `LabUnits` 扩充某科对比时，除了数据 `lab-units.js` 还要同步 `scripts/check-lab-units.cjs` 里写死的数量断言（生物 5→11、版本 1.0.0→1.1.0）和子标题摘要 `bio.summary`；对比卡的 `cmp.units` 只能引用已有 15 个生物单位 ID（`bio-glucose`/`bio-mitochondrion`/`bio-cytoplasm` 等），没有 ATP/酶单独单位，别硬造。
- 生物页「记入全真实验室记录」要求先组装成功：冒烟必须先点 `[data-lu-action="auto"]`（或手动配齐）再点 `[data-lu-action="record3d"]`，否则只得到「当前组合还没有组装成功」提示，`wb-lab-3d-records-v1` 仍为 0 条。
- 对比卡「遮住答案自测」用宿主 class `lu-quiz-on` 同时模糊右列 `.lu-b-side`/表格第 3 列与结论 `.lu-cmp-verdict`；重渲染后 `renderHost` 要重新 `el.classList.toggle('lu-quiz-on', !!state.quiz[subjectId])`，否则切换对比主题后自测态丢失。
- 生物对比默认卡片渲染在 `lab-units-view.js` 的 `.lu-bio-cards`，右列包在 `.lu-b-side` 内；改结构时保留 `lu-bio-cards`/`lu-bio-card` 类名，单测按这两个类名和 `lu-quiz-on` 断言。
- 显式写死 `#phy-em .em-select` 的深底色/浅字色与 `option` 配色：不要用 `var(--text)` 赌页面主题，浅色基底（苏维埃波）下该变量是深色，会让深底下拉框文字看不见。
- 多条接力并行时，`contracts/lab-modules.json`、`lab-data-bridge.js`、`物理演示.html` 常同时含他线改动：不要 `git add` 整文件后直接提交；用 `git show HEAD:<path>` 重建「HEAD + 本线 hunk」写入临时文件再 `git hash-object -w` + `git update-index --cacheinfo` 只提交本线，工作区保留他线改动原样。
- 给 `LabUnits` 新增物理单位/配方时，同步 `check-lab-units.cjs` 的写死数量（如物理 19/6→22/7）、版本断言和 `LabUnitsView` 的版本字符串；新增 `LabDataBridge` 来源时同步版本断言（如 1.7.0→1.8.0）并断言新来源不计入 `MODEL_SOURCES`。
- 不要重新引入 `.lab-sticky.collapsed{display:none!important}` 或 `body.has-sticky:not(.sticky-collapsed){padding-right:272px}`：前者让收起态从“常驻提醒”变成消失，后者把悬浮便签变回占位栏，均违背 2026-12-31 用户口径。
- 改共享宿主 `lab-coach.js` / `lab-scene.css` 后，`lab-coach.js` legacy 行数上限要同步更新并跑 `node scripts/check-lab-contract.mjs`；Edge 冒烟必须包含“展开前后 `.page-head` / `.canvas-wrap` 的 x/宽不变”断言。
- 便签收起态要「横竖都收」：只删 `display:none` 不够，必须去掉步骤名的宽度来源（`#lsNow` 收起隐藏、`#lsHead b` 只留 `📌`、`#lsPos` 用 `x/y`、`#lsToggle` 用 `▸` 圆形按钮），否则收起后会变成 250px 长条；步骤名放 `#lsHead.title` + `aria-label`，悬停/读屏仍能知道当前步骤。
- 按课本选择器的 `MutationObserver` 必须用 `lastOnKey` 只在活动 tab 的 `data-lbp-key` 变了才 `ensureActive()`；直接监听 `bar` 的 `class` 变更并在每次回调里校书，会因点课本按钮切换 `.lbp-book.on` 而把选中课本瞬间弹回当前实验的课本（本轮冒烟第一遍因此失败：点「必修二」后 `activeBook` 仍是 `p1`）。
- 单位组装页签的 `data-lbp-key` 由 id 推导为 `phy-tab-units` / `chem-tab-units`，不是 `units`；冒烟断言按实际键写（或兼容 `units|*-tab-units`）。数学 tab 的 `mathTabFamily` 在 DOM 上键名就是 `mathTabFamily`（`BOOK_ALIAS` 只用于配置查表），可见组断言按 DOM 键写。
- 冒烟脚本用 `Page.navigate` 对同一路径仅改 `#hash` 不会重载页面，会残留上一次的选中课本/实验；多页/刷新场景每次 `go()` 带不同 query 参数（`?smoke=N&t=...`）。headless Edge 中背景与圆角有 `transition` 时，切 `data-base` 后立即读 `getComputedStyle` 可能读到上一状态；校验双基底样式时先注入 `*{transition:none!important;animation:none!important}`，读完再移除。
- 按课本选择器的真实 Edge 冒烟入口：`项目空间/00-总装/实验室扩容/20261231-课本分组与便签横向收起/验收/smoke-lab-book-picker.mjs`（四科 + 双基底 + 390 + 三空，22 项）；旧 `smoke-lab-sticky.mjs` 的断言已改为紧凑胶囊口径（收起宽 56–110、高 22–40、`#lsNow` 不可见但 title 保留步骤名）。
- 变压器输电这类工况要显式带 `feasible`：降压或升压不足时线损可能超过输出功率，`P损>P` 不是数字错误；文案/公式/对比行/表格/CSV 统一给「不可行 / 供电不足 / 不足」而非裸数值，套件与冒烟专门用「10:1 降压不可行」反例断言。
- 全真终端回跳链接在 DOM 里是 `encodeURIComponent` 后的中文 hash（`#%E7%89%A9...`），冒烟比较前先 `decodeURIComponent` 再断言页签激活，否则误报。
- 全真电子终端记录区位于 `.flterm-scroll` 面板下方，截图前先滚动到记录区才能拍到 `.flterm-rec-back`；DOM 断言不能只依赖顶部截图。
- 新交互实验页面窄屏（390/360）「面板级横向溢出」多半来自内部 `table-wrap` 的长表在 grid 卡片里把 min-content 撑开：给模块 CSS 加 `#phy-xxx .card{min-width:0}` 且 `#phy-xxx .trials .table-wrap{max-width:100%;overflow-x:auto}`（参照 `phy-ac.css`）；冒烟同时断言 `panel.scrollWidth<=clientWidth+1` 与 `document.scrollWidth<=innerWidth+1`，不要只测 640 px。
- 交变电流角度/数值断言注意：`S=400 cm²` 时 `PhiMax=B·S/10000=0.04 Wb`、`θ=45°` 时 `Φ≈0.028284 Wb`；`N` 或 `f` 加倍 Em 加倍，`E=Em/√2`，`T=1/f`；角度 360° 归一化为 0°、-30° 归一化为 330°。
- 冒烟 `evaluate` 取回的是数组（如表格行 `rows[0]`）时用 `.join(',')` 再 `includes`，不要直接 `Array.includes('90')`；冒烟 PASS 合取式条件过多时，可按 `&&` 拆分逐条评估定位假值，别只看 pass=false。
- 画布物体超出面板高度就会被后绘制的相邻图表底色盖住：窄屏 `PhyLenz` 的电流计标签曾因 `meter.y + r + 11 > app.y1` 被 Φ–t 图裁掉，布局要给标签底部预留 ≥12 px（`meter.y = min(ay1 - (r + 14), ...)`）并在 390 截图逐像素检查。
- 共享 `.table-wrap{max-height:230px;overflow:auto}` 会把 6 行方向速查表压出内部竖向滚动条并藏掉最后两行；只读速查表要显式覆盖 `max-height:none;overflow:visible`，大测量表才保留 `overflow-x:auto`。
- 给实验面板加宽表格列数后要检查指标卡是否出现「孤卡」：`PhyAC v1.1` 的 9 张读数卡按 4 列会变成 4+4+1，改成主行 4 列 + 次行 5 列（≤760px 两列）避免最后一张「平均功率」独占一行。
- 功率类公式的倍率关系别凭直觉写测试：`P=E²/R` 中 R 减半时 I 加倍但 P 只变为 2 倍；瞬时功率 `p=e²/R` 在 θ=90° 时是平均功率的 2 倍（`2P`）。
- 画布 `fitCanvas` 后 CSS 宽度可能随后续布局变化（如滚动条出现）而画布缓冲未重算，出现轻微横向拉伸；在 bind 中加 `ResizeObserver`（仅可见时 `draw()`）比只监听 `window.resize` 稳。
- 电磁振荡阻尼不要用两套衰减率近似（q∝e^(−αN) 而 i 按另一套）：取 i=−Imaxe^(−αN)sin(2πN) 与 q=Q₀e^(−αN)cos(2πN)，总能量严格等于 E₀e^(−2αN)，方能保证 qmax 时 i=0 与能量单调衰减。 高/低频段边界只给连续分段，不在间隙（1.6065M–2.3M）硬凑短波。PhyOsc.calc 遇到 L/C/U₀≤0、cycles<0 或非数值返回 null。新函数 andOf(fKHz) 单位统一 kHz，避免 Hz/kHz 混判。phy-osc.css 的 #phy-osc .card{min-width:0} 与表格 overflow-x:auto 不可少，否则 390 窄屏被 11 列表撑宽。LabUnits 配方 linkTab:'osc' 必须在 LabUnitsView 的工位映射里归 lec，否则会掉回默认电学之外的误判（虽当前 fallback 为 elec，仍显式登记）。BOOK_CFG x2 描述、卡片断言与 smoke-lab-book-picker.mjs 的 5→6 要同步更新，否则旧冒烟失败。README/SKILL 的 support 计数按实跑 check-lab-contract.mjs 更新为 65（modules 104/runtime 188/legacy 5（新增 phy-osc.js / phy-osc.css 两个运行时文件））。并行线未提交时共享文件（phy-basics.js、lab-data-bridge.js、lab-units.js、lab-units-view.js、lab-v2.js）工作区可能混有去注释改动：提交时从 HEAD 重建并仅叠本线语义 hunk。smoke-phy-osc.mjs 的 390 窄屏截图需把视口高度设 ≈1200 并 ocCanvas.scrollIntoView，否则 900 高度只拍到画布上半截，无法核对底部相位图与图例。
- 回路断开且磁铁静止时 `E=0`，文案不能写「有感应电动势 |E| = 0.00 V」：`directionText/conclusionText` 在 `!closed` 分支内先按 `emfAbs<0.005` 区分「断开且磁通不变」与「断开且磁通变化」。
- 实时便签绝不能再作为 `.card` 内的文档流卡片插入画布下方；必须挂在 body 级 `#labLiveNotesDock` 上 `fixed:true`，默认收起成 162×32 小胶囊（`round-collapsed` 态可拖动），否则用户会看到「便签又被做成固定样式」。验收要断言 `inCard===0`、展开前后 canvas x/w 不变、拖动写 `labLiveNotesDockPos`、刷新保持位置。
- `lab-page-notes.js` 的 `activeSection` 若找不到带 canvas 的分节而回落到 `view-chem`，旧代码用 `sec.id.split('-')[0]` 得 `view` → 标题误显示「生物」；回退要优先取 root 的可见直接子分节 `chem-*`，学科从 `root.id.replace(/^view-/,'')` 推导。
- `.metrics` 基础是 4 列，`PhyCyclo` 5 张主指标 / 5 张次指标必须显式在模板块写 `grid-template-columns:repeat(5,1fr)`（≤760px 两列），否则第 5 张变孤卡；共享 `.table-wrap{max-height:230px}` 会把 4 行速查表藏掉最后一行，只读速查表加 `#phy-cyclo .cy-rule-card .table-wrap{max-height:none;overflow-y:visible}`。
- 信息面板内嵌双波形小框：标签不得放在波形上方（`midY-amp-1` 会与上一行波峰/下一行标签重叠）；把标签放左侧 x+6 与波形同一 midY，框高 66、两行 midY 取 `y+20` / `y+h-18`，后续能量段从 `y+176` 起顺延。
- `PhyCyclo` 的默认结论文案需包含「最大动能与加速电压 U 无关」原文，冒烟断言用该短语；修改 `conclusionText` 前先全局搜 `check-phy-cyclo.cjs` / `smoke-phy-cyclo.mjs`。
- 冒烟用 `Page.navigate` 切到化学页时同源 localStorage 沿用上一页收起态与位置：验收四页实时便签时要断言标题随页变（物理/化学/生物/模型）且 `#labLiveNotesDock` 数量恒 1，别把上次拖动位置（如 top 566）当成默认固定坐标。
- 画布内提示文字（如「点击开始…」）在窄屏会与标题重叠：只在 `!narrow` 时画右上提示，窄屏靠按钮/底部 caption 引导。
- `PhyAmpere` 画布绘制函数不要依赖外层未传入的 `W/H`：`drawAngle(ctx,G,r,W)` 的标签夹取用到了 `W`，漏传会在真实 Edge 里每帧抛 `ReferenceError: W is not defined`；纯函数单测发现不了，必须靠真实页面冒烟三空兜底。
- 交互滑杆改参数后若仍处于 `started=false`，`stateText(r,false)` 会一直返回「待演示」说明，把零角/零电流的零力原因盖掉；`onParamChange` 必须设 `state.started=true` 并清 `state.msg`，复位 `resetAll` 再恢复 `started=false`（测量表保留）；`statePill` 仍按 `started/playing/F` 显示「待演示/扫角中/已受力/F=0」。
- 写冒烟取值对象时不要用同一个键同时装 DOM 文本和 `PhyAmpere.state` 数值（如 `dir`/`theta`/`I`/`L`/`B`），后者会覆盖前者导致断言假失败；DOM 文本用 `dirText/thetaText/IText/LText/BText` 并断言状态值另起键。
- 新增物理流程/新实验要同步更新 `smoke-lab-book-picker.mjs` 的写死课本计数（接力 19 选择性必修二 8→9）并新增安培力卡片断言（`x2` 第一章 + 标题含安培力）；`smoke-phy-ampere.mjs` 同时验证 `#labSticky` 89×30 fixed 收起与实时便签 162×32 fixed 收起，防便签退回固定文档流样式。

- `PhyComm v1.0.0`（无线电波的发射与接收，`phy-comm.js` 641 行 + `phy-comm.css`，页签 `#comm`、`x2` 第四章）：纯函数 `calc(mode,fcKHz,fmHz,depthPct,ftKHz,phase)` 统一出 AM/FM 两套模型——AM `s(t)=A[1+m·sin(2πf_m t)]cos(2πf_c t)`、`B=2f_m`；FM `Δf=depth×20 kHz`、`β=Δf/f_m`、`B≈2(Δf+f_m)`；调谐三态按 `|ft−fc|` 的 2 kHz / 15 kHz 阈值判 exact/near/far，`lockFactor=1/(1+(err/6)²)` 同时驱动解调输出与接收质量。Canvas 三面板（发射端 / 接收端 / 三通道示波器）桌面 766×390、≤640 窄屏 318×560；发射端画话筒声波 + AM 包络/FM 等幅波形 + 天线辐射弧，接收端画可拖调谐旋钮与调谐标尺 + 解调器 + 扬声器声波，示波器同轴三通道并带移动光标；4 滑杆（fc 500–1600 kHz、fm 200–4000 Hz、深度 10–100%、ft 500–1600 kHz）+ AM/FM 按钮 + 运行/暂停 + 自动调谐 + 3 行调谐速查高亮 + 11 列测量表/CSV + 保存入全真桥（`source: phy-comm`、`subject: phy`、`stationId: elec`）与终端回跳 `物理演示.html#comm`。配套：`lab-data-bridge.js` v1.13.0、`lab-units.js` v1.9.0（新增话筒/调制器/天线/调谐回路/扬声器 5 单位 + `phy-comm` 配方，物理 33/12/3）、`lab-units-view.js` v1.8.0（`comm` 归 `elec`）、`lab-v2.js` `BOOK_CFG.phy` 的 `x2` 加 `comm` 卡片；`check-phy-comm.cjs` 13/13、`smoke-phy-comm.mjs` 真实 Edge PASS（初始/运行/切 FM/失谐 50 kHz→1%/拖标尺回 990 kHz/自动调谐/高参数 AM 与 FM/5 组表与 6 行 CSV/保存桥/切走切回/390 无溢出/三空）。坑：① 示波器左侧标签与副标题要留足左边距（桌面 `R.x0+84`、窄屏 `R.x0+66`）并把主/副标签基线拉开（`mid−5` / `mid+11`），否则「已调波 s(t)」与「AM · m=0.60」会上下叠字；② 右侧 4 列调谐速查表必须 `table-layout:fixed` + `<colgroup>` 定列宽并允许表头换行（`th{white-space:normal}`），只加 `white-space:nowrap` 会把最后一列挤成单字竖排并溢出右栏；③ 模式按钮 id 是 `cmFmMode`，滑杆 id 是 `cmFm`，不要写混；④ 冒烟拖调谐标尺的像素移动会直接映射成 kHz（每 1 px≈3.35 kHz），pointermove 若比 pointerdown 多 1 px 就从 exact 990 落到 near 995；要精确锁定就传同一 `clientX`，断言按实际值写而不是想当然；⑤ CSV 行数组含表头，第 3 组数据在 `csvLines[3]` 不是 `[2]`；⑥ 新增 `phy-comm.js` / `phy-comm.css` 两运行时文件，契约计数以实跑为准：modules 104 / support 66 / pages 19 / runtime 190 / legacy 5。

## 硬验收（可机检）

- `node scripts/check-lab-<suite>.cjs` → `fail: 0`、exit 0（本轮 lab-mechanics 76/76）。
- `node scripts/check-lab-contract.mjs` → PASS、exit 0。
- 冒烟 JSON：`errors` 三空、`afterReload` 观测/闭环/行数一致、`savedKeys` 含对应存储键。
- 仿真 = B 类 `simulation`，`masteryEligible=false`，不得写成已掌握。

## 禁止

- 不用“测试通过”替代物理/学科审查，不用预测命中率替代掌握。
- 不改断言去匹配错误输出；先在规则层复算并说明预期。
- 不把 `mod` 或视图状态序列化进 Session；不整目录覆盖主线产品；不把内核逻辑写进宿主页。
- 不自行升级为「可交接」：需同一流水线连续稳定 ≥3 次且验收通过；本 skill 已于 2026-12-30（B1—B4 四批）满足条件升 v0.3.0，后续若改契约或流水线需重新计批。

## 交付

切片源文件 + app 挂载 + 测试与套件入口 + `lab-modules.json` 登记 + 冒烟 JSON/截图 + 回执（含耗时与卡点）；契约机检现为 modules 104 / support 69 / pages 19 / runtime 195 / legacy 5（含 `lab-procedures-phy.js` 与 `phy-ampere.js/.css` 三个新运行时文件，以 `check-lab-contract` 干净树实跑为准）。流程详版见 `references/workflow.md`，Flash 交接字段见 `references/FL-LAB-01.md`。