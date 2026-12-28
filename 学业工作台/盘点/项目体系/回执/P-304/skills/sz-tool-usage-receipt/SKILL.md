---
name: sz-tool-usage-receipt
description: P-304 工具使用回执与学习联动：定义本地回执事件 schema v1（打开/完成/放弃）、最近使用规则、返回学习节 #lesson/<unitId> 与点击≠掌握声明，供巧传成范推荐与统计使用。何时用：要记录或核对学生在学习节进工具的回执、或做 P-302 字段对齐时。触发词：工具回执、使用记录、最近使用、点击≠掌握、tool usage receipt。
---

# sz-tool-usage-receipt · 工具使用回执

- **项目号**：P-304（巧传成范-大项目 P-300 下）
- **成熟度**：草稿（v1 草案，未落产品；连续稳定 ≥3 次且验收通过后才升「可交接」）
- **何时用**：学生从学习节进入工具/实验/资源后要记本地回执；或做 P-302 推荐排序（最近使用）、P-304 字段对齐、口径核对时。
- **输入**：映射表 `unitId-targetId-map.json` 的该行（`unitId` / `targetId` / `targetType` / `params` / `status` / `clickable`）；事件动作（`打开` / `完成` / `放弃`）；本地时钟。
- **输出**：本地回执事件（`sz:tool-usage:receipt:v1`，append-only）与最近使用索引（`sz:tool-usage:recent:v1`，≤8 条）；不写掌握度、不联网。

## 事件 schema v1

```json
{"event":"tool-usage","sectionId":"WL-3-4","targetId":"WL-06","targetType":"lab","params":{},"action":"打开","at":"2026-12-28T10:00:00+08:00"}
```

| 字段 | 必填 | 来源 |
| --- | --- | --- |
| `event` | 是 | 固定 `"tool-usage"` |
| `sectionId` | 是 | 学习节 id = `unitId` |
| `targetId` | 是 | 映射表 `targetId`（不得为 `null`） |
| `targetType` | 是 | `tool/lab/lab-anchor/resource/model` |
| `params` | 是（可空 `{}`） | 映射表 `params`（`view/preset/hash/q`；`from` 为保留键，不写入） |
| `action` | 是 | `打开 / 完成 / 放弃` |
| `at` | 是 | ISO 8601 带时区 |

## 工作流步骤

1. 读映射表该节行；仅 `status=可用 && clickable=true` 才可进入 → 写 `打开`；`clickable=false` 不写 `打开`、不写 `放弃`。
2. `打开`：跳转发生时追加一条事件，并 upsert 最近使用索引（按 `(sectionId,targetId)` 去重、移到队首、截断 ≤8）。
3. `完成`：只在工具侧显式完成信号回调时写（实验卡完成按钮 / 演示终步 / 提交保存成功，**待确认**）；未确认不写。
4. `放弃`：该次 `打开` 后离开工具且未完成 → 写一条 `放弃`（同次打开只一条；已 `完成` 的不再记 `放弃`）。
5. 返回学习节：跳转层统一追加 `from=<unitId>&return=#lesson/<unitId>`（URL 编码 `%23lesson%2F<unitId>`）；`from` 保留不丢；无 `from` 不显示返回按钮。
6. 只作活动/回执；**不写「已掌握/已过关」**（掌握只认 A 级客观证据）。

## 最近使用规则

- 键：`sz:tool-usage:recent:v1`；结构 `{schema:"shouzhong/tool-usage-recent/v1", items:[{sectionId,targetId,targetType,lastAt}]}`
- 上限 **≤8**（与 P-301 常用条一致），超限丢最旧；排序按 `lastAt`（最近一次 `打开` 的 `at`）降序，同值按 `targetId` 字典序
- 只由 `打开` 刷新排序；按 `sectionId` 可清理

## 自动化命令

- 验收（主对话代跑）：`node "E:\高中系统工程\学业工作台\盘点\项目体系\relay-dispatch.mjs" --check`
- schema 最小自检（示例，一行）：

```bash
node -e "const e={event:'tool-usage',sectionId:'WL-3-4',targetId:'WL-06',targetType:'lab',params:{},action:'打开',at:'2026-12-28T10:00:00+08:00'};const k=['event','sectionId','targetId','targetType','params','action','at'];const m=k.filter(x=>!(x in e));if(m.length||!['打开','完成','放弃'].includes(e.action)||typeof e.targetId!=='string')process.exit(1);console.log('schema-ok')"
```

## 数据反馈字段

`action` 分布（打开/完成/放弃）、`sectionId` 维度统计、`targetType` 维度统计、可选 `reasonCode`（待核）；最近使用命中率（供 P-302 排序第 ③ 位）。全部本地统计，不上传。

## sourceRefs

| 来源 | 版本/日期 | 许可 | 借用 | 改造边界 |
| --- | --- | --- | --- | --- |
| `回执/P-302/推荐规则-v3.md` §6/§7/§10 | v3，2026-12-28 | 项目内部件 | 四字段（`sectionId/targetId/action/timestamp`）与排序第 ③ 位 | 改名 `timestamp→at`；新增 `event/targetType/params`；口径以本件为准 |
| `回执/P-205/接口需求-节上下文与深链.md` R-01/R-02/R-07 + 第二棒补注 | 2026-12-28 | 项目内部件 | `from=<unitId>&return=#lesson/<unitId>`、参数口径 | 只引用口径，不改接口 |
| `调度/P-304.md` | 2026-12-28 | 项目内部件 | 本棒任务与验收判据 | — |

- 无外部代码/仓库借用；本项目内部自研，无第三方许可依赖。

## 验收命令

```powershell
node "E:\高中系统工程\学业工作台\盘点\项目体系\relay-dispatch.mjs" --check
```

## 常见坑

- 把 `upcoming`/`excluded`（`clickable=false`）记成 `打开` → 违规；灰显/降级项无点击。
- 对 `无配套` 行（`targetId=null`）写事件 → 违规，应不入记录。
- 把 `完成` 当「已掌握/已过关」→ 违反证据契约红线。
- 用 `#/learn/<unitId>`（误写）作返回路由 → 必须 `#lesson/<unitId>`；不得用 `#toolbox` 冒充返回。
- 把 `from` 写进 `params` 或双写 → `from` 是保留键。
- 把 `timestamp` 与 `at` 混写 → 落地前须二选一（待主对话裁定）。
- 未确认工具完成信号就写 `完成` → 不臆造，写「待核」。
