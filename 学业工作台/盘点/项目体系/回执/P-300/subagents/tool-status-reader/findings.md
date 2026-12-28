# tool-status-reader · P-301—P-304 工具线只读核查（2026-12-28）

> 来源：子智能体 tool-status-reader 回报（工具预算耗尽未落盘），主对话代写；标注「主对话抽核」的条目已由主对话复核。

## 1. P-301—P-304 状态（主对话抽核）

- P-301 待启动（P0，W1，E01—E06 全待启动）；nextAction＝第一棒：读巧传插件与 21 工具整墙截图；交一版信息架构与 1440/390 线框，不改工具内部。证据：`状态/P-301.json` L4/L7。
- P-302 待启动（P1，W2，E01—E05）；等 P-205 映射表首版，不另写第二份映射。证据：`状态/P-302.json`。
- P-303 待命（P2，W3，5 元素）；P-304 待命（P2，W3，4 元素）。证据：`状态/P-303.json`、`状态/P-304.json`。
- P-300 focus＝["P-301","P-310","P-302"] 仍成立（`状态/P-300.json` L9-13）。

## 2. 工具清单与口径（主对话抽核）

- `content/toolbox/registry.json`：`total: 21`（L9），tools 21 条（主对话抽核：len=21）。分组 lab / efficiency / calculation / learning / text / ai / entry。
- 5 个 lab 入口：lab-catalog、lab-phy、lab-chem、lab-bio、lab-model（embed 指向 zones/lab/*.html，registry L21-78）；其余 16 个：todo、pomodoro、calc、unit、formula、graph、solve、words、chem、password、text、ledger、convert、matrix、ai、guide。
- route 统一 `toolbox://tool/<id>`（registry）；同表见 `应用/config/capabilities.json` L233-418。
- 口径差异：`registry.json` L243 注「P1-3 裁决：canonical 为 17；逻辑归解行相应」；`工具链/巧传成范/site/index.html` L221-305 有 17 个 tab（含 logic）；`工作台账/20261213-核查/巧传成范链路.md` L19-39 记 17 工具。21＝含 5 个 lab 入口；17＝不含 lab/logic。**主对话裁定：巧传工具入口清单以 registry.json 的 21 条为准（5 个 lab 入口归 P-310 实验室承接）；`logic` 不进巧传首页（归解行相应）。**

## 3. 整墙现状证据（主对话抽核）

- `应用/src/modules/toolbox.js`：manifest route `#toolbox`（L4-12）；`render()` L180-245。无 activeId 时输出：搜索 + 分组 chips（L230-233）+ 常用条（L204-224，fallbackQuick 8 个 id）+「全部工具」`<div class="grid g4" id="toolGrid">` 全量卡（`live = list.filter(id!=='logic')`，L197/L202/L237）→ **默认即整墙**。有 activeId 时只渲染单个 iframe（L191-194）。
- 构建副本 `应用/desktop/build/web-runtime/src/modules/toolbox.js` 同源（未逐行比对，待核）。

## 4. 入口 / 深链（子智能体回报，B 级）

- 工作台 `#toolbox`；`应用/src/app.js` L1044 `toolEmbedUrl(id)`→`${toolboxBase()}?embed=1#<id>`，L1045 `toolWindowUrl(id)`→`${toolboxBase()}?theme=<light|dark>#<id>`，L1208 `navigate('toolbox'); openTool(x.id)`；`toolboxBase()` L1038-1042。
- `应用/src/deep-link.js` L40-46 仅有 `#labkit/<id>?href=`；站点侧 `?embed=1`→`html[data-embed]`，hash→`site/moju-quick.js` L456-469 `applyHash`→`site/app.js` L15686-15694。
- `sectionId / targetId / params` 的解析实现未检出 → 待核（P-205 也提同一接口需求）。

## 5. P-301 可引用的约束文件

- `盘点/项目体系/开工提示词/界面规范.md`、`接力入口/界面规范.md`（存在，正文未读，待核）
- `收件箱/20261217-专题化内容架构/实验室开源包/docs/界面布局与信息密度基准.md`（存在，未读）
- `盘点/四线任务分配体系-20261227.md` L175（FL-M4：去整墙、≤6、21 工具 2 次点击、1440/390 截图）
- `盘点/产品评审与改革建议-20261226.md` L804（1440/1024/768/390 无溢出）、L376/L466/L632（双基底属内核不碰）
- 样式：`工具链/巧传成范/site/design-system.css|styles.css|panels.css|compat.css|touch.css|wb-shell.css`；`应用/desktop/build/web-runtime/styles/module-toolbox.css`（源目录待核）
- 截图：`盘点/20261214-外观与图层截图/巧传成范-五组.png`（仅记路径，未读图）

## 不确定 / 待核

- `registry.json` 来源 `应用-v2/contracts/tool-index.json` 在学业工作台下搜索无匹配
- 界面规范正文、tool-bridge.js 悬浮窗、截图文件存在性
- `sectionId/targetId/params` 现有实现
