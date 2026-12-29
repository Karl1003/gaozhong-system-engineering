# 系统工程改造 · 5 项可执行草案（第二十六次接力 · 2026-12-29）

| 件 | 内容 |
| --- | --- |
| `五步三刀声明卡模板.md` | 5 行声明模板 + 示例；2026-12-30 起新卡强制，旧卡 legacy 豁免 |
| `本体表-统一映射.json` | 本体 11 对象 + 人的 6 类 + 工程 5 对象 + 2 横切 |
| `human-engineering-interface.draft.json` | 两条线接口契约草案（只读投影；禁止项） |
| `术语表.md` | 19 个术语 |
| `validate-ontology.mjs` | 本体表 + 接口契约校验（10 项断言：base11/human6/engineering5/maps/owner/crosscut/rules/forbidden/storage/progress 只读）；草案实跑 ok:true，反例 exit 1 |
| `check-se-declaration.mjs` + `result.json` | 系统工程闸门 v0.2：扫 `提案/` 与 `回执/P-400/` 是否含五步三刀 5 行；2026-12-30 起新卡强制、旧卡 legacy 只告警 |
| 产品件（主线已落） | `学业工作台/应用/scripts/check-se-declaration.mjs`（只读不写 result.json）；`check-all.ps1` 第 28 步之一；`gate-catalog.json` 的 `se-declaration`；见第三十一次接力复核回执 |
| `闸门v0.2-新卡与旧卡.md` | v0.2 规则、实跑（截至第三十二次接力 40 张：新卡 0 / legacy 40 / 缺 33）、自测、验收命令 |

- 实测基线：v0.1 30 张卡 0 通过 / 30 缺 → v0.2 规则启用后：新卡 0 张、fail 0、legacy 36 张告警（exit 0）。
- 回执：`回执/P-400/20261229-第二十六次接力-系统工程改造5项可执行草案.md`（初版）、`回执/P-400/20261229-第二十七次接力-系统工程闸门v0.2与录入器实测.md`（v0.2）
