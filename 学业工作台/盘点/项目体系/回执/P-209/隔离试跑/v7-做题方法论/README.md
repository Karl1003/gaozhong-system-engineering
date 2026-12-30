# v7 做题方法论教练（P-209 隔离试跑样板）

> 目的：验证「先看判据 → 选工具 → 怎么想 → 怎么答」能被做成可点击、可验收的做题教练，而不是只写一篇方法论。
> 范围：**2026 湖北高考数学 A 级全部 19 题**（单选 01–08、多选 09–11、填空 12–14、解答 15–19）；隔离样板，未合入正式学业工作台。

## 1. 产物

| 文件 | 作用 |
|---|---|
| `data/method-cards-math.json` | 19 张方法卡（schema `p209/method-card/v0.2`）：`firstLook`（判据）、`tool`+`toolChoices`（4 选 1）、`thinking`（思考链）、`answer`（答案形态+检查点）、`pitfalls`（易错点）、`reviewStatus`（19 张均 `draft`）、`sourceRefs`（题源与题干/答案来源）、`short` ≤8 字 |
| `template.html` / `styles.css` / `app.js` | 页面骨架、样式、交互（判据展开 → 工具四选一 → 错选给原因 → 答对解锁思考 → 作答规范；localStorage 记进度） |
| `build.mjs` | 把 19 题题面（前 9 题读 v6 `questions.json`，其余从只读 `content/quiz/banks/gk2026-hb-SX.json` 补齐）与方法卡编译为单文件 `index.html`，并复制本地 MathJax 3.2.2 `vendor/tex-svg.js` |
| `index.html` | 成品页面，可直接用浏览器打开（隔离目录内相对引用 vendor） |
| `verify.mjs` | 无头 Edge CDP 运行态验收（18 项断言、5 步操作、3 张截图） |
| `evidence/runtime-evidence.json` | 运行态证据（断言逐项 observed、步骤、截图清单、无页面异常/控制台错误） |
| `vendor/tex-svg.js` | 自 v6 复制的本地 MathJax 3.2.2（Apache-2.0 既有资产） |

## 2. 复跑命令

```powershell
Set-Location 'E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v7-做题方法论'
node build.mjs
node verify.mjs
```

- 构建结果：`ok=true`；11 项检查全 true（含 `eachShortAtMost8`、`eachHasReviewStatus`、`eachHasSourceRefs`）；19 题、19 卡、76 个工具选项；题号不重复且都存在；每卡 4 工具且仅 1 正确；判据/思考/答案/易错齐全。
- 验收结果：`P209_V7_METHOD_RUNTIME_PASS`，18/18 断言通过，`pageErrors=[]`、`consoleErrors=[]`；Edge 157.0.4341.42。
- 构建确定性：`pack.generatedAt` 固定取 `baseDate + 'T00:00:00+08:00'`（不再用 `new Date()`），连续两次 `node build.mjs` 的 `index.html` 哈希一致。

### 2.1 覆盖的 18 项断言（摘要）

1. 页面标题含「做题方法论教练」；侧栏 19 张题卡；初始绑定 `GK2026-SX-01`；进度条 4 环节；未选工具前思考步锁定且按钮禁用；初始判据收起。
2. 展开判据后显示 ≥3 条判据。
3. 选错工具显示「✗ + 具体原因」，且不解除思考锁定。
4. 选对工具显示「✓ + 原因」，解锁思考步，`localStorage` 写入 `M-SX-01`。
5. 展开思考链显示 ≥3 步；展开作答规范显示「答案形态/检查点/易错点」。
6. 19 张题卡逐一切换，均绑定正确题号（`GK2026-SX-01`…`GK2026-SX-19` 按题号排序）、4 个工具、状态归零。
7. 刷新后完成标记保留（`M-SX-01`）。
8. 页面无异常、无 error 控制台日志。

### 2.2 截图

- `evidence/v7-tool-wrong.png`：选错工具时显示红色反馈、思考步保持锁定。
- `evidence/v7-method-pass.png`：选对工具、展开判据与思考链后的完整四步页。
- `evidence/v7-last-card.png`：切换到第 19 题（函数综合·集合包含与反证）后的页面。

## 3. 文件哈希（SHA-256）

| 文件 | SHA-256 |
|---|---|
| `index.html` | `f37d098650a92d286308b9998036455c8a9871463d65d14bbc5f663b2d53da22`（97,054 B） |
| `data/method-cards-math.json` | `bf676391c8336547348a32fa8968e7ff170fd98048fc017fd476b1ef40c6885c` |
| `v6 questions.json`（前 9 题输入） | `cadebae3a42b29a10fd6dcf6a0408af7bf37fcab5c8609636ed5e1d799058ed6` |
| `vendor/tex-svg.js` | `d4295dc33744836935c1399feece5159577b34c5c8ffb9f1c6324cd82e03a882` |
| `evidence/runtime-evidence.json` | `a8b53c4f0e9265644da3bdf77ddd3c13f36596125129c56c4ebb37cc5e5dca93` |

## 4. 边界与回滚

- 只写 `回执/P-209/隔离试跑/v7-做题方法论/`；未改 `学业工作台/应用/`、`content/`、法、总表、D 盘数据；未合入正式工作台。
- 回滚：删除本目录即可，不影响 v6 与正式基线。
- 质量口径：本样板覆盖 2026 湖北数学 A 级 19 题的方法卡，但**其余 140 道真题（六科）尚无深卡**，不能按本样板宣称「全科方法论已上线」；Q15 含「如图」但题库已附文字图形描述，Q18 代几无图依赖；Q19 为抽象函数证明，方法卡做了压缩，学生仍应以官方解析为准。
- 已知不足：页面暂无首点统计/计时埋点；「迁移」「回炉复错率」尚未接入真实学生使用；语文、生物方法库未建；物理 14 题答案待核。

## 5. 开源借鉴卡

- 借鉴：页面沿用 v6 的本地 MathJax 渲染与「隔离试跑 → 运行态证据」验收方式；沿用项目内 `sz-exam-real-loop` 的真实题面/答案来源。
- 未引入外部仓库或第三方题库；无新增许可义务。

## 6. 状态块

| 字段 | 内容 |
|---|---|
| 已用编号 | 卡号 `M-SX-01`—`M-SX-19`；题号 `GK2026-SX-01`—`GK2026-SX-19` |
| 已定粒度 | 单题方法卡（判据/4选1工具/思考链/作答检查/易错） |
| 已用词表 | 方法卡、判据、工具四选一、思考链、作答规范、检查点、易错点、进度持久化、运行态证据、构建确定性、reviewStatus、sourceRefs |
| 已定边界 | 在内：v7 隔离样板与 19 道数学方法卡、v6/v7 构建确定性；在外：未合入正式应用、未覆盖其余 140 题、未上网找题、未做 P-200 接口草约 |
| 对齐声明 | 用户 2026-12-30 指示「最重要的是怎么做题的方法论」；v7 以 19 题数学全量方法卡把四关流程做成可操作、可验收页面，缺口如实列在 §4 |
