# HANDOFF · P-209 第三棒「应用口径一致性」只读复核

- 复核子代理：`verify-第三棒-应用口径`（独立只读，未改任何既有文件）
- 时间：2026-12-29（UTC+8）
- 配套结论：同目录 `findings.md`（实质 5 / 提示 7 / 附带 5，共 17 项；**结论：有条件通过**）

---

## 1. 复核范围（任务指定 5 项）

1. **入口口径**：原型声称的「学情·周报『备考模式』」「解行相应子导航『应试』」、`#exam`、不新增一级导航——到 `应用/` 查导航/路由、hash 冲突、既有 exam 源码与入口注册方式。
2. **契约字段口径**：12 模块在 `exam-modules-contract.draft.json` 的字段对照 `应用/contracts/module-contract.json` v2 的 schema/机检；`build-preview.mjs` 内联 META 的字段保留情况。
3. **数据口径**：“6 节 exam-chain 未接入（0/6）”“question-map/active/needs-repair/题型数/节点数/实验”等 sectionStats 断言回源 `content/exam/`、`content/learning/question-map.json|types.json|node-card.json|section-labs.json`、`content/knowledge/map.json` 抽查。
4. **边界**：“去练/抽题”是否守住不新建题库、不判卷（交 P-203）；诊断矩阵“去错题/回炉未接入（P-204）”是否与应用现状相符。
5. **越权**：prototype 构建/校验脚本是否只读写 prototype 与回执，有无指向 `应用/` 的写操作。

## 2. 结论摘要（详见 findings.md）

- **静态原型/草案层面：通过。** 六节统计独立回源全部一致；exam-chain 0/6 属实；无建题库/判卷/网络请求；写操作仅 `build-preview.mjs:159-160`（写 `--out`，默认 `prototype/index.html`），check 脚本全只读，无写 `应用/`。
- **可直接合入应用层面：不通过（5 项实质）**：
  - Z1「周报·备考模式」位置标错：备考模式是 `#progress`「状态」tab 内默认折叠面板（`progress-status.js:100-101` + `exam-mode.js`），周报在「计划与档案」tab（`progress.js:575-582`）；原型入口是静态文本、未注册，failState 回退 `#knowledge` 与现状 `#progress` 不符。
  - Z2「解行相应子导航『应试』」不存在；最近现役入口是节详情「查本节考法」（`knowledge.js:454/461/471`）→ 学科页「考试」tab（`subtab.exam`，`#/subject/<code>/exam`，`data/subview/exam-*.js`，标题“考试”、资料查阅不进今日推进）。`#exam` 未在 `view-registry.js` staticViews（15 项）注册，未匹配落 `router.js:46` 的 `#missing`；与 `#/subject/<code>/exam` 无正则冲突但属两个入口，关系未交代。`capabilities.json` 是生成物（`build-capability-registry.mjs`），不是手工登记位。
  - Z3 契约只齐 v2 的 11 个必备字段；kind 新增 `module/part/entry`（现役仅 view/frame/zone/subtab/tool/feature）；唯一 view `exam.shell` 缺 `title/route/order/staticRoute/styleSlot`、id 缺 `view.` 前缀；`check-architecture.mjs` 硬编码 56 模块/20 视图/15 静态路由/order 1..20，追加即 FAIL；12 条 `source=应用/src/exam/*.js` 与 `styles/exam.css` 均不存在（`check-architecture.mjs:32-34` 会拦）；`slice` 为扩展字段且与 `stage-pack.js` 中已标 x-deprecated 的 `slice` 同名；视图路径约定为 `src/modules/`。
  - Z4 与现役 `exam-mode.js`/`final-exam.js`/`subtab.exam`/`review-engine.js`+`practice.js` 回炉 tab 重复且无复用/替代说明；stage-pack 双 schema：原型读 P-208 示例 **v0**（`examDate` 对象、`budget.capacityMinPerDay`、scope.core 为节 id），现役 `应用/data/stage-pack.js` 为 **v1**（`window.examDate` 字符串、`budget.defaultMin`、scope.core 为中文节名）；`hero.countdown.js:12-14` 直接接 v1 会显示“未设考试日”，`hero.js:29` 容量行消失（不报错）。
  - Z5 “错题/回炉链接不可用、P-204 证据未接入”以偏概全：现役 `ls-quick error`（`actions.js:321`）、`start-review`（`actions.js:1135`）、`progress-status.js:105-110`、`today-start.js:303`、`learning-palette.js:246`、`practice.js:18-23`「回炉」tab、`review-engine.js` 均在；未接入的是 P-204 候选 `dueQueue`（`回执/P-204/todayPlan-回炉接口对接.md:3` 自述候选、未改应用）与 P-203 正式证据契约（本机 `quiz_attempt` 事件已在产）。

## 3. 关键证据文件（均只读）

### P-209 回执（复核对象）

- `盘点/项目体系/回执/P-209/exam-modules-contract.draft.json`（12 模块；顶层 `entry:#exam` 第 6 行、`navRule` 第 7 行；各模块行号见 findings Z3）
- `盘点/项目体系/回执/P-209/prototype/build-preview.mjs`（数据源 49-58；META 映射 68-93；写操作 159-160；`--out` 逃逸点 25）
- `prototype/lib/runtime.js`（fallback 59-68；缺壳回退文案 122-129）、`prototype/boot.js`（事件委托 31-83，抽题仅 toast 61-62）
- `prototype/modules/exam.entry.js`（面包屑 14-18）、`exam.shell.js`（`id="exam"` 17）、`exam.hero.js`（pass.text 23-28、容量 29、scope 13-22）、`exam.hero.countdown.js`（v0 examDate 12-14）、`exam.hero.next.js`（仅 todayPlan 12-13）、`exam.map.js`、`exam.map.subject.js`（权重/进度未接入文案 41-42）、`exam.map.tree.js`（节点/实验/chain 41-48）、`exam.card.js`、`exam.card.nine.js`、`exam.paper.js`（按钮/disabled 23-31、口径 45/50）、`exam.diagnose.js`（chain 0/6 第 32 行；P-204 文案 39/45）
- `check-p209-prototype.mjs`（入口字符串断言 144-156；无 object Object 333；禁区哈希第 7 项；白名单第三棒回执）、`check-p209-modules-draft.mjs`（required 11；自检范围 11-25）
- 数据：`六科九面样板数据-v0.1.json`、`qj-sx-fx-031-37-nine-faces.v0.json`
- 旁证：`20261229-P209首棒-应试板块方案与九面样板.md:9`（“拟 #exam”）、`20261229-P209模块契约与拿掉检验方案.md:30`

### 应用侧（`学业工作台/应用/`）

- `contracts/module-contract.json`（schema `workbench/module-contract/v2`；顶部字段 note；`subtab.exam` 约 818-839 行；owners/layers）
- `scripts/check-architecture.mjs`（56/20/15/order/视图元数据/source 存在/生成物 24-71）、`scripts/build-architecture.mjs`（viewOf 14-29；生成物 90-95；REQUIRED 57）、`scripts/check-modules.mjs`（FIELDS 244；视图漂移 254-262；脚本顺序 152）、`scripts/build-capability-registry.mjs`（capabilities 生成输入 9-12）
- `src/view-registry.js`（staticViews 15 项无 exam）、`src/router.js`（精确匹配 35；未命中 missing 46）
- `src/modules/progress.js`（tab 571-582）、`src/progress-status.js`（exam 开关/面板 100-101；复习/错题卡 105-110）、`src/exam-mode.js`（导出 123；读 `WB_STAGE_PACK.window.examDate`）、`src/final-exam.js`、`src/actions.js`（ls-quick 321；start-review 1135；examDate 525）
- `src/modules/knowledge.js`（学科子导航 168/490/607；查本节考法 CTA 454/461/471）、`src/modules/practice.js`（MODES 跟课练/回炉/套卷/自由选题 18-23）、`src/review-engine.js`、`src/today-start.js:303`、`src/learning-palette.js:246`
- `data/subview/exam-SX.js`（标题“考试”，资料查阅不进今日推进；其余 5 科同构 `exam-*.js`）
- `data/stage-pack.js`（v1：window.examDate 字符串 14-21；scope 中文 core 22-40；slice x-deprecated 51-52；passLine.section.text 66-74；budget.defaultMin 90）
- `config/capabilities.json`（生成物头部；无 exam/应试/备考）、`contracts/panel-slots.json`（16 组无 exam）、`config/workbench.json`（V4.13 周报、V4.21 subtab.exam 等变更记录）、`index.html`（exam 相关脚本均现役加载）
- `docs/V4总体设计.md:33`、`docs/资源与内容架构.md:62`（“应试”仅为专题矩阵维度，非导航位）

### 内容侧（`学业工作台/content/`）

- `exam/intents/X-INTENT-QJ-SX-FX-031-37.json`、`exam/paths/K-PATH-SX-0001.json`、`exam/skills/K-SK-SX-0001.json`、`K-SK-SX-0002.json`（全库仅 4 个 chain 文件，均属 QJ-SX-FX-031-37）；`exam/format.json`、`contrast.json`、`tables.json`（事实层）；`indexes/exam-chain.v1.json`（存在）
- `learning/question-map.json`（条目键 `secId/status/typeId`；counts.bySection）、`learning/types.json`、`learning/node-card.json`、`learning/section-labs.json`
- `knowledge/map.json`（`subjects[].chapters[].sections[]`，nodes/errors）

### P-204 旁证

- `盘点/项目体系/回执/P-204/todayPlan-回炉接口对接.md:3`（dueQueue 为候选层、未改应用）、`回执/P-204/relearn-path.mjs`（`deriveDueQueue` 198-257、`proposeNextDayPlan` 276-339，据对接稿行号）

## 4. 复现命令（只读，Windows PowerShell / node v22）

```powershell
cd E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209
node check-p209-modules-draft.mjs   # 实测 PASS（12 模块）
node check-p209-prototype.mjs       # 实测 33 PASS / 1 FAIL（F1：zones/lab/生物保底.html 基线变更）

# 六节 question-map 抽查（示例：SX-4-4）
node -e "const fs=require('fs');const q=JSON.parse(fs.readFileSync('E:/高中系统工程/学业工作台/content/learning/question-map.json','utf8'));const es=q.entries.filter(e=>e.secId==='SX-4-4');const s={};for(const e of es)s[e.status]=(s[e.status]||0)+1;console.log(es.length,s);"
# 其余节替换 secId：YW-1-1 / YY-0-2 / WL-3-4 / HX-1-2 / SW-1-2
```

- 路由事实：`应用/src/view-registry.js` 的 `staticViews`；`应用/src/router.js:46` missing 回退。
- 契约闸门：`应用/scripts/check-architecture.mjs`（在 `应用/` 下可跑 `node scripts/check-architecture.mjs`，本次未运行，仅静态读码；其计数断言与当前 56/20/15 实测一致）。

## 5. 不确定项 / 未覆盖

1. **未做浏览器视觉与交互实测**：未启动本地服务/浏览器渲染 `index.html`；结论基于源码阅读、checker 的 Node DOM 桩渲染与只读数据统计。CSS 布局、同心圆角、无障碍、移动端不在本次范围。
2. **未运行 `check-architecture.mjs` / `check-modules.mjs` 本体**（避免在应用目录产生任何副作用；二者为只读校验，但本次仅静态读码确认其断言）。“合入必 FAIL”是依据其硬编码断言与当前契约计数（实测 56/20/15、kinds 六类）的推断，未实际执行。
3. **P-208 示例的契约地位未最终确认**：`回执/P-208/stage-pack.example.v0.json` 是回执示例；现役 `应用/data/stage-pack.js` 为 v1。二者以谁为准、P-208 是否有正式 v2 契约，需 P-208/总装裁定；本复核只确认“结构不兼容且原型消费 v0”。
4. **未逐行读** `应用/data/subview/exam-*.js` 其余 5 科（仅 `exam-SX.js` 头部与契约登记）、`content/exam/format|contrast|tables.json` 全量内容；只确认存在、体量与被 `subtab.exam` 引用的关系。
5. **`应用/zones/lab/生物保底.html` 的改动内容未查**（超出 P-209 范围，且属并发修改）；F1 仅报告 checker 哈希差异事实，不判断该改动正确性，也未更新 `guard-baseline.json`。
6. **第三棒正式回执 md 缺失**（F3）：若 `20261229-P209第三棒-应用层竖切草案.md` 已在他处或由主代理稍后落盘，其口径声明可能与本复核所据 prototype/ 实物有出入，需对照。
7. **应用目录体量大（约 9811 文件）**，采用 Grep + 定向 Read，未全树通读；“无其他 exam 入口/规划位”的结论限于 `src/`、`config/`、`contracts/`、`data/subview/`、`index.html`、`docs/` 的关键词检索（`exam/应试/备考/#exam`）。`data.js` 为压缩单行，检索时以 `!data.js` 排除并改用 `view-registry.js`/契约/源码模块交叉验证；若 `data.js` 内藏路由文案，未逐字核验（现有路由以 `WB.ARCH.staticViews` 为唯一来源，不影响 `#exam` 未注册结论）。
8. 未核查 `content/indexes/exam-chain.v1.json` 与 4 个 chain 文件的字段一致性（仅确认存在与归属题）；T6 的“全库仅 1 条 chain”基于 `content/exam/` 目录文件清单与六节/六题零命中检索。

## 6. 给主代理（OrganizerAgent）的接续建议

- 本目录仅含 `findings.md`、`HANDOFF.md`，未改任何其他文件；可直接将 Z1–Z5 转 P-209 第三棒作者修订（入口表述、契约视图字段与合入清单、stage-pack 适配、P-204 文案），修订后建议重跑 `check-p209-prototype.mjs` 并由应用主线确认 F1 基线。
- 若主代理需要，可在不写 `应用/` 的前提下补做：`check-architecture.mjs` 只读运行留证、浏览器截图实测、`data.js` 定向检索。
