# P-400-E04 内容健康度看板 v0.1（可验收成果）

- 项目：P-400 法依程式（治理演化）→ E04 内容健康度看板
- 日期：2026-12-28 ｜ 性质：只读快照与静态看板，未改产品/content/法/子项目状态
- 验收判据：`activeStock / repairQueue / 周增量可读`
- 主件：`内容健康度看板-v0.1.html`（双击即可打开，无外部依赖）
- 数据：`health-snapshot.json`（由 `build-health-snapshot.mjs` 从源 JSON + git 基线派生）

## 首版快照（2026-12-28）

| 指标 | 数值 | 口径 |
| --- | --- | --- |
| activeStock 学习准入账 | **32** | `admission-status.json` active；32/32 有 secId |
| activeStock 内容工厂账 | **50** | `batch-20261227-A.json` 工厂态 active；50/50 未挂节，不属学习 active |
| repairQueue | **771** | `needs-repair`（数学 628 / 物理 63 / 化学 72 / 生物 8） |
| quarantined | **12** | 单列，不计入 repairQueue |
| 周增量（学习 active） | **+29** | 3 → 32；2026-12-27 H1 合入 29 条 |
| 周增量（工厂 active） | **+50** | 12-27 首批，基线无工厂账，不并入学习账 |
| 题库总量 | 2,072 | 周增量 +740（textbook-b 入题库） |
| cardsInBoards | 1,670 | 周变化 -198（口径/归档变化，非新增） |
| mapped / unmapped | 815 / 75 | question-map |
| 专题 gap / openSlots | 398（全结构 466）/ 97（open 85 / filled 12） | topics |
| 静默漏扫 | 1,182 | 题库 2072 − mapped 815 − unmapped 75 |

## 文件

| 文件 | 说明 |
| --- | --- |
| `内容健康度看板-v0.1.html` | 主件：顶部三数、两本账、按科表、周增量、缺口队列 |
| `health-snapshot.json` | 结构化快照（含 sources 口径与 weeklyDelta） |
| `build-health-snapshot.mjs` | 只读生成器：源 JSON + git 基线 `9387af27` → JSON + HTML |
| `dashboard.template.html` | 看板模板（脚本注入快照） |
| `口径与数据源.md` | 指标定义、周增量基线、禁混算规则、待核 |
| `skills/sz-content-health-dashboard/SKILL.md` | 可复用 Skill 草案 |

## 验收自检

| 判据 | 结果 | 证据 |
| --- | --- | --- |
| 顶部三数可读 | PASS | 截图目视：activeStock 两账分列、repairQueue 771、quarantined 12 单列、周增量 +29 / +50 |
| 两本账不混算 | PASS | 页面无 32+50 合计；注记「禁止相加」 |
| 周增量带基线 | PASS | 页面标「基线 9387af27 · 2026-12-21」；JSON `baseline` |
| mapped/unmapped/按科表与源一致 | PASS | `health-snapshot.json` 与 `question-map.json`/`map.json`/`quiz/manifest.json` 对齐 |
| 无乱码/裁切/重叠 | PASS | 浏览器全页截图目视（1265×1777） |
| 只读/不写产品 | PASS | 仅写 `回执/P-400/deliverables/P-400-E04/` |

## 复跑命令

```bash
cd "E:\高中系统工程"
node "学业工作台/盘点/项目体系/回执/P-400/deliverables/P-400-E04/build-health-snapshot.mjs"
```

输出末行：`active=32 needs=771 quarantined=12 quiz=2072 gap=398/466 openSlots=85`（openSlots 打印为 open 数；JSON 中 `openSlots=97`）。
