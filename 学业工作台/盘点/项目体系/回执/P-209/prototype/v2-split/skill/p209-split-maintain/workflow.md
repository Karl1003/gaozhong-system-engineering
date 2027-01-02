# 维护工作流

## 1. 定位事实源与改动层

1. 阅读工程根 `拆分映射表.md`，按原函数或页面职责找到模块，不在入口堆业务逻辑。
2. 阅读 `源码/编排.mjs`，确认数据在上下文中的来源与消费位置；应试模块由 `loadExamModule()` 动态装载并写入 `context.examPatch` / `context.examCardHtml`；`loadExamPacks()` 返回数学 19 题 + 物理 15 题 + 化学 19 题 + 生物 22 题 + 英语 67 题 + 语文 22 题六套整卷，六套都过才正常渲染；判断逻辑卡由 `loadJudgment()` 从 v19 v2.1.4 判断库取数学 19 张真题卡、4 张题型卡、10 张复合卡，由 `loadPhysicsJudgment()` 从物理 15 题判断卡取 15 真题卡、4 题型卡、7 复合卡，由 `loadChemistryJudgment()` / `loadBiologyJudgment()` / `loadEnglishJudgment()` / `loadChineseJudgment()` 从同一 v19 库取化学 19 张、生物 22 张、英语 67 张、语文 22 张真题卡与各自题型/复合卡，再从 v26 统一题目模型层按 `subjectCode` 切片取六科模型卡；摘要分别写入 `context.judgmentReport`、`context.physicsJudgmentReport`、`context.chemistryJudgmentReport`、`context.biologyJudgmentReport`、`context.englishJudgmentReport`、`context.chineseJudgmentReport`。
3. 数据事实只能来自既有只读 JSON、P-206 渲染器及原样支撑模块；不要在模板里复制数据清单。
4. 浏览器交互的源代码是返回字符串的构建模块。修改前先阅读 `源码/浏览器/组合.mjs`，理解共享 IIFE 闭包与拼接顺序；应试模块运行态由 `界面.mjs` 的 `examClientRuntime` 序列化注入，每套卷一个独立 runtime，外层 `window.__p209ExamPatch` 做活动卷门面。

## 2. 小步修改

- 数据读取/归一化：改 `源码/数据/读取.mjs`；统计派生改 `统计.mjs`。
- 考法、九面、知识坐标、口述稿：改 `源码/内容/`，通过参数显式注入依赖。
- CSS：改 `源码/样式/页面.mjs`，保留模板字符串首尾换行；应试 CSS 由 `renderExamStyles()` 返回，只并入 `cssPage` 在 `<head>` 注入一次，禁止在卡片里再插 `<style>`。
- HTML：改 `源码/模板/`。动态值继续通过上下文注入，不能新增重复常量副本；总览与今日的 `#p2-ov-exam-slot` / `#p2-today-exam-slot` 不能删除。
- 浏览器行为：只改对应领域文件。跨领域函数仍依赖同一闭包，不要重排组合顺序或改成独立脚本标签。
- 应试模块：
  - `数据.mjs` 负责 M1：`loadExamPack()` 读取 v8 数学 19 题与 v7 方法卡，`loadPhysicsPack()` 读 v23 物理 15 题整卷 + v32 物理 15 题方法卡（12 项包内闸门 + 4 项方法卡闸门共 16 项，含原图 dataURI SHA 重建与 15 张方法卡 SHA/结构/一一对应），`loadChemistryPack()` 读 v25 化学 19 题整卷（16 项闸门），`loadBiologyPack()` 读 v27 生物 22 题整卷（18 项闸门，9 题 12 张原图内嵌、图清单哈希），`loadEnglishPack()` 读 v28 英语 67 题整卷（19 项闸门，27 材料组、65 客观题挂材料、20 段听力原文、67 方法卡），`loadChinesePack()` 读 v29 语文 22 题整卷（18 项闸门，5 材料组、21 非作文题挂材料、Q10 断句 A—H multi-exact、43 自评细则、22 方法卡），`loadExamPacks()` 返回六卷；`loadHb016Sample(workspace)` 读 `源码/应试/schemas/hb-016-2024-chem/` 的正式样板并做 21 项校验（manifest/schema 身份、v2/v39/v40/sample.html 哈希、答案序列、闭环元数据、325 资产聚合哈希），摘要写入 `report.examPatch.report.hb016Sample`；都返回显式字段。
  - `判分.mjs` 负责 M2，`clientGradeSource()` 必须能序列化进运行态；`multi-exact` 为语文断句集合判分（字母归一化后集合完全一致才得分，无部分分），其余模式保持原契约。
  - `存储.mjs` 负责 M3，`review.answers` 持久化回炉草稿，`clientStorageSource()` 必须能序列化进运行态；
  - `界面.mjs` 负责 M4，构建期用 Temml 预渲染公式；六卷各用一个 root/存储键/runtime，物理 root 为 `p2-exam-root-WL`、存储键 `p209-v2split-exam-v1-WL`，化学 root 为 `p2-exam-root-HX`、存储键 `p209-v2split-exam-v1-HX`，生物 root 为 `p2-exam-root-SW`、存储键 `p209-v2split-exam-v1-SW`，英语 root 为 `p2-exam-root-YY`、存储键 `p209-v2split-exam-v1-YY`，语文 root 为 `p2-exam-root-YW`、存储键 `p209-v2split-exam-v1-YW`；运行态函数内只用浏览器可用语法，DOM 查询必须限定在 `ROOT_ID` / `PAPER_ID` 作用域；`figureHtml()` 内嵌原图并折叠图注，图项带 `label` 时在图片后输出 `<div class="p2ex-figcap">label · 官方原卷图</div>`，作答页和结果页都渲染；`passageHtml()` 按 `PACK.materialGroups` 渲染 `<details class="p2ex-passage" data-passage-group="...">`，听力原文默认展开并标「无音频·听后复盘」，非听力仅 `materialFirst` 展开、其余折叠，`materialGroups` 同时纳入公式预渲染扫描；语文 `multi-exact` 渲染 A—H 复选框并提示「从 A—H 中选出三处断句位置；多选、少选、错选均 0 分。」；判断逻辑卡也由运行态 `judgmentCardHtml()` 渲染，每套卷的 `PAPERS` 项内嵌自身 judgment，结果页默认折叠、作答页不渲染。
  - `判断.mjs` 负责只读加载 v19 v2.1.4 判断库（SHA 锁定 + schema/version 校验），筛数学 19 / 化学 19 / 生物 22 / 英语 67 / 语文 22 张真题卡与各自题型/复合卡；并只读加载物理 15 题判断卡（SHA `88f81e18…a537`，schema `p209-physics-judgment-cards/v1`，version `v1.0.2`）；题目模型卡只读 v26 统一题目模型层（SHA `02fd548d…e557c`，schema `p209/exam-model-card-layer/v2`，version `v2.0-unified-164`，164 卡 / 86 族），单层加载器一次校验全层与族双向回指，再按 `subjectCode` 取数学 19 / 物理 15 / 化学 19 / 生物 22 / 英语 67 / 语文 22 张；六科复用同一个 `loadSubjectJudgment()`；校验三句判据、logic 链、4 工具（1 正 3 错）、`typeCardId`/`compositeIds` 可解析、模型卡 `modelKey`/`logic`/族归属/题号唯一；默认启用，`P209_JUDGMENT_OFF=1` 可关闭。
  - 卡片倒计时由 `renderExamCard()` 输出 `[data-exam-countdown]` 静态回退，再由 `renderExamClient()` 注入的 `updateExamCountdown()` 在页面加载时按当天本机日期刷新总览与今日两处文本。
- 四层判断卡由运行态 `judgmentCardHtml()` 渲染：题目模型（三句 + 6 行链：信号/模型/工具/判据/边界/检查），①真题判断（三句 + 5 行链 + 四工具），②题型判断（三句 + 4 行链），③复合判断（组件/接口/三句/边界检查，单点题显式提示）；结果页默认折叠、作答页不渲染、每张标「规则草案 · 未审定」。
- 报告：改 `源码/报告/报告.mjs`；写盘与哈希归 `写出.mjs`；内部断言归 `内部检查.mjs`（当前 67 键）。

## 3. 每次修改后的回归

在 `v2-split/` 运行：

```bash
node build-preview-v2.mjs
node 验收-应试模块.mjs
node check-preview-v2.mjs
```

- 构建必须退出 0，内部 67 项 `checks` 全部为 `true`，产出固定 bytes/SHA（`16484294` B / `2243a7c7…2072`）；关闭判断卡构建也必须 67 项全绿并固定 `15590651` B / `2d99fb58…136e`。
- 应试验收必须 `P209_V2SPLIT_EXAM_PASS 245/245`，含 M1—M3 单测（数学 + 物理 + 化学 + 生物 + 英语 + 语文）、v26 统一模型层校验、三构建同哈希、逐模块拿掉仍通过、Edge 无头六卷闭环与 26 张截图（数学 01–09，物理 10–12，化学 13–15，生物 16–18，英语 19–22，语文 23 作答页、24 结果页、25 Q10 判断卡、26 回炉通过）。
- `check-preview-v2.mjs` 当前已知基线为 36 通过 / 3 失败（源统计 7896 vs 7934、P206-EXAM-0580 编校核源、Edge selftest），不属于应试模块引入；若出现其它失败必须查清，不能改 `content/` 或删除断言来掩盖。

## 4. 完整验收

运行一键脚本：

```bash
node skill/p209-split-maintain/scripts/重建并校验.mjs
```

再检查：

- `index.html`、`report.json` 均重新生成；`report.json.examPatch.version = v2split-exam-v1.17`、`paperCount=6`（`SX,WL,HX,SW,YY,YW`），`report.json.judgment` 为 `count=19,typeCount=4,compositeCount=10,linkedCompositeQuestions=10,modelCount=19,reviewStatus=draft`，`physicsJudgment` 为 `count=15,typeCount=4,compositeCount=7,linkedCompositeQuestions=7,modelCount=15`，`chemistryJudgment` 为 `count=19,typeCount=5,compositeCount=8,linkedCompositeQuestions=8,modelCount=19`，`biologyJudgment` 为 `count=22,typeCount=3,compositeCount=7,linkedCompositeQuestions=7,modelCount=22`，`englishJudgment` 为 `count=67,typeCount=7,compositeCount=6,linkedCompositeQuestions=39,modelCount=67`，`chineseJudgment` 为 `count=22,typeCount=7,compositeCount=2,linkedCompositeQuestions=2,modelCount=22`；六份摘要均带 `modelSource=…/v26-统一题目模型层/…`、`modelSchema=p209/exam-model-card-layer/v2`、`modelVersion=v2.0-unified-164`、`modelLayerCount=164`、`modelFamilyCount=86`。
- `验收证据/runtime-evidence.json` 与 26 张截图刷新，断言 245/245。
- 四层判断逻辑卡默认折叠、标注「规则草案 · 未审定」；`P209_JUDGMENT_OFF=1` 时六份报告均为 `enabled=false,count=0,modelCount=0` 且 67 项检查全绿。
- 四个原样支撑/校验模块与 `../v2/` 逐字节一致；`../v2/index.html` 仍是旧冻结哈希。
- 一键脚本对 `check-preview-v2.mjs` 只放行上述 3 项已知存量失败，出现新失败即退出非 0。
- 没有新增 npm、网络、外链、机器绝对路径或临时文件依赖。

## 5. 干净目录重建

1. 将交付 ZIP 解压到输入包原来的 `prototype/` 下，使目录为 `prototype/v2-split/`。
2. 保留输入包的 `工作台/content/`、P-201/P-206/P-208、P-209 只读数据与 skills；ZIP 本身不复制这些只读事实源。
3. 删除已存在的生成产物（`index.html`、`report.json`、`验收证据/` 下旧证据或在全新解压目录操作），运行一键脚本。
4. 对比重建前后 `index.html` 与 `report.json` 的哈希/字段；`index.html` 必须逐字节一致。
5. 将真实命令、退出码、bytes/SHA、245 项结果、已知 3 项失败与哈希审计写入 `验证日志.md`。

## 6. 扩展原则

新增模块应先回答“它负责哪一个主问题”。不要把无关职责塞入 `运行时.mjs` 或新建巨大 `utils`；不要保留旧实现副本、兼容空壳或未使用的 re-export。若确需改变冻结行为，应另开版本与验收任务，不能借维护名义改变本版字节契约。新产物统一交学业工作台接入，不修改旧工具箱；不部署、不打包、不覆盖安装。



