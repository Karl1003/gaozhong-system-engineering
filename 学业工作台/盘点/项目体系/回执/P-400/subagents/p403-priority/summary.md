# summary · p403-priority

- 12 行（11 项缺口 + 迁移回滚）；P0 4 / P1 7 / P2 1。
- P0：迁移回滚证据、#1 64 表 id 唯一闸门、#4 版本落后、#5 计数两套。
- 前 3 项：迁移回滚 A1—A14 实跑落台账；product-manifest 计数改现行口径；engineering-ledger + docs 版本同步（ledger 无生成器）。
- 新发现：check-bridges 实际在技能分包 `本地AGENTS/.skills/workbench-bridge/scripts/`；engineering-ledger 无生成器。
- 验收命令均未实测；需有写权者执行。
