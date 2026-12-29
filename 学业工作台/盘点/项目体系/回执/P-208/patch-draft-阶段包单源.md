# P-208 应用补丁草案（只给主线合入，本窗未改应用）

目标：考试日/窗口/范围/过关线/容量只从阶段包读，去掉字面量与硬编码兜底。

## 1. `应用/src/stage-pack.js`

- `:155-156`、`:229-230`：删除 `num(opts.minAttempts, 20)` / `0.8` 等默认兜底；改为从 `passLine.section`（或调用方传入规则）读取并在缺失时返回明确错误状态（如 `ruleMissing: true`），不静默回落旧值。
- 读取入口统一为 `getStagePack(packId, today)`（新函数可先包一层现有 `WB_STAGE_PACK`，输出规范化对象）。

## 2. `应用/data/final-exam.js`

- `:15-16`：删除静态 `dateNote`、`window` 字面量，改由 `WB_STAGE_PACK.window` 派生（`dateNote` 取 `examDate.note`，`window` 取 `expectedRange` 格式化）。
- `:75-79`：周表起止优先读阶段包 `weekPlan[]`；阶段包无 `weekPlan` 时保留旧表但标 `legacy: true`，不再静默作为唯一源。

## 3. `应用/src/schedule-engine.js` / `应用/src/today-start.js`

- `schedule-engine.js:206`：容量缺省 `25` 改为 `stagePack.budget.capacityMinPerDay`。
- `today-start.js:13`：时长档位 `[5,15,25,45,90]` 改为读 `stagePack.budget.levels`；缺失时沿用现数组并显示警告状态。

## 4. 回归检查

- `node 回执/P-208/check-stage-pack.mjs` 继续 PASS；合入后旧阶段包兼容读取不报错。
- 改 `final-exam.js` 后核对 6.1 首屏仍显示「离估算考试日还有 29 天」「估算 2027-01-25」且来源仅为阶段包。
- 抽查移除兜底后缺字段场景：应显示明确错误/空态，不显示假规则。

## 边界

本文件为补丁草案，未修改 `应用/`；合入由主线/有写权者执行。