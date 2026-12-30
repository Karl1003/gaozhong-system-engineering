# 五科今日链补丁 · P-208 / P-201 安全采用工具

- 脚本：`adopt-five-subject-patch.mjs`（13,299 B，SHA-256 `ce66499043c685f4d265d41d28fe7e948a2197dafee51665001ec8a49d3e16a8`，主对话自测时点 2026-12-30 19:55）
- 输入：`../subagents/P206回填源级方案-20261230/p210-today-five-subject-patch/p210-today-five-subject-patch.json`（只读，不重写）
- 写权：脚本本身放在 P-200 回执目录；**只有对应 owner 在自己窗口执行 `--apply --owner=p208` 或 `--apply --owner=p201` 时才写 P-208/P-201 回执文件**。P-200 主对话只跑 `--check` 与 `--self-test=1`，未对正式树执行 `--apply`。

## 用法

```text
node 回执/P-200/p208-p201-adoption-tool/adopt-five-subject-patch.mjs --check
node 回执/P-200/p208-p201-adoption-tool/adopt-five-subject-patch.mjs --apply --owner=p208
node 回执/P-200/p208-p201-adoption-tool/adopt-five-subject-patch.mjs --apply --owner=p201
node 回执/P-200/p208-p201-adoption-tool/adopt-five-subject-patch.mjs --self-test=1
```

- `--check`：只读检查两位 owner 的采用状态；当前均 `PENDING`（exit 2）。
- `--apply --owner=p208`：仅改 `回执/P-208/stage-pack.example.v0.1.json`，按补丁 5 个 operations 精确改 `scope.sections` 与 `weekPlan[0].units`；先备份原文件到 `回执/P-200/backups/p208-p201-adoption/<stamp>/P-208/`，写后跑 `回执/P-208/check-stage-pack-v01.mjs`，失败自动回滚；已应用则幂等返回 `ALREADY-APPLIED`。
- `--apply --owner=p201`：仅新增 5 份 `回执/P-201/todayPlan.<节>.example.json`（YW-1-1 / YY-0-2 / WL-3-4 / HX-1-2 / SW-1-2，不改原有 `todayPlan.example.json`），并在 `check-today-plan.mjs` 注入 5 份新样例校验（`P201_NEW_SAMPLES_VALIDATED=5`）；先备份 check 脚本到备份目录，失败自动删新增文件并还原 check；已应用则幂等返回 `ALREADY-APPLIED`。
- 冲突不写：P-208 任一 op 的当前值既不等于 `oldValue` 也不等于 `newValue`；P-201 已存在不同内容的同名样例、或 check 脚本缺少注入口/处于部分应用状态，均 exit 1 且不写任何文件。
- 未改 owner 状态/回执；采用完成后的回执由 P-208 / P-201 owner 自己写。`--apply --owner=all` 仅属便利选项，不推荐单窗跨 owner 使用。

## 隔离自测（P-200 主对话实跑）

- 命令：`node 回执/P-200/p208-p201-adoption-tool/adopt-five-subject-patch.mjs --self-test=1`
- 实跑：**PASS 13/13，exit 0**
  - 临时副本 P-208/P-201 起始均 PENDING；P-208 apply → `APPLIED` 且官方 check exit 0；P-201 apply → `APPLIED` 且 `validated=5/5`；备份存在。
  - 两侧第二次 apply 均 `ALREADY-APPLIED`，幂等前后哈希不变。
  - 蓄意冲突：P-208 改坏 `scope.sections.HX.core` → `CONFLICT` exit 1 不写；P-201 放一份不同内容样例 → `CONFLICT` exit 1 不写。
  - 临时目录清理 true；正式 P-208/P-201 树哈希与补丁草案哈希前后均未变。
- 正式结果：`--check` → `P-208: PENDING` / `P-201: PENDING`（exit 2）；正式采用仍 0/2，未越权落盘。

## 回滚

- P-208：恢复 `回执/P-200/backups/p208-p201-adoption/<stamp>/P-208/stage-pack.example.v0.1.json` 到 `回执/P-208/stage-pack.example.v0.1.json`，重跑 `node 回执/P-208/check-stage-pack-v01.mjs`。
- P-201：用备份目录的 `check-today-plan.mjs` 覆盖回 `回执/P-201/check-today-plan.mjs`，删除 5 份 `todayPlan.<节>.example.json`，重跑 `node 回执/P-201/check-today-plan.mjs`。

## 边界

- 不写 P-211—P-216 状态/回执、不写 content/question-map/应用/正式 v2-split/D 盘；不部署/不打包；不 `git add -A`。
- 采用完成与否仍以 `verify-p208-p201-five-subject-adoption.mjs` 只读核验及 owner 回执为准；本工具自测 PASS 不代表正式已采用。
