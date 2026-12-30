# M12 调查与分批（应用/data 文件 schema/version 缺口 · 2026-12-30 · 第五十九次接力）

- 来源：机检缺口 #11（「101/146 data 文件无 schema/version」）；迁移回滚 patch 队列 M12（P1）
- 性质：只读调查 + 分批方案；**本轮不出补丁**（101 文件涉 10+ 生成器，属分批工程）

## 1. 实测（第五十九次接力，只读扫描 `应用/data` 全部文件）

| 类 | 文件数 | 含 schema 或 version | 缺 |
| --- | --- | --- | --- |
| 根目录 `data/*.js` | 37 | 17 | 20 |
| `data/card-content/*.js` | 44 | 0 | 44 |
| `data/quiz/*.js` | 17 | 17 | 0 |
| `data/subject-subtables/*.js` | 1 | 1 | 0 |
| `data/subview/*.js` | 37 | 0 | 37 |
| `data/taxonomy/*.js` | 7 | 7 | 0 |
| `data/*.json` | 3 | 3 | 0 |
| **合计** | **146** | **45** | **101** |

- 缺的 101 集中在两族：`card-content`（44，生成器 `build-card-*`/`card-content` 链）与 `subview`（37，`build-subview` 类），其余 20 在根目录（answer-bank、card-book、card-brief、figures、resources、recitation-policy、recite-extra、sections-content、face、engineering-library、assistant-admission 等）。
- 旧文档「101/146」与实测一致（45/146 有，含 3 个 json）。

## 2. 分批方案（建议顺序）

| 批 | 范围 | 文件数 | 做法 | 风险/回滚 |
| --- | --- | --- | --- | --- |
| A | `card-content/*.js` 生成器输出头 | 44 | 生成器加 `schema: "workbench/card-content/v1"` + `version` 常量；重跑生成器 | 改生成器 → 重跑 → 哈希门；git revert 生成器与生成物 |
| B | `subview/*.js` 生成器输出头 | 37 | 同上（`workbench/subview/v1`） | 同上 |
| C | 根目录 20 个数据文件 | 20 | 逐个手加或找生成器加；无生成器的手加 | 小步、可 revert |
| D | 闸门 | — | 生成器输出头加完后，在 `check-generated` 或 `check-numbers` 加「data 文件须含 schema/version」断言（先告警后报错） | 断言先告警 |

## 3. 为什么本轮不出补丁

- 101 文件分属 10+ 生成器，单份 candidate-patch 需逐文件锚点（101+ 处），且改生成器后要重跑全部生成物、过 `check-generated`（16 项哈希一致门）；与批次 1/2/3 的低风险项不在同一量级。
- 按冲刺令「按低风险顺序」原则，M12 排在 A/B/C/D 四批，等 main 线在写窗期排期。
- 队列状态：M12 维持「待办」，note 已写实测与分批。
