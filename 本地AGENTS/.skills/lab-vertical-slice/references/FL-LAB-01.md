# FL-LAB-01 · 实验垂直切片复制与反例回归

> 目标：把已验证的“定义→会话→求解→多视图→证据”流程复制到后续实验，不复制页面孤岛。成熟度：**试跑**，需主线验收后才可交接。

## 一、输入与写权

- 只读：产品基线 `学业工作台/应用/zones/lab/ohm-law/`、收件箱规范 `patches/` 与 `contracts/`、专项线既有对象／器材候选及经主线指定的实验卡。
- 输出：主线为本批单独指定的收件箱目录；不得直接改 `应用/`、教材、法或基线产品代码。
- 不联网、不安装、不打包、不部署、不上传项目资料；无素材、公式依据或 Unit 时标“待核”，不猜。
- 每次只接一张实验卡或一个可独立验证的物理模型，先交 **1 个正例＋1 个反例小样**，不得直接批量铺满。

## 二、字段表（每个候选必填）

| 字段 | 格式／取值 | 机器或人工判据 |
|---|---|---|
| `experimentId` | `wl-*`／`hx-*`／`sw-*`，小样用 `demo-*` | 唯一；不复用其他实验 ID |
| `unitRef` | 学科 Unit；未核时 `*-DEMO-*` | 正式映射由学科负责人终审 |
| `contentStatus` | `demo-not-curriculum`／`needs-repair`／`active` | Flash 不得自行标 active |
| `sourceBasis` | 公式＋可定位来源／“待核” | 无依据不生成定量断言 |
| `engine.type/version` | 引擎名／显式版本 | 输出与会话版本一致 |
| `gear[].uid/type/model/ports` | 纯 JSON 数据 | 无 DOM、函数、整个 `mod` |
| `steps[].phase` | orient→predict→operate→observe→explain | 五阶段顺序完整 |
| `readings[].metricId/unit` | 点分 ID＋明确单位 | ID 能由引擎计算；单位不由 Flash 臆造 |
| `completion` | ≥3 组有效观测、预测、引用观测的解释 | 缺预测／开路／参数失效不得记有效观测 |
| `evidence` | B／simulation／masteryEligible=false | 不得转 `quiz_attempt` 或“已掌握” |
| `limitations[]` | 模型假设与失真边界 | 不能把仿真等同真实实验 |
| `tests` | 命令、通过数、失败样例 | 失败保留并报告，不改绿假断言 |
| `feedback` | 见 `contracts/feedback.schema.json` | 比例由脚本算，含耗时和卡点 |

## 三、执行步骤

1. 读定义与已有引擎，列出输入／规则／预期输出／失败语义；找到能推翻旧实现的反例再动手。
2. 复用 `lab-experiment.js` 的会话与证据边界；新引擎只计算，不直接写掌握、不碰 DOM。
3. 一个会话投影到操作台、数据表、证据导出；视图不保存第二份参数或观测真值。
4. 先做 1 个正例、1 个非法／异常反例，再补边界：零值、极值、类型混淆、重复操作、开路、刷新恢复。
5. 页面实际点击验收：无预测拦截→三组参数与预测→重复记录去重→参数变更使运行失效→解释完成→刷新恢复→窄屏。
6. 回传 `feedback.json`、`manifest.json`、正例／反例文件、验收日志；等待主线独立复跑。

## 四、正例（摘要）

`demo-ohm-law`：3 V、定值电阻约 10 Ω、理想直流稳态；运行结果由 MNA 给出。学生先预测 `r1.main.current`，三组参数各自生成一次待记录结果，解释引用 `o1/o2/o3`；最终仅发 B 类 `lab_done`。完整可运行样本已合入产品 `学业工作台/应用/zones/lab/ohm-law/` 与 `学业工作台/应用/zones/lab/欧姆定律闭环.html`。

## 五、反例（必须保留失败语义）

- 无预测直接运行：允许页面提示，但**不得生成有效观测**。
- 开路／非法端口：只留诊断，不能写观测。
- 同一次运行重复点击“记录”：第二次无 `pendingResult`，不新增观测。
- 运行后改变 U／R：旧 `pendingResult` 失效，必须重新预测／运行。
- `predict.value='0.2'`（字符串）或 `metricId='r1..current'`：拒绝，不隐式转换或修复。
- `masteryEligible=true` 的 `lab_done`：宿主拒绝，事件数不增加。
- 电学反例：并联支路不得广播同一电流；同向／反向多电源、电源短路、仪表反接与超量程均需独立断言。

## 六、验收命令与闸门

```bash
node "学业工作台/应用/zones/lab/ohm-law/test-core.cjs"
node "学业工作台/收件箱/20261227-商汤-LAB架构完善包/patches/test-integration.cjs"
node "学业工作台/收件箱/20261227-商汤-LAB架构完善包/scripts/verify-package.cjs"
```

新实验须另附自身引擎与浏览器测试命令。硬闸门：断言零失败、三组观测均绑定预测、重复记录为零、刷新恢复一致、无控制台错误、页面无横向溢出、仿真不晋升级别。

## 七、回传模板（与 `feedback.schema.json` 对齐）

```json
{
  "runId": "FL-LAB-01-<experimentId>-<date>",
  "at": "2026-12-27T00:00:00.000Z",
  "executor": "Flash-待填",
  "skillVersion": "0.1.0",
  "maturity": "试跑",
  "experimentId": "<experimentId>",
  "definitionRevision": "draft-1",
  "engineVersion": "<engine-version>",
  "outcome": "success|failed|blocked",
  "checks": { "syntax": "pass", "unit": "pass", "counterexample": "pass", "browser": "pass", "narrow": "pass", "evidenceBoundary": "pass" },
  "metrics": {
    "validObservations": 3, "predictions": 3, "predictionBoundRate": 1,
    "completionRate": 1, "duplicateRecords": 0, "restored": true,
    "consoleErrors": 0, "horizontalOverflow": false, "elapsedMs": 1000
  },
  "samples": [
    { "kind": "positive", "ref": "相对路径/日志位置", "note": "正例摘要" },
    { "kind": "negative", "ref": "相对路径/测试名", "note": "反例被拒绝的证据" }
  ],
  "blocker": null,
  "nextAction": "主线复核项",
  "privacy": "no-project-upload"
}
```

模板中的 `at`、`elapsedMs` 与数值仅示范结构；真实回传必须填实测时间与实测耗时。`predictionBoundRate` 与 `completionRate` 由脚本计算（分别按已绑定预测/总预测、完成验收任务数/预声明验收任务数），不得手填；未完成验收的任务 `browser` 等字段如实填 `skipped` 或 `fail`，`outcome` 不得写 `success`。完整机器可读样例见同目录 `sample-feedback.json` 与 `negative-samples.json`。
