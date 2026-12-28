# P-400-E04 内容健康度看板 · 产品规格草案（e04-spec）

- 项目号：P-400 法依程式（治理演化）→ 元素 P-400-E04「内容健康度看板」
- 任务：立项卡验收判据「activeStock/repairQueue/周增量可读」的一页产品规格
- 性质：**只读设计草案**（子智能体 e04-spec，2026-12-28）。不写产品代码，不改 `content/`、`应用/`、`法/`、`状态/`、`项目总表.json`；正式落盘与产品实现由有写权者（主线 / P-400 主对话）决定。
- 数据日期：2026-12-28（指标快照取自只读输入，见 §2 与 §4 数据源）

---

## 1. 看板目的与不做项

### 1.1 目的（解决什么）

给「法依程式」治理演化台一个**一眼可读的只读健康度快照**，回答三个问题：

1. **可学内容有多少**（activeStock，分「学习账 / 工厂账」两本账看）；
2. **待修队列有多长**（repairQueue，以及单独隔离的 quarantined）；
3. **本周有没有净推进**（周增量，相对基线 commit `9387af27`，2026-12-21）。

以及一张按科分布表、一条缺口队列（unmapped / topics gap / openSlots），让「下一步该修哪科、哪类缺口」有数可依。

### 1.2 不做项（边界，硬约束）

| # | 不做 | 说明 |
|---|---|---|
| N1 | 不改产品代码 | 本件只交规格；产品侧由主线按本规格落 `应用/src/`、`应用/data/` 与 `check-*` |
| N2 | 不改 `content/` | 不改 `admission-status.json`、`question-map.json`、`topics/*`、`content-factory/batch-*.json` |
| N3 | 不改法 | 不增删 `学业工作台/法/` 任何文件；不替 P-405 下合宪判 |
| N4 | 不另立内容面 | 看板是法依程式台内的一个只读区块，不设「内容·治理」独立面（立项卡不做项） |
| N5 | 不新增一级导航 | 不新增顶级入口/一级 tab；挂法依程式页内（现有内容工厂面板旁），一级入口 5 个封顶不变 |
| N6 | 不做写入/流转动作 | 看板只读快照，不放准入、修复、回退按钮；六态流转属 P-401 内容工厂引擎 |
| N7 | 不混算两本账 | 学习账（`admission-status.json`）与工厂账（`content-factory/batch-*.json`）分列，**禁止相加或互称 active** |
| N8 | 不手填数字 | 全部数字从源 JSON 实时派生；不得在视图/规格外写死（现产品 `build-content-factory.mjs` 已去 800 硬编码为先例） |
| N9 | 不替用户学习运行 | 不做「今日该学什么」；那是解行相应（P-2xx）的职责 |

---

## 2. 指标口径

> 口径总则：**同一个事实只有一个主人**；每个指标写明「定义 / 唯一源文件 + 字段 / 当前快照值 / 注记」。所有当前值均为 2026-12-28 只读快照，产品实现时不得硬编码。

### 2.1 顶部三数

| 指标 | 定义 | 唯一源（字段） | 当前快照 | 口径注记 |
|---|---|---|---|---|
| **activeStock（学习账）** | 已挂节、可练的 active 题数 | `content/learning/admission-status.json → counts.byStatus.active`（同源 `question-map.json → counts.byStatus.active`） | **32** | 挂节依据 `question-map.json → entries[].secId/typeId`；32/32 有 secId，0 缺 0 坏。**必须标「学习账」** |
| **activeStock（工厂账）** | 内容工厂批次已准入的 active 题数 | `content/content-factory/batch-20261227-A.json → counts.active`（`items[].state == "active"`） | **50** | 50/50 **无 secId**、未进 `admission-status.json`、全在 `question-map.json → unmapped`。**必须标「工厂账」**，不得称学习 active |
| **repairQueue** | 学习账中 `needs-repair` 存量（缺答案/解析待修） | `admission-status.json → counts.byStatus["needs-repair"]`（同源 `question-map.json → counts.byStatus["needs-repair"]`） | **771** | 只计学习账；数学 628 / 物理 63 / 化学 72 / 生物 8。**不含 quarantined** |
| **quarantined（单列）** | 隔离题数，不可练、不计 count、不计证据 | `admission-status.json → counts.byStatus.quarantined` | **12** | 单列展示，不并入 repairQueue；全部数学（GUIDE-SX-M01/M05/M09，溯源挂载保留在 entries，运行时 `questionActive` 拦下） |
| **周增量（学习账）** | 相对基线 commit 以来学习账 active 的净增 | `admission-status.json → statuses[].statusUpdatedAt`（按日期聚合） | **+29**（3 → 32） | 基线：2026-12-21 提交 `9387af27`；2026-12-27 H1 合入 29 题（`statusUpdatedAt=2026-12-27`，主线异源复核 29/29）。基线时 active=3（GK2026-SX-06/13/19） |
| **周增量（工厂账）** | 工厂批次在本周新增的 active | `batch-20261227-A.json → week.activeDelta`（引擎 `summarize().weeklyActiveDelta`） | **+50** | 基线时工厂批次不存在；`check-content-factory.mjs` 断言 `weeklyActiveDelta === 50`。**与学习账 +29 分列，不可相加（+79 无意义）** |

**周增量口径（首版采用，标「待核」见 §5-R1）**：`周增量 = 当前 active − 基线 commit 9387af27 时点 active`，两本账各自计算、分列显示，并注明「基线 2026-12-21 · commit 9387af27」。窗口不是「自然周」，是「自基线以来」；若主对话裁定改为滚动 7 天或自然周，须同步改基线并重算。

### 2.2 mapped / unmapped

| 指标 | 定义 | 源 | 当前快照 | 注记 |
|---|---|---|---|---|
| **mapped** | 已进入 `question-map.json → entries` 的题（含挂节溯源） | `question-map.json → counts.mapped` | **815** | = active 32 + needs-repair 771 + quarantined 12；与学习账总数 815 同源 |
| **unmapped** | 未命中别名表、未进 entries 的题 | `question-map.json → counts.unmapped` | **75** | 分科：SX 16 / WL 14 / HX 19 / SW 26；其中内容工厂 50 条（reason=「knowledge 未命中别名表」）＋ 其余 25 条；含坏题 2（GK2026-SX-03、GK2026-SX-15，禁止挂节/练用） |
| mapped 内状态 | — | `question-map.json → counts.byStatus` | active 32 / needs-repair 771 / quarantined 12 / unmarked 0 | 与学习账一致 |

### 2.3 topics gap / openSlots

| 指标 | 定义 | 源 | 当前快照 | 注记 |
|---|---|---|---|---|
| **专题数** | `content/topics/*/*.json` 中 `status=active` 的专题 | `content/topics/<科>/*.json` | **20** | 六科：YW 6 / SX 4 / YY 4 / WL 1 / HX 3 / SW 2 |
| **topics gap（quiz）** | 专题 `dimensions[].gap` / `entities[].gap` 中 `quiz` 缺口合计 | 同上 | **398** | 口径＝dimensions/entities/exam/methods 四类；**含 combos 与 cells 全量 466**（另一口径，展示时二选一并注明）；全部 `refs.quiz` 为空数组（0 引用） |
| **openSlots** | 专题未填槽位 | 同上 `openSlots[].status` | **97**（open 85 / filled 12） | 分科见 §2.4 |

### 2.4 按科分布（六科横向）

| 科 | 书 | 节 | 题型节 | 挂题节 | 学习账 active | needs-repair | quarantined | unmapped | topics gap quiz | openSlots（open/filled） | 节点（有卡/空） |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 语文 YW | 必修上 | 43 | 0 | 0 | 0 | 0 | 0 | 0 | 104 | 30（29/1） | 319（未入 node-card） |
| 数学 SX | 必修一 | 25 | 25 | 24 | 32 | 628 | 12 | 16 | 86 | 20（18/2） | 205（180/25） |
| 英语 YY | 必修一 | 41 | 0 | 0 | 0 | 0 | 0 | 0 | 75 | 19（19/0） | 270（未入 node-card） |
| 物理 WL | 必修一 | 19 | 19 | 18 | 0 | 63 | 0 | 14 | 26 | 4（2/2） | 39（12/27） |
| 化学 HX | 必修一 | 11 | 11 | 9 | 0 | 72 | 0 | 19 | 63 | 15（12/3） | 81（37/44） |
| 生物 SW | 必修1 | 19 | 3 | 3 | 0 | 8 | 0 | 26 | 44 | 9（5/4） | 2（2/0） |
| **合计** | 6 科 | **158** | — | — | **32** | **771** | **12** | **75** | **398** | **97（85/12）** | **327（231/96）** |

- 节点列仅统计已入 `node-card.json` 的 4 科（SX/WL/HX/SW）；语文/英语未进 `learning/types.json`，无节级题型/卡片通路（P-402 缺口 YW-1、YY-1）。
- 工厂账 50 题按科：SX 16 / HX 19 / WL 14 / SW 1（与学习账分列，不并入上表 active 列）。

### 2.5 辅助口径（列注记，不占顶部三数）

| 项 | 值 | 源 | 注记 |
|---|---|---|---|
| 内容债卡片 noProv | 122（language 121 + other 1） | `content/reports/content-debt.json → totals` | generated 2026-12-07，**未覆盖 12-27 工厂批次** |
| 卡片质量标记 | FRAG 71 / OCR 35 / LONG 3 / FIXED 7 | 同上 | 同上 |
| 静默漏扫 | 1182 题未入 question-map 索引 | `content/manifest.json → warnings[0]` | 源在 `content/quiz/banks/`，定位可查但不可练 |
| 卡片总数 | 口径不一（见 §5-R3） | `status.json counts.cardsInBoards 1670` / `content-debt.totals.cards 1901` / `content/manifest counts.cardsTotal 1947` / `product-manifest knowledge cards 1881` | **四套口径并存，看板首版不显示卡片总数，只列注记** |

---

## 3. 首版版式（法依程式页内只读区块）

### 3.1 结构（自上而下）

```text
┌──────────────────────────────────────────────────────────────────────────┐
│ 法依程式 · 内容健康度（只读快照 · 2026-12-28 · 基线 9387af27）            │
│ ┌──────────────┐ ┌──────────────────────┐ ┌──────────────────────────┐ │
│ │ activeStock  │ │ repairQueue          │ │ 周增量（自 2026-12-21）   │ │
│ │ 学习账 32    │ │ 771                  │ │ 学习账 +29 · 工厂账 +50   │ │
│ │ 工厂账 50    │ │ quarantined 12（单列）│ │ （两本账分列，不合计）    │ │
│ └──────────────┘ └──────────────────────┘ └──────────────────────────┘ │
│ ┌────────────────────────── 两本账（并列，不合并） ──────────────────┐ │
│ │ 学习账 admission-status.json：total 815 = active 32 / needs-repair  │ │
│ │ 771 / quarantined 12；mapped 815，unmapped 75                       │ │
│ │ 工厂账 batch-20261227-A：active 50（无 secId 50/50，未进学习账）    │ │
│ │ 工厂抽检 10/10 · 规则 CF-ADMIT-01 · digest 4d5ac49b0e18f0b6         │ │
│ └────────────────────────────────────────────────────────────────────┘ │
│ ┌────────────────────────── 按科表（六科） ──────────────────────────┐ │
│ │ 科 | 书 | 节 | 题型节 | 挂题节 | active | needs-repair | quarantined│ │
│ │    | unmapped | topics gap | openSlots(open/filled) | 节点(有卡/空) │ │
│ │ （六行 + 合计行，数值见 §2.4）                                       │ │
│ └────────────────────────────────────────────────────────────────────┘ │
│ ┌────────────────────────── 缺口队列（按优先级） ────────────────────┐ │
│ │ ① needs-repair 771（数学 628 为首）                                  │ │
│ │ ② unmapped 75（工厂 50 + 其他 25；坏题 2 禁挂节）                    │ │
│ │ ③ topics gap 398 / openSlots 97（语文 104/30 为首）                  │ │
│ │ ④ 静默漏扫 1182（manifest warnings[0]）                              │ │
│ │ ⑤ 内容债 cards noProv 122（generated 2026-12-07，未覆盖 12-27 批次） │ │
│ │ 每行：数量 + 来源文件 + 责任项目（P-401/P-402/P-404）                │ │
│ └────────────────────────────────────────────────────────────────────┘ │
│ ┌────────────────────────── 数据源与口径注记 ────────────────────────┐ │
│ │ · 学习账/工厂账分列，禁止相加；quarantined 不计入 repairQueue         │ │
│ │ · 周增量＝相对基线 commit 9387af27（2026-12-21）净增，非自然周       │ │
│ │ · 快照时间、源文件清单、digest/字段路径；全部数字派生、不手填         │ │
│ │ · 卡片总数口径待核（四套并存），首版不显示                            │ │
│ └────────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────┘
```

### 3.2 版式要点

1. **顶部三数**：`activeStock`（学习账 32 / 工厂账 50 分两行显示，各自带账名标签）/ `repairQueue`（771，副标 quarantined 12 单列）/ `周增量`（学习账 +29 · 工厂账 +50，分列）。
2. **下方四块**：两本账 → 按科表 → 缺口队列 → 数据源与口径注记。区块顺序固定，不可把按科表放到两本账之前（先总后分）。
3. **只读**：无按钮、无交互控件、无表单；不注册事件（沿用 `status.js` 的只读快照模式）。
4. **机器可读属性**（供 `check-*` 断言，沿用 `data-cf-*` 先例）：`data-ch-panel`、`data-ch-active-learning`、`data-ch-active-factory`、`data-ch-repair`、`data-ch-quarantined`、`data-ch-week-learning`、`data-ch-week-factory`、`data-ch-mapped`、`data-ch-unmapped`、`data-ch-topics-gap`、`data-ch-open-slots`、`data-ch-baseline="9387af27"`。
5. **不泄题号**：可见文本不显示题号 ID（沿用内容工厂面板约束，`check-content-factory.mjs` 已断言 `GK2026-` 不出现在面板可见文本）。
6. **挂载位置**：法依程式页（`#build`）内、现有内容工厂面板（`content-factory.js` `renderPanel`）之后；**不新增一级导航**。若主线决定改造现有面板而不是并列，须保留六态流与抽检信息。
7. **窄屏**：顶部三数在窄屏折为单列；按科表横向滚动或折为卡片。
8. **数据源注记**必须写明：`admission-status.json`、`question-map.json`、`batch-20261227-A.json`、`content/topics/*/*.json`、`content/manifest.json`、`content/reports/content-debt.json`；并写明「数字由脚本从源 JSON 派生，不手填」。

---

## 4. 验收判据与可复用 Skill 建议

### 4.1 验收判据（可机检 + 人工闸门）

| # | 判据 | 机检方式（建议） | 人工闸门 |
|---|---|---|---|
| A1 | 顶部三数可读：activeStock（学习账 32 + 工厂账 50 分列）、repairQueue 771、quarantined 12 单列、周增量（学习账 +29 · 工厂账 +50 分列）均出现在面板可见文本 | `check-content-health.mjs` 读源 JSON 复算并与 DOM `data-ch-*` 比对 | 主对话目检版式 |
| A2 | 两本账不混算：activeStock 学习账 ≠ 工厂账时两数分别显示；不出现 32+50=82 或 50+29 等合计 | 脚本断言无合计字段；面板文本不含「合计 82」 | — |
| A3 | 周增量带基线：面板显示「基线 9387af27 · 2026-12-21」；学习账 +29、工厂账 +50 与源一致 | 脚本读 `statusUpdatedAt` 聚合与 `week.activeDelta` | 主对话裁定周增量口径（§5-R1） |
| A4 | mapped 815 / unmapped 75 与 `question-map.json counts` 一致；按科表六科数值与源一致（§2.4） | 脚本逐科复算 active/needs-repair/quarantined/unmapped/topics gap/openSlots/node-card | — |
| A5 | 数据源注记齐全：列出 6 个源文件与「数字派生、不手填」声明 | 脚本检查注记文本包含源文件名 | — |
| A6 | 不新增一级导航、不另立内容面：模块契约/路由/入口数量不变（一级入口 ≤5） | `check-modules.mjs`、`check-architecture.mjs`、`check-actions.mjs` 全绿 | 主对话核对开窗台/入口 |
| A7 | 只读：无事件注册、无写入、不改 `admission-status.json`/`batch-*.json` | `check-state.mjs`（键 100% 登记）、`check-generated.mjs`、`check-paths.mjs` | — |
| A8 | 数字不手填：源码不写死 32/50/771/12/75/398/97 | `check-numbers.mjs`（计数只从 `data.js manifest` 派生） | — |
| A9 | 合宪自检 PASS（SC-01—05） | `node 学业工作台/法/执行器/合宪自检.mjs --json` | P-405 记录 |
| A10 | 门禁全绿：`check-all.ps1` 28 项 PASS | `pwsh scripts/check-all.ps1` | 主线验收 |
| A11 | 退场项：新增看板闸门若加，必配一退（负增长）；本规格不新增闸门则记「无新增闸门，无需退场项」 | 主对话核对 | — |

**首版可接受的最低判据**：A1、A2、A3、A4、A6、A7、A8 全过 = 可验收；A9/A10 由主线验收时跑。

### 4.2 可复用 Skill 建议（草案）

- 名称：`sz-content-health-dashboard`（`sz-<domain>-<action>`，4 段，全小写连字符）
- 成熟度：草稿（首版）
- 落盘路径（草案，不直接入正式位）：`回执/P-400/subagents/e04-spec/skills/sz-content-health-dashboard/SKILL.md`（本子智能体未创建该目录，仅在此建议；由主对话决定是否落盘）
- frontmatter：
  - `name: sz-content-health-dashboard`
  - `description: 从只读源 JSON 派生内容健康度看板（activeStock 两本账分列 / repairQueue / 周增量 / mapped-unmapped / topics gap-openSlots / 按科分布），输出一页只读快照与机检判据。用于 P-400 法依程式治理台巡检内容健康、验收看板数字时；触发词：内容健康度、看板、activeStock、repairQueue、周增量、content health、dashboard。`（≤400 字符）
- 正文必含：项目号（P-400-E04）/ 成熟度 / 何时用 / 输入（6 个源 JSON）/ 输出（spec + 面板 + check 脚本）/ 工作流步骤（读源→复算→渲染→机检→回执）/ 自动化命令（`node scripts/check-content-health.mjs`、`pwsh scripts/check-all.ps1`）/ 数据反馈字段（成功/失败、卡点、样例、耗时、下一步）/ 来源借鉴与许可 / 验收命令 / 常见坑。
- **先查已有（能借就借）**：P-400 内已有 5 个 Skill 草案——`sz-content-admission-ledger`（P-401）、`sz-content-package-gap`（P-402）、`sz-data-contract-inventory`（P-403）、`sz-constitution-selfcheck`（P-405）、`sz-motivation-checkin`（P-406）。**无同类看板 Skill**；可复用 `sz-content-admission-ledger` 的准入账口径与 `sz-content-package-gap` 的分科缺口口径，不重复造。开源借鉴未查（无网络），记「已查无合适，不硬凑」，`sourceRefs` 留待补。
- 平台技能检索：`platform-skill-router` 未在本子智能体环境内运行（只读任务未查），记「待核」。

---

## 5. 风险与待核

| 编号 | 风险/待核 | 现状与证据 | 影响 | 建议处置 |
|---|---|---|---|---|
| R1 | **周增量口径未定** | 任务书给「基线 2026-12-21 提交 9387af27」；学习账 +29（2026-12-27 H1 合入，3→32）、工厂账 +50（`week.activeDelta`）。两本账各自成立，但「周增量」若只显示一个数会混账；且基线 commit 未在本子智能体环境内用 git 命令核实（只读工具无 bash），仅见 `工作台账/工作流运行.jsonl` 2026-12-21 多条记录 `head=9387af27` 旁证 | 口径错 → 看板数字误导 | 主对话裁定：①基线用 commit 9387af27；②两本账分列（本规格默认）；③窗口是否改滚动 7 天/自然周。裁定后写进 Skill 与面板注记 |
| R2 | **两本账不可混算** | 现有法依程式首屏内容工厂面板（`content-factory.js`）已把 `activeStock=50`（工厂账）与 `repairQueue=771`（学习账 legacy.needsRepair）、`quarantined=12`（学习账 legacy.quarantined）并列显示，`check-content-factory.mjs` 断言 `activeStock===50 && repairQueue===771 && weeklyActiveDelta===50`。即**现有面板已存在跨账并列**，与「两本账分列」口径不一致 | 读者误把 50 当可学内容（产品评审已指出「activeStock 不能代表可学内容」） | 看板必须两本账分列；是否改造现有面板由主线裁定（改则同步改 `check-content-factory.mjs` 断言，属产品改动，不在本规格范围） |
| R3 | **卡片数周变化口径不明** | 四套口径并存：`status.json counts.cardsInBoards 1670`、`content-debt.totals.cards 1901`（generated 2026-12-07）、`content/manifest counts.cardsTotal 1947`、`product-manifest knowledge cards 1881`；`src/data.js manifest` updated 2026-12-21（cards 1670）vs `product-manifest.json` updated 2026-12-27（cards 1881），且无一致性门 | 卡片数周变化无法计算 | 首版看板**不显示卡片总数**，只列注记；待 P-403 裁定单一卡片口径后再加「卡片周变化」指标 |
| R4 | **content-debt 未覆盖 12-27 批次** | `content-debt.json` generated 2026-12-07，晚于它的 `content-factory/batch-20261227-A` 未回流到 debt 口径（P-402 已收口：未覆盖） | 内容债数字滞后 | 注记里写明「generated 2026-12-07」；待 P-402/P-401 回流后刷新 |
| R5 | **unmapped 分科口径疑点** | `question-map.json counts.unmapped=75`；P-402 按科 unmapped SX 16 / WL 14 / HX 19 / SW 26；P-401 称工厂 50 条全在 unmapped（SX 16 / HX 19 / WL 14 / SW 1），而 P-401 ②-B 又列 2 道坏题 GK2026-SX-03/15 在 unmapped（均为 SX）。SX unmapped 16 是否含这 2 道坏题，未在本轮逐条复核 | 分科 unmapped 可能重复/遗漏 | 实现前由脚本按 `unmapped[].subject` 复算，以 `question-map.json → unmapped[]` 为准，不引用二手分科数 |
| R6 | **quarantined 是否计入 repairQueue** | `admission-status.json` 的 815 = active 32 + needs-repair 771 + quarantined 12；部分口径把 quarantined 当「坏链/坏资源」另计 | 口径分歧 | 本规格：repairQueue 只含 needs-repair 771，quarantined 12 单列；面板注记写清 |
| R7 | **topics gap 两种口径** | `gap.quiz` 398（dimensions/entities/exam/methods）vs 含 combos 与 cells 全量 466 | 选错口径数字差 68 | 首版用 398 并注明「不含 combos/cells，全量 466」 |
| R8 | **看板与 P-401 元素验收重叠** | 立项卡 P-400-E04 判据「activeStock/repairQueue/周增量可读」；P-401-E02 也写「activeStock/repairQueue/weeklyActiveDelta 三数可读」 | 两处验收可能重复/扯皮 | 主对话裁定：E04 看板做「只读展示」，P-401-E02 做「账本三数可机检」；看板验收引用 P-401 账本口径，不另造 |

---

## 6. 数据源与只读证据

| 源文件（相对 `学业工作台/`） | 提供指标 | 关键字段 |
|---|---|---|
| `content/learning/admission-status.json` | 学习账 active 32 / needs-repair 771 / quarantined 12 | `counts.byStatus`、`statuses[]`、`statusUpdatedAt` |
| `content/content-factory/batch-20261227-A.json` | 工厂账 active 50 / 周增量 +50 / 抽检 10/10 | `counts`、`items[]`、`week.activeDelta`、`audit`、`digest` |
| `content/learning/question-map.json` | mapped 815 / unmapped 75 / byStatus / bySection | `counts.mapped`、`counts.unmapped`、`counts.byStatus`、`unmapped[]` |
| `content/knowledge/map.json` | 158 节 / 947 节点 / 按科节数 | `counts`、`subjects[]` |
| `content/learning/types.json` | 题型节（58 节含 SX 25 / WL 19 / HX 11 / SW 3） | `sections` |
| `content/learning/node-card.json` | 节点 327 / 有卡 231 / 空 96 | `counts` |
| `content/topics/*/*.json` | 20 专题 / gap 398 / openSlots 97 | `dimensions[].gap`、`entities[].gap`、`openSlots[]`、`refs.quiz` |
| `content/manifest.json` | 静默漏扫 1182（warnings[0]） | `warnings[0]`、`counts` |
| `content/reports/content-debt.json` | 内容债 noProv 122 / 质量标记 | `totals`、`bySubject` |
| `应用/src/content-factory.js` | 现有面板与 `summarize()` 口径（activeStock/repairQueue/weeklyActiveDelta/stateCounts/audit） | `summarize()`、`renderPanel()`、`data-cf-*` |
| `应用/status.json` | 产品状态计数（cardsInBoards 1670 等） | `counts` |
| `应用/docs/目录总账.md` | 内容健康/看板**无相关条目**（已 grep 确认无 activeStock/repairQueue/周增量/看板/准入字样） | — |
| `应用/src/modules/status.js` | 现有「状态」页只读快照模式（只读 `manifest`/`contentDebt`，无 activeStock/repairQueue） | `manifest`、`render()` |
| `工作台账/工作流运行.jsonl` | 基线旁证：2026-12-21 记录 `head=9387af27` | `head` 字段 |

---

## 状态块

| 字段 | 内容 |
|---|---|
| 已用编号 | P-400-E04（规格草案，不改状态文件） |
| 已定粒度 | 指标口径（7 项 + 辅助口径）+ 版式（顶部三数 + 四块）+ 验收判据 11 条 + Skill 草案 1 个 + 风险 8 条 |
| 已用词表 | 学习账、工厂账、activeStock、repairQueue、quarantined、周增量、基线 commit、mapped、unmapped、topics gap、openSlots、按科分布、只读快照、不新增一级导航、一退一进 |
| 已定边界 | 在内＝只读设计规格与口径；在外＝写产品代码、改 content/法/状态/总表、改现有面板、落 Skill 正式位、运行 git/构建脚本 |
| 对齐声明 | 与 `立项卡/P-400.md` E04 验收判据、P-401/P-402/P-403/P-404/P-405 回执口径一致；未改任何正式文件；子智能体只写 `回执/P-400/subagents/e04-spec/` |
