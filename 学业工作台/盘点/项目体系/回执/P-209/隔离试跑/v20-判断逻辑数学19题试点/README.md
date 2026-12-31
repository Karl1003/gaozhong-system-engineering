# v20 判断逻辑数学 19 题接入试点（隔离试跑）

- 来源：正式 `prototype/v2-split` v1.4 源码完整副本 + `回执/P-209/隔离试跑/v18-应试判断逻辑库-v2/` 数学 19 张真题判断卡
- 状态：隔离试点；**未改正式 `prototype/v2-split`**，不部署、不打包
- 开关：`P209_JUDGMENT_PILOT=1` 打开；不设时默认关闭（沿用 `pilot-off`，不注入判断数据）
- 数据：只读 v18 `应试判断逻辑库.json`，SHA-256 锁定 `c16c7d71…81bb7`；取 `subject === '数学'` 的 19 张真题判断卡，id 与整卷 19 题一一对应

## 接入形态

1. 新增 `源码/应试/判断.mjs`：显式字段压缩 19 张数学判断卡（约 52 KB），校验数据哈希、19 题 id 一一对应、每卡三句判据 + 判定链 + 4 工具（1 对 3 错）闸门；未过闸门拒绝加载而不是半可用。
2. `源码/应试/界面.mjs`：结果页每道题的方法卡后追加一张**默认折叠**的「判断逻辑卡」：识别/判定/排除三句（绿/黄/红框）+ 判定链 5 行（信号/候选考法/选工具/判据/检查）+ 四工具辨析（1 对 3 错）。只在交卷后的结果页/回炉结果页渲染；作答页 0 张，不泄露判据。
3. `源码/编排.mjs`：把 `loadJudgmentPilot()` 结果并进报告；开关关闭时 `judgmentPilot.enabled=false, count=0`，不加载 v18 数据。
4. `源码/报告/报告.mjs`：`report.json` 新增 `judgmentPilot` 摘要（不含 cards 正文）。
5. `源码/报告/内部检查.mjs`：48 → **51 项**（新增 `judgmentPilotGate` / `judgmentPilotRuntime` / `judgmentPilotClosedDefault`），开关关/开两种构建都全绿。

## 实测结果

```powershell
cd "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v20-判断逻辑数学19题试点"
node verify-pilot.mjs
```

- 输出：`P209_V20_JUDGMENT_PILOT_PASS 18/18`
- 默认关闭：`index.html` 12,082,815 B，SHA-256 `3e8a818e5ce041c0606d68f3277602394eee08c1b1ea9d42261409e83276ab46`，51/51 检查全绿，`judgmentPilot.enabled=false`
- 开关打开：`index.html` 12,135,322 B，SHA-256 `4b1ddc77eeccde8d80c0494cd8c9fcbd4b724cf495a69383df21c55b9b92479c`，51/51 检查全绿，连续两次构建同哈希
- 运行态：主工作台五区、两处应试卡保持；交卷前 0 张判断卡；交卷后 19 题各 1 张默认折叠判断卡 + 19 张方法卡；展开 Q1 显示三句判据 / 5 行判定链 / 1 正 3 错工具；刷新后仍 19+19；0 pageerror / 0 console error
- 截图：`evidence/01-judgment-result.png`
- 证据：`evidence/runtime-evidence.json`

## 边界

- 正式 `prototype/v2-split` 未动；本试点是隔离副本，仅作接入可行性与成本证据。
- 判断逻辑卡内容仍是规则抽取草案，教师未逐条审定；本试点不把草案当定稿。
- v19（v2.1）由并行窗口独立推进，本试点只锁 v18 已提交数据，不依赖 v19。
- 是否合入正式 v2-split、教师审定安排、物理/英语/语文/化学挂账等由用户按决策简报裁定，本试点不替用户决定。
