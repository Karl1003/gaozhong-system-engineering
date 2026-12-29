# P-316 全真实验室 / P-317 实验目录 · 只读盘点（2026-12-29 · 子智能体 p316-317-lab 回稿，主对话代写落盘）

> 范围：只读 `应用/zones/lab/`；子智能体预算在落盘前耗尽，正文由主对话据其回报代写；标「未核」者未推断。

## 一、全真实验室（P-316）

### 1 `plugin.json` 的 `dist/` 引用

| file:line | 现状 |
|---|---|
| `plugin.json:17` | `"fulllab": "dist/全真实验室.html"`（pages 表） |
| `plugin.json:7` | `"entry": "dist/演示总台.html"` |
| `plugin.json:9-16` | pages 其余 8 条均为 `dist/…` 前缀 |
| `plugin.json:196-200` | `hashRoutes` 键 `"全真实验室.html"`（**无 dist 前缀**），值 `["#chem","#bio","#phy"]` |
| `plugin.json:1474`、`:1503` | `"entry": "全真实验室.html"`（无 dist 前缀） |
| `plugin.json:566-917`、`:1267-1384` | 模块 / 样式引用亦为 `dist/…` |

### 2 `dist/` 目录

- **不存在**：`search_files` 对 `…\zones\lab\dist` 返回 `Search path not found`；`glob dist/**` 无结果。实际 HTML/JS/CSS 直接在 `应用/zones/lab/` 根下。
- 缺口补丁：改 `plugin.json:17`（如需收口一并改 :7-16）去掉 `dist/` 前缀 → `"fulllab": "全真实验室.html"`，与 :196-200、:1474、:1503 口径一致。**备选**是补出 `dist/` 构建产物——哪个是主线意图**未核**。

### 3 `FullLab.state().rooms`

- 定义：`full-lab.js:871` → `state:function(){ return {subject:S.subject,rooms:JSON.parse(JSON.stringify(S.rooms))}; }`
- 状态源：`full-lab.js:10` `var S={subject:'chem',rooms:{}};`；`:11` 按 `ORDER=['chem','bio','phy']`（`:7`）初始化；`:12-14` `emptyRoom(k)` 字段 = zone, ppe, bench, selected, result, log, seq, recipe, paramValues, tasks, wasteLog, weighed, titration；`:16` `room()`；`:99` `resetRoom`。
- 现在返回：`{ subject, rooms:{chem:{…},bio:{…},phy:{…}} }`（深拷贝）。调用方：`full-lab-bridge.js:33,38`（取 bench/result/recipe/zone）、`full-lab-fp.js:80,347,441`（取 ppe / state().subject）——被依赖字段均存在。
- 「文档口径」在 `zones/lab/` 内无文档可对（grep 仅命中代码调用方；README v3.3.0 段只写 `FullLab`、`#chem/#bio/#phy`）→ 差值**未核**。

### 4 三区 hash 路由

| 环节 | file:line |
|---|---|
| 初始读取 | `full-lab.js:861-862`（`SUBJ[h]` 命中则 `S.subject=h`） |
| 监听切换 | `full-lab.js:857`（`hashchange` → `switchSubject(h,false)`） |
| 切换函数 | `full-lab.js:755-762` `switchSubject(k,updateHash)`，:758 `history.replaceState(…,'#'+k)` |
| 点击切换 | `full-lab.js:817`（委托 `[data-sub]`） |
| 外部 API | `full-lab.js:869-870` `FullLab.open/switch` |
| 第一人称同步 | `full-lab-fp.js:443`（hashchange）、`:347`（`FullLab.switch`） |
| 契约 | `plugin.json:196-200` |

### 5 依赖脚本（`全真实验室.html` 共 184 行）

| 脚本 | 行 | 字节 | 备注 |
|---|---|---|---|
| lab-manifest.js | 161 | 423 | |
| lab-v2.js / lab-tools.js / lab-notebook.js / lab-base.js / lab-palette.js | 162-166 | 未取 | 预算耗尽 |
| full-lab-data.js | 167 | 53,790 | |
| full-lab-physics.js | 168 | 356 | |
| full-lab-icons.js | 169 | 14,798 | |
| full-lab-chem.js | 170 | 8,009 | |
| full-lab-bio.js | 171 | 2,984 | |
| full-lab-phy.js | 172 | 6,510 | |
| full-lab.js | 173 | 53,091 | |
| experiments-data.js | 174 | 238,090 | |
| full-lab-bridge.js | 175 | 7,596 | |
| full-lab-fp-data.js | 176 | 12,346 | |
| full-lab-fp-art.js | 177 | 7,266 | |
| full-lab-fp-sprites.js | 178 | 24,519 | |
| full-lab-fp-views.js | 179 | 15,900 | |
| full-lab-fp-stations.js | 180 | 48,814 | |
| full-lab-fp.js | 181 | 25,142 | |
| lab-boot.js | 182 | 未取 | 预算耗尽 |

CSS（html:8-12）：lab-shell.css、lab-bases.css、lab-v2.css、full-lab.css、full-lab-fp.css（大小未取）。

## 二、实验目录 / 分步演示（P-317）

- 计数：`experiments-data.js:1` `totals = {"all":103,"bySubject":{"WL":24,"HX":40,"SW":39},"exclusive":103}`；`lab-manifest.js:1` `counts.experiments:103`、`demo:{labs:103, scenes:55, exclusive:103, details:55}`、`examModes.total:69`、`models:24`、`mathModules:24`。
- 「103 卡」三处：`plugin.json:6`（description）、`README.md:3`、`lab-manifest.js:1`（`counts.experiments`）；另 `experiments-data.js:1` totals 与 `README.md:56-58` 亦含 103。主对话补核：`LAB_CATALOG.labs.length = 103` ✔。
- 分步演示深链：`plugin.json:20-24` `hashRoutes["分步演示.html"]` 示例 `#WL-01`、`#HX-LAB-1`、`#SW-36`；`README.md:35` 写 `#<实验id>`；`experiments-data.js` 中 `visual.href` 形如 `"分步演示.html#WL-02"`。
- 分步演示条目数：`lab-manifest.js:1` 记 `scenes:55 / details:55`；`demo-player.js` / `demo-scenes-interactive.js` / `分步演示.html` 实际条目数**未核**。
- 死链检查脚本：`回执/P-317/subagents/p317-audit/check-external-links.draft.mjs`（243 行）——查 `window.LAB_EXTERNAL` 键数/悬空键/唯一 slug；两页 wedulab 区块链接数/唯一 URL/`target=_blank`/`rel=noopener noreferrer`/署名/iframe；`plugin.json externalResources` 7 项（mode=link-only、mirrorAllowed=false、embedAllowed=false、licenseUrl、entry、portalLinks 数、mappedExperiments 数）；唯一外链清单；本地静态死链（`应用/data/labs.js` `WB_LABS.catalog[].href/page` 与 `LAB_CATALOG.labs[].visual.href`）；非 `--dry-run` 时 HEAD 巡检。注意：其 `CATALOG_JS` 指向 `experiments-data.js`，不覆盖 `catalog.js`。

## 三、未核项

`catalog.js` 条目数（主对话补核：以 `LAB_CATALOG.labs.length=103` 为准）；demo-player / demo-scenes / 分步演示.html 条目数；`FullLab.state().rooms` 文档口径；6 个脚本与 5 个 CSS 大小；`dist/` 应删前缀还是补产物。
