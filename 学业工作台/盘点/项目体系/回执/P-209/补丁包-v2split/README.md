# P-209 · v2-split 最小补丁包（隔离实现 v1.3）

> **历史归档**：2026-12-31 用户选择 A 后，应试模块已正式合入 `回执/P-209/prototype/v2-split/` 并重构为 v1.4 一等源码（`v2split-exam-v1.4`，48 项内部检查、84/84 应试验收）。本目录 v1.3 文本替换补丁仅保留为历史快照，不再维护、不再作为当前实现或验收入口；当前门禁见 `../prototype/v2-split/验收-应试模块.mjs` 与 `../prototype/v2-split/skill/p209-split-maintain/scripts/重建并校验.mjs`。

- 日期：2026-12-31（应试专项 P-209 独立按需窗）
- 状态：**已隔离实现并验收通过** `P209_V2SPLIT_PATCH_PASS 68/68`
- 边界：只在本目录与沙箱 `沙箱/` 内实现；**正式 `../prototype/v2-split`、`应用/`、`content/`、法、`项目总表.json` 均为 0 改动**；未打包、未部署、未覆盖安装。
- 依据：`../20261230-v2split最小补丁包-设计稿-v0.1.md` + P-200 只读接入审查（`回执/P-200/p209-patch-review/20261230-P200-P209最小补丁包接入审查.md`）+ 用户「重点做题方法论」指示。

## 一眼看结果

| 项 | 结果 |
| --- | --- |
| 验收命令 | `node 验收-补丁包.mjs`（需本机 Edge；可设 `P209_EDGE`） |
| 验收输出 | `P209_V2SPLIT_PATCH_PASS 68/68` |
| 沙箱产物 | `沙箱/index.html`，12,083,109 B，SHA-256 `9b984cfff02f46f5bf301c1b06239e71422ce0aa765f2b8b2d9808349f54764f` |
| 源码接入 | 4 个新模块（`源码/应试/`）＋ 4 个沙箱内接入文件（`编排`、`模板/作战台`、`报告/报告`、`报告/内部检查`）＋ 2 个构建期 vendor（`vendor/temml.cjs`、`vendor/temml-LICENSE.txt`） |
| 正常构建 | 48/48 内部检查（原 43 键 + 新增 5 键）；连续两次构建同哈希 |
| 四模块拿掉检验 | 4/4 次构建仍通过（`P209_PATCH_ALLOW_DEGRADED=1`），五区与两处插槽不塌 |
| 公式排版 | 构建期 Temml 0.14.1 预渲染 **757 个唯一 TeX → MathML**，0 错误、0 缺失；运行态无公式库、无外链、无 `fetch`/`XMLHttpRequest` |
| 做题方法论 | 结果页 19/19 题挂五步方法卡（首看判据／四选一工具／思考链／作答与检查／易错点），未全对题自动展开，作答页不泄露 |
| 限时 | 120:00 倒计时，首次打开即启动并持久化 `startedAt`；剩余 ≤300 秒告警；到点自动交卷并标 `autoSubmitted` |
| 运行态 | 10 步主闭环 + 超时自动交卷场景、68/68 断言、0 页面异常、0 控制台 error、6 张截图 |
| 原 check-preview | 相对基线**无新增失败**：当前基线 35 通过/4 失败，沙箱 36 通过/3 失败（源哈希因重建恢复）；明细见 `证据/check-preview对比.json` |

## 怎么复现

```powershell
# 在 回执/P-209/补丁包-v2split 下
node 验收-补丁包.mjs

# 只看生成页面
# 用浏览器打开 沙箱/index.html（离线单文件；含本机 localStorage 状态）
```

`验收-补丁包.mjs` 会：校验正式基线 4 个接入文件哈希未变 → 模块单测 → 复制基线到 `沙箱/`（忽略旧 index）→ 应用补丁（含复制 vendor）→ 两次正常构建 + 确定性校验 → 4 次逐模块拿掉构建 → 正常重建 → Edge headless CDP 走完整闭环（含公式/方法卡/倒计时/超时自动交卷）→ 写 `证据/runtime-evidence.json` 与截图。

## 四个独立模块

| 模块 | 责任 | 关键行为 |
| --- | --- | --- |
| `源码/应试/数据.mjs`（M1） | 只读加载真实 v8 数学 19 题整卷 + v7 方法卡 | 读 workspace 相对路径 `盘点/项目体系/回执/P-209/隔离试跑/v8-数学19题整卷/questions.json`；校验 19 题 / 150 分 / 客观 73 / 主观 77 / 14+5 / `sourceHtmlSha256` 19/19 一致；再读 `隔离试跑/v7-做题方法论/data/method-cards-math.json`（固定 SHA-256 `8b4a3b04…623e3`），校验 schema `p209/method-card/v0.2`、19 卡与 19/19 `questionId` 一一对应；任一不过返回 `ok:false`，不编造 |
| `源码/应试/判分.mjs`（M2） | 客观自动判、主观只自评 | `single-exact` 全对得分；`multi-partial-v1` 未全对且无错选按比例给部分分（Q9 选 AC 得 4/6），错选 0；`fill-normalized` 按 `acceptedAnswers` 归一化匹配；`self-eval` 永远 `auto:false`、0 分，不进客观分/错题统计；纯函数，可序列化注入浏览器 |
| `源码/应试/存储.mjs`（M3） | 本机状态持久化 | localStorage 键 `p209-v2split-exam-v1`；state `{version:1, answers, submitted, selfEval, review:{status,attempts,passedAt,nextDue,wrongIds}, timer:{startedAt,autoSubmitted}}`；坏 JSON/旧版本自动退回空态并清洗 timer；`clear()` 可重置 |
| `源码/应试/界面.mjs`（M4） | 卡片 + 弹层 + 公式/方法卡/计时 | 构建期 `buildFormulaMap` 用 `vendor/temml.cjs` 预渲染 MathML 并拒绝 `https?://`/`</script`，缺一条即 throw；服务端输出总览/今日同源卡（含 CSS）；客户端动态创建 `#p2-exam-root`；`rich()` 把 `$...$` 转 `.p2ex-math > math`，文本仍 `esc` 转义；19 题作答/交卷/结果/自评/错题回炉；结果页五步方法卡；120:00 倒计时与超时自动交卷；暴露 `window.__p209ExamPatch`（`open/close/state/result/pack/reset/version/timer`）供验收 |

## 四处源码接入（均只在沙箱内）

1. `源码/编排.mjs`：动态 import 4 模块（缺模块不炸构建）；把 `examCardHtml`、`examClientHtml`、`examPatch` 注入 context；返回 `report.examPatch`。
2. `源码/模板/作战台.mjs`：参数解构增加 `examCardHtml = ''`；总览网格末尾 `#p2-ov-exam-slot`、今日区顶部 `#p2-today-exam-slot` 各注入一次；不新增 tab/一级导航，五区仍为 5。
3. `源码/报告/报告.mjs`：`createReport` 增加 `examPatch` 字段（`enabled/ok/reason/modules/source/questionCount/objectiveCount/subjectiveCount/objectiveScore/subjectiveScore/totalScore/methodCardCount/sourceHashes`）。
4. `源码/报告/内部检查.mjs`：保留原 43 个检查键，新增 5 个 `examPatch*` 检查；在 `P209_PATCH_ALLOW_DEGRADED=1` 时允许降级构建用于拿掉检验（正常验收不设该变量）。

## 公式排版（v1.1 起）

- **方案**：不把公式库打进运行态，而是在 Node 构建期预渲染为 MathML，运行态只输出静态 `<math>` 与少量 CSS。
- **依赖**：`vendor/temml.cjs`（Temml 0.14.1，MIT，Copyright (c) 2020 Ron Kok，484,214 B）与 `vendor/temml-LICENSE.txt`；文件取自 npm `temml@0.14.1` 包内 `dist/temml.cjs` 与 `LICENSE`，未改源码。`补丁.mjs` 在 `applyPatch` 时把两件复制到沙箱 `vendor/`，`applied` 共 10 项（4 模块 + 4 接入 + 2 vendor）。
- **覆盖**：v8 数学 19 题题干/选项/标准答案/解析/rubric 中 `$...$` 共 757 个唯一 TeX，全部 `renderToString(..., {throwOnError:true})` 成功，0 错误；MathML 总文本约 187 KB。
- **离线闸门**：生成代码不含 `http(s)://`、`fetch(`、`XMLHttpRequest`；验收静态断言与原始 `check-preview` 均无新增失败。

## 做题方法卡（v1.2 起）

- 复用 v7 已落盘 19 张数学方法卡（`methodLibrary` 原文件只读，不复制）。
- 每卡五节：① 首看判据 `firstLook`；② 选工具（四选一）`toolChoices`（正确项 ✓ 绿，干扰项 × 红并给错误反馈）；③ 思考链 `thinking`；④ 作答与检查 `answer.form/check`；⑤ 易错点 `pitfalls`。
- 展示位置：仅在判分结果页每题下方以 `<details class="p2ex-method">` 呈现；未全对题（错/部分/未答）默认展开，其余折叠；作答页与回炉答题页不显示，避免泄露方法。

## 限时与自动交卷（v1.3 起）

- 时限取 `PACK.timeLimitSeconds`（v8 为 7200 秒 = 120:00）；总览卡副标题与作答页右上角 `#p2ex-timer` 显示「剩余 mm:ss」，≤300 秒加 `is-urgent`。
- 首次打开整卷弹层即记录 `timer.startedAt` 并写入本机存储；刷新/关闭后未交卷则从原 `startedAt` 继续倒数；交卷后停表并隐藏。
- 到点自动交卷：`autoSubmitOnTimeout()` 调 `finishSubmit(true)`，设置 `submitted=true`、`timer.autoSubmitted=true`、生成 `review`（未全对/未答客观题进入回炉队列），结果页顶部提示「时间到已自动交卷（客观分按当前作答计算）」；手动交卷 `autoSubmitted` 保持 `false`。

## 闭环口径

- 作答前不显示答案/解析/方法卡；选项/填空/主观 textarea 作答，输入自动进入本机存储。
- 交卷：19 题中 14 道客观自动判（满分 73），5 道主观只显示解析 + 3 条左右 rubric 勾选自评参考分（`勾选条数 ÷ 条数 × 满分`，不计入 73 分、不进客观错题/回炉）。
- 错题回炉：未全对客观题（错/部分/未答）进 `review.wrongIds`；回炉只显示这些题；全部全对才 `passed`，`nextDue` 取 v8 口径 `2027-01-02`；未全对则 `failed`，保留本轮作答并只留下未全对题；记录 `attempts`、`passedAt`。
- 验收实测路径：混合卷客观 `50/73`（全对 9/14；错 1 + 部分 1 + 未答 3 → 回炉 5 题）→ 自评勾选 2/3 条得参考分 8.7/13（客观分不变）→ 刷新恢复 → 回炉首轮 `failed`（剩 1 题）→ 订正 `passed`（attempts=2，下次 2027-01-02）→ 二次刷新仍保留 → 注入过期 `startedAt` 刷新后自动交卷（空卷 0 分、14 题待回炉、结果页显示自动交卷提示）→ 恢复原存储后仍为已通过回炉状态。

## 对 P-200 接入审查 8 项 required-fix 的响应

| 审查项 | 本包处理 |
| --- | --- |
| F-PATH-01 路径少 v2-split workspace 前缀 | 已修：M1 以 `paths.workspace` 读真实路径 `盘点/项目体系/回执/P-209/隔离试跑/v8-数学19题整卷/questions.json`，并校验 19 题 / 150 分 / `sourceHtmlSha256` |
| F-V8-02 5 道主观不得自动判 | 已修：`self-eval` 永远 `auto:false/score:0`，只存本机自评，不进客观分与回炉 |
| F-ADAPTER-02 v8 只有 1 条 fixture 题关系，缺关系 `E_QUESTION_RELATION` | 边界处理：**仍不生成 P-203 自动事件、不伪造题关系**；只做本机闭环；正式投影仍由 P-200 桥按 P-401 正式关系处理（P-200 桥已有只读验收） |
| F-ACCEPT-01 必须有可复跑验收并输出 PASS | 已修：`验收-补丁包.mjs` → `P209_V2SPLIT_PATCH_PASS 68/68` |
| F-RENDER-02 `renderWorkbench` 缺 `examCardHtml` 默认值/两处注入 | 已修：参数解构 `examCardHtml = ''`，总览/今日各一次 |
| F-ROOT-03 全目录无 `#p2-exam-root` | 已修：M4 IIFE 首次运行动态创建 `#p2-exam-root`（初始 hidden） |
| F-REPORT-04 报告/内部检查/预览校验 | 已修：report 增 `examPatch`；内部检查 43+5=48；沙箱构建产物通过 48 项；与旧 check-preview 对比无新增失败（`证据/check-preview对比.json`） |
| F-EVENT-06 / F-DUE-07 P-200 适配器字段与 due 口径 | 边界处理：仍未接 P-203/P-204，故不发事件、不伪装适配器字段；回炉状态与 due（`2027-01-02`）与 `timer` 只存本机 `localOnly`；后续接入按 P-200 adapter 契约（`context.id/sessionId/questionRelations`、六键信封、`refs.evidenceMode='auto'`、`value.self:false`、`due=context.today/source='relearn'`/`R2`）另开接入轮，不按 `knowledge` 猜关系 |

## 已知边界与下一棒建议

- **合入**：本包仍未合入正式基线，需总装/用户口令后按单提交合入并回滚；合入时需同时落 4 模块 + 4 接入点 + `vendor/temml.{cjs}` 与 LICENSE，并重跑 `验收-补丁包.mjs` 与 `build-preview-v2.mjs`。
- **对接**：仍未写 P-203/P-204/P-201，不伪造 P-401 题关系；正式 v2-split 仍 0 题接入；计时/自动交卷当前仅本机状态。
- **容错小点**：若用户上传的 v8 题包之后改动 `timeLimitSeconds`，倒计时自动跟随；若历史存储无 `timer` 字段，`normalize()` 会补默认空对象，不破坏旧数据。
- **存量失败**：原 `check-preview-v2.mjs` 当前实测基线 35 通过/4 失败（源哈希、源统计 7896 vs 7934、P206-EXAM-0580 编校核源、Edge selftest），沙箱 36 通过/3 失败（源哈希因重建恢复）；**均非本补丁引入**，详见 `证据/check-preview对比.json`；建议另开一轮查数据漂移与 Edge 自测，不在补丁包里顺手改基线。
- **挂账不变**：P-401 正式题关系、六科方法卡教师审定、语文 150 分钟/化学、生物 75:00 待核、英语听力音频与作文评阅、物理 14 题待核且缺第 7 题、已有题可用化后上网找新题。

## 证据文件

- `证据/runtime-evidence.json`：68 项断言（含公式 MathML、方法卡 19/19、倒计时、超时自动交卷、恢复原状态）、48 项构建检查、4 次拿掉结果、10 步运行态、0 异常、6 张截图清单。
- `证据/check-preview对比.json`：基线 35 通过/4 失败 vs 沙箱 36 通过/3 失败，`newFailures: []`，`verdict: NO_NEW_FAILURE_VS_BASELINE`。
- `证据/01-overview-card.png`、`02-today-card.png`、`03-exam-modal.png`、`04-result.png`、`05-review-modal.png`、`06-review-passed.png`。
