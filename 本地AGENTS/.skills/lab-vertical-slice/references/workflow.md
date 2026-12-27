# 工作流编排 · LAB 垂直切片 v0.1.0

> 成熟度：试跑。欧姆基线切片已跑通一次完整流程，但尚不满足连续三次稳定跑通，不能直接标“可交接”。

| 阶段 | 输入→动作 | 产物 | 自动化点 | 人工闸门 |
|---|---|---|---|---|
| W0 接单 | 实验卡、既有资产、写权→确认范围与依据 | 范围卡、待核表 | 路径与必填字段检查 | 学科／主线确认正式 Unit 与内容 |
| W1 反例 | 旧实现→列输入、规则、预期、失效条件 | 正例与反例设计 | 旧测试复跑、反例断言 | 物理／学科终审，不改绿错误输出 |
| W2 定义 | 卡片、器材→生成静态定义 | definition、gear、readings、limitations | schema、UID／端口／引用检查 | 内容负责人定稿 |
| W3 会话 | 定义→创建唯一可变 Session | 预测、运行快照、观测、解释、事件 | 状态机、绑定、去重、持久化测试 | 证据边界审查 |
| W4 引擎 | 快照→求解、诊断、按 UID 读数 | 数值、参考方向、残差、异常 | 纯函数数值／反例／类型测试 | 公式与模型适用范围 |
| W5 投影 | Session→操作台、表格、导出 | 页面与本地存储 | DOM smoke、真实点击、窄屏 | 视觉与学习可用性确认 |
| W6 宿主 | 完成会话→`lab_seen/lab_done` | B 类活动事件 | frame/origin/schema/idempotency | 主线确认 LearningStore 合入 |
| W7 交接 | 全量证据→Flash 小样与反馈 | 交接包、feedback、manifest | 统一 verify、哈希回读 | 连续三次稳定后才升级成熟度 |

## 回路与退出门

- W1/W4 失败：回模型层，禁止只改预期；W2/W3 失败：回契约层，禁止页面自行补状态。
- W5 失败：保留核心可用产物，记录具体浏览器缺口；W6 未接入：可交付本地会话，但不得宣称已进入主应用学习闭环。
- 每次 Flash 回传 `成功／失败／卡点／样例／耗时`，反馈字段见 `references/FL-LAB-01.md` 与收件箱包内 `contracts/feedback.schema.json`。
- 三轮不同实验或同一流程三次独立复跑，全部满足硬验收且无未决 P0，才可由主线把成熟度改为“可交接”。

## 当前产品基线验收

在工程根 `E:\高中系统工程` 执行：

```powershell
node "学业工作台/应用/zones/lab/ohm-law/test-core.cjs"
node "学业工作台/收件箱/20261227-商汤-LAB架构完善包/patches/test-integration.cjs"
node "学业工作台/收件箱/20261227-商汤-LAB架构完善包/scripts/verify-package.cjs"
```

产品接入检查：

```powershell
Set-Location "学业工作台/应用"
node scripts/check-lab-contract.mjs
.\scripts\check-all.ps1
```

浏览器验收须用本地 HTTP 与受管浏览器，不拿 `file://` 推断替代宿主验收；至少走通「实验目录或实验目录与交互台入口 → 预测 → 三组观测 → 解释 → 完成 → 父页 LearningStore 收到 `lab_done` → 刷新恢复会话」。