# README · 给 P-206 正式窗（E04 原型切到 v0.2 候选）

> P-200 子智能体草案，只读验证；不替代 P-206 正式回执。落位目录：`回执/P-206/` 后再按本文件切换输入。
> 验证日期：2026-12-29。只读依赖：`P206-E04前端分块原型/` 与 `P206正式第一棒候选包/`（均未改动）。

## 0. 结论先看

- 原 `P206-E04前端分块原型/render-exam-method.js` **可直接被 Node import 并消费** `pilot-100.v0.2.draft.json`，**无需复制或改写渲染器**。
- 原因：v0.2 pilot 的 `items` 与 v0.1 pilot 逐字段 0 差异；每条 `record.schema` 仍为 `shouzhong/p206/exam-method/v0.1`（`schema.v0.2` 只改文件级 `schemaId`、新增可选 `slice.longSlice` 与 `longSliceRule`，`record.props.schema.const` 明确沿用 v0.1）。
- 实测（只读）：
  - 新脚本 `check-e04-v0.2.mjs` 对 v0.2 pilot 100 条全量渲染/分块：**PASS 758/758，100/100 条，exit 0**。
  - 旧 `check-e04-e05.mjs` 仅把 `PILOT_PATH` 指向 `pilot-100.v0.2.draft.json`（临时副本实跑，原文件未改）：**PASS 384/384，exit 0**。

## 1. 正式窗落位与切换步骤（只改 `check-e04-e05.mjs` 的两行输入路径）

前提：正式窗已把 `P206正式第一棒候选包/` 的 v0.2 候选文件（含 `pilot-100.v0.2.draft.json`、`schema.v0.2.draft.json`、`build-formal-candidate.mjs`、`check-formal-pack.mjs`）与 `P206-E04前端分块原型/` 文件复制进 `回执/P-206/`（建议把 E04 原型五件与 pilot/schema 放同一工作目录，例如 `回执/P-206/` 下平铺或 `e04/` 子目录；以下按平铺写）。

1. 复制 E04 原型五件到 `回执/P-206/`：`render-exam-method.js`、`exam-method.css`、`demo.html`、`check-e04-e05.mjs`、`findings.md`；再复制 v0.2 候选的 `pilot-100.v0.2.draft.json`、`schema.v0.2.draft.json` 到同一目录。
2. 只改 `check-e04-e05.mjs` 第 11–12 行：
   ```js
   // 原（v0.1 基线）
   const PILOT_DIR = path.join(HERE, '..', 'P206首棒-100卡试点');
   const PILOT_PATH = path.join(PILOT_DIR, 'pilot-100.draft.json');
   // 改为（同目录平铺时的推荐写法）
   const PILOT_PATH = path.join(HERE, 'pilot-100.v0.2.draft.json');
   ```
   其余行保持不动（`RENDERER_PATH`、`CSS_PATH`、`DEMO_PATH`、`FINDINGS_PATH` 本来就是 `path.join(HERE, ...)`）。
3. 运行：
   ```powershell
   node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-206\check-e04-e05.mjs"
   echo "EXIT=$LASTEXITCODE"
   ```
   **期望输出**：
   ```text
   check-e04-e05（只读）：E04 分块渲染 + E05 大段文字回归
   ...
   pilot 全量：100 条；空字段 reason 用例 32 个；pilot 字段切片最大 98 字
   E05 阈值 120 字/单块（...）；全量 100 条渲染最大单块 98 字（P206-EXAM-0097）≤ 120；超阈值块 0 个
   check-e04-e05: PASS（通过 384 / 共 384）
   EXIT=0
   ```
   因 items 与 v0.1 逐字段 0 差异，`demo.html` 的静态演示数据无需重建；若正式窗后续自行改动 demo，需要同步重跑并确认 `demo` 断言仍通过。
4. 同目录再放一份本草案 `check-e04-v0.2.mjs`（或从 `回执/P-200/subagents/P206-E04原型v0.2适配/` 直接以环境变量指过去），运行更严格的 100 条全量校验。若不改脚本内默认路径，用环境变量覆盖：
   ```powershell
   $env:P206_RENDERER_PATH   = "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-206\render-exam-method.js"
   $env:P206_CSS_PATH        = "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-206\exam-method.css"
   $env:P206_V02_PILOT_PATH  = "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-206\pilot-100.v0.2.draft.json"
   $env:P206_SCHEMA_V02_PATH = "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-206\schema.v0.2.draft.json"
   $env:P206_V01_PILOT_PATH  = "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\P206首棒-100卡试点\pilot-100.draft.json"
   node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\P206-E04原型v0.2适配\check-e04-v0.2.mjs"
   echo "EXIT=$LASTEXITCODE"
   ```
   **期望输出**：
   ```text
   全量：100 条；逐条通过 100/100；切片总数 953（angles 203 / steps 209 / pitfalls 312 / motherQuestions 108 / examples 121）；模板 parts 总数 209
   长度：最大切片 98 字（P206-EXAM-0097/angles，cardId=YW-B06-01）；最大模板 part 73 字；超 120 切片=0；longSlice=0；渲染最大单块 98 字；超阈值单块=0
   缺失统一占位：空字段 reason 用例=27；stepsMissing=5；template=null=5；模板异常=0；evidence/原文子串检查=1162 项，坏项=0
   check-e04-v0.2: PASS（通过 758 / 共 758；100/100 条）
   EXIT=0
   ```
   若复制到 `回执/P-206/`，可直接把脚本内 `SUBAGENTS = path.resolve(HERE, '..')` 等默认路径改成 `HERE` 同目录，或继续用上面的环境变量（不要改原 `P206-E04前端分块原型/` 下文件）。

## 2. 保留 E05 阈值 120（不得放松）

- `render-exam-method.js` 的 `BLOCK_TEXT_THRESHOLD = 120` 与 `exam-method.css` 的 120 字/单块口径**保持原样**；`check-e04-e05.mjs` 与 `check-e04-v0.2.mjs` 均按 120 校验。
- 当前 v0.2 pilot 100 条：数据切片/模板 part 最大 98 字，渲染后最大单块 98 字，超 120 = 0，`longSlice = 0`。
- 正式窗若把 `check-e04-e05.mjs` 泛化为可读 v0.2，不要改阈值常量、不要通过放宽阈值让校验通过；如未来出现 `longSlice:true`，按第 3 节规则处理并补专门用例，而不是把阈值改为 999。

## 3. `longSlice:true` 的前端降级显示规则建议（当前 0 条，仅兜底）

v0.2 schema 契约：
- `slice.text.length > 120` ⇒ 必须 `longSlice === true`；
- `longSlice === true` ⇒ 必须 `slice.text.length > 120`；
- `fields.longSliceRule.threshold = 120`。

当前 pilot 与 825 全量均 `longSlice = 0`，**不需要改原 renderer**。若后续数据出现合法 `longSlice:true`，建议 P-206 正式窗在前端按以下规则兜底（属于后续增强项，不是本轮改动）：

1. **不硬截断原文**：不得 `text.slice(0, 120)`、不得省略号丢原文；`slice.text` 与 `evidence` 必须原样进入 DOM/数据属性，保留可复制、可检索的完整原文。
2. **默认折叠、标记可展开**：渲染为 `<details class="em-item em-item--long" data-long-slice="true">`（或按钮 + `aria-expanded`），默认收起显示前 120 字摘要或前 2 行，标题写明「展开全文（N 字）」；展开后显示全文。
3. **样式与可访问性**：折叠态首屏仍按 E05 120 字口径控制，不出现大段文字墙；展开控件有 `aria-expanded`、`aria-controls`、键盘可操作；打印/导出时默认展开全文，避免信息丢失。
4. **异常门禁**：`longSlice:true` 但 `text.length <= 120`，或 `text.length > 120` 却无 `longSlice:true`，视为契约异常，不静默上屏（走占位/阻断并在校验脚本报错）。
5. **校验配套**：出现首条 `longSlice:true` 时，在 P-206 校验中新增：原文保留完整、折叠标记存在、`data-long-slice` 与契约一致、默认渲染块符合 E05 或已标注折叠；当前 `check-e04-v0.2.mjs` 会继续断言 `overSlice=0 && longSlice=0`，待真实数据出现时由正式窗升级为白名单计数。

**重要风险提示**：原 `render-exam-method.js` 不读取 `longSlice` 字段；若未来直接把 `longSlice:true` 的超长切片交给当前 renderer，它会把全文渲染进一个 `<li>`，导致渲染单块文本 >120（E05 回归）。因当前 0 条，未触发；正式窗接收首批 `longSlice:true` 前必须先做上述折叠兜底或明确豁免口径。

## 4. 回滚

1. 把 `check-e04-e05.mjs` 第 11–12 行恢复为：
   ```js
   const PILOT_DIR = path.join(HERE, '..', 'P206首棒-100卡试点');
   const PILOT_PATH = path.join(PILOT_DIR, 'pilot-100.draft.json');
   ```
2. 删除 `回执/P-206/` 中复制来的 v0.2 校验文件或恢复切换前备份（建议切换前先 `Copy-Item check-e04-e05.mjs check-e04-e05.mjs.v01.bak` 或依赖版本库/前版副本）。
3. 复跑 `node check-e04-e05.mjs`，期望回到 v0.1 基线 **PASS 384/384，exit 0**；再跑 `check-formal-pack.mjs` 确认正式候选包本身 1026/1026 不受影响。
4. 本草案不改 `应用/`、`content/`、`法/`、`回执/P-206/`、`回执/P-200/subagents/P206-E04前端分块原型/`、`P206正式第一棒候选包/`，回滚不涉及生产页面或 D 盘数据。

## 5. 边界

- 本文件是给 P-206 正式窗的建议步骤，不是正式回执；正式窗采纳后应把实际命令与输出写回 `回执/P-206/` 并更新其 findings。
- 本草案只做 Node 端渲染字符串/分块与数据契约校验，**未做真实浏览器 DOM/视觉走查**（见 `findings.md`）。