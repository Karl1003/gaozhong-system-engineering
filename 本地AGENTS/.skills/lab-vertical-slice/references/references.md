# 定点参考

## 产品内基线（2026-12-27 合入）

- `学业工作台/应用/zones/lab/ohm-law/lab-experiment.js`：会话、预测绑定、观测、解释、完成与 `lab_done`。
- `学业工作台/应用/zones/lab/ohm-law/lab-dc-engine.js`：理想直流 MNA；只作电学样板，其他学科不机械套用。
- `学业工作台/应用/zones/lab/ohm-law/ohm-app.js`：一次运行只有一个 `pendingResult`，参数修改使其失效；嵌入时使用精确 `targetOrigin`（`file:` 为 `*`）。
- `学业工作台/应用/src/modules/tool-bridge.js`：宿主侧 `wb-lab-evidence` 来源／origin／协议／幂等与证据边界，`wb-open-tool` 透传 `view`。
- `学业工作台/应用/src/app.js`：`toolGraphQuery/openTool` 的 `graphView` 透传。
- `学业工作台/应用/src/modules/labkit.js`：欧姆切片入口与 `labProtocol=1` 嵌入参数。

## 来源与过程证据

- 收件箱原件：`学业工作台/收件箱/20261227-商汤-LAB架构完善包/`（候选包，保持不覆盖）。
- `patches/host-adapters.js`、`patches/graph-view-contract.js`：来源／origin／协议／幂等与视图白名单的原始规范实现。
- `research/lab-architecture/诊断与架构收口报告.md`：诊断、目标架构、退役建议与 P0–P4 路线。
- `FL-LAB-01.md`：Flash 字段、正例、反例、验收命令。

## 依据边界

`I=U/R` 为理想直流稳态模型关系；实际小灯泡温变、电表误差、电源内阻与接触电阻等须单独建模或列为限制。MNA 数值结果证明的是该数学模型下的计算一致性，不证明真实器材、教材册节或学习效果。当前 `WL-DEMO-OHM` 是 `demo-not-curriculum` 演示 Unit，不能伪称学科审定。