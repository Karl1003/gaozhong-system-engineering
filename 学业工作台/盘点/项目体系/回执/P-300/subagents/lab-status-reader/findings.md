# lab-status-reader · P-310—P-317 实验室项目群只读核查（2026-12-28）

> 来源：子智能体 lab-status-reader 回报（工具预算耗尽未落盘），主对话代写；未标注条目为子智能体回报（B 级，带路径行号）。

## 1. 实验室现状（README / 契约 / 检查报告口径）

- `应用/zones/lab/README.md` L3-9/14/18/20/34-42/55-57：103 实验卡（物 24 / 化 40 / 生 39）、55 参数化场景、18 交互台＋69 教材核心模式（15/26/28）、24 模型、数学 24 模块、全真 v2 三科 15 分区＋第一人称 19 站点。
- `应用/zones/lab/` 现有 10 个页面（演示总台 / 分步演示 / 实验目录 / 物理 / 化学 / 生物 / 数学 / 模型演示 / 全真实验室 / 欧姆定律闭环）；`plugin.json` 3.3.9、9 页、入口 `dist/演示总台.html`。
- `应用/contracts/lab-modules.json`：schema `workbench/lab-module-contract/v3`，updated 2026-12-27，active（L2-17）。
- `盘点/LAB架构完善包-检查报告-20261227.md` L10-14/20-26/56-61/71：LAB 完善包为「候选、未合并、未验收、试跑」（11/11、54/54、33/33 PASS，但 browser QA 为重建、targetOrigin='*'）。

## 2. P-310—P-317 状态

- P-310 / P-311 / P-312 / P-316＝待启动；P-313 / P-314 / P-315 / P-317＝待命；均 updatedAt 2026-12-27、lastReceipt=null、无 blockedBy（`状态/P-310.json` 至 `P-317.json` L4）。
- P-310 focus＝[P-311, P-312, P-316] 与立项卡一致（`状态/P-310.json` L9-13）；无新回执。

## 3. K-01—K-06 接口现状

- 现有文档只有名称与一句话验收（`立项卡/P-311.md` L23-30、`状态/P-311.json` E01—E06）：K-01 题图转模型、K-02 图像与数形引擎、K-03 模型画布与状态机、K-04 实验台内核、K-05 安全规范与常量、K-06 目录迁移验收。**接口签名 / 调用方 / 落位文件均未冻结。**
- 可借的已有基础：K-01 题图转模拟（PhyProblem，`#problem`，协议 lab-problem-spec/v1，`zones/lab/plugin.json` L1210-1250）；K-03 可参 LabModel / LabV2；K-04 已有 lab-tools / notebook / coach / info 等 core；K-05 全真固定常量源 `full-lab-physics.js`＋LabSci；K-02 图像模型已归位巧传成范（graph）；K-06 目录迁移无清单（待核）。

## 4. 「力的合成」深链候选

- `content/learning/section-labs.json` L39-43：仅 `secId WL-3-4 → labId WL-06「验证力的平行四边形定则」`，nodeIds 空；全文无「力的合成 / 共点力 / 向量 / force / equilibrium」命中。
- 候选（带文件:行号）：
  - `物理演示.html#equilibrium`（`物理演示.html` L56-57/275/604-606，data-phy=equilibrium，脚本 phy-equilibrium.js，PhyEquilibrium；plugin hash `#equilibrium`、`#equilibrium@info-purpose`）
  - `分步演示.html#WL-06`（scene=forces，参数 f1=5 / f2=6 / ang2=55 可拖，`demo-interact.js` L23/31/150-152）
  - `实验目录.html#exp-WL-06`
  - `数学演示.html#vector`（平面向量与数量积）
  - `物理演示.html#problem`（题图转模拟）
- 稳定 targetId 清单尚不存在（P-312-E05 待启动）。

## 5. 全真实验室入口

- `应用/zones/lab/全真实验室.html` 存在，脚本链 lab-v2→full-lab*.js→experiments-data.js→full-lab-bridge.js→full-lab-fp*.js→lab-boot.js（L161-182）；深链 `#chem/#bio/#phy`（README、lab-modules hash #chem）；工程联动经 full-lab-bridge 开 `实验目录.html#exp-<id>` 与 wb-open-tool 图像模型。P-316 不重做。

## 不确定 / 待核

- `zones/lab/dist/` 是否实际存在（plugin 与 README 引用 dist/ 路径，顶层 html 亦在）
- `k01/*.js` 目录（契约 runtimeSource 提及）
- 全真 `#chem/#bio/#phy` hash 实测可达性
- 题图转模拟 scenarios 全列表；P-317 的 103 卡目录文件位置
