---
name: p209-split-maintain
description: 维护 P-209 应试板块的 v2-split 多文件生成工程（v5.1 主柱 + v2split-exam-v1.17 六卷应试模块：数学 19 题 + 物理 15 题 + 化学 19 题 + 生物 22 题 + 英语 67 题 + 语文 22 题整卷，含六科四层判断逻辑卡草案、英语 27 组共享材料面板、语文 5 组阅读材料与断句多选及 v26 六科 164 题统一模型层）；修改数据读取、内容渲染、页面模板、浏览器交互、应试模块或报告后，重建并跑 67 项内部检查、应试模块 245 项验收与已知基线对比。
---

# P-209 拆分工程维护

## 适用场景

在 `prototype/v2-split/` 内修改生成器、排查构建差异、维护 v5.1 主柱或 `源码/应试/` 四模块，或执行交付验收时使用。原始 `prototype/v2/` 是历史冻结事实源，只读不改。

## 不可破坏的契约

- 只写 `v2-split/`；原始数据、示例、P-206 渲染器、v2 与既有 skills 均只读。
- `check-preview-v2.mjs`、`essence.mjs`、`curation.mjs`、`quality-review.mjs` 必须保持与 `../v2/` 逐字节一致。
- `index.html` 固定为 `16484294` 字节，SHA-256 固定为 `2243a7c75616f63881dd55b4133afa87a8bd6dda97c03f5414a637121ca52072`；`report.json` 的 `examPatch.version` 固定为 `v2split-exam-v1.17`，`paperCount=6`（`SX,WL,HX,SW,YY,YW`），数学主字段保持 19 题 / 150 分 / 73+77 / 19 方法卡；`physics` 摘要为 15 题 / 100 分 / 40+60 / 15 方法卡 / 16 项数据闸门；`chemistry` 摘要为 19 题 / 100 分 / 45+55 / 19 方法卡 / 14 题图依赖 / 19 张图 / 16 项数据闸门；`biology` 摘要为 22 题 / 100 分 / 36+64 / 22 方法卡 / 9 题图依赖 / 12 张图 / 18 项数据闸门；`english` 摘要为 67 题 / 150 分 / 110+40 / 67 题客观 / 2 作文 / 27 材料组 / 67 方法卡 / 19 项数据闸门；`chinese` 摘要为 22 题 / 150 分 / 30+120 / 10 客观（9 单选 + 1 断句多选）/ 12 主观 / 5 材料组 / 22 方法卡 / 18 项数据闸门。
- 五科题目模型卡统一读 v26 统一题目模型层：`隔离试跑/v26-统一题目模型层/data/unified-model-cards.json`，SHA `02fd548d…e557c`，schema `p209/exam-model-card-layer/v2`，version `v2.0-unified-164`，164 张 / 86 族（数学 19 / 物理 15 / 化学 19 / 生物 22 / 语文 22 / 英语 67），全部 `draft`；`判断.mjs` 的单层加载器一次校验 164 卡与 86 族双向回指，再按 `subjectCode` 切片。v22/v24 旧模型层目录已删除，构建链不得再引用。
- 数学 `judgment` 摘要固定为 19 真题卡 + 4 题型卡 + 10 复合卡（10 题挂复合、9 题单点）+ 19 统一模型卡、`reviewStatus='draft'`、v19 v2.1.4 数据哈希 `8180b2c8…daa3`、`modelLayerCount=164`、`modelFamilyCount=86`；物理 `physicsJudgment` 摘要固定为 15 真题卡 + 4 题型卡 + 7 复合卡（7 题挂复合、8 题单点）+ 15 统一模型卡、`schema='p209-physics-judgment-cards/v1'`、`version='v1.0.2'`、`reviewStatus='draft'`、物理判断卡哈希 `88f81e18…a537`；化学 `chemistryJudgment` 摘要固定为 19 真题卡 + 5 题型卡 + 8 复合卡（8 题挂复合、11 题单点）+ 19 统一模型卡、`schema='p209/exam-judgment-library/v2.1'`、`version='v2.1.4'`、`reviewStatus='draft'`、v19 判断库哈希 `8180b2c8…daa3`；生物 `biologyJudgment` 摘要固定为 22 真题卡 + 3 题型卡 + 7 复合卡（7 题挂复合、15 题单点）+ 22 统一模型卡、`schema='p209/exam-judgment-library/v2.1'`、`version='v2.1.4'`、`reviewStatus='draft'`、v19 判断库哈希 `8180b2c8…daa3`；英语 `englishJudgment` 摘要固定为 67 真题卡 + 7 题型卡 + 6 复合卡（39 题挂复合、28 题单点）+ 67 统一模型卡、`schema='p209/exam-judgment-library/v2.1'`、`version='v2.1.4'`、`reviewStatus='draft'`、v19 判断库哈希 `8180b2c8…daa3`；语文 `chineseJudgment` 摘要固定为 22 真题卡 + 7 题型卡 + 2 复合卡（2 题挂复合、20 题单点）+ 22 统一模型卡、`schema='p209/exam-judgment-library/v2.1'`、`version='v2.1.4'`、`reviewStatus='draft'`、v19 判断库哈希 `8180b2c8…daa3`。
- 四层判断逻辑卡随默认构建启用（`P209_JUDGMENT_OFF=1` 可关闭，关闭态 `15590651` B / `2d99fb58cc13856eb7bb5b94d9f20110e299e38015e56c3d9b6b0415d526136e`）；只读取 v19 v2.1.4 判断库、物理 15 题判断卡、v26 统一题目模型层，不修改数据源；结果页默认折叠、作答页不渲染，卡片显著标注「规则草案 · 未审定」，按题目模型 / 真题判断 / 题型判断 / 复合判断四段呈现。
- D4 正式样板（首个且仅化学 HB-016）：`源码/应试/schemas/` 正式契约 `question-sample-v2.schema.json` / `exam-model-v1.schema.json`，兼容层 `v1-compat.mjs`；`hb-016-2024-chem/` 含 `sample.html`（75 分钟限时模考 + 24 小时回炉复测 R2_RELEARN）、v2 样例与 v39/v40 模型、325 张原图和 `manifest.json`（SHA `f5d143b5…86a1`）；`数据.mjs` 的 `loadHb016Sample()` 做 21 项校验，`界面.mjs` 在应试卡输出 `data-hb016-open="1"` 入口；未铺开到其他科或其他卷。
- 应试卡倒计时静态回退为基准日 `2026-12-30` 的 26 天，页面加载时由 `updateExamCountdown()` 按用户本机当天日期实时刷新为 `距 2027-01-25 · N 天`（总览与今日两处同步），不再停留在基准日。
- 物理第二卷数据来自 `隔离试跑/v23-物理15题整卷/data/physics-exam-pack.json`（SHA `688aeca7…42e8`），12 项包内数据闸门 + 4 项 v32 物理方法卡闸门（共 16 项）含 15 题/100 分/10+5/模式/答案/4500 秒/11 题 12 图 dataURI SHA 重建/17 条自评细则/sourceAudit/方法卡 schema/15 卡齐全/结构/哈希；11 题 12 张官方原卷图以 JPEG dataURI 内嵌，题干不再含 `（见图：…）` 图注括号，图注文字收进折叠 `<details class="p2ex-fignote">`；`sourceAudit.modelsPath` 指 v26 统一模型层；15 张物理方法卡来自 `隔离试跑/v32-物理方法卡补齐/data/物理15题方法卡-v1.json`（SHA `e13f3afb…6de`，schema `p209/method-card/v0.2`，15 张 draft，与 15 题一一对应）。
- 化学第三卷数据来自 `隔离试跑/v25-化学19题整卷/data/chemistry-exam-pack.json`（SHA `430d28c3…de53e`），16 项数据闸门含 19 题/100 分/15+4/模式/题号序列/答案齐备/4500 秒/23 条自评细则/19 方法卡/14 题图依赖/19 张图内嵌/文本清洗(无「见图」注记与表格压扁)/源哈希 5 锁/sourceAudit；14 题 19 张官方原卷图以 JPEG dataURI 内嵌并逐图带 `label`，渲染为 `<figure class="p2ex-figure">` + `<div class="p2ex-figcap">图名 · 官方原卷图</div>`；Q4/Q13 表格题以整张表格图作 figure、选项为纯字母；Q17 题干收束为「结构简式如图。」；物理/化学的 `<details class="p2ex-fignote">` 折叠辅助图注保持兼容；`sourceAudit.modelsPath` 指 v26 统一模型层。
- 生物第四卷数据来自 `隔离试跑/v27-生物22题整卷/data/biology-exam-pack.json`（SHA `b201d32d…f3b3d`），18 项数据闸门含 22 题/100 分/18+4/模式/题号序列/答案齐备/4500 秒/22 条自评细则/22 方法卡/9 题图依赖/12 张图内嵌/文本清洗/表格图/sourceAudit/图清单哈希；9 题 12 张原卷图以 JPEG dataURI 内嵌，`sourceAudit.modelsPath` 指 v26 统一模型层。
- 英语第五卷数据来自 `隔离试跑/v28-英语67题整卷/data/english-exam-pack.json`（SHA `6f86abe5…488b2`），19 项数据闸门含 67 题/150 分/65+2/55 单选+10 语法填空+2 作文自评/题号序列/答案齐备/7200 秒/分节分值/选项齐备/填空多解/8 条作文细则/27 材料组与首题展开标记/20 段听力原文/67 方法卡/无外链/源哈希 5 锁；65 道客观题各挂 1 个共享材料面板（`<details class="p2ex-passage">`），听力原文默认展开并标「无音频·听后复盘」，阅读 4 组、七选五、完形、语法仅组内首题展开、其余折叠；作文 66/67 只自评。
- 语文第六卷数据来自 `隔离试跑/v29-语文22题整卷/data/chinese-exam-pack.json`（SHA `4b9d1ea3…e209`），18 项数据闸门含 22 题/150 分/10+12/9 单选+1 断句多选+11 简答+1 作文/题号序列/答案齐备/9000 秒/六节分值/选项齐备/断句 BEH 语义/43 条自评细则/5 材料组与首题展开标记/22 方法卡/无外链/源哈希 5 锁；21 道非作文题各挂 1 个共享材料面板（5 组首题展开、16 折叠，作文不挂材料）；Q10 以 A—H 复选框作答，判分模式 `multi-exact`（集合全对才得 3 分，无部分分），Q22 作文 60 分只自评。
- 物理/化学/生物三卷合计内嵌 43 张原卷 JPEG（物理 12 + 化学 19 + 生物 12）；数学、英语与语文无原卷图，英语以 27 组共享文本材料承载 65 道客观题，语文以 5 组阅读材料承载 21 道非作文题。
- `../v2/index.html` 保留旧冻结基线 SHA-256 `4ebb62bf85dbea36c49f950fafa64f9c49d5e2431dd051c9e39e8f9d367e9cb5`；合入应试模块后不再与正式 `index.html` 逐字节相等，这是预期分叉。
- 只能使用 Node 内置模块与 `vendor/temml.cjs`；产物保持离线单文件，运行态无外链、无 `fetch`/`XMLHttpRequest`、无公式库。
- 不改题号、日期、数据口径、旧主柱 DOM 钩子、ARIA、键盘操作和既有 localStorage 键；数学固定 `p209-v2split-exam-v1`（root `p2-exam-root`，卷号 `SX`），物理固定 `p209-v2split-exam-v1-WL`（root `p2-exam-root-WL`，卷号 `WL`），化学固定 `p209-v2split-exam-v1-HX`（root `p2-exam-root-HX`，卷号 `HX`），生物固定 `p209-v2split-exam-v1-SW`（root `p2-exam-root-SW`，卷号 `SW`），英语固定 `p209-v2split-exam-v1-YY`（root `p2-exam-root-YY`，卷号 `YY`），语文固定 `p209-v2split-exam-v1-YW`（root `p2-exam-root-YW`，卷号 `YW`），默认活动卷为数学。
- 旧 `回执/P-209/补丁包-v2split/` 与 v22/v24 旧模型层目录已删除；当前唯一实现、验收入口与维护对象为本目录。

## 模块导航

| 要改什么 | 入口 |
| --- | --- |
| 路径与只读源加载、编校、板块索引 | `源码/路径.mjs`、`源码/数据/读取.mjs` |
| 覆盖率、质量统计、缺失计数 | `源码/数据/统计.mjs` |
| 九面、考法、知识坐标、口述稿、计划、覆盖条 | `源码/内容/` |
| 页面 CSS | `源码/样式/页面.mjs` |
| 嵌入 HTML 的浏览器端行为 | `源码/浏览器/`，组装顺序见 `组合.mjs` |
| HTML 骨架、五区、弹层 | `源码/模板/` |
| report、审校 JSON、内部 67 项检查、写盘 | `源码/报告/` |
| 应试模块 M1—M4（六卷） | `源码/应试/{数据,判分,存储,界面}.mjs` |
| 判断逻辑卡（数学 19 + 物理 15 + 化学 19 + 生物 22 + 英语 67 + 语文 22 四层，规则草案） | `源码/应试/判断.mjs`，只读 v19 v2.1.4 判断库、物理 15 题判断卡 v1.0.2、v26 统一题目模型层 |
| 物理 15 题方法卡（v32 正式源，15 张 draft） | `源码/应试/数据.mjs`（`loadPhysicsPack()` 读 v32 并做 4 项方法卡闸门），结果页 `methodCardHtml()` 渲染 |
| 官方应试验收 | 根 `验收-应试模块.mjs`（245 断言，含 Edge 无头六卷运行态、实时倒计时、原卷图、英语材料面板、语文断句与判断卡展开，26 张截图） |
| 调用顺序 | `源码/编排.mjs` 与根 `build-preview-v2.mjs` |

原行号到新模块的完整对应见工程根 `拆分映射表.md`。

## 一键验收

在任意工作目录执行：

```bash
node "prototype/v2-split/skill/p209-split-maintain/scripts/重建并校验.mjs"
```

脚本依次运行 v26 统一题目模型层校验（29/29，含 v22/v24 旧目录已删除断言）、构建（67 项内部检查全绿）、字节/SHA 核对、`examPatch/judgment/physicsJudgment/chemistryJudgment/biologyJudgment/englishJudgment/chineseJudgment` 摘要与六卷运行态核对、关闭判断卡基线核对（67 项全绿 + `15590651` B / `2d99fb58…136e`）并恢复默认构建、`验收-应试模块.mjs`（245/245）、`check-preview-v2.mjs`（只允许 3 项已知存量失败：源统计 meta、编校修 P206-EXAM-0580、Edge selftest；否则报错）、四个冻结模块比对与原 v2 基线保留核对。成功末行必须是 `P209_SPLIT_GATE_OK bytes=16484294 sha256=2243a7c7…2072 checks=67 exam=245/245`。

详细修改流程见 `workflow.md`，高风险细节见 `pitfalls.md`。



