# HANDOFF · P-404 降级候选最终建议（p404-final）

- 交接对象：P-400 主对话 / P-404 正式窗口 / 主线
- 交付物（本目录三件，均只读草案）：
  - `建议.md`：主件——9/13 逐项建议与前置条件、3/15/16/23 移出理由、一退一进（进/退/补断言）、待拍板表、验收命令与回滚、证据缺口、状态块。
  - `summary.md`：结论速览。
  - `HANDOFF.md`：本文件。
- 只读声明：未修改 `check-all.ps1`、任何 `check-*`、`gate-catalog.json`、`performance-observation.json`、`check-modules.mjs`、状态/产品/content/法；未运行任何 `check-*` / `check-all`。
- 接手第一步（主线/P-404 正式窗口）：
  1. 拍板 §4 表内事项（先 13 口径裁定 → 再 9 降 WARN 与一退一进 → 再全量登记断言与豁免名单）；
  2. 实施时按 `建议.md` §3 顺序：`check-all.ps1`（+内容工厂、−载荷并入预算、重排 28 项）→ `gate-catalog.json`（+`content-factory`、−`payload`、更新 note/updated）→ `check-budget.mjs`（并入 payload 断言）→ `check-modules.mjs`（全量须登记断言 + 豁免表）；
  3. 跑 `建议.md` §5 验收命令；`git add` 本轮改动路径并 commit，记短哈希入回执；
  4. 回滚见 §5.2（`git checkout --` 改动文件后复跑 check-all 与 check-modules）。
- 待核/证据缺口：见 `建议.md` §6（3 失败名单、15 复跑、内容工厂未复跑、check-all 未实测、check-modules 新条目行为未实测）。
- 停止条件：三项产出已落盘；未越界改任何共享文件。
