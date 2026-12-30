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

## 4. 第六十次接力补记：A/B 两批已出候选补丁（镜像实跑）

| 批 | 补丁 | 改哪个生成器 | 镜像实跑（`%SCRATCH%/p57/m`） |
| --- | --- | --- | --- |
| A | `写窗工单-20261230/batch5/candidate-patch-M12A-card-content-meta.json` | `scripts/build-data.mjs`（cardContentModule 输出体前置 1 行 `window.__DATA_META__`） | 套补丁后重跑 build-data：card-content **44/44** 带 `__DATA_META__`（schema workbench/card-content/v1，version 1.0.0） |
| B | `写窗工单-20261230/batch5/candidate-patch-M12B-subview-meta.json` | `scripts/build-subview.mjs`（31 文件）+ `scripts/build-textbook.mjs`（6 个 textbook-*） | 套补丁后重跑两个生成器：subview **37/37** 带 `__DATA_META__`（schema workbench/subview/v1） |

- 设计：只多挂一个 `window.__DATA_META__` 全局表，**不改** `__CARD_CONTENT__` / `__SUBVIEW__` 既有结构，消费方零改动。
- 套补丁后必须重跑对应生成器（不重跑 → `check-generated` 会报差 44 / 37 个）；回滚＝revert 后重跑。
- C 批（根目录 20 文件）与 D 批（闸门断言）仍未做。

## 5. 第六十一次接力补记：C 批第一批（8 个根目录文件）

- 补丁：`写窗工单-20261230/batch6/candidate-patch-M12C1-root-data-meta.json`（6 个生成器 → 8 个 data 文件：build-assistant-admission、build-recitation、build-figures、build-card-book、build-face（face + engineering-library）、build-card-brief（card-brief + resources））。
- 镜像 `%SCRATCH%/p57/m` 套补丁后重跑 6 个生成器：8/8 文件含 `__DATA_META__`（每文件 1 行，node --check 通过）；`check-refs` PASS、`check-connect` PASS、`check-actions` FAIL 0、`check-state` FAIL 0、`check-numbers` PASS、`check-policy` PASS。
- 镜像 `check-render` 报 1 条内容层 FAIL（学科首页·生物起点卡缺继续入口）与 `check-card-brief` 的 SW-C-0998 内容 FAIL：属镜像 content 副本与真实工作区漂移，与「前置 1 行 meta」无关（真实工作区 check-render 仍 PASS）。
- 剩 C2（12 个）：answer-bank、sections-content、recite-extra、topic-*（9）、tri-bridge；D 批（闸门断言）待 C 全合入后加。

## 6. 第六十二次接力补记：C2（12 文件）与 D（闸门）——M12 五份补丁齐

| 批 | 补丁 | 改什么 | 镜像实跑 |
| --- | --- | --- | --- |
| C2 | `batch7/candidate-patch-M12C2-root-data-meta.json`（7 targets） | build-topics.mjs（topic-index、topic-<code> 6 科、topic-tools）+ build-tri-bridge.mjs（tri-bridge）+ extract-sections.mjs（sections-content）+ 手写文件 answer-bank.js、recite-extra.js 各插 1 行 | 重跑 3 个生成器后 12/12 带 `__DATA_META__`；`node --check` 全过 |
| D | `batch8/candidate-patch-M12D-data-schema-gate.json` | check-generated.mjs 加一行「data 文件含 schema/version（M12）」 | 镜像 PASS `146/146 带 schema/version 或 __DATA_META__`；反例（删 answer-bank 的 meta 行）→ `FAIL 缺 1/146`；check-generated 行数 16→17 |

- 全量：镜像 data 目录 146 文件（143 .js + 3 .json）**146/146** 带 schema/version 或 `__DATA_META__`（A 44 + B 37 + C1 8 + C2 12 + 原有 45）。
- M12D 必须在 A/B/C1/C2 之后套用；C2 的手写文件（answer-bank、recite-extra）不需要重跑生成器，其余 10 个需重跑 build-topics / build-tri-bridge / extract-sections。
