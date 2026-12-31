# 维护避坑清单

## 字节等价与合入口径

- 主柱模板字符串的初始换行、末尾换行、模块拼接顺序都进入最终 HTML；移动代码后若只差少量字节，先检查拼接处，不要改原校验。
- `源码/浏览器/组合.mjs` 的首个 `'\n'` 对应原 `const js = \`` 后的换行；各浏览器模块末尾换行对应原行边界。
- `源码/样式/页面.mjs` 和三个 HTML 模板同样是精确模板，不是可随意格式化的片段。
- 合入四卷应试模块、四层判断逻辑卡与 v26 统一题目模型层后正式 `index.html` = `15410656` B / `74a36ef8…4060`；关闭判断卡态 `15015321` B / `4e343bff…1a6`；`../v2/index.html` 仍为旧冻结 11617712 B / `4ebb62bf…9cb5`，两者不再逐字节相等。旧 `v2-split` 冻结契约文档的历史字节数不要拿来当当前 gate。

## 浏览器共享闭包与应试运行态

- `源码/浏览器/*.mjs` 是构建期分件，最终仍合成一个 IIFE。函数声明可跨分件调用，但 `var` 初始化与事件绑定保持原顺序。
- 不要把分件直接当独立浏览器 ES module 执行；它们故意共享闭包，以避免改变全局名、DOM 行为与最终字节。
- `LEVEL_QUIZ` 只在 `筛选.mjs` 的构建参数中序列化；不要复制第二份层级 rubric 数据。
- 应试运行态由 `examClientRuntime.toString()`、`grade.clientGradeSource()`、`storage.clientStorageSource()` 拼接注入；这三个函数内只能使用浏览器环境可用语法，不能引用 Node 全局或模块作用域变量。
- 四卷结构：数学 `SX`（storage `p209-v2split-exam-v1`、root `p2-exam-root`、120:00、下次 2027-01-02）、物理 `WL`（storage `p209-v2split-exam-v1-WL`、root `p2-exam-root-WL`、75:00、下次 2027-01-03）、化学 `HX`（storage `p209-v2split-exam-v1-HX`、root `p2-exam-root-HX`、75:00、下次按包内 `reviewNextDueAfterPass=2027-01-02`）、生物 `SW`（storage `p209-v2split-exam-v1-SW`、root `p2-exam-root-SW`、75:00）。`examClientRuntime` 以 `ROOT_ID/PAPER_ID/STORAGE_KEY` 参数化；任何 DOM 查询都必须限定在 `ROOT_ID` 内，禁止用全局 `document.getElementById('p2ex-timer')` 或未限定的 `#p2-exam-root`（物理/化学/生物会串到数学 root）。
- 运行态输入即保存：root 委托 `input`/`change`，答题写入 `state.answers`，回炉草稿写入 `state.review.answers`；结果页不再渲染 `[data-input-qid]`，关闭弹层时不能把答案清空。
- `renderExamCard` 每个座位仍是一个 `.p2-ovcard.p2-exam-card`，内含数学/物理/化学/生物四行 `.p2-exam-paper`，顺序 SX→WL→HX→SW；`[data-exam-open]` 第一个命中数学，数学卡状态用 `[data-exam-status="SX"]`，物理用 `[data-exam-status="WL"]`，化学用 `[data-exam-status="HX"]`，生物用 `[data-exam-status="SW"]`。测试不要把所有 `[data-exam-status]` 当数学。
- `loadExamModule()` 动态 import 四个模块；`P209_EXAM_ALLOW_DEGRADED=1` 时才允许降级构建（旧环境变量 `P209_PATCH_ALLOW_DEGRADED` 兼容）。正常构建必须 4 模块全在、60 项检查全绿；任一模块缺失时 `cardHtml` 都渲染降级占位（即使数据包已读入），但 `report` 仍保留已读入包的元数据。
- 四层判断逻辑卡 `判断.mjs` 只读 v19 v2.1 数据（SHA `75b7389d…57783`，schema `p209/exam-judgment-library/v2.1`）取数学 19 真题卡 + 4 题型卡 + 10 复合卡、化学 19 + 5 + 8、生物 22 + 3 + 14，读物理 15 题判断卡（SHA `15769ed8…19f2`，schema `p209-physics-judgment-cards/v1`，version `v1.0`）取物理 15 真题卡 + 4 题型卡 + 7 复合卡；题目模型卡只读 v26 统一题目模型层（SHA `2b254237…048b9`，schema `p209/exam-model-card-layer/v2`，version `v2.0-unified-164`，164 卡 / 86 族）再按 `subjectCode` 切片；v22/v24 旧模型层已删除，构建链不得再分读旧目录。`P209_JUDGMENT_OFF=1` 关闭时四套 `PAPERS` 内嵌 `judgment` 都是空对象、`count=0,modelCount=0`。默认启用，卡片必须默认折叠且摘要带「规则草案 · 未审定」；审查数据后若改 `reviewStatus`，同步 UI 的 `data-judgment-status` 与内部检查。
- 倒计时必须按天刷新：静态 HTML 保留基准日 26 天回退文本以维持离线确定性，但浏览器加载后 `updateExamCountdown()` 会把总览与今日两处 `[data-exam-countdown]` 改成按当天算的 `距 2027-01-25 · N 天`；验收不能写死 26 天，应比较运行态文本与测试机当日计算值。
- 物理原卷图：`figureHtml()` 在题干和解析中渲染 `<figure class="p2ex-figure" data-figure-qid="…">`，图依赖题共 11 题 12 图；Q11 是 1 个 figure 含 2 张原图，不要按「每题单图」断言。题干不再含 `（见图：…）`，图注文字收进折叠 `details.p2ex-fignote`。注意数学讲义正文本来就有 `（见图：…）`，不要用「整页 HTML 不含 `（见图：`」做检查。
- 化学原卷图：`figureHtml()` 对带 `label` 的图项在图片后输出 `<div class="p2ex-figcap">label · 官方原卷图</div>`；化学 14 题 19 图（Q7 2 图、Q12 2 图、Q17 3 图、Q19 2 图，其余单图），作答页与结果页均为 14 `.p2ex-figure` / 19 `.p2ex-figure-img` / 19 `.p2ex-figcap`。Q4/Q13 表格题以整张表格图作为 figure、选项为纯字母（`A. A`…`D. D`），题干不含「见图」；Q17 题干为「结构简式如图。」；全卷题干/选项不得含 `（见图` 或 Markdown 表格压扁的 `|`。`p2ex-fignote` 折叠注记只对 `figure.notes` 非空时输出（物理与化学 Q17/Q19 使用）。
- 生物原卷图：9 题 12 图，表格题 Q7/Q15/Q17 整表以 figure 承载、选项纯字母；整页 `data:image/jpeg;base64,` 总数为物理 12 + 化学 19 + 生物 12 = 43，不要只用 31 做总量断言。
- CSS 由 `renderExamStyles()` 并入 `cssPage` 放进 `<head>` 一次；卡片渲染函数不得再输出 `<style id="p2ex-style">`。

## 路径与报告口径

- 从 `v2-split/` 到 `学业工作台/` 的相对深度必须保持 `../../../../../..`。移动目录会同时破坏数据加载、一键脚本和沙箱验收。
- `report.json` 中 `file` 与 `examMethods.qualityReview.file` 仍指向 `回执/P-209/prototype/v2/...`，这是 v5.1 冻结报告口径，不是漏改路径；实际产物写在本目录。`examPatch` 是新增字段，版本 `v2split-exam-v1.11`、`paperCount=4`、含 `papers[]` 与 `physics` / `chemistry` / `biology` 摘要；`judgment`、`physicsJudgment`、`chemistryJudgment`、`biologyJudgment` 四份判断摘要均含 `modelCount/modelSource/modelSourceSha256/modelSchema/modelVersion/modelLayerCount/modelFamilyCount`。
- 模型层只剩 v26 `隔离试跑/v26-统一题目模型层/data/unified-model-cards.json`（`2b254237…48b9`），v22/v24 目录已删除；`sources` 仅留历史哈希留档。物理/化学/生物整卷的 `sourceAudit.modelsPath/modelsSha256` 与正式 `数据.mjs` 的 `EXPECTED_*_AUDIT.modelsSha256` 全部锁 v26。
- 包哈希：物理 v23 `688aeca7ba7135311c946a0c5e69d5172b25a929527ca074c52f12c98e3342e8`；化学 v25 `430d28c38463a12ad37fa278333971051d774dde8dbf2de2bbdd652e1f7de53e`；生物 v27 `b201d32d81cf244542e821cfc10b28d921687c68d2379964c1d9a36640f93b3d`。`数据.mjs` 的 `EXPECTED_PHYSICS_SHA256` / `EXPECTED_CHEMISTRY_SHA256` / `EXPECTED_BIOLOGY_SHA256` 与内部检查/验收都锁死它们，改包必须同步重跑对应 verify、更新常量并重跑正式门禁。化学/生物源审计同时锁定各自 v12/v11 题库、v9/v10 方法卡、v19 判断库、v26 模型层与官方 PDF。
- `BASE_DATE='2026-12-30'`、考试日、旧主柱版本号与 825/36 等口径均不可借重构更新；物理/化学/生物 baseDate `2026-12-31` 只来自 v23/v25/v27 数据包本身。

## 冻结文件与校验

- 不改 `../v2/`，也不改本目录四个原样模块。即使发现断言看似不便，也只能修生成源码。
- 旧 `check-preview-v2.mjs` 当前有 3 项已知存量失败（源统计 7896 vs 7934、P206-EXAM-0580 编校核源、Edge selftest）；它们不属于应试模块，不要改 `content/` 或用假数据凑绿。若出现其它失败或数量变化，按回归处理。
- `验收-应试模块.mjs` 使用 `回执/P-209/隔离试跑/验收沙箱`（已由该目录 `.gitignore` 忽略、与正式目录同深度）做重建/拿掉检验；验收期间只读正式目录并写 `验收证据/`，不修改正式 `index.html`。
- Windows 下 `fs.cpSync(..., {recursive:true})` 在本机曾触发 Node 访问冲突崩溃；验收脚本使用自写 `copyTree()` 递归复制，不要换回复制 API。
- 本包没有 `check-p209-prototype.mjs`；它由主仓合入方运行。
- Windows PowerShell 5.1 可能把无 BOM 的 UTF-8 脚本中的中文路径读成乱码；直接使用 `.mjs` 脚本。

## 工程卫生

- 只用 `node:*` 内置模块与 `vendor/temml.cjs`。不要加入 npm 安装、网络请求、CDN、外链字体或绝对路径。
- 不保留迁移脚本、临时候补、旧版副本和未使用导出。`源码/编排.mjs` 是显式数据流，不是全局可变单例。
- 代码尽量少写注释；不靠注释解释临时补丁，发现补丁式逻辑直接改源码结构。
