# P-304 回执事件 schema v1

> **P-304 第一棒交付件**｜回执事件 schema v1｜2026-12-28
> 由巧传成范大窗子智能体 p304-first（P-304 工位）起草；**草案，未落产品**；验收状态：待验收。
> 依据（本轮实读）：`调度/P-304.md`、`回执/P-302/推荐规则-v3.md` §6/§7/§10、`回执/P-205/接口需求-节上下文与深链.md` R-01/R-02/R-07 与文末第二棒补注。

---

## 1. 事件对象（必填/来源）

```json
{
  "event": "tool-usage",
  "sectionId": "WL-3-4",
  "targetId": "WL-06",
  "targetType": "lab",
  "params": {},
  "action": "打开",
  "at": "2026-12-28T10:00:00+08:00"
}
```

| 字段 | 类型 | 必填 | 取值 / 来源 | 说明 |
| --- | --- | --- | --- | --- |
| `event` | string | 是 | 固定 `"tool-usage"`（v1 唯一事件类型） | 事件名；后续新事件另立值，不复用 |
| `sectionId` | string | 是 | 学习节 id（= `unitId` = 映射表 `links[].unitId`），如 `WL-3-4`、`SX-4-4` | 来源节；也用于复原返回路由 |
| `targetId` | string | 是 | 推荐卡/工具/实验/资源 id，透传映射表 `targetId`，不改写 | **不得为 `null`**；无配套行（`targetId=null`）不产生事件 |
| `targetType` | enum | 是 | `tool` / `lab` / `lab-anchor` / `resource` / `model`（5 类，同映射表） | 透传映射表，不另造 |
| `params` | object | 是（可空 `{}`） | 透传映射表 `params`；允许键 `view` / `preset` / `hash` / `q`；**`from` 是保留键，不写进 `params`** | 原样记录当时跳转带的参数 |
| `action` | enum | 是 | `打开` / `完成` / `放弃` | 判定口径见 §2 |
| `at` | string | 是 | ISO 8601 带时区，如 `2026-12-28T10:00:00+08:00` | 事件时间（本地时钟） |

- 记录为 **append-only**：一条事件只追加、不回改；按 `sectionId` 可清理。
- 记录前置条件：仅当映射表该行 `status=可用 && clickable=true` 才可能产生 `打开`（P-302 v3 §4/§10）；`clickable=false`（待修/待接/无配套）**不写 `打开`**，也不产生 `放弃`。
- 可选扩展（不改为必填）：`reasonCode`（来自 P-302 v3 §5 原因码表），是否纳入**待核**（见 §6）。

## 2. 三种 `action` 判定口径

| action | 判定 | 写入时机 | 不算 |
| --- | --- | --- | --- |
| `打开` | 学生从学习节推荐卡 / 学习节工具 chips 进入该目标（`clickable=true` 且跳转实际发生） | 跳转发生时记一条；同一目标每次进入各记一条 | 悬停、预览、灰显/降级项（`clickable=false`）、未发生跳转的点击 |
| `完成` | 工具内产生**显式完成信号** | 完成信号回调时记一条 | 仅进入页面、仅停留、仅滚动；**不由 P-304 隐式推断** |
| `放弃` | 已 `打开` 后离开该工具且**未产生完成信号**（返回学习节、切到其他路由、卸载工具） | 离开时记一条；同一次打开只记一条 `放弃` | 未打开过就不存在放弃；已 `完成` 的那次不再记 `放弃` |

**`完成` 的「哪些算」（v1 只认显式信号，候选清单，落地前逐项确认）**：

1. 实验卡页（`#/lab/<labId>`）的显式「完成/标记完成」按钮触发；
2. 分步演示走到终步并触发完成事件（仅当工具侧确有终态信号时）；
3. 工具内显式提交/保存结果成功的回调。

> 以上 3 项为候选口径，均须由 P-301/工具负责人确认是否有对应事件；**未确认前一律不写 `完成`**（查不到写「待核」，不臆造信号）。
> v1 **不设停留时长阈值**（避免以时长猜测完成），`放弃` 只按「离开且未完成」判定。

## 3. 本地不联网声明

- 回执仅写本地（`localStorage` 或本地文件），**不发网络请求、不埋点、不上传、不跨设备同步**。
- 不采集任何身份信息；不把回执传给任何远端服务。
- 统计只在本机读取本地记录完成；无网络统计。

## 4. 最近使用规则

| 项 | 规则 |
| --- | --- |
| 存储键 | `sz:tool-usage:receipt:v1`（事件日志，append-only）与 `sz:tool-usage:recent:v1`（最近使用索引） |
| 结构 | `{ schema: "shouzhong/tool-usage-recent/v1", items: [{ sectionId, targetId, targetType, lastAt }] }` |
| 上限 | **≤ 8 条**（与 P-301 常用条一致）；超出丢最旧 |
| 去重 | 按 `(sectionId, targetId)` 去重，保留最新 `lastAt` 并移到队首 |
| 排序 | 按 `lastAt`（该目标最近一次 `action=打开` 的 `at`）**降序**；同值按 `targetId` 字典序 |
| 计数口径 | 只以 `打开` 刷新最近使用；`完成`/`放弃` 不刷新排序（避免「放弃也算用过」） |
| 写入时机 | 每次 `打开` 时 upsert + 重排 + 截断到 8 |
| 清理 | 支持按 `sectionId` 删除该节全部条目；支持一键清空 |
| 消费方 | P-302 排序第 ③ 位「最近使用」（P-302 v3 §6）读取 `recent` 索引，不改事件日志 |

## 5. 返回学习节：`return=#lesson/<unitId>`，来源不丢

- 跳转层统一追加：`from=<unitId>&return=#lesson/<unitId>`（URL 编码：`from=WL-3-4&return=%23lesson%2FWL-3-4`）。
  - 例：`#/lab/WL-06?from=WL-3-4&return=%23lesson%2FWL-3-4`
  - 例：`openTool('lab-phy',{hash:'#equilibrium',from:'WL-3-4',return:'#lesson/WL-3-4'})`
- **勘误**：`#/learn/<unitId>` 不是产品路由（`router.js` 无 `learn/` 规则）；实际路由为 `#lesson/<unitId>`（P-205 第二棒补注）。
- **来源不丢**：`from` 为保留键，不写进 `params`、不双写；工具页/实验卡页/返回条全程透传 `from`；无 `from` 不显示返回按钮；不得用 `#toolbox` 泛总览冒充返回。
- 返回按钮文案：`← 返回「{节标题}」学习节`。
- 回执侧复原：`returnRoute = "#lesson/" + sectionId`，由事件的 `sectionId` 唯一确定，无需在事件里另存 `return`。
- 现状（P-205 复查）：R-01 / R-02 / R-07 **3/3 未接通**（归 P-301），返回按钮暂不可用，属缺口，不冒充通过。

## 6. 字段对齐表（P-302 v3 ↔ P-304 schema v1）

| P-302 v3 字段（§10） | P-304 schema 字段 | 结论 |
| --- | --- | --- |
| `sectionId`（string，必填，= unitId） | `sectionId`（string，必填） | **同名**，直接对齐 |
| `targetId`（string，必填，透传不改写） | `targetId`（string，必填，非 null） | **同名**；补充：`targetId=null` 的无配套行不入记录 |
| `action`（enum `打开/完成/放弃`，必填） | `action`（enum `打开/完成/放弃`，必填） | **同名同枚举**；补充口径：仅 `clickable=true` 可写 `打开`；`放弃`＝打开后未完成即离开（P-301 显式回调，不隐式推断）；`完成` 只认显式信号 |
| `timestamp`（string，ISO 8601 带时区，必填） | `at`（string，ISO 8601 带时区，必填） | **改名**（`timestamp` → `at`）：语义相同、字面不同；落地前须二选一：建议记录侧统一读 `at`，P-304 写入时接受 `timestamp` 作为兼容别名读入、写出统一 `at`（**待主对话裁定**） |
| `reasonCode`（可选扩展，P-302 v3 §10） | 未纳入必填；候选可选字段 `reasonCode` | **待核**（是否纳入由主对话裁定） |
| —（无） | `event`（固定 `"tool-usage"`） | **P-304 新增**（P-302 无对应） |
| —（无） | `targetType`（5 类枚举，透传） | **P-304 新增**（P-302 无对应） |
| —（无） | `params`（object，透传；`from` 不写入） | **P-304 新增**（P-302 无对应） |

- 存储：两者一致＝本地、append-only、按 `sectionId` 可清理、不联网。
- 用途：§4 最近使用（P-302 排序第 ③ 位）+ P-304 推荐效果统计。

## 7. 声明：点击 ≠ 掌握（证据契约红线）

> **回执只作活动/回执证据（打开、完成、放弃），不是掌握证据；不得据此写「已过关 / 已掌握」，掌握判定只认 A 级客观证据（自评永不计掌握）。**

- 任何回执事件（含 `完成`）都**不**写入掌握度字段、不改变 `Mastery`。
- 「完成」只表示「工具内产生过完成信号」，不等于「学会/过关」。

## 8. 样例

```json
{"event":"tool-usage","sectionId":"WL-3-4","targetId":"WL-06","targetType":"lab","params":{},"action":"打开","at":"2026-12-28T10:00:00+08:00"}
{"event":"tool-usage","sectionId":"WL-3-4","targetId":"WL-06","targetType":"lab","params":{},"action":"完成","at":"2026-12-28T10:06:12+08:00"}
{"event":"tool-usage","sectionId":"WL-3-4","targetId":"分步演示.html#WL-06","targetType":"lab-anchor","params":{"hash":"#WL-06"},"action":"打开","at":"2026-12-28T10:08:30+08:00"}
{"event":"tool-usage","sectionId":"WL-3-4","targetId":"分步演示.html#WL-06","targetType":"lab-anchor","params":{"hash":"#WL-06"},"action":"放弃","at":"2026-12-28T10:09:05+08:00"}
```

- 反例（不得写）：对 `upcoming`/`excluded` 中 `clickable=false` 的目标写 `打开`；对 `无配套`（`targetId=null`）写任何事件；把 `完成` 写成「已掌握」。

## 9. 待核与边界

| 项 | 状态 | 说明 |
| --- | --- | --- |
| `timestamp` ↔ `at` 命名 | **待核** | P-302 叫 `timestamp`，P-304 叫 `at`；落地前由主对话裁定统一 |
| `完成` 的 3 类候选信号是否存在 | **待核** | 需 P-301/工具负责人确认回调点；未确认不写 `完成` |
| `reasonCode` 是否纳入 | **待核** | P-302 v3 标可选，P-304 待主对话裁定 |
| 返回路由 R-01/R-02/R-07 | **未接通（3/3）** | 归 P-301；本件只给口径，不冒充通过 |
| 事件落盘实现 | **未做** | 本棒只出 schema 草案，不改 `应用/`、`content/` |

## 10. 本棒验收对照（照 `调度/P-304.md`）

- [x] 回执事件 schema v1（`event/sectionId/targetId/targetType/params/action/at`）——§1
- [x] 三种 `action` 判定口径 + 本地不联网声明——§2、§3
- [x] 最近使用规则（键/上限 ≤8/排序）——§4
- [x] 返回学习节用 `#lesson/<unitId>`；来源不丢——§5
- [x] 「点击≠掌握」显式声明——§7
- [x] P-302 ↔ P-304 字段对齐表——§6

| 字段 | 内容 |
| --- | --- |
| 已用编号 | 无（schema 草案，不占知识点编号） |
| 已定粒度 | 事件对象 / action 口径 / 本地存储 / 最近使用 / 返回路由 / 字段对齐 / 声明 |
| 已用词表 | 回执事件、tool-usage、sectionId、unitId、targetId、targetType、params、action（打开/完成/放弃）、at、timestamp、最近使用、`#lesson/<unitId>`、from、return、clickable、点击≠掌握、A 级客观证据 |
| 已定边界 | 只写 `回执/P-304/`；不改 `应用/`、`content/`、`法/`、`项目总表.json`、他人状态；不联网统计；不写掌握度 |
| 对齐声明 | 与 `调度/P-304.md`、`回执/P-302/推荐规则-v3.md` §6/§7/§10、`回执/P-205/接口需求-节上下文与深链.md` R-01/R-02/R-07 及第二棒补注对齐；待核项见 §9 |
