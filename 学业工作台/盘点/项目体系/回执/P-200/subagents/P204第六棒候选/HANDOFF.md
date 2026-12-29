# P-204 第六棒候选 · HANDOFF

## 状态

- **候选草案已完成，可交接**：A（P-201 v0.4）/ B（P-203 G6 + 旧记录迁移分层）/ C（保留原断言 + 新增用例）/ D（文档）均已落地并实跑通过。
- 唯一写入目录：`E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\P204第六棒候选\`。
- 官方 `回执/P-204/`、`状态/P-204.json`、`应用/`、`content/`、`法/`、`项目总表.json`、D 盘**零改动**。

## 产物路径

目录：`E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\P204第六棒候选\`

| 文件 | 说明 |
| --- | --- |
| `relearn-path.mjs` | 候选模块：G6 严格谓词、旧记录 shape A/B 一次性迁移与 `normalizeAttemptForRead`、`EMPTY_STATE_REASONS/COPY`、`toTodayPlan`、`toTodayPlanItems` 保留 `deferredReason` 与 overflow 规则 |
| `check-relearn-path.mjs` | 候选验收：原 89 条（C1e 按 G6 改写）+ 新增 G1—G9 = 98 条；路径支持候选/`P-204` 双态 |
| `check-p204-todayplan-v04.mjs` | 新 v0.4 联调校验（17 条）：H1/H2/H3/H4/H4b/H5/H5b、空窗日正反例、overflow 反例、无 ADV-01 |
| `check-p204-todayplan-v02.mjs` | 旧名兼容入口（692B），转跑 v04；不再保留 v0.2 口径 |
| `check-p204-todayplan-v04-result.json` | v04 结果（17/17，advisories 0） |
| `check-relearn-path-result.json` | 候选 check-relearn 结果（98/98） |
| `check-nextday-ready.mjs` | 官方 `回执/P-204/check-nextday-ready.mjs` 逐字节副本（为避免改写官方目录而复制运行） |
| `check-nextday-ready-result.json` | 次日只读检查结果（NOT_READY） |
| `20261229-P204第六棒-交接单补记.md` | 交接单补记：A/B/C/D 定稿与采用提示 |
| `findings.md` | 风险、口径差异、实测数字 |
| `HANDOFF.md` | 本文件 |

（文件字节与 sha256 见交付回复；结果 JSON 由脚本运行生成。）

## 复跑命令与结果

在候选目录执行：

```powershell
cd "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\P204第六棒候选"
node check-p204-todayplan-v04.mjs
node check-relearn-path.mjs
node check-p204-todayplan-v02.mjs
node check-nextday-ready.mjs
```

已实测：

| 命令 | 结果 | exit |
| --- | --- | --- |
| `node check-p204-todayplan-v04.mjs` | PASS 17/17；advisories 0 | 0 |
| `node check-relearn-path.mjs` | PASS 98/98；H6 80/80；真实次日待核 | 0 |
| `node check-p204-todayplan-v02.mjs` | PASS 17/17（转跑 v04） | 0 |
| `node check-nextday-ready.mjs`（官方副本，只读 D 盘） | NOT_READY；目标日 12-28 写入 0；存储层 24 文件、日期串命中 0、关键词全 0、证据 0；12-29 后写入 526（缓存/启动）不作为证据 | 0 |

官方 `回执/P-204/check-nextday-ready.mjs` 与 `check-nextday-ready-result.json` 复跑前后 sha256 一致：
- `check-nextday-ready.mjs`: `feebcf2698ad9282debf0a2429c7995912e8ae3c0ccaaadb19ed2ead40fa4b2d`
- `check-nextday-ready-result.json`: `d44b0a86e64ceba7e73aa093ddcf3f700f4ea4a1c7503da9c4b050a57fd38dd2`

## 未完成 / 待后续

1. **合入官方**：本包仅草案；需 P-204 窗或 P-200 代合入 `回执/P-204/` 并更新状态/回执。合入后复核调用方是否依赖旧宽 `isObjectiveAttempt`。
2. **真实次日**：仍 `NOT_READY`，需等真实目标日学习落盘后复核；不得用注入/受控复现或 12-29 启动缓存替代。
3. **P-203 确认**：shape A 是否保留顶层 `ev.evidenceMode='auto'` 迁移路径（见 findings 第 3 条）。
4. **旧 v0.2 历史对照**：候选同名 `check-p204-todayplan-v02.mjs` 已是 v04 兼容入口；如需 v0.2 原文以官方 `回执/P-204/` 为准。
5. **P-201 扩枚举**：全 deferred 日若未来出现 `USER_DEFERRED/LOWER_PRIORITY`，现行 v0.4 只允许全 `CAPACITY`，需另行约定。