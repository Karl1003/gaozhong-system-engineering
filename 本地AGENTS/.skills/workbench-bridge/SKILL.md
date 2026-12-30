---
name: workbench-bridge
description: 学业工作台的内容互连与导入：地图四层到板块、公式/工具到解行相应、课表 Excel/CSV 导入、跨源 iframe 导航消息。当用户说「图要能跳板块」「公式库要和知识库连起来」「课表怎么导进来」「把外链内化」「板块和工具怎么互通」或改 map.js / tool-bridge.js / 巧传成范 schedule 时使用。
---

# 学业工作台 · 内容互连

## 先读

1. `学业工作台\应用\src\map.js`（四层图：学科 → 册 → 章 → 节）
2. `学业工作台\应用\src\modules\tool-bridge.js`（唯一跨源桥）
3. `学业工作台\应用\src\data.js` 的 `DATA.boards.boards`（板块唯一源）
4. `学业工作台\工具链\巧传成范\site\app.js` 的 `formulaBridgeHtml` 与 `schedule*`
5. `学业工作台\应用\src\app.js` 的 `openBoardPage` / `openSubject`

## 硬规则

- 板块 id 只在 `DATA.boards.boards` 里定义；主题到板块的映射只放在 `tool-bridge.js` 的 `TOPIC_BOARD`，不在工具站另抄一份。
- 任意对象到工具 / 功能 / 面板的连接统一走 `应用/src/connect.js` 的 `WB.connect`：新出链用 `WB.connect.register` 注册 provider，不新写一套静态入口；顶部「连接」/`Alt+L`/`Alt+F` 共享同一面板。
- 跨源不能直接调父页函数：工具站 `postMessage`，工作台 `tool-bridge` 接收；消息必须校验来源是本页 iframe。
- 工具页要唤起工作台连接面板时发 `{type:'wb-connect', subject?}`（subject 只接受 `WL/HX/SW/SX`），由 `tool-bridge` 校验来源后调用 `WB.connect.open({hash:'#/subject/<code>'})`；不得自行拼路由或直调父页。
- 工具站不知道工作台路由；它只发 `{type:'wb-open-board', query, cat}`，路由由工作台决定。
- 外链能内嵌才内嵌；不能内嵌的保留浏览器并在文案里说明原因，不假装内化。
- 课表导入只改工作台内 `ut.schedule`，不新建第二份课程表。

## 映射

- 数学：方程/函数→`SX-B02`，三角/向量→`SX-B04`，数列→`SX-B03`，概率→`SX-B07`，不等式→`SX-B08`，集合→`SX-B01`，立体→`SX-B05`，解析→`SX-B06`，计数→`SX-B09`。
- 物理：力学/运动/功能/动量→`WL-B01`，振动波→`WL-B02`，热→`WL-B03`，电磁→`WL-B04`，光→`WL-B05`，近代→`WL-B06`。
- 化学：计量/无机→`HX-B01`，结构→`HX-B02`，溶液/速率/原理→`HX-B03`，电化学→`HX-B04`，有机→`HX-B05`。
- 查表未命中：同科标题包含匹配 → 本科页；三级回退都要给用户可见提示。

## 课表导入

- 认两种表：① 表头「周一…周日」+ 首列节次/时间；② 三列「星期,节次,课程」。
- Excel 选区复制是 TSV，必须与逗号 CSV 一起解析；引号内逗号不拆列。
- 行数超出当前节次时自动补节；覆盖本周前二次确认；空单元格不写。
- 只收 UTF-8 文本或 CSV；`.xlsx` 直读未实现，提示另存 CSV；GBK CSV 识别未实现，别写进承诺。
- 解析函数要能被 `tools/check-schedule.mjs` 直接抽取跑断言，不依赖 DOM。

## 验证

```powershell
cd E:\高中系统工程
node 本地AGENTS\.skills\workbench-bridge\scripts\check-bridges.mjs
node 学业工作台\工具链\巧传成范\tools\check-schedule.mjs
cd 学业工作台\应用
node scripts\check-connect.mjs
node scripts\check-render.mjs
pwsh scripts\check-all.ps1
```

`check-render` 里 `#map/SX` 必须仍有 `<svg>` 且文本 ≥300 字；改图页后先跑这一条。

## 不做

- 不在工具站硬编码板块 id 列表。
- 不用 `window.parent.openBoardPage()` 这类跨源直调。
- 不为了“互连”把同一份内容复制到两个模块。