# P-206 E04 考法六字段前端分块渲染原型 + E05 大段文字回归（草案）

- 日期：2026-12-29｜执行：P-200 子智能体（续跑 P-206 首棒后续）｜只写本目录
- 输入（只读）：`../P206首棒-100卡试点/{schema.v0.1.json,pilot-100.draft.json,sampling-rule.md,findings.md}`；界面规范只读参考 `应用/styles/README.md`、`应用/styles/bases.css`、`应用/docs/信息显示与排版规范.md`、`应用/docs/卡片规范.md`、`回执/P-103/{templates-v0.1,layout-criteria-v0.1}.md`
- 结论：离线静态原型 + 只读校验通过；未接入应用、未改任何源数据。

## 1. 交付物（本目录）

| 文件 | 作用 |
| --- | --- |
| `render-exam-method.js` | 独立前端模块（浏览器挂 `window.ExamMethodRenderer`；Node 可 `import` 具名导出 `renderExamMethod` / `renderExamMethodList` / `escapeHtml` / `LABELS` / `FIELD_ORDER` / `MISSING_REASON_FIELD` / `BLOCK_TEXT_THRESHOLD`）；输入一条 P-206 记录，返回六字段分块 HTML 字符串 |
| `exam-method.css` | 独立样式；消费现有令牌并提供内置回退（注明来源 `bases.css`）；六字段网格、缺失占位、模板流、385/860px 响应式 |
| `demo.html` | 静态预览（无脚本、无外链、双击即开）；内联 7 条由 `pilot-100.draft.json` 现渲染的卡（六科各 1 + 1 条 stepsMissing 边界，其中英语样例自带示例缺失） |
| `check-e04-e05.mjs` | 只读校验：六字段标签、空字段 reason、reviewStatus=待核、demo 数据源与 cardId、E05 无超阈值单段、同心圆角公式、无外链；输出 PASS 计数，exit 0 |
| `findings.md` | 本文件 |

## 2. 六字段分块结构

每张卡输出 `<article class="em-card em-scope" data-module="exam-method" data-card-id data-pilot-id data-subject data-board-id data-review-status data-field-order>`：

1. **卡头 `.em-head`**：学科徽标、板块徽标、`reviewStatus` 胶囊（`待核` 原样可见，`data-review-status`）、卡名 `.em-title`（16px/700）、元信息 `卡 WL-… · 记录 P206-EXAM-… · v0.1 只读草案`。
2. **六字段网格 `.em-grid`**（固定顺序 `angles → steps → template → pitfalls → motherQuestions → examples`，每块一个 `<section class="em-block" data-field="…">`）：
   - `考察角度 angles`：`<ul class="em-list em-list--angles">`，每条 `<li class="em-item em-item--angle">` 左侧 3px 强调线；
   - `解题步骤 steps`：`<ol class="em-list em-list--steps">`，CSS 计数器显示序号（数据不写序号），每条 `.em-item--step`；
   - `模板 template`：`<ol class="em-flow">`，`parts` 逐段 `.em-flow-step`，段间 `→` 由 CSS `::after` 生成，不把 `template.text` 作为整段长文铺出；
   - `易错 pitfalls`：`<ul class="em-list em-list--pitfalls">` 逐条列；
   - `母题 motherQuestions`：`<ul class="em-list em-list--mother">`，左侧 double 强调线区分题型；
   - `示例 examples`：`<ul class="em-list em-list--examples">` 逐条列。
   - 每块头 `h3.em-label` 为字段中文标签（考察角度 / 解题步骤 / 模板 / 易错 / 母题 / 示例）+ 计数 `.em-count`（如 `2 条`/`3 步`/`3 段`），空字段不显示计数。
3. **卡脚 `.em-foot`**：`<details class="em-source">` 折叠「来源与原文只读说明」：`source.file/anchor/disp/src_type/src_name/note`（均来自 pilot 字段，空 note 不显示）；注明 `original.gsrc.gaokao` 只读保留、本渲染不改写不补写、不以整块长文展示。

> 只渲染 `pilot-100.draft.json` 已有字段：`fields.*`、`source.*`、`cardId/name/subject/boardId/id/reviewStatus`；不新增文案式内容（界面标签与占位提示除外），不把 `slice.evidence` 铺到正文（保留在数据中供溯源）。

## 3. 空字段策略（不显示空白、不补写）

- 字段为空（数组长度 0；`template` 为 `null` 或 `parts` 为空）→ 渲染 `.em-missing` 占位：
  `<div class="em-missing" data-missing="1" data-missing-field="…" data-missing-source="…"><span class="em-missing-tag">缺口占位[ · 说明]</span><span class="em-missing-reason">…</span></div>`。
- 取值严格按 schema：`steps → stepsMissingReason`、`pitfalls → pitfallsMissingReason`、`motherQuestions → motherQuestionsMissingReason`、`examples → examplesMissingReason`；`template` 无独立 reason，按 schema 口径随 `stepsMissingReason` 占位（标签加 `随解题步骤缺失`）。
- `angles` 按 schema 恒 ≥1，若异常为空仍输出占位文案 `字段为空（schema 未记录 anglesMissingReason，不得补写）`，不留空白。
- 若 reason 自身缺失（不应发生）：输出 `字段为空（schema 未记录 <Key>，不得补写）`，并在 `data-missing-source` 标键名。
- pilot-100 触发情况：`steps` 5 条、`template` 随 steps 5 条、`examples` 22 条（`pitfalls` 0、`motherQuestions` 0）。演示选中 0014（stepsMissing + template null + examplesMissing）与 0084（英语 examplesMissing）。`pitfalls`/`motherQuestions` 缺失分支在 `check-e04-e05.mjs` 用内存拷贝 + pilot 已有 reason 文本做了单测（不改 pilot、不写盘）。

## 4. 字号与圆角计算说明

**字号（对 `应用/docs/信息显示与排版规范.md` 三）**：正文 `15px / 1.72`（规范 15px、行高 1.72–1.8）；字段标签 `13.5px / 1.65 / 700`（次级说明 13–13.5px）；卡标题 `16px / 1.4 / 700`（卡片标题 15–16px）；元信息/计数/来源 `12px / 1.5–1.6`（最小 12px，不用 10px 细字）；模板段 `14px / 1.65`；卡片内边距 `17px`（规范 16–18px）。全部无 <12px 文本。

**圆角（硬规则：内圆角 = 外圆角 − 边距，边距含 border + padding）**：
- 外层 `.em-card`：`--em-r-outer: 28px`，边框 `1px` + 内边距 `--em-card-pad: 17px` → 边距 18px → 内层 `.em-block` 圆角 = `max(0px, calc(28px − 1px − 17px))` = **10px**。
- 内层条目 `.em-item`（位于 `.em-block` 内）：距 `.em-block` 外缘 = 边框 `1px` + 内边距 `12px` = 13px → 圆角 = `max(0px, calc(10px − 1px − 12px))` = **0px**（按公式归零，不目测凑数）。
- 窄屏 `≤480px` 时 `.em-block` 的 `--em-block-pad` 改 10px 并同步重算（10 − 1 − 10 < 0 → 0）；外卡 padding 不变，内层 10px 不变。
- 胶囊/小徽标使用 `border-radius: 999px`（独立 pill，不参与同心嵌套）。
- 宿主接入：冷光 `--r:2px`、苏维埃波 `--r:0px` 时，只需 `--em-r-outer: var(--r, 2px)`，整链按同一公式归 0（`.em-missing`/`.em-flow-step` 也随 `--em-r-item` 归 0），不会产生视觉嵌套冲突。样式只定义 `--em-*` 局部变量，不定义 `--r/--bw/--font-body`。

**令牌回退**：`.em-scope` 内 `--em-bg: var(--bg, #f5f2e9)` 等，回退值取自 `应用/styles/bases.css` ledger 昼（第 103–105 行）与共享令牌（第 16–27 行）；读不到宿主令牌时仍可独立预览，不另立全局主题、不写 `data-base`。

## 5. E05 大段文字回归与阈值依据

- 阈值：**120 字 / 无结构单段文本块**（`BLOCK_TEXT_THRESHOLD = 120`）。依据：规范「阅读段最大行宽约 72 个汉字」+ P-103 判据「单块 ≤ 一屏可读」；120 字 ≈ 1.7 行（72 字/行），是一屏可扫读的单段上限。pilot-100 实测字段切片最大 **98 字**（`angles`），120 留 22 字余量。
- 渲染侧防墙措施：所有 `slice.text` 拆为独立 `<li>`（不拼成整段）；模板按 `parts` 拆为流程块；`original.gsrc.gaokao`（>150 字原文）不铺正文，仅留只读说明；`evidence` 不进正文；来源元信息进默认收起的 `<details>`。
- 回归结果：全量 100 条渲染后按文本节点统计，最大单块 ≤ 120（实测值见 §7 校验输出）；超阈值 0。demo 7 条同样逐卡检查。
- 已知数据形态（只读渲染不改数据）：化学 0098 的 `pitfalls` 存在原文跨项短切片（如「把盐酸」「氨水等混合物当电解质」「把Cl₂」「SO₂」），渲染按 pilot 原样逐条显示，是否合并属 P-206 抽取口径，不在前端层改数据；英语 0084 的母题 97 字、angles 97 字，均在阈值内。

## 6. 未接入应用声明

- 本目录 5 个文件均为**草案/离线原型**：未修改 `应用/`、`content/`、`法/`、`项目总表.json`、`状态/`，未改 `P206首棒-100卡试点/` 任何文件，未写正式回执；`demo.html` 不依赖服务器、无脚本、无外链、无网络请求、无存储写入。
- 未注册任何路由/一级导航/模块挂载；未把样式并入 `应用/styles/`；未生成 `content/knowledge/exam-structured/` 旁挂文件；未发布线上。
- 渲染器为纯函数（输入记录 → HTML 字符串），不读 DOM、不写数据、不判分、不调用任何接口；`reviewStatus=待核` 只是原样标识，不代表已验收。

## 7. 校验命令与结果

```powershell
node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\P206-E04前端分块原型\check-e04-e05.mjs"
```

- 结果：`check-e04-e05: PASS（通过 384 / 共 384）`（exit 0）。
- 输入输出关键行：`样例：demo 7 条；代表样例 7 条；覆盖学科 物理、生物、数学、英语、语文、化学`；`pilot 全量：100 条；空字段 reason 用例 32 个；pilot 字段切片最大 98 字`；`全量 100 条渲染最大单块 98 字（P206-EXAM-0097）≤ 120；超阈值块 0 个`。
- 覆盖：交付物存在；renderer Node import 与导出；demo 7 条 ≥6、覆盖六科（语文/数学/英语/物理/化学/生物）、含 stepsMissing 与 examplesMissing 边界、cardId 全在 pilot、卡片静态 HTML 与现渲染逐字一致、每卡六字段标签与块顺序、reviewStatus=待核 可见、单块 ≤120；代表样例渲染逐项含六标签/六块/无空白块；全量 100 条六块齐全、空字段 reason 占位（32 个正式空字段 + 边界单测 3 类）、单块 ≤120（超阈值 0）；CSS 圆角公式与数值（28 − 1 − 17 = 10；10 − 1 − 12 → 0）；findings 阈值/圆角记录。

## 8. 给 P-206 正式窗 / P-300 的交接提示

1. **P-206 正式窗**：① 100 卡试点中 `pitfallsMissing=0`、`motherQuestionsMissing=0`，正式抽样建议人工补 1—2 条这两类边界，避免前端分支只在单测出现；② 化学 0098 类跨项短切片（`把盐酸`/`把Cl₂`/`SO₂` 等）如要合并为语义完整项，应在 schema/抽取层处理并保持原文子串约束，不要在前端拼；③ 英语母题/角度 97 字已接近 120 阈值，扩到 825 全量时先扫最大切片，若超 120 需在抽取层按原文子句切分而非前端截断；④ `reviewStatus` 目前 100 条全为 `待核`，前端按原样显示，正式验收后改 `已核` 由数据侧驱动；⑤ `template` 无独立 MissingReason 键，当前复用 `stepsMissingReason`，schema 定稿时如新增 `templateMissingReason`，渲染器只在 `MISSING_REASON_FIELD.template` 改一行。
2. **P-300 集成**：① 本渲染器是纯函数，可挂考法页/学习节卡详情；建议按 P-103「考法」模板（左题右解或上下分块）由 P-300 决定容器与路由，不新增一级导航；② 样式只含 `--em-*` 局部变量与回退，合入时把回退值换成宿主 `bases.css` 令牌，按基底设置 `--em-r-outer: var(--r, 2px)` 以遵守同心圆角（冷光 2px / 苏维埃 0px 时整链归 0）；③ `demo.html` 为静态样例，不要作为产品页直接接入；数据接入时按 `cardId` 取 `pilot-100.draft.json`/未来 `content/knowledge/exam-structured/` 旁挂文件；④ 若需要「查看原文/依据」，可把 `slice.evidence` 与 `original.gaokao` 放入卡脚 `<details>` 二级折叠，不铺正文；⑤ `reviewStatus=待核` 需在界面保持明显标识，避免被当成已验收内容。
3. **检查脚本**：`check-e04-e05.mjs` 为只读，可并入 P-206/P-300 回归；阈值常量与 CSS 变量名改动时同步 `findings.md` 与脚本断言。

## 9. 越界声明

本轮只写入 `E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\P206-E04前端分块原型\` 下 5 个文件（`render-exam-method.js`、`exam-method.css`、`demo.html`、`check-e04-e05.mjs`、`findings.md`）；未修改 `content/`、`应用/`、`法/`、`项目总表.json`、`状态/` 及其他目录；临时演示生成脚本放在 `D:\Temp\`（非交付目录），未写入其他项目目录。