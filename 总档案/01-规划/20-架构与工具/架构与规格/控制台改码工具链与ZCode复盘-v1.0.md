# 控制台改码工具链与 ZCode 复盘 v1.2（2026-11-22）

> 状态：现行第三版（v1.2 增补 Edge 数据目录根因、临时目录纪律、以及「不内嵌 AI、改引用导出」的方案）。立件人：DSH 学科负责人会话（接手 ZCode 未完成任务）。
> 立件依据：用户 m00376「接手 Z Code 的工作……查看他的调用工具的经验。我们要进行优化。算法的升级比他做的更好」；三大纪律（独立判断／信源核定／三级审核）；T2 铁律。
> 证据源：`C:\Users\21724\.zcode\cli\rollout\model-io-sess_a8a61c08-9b34-458e-bac1-9c62553fdcf1.jsonl`（164 条 model I/O，2026-11-21→11-22）；`外包交付/_交接包库/回稿库/ZCode/`（16 个交付位）。

## 一、结论先行

1. ZCode 那一轮**产出是实的**：12 个 ZC 包回稿、24 件自绘 SVG、语法/词汇/方法/实验/概念五台壳改造、主台 V3.5.3。**问题不在产出质量，在过程成本**——470 次工具调用里 66 次失败（14%），失败的 35 次 Bash 几乎全是同一批可封装的重复劳动。
2. 本轮把重复劳动固化成 `规划/01-架构与规格/_工具/console_kit.mjs` 四条命令（gate / bump / find-obj / sync-inline / scan），同类坑不再靠临时脚本现编。
3. 「比它做得好」不靠模型更强，靠**把不可复用的一次性调试变成可复跑的命令**：同一件事第二次做时成本趋零，且判据由机器守，不靠人记得。

## 二、ZCode 那一轮的可核实画像（只列实测数）

| 项 | 实测值 | 来源 |
|---|---|---|
| 会话轮次 | 164 条 model I/O（TURN 1–164） | rollout jsonl 行数 |
| 模型 | GLM-5.3-Flash（provider account:zai-start-plan） | 每行 `model.modelId` |
| 单次调用耗时 | p50 10.9 秒 / p90 33.2 秒 / max 97.3 秒 | `durationMs` 分位 |
| 工具调用总数 | 470 次 | 统计 tool_use 块 |
| 工具失败 | 66 次（14.0%） | tool_result 的 is_error / Exit code≠0 / MCP error |
| 调用最多的工具 | Bash 260（失败 35，13%）/ Write 83（失败 0）/ node_repl 32（失败 6，19%）/ Read 27（失败 0）/ DeferredToolCall 23（失败 16，70%）/ Edit 14（失败 1）/ webReader 8（失败 8，100%） |
| 首次写入重复 | 6 个 `_qc/*.mjs` 各被重写 2 次（同一脚本改两版才跑通） | Write 目标计数 |
| 卡死点 | TURN 163（2026-11-22T10:18:56Z＝北京 18:18）用户下「更新各子台版本＋检查优化」后 **assistant 文本为空**，即失败退出 | 该行 response 无内容 |

## 三、五类失败根因（每条带证据，不猜）

| # | 根因 | 证据 | 本轮对策 |
|---|---|---|---|
| 1 | **内联 JSON 边界靠 `indexOf('};')` 定位**，被嵌套对象截断 | T163 多份 `_qc/*.mjs` 报 `Unexpected identifier`／半截 JSON；本人本轮也踩过同一坑（FALLBACK 段被吃掉，页面静默只剩品牌行） | `find-obj` / `matchBrace()`：逐字符配平（含字符串与转义），返回精确 start/end |
| 2 | **版本号全局替换**会改到「V3.6.2→V3.6.3」这类历史记录 | 本人连踩两次（清单 note 历史被改写，手工回改） | `bump`：只改清单顶层 `"version"`，文本内先把 `Vx→Vy` 片段替换为占位符再换，换完还原 |
| 3 | **file:// 下 fetch 相对路径必失败且静默回落**，新数据不进内联快照就等于没接 | 6 个壳全是 `.catch(function(){})` 空吞（`scan` 实测 6 处） | 纪律：**数据件与壳内联快照必须成对写**；`sync-inline` 一条命令同步 |
| 4 | **`esc()` 里拼 HTML 会被二次转义** | 语法台 ⑦/⑧ 两表「出处」列长期显示 `&lt;a href=…&gt;`；本轮已修 | `scan` 正则直接扫 `esc(...+ '<a')` 这类写法 |
| 5 | **四闸要串四条命令**，容易漏跑、容易只看一条 | ZCode 回执里多次只跑 vm.Script 就交付 | `gate`：一条命令跑完 vm.Script／audit_console／theme_lint／Edge 渲染，任一不过退出码 1 |

**另有一条不属于工具的**：ZCode 的 `webReader` 8 次全失败（`MCP error -400: Please Enter the Correct URL Format`、`-500`），`DeferredToolCall` 23 次里 16 次因缺 `name` 参数失败——**这两个工具在本机是坏的，不要再用**；外部检索走本会话的 `web_fetch`／`web_search`。

## 四、console_kit.mjs 用法（v1.1 现行）

```
node 规划/01-架构与规格/_工具/console_kit.mjs gate              # 五闸全跑（含 Edge 渲染 12 页 + 版本链）
node 规划/01-架构与规格/_工具/console_kit.mjs gate --no-dom     # 无 Edge 时（仍跑版本链闸）
node 规划/01-架构与规格/_工具/console_kit.mjs versions          # 单跑七台版本链审计
node 规划/01-架构与规格/_工具/console_kit.mjs bump V3.6.5 --dry # 先看替换点
node 规划/01-架构与规格/_工具/console_kit.mjs bump V3.6.5       # 定点替换（protectHistory 保护历史）
node 规划/01-架构与规格/_工具/console_kit.mjs find-obj <file> "const D = "
node 规划/01-架构与规格/_工具/console_kit.mjs sync-inline <壳.html> <数据.json> GDATA
node 规划/01-架构与规格/_工具/console_kit.mjs scan [dir]        # 扫 6 类高危写法
```

**v1.1 相对 v1.0 的三处升级（都有触发原因）**

| 升级 | 原因（实测） | 结果 |
|---|---|---|
| vm.Script 闸由**手工 4 文件**改为**自动发现** `规划/分支草案/*/*-壳-*.html` | 原清单只写语法/概念/写作/古文四个，**漏掉词汇、习题方法、实验三台**——那三台的脚本语法错误即使存在也永远查不出来 | 10 文件 / 41 块全检 |
| 渲染闸由 5 页扩到 **12 页**（含全部 7 个壳） | 原来只渲主台 3 个 hash + 总控壳 + 入口，子台壳改动等于没验 | 12 页 0 异常 |
| 新增第 ⑤ 闸 `versions`：七台「`子台数据/*.json` 的 `version`」vs「壳 `#chipData` 文字」 | 实测 grammar/method/experiment/writing/guwen 的 chipData 与数据件一致，但**词汇壳根本没有 chipVer/chipData**（只有一句「v0.3 · 第一批已填」）、概念壳缺 chipData、写作/古文壳 chipVer 无 id、习题方法台 title 里仍写 `method.json V0.5.0`（实际 V0.6.0） | 七台全部补齐，`versions` 全 ✓ |

**当前基线（2026-11-22 21:32 · V3.6.7）**：`gate` → ①vm.Script 10 文件 41 块 0 错 ②体检器 220 pass / 0 fail ③theme_lint 0 违规 ④渲染 **16 页** 0 异常（新增主台 #ledger / #pending / #packs / #copy）⑤版本链七台一致 → 退出码 0。 `scan` → 6 处空 catch（已知的 file:// 回落设计，非新缺陷，登记在此不擅自改壳）。

## 五、改码五条纪律（从上面五类根因反推，写入常驻）

1. **定界用配平，不用 indexOf**：任何 JSON/对象切片先 `matchBrace`，禁止 `indexOf('};')`。
2. **改版本先保护历史**：只动清单顶层 `version` 与版本 chip，`Vx→Vy` 片段一律排除。
3. **数据件与内联快照成对写**：改子台数据必同步壳内联，反之亦然；file:// 是主用场景。
4. **HTML 不进 esc()**：单元格要输出链接/加粗，先拼再出 `<td>`。
5. **交付前跑 gate 全闸**，不许只跑 vm.Script 就报完成；gate 退出码 0 才算过。
6. **改壳内联变量名先查全部消费方**：本轮把 `GDATA` 改名 `__GDATA_INLINE` 后，`build_index.mjs` 的 `byVar(gs,'GDATA')` 返回 `null` → `TypeError: Cannot read properties of null (reading 'data')` 直接噎死整个索引构建。消费方未同步＝构建链断。
7. **临时目录必须显式给绝对路径**：受限运行环境里 `process.env` 可能为空，`os.tmpdir()` 会返回 `"undefined\temp"` 这种**相对路径**，Edge 与子进程直接拒开（详见 §七）。
8. **`fs.writeFileSync` 后必须重新 read 复验**：本日两次出现「写盘调用成功但内容没落」（函数没插进去、hook 没落），页面静默无报错，只能靠探针 `document.title` 抓出 `renderXxx is not defined`。

## 六、边界

| 在内 | 在外 | 暂挂 |
|---|---|---|
| 维护 console_kit 与其五条纪律；记录 ZCode 经验并可复跑 | 改只读 SKILL 包／派单／内容验收／写学科正文／改外包回执 | 把 6 处空 catch 改成显式数据源标记（需改 6 个壳，待与下一轮改动合并） |


## 七、Edge「无法读取和写入其数据目录」的根因与修法（2026-11-22 21:25 定位）

**现象**：Edge 报「无法读取和写入其数据目录。undefined\temp\edge_xxx 目录……同时无法创建数据目录」，此前所有 dump-dom / screenshot 调用全线失败，run_code 也跟着超时。

**根因（实测，不是磁盘也不是权限）**：本会话 run_code 的进程环境里 **Object.keys(process.env).length === 0**，于是 Node 的 os.tmpdir() 在 TEMP/TMP 未定义时返回字面量字符串 **"undefined\temp"** —— 一个**相对路径**。此前所有 Edge 调用都用 path.join(os.tmpdir(), "edge_"+随机) 作 --user-data-dir，Edge 收到 undefined\temp\edge_xxx 自然拒绝创建 profile。

**修法（已落两处工具：产出物/台/_体检/audit_console.mjs 与 规划/01-架构与规格/_工具/console_kit.mjs）**：

    const EDGE_PROF = "E:/高中系统工程/.cache-edge/prof";   // 固定绝对路径，不依赖 TEMP
    try { fs.mkdirSync(EDGE_PROF, { recursive: true }); } catch (e) {}
    // spawn 参数里补 --user-data-dir=EDGE_PROF

- profile 落 **工程根的 .cache-edge/**，**不落 产出物/台/**：放内容树里会被 build_index 与巡检脚本当资产扫描（一份 profile 实测 355 文件 / 24.9MB），污染索引与备份。
- 修后单页 dump-dom 约 **1.6–2.1 秒**；此前的「挂死 + run_code 超时」就是 Edge 在坏 profile 上反复重试。

**通用教训**：**受限运行环境里任何「取临时目录」的写法都不安全**。要临时目录就显式给工程内绝对路径；os.tmpdir() / os.homedir() / process.env.TEMP 一律不可依赖。

## 八、「把 AI 工作台 / 知识库接进来」为什么不内嵌，改成什么（2026-11-22 用户 m03657 提出）

用户提出两条替代路线：①不强求 Edge，达使用效果即可；②可嵌入某个 AI 模型的工作台或知识库。**核实结论（信源：2026-11-22 实拉响应头）**：

| 站点 | HTTP | X-Frame-Options | Content-Security-Policy | 能否 iframe 内嵌 |
|---|---|---|---|---|
| chat.deepseek.com | 200 | 无 | frame-ancestors 为 none | **不能**（明确禁止被任何页面框住） |
| www.doubao.com/chat | 200 | 无 | 无 frame 限制字段 | 技术上可框，但登录态/Cookie 在 iframe 里易被三方策略拦，不稳定 |
| kimi.moonshot.cn | 302 | — | — | 需登录跳转，不能直嵌 |

→ **不内嵌**：主流 AI 工作台主动拒绝被嵌，硬嵌只会得到白屏，登录态也不可靠。**改为「引用 + 新标签」范式**，已在主台落地「引用工具」视图（learn 模式可见）：

| 能力 | 实现 | 边界 |
|---|---|---|
| 概念卡 → Markdown 引用包 | copyMD(keys)：输出标题、编号、教材定位、定义句、高考考法与易错、教材位置与边界、英文术语 | 只读本机数据，**不发起任何网络请求** |
| 取卡方式 | 关键词取卡（命中概念名/板块/编号/定义句，上限 60 条）或留空导出「已收藏」 | 不复制数据、不写库 |
| 交付方式 | 一键复制到剪贴板（失败则落文本框供手选）／下载 .md | 剪贴板需安全上下文，file:// 下可能被拦 → 已有兜底文本框 |
| 工作台直达 | DeepSeek／豆包／Kimi／通义 四个新标签链接 | 只跳转，不传数据、不共享登录态 |

**结论**：知识库 / AI 工作台的「接入」在本工程的正解是**单向下行导出**（控制台 → Markdown → 粘进任意 AI 或知识库），而不是把外部站点嵌进来。这条同时满足用户的「零/极低成本」与「不把数据发给不必要的一方」。

## 九、逐件转正分类与保留/删除算法（v1-DECISION，2026-11-24 立）

适用：待审包 248 文件逐件转正判定，可复用于后续任何批次。核心原则＝**先分类、再拆分、后处置；任何删除必须过 T2 消费方核查 + 可回滚备份**。

### 9.1 前置硬门
1. **全链备份**：控制台全链 21 件（3 HTML + 清单 + 数据件 + 4 实时 js + 7 子台数据 JSON）备份到 `产出物/台/_备份-V2.4.3/全链快照-<日期>promotion/`；源包整目录另备份到 `信息库存/_备份-待审包原始-<日期>promotion/`。无备份不判删。
2. **信源核定**：每个拟转正的数据行必须能回溯到本机源文件（CSV/MD/教材 PDF），外部资料只核对不来源。
3. **逐件指纹**：每文件算 md5/行数列数，精确重复件成对标记；列数异常行登记到体检件，不静默跳过。

### 9.2 分类（cls，先判类再判处置）
| 类 | 判据 | 处置 |
|---|---|---|
| DATA_PROMOTE | 结构化表格（CSV）且内容可成为子台数据件 | 评估数据层转正：无重复、无待裁、列定义完整 → 追加进对应子台 data.<槽>，加 src/note/version |
| DOC_KEEP | 说明/指南/记录/勘误/验收报告 | 原件保留，作追溯与判据依据，不入数据正表 |
| HOLD_KEEP | 含待裁/勿用/缺口/未定档结论 | 只登记位置与状态，不转正、不臆断 |
| KEEP | 其余原件（图片、过程稿、无结构文本） | 保留原样 |
| SUPERSEDED_KEEP | 旧版本被新版完整取代（如 v0.1→v0.2 内容全包含） | 留追溯、不入现行索引；仅当 T2 确认无构建链按路径读取且用户拍板才删 |
| DUP_KEEP | 与另一文件逐字节相同 | 留一删一待拍板；删除须同步所有索引/台账引用 |

### 9.3 单文件内 split 逐段规则（部分可留、部分可删）
1. 用自定义 `parseCSV`（处理 BOM、引号内逗号、转义双引号）拆行；列数异常行**单独登记**，不整文件判废。
2. 每行独立判定：`clean` 且无待裁/勿用 → 转正；含待裁/缺口/未定档 → 留原件但不入正表；空行/纯说明行 → 丢弃（仅内存，不删原文件）。
3. 与已转正数据行逐字段比对：已存在的行**跳过不重复追加**；新增行才写入数据件（如 V1 义项 558 行中旧表已有 118 行，只追加 440 行）。
4. 每行写入 `src`（源文件相对路径）与 `batchOf`/版本标记，保证可回溯。
5. 逐段处置写进体检件 `待审包-逐段拆分复盘-*.json`，逐项复盘不省略。

### 9.4 转正后处理（不可回避）
- **数据件**：新增/扩充 data.<槽>，version 三位递增；`acceptanceRegistry` 登记的 17 编号只做证据确认，不替代真正数据转正。
- **壳**：file:// 下走内联数据，必须把新 data 同步进壳内联快照；新增视图需同步 TABS/导航/渲染函数/跨台定位器映射。
- **清单与索引**：`控制台清单-实时.json` 更新 shellReview/note/generated；`build_index.mjs` 为新槽加条目类型并重跑；用 `console_kit.mjs bump Vx.y.z` 定点升版本（protectHistory 保护历史段）。
- **交叉防重**：转正前用 `待审包-交叉核验-*.json` 判定哪些候选其实已转正（按 pack/rel 拼真实路径、逐行多字段命中、命中率≥0.6 视为已转正），避免重复写入。

### 9.5 删除决策（T2 铁律）
判某文件过时/重复前必须 grep 现行构建链（排除备份）是否按路径读取它：被读取 → 不算过时，保留。无读取且属 SUPERSEDED/DUP → 候选删除，但仍需用户拍板；删除后同步更新 ledger/pendingPacks/主台内联索引中的路径引用，并在锚点记「删了什么/留了什么」。

### 9.6 更优算法小结（供后续批次复用）
`备份 → 指纹 → 分类(cls) → 消费方核查 → 交叉核验去重 → 逐行 split 判定 → 数据件+壳+清单+索引 四处同步 → bump → 五闸验证 → 留痕` 十步闭环；每步产物落 `产出物/台/_体检/`，可重跑可审计。
