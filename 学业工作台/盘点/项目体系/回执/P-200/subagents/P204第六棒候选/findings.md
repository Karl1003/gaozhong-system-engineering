# P-204 第六棒候选 · findings（风险和口径差异）

## 实测结论（候选目录内）

- `node check-p204-todayplan-v04.mjs` → **PASS 17/17**，advisories **0**，exit 0。
- `node check-relearn-path.mjs` → **PASS 98/98**（原 89 + 新增 G1—G9），exit 0；H6 原 A—F 80/80 保持。
- `node check-p204-todayplan-v02.mjs` → 旧名兼容入口，转跑 v04，**PASS 17/17**，exit 0。
- 次日只读检查（官方脚本逐字节副本）：exit 0、**NOT_READY**；目标日 2026-12-28 写入 0，存储层 24 文件日期串/关键词/同文件证据均 0；12-29 之后 526 个文件属桌面启动/界面缓存写入，不当作学习证据。

## 风险与口径差异

1. **官方 `check-nextday-ready.mjs` 会写自身目录**：官方脚本末尾 `fs.writeFileSync(path.join(HERE,'check-nextday-ready-result.json'))`，直接运行会改 `回执/P-204/`。本任务遵守「P-204 只读」，用逐字节副本在候选目录运行；官方脚本与官方结果 JSON 的 sha256 前后一致（`feebcf2698ad9282debf0a2429c7995912e8ae3c0ccaaadb19ed2ead40fa4b2d`、`d44b0a86e64ceba7e73aa093ddcf3f700f4ea4a1c7503da9c4b050a57fd38dd2`）。副本输出日志硬编码显示「回执\P-204\…」，实际写入候选目录 `check-nextday-ready-result.json`（2479B）。
2. **真实次日尚未就绪**：12-28 没有真实学习落盘证据；不能用注入/受控复现或 12-29 启动缓存替代。合入后仍需真实次日复核。
3. **G6 迁移判据比题面略宽的一处（有意保留，需 P-203 确认）**：shape A 除 `value.evidenceMode==='auto'` 外，也接受顶层 `ev.evidenceMode==='auto'`（只要 `kind='quiz_attempt'`、`refs.evidenceMode` 缺省、`value.self===false`、有 questionId、含布尔判定）。二者都属显式 auto；若 P-203 要求只认 `value.evidenceMode`，删除 `evMode !== 'auto'` 条件并补一个拒绝对照即可。
4. **迁移不落盘、不改原事件**：`migrateLegacyAttemptEvent` 返回新对象，原记录不被改写；`normalizeAttemptForRead` 仅在读侧一次性归一。没有做持久化回填；未来如需批量回填，应单独设计迁移脚本并留痕。
5. **`isObjectiveAttempt` 变严格的影响面**：候选模块内 `attemptVerdict`、`objectiveAttempts`、`questionStates` 已全部走 `normalizeAttemptForRead`，旧 fixture 可经 shape A/B 迁移通过；但合入前仍应检查官方 P-204 外是否有调用方直接依赖旧宽门槛（当前候选只改本目录，未触碰其它模块）。
6. **C1e 原断言与 G6 冲突已改写**：原 C1e 断言 `value.evidenceMode='auto'`（旧宽记录）被 `isObjectiveAttempt` 直接放行；候选改为「严格谓词拒绝，仅 `normalizeAttemptForRead` 迁移后 accepted/migrated=true」，其余原断言保留。总数 89→98。
7. **空窗日 `toTodayPlan` 的默认 reason**：若调用方既没有给 `emptyState.reason`，proposal 也无 `noNextReason`，默认落 `NO_ELIGIBLE_TASK`（合法枚举内）；H1 因 proposal 明确 `NO_NEXT_UNIT_SINGLE_SLICE` 而映射为该项。默认文案 `EMPTY_STATE_COPY` 可用 opts 覆盖 `emptyTitle/emptyMessage/emptyNextStep`。
8. **`check-p204-todayplan-v02.mjs` 旧名处理**：候选同名文件已改为兼容入口，内部转跑 v04，不再保留 v0.2 `allowEmptyItems`/ADV-01；如 P-204 窗需保留旧 v0.2 历史对照，请以官方 `回执/P-204/check-p204-todayplan-v02.mjs` 为准。
9. **全顺延日「全 CAPACITY」约束**：v0.4 校验器（同 P-201）要求 `items=[] && deferred 非空` 时 deferred 每项 `deferredReason='CAPACITY'`；若未来出现 `USER_DEFERRED/LOWER_PRIORITY` 的全 deferred 日，需 P-201 再定义口径。本候选严格按现行 v0.4 实现。
10. **overflow 规则**：`toTodayPlanItems` 只在「去重后唯一项且 `reasonCode='R1'` 且无 `deferredReason`」时保留 `overflow:true`，其余剥离；与 v0.4 校验器一致的「单件 R1 例外」。
11. **候选 `check-relearn-path.mjs` 的输入依赖**：从候选目录运行时会只读回退 `回执/P-204/` 的 `repro-injected-result.json`、`repro-nextday-controlled-result.json`；合入 `回执/P-204/` 后 `IN_P204=true`，直接读本目录，不跨目录。当前两文件未改。
12. **候选目录仅有草案**：未更新 `状态/P-204.json`、未写入 `回执/P-204/`、未改应用/content/法/项目总表/D 盘；采用前需 P-204 窗或 P-200 代合。