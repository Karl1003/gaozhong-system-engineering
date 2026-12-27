# BA-1 学习回路 P0 复核与残余收口包 · 独立复核（主线，2026-12-27）

- 回件位置：`学业工作台/收件箱/20261227-百度搭子-学习回路复核收口包/`（百度搭子对话 D，Ultra）
- 复核线：主线（FL-M2，ML-20261227-34）；复核方式：只读回件＋独立跑回归测试＋对照提示词交付要求与现行产品
- 复核结论：**回件未齐（缺 04–07 交接件与 manifest），暂不合并；技术缺陷清单真实有效，12 项缺陷可登记为待修复项。** 与验收线第 22 批（`20261225-Q-期末第22批-RC1收口RC3与H1复核/交付说明.md` 13:40）「证据不足（在途／缺 manifest 与交接件）」结论一致。

## 一、回件实物（13:30 后稳定版本）

| 路径 | 内容 | 备注 |
|---|---|---|
| `00-交付说明.md`（5446 B） | 总说明＋三行回执；自述成熟度「试跑」；清单列 00–07＋candidates＋patches＋tests＋manifest | 文件内自列 04–07 与 manifest **物理缺失** |
| `01-复核报告-P0缺陷与反例.md`（10515 B） | 缺陷登记册（证据:行号＋影响＋最小反例＋修法位置） | 新 P0：巩固引擎真机空转（practice.js:177 只写 secId）等 13 项编号 |
| `02-残余收口与取舍.md`（7951 B） | STALE 收口、lite 4 缺字段补齐、案 A／案 B 取舍（推荐案 A+）、报告-only 待裁定项 | 自述 weeks 仅 1 条示例占位 |
| `03-候选补丁说明与合并顺序.md`（4476 B） | 8 diff＋4 候选文件＋合并顺序＋测试命令＋验收判据 | 合并后全闸门自述「待核」 |
| `candidates/data/stage-pack.js` | 阶段包 v2026-12-27.4 候选（5206 B） | 补 weeks/tripwires/contentRefs/frozen；examDateNote→note、去 examDateLabel；scope 扩四科等 |
| `candidates/src/review-engine.js` | 巩固引擎 v0.2 候选（7114 B） | 真机桥（secId）、C6/L2/L3、C1、STALE 等 |
| `candidates/src/schedule-engine.js` | 调度引擎候选（11684 B） | `reason: 'CAPACITY'`→`'CAPACITY_FULL'`（1 行差异） |
| `candidates/src/stage-pack.js` | 阶段包引擎候选（19437 B） | passedAt 首次过关、STALE、回炉重开、R2/R1 等 |
| `patches/*.diff`（8 个） | 4 个对应上述候选（data-stage-pack、src-review-engine、src-schedule-engine、src-stage-pack）＋4 个小补丁（scripts-check-learning.mjs、src-exam-mode.js、src-final-exam.js、src-stage-console.js） | diff 头为 `E:/…` 与 `D:/Temp/ba1-patch/…`，不能直接 `git apply`，需手工移植 |
| `tests/ba1-regression.mjs` | 18 项回归测试（10948 B） | 用法 `node ba1-regression.mjs <baseDir>`，只读 |

**缺失（提示词交付要求对照）**：

- 00 清单自列而物理缺失：`04-Flash交接包.md`、`05-SKILL草案.md`、`06-工作流编排.md`、`07-数据反馈字段.json`、`manifest.json`；
- `inbox-check` 报 `FAIL …学习回路复核收口包：缺 manifest.json`；
- `candidates/data/stage-pack.js` 自述：**weeks 仅 1 条示例占位**；WL/HX/SW 与 `recitation.core`／`questionTypes` 完整清单「待主线从 00/内容库回填」；`branches.baseline.learned=47` 为手动快照，`check-stage-pack-lite` 仍报 `E-LEARNED-IN-PACK` → 残余收口未完全闭环；
- 02 已给案 A+（推荐）与理由，但需主线落地项（quiz_attempt 契约补 `unitId/reviewId`、practice.js 增写 unitId、回炉显式 mode='relearn'）与待裁定项（expectedRange 口径冲突、前 4 周静态周表、lite 升级方向）留待主线/用户决定。

## 二、独立复跑（不依赖回件自述）

命令：

```
cd 收件箱/20261227-百度搭子-学习回路复核收口包/tests
node ba1-regression.mjs <candidates>   # 候选目录
node ba1-regression.mjs <应用>         # 现行产品目录
```

结果（日志：`盘点/改革回执/BA1-复核/ba1-test-candidates.log`、`ba1-test-product.log`）：

- 候选目录：**PASS 18／FAIL 0**；
- 现行产品目录：**PASS 6／FAIL 12**，失败项与实测值：

| 测试 | 缺陷 | 现行产品实测（回件测试） |
|---|---|---|
| T1 `passedAt_firstPass_stable(F-A)` | passedAt 随访题漂移 | `["2026-12-20","2026-12-26","2026-12-21","2026-12-27"]` |
| T2 `unpassed_not_in_due_queue(F-B)` | 未过关仍入到期队列 | 状态「需回炉」、passedAt「2026-12-20」、queue 1、含 R1_DUE_REVIEW |
| T3 `relearn_reopen_on_later_wrong(F-C)` | 回炉后再次做错不重开 | 「已过关」、relearnPending 0 |
| T4 `STALE_idle_marks_and_R1(F-D)` | 已过关闲置无 STALE 标记 | reasonCode `PASS_OBJECTIVE`（无 STALE） |
| T5 `interval_complete_then_idle_R1(F-D)` | 间隔完成→闲置无 R1 | reasonCode `PASS_OBJECTIVE`、items 只有 R5_MIN_LOOP |
| T6 `wrong_after_complete_reopens(F-E)` | 完成后做错不复测 | stale 1、reviewQueue 为空 |
| T7 `review_wrong_unitId_only_R2(F-F)` | 复测错（仅 unitId）未走 R2 | 只有 R5_MIN_LOOP |
| T8 `deferred_CAPACITY_FULL(F-H)` | 推迟原因码为 `CAPACITY` 非 `CAPACITY_FULL` | `["CAPACITY"]` |
| T9 `examLabel_derived(F-G)` | 考试日标签非派生 | `["2027-01-25（周一）","2027-02-01"]` |
| T10 `note_schema(F-I)` | 阶段包 note 字段不符 | `[null,"估算 · 待学校通知","2027-01-25（周一）"]` |
| T16 `data_four_fields_present` | 阶段包缺 weeks/tripwires/contentRefs/frozen | `false` |
| T17 `realdevice_secId_bridge_advances(newP0)` | 真实设备 mode=review 事件（只带 secId）不推进队列 | `[[0,0]]` |

对照候选代码与补丁，可确认缺陷与修复方向一致（例如：现行 `src/schedule-engine.js` 第 226 行确为 `reason: 'CAPACITY'`；现行 `data/stage-pack.js` 确缺 `weeks/tripwires/contentRefs/frozen`；现行 `src/stage-pack.js` 的 `passedAt` 取最后事件日期、无 STALE reasonCode；候选把 `examDateNote`→`note` 并要求 `exam-mode/final-exam/stage-console` 同步派生考试日标签）。

## 三、复核判断与处置

1. **缺陷证据成立**：BA-1 指出的 12 项 defect 能用其回归测试在现行产品上稳定复现，不是空泛意见；候选目录 18/18 PASS。
2. **回件形态不达标**：00–03 已有总说明与三行回执，但自列 04–07（Flash 交接包、SKILL 草案、工作流编排、数据反馈字段）与 manifest 物理缺失；且 `weeks` 仍为示例占位、完整清单待回填 → 不满足「复核收口包」与「可交接」交付要求，也包含不能直接当正式内容的占位数据。
3. **不合并**：本轮不将候选替换进产品（不拿占位 weeks 与未补全文档的候选当收口）；12 项缺陷与候选修复思路登记为下一轮待办（可作 BA-1 补件或主线专项修复的输入）。
4. **RC-5 前置**：BA-1 复核收口未完成（未合并、回件不齐）；且其它前置仍不齐（详见 `盘点/改革回执/RA-朗读下掉/RC-5前置复查与不出包报告.md`）→ **不出稳定覆盖版、不覆盖安装**。

## 四、建议

- 退回 BA-1 补：`04-Flash交接包.md`、`05-SKILL草案.md`、`06-工作流编排.md`、`07-数据反馈字段.json`、`manifest.json`（00–03 已在）；weeks 完整周计划或明确「由主线回填」分工与回填稿；`check-stage-pack-lite` 残余收口结论；合并后全闸门实测（或由主线移植后复跑）。
- 若主线自行吸收：按 4 个候选文件＋4 个小补丁移植后须跑 `check-learning`／`check-all`／`build-all -VerifyIdempotent`／Electron 探针；并补全 weeks 与文档后再宣布合并。