# P-209 · v2-split 最小补丁包（隔离实现 v1）

- 日期：2026-12-31（应试专项 P-209 独立按需窗）
- 状态：**已隔离实现并验收通过** `P209_V2SPLIT_PATCH_PASS 58/58`
- 边界：只在本目录与沙箱 `沙箱/` 内实现；**正式 `../prototype/v2-split`、`应用/`、`content/`、法、`项目总表.json` 均为 0 改动**；未打包、未部署、未覆盖安装。
- 依据：`../20261230-v2split最小补丁包-设计稿-v0.1.md` + P-200 只读接入审查（`回执/P-200/p209-patch-review/20261230-P200-P209最小补丁包接入审查.md`）。

## 一眼看结果

| 项 | 结果 |
| --- | --- |
| 验收命令 | `node 验收-补丁包.mjs`（需本机 Edge；可设 `P209_EDGE`） |
| 验收输出 | `P209_V2SPLIT_PATCH_PASS 58/58` |
| 沙箱产物 | `沙箱/index.html`，11,709,848 B，SHA-256 `35c07f5c48c7833ec04021afb2719c2fc445ba93d6f93e269c195fd0b235dab4` |
| 源码接入 | 4 个新模块（`源码/应试/`）＋ 4 个沙箱内接入文件（`编排`、`模板/作战台`、`报告/报告`、`报告/内部检查`） |
| 正常构建 | 48/48 内部检查（原 43 键 + 新增 5 键）；连续两次构建同哈希 |
| 四模块拿掉检验 | 4/4 次构建仍通过（`P209_PATCH_ALLOW_DEGRADED=1`），五区与两处插槽不塌 |
| 运行态 | 10 步闭环、58/58 断言、0 页面异常、0 控制台 error、6 张截图 |
| 原 check-preview | 相对基线**无新增失败**：基线现存 5 项失败（沙箱重建后 4 项；另 1 项源哈希因沙箱重建而恢复），失败明细见 `证据/check-preview对比.json` |

## 怎么复现

```powershell
# 在 回执/P-209/补丁包-v2split 下
node 验收-补丁包.mjs

# 只看生成页面
# 用浏览器打开 沙箱/index.html（离线单文件；含本机 localStorage 状态）
```

`验收-补丁包.mjs` 会：校验正式基线 4 个接入文件哈希未变 → 模块单测 → 复制基线到 `沙箱/`（忽略旧 index）→ 应用补丁 → 两次正常构建 + 确定性校验 → 4 次逐模块拿掉构建 → 正常重建 → Edge headless CDP 走完整闭环 → 写 `证据/runtime-evidence.json` 与截图。

## 四个独立模块

| 模块 | 责任 | 关键行为 |
| --- | --- | --- |
| `源码/应试/数据.mjs`（M1） | 只读加载真实 v8 数学 19 题整卷 | 读 workspace 相对路径 `盘点/项目体系/回执/P-209/隔离试跑/v8-数学19题整卷/questions.json`；校验 19 题 / 150 分 / 客观 73 / 主观 77 / 14+5 / `sourceHtmlSha256` 19/19 一致；缺文件或闸门不过返回 `ok:false`，不编造 |
| `源码/应试/判分.mjs`（M2） | 客观自动判、主观只自评 | `single-exact` 全对得分；`multi-partial-v1` 未全对且无错选按比例给部分分（Q9 选 AC 得 4/6），错选 0；`fill-normalized` 按 `acceptedAnswers` 归一化匹配；`self-eval` 永远 `auto:false`、0 分，不进客观分/错题统计；纯函数，可序列化注入浏览器 |
| `源码/应试/存储.mjs`（M3） | 本机状态持久化 | localStorage 键 `p209-v2split-exam-v1`；state `{version:1, answers, submitted, selfEval, review:{status,attempts,passedAt,nextDue,wrongIds}}`；坏 JSON/旧版本自动退回空态；`clear()` 可重置 |
| `源码/应试/界面.mjs`（M4） | 卡片 + 弹层 + 事件 | 服务端输出总览/今日同源卡（含 CSS）；客户端动态创建 `#p2-exam-root`；19 题作答/交卷/结果/自评/错题回炉；暴露 `window.__p209ExamPatch`（`open/close/state/result/pack/reset/version`）供验收 |

## 四处源码接入（均只在沙箱内）

1. `源码/编排.mjs`：动态 import 4 模块（缺模块不炸构建）；把 `examCardHtml`、`examClientHtml`、`examPatch` 注入 context；返回 `report.examPatch`。
2. `源码/模板/作战台.mjs`：参数解构增加 `examCardHtml = ''`；总览网格末尾 `#p2-ov-exam-slot`、今日区顶部 `#p2-today-exam-slot` 各注入一次；不新增 tab/一级导航，五区仍为 5。
3. `源码/报告/报告.mjs`：`createReport` 增加 `examPatch` 字段（`enabled/ok/reason/modules/source/questionCount/objectiveCount/subjectiveCount/objectiveScore/subjectiveScore/totalScore/sourceHashes`）。
4. `源码/报告/内部检查.mjs`：保留原 43 个检查键，新增 5 个 `examPatch*` 检查；在 `P209_PATCH_ALLOW_DEGRADED=1` 时允许降级构建用于拿掉检验（正常验收不设该变量）。

## 闭环口径

- 作答前不显示答案/解析；选项/填空/主观 textarea 作答，输入自动进入本机存储。
- 交卷：19 题中 14 道客观自动判（满分 73），5 道主观只显示解析 + 3 条左右 rubric 勾选自评参考分（`勾选条数 ÷ 条数 × 满分`，不计入 73 分、不进客观错题/回炉）。
- 错题回炉：未全对客观题（错/部分/未答）进 `review.wrongIds`；回炉只显示这些题；全部全对才 `passed`，`nextDue` 取 v8 口径 `2027-01-02`；未全对则 `failed`，保留本轮作答并只留下未全对题；记录 `attempts`、`passedAt`。
- 验收实测路径：混合卷客观 `50/73`（全对 9/14；错 1 + 部分 1 + 未答 3 → 回炉 5 题）→ 自评勾选 2/3 条得参考分 8.7/13（客观分不变）→ 刷新恢复 → 回炉首轮 `failed`（剩 1 题）→ 订正 `passed`（attempts=2，下次 2027-01-02）→ 二次刷新仍保留。

## 对 P-200 接入审查 8 项 required-fix 的响应

| 审查项 | 本包处理 |
| --- | --- |
| F-PATH-01 路径少 v2-split workspace 前缀 | 已修：M1 以 `paths.workspace` 读真实路径 `盘点/项目体系/回执/P-209/隔离试跑/v8-数学19题整卷/questions.json`，并校验 19 题 / 150 分 / `sourceHtmlSha256` |
| F-V8-02 5 道主观不得自动判 | 已修：`self-eval` 永远 `auto:false/score:0`，只存本机自评，不进客观分与回炉 |
| F-ADAPTER-02 v8 只有 1 条 fixture 题关系，缺关系 `E_QUESTION_RELATION` | 边界处理：**v1 不生成 P-203 自动事件、不伪造题关系**；只做本机闭环；正式投影仍由 P-200 桥按 P-401 正式关系处理（P-200 桥已有只读验收） |
| F-ACCEPT-01 必须有可复跑验收并输出 PASS | 已修：`验收-补丁包.mjs` → `P209_V2SPLIT_PATCH_PASS 58/58` |
| F-RENDER-02 `renderWorkbench` 缺 `examCardHtml` 默认值/两处注入 | 已修：参数解构 `examCardHtml = ''`，总览/今日各一次 |
| F-ROOT-03 全目录无 `#p2-exam-root` | 已修：M4 IIFE 首次运行动态创建 `#p2-exam-root`（初始 hidden） |
| F-REPORT-04 报告/内部检查/预览校验 | 已修：report 增 `examPatch`；内部检查 43+5=48；沙箱构建产物通过 48 项；与旧 check-preview 对比无新增失败（`证据/check-preview对比.json`） |
| F-EVENT-06 / F-DUE-07 P-200 适配器字段与 due 口径 | 边界处理：v1 未接 P-203/P-204，故不发事件、不伪装适配器字段；回炉状态与 due（`2027-01-02`）只存本机 `localOnly`；后续接入按 P-200 adapter 契约（`context.id/sessionId/questionRelations`、六键信封、`refs.evidenceMode='auto'`、`value.self:false`、`due=context.today/source='relearn'`/`R2`）另开接入轮，不按 `knowledge` 猜关系 |

## 已知边界与下一棒建议

- **公式排版**：v1 未内联 MathJax，题干/选项按题库 TeX 原文显示（可读但不如 v8 排版）。本包试验过内联 v8 `vendor/tex-svg.js`（2,108,580 B，Apache-2.0）：视觉明显更好，但该库源码含 `fetch(`/`XMLHttpRequest` 字样，触发 v2-split 原 check-preview「离线自包含」闸门，并让单文件从 11.7MB 增至 13.8MB；已回退。下一步若要排版，需单独裁定规则（例如构建期剔除未用 loader 或改白名单），不得直接绕过「无 fetch/XHR」闸门。
- **计时**：v1 只做作答—判分—回炉最小闭环，不含 120:00 倒计时/超时交卷；卡片已明示。
- **对接**：v1 不写 P-203/P-204/P-201，不伪造 P-401 题关系；正式 v2-split 仍 0 题接入；本包未合入正式基线，需总装/用户口令后按单提交合入并回滚。
- **存量失败**：原 check-preview 在正式基线本轮实测仍失败 5 项（源统计 7896 vs 7934、P206-EXAM-0580 编校核源、Edge 默认统计、Edge selftest 等），沙箱失败 4 项（少 1 项因重建更新源哈希）；**均非本补丁引入**，详见 `证据/check-preview对比.json`；建议另开一轮查数据漂移与 Edge 自测，不在补丁包里顺手改基线。

## 证据文件

- `证据/runtime-evidence.json`：58 项断言、构建检查、4 次拿掉结果、10 步运行态、0 异常、6 张截图清单。
- `证据/check-preview对比.json`：基线 5 失败 vs 沙箱 4 失败，`newFailures: []`，`verdict: NO_NEW_FAILURE_VS_BASELINE`。
- `证据/01-overview-card.png`、`02-today-card.png`、`03-exam-modal.png`、`04-result.png`、`05-review-modal.png`、`06-review-passed.png`。
