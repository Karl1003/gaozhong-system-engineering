# P-209 迭代工作流详图（v5.1 口径）

## 1. 文件地图

- `回执/P-209/prototype/v2/build-preview-v2.mjs`：唯一构建器。模板串 `const js = \`...\``（内嵌 IIFE 脚本）+ `const html = \`<!doctype html>...\`` + `report` + `checks`。构建同时写 `index.html`、`quality-review-v48.json`、`report.json`。
- `回执/P-209/prototype/v2/check-preview-v2.mjs`：静态断言 + Edge 无头 DOM（普通模式默认数学 76 可见 / 749 隐藏；`?selftest=1` 读 `data-selftest="ok"` 与 `data-selftest-step`）。必看 `report.schema` / `report.version` / 源哈希。
- `回执/P-209/check-p209-prototype.mjs`：顶层目录只允许 `handoff-to-p300/`、`prototype/`、`skills/`、`subagents/`、`开源借鉴/`；新回执文件名必须加进 `allowedNewFiles`。
- `回执/P-209/skills/<skill>/SKILL.md`：项目侧 Skill 草案；同名装到 `workspace/.user_skills/<skill>/` 供本机加载。
- 同目录 `scripts/round-gate.mjs`：一键门禁，按顺序跑 8 项。

## 2. 本机数据键（localStorage）

| 键 | 内容 | 说明 |
| --- | --- | --- |
| `p209-lecture-progress-v1` | `{ [rowId]: 'ok' \| 'stuck' }` | 只存 ok/stuck；回炉评分不写这里 |
| `p209-lecture-gaps-v1` | `{ [rowId]: { level, missing[], at } }` | 未勾 rubric 条目 |
| `p209-lecture-chain-v1` | `{ version:2, sessions:{ today, bySubject, recent } }` | 双会话续接 |
| `p209-lecture-today-mode-v1` | `top3` / `bySubject` | 今日先清模式 |
| `p209-lecture-cleared-v1` | `{ version:1, days:{ 'YYYY-MM-DD': [{ id, name, subject, level, at, grade }] } }` | 每日流水；v5.0 起 `grade: 'good' \| 'hard'`，旧缺省按 good |
| `p209-lecture-view-v1` | `{ cur, curLv, curBoard, search, onlyMiss, boardSubj }` | v5.0 筛选记忆，v5.1 加 `boardSubj`；init 时若存在由 `restoreViewState()` 恢复；随备份 `view` 迁移 |

## 3. 回炉模型（v5.1）

- `clearedHistory()`：按日期升序归并，产生 `days`、`goodDays`、`hardDays`、`gradeByDay`、`last`、`lastGrade`。
- `reviewModel()`：`n = goodDays.length`；`hardLast = lastGrade === 'hard'`；`iv = hardLast ? 1 : (n<=1 ? 1 : (n===2 ? 3 : 7))`；`due = last + iv`；`isDue = dayDiff(today, due) <= 0`。返回值含 `due / future / upcoming`，`future` 按 `daysUntil` 升序。
- 回炉流水：`clearedLabel(x)` 从 `clearedHistory()` 追加 ` · 已清 N 次 / 达标 M 次`，用于今日战报、复制小结、Markdown 战报；`hard` 仍标「（磕绊）」。
- 总览回炉队列：到期列表之外输出「未来 7 天」预告（`明天` 或 `+N 天` + 科目 + 条目 + 磕绊复练）；昨天磕绊今天自动进入 due（`磕绊复练`）。
- 弹层顶部 `#p2-review-banner`：到期显示「今天回炉 · 第 N 次清题 · 已达标 M 次」；通过后显示「回炉通过 · 下次回炉 +K 天（日期）」；磕绊显示「讲得磕绊 · 下次回炉 +1 天（明天）」。
- 按钮：`#p2-mark-ok`（good）、`#p2-mark-hard`（hard）、`#p2-mark-stuck`（还卡住，撤回今日流水）。三者统一走 `reviewModel()` 实时重算，`updateProgress()` 末尾 `renderOverview()` 刷新 `#p2-ov-due`。

## 4. 薄弱板块与筛选记忆（v5.1）

- 总览薄弱板块：`boardTop` 5 / 10 / 0(全部 36 组) + `boardSubj` 科目 chips（全部 + 六科 + 未分科）；`scopeBoards = boardSubj ? allBoards.filter(o => o.subject === boardSubj) : allBoards`，再派生 `withStuck` 和 `list`；点击 chips 写 `boardSubj`、`saveViewState()` 并重绘。
- 有卡点排序列：卡点数 → 卡点率 → 必掌握数 → 名称；全部视角含未分科 6 条；零卡点面板默认空状态保留。
- 筛选记忆：`viewPayload(v)` 统一校验 `cur / curLv / curBoard / search / onlyMiss / boardSubj`；`restoreViewState()` 与 `applyBackup()` 共用，备份对象为 `{ version:1, cur, curLv, curBoard, search, onlyMiss, boardSubj }`；旧备份无 `view` 时 `res.view=0` 且不改当前筛选。

## 5. 版本升级清单

1. `build-preview-v2.mjs`：`<title>`、`<meta name="p209-version">`、eyebrow、tag、footer 口径、`buildBackup().version`、`report.version/schema`、console.log。
2. `check-preview-v2.mjs`：`report.schema/version` 断言、旧静态断言（函数签名/按钮文案/备份版本/字段列表）、新静态断言、Edge 末态断言。
3. `runSelftest()` 里备份快照版本断言与末态复位（`boardTop`、`boardSubj`、`oldView`）。
4. `check-p209-prototype.mjs`：`allowedNewFiles` 加新回执。
5. 新回执 + 状态 + relay 刷新。

## 6. 一键门禁（round-gate.mjs）

```powershell
node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\skills\p209-exam-workbench-evolution\scripts\round-gate.mjs" "E:\高中系统工程"
# 只验收、不重建：
node "...\round-gate.mjs" "E:\高中系统工程" --no-build
```

内部 8 步：build → check-preview-v2 → check-p209-prototype → check-p209-first → check-p209-six-subjects → check-p209-v2-gate → verify-handoff → relay-dispatch `--check`。

## 7. 截图验收模板（工作区临时脚本，非交付物）

1. Edge 无头 profile 独立临时目录，先打开空白页或 `file:///.../index.html` 用 `--dump-dom` 不便写 localStorage；沿用旧方案：Node 启动 Edge `--headless=new --screenshot=... --window-size=... --virtual-time-budget=...`，先用带 `?seed=` 的 data URL 或直接以 `page` 脚本写种子再截。现有 `shot51.mjs` 可复制改版本号与种子。
2. 种子最少覆盖：`marks` 若干 ok/stuck、`gaps` 细项、`clearedLog` 历史两天到期的回炉条目 + 今日磕绊条目、`p209-lecture-view-v1` 筛选记忆（含 `boardSubj`）。
3. 截图命名 `preview-v51-*.png`，逐张 `Read` 核对文字与布局。