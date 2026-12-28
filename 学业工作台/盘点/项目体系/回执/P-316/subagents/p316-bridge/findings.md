# p316-bridge 只读盘点 · 工程联动 / 安全 / 常量 / 第一人称

范围：只读 `应用/zones/lab/` 下 full-lab-bridge.js、full-lab.js、full-lab-physics.js、full-lab-fp.js，并定点核了 full-lab-fp-data.js、full-lab-fp-stations.js、full-lab-data.js 的相关行；未改任何产品文件。日期 2026-12-28。

## 1. 工程联动（K-02，归 P-303，只读核）
- 实验目录深链：**可判定（代码层）**。`full-lab-bridge.js:99` 生成 `<a class="fl-bridge-link" href="实验目录.html#exp-<id>">`（id 来自 `LAB_CATALOG.labs` 映射 `MAPS` L11-28，`byId` L31，`cardsFor` L58-63 上限 3 张）；无卡片时 L100 退化为 `实验目录.html` 无锚点。页面级实测可达性（目标页是否存在 `exp-<id>` 锚点）→ **待核**（本子智能体未打开页面）。
- `wb-open-tool` 图像模型：**条件可判定**。`full-lab-bridge.js:113-117` 仅当 `window.top!==window`（嵌入 iframe）时 `postMessage({type:'wb-open-tool',id:'graph',view:...},'*')`，view 取 `GRAPH` L6-10（chemistry/biology/physics）；父壳是否有该消息监听器 → **待核（owner P-303）**。
- 非嵌入分支：`full-lab-bridge.js:118-121` 用 `window.open('../../../工具链/巧传成范/site/index.html?embed=1#graph')`，该相对路径文件是否存在 → **待核**；`/dist/` 内且非嵌入时 L123 只给提示文字、**打不开**（待修＋owner P-316/P-303，属兜底文案非缺陷阻断）。
- 触发链：`bind` L125-136 绑定 `[data-graph-view]` 点击（L129-131）与 `fulllab:render`/`hashchange` 重渲染（L133-134）；对外 `FullLabBridge` L137。

## 2. 安全
- PPE 门禁：**可判定**。`full-lab.js:43-49` `ppeOk/ppeMissing/requirePpe`（缺 PPE 时 `msg('安全拦截…','bad')` 并 `addLog`，返回 false 阻断）；`full-lab.js:112-118` `togglePpe(id)` 翻转 `room.ppe[id]`、写日志、`refreshTasks()`、`renderAll()`；`full-lab.js:873` 导出 `FullLab.togglePpe`；`full-lab.js:871` `FullLab.state()` 返回含 `rooms[sub].ppe` 的快照。第一人称侧 `full-lab-fp.js:88-91` 调 `window.FullLab.togglePpe(id)` 后重建 PPE 按钮并刷新 HUD/站点面板；`full-lab-fp.js:79-82` `ppeState()` 从 `FullLab.state()` 读同一份 `rooms[sub].ppe` → 两视图同源同步。退化情形：`FullLab` 未加载时 L89 守卫直接跳过（静默不切换）→ 待核（非阻塞）。
- 危废分类：**可判定**。`full-lab.js:375-400` `wasteSelected()` 按 `order=['heavy','toxic','oxidizer','organic','acid','base','general','solid']`（L387-388）取首个命中类别，`D.wasteTypes[cat]` 取标签（L389），写 `room.wasteLog.push({category,label,from})`（L391），结果含 `wasteCategory/wasteLabel`（L398）；生物侧 L410-429（培养物高压灭菌→`wasteLog` category 'bio'；载玻片→'sharps'）；清洗拦截 L441；类别表 `full-lab-data.js:5` `wasteTypes`（含 acid/base/heavy/organic/oxidizer/toxic/general/solid/bio/sharps/chemical）。
- 引导任务：**可判定**。`full-lab.js:510-519` `stepDone(st,r)` 支持 check 类型 ppe（L512）/has/any/reaction/measured/waste（L519）/slide/prepared；`full-lab.js:546-550` 步骤全完成置 `done=true` 并 `addLog('引导任务完成：…')`；`full-lab.js:117` PPE 切换后 `refreshTasks()`。各科具体任务定义条数未读 → **待核**。

## 3. 常量单一源（K-05，接 P-311）
- 在位：`full-lab-physics.js:3` `var C={g:9.8,hcEVnm:1240,textbook:'教材取值'}`；L4 `getG()`、L5 `fmtG(v)`（`toFixed(2)` → 显示 "9.80"，故 g=9.80 m·s⁻² 由 9.8＋两位格式表达）、L6 `tag()`、L7 `getHc()`（1240，键名 hcEVnm 即 eV·nm，无独立 unit 字段）；L8 导出 `window.FullLabPhysics={version:'2.0.0',constants:C,getG,fmtG,tag,getHc}`。
- 消费方：`full-lab-fp-stations.js:8-12` `gNow/gFmt/gTag/hcNow` 走 `FullLabPhysics`，但缺省回退硬编码 `9.8`/`1240`（L9、L12）→ 单一源有退化风险（待核/建议后续去硬编码，不改常量）。
- `LabConst.get(key)→{value,unit,source}` 门面：**待建**。`full-lab.js` 与 `full-lab-physics.js` 中无 `LabConst` 命中；现有门面仅返回数值（`getG()`/`getHc()`），无 `unit/source` 结构（owner P-316，接 P-311）。

## 4. 第一人称与 19 站点
- `full-lab-fp.js` 自身不含站点常量：L3 引用 `window.FullLabFPData`/`FullLabFPStations` 等，L36-41 `ensureWorld` 由 `def.stations` 构建。计数以 `full-lab-fp-data.js` 为准：chem L26-31 共 6（ppe/bench/hood/instrument/store/safety）、bio L46-51 共 6（ppe/prep/micro/culture/wash/safety）、phy L66-72 共 7（ppe/mech/elec/optics/thermal/modern/safety）→ 合计 **19**，与「第一人称 19 站点」一致。
- 与 v2 三科 15 分区同步：**待核**。fp 端功能区进度读 `FD.subjects[sub].zones`（`full-lab-fp.js:62`、L310 `功能区探索 n / zs.length`），v2 分区在 `full-lab-data.js` `zones:`（L12 chem / L175 bio / L277 phy）；各科分区数及与 fp-data 站点 `zone` 字段是否一一对应未逐条核对 → 待核（owner P-316）。

## 5. 边界与缺口
- 本子智能体只做只读核对：未跑 `check-full-lab.mjs` / `check-full-lab-fp.mjs`（归 run-fulllab-regression 子任务）；未实测浏览器页面；未改任何常量与产品文件。
- 待核清单：实验目录锚点页面可达、父壳 `wb-open-tool` 监听、`工具链/巧传成范/site/index.html` 路径、各科 tasks 定义、v2 15 分区与 fp 站点对应。
