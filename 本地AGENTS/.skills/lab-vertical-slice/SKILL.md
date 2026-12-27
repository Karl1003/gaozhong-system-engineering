---
name: lab-vertical-slice
version: 0.1.0
maturity: 试跑
status: installed-试跑
description: 把已有实验卡／器材／模型接成可计算、可操作、可观测、可恢复、只发 B 类仿真活动证据的垂直切片；覆盖先预测后观测、会话恢复、宿主幂等回执与 Flash 交接。用于新增探究闭环实验、接实验室宿主或复制到新学科切片。
---

# LAB 垂直切片

## 何时使用

已有实验目录、演示或器材，但缺统一定义、运行会话、可信观测或学习活动回执时使用。不要把“新增页面／器材数／覆盖率”当成实验闭环。

## 当前落地状态（2026-12-27 吸收）

- 产品入口：`学业工作台/应用/zones/lab/欧姆定律闭环.html`，资源在 `zones/lab/ohm-law/`，已登记 `contracts/lab-modules.json`，并在 `实验目录.html` 与 `labkit.js` 露出入口。
- 宿主回执：`src/modules/tool-bridge.js` 只接受 `.lab-embed-main iframe` 且同源（本地 `file:` 为 `null` origin）的 `wb-lab-evidence`；`lab_done` 强制 `simulation=true / evidenceGrade=B / masteryEligible=false`，按事件 ID 幂等，只写 `WB.LearningStore` 活动日志。
- `src/app.js` 已把 `graphView` 从 `wb-open-tool` 透传到巧传成范嵌页查询参数；`labkit.js` 的 LAB iframe 带 `labProtocol=1`。
- 边界：当前欧姆切片仍是 `demo-not-curriculum` 演示 Unit；不得把仿真 B 类证据写成已掌握或 A 类证据；正式 Unit／教材册节待学科负责人核定。
- 工作流与交接：`references/workflow.md`、`references/references.md`、`references/FL-LAB-01.md`。

## 必须遵守

1. 用户写权优先：外援／Flash 只写指定收件箱；主线决定产品合入。
2. 先读目标目录规则与现有实现；复用既有对象、器材与内容，不另造平行注册表。
3. 先逻辑后拆解：公式／规则先列证据与反例，再拆定义、会话、引擎、视图、适配。
4. 仿真 = B 类 `simulation`，`masteryEligible=false`；不能写成已掌握、A 类证据或客观答题。
5. 没有教材／公式／器材依据写“待核”；不得复制授权不明代码或上传项目资料。

## 输入

- 一张实验卡或一个明确模型；目标 Unit 或显式 demo 标记。
- 已有对象／器材／页面与宿主契约；可用公式及适用范围。
- 输出目录、允许的验证命令、浏览器与存储边界。

## 工作流（与 `references/workflow.md` 配套）

1. **定边界**：区分演示、探究、自由装配；写模型假设与排除项。
2. **定唯一事实**：`ExperimentDefinition` 为静态定义，`Session` 为唯一可变事实；Observation／Evidence 可重放，View 只投影。
3. **定引擎**：输入、单位、参考方向、异常和残差先写预期；实现后至少一个能推翻简单模型的反例。
4. **定任务链**：orient→predict→operate→observe→explain；有效观测绑定新预测，参数变更使待记录结果失效。
5. **定宿主**：仅已知 LAB iframe；事件 ID 幂等；`lab_done` 只进活动日志。
6. **验证**：纯函数→语法→真实浏览器→刷新恢复→窄屏→证据边界；保留失败样例与未覆盖项。
7. **回传**：SKILL 版本、工作流、正例／反例、feedback 字段、耗时和卡点；主线独立复跑。

## 硬验收

- 同一会话驱动操作、数据与导出；会话无函数／DOM／整个模块对象。
- 完成至少三组有效观测与三组预测，解释引用实际观测；无预测、开路、非法端口不记有效观测。
- 重复记录不重复计，参数改变使旧运行失效，刷新恢复定义／引擎／会话／观测一致。
- 引擎断言含参考方向、单位和反例；浏览器控制台无错误，页面无横向溢出。
- `lab_done` 的 B／simulation／masteryEligible=false 不能被发送方或接收方绕过。

## 禁止

- 不用“测试通过”替代物理／学科审查，不用预测命中率替代掌握。
- 不改断言去匹配错误输出；先在规则层复算并说明预期。
- 不把 `mod` 或视图状态序列化进 Session；不整目录覆盖主线产品。
- 不自行升级为“可交接”：需同一工作流连续稳定 ≥3 次且验收通过。

## 交付

候选代码／补丁、定义与契约、测试命令、正例／反例、浏览器 QA、feedback.json、manifest 与待核清单。基线实现见产品 `zones/lab/ohm-law/`；Flash 字段与步骤见 `references/FL-LAB-01.md`。