# P-318 模型演示 · 5 视图只读盘点（2026-12-29 · 子智能体 p318-model-audit 回稿，主对话代写落盘）

> 范围：只读 `应用/zones/lab/`；子智能体预算在落盘前耗尽，正文由主对话据其回报代写；标「未核」者未推断。

## 1 总表

| 视图 | 入口 | 依赖脚本 | 数据量 | 静态现状 | 缺陷 / 缺口 | 建议 |
|---|---|---|---|---|---|---|
| 看模型 | `#modelTabView` → `#modelView`（模型演示.html:48,54） | lab-app.js（html:345） | models 24（lab-app.js:12-37）；REP_INFO 5 种（:105-111）；LEWIS 9 分子（:112-130） | 5 个表示法按钮、2D 切换、对照表、快捷键 1–5 均接线（:224-271、1916-1939、2024-2030） | ① `#modelRepSwitch` aria-label「三维表示法」却含 2D 电子式（html:78,84）；② 0D（最简式/分子式）全缺；③ 2D 缺结构简式（html:88-89 仅 dot/line）；④ 对照表仅 5 行且 aria 写「四种」（html:158-164）；⑤ `#lewisStyleSwitch` aria-label「二维表示样式」（html:86） | 按 candidate-patch-model-rep.json 8 步 |
| 拼分子 | `#modelTabBuild` → `#modelBuild`（html:49,182） | model-builder.js（html:352） | TARGETS 10（model-builder.js:11-22）；托盘 9 元素（:7） | 选目标→加原子→匹配→跳 3D 全链在位（:247-270） | ① TARGETS 含 nacl（离子晶体）却叫「拼分子」（:21, html:202）；② 匹配只比组成计数、不校验连接（:51-56）；③ 成功态无键型/键角图示（:12-21, 83）；④ `#buildView3D` 依赖 chip 存在，缺失时静默（:263-264） | 先修 ①③ |
| 反应组合 | `#modelTabReaction` → `#modelReaction`（html:50,227） | reaction-data.js + model-reaction.js | 16 条反应（reaction-data.js:4…513）；回退数据 5 条（model-reaction.js:6-38） | 画布、进度、速度、阶段滑块、自测在位（html:242-256） | ① `rxStep` max=3 与 4 阶段（0–3）无阶段名（html:253-255）；② 回退 5 条与正式 16 条并存，加载顺序变动会静默降级；③ 16 条 `redox/chargeNote/etransfer` 是否逐条齐全**未核** | 补阶段名；补核字段 |
| 元素周期表 | `#modelTabPeriodic` → `#modelPeriodic`（html:51,284） | periodic-data.js + periodic.js | 118 元素（periodic-data.js:2，z=1–118）；11 分类 | 搜索/重点/分类/详情/玻尔图/趋势在位（periodic.js:26-80,138-210） | ① 非重点元素 `sp:[]/eq:[]` 空态展示**未核**；② `modelForSpecies`（periodic.js:29-32）映射是否覆盖全部 sp **未核**；③ 脚本顺序 periodic.js（html:349）在 model-builder.js（html:352）之前，点击时调用 ModelLab 运行时应可用，**未实测** | 写 key 存在性校验 |
| 多维对比 | `#modelTabCompare` → `#modelCompare`（html:52,300） | model-compare-data.js + model-compare.js | 7 主题（cell/transport/plantanimal/biomacro/dnarna/photosynthesis/respiration）；维度 10/8/9/8/8/9/9 合计 61；relationTypes 7 | 主题、维度、关系图、表、自测、记录本在位（model-compare.js:13-17,228-266,442-468） | ① 各主题列数只核 cell=2、transport=3；② `mcLinks` 跳转 key 是否命中 models/reactions **未核**；③ `toggleDiff` 按字符串全等判断（model-compare.js:15），措辞不同会误判为差异 | 补核列数与 key |

## 2 「看模型」现状核对（file:line）

| 项 | 结果 | 位置 |
|---|---|---|
| `#modelRepSwitch` aria-label | 「三维表示法」 | 模型演示.html:78 |
| 5 个按钮 | ball 球棍(:80) / space 比例(:81) / stick 棍状(:82) / overlay 叠层(:83) / lewis 电子式(:84) | html:80-84 |
| 0D 最简式 / 分子式 | **无**；lab-app.js 无 `simplest`/`condensed` 字段 | grep 无命中 |
| 2D 结构简式 | **无**；JS 只识别 `'line'`，其余归 `dot`（lab-app.js:1937） | html:86-90；lab-app.js:1937 |
| 对照表 | 6 行 = 1 表头 + 5 行；aria-label「四种三维表示法对照」 | html:158-164 |
| 水：lewis | 2 对孤对（ang 58/122，均属 O）；2 条 O—H 单键 | lab-app.js:113 |
| 水：键角 | 104.5° | lab-app.js:13 |
| 水的 3D | O + 2H、2 键、lonePairs 2 对 | lab-app.js:13 |
| 键盘 | 1–5 → ball/space/stick/overlay/lewis | lab-app.js:2026-2028 |

结论：水的数据无误；问题在分类（2D 混入 3D 组）与缺项（0D 两个 + 结构简式 + 对照表行）。

## 3 candidate-patch-model-rep.json 8 步 ↔ 代码位置

| 步 | 位置 | 对得上？ | 要补 |
|---|---|---|---|
| 1 改 aria、移出 lewis | html:78、:84；lab-app.js:237-242（按钮循环）、:238（lewis 隐藏判断）、:2026-2028 | 是 | 移按钮后同步删 :238 的 lewis 判断；`reps` 改 3D 四项 + 2D 入口 |
| 2 新增 0D 区 `#modelZeroBar` | html:77 之前（:76 `</div>` 后） | 是（缺口存在） | 插在 `#modelProjBar` 前；CSS 复用 `.rep-switch` |
| 3 2D 加 cond 按钮 | html:86（aria）、:88-89（两按钮） | 是 | :89 后加 `data-lewis="cond"`；lab-app.js:1937 现只判 `'line'`，需认 `cond`；:245-249 按 `data-lewis` 通用高亮 |
| 4 对照表 7 行 + 标题 | html:158、:159-164、:166 文案 | 是 | 改 aria、插 0D/2D 行、同步 :166 |
| 5 补 simplest / condensed | models：h2o **lab-app.js:13**、co2 :14、ch4 :15、nh3 :16、c2h4 :17、c2h2 :18、c6h6 :19、so2 :20、bf3 :21；diamond :22、nacl :23 无分子式需空值保护；`MODEL_STRUCT.formula` 在 :317-324 | 是 | 逐条加字段 |
| 6 drawLewis 加 cond 分支 | `function drawLewis(ctx,w,h,m,style)` 在 **lab-app.js:1318**，函数体到 :1411；:1325-1327 标题三元式；:1363-1375 布局；:1370 `if(style!=='line')`；:1376-1387 line；:1388-1404 dot；:1405-1409 chip | 是 | **插入点：:1375 之后、:1376 之前** 加 `if(style==='cond'){…return;}`；:1325 标题改三分支；:1370 改 `style==='dot'`；调用侧 :1648 透传 `cond` |
| 7 syncRepUI / 快捷键 | `syncRepUI` **lab-app.js:224-271**（2D 判定 :243、样式器显隐 :244、对照表高亮 :269）；快捷键 :2024-2030；放行判断 :1998 `'1'..'5'` | 是 | :236 前写 `#modelZeroText`；:237-242 只处理 3D 四钮；:269 加 cond 行；:1998 放到 6；:2026 `reps` 改 3D 四项 + 6 进结构简式 |
| 8 验收 | accept.mjs 与浏览器 | **未核**（子智能体范围外） | 主对话跑：`node 回执/P-300/交付/分子表示法/accept.mjs`（已 20/20）；浏览器实测已做（0 error） |

## 4 非看模型 4 视图最值得先修

- 拼分子：nacl 概念混用（model-builder.js:21）；只比组成不校验连接（:51-56）；成功态无键角图示（:12-21,83）；`#buildView3D` 静默失败（:263-264）。
- 反应组合：阶段滑块 0–3 无阶段名（html:253-255）；回退数据 5 条与 16 条并存（model-reaction.js:6-38）；16 条字段完整性未核；UI 填充段 model-reaction.js L198-372 未读。
- 元素周期表：sp/eq 空态未核；species→model key 命中未核；重点元素数未统计；periodic.js 全文未逐行读。
- 多维对比：5 主题列数未核；`mcLinks` key 未核；`toggleDiff` 字符串全等（model-compare.js:15）。

## 5 未核项

model-reaction.js L198-372；model-compare.js L255-300 / L415-490；periodic.js 全文；其余 5 主题 cols；16 条反应 redox/chargeNote/etransfer；元素重点数与 sp/eq 空态；species→model key；浏览器运行态（本子智能体无浏览器）。
