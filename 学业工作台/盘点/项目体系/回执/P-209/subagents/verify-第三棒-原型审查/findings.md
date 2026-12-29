# P-209 第三棒（应用层竖切草案 · 静态原型）只读独立复核 findings

- 复核日期：2026-12-29（基准日按任务书取 2026-12-29）
- 复核人：verify-第三棒-原型审查（子智能体，只读）
- 复核对象根：`E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\prototype\`
- 配套脚本：`回执\P-209\check-p209-prototype.mjs`
- 契约/数据：`回执\P-209\exam-modules-contract.draft.json`、`六科九面样板数据-v0.1.json`、`qj-sx-fx-031-37-nine-faces.v0.json`、`回执\P-208\stage-pack.example.v0.json`、`回执\P-201\todayPlan.example.json`
- 旁证源：`content\learning\{question-map,types,node-card,section-labs}.json`、`content\knowledge\map.json`、`content\exam\intents|paths|skills\`、`应用\contracts\module-contract.json`、`应用\src\exam-mode.js`

## 结论

**有条件通过（无实质/阻断问题；提示 11 条、附带 9 条，合计 20 条）。**

- 未发现编造数据、数字与源不符、gap 未如实显示、模块越权直接调用、prototype/guard 覆盖范围内的禁区写入等实质问题。
- 机检复跑（两次，均为实跑）：
  - 首次（约 13:47–13:49，早于 13:50 并发构建）：`node 回执/P-209/check-p209-prototype.mjs` → **34 PASS / 0 FAIL**。
  - 末次（14:01 交付前）：**33 PASS / 1 FAIL**，唯一失败为 guard 哈希用例，原因是 13:50–13:57 另一并发窗口执行移动/桌面构建写入 `应用/`（详见验收点 7 与 B3）；**全部 P-209 原型/数据/drop-sim/既有回执断言仍 PASS**，与本原型棒无关，本复核未重取基线、未改任何文件。
- 条件（均为"回执说明/转办"或低成本文案修订，不要求数据返工或重做原型）：
  1. 主棒在第三棒回执中对 **T1 结构分组口径、T6/T8 契约交互占位、T7 拿掉检验覆盖缺口、B3 并发写入归属** 逐条说明或转 P-300/P-204/P-205/总装；
  2. T2/T3/T4/T9 为低成本可见文案/样式问题，建议合入 P-300 前修掉；
  3. 若组织方验收严格要求"一题九面卡与三矩阵同处底带"，则 **T1 升级为合入前必改（调整 shell 带序/分组容器）**；按契约草案"三带＝Hero/六科同构/按需展开"的口径则当前实现可接受。

问题数：**实质 0｜提示 11（T1–T11）｜附带 9（B1–B9）**。

---

## 一、验收点逐项结论

### 验收点 1：12 模块与契约一一对应、导出、failState、调用纪律 —— 通过（1 条附带 B4 之外的说明见下）

- `prototype/modules/` 下恰有 12 个文件，id 与 `exam-modules-contract.draft.json` 的 12 个 `modules[].id` 完全一致：`exam.shell / exam.entry / exam.hero / exam.hero.countdown / exam.hero.next / exam.map / exam.map.subject / exam.map.tree / exam.card / exam.card.nine / exam.paper / exam.diagnose`。
- 每个文件均为 IIFE + `ExamProto.register({id, render, failState, retire})`；`check-p209-prototype.mjs` 逐项断言 `render` 为函数、`failState` 与契约字符串逐字相等（脚本"12 模块契约对齐"用例）。
- 调用纪律：全目录 grep `EXAM.get(`、`ExamProto.get(`、`\.render\(`、`require(`、`module.exports`、ES `export` **均 0 命中**；子块一律经 `ctx.renderChild(id, payload)` 挂载（`exam.shell.js:19-23`、`exam.hero.js:31-34`、`exam.map.js:14-16`、`exam.map.subject.js:21-23`、`exam.card.js:33`）。`exam.hero.countdown.js` 仅调用运行时纯工具 `ExamProto.daysBetween`（日期计算，非模块调用），不构成越权。
- 说明（附带性质，不计问题）：当前无 ES module `export`，导出方式是全局注册表，这是自包含内联静态原型的合理选择；契约 `source` 拟落 `应用/src/exam/*.js`，P-300 合入时需改为标准模块语法并接真实路由。

### 验收点 2：离线可预览、三带结构、Hero/中带/底带与九面折叠 —— 功能通过；结构分组见 T1

- 离线：对 `index.html` 原始文本独立扫描，`<script src=>` 0、`<link href=>` 0、`http(s)://` 0、`fetch(` 0、`XMLHttpRequest` 0、`<img src=>` 0、`<nav>` 0；CSS/JS/数据全部内联（数据在 `window.__EXAM_DATA__`，构建时 `<` 转义为 `\u003c`，无 `</script>` 注入面）。双击 file:// 应可直接打开（未做真机浏览器实测，见 HANDOFF 不确定项）。
- Hero：倒计时 `27` 天（`exam.hero.countdown.js`；2026-12-29→2027-01-25，经 calculator 独立复算为 27 天；区间 2027-01-19/01-29 对应 21/31 天，与 `stage-pack.example.v0.json` 一致）；"今天先做一件事"读 P-201 `todayPlan.items[0]`（读课本 4.4 + 例题，10 分钟，理由 R3）。
- 中带：六科同构卡 6 张，`data-section` 依次为 YW-1-1 / YY-0-2 / SX-4-4 / WL-3-4 / HX-1-2 / SW-1-2，与任务书一致。
- 底带三矩阵：能力/错因/缺题均为 `<details>` 折叠（`exam.diagnose.js:28/42/65`），缺题矩阵默认 `open`，能力/错因默认折叠；筛选器可按科过滤（实测 WL-3-4 时缺题 3 行、gap 明细 3 条、错因 1 行、能力 1 行）。
- 一题九面卡：默认渲染 SX-4-4，9 个 `<details class="face">` 按 `faceOrder` 逐面可展开；WL-3-4 切换后 7 面 filled + 2 面 gap，gap 面默认展开、显示"⚠ 缺口（status: gap；text 为空，refs 为空）"且无答案正文（`exam.card.nine.js:34-45`），未编造。
- 结构偏差：见 **T1**（DOM 实为 5 个并列 band，九面卡不在诊断底带容器内）。

### 验收点 3：不新增一级导航、入口文案口径 —— 通过（运行时接线见 T8、B4）

- `index.html` 无 `<nav>`、无导航注册脚本；`exam.entry.js` 只渲染一行面包屑文案：`学情 · 周报 ｜ 备考模式` 与 `解行相应 ｜ 应试`，并注明"不新增一级导航（入口注册归 P-300/主线）"。
- 全文无新增一级导航项；`__EXAM_META__.navRule` 与契约 `navRule` 一致。
- 局限：入口为静态文案，无真实跳转/注册/失败回退行为（T8）；与真实 v2 契约既有 `subtab.exam`、`exam-mode.js` 的归并见 B4。

### 验收点 4：六科同一组件同结构只换数据 —— 通过

- 六张卡由同一个 `exam.map.subject` 渲染，卡内章节树由同一个 `exam.map.tree` 渲染；无任何按学科 id 分支的六套 UI（grep 学科码仅出现在数据与测试断言中）。
- 差异全部来自数据：徽标（9/0、9/0、9/0、7/2、9/0、9/0）、薄弱信号代理文案、题量/题型/实验/易错数。组件内唯一的条件分支是通用状态（gap>0 / count=0 / needs-repair>0 / 无显性缺口，`exam.map.subject.js:27-31`），不是学科特判。

### 验收点 5：数据真实性（页面数字/文字 vs 源 JSON，并抽查 content 五源）—— 通过，无编造

**(a) 六科 sectionStats 与 content 五源全量比对（node 独立复算，非引用 check）：**

| 节 | question-map（六JSON / 源 entries） | types（六JSON / types.json） | 节点卡（六JSON / node-card.json 键数） | 实验挂接（六JSON / section-labs.json） | knowledge/map 节点·易错（六JSON / map.json） |
|---|---|---|---|---|---|
| YW-1-1 | 0 / 0（无 byStatus） | 未定义 / 无此节 | 0 / 无节键 | [] / [] | 7·3 / 7·3 |
| YY-0-2 | 0 / 0 | 未定义 / 无此节 | 0 / 无节键 | [] / [] | 7·4 / 7·4 |
| SX-4-4 | 38；active29、nr9；T1=2/T2=11/T3=9/T4=12/T5=4 —— 与 entries 复算完全一致 | 5 类 / 5 类（T1–T5 名称一致） | 7 / 7 键且均有卡 | [] / [] | 7·4 / 7·4 |
| WL-3-4 | 7；active0、nr7；T1=1/T2=4/T3=2 | 3 类 / 3 类 | 0 / 无节键 | ["WL-06"] / ["WL-06"]（note 为"验证力的平行四边形定则"，一致） | 0·4 / 0·4 |
| HX-1-2 | 9；active0、nr9；T1=3/T2=1/T3=5 | 3 类 / 3 类 | 8 / **8 键，其中 3 个为空数组**（见 T4） | ["HX-LAB-1.2","HX-LAB-1.3"] / 同 | 8·4 / 8·4 |
| SW-1-2 | 5；active0、nr5；T1=3/T2=1/T3=1 | 3 类 / 3 类 | 0 / 无节键 | ["SW-01"] / ["SW-01"] | 0·4 / 0·4 |

- 易错条数：诊断错因表六行 3/4/4/4/4/4，与 `content/knowledge/map.json` 各节 `errors.length` 一致；树脚"节级易错 N 条"同口径。
- 缺口：六科 `gaps.length` = 3+3+2+3+4+4 = **19**；渲染输出恰有 19 个 `data-gap-id`，缺题矩阵六行计数 3/3/2/3/4/4，与源一致。
- 九面徽标：六科"有据/缺口"= 9/0、9/0、9/0、**7/2**、9/0、9/0，合计 **52 filled / 2 gap**；2 个 gap 均在 WL-3-4（处理路径、核心判断依据），页面如实显示空 text/空 refs 与"待 P-402 补答案解析"，无代填。
- 倒计时/阶段包：`stage-pack.example.v0.json` 的 examDate 2027-01-25、status=`estimating`、estimated=true、expectedRange 2027-01-19—2027-01-29、phase/name、scope（SX/WL/HX/SW，HX/SW core/safe 为空数组）、passLine 文本、capacity 30 均按源渲染（重复文案见 T2/T3，范围口径见 T5）。
- todayPlan：date 2026-12-27、items 2 条（标题/分钟/reasonCode R3/dueAt 18:00）与 `todayPlan.example.json` 一致；页面明确标注"示例数据，非今日实时"（`exam.hero.next.js:49`）。

**(b) 样板题/引用实体抽查（均真实存在，无悬空编造）：**

- `TEXTBOOK-SX-57`：question-map 中 status=active、typeId=SX-4-4-T2、level=A；`content/quiz/banks/textbook-SX.json` 该题 hasAnswer/hasSolution=true，答案与九面文本一致。
- `TEXTBOOK-WL-143`：question-map 中 needs-repair，statusDefects=missing-answer;missing-solution，typeId=WL-3-4-T1；`textbook-WL.json` 实测 hasAnswer=false、hasSolution=false，与 WL 两面 gap 及 G02 描述一致。
- `content/quarantine/quiz/deepen-KK.v1.json` 的 `items[57]`（阈值/单调/最值）、`[28]`（共点力平衡）、`[40]`（离子反应）标题与六科九面引用逐字对应（零基下标无错位）。
- `QJ-YY-YD-002-01`：在 `content/quarantine/quiz/quiz.json` 的 `questions[]` 中以 **`no` 字段**（非 id/questionId）存在，ans=C，exp 与 YY 处理路径面文本一致；初查用 id 字段未命中系字段名差异，非悬空引用。
- `QJ-SX-FX-031-37` 在 quiz.json 存在；`content/exam/intents/` 仅 `K-INTENT-QJ-SX-FX-031-37.json` 1 个，`paths/` 仅 K-PATH-SX-0001、`skills/` 仅 K-SK-SX-0001/0002，故六科 `intentForSample=false`、树与诊断显示"待 P-206"属实。
- 能力矩阵：只展示"题型定义数（types.json 实测）"与"exam-chain 接入状态"，能力得分/掌握度区域为空态文案（"未接入 P-203 客观题证据，不生成能力分"），**未编造能力数据**。

### 验收点 6：拿掉检验是否真的"拿掉不塌"、drop-sim 是否有效 —— 基本通过；覆盖口径缺口见 T7

- 复跑 `check-p209-prototype.mjs`：12 个模块逐个在 vm 中"不加载该模块"后 `renderPage`，每个都断言出现 `data-fallback="<id>"` 占位与"失败态"文案，且其余 band 与真实数据仍在（`exam.shell` 拿掉时按设计回 `#missing` 整页，脚本单独分支处理，`check:322-347`）。模拟在注册表层面是真实的缺模块路径，不是空跑。
- `drop-sim/` 3 个产物（`index-drop-exam.card.nine.html`、`index-drop-exam.map.subject.html`、`index-drop-exam.hero.next.html`）由 `build-preview.mjs --drop=` 真实剔除模块生成；我独立比对：三者均**不含**被删模块源码、其余 11 个模块 + runtime + css + boot 逐字在内、内联数据块与 index.html 完全相同、meta `dropped` 与横幅 `data-dropped` 正确，无陈旧产物。
- 局限：契约 retire 的"单科移除"语义、render 抛错路径未覆盖，见 **T7**。

### 验收点 7：禁区未改、guard v2 留痕、脚本写入面 —— 通过；并发归属与可复算性见 B3

- 复跑 check 的 guard 用例（`check:421-434`）PASS；我另用 sha1(前16位) 独立抽验 `应用/contracts/lab-modules.json`、`盘点/项目体系/项目总表.json`、`content/learning/question-map.json`、`法/AI-入口.md`，与 v2 基线全部 MATCH。
- 时间线扫描（2026-12-29 13:35–13:50，覆盖本棒文件写入区间 13:40:05–13:45:23）：`content/`、`法/` **零文件修改**；`应用/` 仅 `contracts/lab-modules.json`（13:41:01，33687B，与基线 `superseded.note` 记录一致）；`项目总表.json` 不在变更列表（同目录 `项目总表.md` 13:43:38 被主窗口治理更新，属另一文件）。
- 写入面：`prototype/` 内仅 `build-preview.mjs` 使用 fs 写，且只写 `--out`（默认 `prototype/index.html`；drop-sim 为显式 `--out`）；`runtime.js`/`boot.js`/12 模块为浏览器代码，无 fs；`check-p209-prototype.mjs` 全文无 `writeFile/appendFile/mkdir/rmSync/unlink`（grep 实证）。未发现本棒脚本写 prototype 之外。
- `guard-baseline.json` v2 留痕：`schema=p209-guard-baseline/v2`，`takenAt=2026-12-29 13:44:02+08:00`；`superseded` 保留 v0 时间 `2026-12-29T05:39:50Z`（北京 13:39:50）、v0 应用根聚合摘要 `appDigestV0`、以及"13:41:01 并发窗口修改 lab-modules.json（33687B）非本棒写入、v2 重取"的说明。合理性与未决项见 **B3**。
- **复核尾声并发写入事件（13:50–13:57，末次复跑时暴露）**：v2 基线之后，另一并发窗口执行移动/桌面构建，`应用/` 相对基线新增 7、变更 9（`content/`、`法/` 0 变化，`项目总表.json` MATCH）：
  - 构建产物 `应用/desktop/build/web-runtime/`：新增 6、变更 6（index.html、src/app.js、src/data.js、data/quiz/*、data/subview/grammar.js、assets/figures/*、runtime/health.* 等，mtime 13:56:46–13:57:14，含 `web-runtime-freshness.json` 13:57:14）；
  - 源树 4 个非产物文件：新增 `应用/守中致通-手机版.html`（13:52:58），变更 `应用/scripts/build-mobile.ps1`（13:52:52）、`应用/zones/lab/实验目录.html`（13:52:37）、`应用/zones/lab/生物保底.html`（13:50:21）。
  - 该批写入与 P-209 原型无任何代码路径关联（prototype 不写 `应用/`，check 只读），但导致 check 末次运行 guard 用例 FAIL（33/1）。这是**并发构建窗口的正常落盘撞上"全量递归哈希 应用/"的守护口径**，不是原型棒越权；是否为授权的手机版/桌面构建请总装/P-300 确认，基线重取由主对话决定（本复核无权改 guard-baseline.json）。

---

## 二、提示问题（T1–T11）

### T1【结构口径】九面卡与三矩阵不在同一"底带"，DOM 实为 5 个并列 band
- 位置：`prototype/modules/exam.shell.js:19-23`（band 顺序 hero → map → **card → paper** → diagnose）；`prototype/styles/exam.css:59` 注释亦自述"三带 + 卡 + 练习"。
- 现象：任务书验收口径为"底带三矩阵折叠（能力/错因/缺题）+ 一题九面折叠卡"；实现中九面卡（`exam.card`）与练习入口（`exam.paper`）独立成带，位于中带与诊断底带之间，诊断三矩阵在最后，且 card/paper/diagnose 之间无共同"底带"包裹容器。
- 判定：功能齐备且均可折叠，契约草案 `exam.shell.acceptance` 写的是"三带（Hero/六科同构/按需展开）均挂载"，card/paper/diagnose 可归入"按需展开"，故**不构成功能缺失**；但与任务书字面分组不一致。
- 建议：主棒在回执明确"三带＝Hero/六科/按需展开区（含卡、练习、诊断）"的口径；若验收要求视觉上"底带＝三矩阵＋九面卡"，则 P-300 合入前调整 shell 带序或加底带分组容器（注意移动后 `data-band` 断言与 check 用例需同步）。

### T2【可见文案重复】倒计时状态显示"估算（估算）"
- 位置：`prototype/modules/exam.hero.countdown.js:28`（`status==='estimating'` → 文案"估算"）与 `:34`（`ed.estimated ? '（估算）'` 再次追加）；数据源 `回执/P-208/stage-pack.example.v0.json:14-15`（`"status":"estimating"` 且 `"estimated":true`）。
- 实测渲染：`状态 估算（估算）`。
- 建议：二选一——状态映射为"预估"或去掉 `estimated` 后缀；或在 status 已是估算语义时不再追加括号。

### T3【可见文案重复】阶段显示"高一上期末（高一上期末）"
- 位置：`prototype/modules/exam.hero.js:26`（`'阶段：' + sp.name + (sp.phase ? '（' + sp.phase + '）' : '')`）；源 `stage-pack.example.v0.json:4-5` 的 `name` 与 `phase` 同值。
- 建议：name 与 phase 相同时不重复加括号（或源数据区分"阶段名/阶段码"，但本轮不改 P-208 源）。

### T4【数据口径/文案】HX-1-2"节点卡 8 个"实为 8 个节点位、其中 3 个空卡，树行未区分
- 位置：`prototype/modules/exam.map.tree.js:41`（`节点卡 ' + stats.nodeCardNodes + ' 个`）；`六科九面样板数据-v0.1.json:749`（HX `"nodeCardNodes": 8`）；源 `content/learning/node-card.json:41,42,49`（"电离方程式""自由移动的离子""原子守恒与电荷守恒"均为 `[]` 空数组，8 键中仅 5 个有卡）。
- 说明：计数本身与源键数一致、非编造，且 HX 缺口 G04 已书面说明 3 个空卡；但树行"节点卡 8 个"易被读成 8 张已填充卡片。SX-4-4 为 7 键 7 卡，无此歧义。
- 建议：树行改为"节点位 8（有卡 5 / 空卡 3）"或"节点卡 5 张（另 3 节点待补）"，与 G04 口径一致。

### T5【口径说明】考试范围仅 4 科且 HX/SW 为空，页面未解释与六科卡的关系
- 位置：`prototype/modules/exam.hero.js:13-22`（直接渲染 `stagePack.scope.sections` 的键，实测仅 SX/WL/HX/SW；HX、SW 的 core/safe 均为 `[]`，渲染"核心 — · 保险 —"；YW/YY 不出现）；源 `stage-pack.example.v0.json:19-26`。
- 说明：忠实于 P-208 示例包，非编造；但同页中带是六科卡（含 YW-1-1、YY-0-2），顶带"考试范围"却只有 4 个学科码且两科为空，缺少"六科卡＝九面样板覆盖；考试范围以 P-208 阶段包为准（示例包仅覆盖 SX/WL/HX/SW，HX/SW 范围待补）"的说明，易误读为 YW/YY 不考或 HX/SW 无范围。
- 建议：范围区加一行来源/口径注记（静态文案即可），空数组显式标"待 P-208 补"而非仅"—"。

### T6【契约覆盖】"换一个"仅按 items 顺序轮换，未实现契约的"按权重→薄弱→到期重新排序"
- 位置：`prototype/modules/exam.hero.next.js:32`（`nextIndex % items.length` 顺序取条）、`:49`（页内已如实标注"换一个按 items 顺序轮换"）；事件处理 `prototype/boot.js:35-39`。
- 契约：`exam-modules-contract.draft.json` 中 `exam.hero.next` 的 role 为"按权重→薄弱→到期排今天先做哪题，可换一个/先不做"。
- 判定：静态原型无 P-204 dueQueue/薄弱证据，顺序轮换是合理降级且已在 UI 标注，不构成欺骗；但契约的"排序"能力未演示，建议第三棒回执明确降级为"顺序轮换占位，排序归 P-204/P-300"，避免验收时被当作已实现。

### T7【检验有效性】拿掉检验与契约 retire 的"单科移除/渲染抛错"口径存在缺口
- 位置：`check-p209-prototype.mjs:322-347`（模块级 drop 循环）；契约 retire：`exam.map.subject`"map 中移除单科行，其余五科仍显示"、`exam.map.tree`"移除树零件，学科行与去练仍可用"。
- 三点：
  1. **共享组件删除 ≠ 单科移除**：drop `exam.map.subject` 后，`exam.map.js:14-16` 对六科逐科 `renderChild('exam.map.subject')`，六行全部变 fallback；check 该用例只断言 hero/map/diagnose 三个 band 与 SX-4-4 字符串仍在，**未断言"其余五科仍显示"**。契约描述的"移除单科行"场景在当前架构下没有对应模拟（模块是共享的，无法只删一科）。
  2. **单科空态分支不可达、未测**：`exam.map.subject.js:13-15` 的 `if (!subj)` 空态分支，在 `exam.map.js` 始终传入 subject 对象的装配下不可达；check `:275-281` 的"缺科数据"用例是从六科数组删一科（测 map 层 5 张卡），并未触发 subject 组件的 null 分支。
  3. **render 抛错路径未测**：`prototype/lib/runtime.js:112-116` 有 try/catch 并渲染 `data-fallback` 的 render-error 变体，但 drop 测试只覆盖"模块未注册"（not-loaded），未强制模块 `render` 抛异常。
- 建议：补两类用例——(a) 数据层单科缺失时 map 其余五科与该科空态；(b) stub 一个 render 抛错模块验证错误占位与其余带。若认可"模块级拿掉"即本期检验口径，建议在回执说明并修订契约 retire 措辞，避免"单科"歧义。

### T8【契约/接线】`exam.entry` 的"可进 #exam / 失败回退 #knowledge 并 console.error"仅有声明，无运行时实现
- 位置：`prototype/modules/exam.entry.js:9`（failState 字符串）；全 prototype grep `console.error|#knowledge|location.hash` 仅命中 build-preview 的 node 报错与该 failState 文本，浏览器运行时无任何入口注册、hash 路由或 `#knowledge` 回退接线（`runtime.js` 只有 `#missing` 兜底页）。
- 判定：第三棒是回执内静态原型、写权在 P-300，不接真实导航符合边界；但验收点 3"入口是否只写成……"的答案是"只写成文案"，契约 entry 的进入/回退行为在本产物不可演示。建议回执明确"入口注册与回退归 P-300，本棒仅出文案与契约"。

### T9【界面硬规则】同心圆角：hero-cell/diag-box 实际内距 12px，圆角仍为 8px，与公式不符
- 位置：`prototype/styles/exam.css:60-65`（`.exam-band` r=16、padding=8）；`:74`（`.exam-hero{padding:4px}`）+ `:77`（`.hero-cell` r=8）；`:173`（`.exam-diagnose{padding:2px 4px}`）+ `:176`（`.diag-box` r=8）。
- 计算：hero-cell 到外带边缘的距离＝band padding 8 + hero padding 4 = **12px**（若计 1px border 约 13px），按"内圆角＝外圆角−边距"应为 **4px（含 border 约 3px）**，实际 8px；diag-box 水平方向同理（8+4=12）。`.exam-subject`（:108）、`.exam-card`（:135）、`.exam-paper`（:164）为 band 直接子级，inset=8、r=8，符合公式；`exam.css:3` 注释"16−8=8"未计入 `.exam-hero/.exam-diagnose` 的中间层 padding。
- 建议：P-300 合入前按公式统一（要么把中间层 padding 去掉使 inset=8，要么把内层 r 改为 4px 量级），并同步 CSS 头注释。视觉影响小，但属用户明确的同心圆角硬规则。

### T10【信息架构】19 条缺口、52/2 总量未在页面汇总上屏
- 位置：`prototype/modules/exam.diagnose.js:65-78`（缺题矩阵仅逐行计数与明细列表）、`exam.map.subject.js:34-38`（仅每科徽标）；`六科九面样板数据-v0.1.json` 的 `summary` 字段无任何模块读取（grep `.summary` 在 modules 下 0 命中）。
- 实测：渲染 HTML 中无"19 条""共 19""52"等汇总文案；总量只能由 19 个 `data-gap-id` 与六枚徽标相加得到。
- 判定：数字本身全部正确（见验收点 5），不构成数据问题；但任务验收口径把"19 条缺口、52 filled/2 gap"作为对照总数，用户/验收者无法一眼看到总量。建议在缺题矩阵标题或顶带加"共 19 条缺口（52 面有据 / 2 面缺口）"汇总，数据直接取 `six.summary`。

### T11【文案/日期】倒计时基准日（12-29）与 todayPlan 示例日期（12-27）并存，缺少就近提示
- 位置：`exam.hero.countdown.js:38`（"基准日：2026-12-29（浏览器当日）"）与 `exam.hero.next.js:49`（"date 2026-12-27；示例数据，非今日实时"）。
- 判定：两处均有日期披露，不算误导；但同屏两个日期相差 2 天，"今天先做一件事"实际是 12-27 的示例任务，建议在今日一件事卡片标题就近加"示例日 12-27"徽标，避免用户误以为任务已过期。

---

## 三、附带问题（B1–B9，不阻断）

### B1【校验脚本】:238 断言存在短路弱点；`digestOf` 为死代码
- `check-p209-prototype.mjs:238`：`assert.ok(pageHtml.includes('2027-01-25') && pageHtml.includes('estimating') === false || pageHtml.includes('估算'));` 因 `||` 右侧恒为真倾向，即使渲染输出了英文 `estimating` 也可能通过（当前实测渲染无该英文，状态已映射为"估算"，故未造成误报）。建议改为先断言"不含 estimating"再断言"含估算"的两个独立 assert。
- `digestOf` 定义于 `check:368`，全文件无调用（grep 仅 1 处命中＝定义行）；v0 基线记录的 `appDigestV0`（sha256 聚合摘要）无法用当前脚本复算。建议删除或在 guard 用例中启用。

### B2【校验覆盖】guard 守护根与"零改动"命名的边界
- `check:421` 用例名"应用/ content/ 法/ 项目总表.json 零改动"未注明"自 v2 基线 13:44:02 重取起"；v0→v2 之间 `lab-modules.json` 确有变更（见 B3）。
- `check:425` 仅哈希 `应用/ content/ 法/ 盘点/项目体系/项目总表.json` 四根；未覆盖 `回执/P-201`、`回执/P-208` 等数据源回执、`状态/`、`调度/`、其他项目回执。4 个内联 JSON 源（stage-pack/todayPlan/六科/qj）靠"内联数据与当前源深等"间接防漂移（check 数据用例），但 P-201/P-208 的 md 契约与其他目录改动不在守护内。与本棒"只写 prototype + check"的边界相比可接受，建议在回执写明守护范围。另：`应用/` 全量递归哈希包含 `desktop/build/` 等易变构建产物，13:50–13:57 并发桌面/手机构建即令 guard 用例 FAIL（见验收点 7），建议守护口径排除 dist/build 产物或对构建目录单独基线，避免正常打包被误判为禁区改动。

### B3【guard 留痕】v2 重取合理但"仅 lab-modules 变更"不可独立复算，具体写入窗口未记录
- 与留痕一致的实测：`应用/contracts/lab-modules.json` 当前 mtime=2026-12-29 13:41:01、33687B、sha1 前16=`7da17febc2a4e967`，与 v2 基线 MATCH；文件内容 `schema=lab-modules/v3`、`updated=2026-12-29`，规模 modules=55/support=45 与 P-400 盘点一致，但 **pages=16（P-400 2026-12-27 盘点为 10）**，说明是实质性内容更新而非单纯触碰时间戳。
- 无证据表明为本原型棒写入：prototype 全目录不引用 `lab-modules.json`（grep 0）；构建/运行/校验脚本无该路径写操作；13:35–13:50 扫描中 `content/`、`法/` 零修改，`应用/` 仅此一文件，`项目总表.json` 未变。时间线显示该时段 P-203（13:40:36–13:43:34）、P-205（13:37–13:42，含 merged v1.1 与 13:42:57 回执）、P-208/P-210 等多窗口并发写盘，P-200 第十八次接力回执（13:49:05）也记载主窗口在活动且声明"未改 应用/、content/、法/、项目总表.json"；`lab-modules.json` 属实验室线契约（`调度/P-310.md`、`调度/P-311.md`、`接力入口/实验室.md` 指向 v3）。
- 未决：基线 `superseded` 只存 v0 应用根聚合摘要，未存 v0 逐文件哈希与被改文件旧副本，因此"其余根 digest 与 v0 一致、仅 lab-modules 一个文件变更"第三方无法独立复算；note 也未写具体写入窗口/进程（P-205 回执全文未提及该文件）。建议总装向实验室线（P-310/P-311 或主窗口）核实 13:41:01 的写入并在 P-200 台账补记，同时后续基线保留被替换文件的哈希清单或副本。

### B4【契约对齐·转 B/P-300】草案与真实 v2 模块契约的注册字段/枚举差异，且存在既有 `subtab.exam` 与备考模式需归并
- 草案 `exam-modules-contract.draft.json` schema=`workbench/exam-module-contract-draft/v0`，12 模块含 id/kind/name/role/source/style/data/acceptance/owner/layer/slot/entry/failState/retire/version/slice 共 16 字段；`kind` 枚举为 `view/module/part/entry`，`layer` 用 S2/S3/S4，`slice=P0` 为草案扩展；**无** v2 注册所需的 `title/route/order/staticRoute/styleSlot/staticOrder`（实测 12 模块均无）。
- 真实 `应用/contracts/module-contract.json`（schema `workbench/module-contract/v2`，version 6.1.0-M5D179，56 模块）：`kind` 枚举为 `view/frame/zone/subtab/tool/feature`（无 module/part/entry），layer 为 S1–S6 架构层；含 title/route/order/staticRoute/styleSlot/staticOrder 等字段。草案 note 称"对齐 v2 字段口径"，仅在共有字段层面成立，合入需做枚举与字段映射（P-200 第十八次接力回执第 25 行已说明"B 口径复核"在查 `subtab.exam`、`kind/layer/slice/route-title-order` 偏差，本条仅提供只读旁证，不替代 B 复核）。
- 命名/入口碰撞：v2 已有 `subtab.exam`（"考试视图"，entry `index.html#/subject/SX/exam`，事实源 `content/exam/{format,contrast,tables}.json`，见 `module-contract.json:819` 与 `应用/data/module-contract.js`）；应用内已有备考模式实现 `应用/src/exam-mode.js:68`（"备考模式 · 大考倒计时"，由 `#progress` 学情进入，`final-exam.js:194` 有跳转）。原型的 `#exam` 应试总装与二者的路由、菜单、倒计时能力存在归并/复用问题，P-300 落地前需明确"应试总装"是新 subtab、替换 `subtab.exam`，还是并入既有备考模式，避免两个 exam 入口与两套倒计时。

### B5【数据层继承】verify-A 13 项 / verify-B 10 项遗留，原型原样呈现
- 第二棒数据复核（`subagents/verify-A-语英数/findings.md`、`verify-B-物化生/findings.md`）登记的 evidenceLevel/refs/措辞问题，在当前 `六科九面样板数据-v0.1.json`（revisedAt 2026-12-29 复核修正回写）中已回写其中 5 项为 `mixed`：YY-0-2 处理路径、SX-4-4 考察方向、WL-3-4 考察方向、HX-1-2 涉及概念、SW-1-2 涉及概念（本次逐字段核对属实）。
- 其余 refs 冗余、措辞推断、P10 `card-brief.json` WL-GN-065 secId 误标等遗留项未在本棒修改（本棒边界也不应改数据）；原型九面徽标会直接展示 evidenceLevel，建议主棒在回执注明"数据层遗留以 verify-A/B findings 为准，转 P-402/P-206/数据维护"。

### B6【集成占位清单】静态原型中为 toast/静态文本的未来链路（UI 已标注，转后续棒）
- 抽题/练习：`exam.paper.js:24-29` 按钮在无 active 题时禁用，有题时点击仅 toast"原型不执行真实抽题"（`boot.js:61-62`），未接 P-203 判分；
- 诊断"点开错题/回炉"：`exam.diagnose.js:45` 明示待 P-204 证据，无跳转；
- 章节树：`exam.map.tree.js:33-49` 仅 `<details>` 层级展开，节/知识点/题型为文本，不可跳到学习节/题/实验（实验仅显示 id 文本）；
- 来源引用：`exam.card.js:37` 的 `sourceRefs` 渲染为 `<code>` 文本而非可点链接；
- 九面卡仅渲染当前选中节（默认 SX-4-4），其余五科需点学科卡/树按钮切换，无"六科九面同屏"。
- 以上均符合"不补题、不接真实判分"的静态草案边界，列出供 P-300/P-203/P-204/P-205 排期。

### B7【项目状态】项目总表 P-209 状态滞后
- `盘点/项目体系/项目总表.json:1621` P-209 `status="待启动"`，而 `状态/P-209.json` 为"进行中（P-200 第十七次接力·第二棒收口）"；总表归总装维护，本轮禁区未改（哈希 MATCH），建议总装在第三棒收口时同步。

### B8【回执时序】第三棒正式回执尚未落盘，check 已预留文件名
- `回执/P-209/` 顶层当前无 `20261229-P209第三棒-应用层竖切草案.md`（仅有第一/二棒回执与 check 脚本等 10 个既有文件）。`check-p209-prototype.mjs:438` 白名单已预留该文件名；主棒写入时文件名须与白名单**完全一致**，否则 `:440` 既有文件列表断言会 FAIL（文件本身已在白名单内，不会因新增而失败）。

### B9【构建时序】check 脚本 mtime 晚于产物，已独立排除"产物陈旧"
- 时间戳：`index.html` 与 3 个 drop-sim 均为 13:44:35（构建 meta `builtAt=2026-12-29T05:44:35Z`），`guard-baseline.json` 13:44:02，`check-p209-prototype.mjs` 13:45:23（晚 48 秒）。
- 本次复核已独立验证 index 内联的 12 模块/runtime/css/boot 与磁盘文件逐字一致、drop-sim 与当前源码一致、复跑 34/34 PASS，可排除"构建后改脚本放水"或"产物陈旧"的实质风险；建议主棒回执记录最终复跑时间与 check 脚本哈希，便于审计。

---

## 四、复跑与独立验证命令（只读，未写任何文件）

```powershell
node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\check-p209-prototype.mjs"
# 结果：PASS（34 项；模块=12 六科卡=6 九面=54 缺口面=2 gap条目=19）
```

另有若干一次性 `node -`（stdin，不落盘）脚本完成：六节 sectionStats 对五源复算、样板题/隔离区定位、vm 独立渲染抽取数字与徽标、index/drop-sim 逐字一致性、guard 哈希抽验、13:35–13:50 四根管 mtime 扫描、日期差复算（27/21/31 天）。

## 五、复核边界声明

- 全程只读 `prototype/`、check 脚本、契约与数据源、content 源、应用契约旁证及项目体系回执/状态/调度；仅在本目录新建 `findings.md` 与 `HANDOFF.md`，未修改任何既有文件，未改代码、未改 guard 基线、未运行 build-preview 写产物。
