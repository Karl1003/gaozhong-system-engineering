# v21 判断逻辑全层数学 19 题接入试点（隔离试跑）

- 来源：正式 `prototype/v2-split` v1.4 源码完整副本 + `回执/P-209/隔离试跑/v19-应试判断逻辑库-v2.1/` 判断逻辑库 v2.1
- 状态：隔离试点；**未改正式 `prototype/v2-split`**，不部署、不打包
- 开关：`P209_JUDGMENT_PILOT=1` 打开；不设时默认关闭（`pilot-off`，不注入判断数据）
- 数据：只读 v19 `data/应试判断逻辑库.json`，SHA-256 锁定 `75b7389d3cc8c574083f27912f84abf3d482d5c53be5fb5e8577f7230ab57783`；取 `subject === '数学'` 的 19 张真题卡、4 张题型卡、10 张复合考法卡

## 接入形态（三层判断卡）

1. 新增 `源码/应试/判断.mjs`：读取 v19/v2.1 判断库，显式校验 schema/version/哈希；筛数学 4 题型卡、10 复合卡、19 真题卡；逐张校验：
   - 真题卡：三句判据 + `logic` 链 + 4 工具（1 对 3 错）+ `typeCardId` 可解析 + `compositeIds` 可解析且复合卡 `questionIds` 回指该题；
   - 题型卡：`boundary` + 三句判据 + `logic`；
   - 复合卡：`boundary` + `components ≥ 2` + `interface` + 三句判据 + `logic`。
2. `源码/应试/界面.mjs`：结果页每道题的方法卡后追加一张**默认折叠**的「判断逻辑卡 · 三层判读」（真题 / 题型 / 复合）：
   - ① 真题判断：识别/判定/排除三句（绿/黄/红框）+ 5 行判定链 + 四工具辨析（1 对 3 错）；
   - ② 题型判断：每题挂对应题型卡，显示题型三句、信号/判型/边界/检查链；
   - ③ 复合判断：`compositeIds` 非空的题显示对应复合卡（组件、接口、三句、边界/检查链）；无复合卡时明确显示“本题按单点题处理（未挂复合考法卡）”。
   作答页不渲染，不泄露判据。
3. `源码/编排.mjs` / `源码/报告/报告.mjs`：`judgmentPilot` 摘要增加 `schema`、`version`、`typeCount`、`compositeCount`、`linkedCompositeQuestions`。
4. `源码/报告/内部检查.mjs`：保持 51 项；`judgmentPilotGate` 校验 v2.1 哈希与 19/4/10/10 计数，`judgmentPilotRuntime` 校验三层 DOM 标记（`data-type-card=`、`data-composite-id=`）。

## 实测结果

```powershell
cd "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v21-判断逻辑全层数学19题试点"
node verify-pilot.mjs
```

- 输出：`P209_V21_JUDGMENT_PILOT_PASS 20/20`
- 默认关闭：`index.html` 12,085,468 B，SHA-256 `64b008283aea512cd6b70cff7a84f1f006a1f9d373aa31cf385ef3c367c5c0c2`，51/51 检查全绿，`judgmentPilot.enabled=false`
- 开关打开：`index.html` 12,164,921 B，SHA-256 `16b752be7b82a8860bec1986498769fbe01c3da5676a2d8dd1c4f1ba9f6f2e96`，51/51 检查全绿，连续两次构建同哈希
- 数据摘要：`judgmentPilot = { enabled:true, ok:true, schema:'p209/exam-judgment-library/v2.1', version:'v2.1', count:19, typeCount:4, compositeCount:10, linkedCompositeQuestions:10, sourceSha256:'75b7389d…57783' }`
- 运行态：主工作台五区、两处应试卡保持；交卷前 0 张判断卡；交卷后 19 题各 1 张默认折叠判断卡 + 19 张方法卡；19 张卡各有 1 个题型段；复合段合计 10 个（Q3/06/07/08/14/15/16/17/18/19）；展开 Q1 显示真题三句 + 5 行链 + 1 正 3 错工具 + 题型判断 4 行链 + 单点题提示；展开 Q3 显示“集合运算 × 三角函数特殊角求值”复合卡（组件 / 接口 / 三句 / 边界 / 检查）；刷新后 19 判断卡 + 19 题型段 + 10 复合段 + 19 方法卡保持；0 pageerror / 0 console error
- 截图：`evidence/01-judgment-result.png`（Q1 三层卡：真题 + 题型 + 单点提示）、`evidence/02-judgment-composite-q3.png`（Q3 复合判断节 + 接口边界）
- 证据：`evidence/runtime-evidence.json`

## 边界

- 正式 `prototype/v2-split` 未动；本试点是隔离副本，仅作接入可行性与成本证据。
- 判断逻辑卡内容仍是规则抽取 + 手写边界草案，教师未逐条审定；本试点不把草案当定稿。
- v20（锁 v18 数据、仅真题单层）保留为历史隔离快照；本试点锁 v19/v2.1 三层数据。
- 是否合入正式 v2-split、教师审定安排、物理/英语/语文/化学挂账等由用户按决策简报裁定，本试点不替用户决定。
