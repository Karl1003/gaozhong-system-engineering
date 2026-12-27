# BA-1 学习回路收口合并复核记录（主线独立复核，2026-12-27）

- 写令牌：ML-20261227-36
- 输入：`学业工作台/收件箱/20261227-百度搭子-学习回路复核收口包/`
- 结论：**合并候选 4 文件＋3 处视图补丁＋主线自行补齐的 3 处闸门夹具与契约同步，产品侧 18/18 回归 PASS，check-learning 59/0。**

## 一、回件盘点与边界

有：`00-交付说明.md`、`01-复核报告-P0缺陷与反例.md`、`02-残余收口与取舍.md`、`03-候选补丁说明与合并顺序.md`、`candidates/`（4 文件：`src/stage-pack.js`、`src/review-engine.js`、`src/schedule-engine.js`、`data/stage-pack.js`）、`patches/`（8 diff）、`tests/ba1-regression.mjs`（18 项）。

缺：`04-Flash交接包.md`、`05-SKILL草案.md`、`06-工作流编排.md`、`07-数据反馈字段.json`、`manifest.json`；候选 `data/stage-pack.js` 的 `scope` 四科/必背/题型为空、`weeks` 仅 1 条示例占位。主线不伪造外援缺件；按 6.1 计划「主线直接修并留下独立复核证据」收口，产品自带 `应用/scripts/verify-ba1-learning.mjs`（候选回归测试原样归档）补验收。

## 二、合并内容（12 项缺陷对应）

| 缺陷 | 合并位置 | 说明 |
|---|---|---|
| F-A passedAt 随练习漂移 | `src/stage-pack.js` | 改为按 ts/id 前缀重放，取首次满足过关线之日 |
| F-B 未过关进到期队列 | `src/review-engine.js` | `passedAt` 为空不建 due 队列 |
| F-C 回炉清除后再错不重开 | `src/stage-pack.js` | `relearnPassedOf` 检查清除后更晚错题；显式复测含 `review`/`relearn`；真机 `secId` 回退桥 |
| F-D STALE 监控与 R1 | `src/stage-pack.js`、`src/review-engine.js` | 已过关 idle>14 天 `reasonCode=STALE`（不降级）；due 按 `<=today` 入 R1；`judge` 增 `ctx` |
| F-E 复测期完成间隔后答错重开 | `src/review-engine.js` | 错题转 `relearn`，不再静默清空 due |
| F-F 复测错仅 unitId 不进 R2 | `src/stage-pack.js`、`src/review-engine.js`、`src/modules/practice.js` | `plan` 消费 `kind=relearn` 走 R2；practice 复盘模式补写 `refs.unitId` |
| F-G examLabel 非派生 | `src/stage-pack.js`、`src/stage-console.js`、`src/final-exam.js` | 新增 `examLabelOf`；视图派生「日期（周几）」，去 `examDateLabel` 双写 |
| F-H deferred reason | `src/schedule-engine.js` | `CAPACITY` → `CAPACITY_FULL` |
| F-I note 字段不一致 | `data/stage-pack.js`、`src/stage-console.js`、`src/final-exam.js`、`src/exam-mode.js` | `window.note` 单一字段，去 `examDateNote`；`confirmed` 认 `confirmed` |
| 数据四字段缺失 | `data/stage-pack.js` | 补 `weeks/tripwires/contentRefs/frozen`；版本升 `2026-12-27.5` |
| N1 真机复盘不推进 | `src/review-engine.js`、`src/stage-pack.js`、`src/modules/practice.js` | 见 F-C/F-F；兼容 `unitId`/`secId` |
| N2 非 active 题与匿名复测 | `src/stage-pack.js`、`src/review-engine.js` | 非 active 过滤；`questionId` 必填，匿名复测拒绝 |

## 三、主线独立发现并修正（候选未覆盖）

1. **旧夹具与候选不兼容**：候选 `review-engine.js` 要求 `refs.questionId`，旧 `check-learning.mjs` 的 `rvEv` 夹具只有 `unitId` → 4 个巩固断言失败；已补 `questionId`。
2. **旧断言与 F-C 相反**：旧 `retryWindow` 断言「回炉清除后保持 cleared」，与 F-C「清除后再错重开」冲突 → 改为重开预期（`pending=1`），并新增 `explicitClean` / `retryClean` 覆盖正常清除（`pending=0`、`correct=1`）。
3. **F-H 断言同步**：旧调度断言 `reason==='CAPACITY'` → `CAPACITY_FULL`。
4. **考试日派生**：`check-learning` 作战台 `examDays===29` → `SPack.daysUntil(P.window.examDate,'2026-12-27')`（避免改考试日后测试绑定旧日期）。
5. **数据回填**：
   - `scope.sections` 四科逐节按 `00-先读我.md §3` 补齐（SX 9 节核心＋建模安全值；WL 4.3—4.6＋实验回炉＋必修二 5.1—6.4 安全值；HX 物质的量/第 3 章/第 4 章＋硫安全值；SW 5.1—6.1＋6.2/6.3 安全值）。
   - `scope.recitation.core` = 必修上 16 篇（来自 `data/recitation-policy.js` 的 60 篇政策清单按 `volume=必修上` 过滤，不写死计数；与 `branches.yuwen` 的 16 篇一致）。
   - `scope.questionTypes` = 语文 7 类＋英语 7 类；`wordlist.total=198`。
   - `weeks` = 5 周（2026-12-27—2027-01-01、01-02—08、01-09—15、01-16—24、01-25—29），按 00 §3 各科周推进与周目标回填。
6. **契约同步**：`contracts/learning-evidence.json` 升 1.1.1，`quiz_attempt.refs.optional` 增 `unitId`/`reviewId`，`value.mode` 注明 `practice|review|relearn`，notes 写匿名复测拒绝与真机 `secId/unitId` 桥；`quizAttemptFieldTable` 增 `refs.unitId`/`refs.reviewId` 与 mode 说明。
7. **缓存哈希**：`index.html` 同步 `data/stage-pack.js`、`src/review-engine.js`、`src/schedule-engine.js`、`src/stage-pack.js`、`src/stage-console.js`、`src/exam-mode.js`、`src/final-exam.js`、`src/modules/practice.js` 八个 `?v=` 前缀。

## 四、验证证据

| 项 | 命令 | 结果 | 日志 |
|---|---|---|---|
| BA-1 回归 | `node scripts/verify-ba1-learning.mjs .` | **18/18 PASS** | `verify-ba1-learning.log` |
| 学习闸门 | `node scripts/check-learning.mjs` | **59 项 FAIL 0** | `check-learning.log` |
| 全闸门 | `pwsh scripts/check-all.ps1` | **28 项 FAIL 0** | `check-all.log` |
| 构建幂等 | `pwsh scripts/build-all.ps1 -VerifyIdempotent` | 16 节点 344 产物幂等 PASS（SHA256=`47820df2a757`；check-all 28/0） | `build-all.log` |
| 阶段包 lite | `node .../check-stage-pack-lite.mjs data/stage-pack.js` | 1 error（仅 `E-LEARNED-IN-PACK`，D5 已知过渡）／2 warning（W-SLICE/W-BRANCHES）；原 7 错 6 警 | `stage-pack-lite.log` |
| 合宪自检 | `node 法/执行器/合宪自检.mjs` | SC-01～05 PASS | `合宪自检.log` |

### 阶段包 lite 剩余项说明

- `E-LEARNED-IN-PACK`：`branches.baseline.learned=47` 是 00 §0 手动基线，`stage-console`/`check-learning` 当前依赖它显示三支进度；按 D5 过渡期保留，待 WP-6 由定位引擎派生后移除。非新增缺陷，不伪造为 0。
- `W-SLICE`/`W-BRANCHES`：`slice`/`branches` 均为 WP-0/WP-2 过渡字段，schema 标注 `x-deprecated`，WP-6 退场。

## 五、边界

- 未打包、未部署、未覆盖安装、未动 `D:\Apps\守中致通` 与 `D:\Data\ShouzhongZhitong`、未改手机版、未改双基底与朗读（朗读仍为 0 条）。
- 未代改外援收件箱文件（BA-1 包仍缺 04–07/manifest，留给 `inbox-check` 列缺）；未代改并行线未提交的 `src/app.js`／`check-modules.mjs`／`view-registry.js`／工具链改动。