# P-209 第三棒（应用层竖切草案 · 静态原型）应用口径一致性复核 · findings

- 复核角色：独立只读复核子代理 `verify-第三棒-应用口径`
- 复核时间：2026-12-29（UTC+8）
- 复核对象：`回执/P-209/prototype/`、`回执/P-209/exam-modules-contract.draft.json`，对照 `应用/`（导航/路由/契约/现役 exam 源码）与 `content/exam/`、`content/learning/`、`content/knowledge/`
- 复核方式：Grep + 定向 Read + 只读 `node -e` 统计 + 运行既有只读 checker；**未修改任何既有文件**，仅在本目录新建 findings.md / HANDOFF.md
- 严重度：**实质**（影响“应用口径一致/可合入”成立，合入或验收前须处理）／**提示**（应修正或注明，不阻断原型评审）／**附带**（记录项、环境项、低风险项）

---

## 0. 结论

# 结论：有条件通过

分两层表述，避免误读：

1. **作为“离线静态原型 + 模块契约草案”评审：通过。** 六科 sectionStats 经独立回源抽查全部吻合；“不新建题库、不判卷”边界守住；构建/校验脚本无任何写 `应用/` 操作；12 模块拿掉不塌；既有 checker 实测 **33 PASS / 1 FAIL**，唯一 FAIL 是与 P-209 无关的并发基线变更（见 F1）；草案自检 `check-p209-modules-draft.mjs` PASS（12 模块）。
2. **作为“应用口径一致、可直接合入 `应用/`”的第三棒成果：不通过（存在 5 项实质偏差 Z1–Z5）。** 两个声称入口在应用中均无完全对应物（一个位置标错、一个不存在）；`#exam` 路由未注册且与现役 `#/subject/<code>/exam`（subtab.exam）关系未交代；契约只满足 v2 的 11 个必备字段，过不了 `check-architecture.mjs` 的硬编码闸门（56/20/15、order 连续、视图元数据、source 存在）；与现役 `exam-mode.js`/`final-exam.js`/`subtab.exam`/回炉链存在重复建设且 stage-pack 存在 v0/v1 双 schema；“P-204 错题/回炉链接不可用”的表述以偏概全（应用已有现役本机回炉链，未接入的是 P-204 候选 dueQueue 正式契约）。

**问题数：17 = 实质 5（Z1–Z5）+ 提示 7（T1–T7）+ 附带 5（F1–F5）。**

> 说明：本复核只出问题清单与证据，不代改 prototype、契约或应用文件。Z1–Z5 均为“文档/契约/接线设计层”问题；原型内的演示数据本身未发现造假（见第 4 节）。

---

## 1. 实质问题（Z1–Z5）

### Z1 入口一“学情·周报「备考模式」”位置标错：备考模式在「状态」tab 且默认折叠，周报在「计划与档案」tab；原型入口还是纯文本，未注册

**原型声称**

- `prototype/modules/exam.entry.js:14-18`：面包屑渲染为 `学情·周报 › 备考模式 ｜ 解行相应 › 应试`，并写“入口＝学情·周报「备考模式」/ 解行相应子导航「应试」· `#exam` · 不新增一级导航”。
- `prototype/lib/runtime.js:126`：exam.shell 缺失回退文案同样写“返回入口：学情·周报「备考模式」/ 解行相应子导航「应试」（#exam）”，但这是**纯文本，不是链接/按钮**（无 `href`/`data-action`）。
- 契约 `exam-modules-contract.draft.json`：`modules[exam.entry].slot`（第 218 行）同为“学情·周报「备考模式」/ 解行相应子导航「应试」”；`modules[exam.entry].failState`（第 220 行）为“入口不可用回退到 `#knowledge` 并在控制台留错”。

**应用现状（证据）**

- 学情页 `#progress` 有两个 tab：`状态` 与 `计划与档案`（`应用/src/modules/progress.js:575-578`，tab 切换逻辑 `progress.js:571`，两个面板 `progress.js:581-582`）。**周报导入/导出、课表与课堂记录在「计划与档案」(archive) tab**（`progress.js:578` 页签说明原文：“档案＝周报、导入导出、课表与课堂记录”；周报 JSON 导入口径见 `应用/config/workbench.json` V4.13 条）。
- “备考模式”是**「状态」tab 内的可折叠面板**，不是周报内入口：`应用/src/progress-status.js:100-101` 先渲染开关按钮（`data-action="exam-toggle"`，文案“备考模式 · 剩 N 天”），再在 `prefs.examOpen` 为真时挂载 `WB.examMode.renderPanel(ctx)`；`exam-mode.js:123` 导出 `WB.examMode = { renderPanel, setupHtml, daysLeft }`。默认 `examOpen` 为假（折叠）。
- 现役另有 `应用/src/final-exam.js`（今日总览“期末作战台”，其中链接 `#progress` “到学情看备考模式”），`应用/index.html` 已加载 `exam-mode.js?v=c131dbec`、`final-exam.js?v=6bafeb6e`、`progress-status.js?v=dde4c1f4`。
- 全 `应用/src` 检索“备考模式”命中 `exam-mode.js`、`progress-status.js`、`today-start.js`（“到学情备考模式”按钮，`data-nav="progress"`）、`final-exam.js`、`learning-metrics.js`、`learning-selectors.js`、`actions.js`、`stage-console.js` 等，**没有任何“周报 tab 内备考模式”的挂载**；`modules/progress.js` 本身不出现“备考”。

**影响**

- 按“学情·周报「备考模式」”验收会在错误 tab 找入口；面包屑的 IA 路径与真实页面不符。
- 草案 `failState` 回退 `#knowledge` 与现役备考模式所在 `#progress` 不一致；合入时失败回退应优先 `#progress`（或同时给 `#progress` 与 `#knowledge`）。
- 原型把“规划中的入口文案”渲染成“已有入口”的样子（无链接也无法点击验证），评审易误判为已落位。

**建议（不代改）**：入口文案改为“学情 › 状态 › 备考模式面板（`#progress`，`examOpen` 展开）”，或在设计上明确“在周报/档案 tab 新增备考模式入口”并走 IA 变更；回退目标改 `#progress`；原型面包屑应标注“拟挂入口（未注册）”，或直接做成指向 `#progress` 的真实链接。

---

### Z2 入口二“解行相应子导航「应试」”在应用中不存在；最近现役入口是学科页「考试」tab（subtab.exam，`#/subject/<code>/exam`）与节详情“查本节考法”；`#exam` 路由未注册，且与现役 exam hash 关系未交代

**原型声称**

- `exam.entry.js:16` 与契约 `modules[exam.entry].slot`（draft 第 218 行）称“解行相应子导航「应试」”。
- 契约顶层 `entry: "#exam"`（draft 第 6 行）、`navRule`（第 7 行，“不新增一级导航”）；12 个模块 `entry` 统一 `#exam`（如 `exam.shell` 第 21 行）。

**应用现状（证据）**

1. **无“应试”子导航项。** 全 `应用/src`（排除压缩 `data.js`）检索“应试”仅命中 `modules/subject.js`、`modules/topic.js` 中的文案（如“本科应试方法待补”“应试题型”药丸），无导航/路由注册。解行相应 `#knowledge` 页的子导航是学科切换：`modules/knowledge.js:168` 与 `:490` 的 `.knx-subs[role=tablist][aria-label="选择学科"]`，以及 `:607` 的 `.subject-tabs`；没有“应试”tab。`应用/config/capabilities.json` 检索 `exam|应试|备考` **零命中**（该文件为生成物，见下）；`应用/contracts/panel-slots.json` 16 个面板槽位组（`progress.*`/`knowledge.*`/`practice.side` 等）无 exam 组。`应用/docs` 中“应试”仅指专题矩阵维度“综合/应试/方法”（`docs/V4总体设计.md:33`、`docs/资源与内容架构.md:62`），不构成导航规划位。
2. **最近的现役考试入口有两个，且都不是“解行相应子导航”：**
   - 节详情 CTA：`modules/knowledge.js:461`「查本节考法」、`:471` 主 CTA「查本节考法 →」、`:454`「看考试资料」，均为 `<a href="#subject/<code>/exam">`。
   - 学科页「考试」tab：v2 契约 `subtab.exam`（`应用/contracts/module-contract.json`，`entry = index.html#/subject/SX/exam`，`data = 应用/data/subview`，`source = 应用/src/modules/subview.js`，`factSource = content/exam/{format,contrast,tables}.json`，验收“在 `#/subject/<code>/exam` 内页渲染”）。`应用/data/subview/exam-SX.js` 等 6 个文件标题均为 **“考试”**（非“应试”），`exam-SX.js` 的 note 明确“资料查阅，**不进入今日推进**”（答题格式 2 类、考点辨析 36 条、知识表 3 张）。
3. **`#exam` 当前是未注册 hash，访问即落 `#missing`。** 生成物 `应用/src/view-registry.js` 的 `staticViews` 为 15 项：`today, progress, methods, practice, periodic, knowledge, figures, topic, board, toolbox, labkit, build, status, map, lesson`，无 `exam`；`应用/src/router.js:35` 按 `ROUTES[i]` 精确匹配，`:46` 未命中返回 `{ view: 'missing', kind: 'unknown', hash: '#' + path }`。`#exam` 与现役 `#/subject/<code>/exam` **不发生路由正则冲突**（参数路由要求 `subject/<两位学科码>/<段>`），但二者是两个不同 hash、两套界面，若同时上线会出现“两个考试入口”。
4. **capabilities.json 是生成物，不是手工登记位。** `应用/config/capabilities.json` 头部 `generated` 字段与 `应用/scripts/build-capability-registry.mjs:9-12` 表明它由 `contracts/module-contract.json` + `src/view-registry.js` + `src/data.js` 等生成；契约 `modules[exam.entry].data`（draft 第 214 行）写“`应用/config/capabilities.json`（拟登记 exam 入口）”，把生成物当成了登记源，合入时直接改 capabilities.json 会被重新生成覆盖。真正的入口/视图登记源是 `contracts/module-contract.json`（再经 `build-architecture.mjs` 生成 `view-registry.js`、`data/architecture.js`、`data/module-contract.js`，经 `build-capability-registry.mjs` 生成 capabilities.json）。
5. “拟挂”的出处是首棒方案而非应用现状：`回执/P-209/20261229-P209首棒-应试板块方案与九面样板.md:9` 原文为“界面为 `exam` 视图（**拟** `#exam`），入口挂「学情·周报」的「备考模式」/解行相应子导航「应试」，不新增一级导航”；`20261229-P209模块契约与拿掉检验方案.md:30` 沿用。第三棒原型/契约未再标注“规划位、未落位”。

**影响**

- “不新增一级导航”与“新增独立 `#exam` 视图（S2）”存在层级张力：入口挂在两个现有页面内，总装页却注册为与 `#knowledge`/`#progress` 平级的独立路由视图；合入时必须明确它是**页内面板/抽屉**（更接近 `subtab.*`/`zone.*`/`feature.*`）还是**独立整页视图**（`view.*`），二者注册方式、面包屑、返回、侧栏高亮都不同。
- 若不交代与 `subtab.exam`（考试资料层）的关系，会重复建设“考试/应试”两套界面与两套数据入口，违背“同一动作源”（契约 `modules[exam.entry].role` 自己也写“注册入口到现有导航/命令面板，同一动作源”，draft 第 211 行）。

**建议（不代改）**：①把“解行相应子导航「应试」”改为现状可核的“节详情『查本节考法』→ 学科页『考试』tab（`#/subject/<code>/exam`，`subtab.exam`）”，并说明新原型是该 tab 的练习/诊断扩展，还是新增并列 tab；②若坚持独立 `#exam`，在契约中写清与 `subtab.exam` 的路由关系（跳转/重定向/共存）、返回目标与侧栏归属；③入口登记走 module-contract.json + 生成器，不要手写 capabilities.json；④原型所有“入口”文案加“拟挂/未注册”标识。

---

### Z3 契约只满足 v2 的 11 个必备字段，视图注册口径与 v2 架构闸门不齐：kind 新枚举、view 缺 title/route/order/staticRoute/styleSlot、id 缺 `view.` 前缀、56/20/15 硬编码计数、source 文件尚不存在、`slice` 扩展与现役弃用字段同名

**已对齐的部分（先肯定）**

- 12 个模块均含 v2 说明要求的 `source/style/data/acceptance/owner/layer/slot/entry/failState/retire/version`（`应用/contracts/module-contract.json` 顶部 note；机检口径见 `应用/scripts/check-architecture.mjs:19` 与 `check-modules.mjs:244` 的 `FIELDS`）。草案自带 `check-p209-modules-draft.mjs:11` 的 required 列表与之一致，运行 PASS。
- `owner="learning"` 在 `contract.owners` 枚举内；`layer` 取值 S2/S3/S4 均在 `contract.layers`（S1–S6）枚举内，机检合法。

**偏差与合入阻断点（证据）**

1. **`kind` 引入 3 个 v2 未使用的新枚举值。** 草案：`view`×1（`exam.shell`，draft:11）、`module`×5（exam.hero/map/paper/card/diagnose，draft:29/47/65/83/101）、`part`×5（hero.countdown/hero.next/map.subject/map.tree/card.nine，draft:119/137/155/173/191）、`entry`×1（exam.entry，draft:209）。现役契约 56 个模块的 kind 实测仅 6 类：`view`20、`frame`1、`zone`3、`subtab`9、`tool`22、`feature`1。`check-architecture.mjs` 不枚举 kind（不会因此 FAIL），但 `build-architecture.mjs:51-55` 会把新 kind 计入 `architecture-overview.totals.kinds`，属于契约词汇表扩展，应在 v2 schema/闸门与 `docs/模块化框架.md` 登记，否则“对齐 v2 字段口径”的表述不完整。
2. **唯一 view 记录 `exam.shell` 缺视图注册必填字段。** 现役 20 个 view 均有 `title/route/styleSlot/entry/staticRoute/order`（`check-architecture.mjs:42` 强制 `title && route && styleSlot && entry && staticRoute !== undefined`；`:40-41` 要求 `order` 为 1..20 连续；`:44` 要求 `staticRoute=true` 的视图恰为 15 个）。草案 `exam.shell`（draft:10-26）只有 `name`（无 `title`）、无 `route`（仅有 `entry`）、无 `styleSlot/order/staticRoute/staticOrder`。`build-architecture.mjs:16-26` 虽对 `title/route/styleSlot/order/staticRoute` 有兜底（`m.title||m.name`、`m.route||m.entry`、`'K1'`、`999`、`!!m.staticRoute`），但生成物会得到 `order=999`、`staticRoute=false`，且 `check-architecture.mjs:42` 直接 FAIL。
3. **视图 id 命名不符合 `view.<name>` 约定，路由 id 与 `#exam` 不一致。** 现役 20 个视图 id 全部以 `view.` 为前缀；`build-architecture.mjs:15` 仅剥离 `^view\.` 前缀。草案 id 为 `exam.shell`，生成的 registry id 仍是 `exam.shell`；`router.js` 由 `WB.ARCH.staticViews` 生成精确正则（`router.js:35` 一带），静态路由 id 会是带点的 `exam.shell`（正则中点被转义为 `exam\.shell`），与 `entry="#exam"` 对不上；`check-modules.mjs:254-262` 会把契约 view（route 取 `m.entry`）与 `view-registry.js` 条目做漂移比对（`entry.route !== v.route` 即报“路由/条目与契约不一致”）。
4. **硬编码计数闸门会因追加 12 模块而失败。** `check-architecture.mjs:24` 断言 `modules.length === 56`、`:39` `views.length === 20`、`:44` `staticViews.length === 15`、`:67` 架构总览 `views===20/static===15`、`:71` 导出的 `data/module-contract.js` 为 56；`:46-47` 还要求 `build-architecture.mjs --check` 生成物零漂移（`view-registry.js`、`data/architecture.js`、`data/panel-slots.js`、`data/module-contract.js`，见 `build-architecture.mjs:90-95`）。草案 12 模块（含 1 个 view）直接追加后：56→68、20→21、order 不连续、生成物漂移，闸门全红。这些闸门脚本属于应用主线（P-300/总装）改动范围，P-209 只读边界内不能改，需在合入清单中显式列出“同批改闸门计数与生成物”。
5. **12 条 `source` 路径当前都不存在。** 草案统一写 `应用/src/exam/<name>.js`（如 `exam.shell` 第 14 行 `应用/src/exam/shell.js`），实测 `应用/src/exam/` 目录不存在，`应用/styles/exam.css` 也不存在（`build-preview.mjs:98` 读的是 **prototype 自己的** `styles/exam.css`，与应用无关）。`check-architecture.mjs:32-34` 对每个 source 做 `fs.existsSync`，合入前必须与源码文件同批创建，否则“source 不存在”FAIL。另：现役 20 个视图 source 均在 `应用/src/modules/<view>.js`（如 `modules/practice.js`、`modules/progress.js`），新目录 `src/exam/` 是路径约定变更；`check-modules.mjs:152` 还硬编码了 `index.html` 的脚本加载顺序清单（`src/data.js → view-registry → registry → router → modules/*.js → modules.index → app.js`），新增脚本需同步该清单与 `应用/index.html` 的 `<script>` 顺序（`check-modules.mjs:154-155`）。
6. **`slice` 是 v2 契约外扩展字段，且与现役 stage-pack 中正在退场的 `slice` 同名。** 草案 12 模块均带 `"slice": "P0"`（如 draft:25）；v2 `module-contract.json` 无 `slice` 字段，机检不拦截（无 additionalProperties 校验），可作为扩展保留，但应在契约 schema 登记。注意 `应用/data/stage-pack.js:51-52` 的 `slice` 正标 `x-deprecated`（“WP-6 定位引擎统一时退场（D5）”），两处 `slice` 含义不同（交付批次 vs 阶段包切片），同名易误读，建议改名 `deliverySlice`/`wave` 或在 v2 注明。
7. **`data` 字段里的“拟登记 capabilities.json”定位错误**（见 Z2 第 4 点）：capabilities.json 是生成产物。

**草案自检的覆盖盲区**：`check-p209-modules-draft.mjs:11-25` 只校验 11 个必备字段非空、id 唯一、source 前缀字符串 `应用/src/exam/`、retire 含“摘除/移除”、entry 字面量 `#exam`、12 个预期 id、`navRule` 与顶层 entry；**不读取** `应用/contracts/module-contract.json`，不校验 kind 枚举、layer 语义、视图字段、计数闸门、source 真实存在与路由一致性。因此“check PASS”不等于“v2 合入合规”。

---

### Z4 与现役 exam-mode/final-exam/subtab.exam/回炉链存在重复建设风险，契约未写复用或替代关系；stage-pack 存在 v0 示例与现役 v1 双 schema，倒计时直接接现役数据会显示“未设考试日”

**现役相关实现（均在 `应用/index.html` 现役加载）**

- `应用/src/exam-mode.js`：备考模式面板（考试日设置、科目权重、考试计划、回炉顺序；`defaultExamDate` 读 `WB_STAGE_PACK.window.examDate`；导出 `renderPanel/setupHtml/daysLeft`，`:123`）。
- `应用/src/final-exam.js`：今日总览“期末作战台”（`:69` 复用 `WB.examMode.daysLeft`，链接 `#progress`）。
- `应用/src/modules/subview.js` + `应用/data/subview/exam-*.js`（6 科）：学科页“考试”tab（`subtab.exam`），考试事实层。
- 回炉/复习链：`应用/src/review-engine.js`（间隔复习队列，1/3/7/14 天，消费 `quiz_attempt` 复测事件）、`应用/src/modules/practice.js:18-23` 模式 tab 含“回炉”（`id:'review', label:'回炉'`，另有跟课练/套卷/自由选题）、`progress-status.js:105-110`、`today-start.js:303`、`learning-palette.js:246`、`actions.js:321,1135`。

**草案的空白**

- 12 个模块的 `source` 全部指向新目录 `应用/src/exam/`；对 `exam-modules-contract.draft.json` 全文检索 `exam-mode`、`final-exam`、`subtab.exam`、`review-engine`、“复用/迁移/共存”**零命中**。`retire` 字段只写“从 exam.shell 挂载表摘除”（如 draft:23），未写对上述旧实现是复用、替换、下线还是共存；`exam.entry` 的 role 虽写“同一动作源”（draft:211），但没有具体复用映射。合入时存在两套备考模式（`exam-mode.js` 与新 `exam.hero`）、两个考试资料入口（`subtab.exam` 与新 `exam.map/card`）并行的风险。

**stage-pack 双 schema 的具体不兼容（已逐字段核对）**

| 字段 | 原型内联的 P-208 示例 `回执/P-208/stage-pack.example.v0.json`（schema `workbench/stage-pack/v0`） | 现役 `应用/data/stage-pack.js`（schema `workbench/stage-pack/v1`，版本 2026-12-27.5） | 原型消费代码与后果 |
| --- | --- | --- | --- |
| 考试日 | 顶层对象 `examDate:{date:"2027-01-25",status:"estimating",estimated:true,expectedRange:[...],note}` | 字符串在 `window.examDate:"2027-01-25"`，另有 `window.examDateStatus:"estimate"`、`window.expectedRange`、`window.note`（`:14-21`） | `exam.hero.countdown.js:12-14` 只读 `sp.examDate.date`；喂现役 v1 时 `ed={}`，走“未设考试日”空态（**不报错，但现役明明有考试日**） |
| 预算 | `budget.capacityMinPerDay=25`、`minViableMin=5` | `budget.defaultMin=25`、`minViableMin=5`、`levels:[...]`（`:90`），无 `capacityMinPerDay` | `exam.hero.js:29` 读 `capacityMinPerDay` 为假，“每日容量”行不渲染（不报错）；`minViableMin` 两版都有 |
| 考试范围 | `scope.sections.SX.core=["SX-4-4"]`（节 id），仅 SX/WL/HX/SW 四科 | `scope.sections.SX.core=["4.4 对数函数",…]`（**中文节名**，`:22-40`），同样仅四科 | `exam.hero.js:13-22` 直接 `join('、')` 能显示中文，但与全站节 id（SX-4-4）体系不互通，无法与六科作战图/九面卡按 id 联动 |
| 过关线 | `passLine.section` 为**对象** `{minAttempts,minRatio,requireRelearnPass,text,…}` | 同为对象且含 `text`（`:66-74`） | `exam.hero.js:23,28` 取 `pass.text` 渲染，**两版均正确**（已核对，不存在 `[object Object]`；checker `check-p209-prototype.mjs:333` 也有该断言且通过） |
| 窗口 | `window.start/end`（示例有） | `window.start/end`（`:14-15`） | `exam.hero.js:27` 兼容 |

- 契约 `modules[exam.hero].data`（draft:34）与 `modules[exam.hero.countdown].data`（draft:124）只写“P-208 stage-pack”，**未 pin schema 版本、未写适配层**；而 P-208 示例本身是回执候选（`回执/P-208/`，与现役 v1 不是同一版本号体系：v0 示例 vs 已落地 v1 数据）。
- 两个考试日源目前日期恰好同为 2027-01-25，但状态词不同（`estimating` vs `estimate`），且 `exam-mode.js` 读 v1、新倒计时读 v0；一旦学校通知改期，两处可能不一致，违反“考试日唯一源”（`exam.hero.countdown.js:1` 注释自称“考试日唯一源 P-208”，但现役唯一源实际是 `应用/data/stage-pack.js` v1）。

**影响**：原型离线演示不受影响（内联 v0 示例）；但合入接现役数据时倒计时为空、容量行缺失、范围不可联动，且与现役备考模式形成双源。需在合入前确定：以 v1 为准做适配（`window.examDate` 字符串 → 倒计时对象），还是等 P-208 正式契约升级到 v0/v2 并迁移 `应用/data/stage-pack.js`；同时写明对 `exam-mode.js`/`final-exam.js` 的复用或下线。

---

### Z5 “P-204 回炉/错题证据未接入、错题/回炉链接不可用”表述以偏概全：应用已有现役本机回炉/复习链且按钮接线；未接入的是 P-204 候选 dueQueue 正式契约与 P-203 证据层

**原型文案**

- `prototype/modules/exam.diagnose.js:39`：错因矩阵每行末列固定写“作答错因未接入（P-204）· 错题/回炉链接不可用”。
- `exam.diagnose.js:45`：“P-204 回炉/错题证据未接入 → 不编造个人错因分布，也不伪造‘去错题/回炉’跳转。”
- `prototype/modules/exam.map.subject.js:42`：“作答进度 未接入（P-203 作答证据）”。

**应用现状（证据）**

- 学情状态页有真实接线的错题/复习入口：`progress-status.js:105`「到期复习」卡（`data-action="start-review"`）、`:106`「错题回炉」卡（`data-action="ls-quick" data-kind="error"`）、`:110`「薄弱与回炉」面板内“错题回炉”按钮与“去题库”。
- 动作处理已实现：`actions.js:321` `ls-quick` → `WB.LS.command.startQuick(kind)`（`kind='error'` 走错题）；`actions.js:1135` `start-review` → `reviewStart()`（无到期卡时 toast 引导）。
- 今日总览 `today-start.js:303` 有“错题回炉”统计按钮；命令面板 `learning-palette.js:246` 有“错题回炉”动作（“先处理错得最多 / 最近错的题”）。
- 题库视图有“回炉”模式 tab：`modules/practice.js:18-23` `MODES = [跟课练 follow, 回炉 review, 套卷 paper, 自由选题 free]`；`review-engine.js` 为间隔复习引擎（buildQueue、1/3/7/14 间隔、`relearn` 强制类型、消费 `quiz_attempt` 复测事件）。
- 学情页另有“今日客观答对”指标（`progress.js:563-564`，明确“去重题号 · 自评不计掌握”），说明本机客观题判分与事件在产。

**真正“未接入”的边界（应这样表述）**

- P-204 的 **`dueQueue` 正式接口仍是候选稿、未改应用**：`回执/P-204/todayPlan-回炉接口对接.md:3` 自述“接口对接稿（候选层；**未改** `应用/`、`content/` 与 P-201/P-208 正式文件）”；`deriveDueQueue()`/`proposeNextDayPlan()` 在 P-204 候选脚本 `relearn-path.mjs`（该对接稿第 5 行）。
- P-203 的“客观题与学习证据”项目契约/证据台账未按回执合入（P-203 第一棒回执仍在待验收线，见项目 `AGENTS.md` 当前下一步）；但 `#practice` 本机判分与 `quiz_attempt` 事件已存在，不能笼统说“作答证据未落地”。

**影响**

- “错题/回炉链接不可用”与用户在现役应用里能点到的入口直接矛盾，验收或用户对照时会判定原型失实，也可能诱导另建一套回炉跳转（违背同一动作源）。
- 原型“不伪造跳转”的克制是对的（没有做假按钮），但应**复用既有动作/深链**（`ls-quick error`、`start-review`、`#practice` 回炉 tab、`#progress`），而不是声明“不可用”。

**建议（不代改）**：文案收窄为“本矩阵未接 P-204 `dueQueue` 正式队列与 P-203 证据契约；现役本机回炉/复习入口：学情『错题回炉』卡（`ls-quick error`）、`start-review`、`#practice`『回炉』tab、`review-engine` 队列；合入时深链复用，不另造。”`map.subject.js:42` 同理区分“P-203 正式证据台账未接”与“本机作答事件已有”。

---

## 2. 提示问题（T1–T7）

### T1 内联 `__EXAM_META__` 只保留 12 个字段，丢弃 `owner/version/acceptance/style/data`，且把 `source` 改名为 `contractSource`

- 位置：`prototype/build-preview.mjs:68-81`。映射键为 `id/kind/name/role/failState/retire/layer/slice/slot/entry/contractSource(=m.source)/protoFile`；未映射 `owner、version、acceptance、style、data`。
- 影响：运行时 fallback 仅用 `name/failState`（`lib/runtime.js:60-67`），预览功能不受影响；但 `index.html` 内联 META 若被当作“可合入契约子集”机器读取，会缺 owner/version/acceptance，且 v2 字段名 `source` 变成 `contractSource`，与 `check-architecture.mjs` 的字段口径不一致。权威草案 JSON 字段齐全，无数据丢失。
- 建议：META 直接透传整个模块对象（或在 `meta.schema` 注明“仅运行时子集，合入以 `exam-modules-contract.draft.json` 为准”），并保留 `source` 原名。

### T2 构建期不回源 `content/`，“question-map.json 实测”等是第二棒转引，无 freshness 闸门

- 位置：`build-preview.mjs:49-58` 只读 4 个**回执 JSON**（六科九面样板、P-208 示例、P-201 示例、首棒样板），不读 `content/learning/*`、`content/knowledge/map.json`；`exam.paper.js:45`、`exam.diagnose.js:68` 等“content/learning/question-map.json 实测”为转引表述。
- 校验器 `check-p209-prototype.mjs` 第 5 项只断言内联数据与样板 JSON 深等，不回源 content。
- 本次独立回源抽查全部一致（见第 4 节），但此后 content 变动不会让原型/checker 失败。建议合入前加只读回源校验，或在数据说明中标注“快照日期 + 源文件哈希”。

### T3 “章节折叠树”实际只是当前节单链面包屑，且未消费契约声明的 `应用/data/map.js`

- 位置：`exam.map.tree.js:33-49` 只渲染当前 `subject.book/chapter/sectionId` 各一个值 + 题型/节点/实验，没有多书/多章/多节的层级展开；`exam.map.js:20` 也只遍历 6 个样板节。
- 契约 `modules[exam.map].data`（draft:52）与 `modules[exam.map.tree].data`（draft:178）列了 `应用/data/map.js`，但 `build-preview.mjs` 未内联该文件、模块代码也未读取（无 map.js 加载）。
- 建议：原型可保留单节演示，但名称/文案避免“树（书→章→节→题型→题）”的完整层级暗示；合入接真实 `应用/data/map.js`（view.map 数据源）后再称树。

### T4 `exam.paper` 的验收标准“按条件抽题可进入练习会话”在静态原型中未实现，需拆分验收口径

- 契约 `modules[exam.paper].acceptance`（draft:107-110 一带）写“按章/题型/难度抽题可进入练习会话”；实际 `exam.paper.js:31` 按钮仅 `data-action="draw-paper"`，`boot.js:61-62` 只 toast“原型不执行真实抽题：按条件抽题与判卷交 P-203（不新建题库）”；SX-4-4 `active=29` 时按钮可点，但无会话、无题面。
- 原型页脚与 toast 已诚实声明，不算欺骗；但该 acceptance 若原样作为合入验收会直接失败。建议在契约加 `stage: "prototype"`，把验收拆为“原型演示验收（空态/禁用/toast/定位）”与“合入验收（真实抽题会话，依赖 P-203 抽题判卷、P-201/P-204 队列）”。

### T5 `exam.hero.next` 契约 data 列了 P-204 dueQueue，实现只读 P-201 todayPlan

- draft:142 `"data": "P-201 todayPlan; P-204 dueQueue"`；`exam.hero.next.js:12-13` 仅取 `data.todayPlan.items`，无 dueQueue 读取；`todayPlan.example.json` 为示例日期，代码在 `:22`、`:49` 已标注“示例数据，非今日实时”。
- 建议：data 字段把 dueQueue 标为“未接入候选（见 P-204 对接稿）”，避免被当成已消费数据源；待 P-204 正式契约合入后再接。

### T6 “0/6 节接入 exam-chain”属实但需补全库背景，避免误读为 `content/exam` 为空；`tables.json` 列了但未用

- `exam.diagnose.js:32` 显示“0/6 节接入 intent”、`exam.map.tree.js:48` 显示“未接入（待 P-206）”，对六个样板节成立（见第 4 节）。
- 但全库现有 **4 个 exam-chain 文件**：`content/exam/intents/X-INTENT-QJ-SX-FX-031-37.json`、`paths/K-PATH-SX-0001.json`、`skills/K-SK-SX-0001.json`、`skills/K-SK-SX-0002.json`，全部属于首棒样板题 **QJ-SX-FX-031-37**（函数概念/抽象函数定义域，非本次六节）；另有 3 个考试事实层大文件 `format.json`(85.6KB)、`contrast.json`(213.8KB)、`tables.json`(636.6KB)，现役 `subtab.exam` 在用（`exam-SX.js` 即其投影）。
- 契约 `modules[exam.diagnose].data`（draft:106）列了 `content/exam/tables.json`，原型未引用。
- 建议：矩阵脚注写明“exam-chain 全库仅 1 条（QJ-SX-FX-031-37，属他节）；format/contrast/tables 考试事实层另计，归 `subtab.exam`”。

### T7 “节点卡数”与“知识图节点数”是两个来源，并列展示易误读为矛盾

- `exam.map.tree.js:41`“知识点 节点卡 N 个”取 `sectionStats.nodeCardNodes`（源自 `content/learning/node-card.json` 的 `sections[节].nodes` 键数：SX=7、HX=8，WL/SW=0，YW/YY 无该节键按 0）。
- `exam.diagnose.js:39` 错因矩阵“知识图节点”取 `sectionStats.knowledgeMap.nodes`（源自 `content/knowledge/map.json`：YW=7、YY=7、SX=7、WL=0、HX=8、SW=0）。
- 两者在 SX/HX 数值恰好相同但来源不同；YW/YY 会出现“节点卡 0 个”而“知识图节点 7”。建议标签分别写“节点卡（node-card.json）”“知识图节点（knowledge/map.json）”。

---

## 3. 附带问题（F1–F5）

### F1 原型 checker 当前 33 PASS / 1 FAIL：禁区基线因无关并发改动不绿（本复核未改任何应用文件）

- 实测命令：`node check-p209-prototype.mjs`（在 `回执/P-209/`）。唯一 FAIL：
  `禁区基线为 v2（含并发修改留痕），逐文件哈希：应用/ content/ 法/ 项目总表.json 零改动 → 应用 新增[] 删除[] 变更[zones/lab/生物保底.html]`。
- `guard-baseline.json` 自带 v2 `superseded.note`（此前 `zones/lab/lab-modules.json` 并发修改留痕）；本次差异文件为 `应用/zones/lab/生物保底.html`，与 P-209 原型无路径关联。
- 影响：当前工作区不能把该 checker 第 7 项作为“禁区零改动”证据；需总装/主线确认该并发改动并决定是否更新基线。本复核全程只读，未触碰该文件，也未更新基线。

### F2 checker 的“入口口径”检查是原型内字符串自证，不校验应用真实导航/路由

- `check-p209-prototype.mjs:144-156`（入口/导航相关断言）只检查 prototype 产物中是否出现“学情·周报/备考模式/解行相应/应试/#exam/不新增一级导航”等字面量；不读取 `应用/src/router.js`、`view-registry.js`、导航配置或 `module-contract.json`。
- 因此“两个入口是否已存在/有无规划位”无法由该 checker 证明；本 findings Z1/Z2 为独立应用侧核查结果。建议后续把入口存在性（路由已注册、导航/动作存在）做成只读机检。

### F3 checker 白名单预留的第三棒正式回执文件当前缺失

- `check-p209-prototype.mjs` 的 `allowedNewFiles` 含 `20261229-P209第三棒-应用层竖切草案.md`，但 `回执/P-209/` 顶层现有回执仅首棒、第二棒、契约与拿掉检验方案 3 份 md，无第三棒回执（checker 不要求该文件存在，仅放行）。若第三棒需正式回执归档，应补齐；本复核结论基于 prototype/ 与契约草案实物。

### F4 构建脚本 `--out` 未限制目录逃逸；全仓写操作仅 build-preview.mjs 两处，无写 `应用/`

- `build-preview.mjs:25` 对 `--out` 用 `path.resolve(PROTO, ...)`，未限制必须落在 `prototype/` 内，本地 CLI 可传 `--out=..\..\x` 写到原型目录外（默认值为 `prototype/index.html`；需主动传参，风险低）。建议限制在 `PROTO` 或 `drop-sim/` 子目录。
- 全 `回执/P-209/**/*.mjs` 检索写 API：仅 `build-preview.mjs:159` `fs.mkdirSync(path.dirname(outArg),{recursive:true})` 与 `:160` `fs.writeFileSync(outArg, html)`；`check-p209-prototype.mjs`、`check-p209-modules-draft.mjs`、`check-p209-first.mjs`、`check-p209-six-subjects.mjs` 均只有读操作（无 `write*/mkdir/cp/rm/unlink/createWriteStream`）。
- `build-preview.mjs` 中 `WB`（学业工作台根）仅用于 `readJSON` 与 `contractPath`（`:32-58`），**不存在任何指向 `应用/` 的写路径**。越权检查通过。

### F5 原型未实现 hash 路由/深链，`id="exam"` 只是 DOM 锚点

- `boot.js` 不读 `location.hash`、无 `hashchange` 监听；`exam.shell.js:17` 的 `id="exam"` 是容器 id。直接打开 `index.html#exam` 与无 hash 渲染相同（单页内无路由分发），“`#exam` 可直达/刷新保持/浏览器前进后退”在静态原型中未验证；合入需按 Z2/Z3 走真实 router 注册。

---

## 4. 已独立核实无误的事项（正向证据，避免重复怀疑）

### 4.1 六节 sectionStats 回源 `content/learning/`、`content/knowledge/` 全部一致

用只读 `node -e` 直接统计源 JSON（字段名：question-map 条目为 `secId`，状态 `status`，题型 `typeId`；`counts.bySection` 同值）：

| 节 | question-map count | active / needs-repair | byType（T1/T2/…） | types.json | node-card 节点键 | section-labs | knowledge/map.json nodes/errors |
| --- | --- | --- | --- | --- | --- | --- | --- |
| YW-1-1 | 0 | 0 / 0 | — | 无该节键（样板按 0） | 无键（0） | 无 | 7 / 3 |
| YY-0-2 | 0 | 0 / 0 | — | 无该节键（0） | 无键（0） | 无 | 7 / 4 |
| SX-4-4 | 38 | 29 / 9 | 2/11/9/12/4（和=38） | 5 个，名称与样板一致 | 7 | 无 | 7 / 4 |
| WL-3-4 | 7 | 0 / 7 | 1/4/2 | 3 个 | 0（`nodes={}`） | `WL-06` | 0 / 4 |
| HX-1-2 | 9 | 0 / 9 | 3/1/5 | 3 个 | 8 | `HX-LAB-1.2`、`HX-LAB-1.3` | 8 / 4 |
| SW-1-2 | 5 | 0 / 5 | 3/1/1 | 3 个 | 0 | `SW-01` | 0 / 4 |

- 与 `回执/P-209/六科九面样板数据-v0.1.json` 六科 `sectionStats` 逐一相符；样板 `summary`（52 filled / 2 gap，54 面）与 checker 断言一致。
- 注意：`content/learning/types.json` 的节键从 `SX-1-1` 起，YW/YY 确实无键；`node-card.json` YW/YY 也无键（样板以 0 处理，与“缺键”语义一致，建议在数据说明注明“缺键=未建”而非“实测为 0 个”，见 T7）。

### 4.2 “6 节 exam-chain 未接入（0/6）”属实

- `content/exam/intents|paths|skills` 共 4 个链文件，全部属于 `QJ-SX-FX-031-37`（intent `X-INTENT-QJ-SX-FX-031-37.json`、path `K-PATH-SX-0001.json`、skills `K-SK-SX-0001/0002.json`）；对六个样板节 id（YW-1-1/YY-0-2/SX-4-4/WL-3-4/HX-1-2/SW-1-2）与六个样板题号（TEXTBOOK-SX-57、TEXTBOOK-WL-143、deepen-KK 项、QJ-YY-YD-002-01 等）做全文检索，**零命中**。
- 全库 exam-chain 索引 `content/indexes/exam-chain.v1.json` 存在（契约 `exam.shell.data` 引用）；原型未直接读它（T2）。

### 4.3 “不新建题库、不判卷（交 P-203）”边界守住

- `exam.paper.js:23-31`：count=0 或 active=0 时按钮 `disabled` 并给 P-402/P-401 下一动作；仅 SX-4-4（active=29）可点，点击只触发 `boot.js:61-62` toast。
- `boot.js` 全部交互为本地 state 切换、滚动定位与 toast（`:31-83`），无 `fetch/XHR/WebSocket`、无 `localStorage`/`indexedDB` 写入、无题目内容生成、无答案判定；`exam.hero.next.js:49`、`exam.map.subject.js:49`、`boot.js:51,60` 均明示“判卷/抽题交 P-203”。
- 原型无任何外部 URL/网络资源（checker 离线断言 PASS；CSS/JS 全内联）。

### 4.4 工程自洽性

- `prototype/index.html`（13:44:35）新于全部 `modules/*.js`（最晚 13:41:54）与 `build-preview.mjs`（13:42:11），构建产物未陈旧。
- `check-p209-modules-draft.mjs` 实测 PASS（12 模块、契约完整）。
- `check-p209-prototype.mjs` 实测 33 PASS / 1 FAIL（FAIL 仅 F1 并发基线项；12 模块拿掉模拟、DROP-SIM 产物、离线、无 `[object Object]`、诊断矩阵 19 条缺口等均 PASS）。
- 本复核未创建/修改 `prototype/`、`check-*.mjs`、`应用/`、`content/`、`法/`、`项目总表.json` 及其他回执；仅在本目录新建两个 md。

---

## 5. 给主代理的处置建议（不代改，按优先级）

1. **合入前必须闭合（对应 Z1–Z5）**：修正两个入口的现状表述与回退目标；明确 `#exam` 与 `subtab.exam`/`exam-mode.js`/`final-exam.js` 的关系（复用、扩展还是替代）；按 v2 闸门补齐 view 注册字段与 `view.` 前缀、同批更新 56/20/15 计数与生成物、创建 `应用/src/exam/*` 源文件或改路径；确定 stage-pack 以 v1 为准的适配方案；把 P-204/P-203 文案收窄到“正式契约未接、本机链已有”并接既有动作。
2. **原型评审可继续（T1–T7）**：META 透传、数据快照/回源校验、树与验收口径标注、dueQueue 与 exam-chain 脚注、节点口径标签。
3. **环境项（F1–F3）转总装/主线**：确认 `zones/lab/生物保底.html` 并发改动并决定是否更新 guard 基线；补第三棒回执或确认其豁免；`--out` 逃逸限制可并入后续原型维护。
