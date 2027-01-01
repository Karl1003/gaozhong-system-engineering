# P-209 互通 v3 · 学习节层跨项目互通（只读包）

> 位置：`学业工作台/盘点/项目体系/回执/P-209/互通/v3/`｜归属：P-209 应试专项（互通 v3 并行通道）
> 性质：**只读消费**；只出索引、桥文件、解析器、契约、样例、提案与验证证据。不写其他项目、不写正式三源、不改 v1/v2、不重造题库、不重建回炉/调度/证据/考法引擎、不部署不打包。

## 一句话

v1 整理题与回忆单元（学习吸收层）；v2 做「题那一半」接口（按 `questionId` 接回炉/证据/考法/题关系/今日计划）；**v3 做「学习节那一半」**：以 **`unitId`** 为唯一连接键，把 P-205 深链、P-208 阶段包、P-210 六科学习节运行卡、P-300 工具/实验 targetId 接到同一张节级表上，任何项目按 `unitId` 查表即用。

## 快速开始

```bash
node build.mjs             # 重算 7 个 data/*.json + reports/build-report.json（逐字节可复现）
node make-samples.mjs      # 生成 samples/ 9 个样例（fixture 全带 fixtureOnly:true）
node verify.mjs            # 116 项检查 → P209_INTEROP_V3_VERIFY PASS 116/116
node lookup-v3.mjs stats
node lookup-v3.mjs unit SX-4-4
node lookup-v3.mjs question GK2026-SX-06
node lookup-v3.mjs card SX-4-4
node lookup-v3.mjs target tool:graph
node lookup-v3.mjs proposals --to P-401
node adapters/unit-resolver.mjs SX-4-4
```

## 给你（消费方）的最短路径

| 你是 | 读这个 | 按键 |
| --- | --- | --- |
| P-210 / P-201 / P-205（节级总览） | `data/互通扩展索引-v3.json` | `byUnitId[unitId]`（11 节：section + p205 + p210 + p208 + p209 + deepLinkTargets + availability） |
| 深链渲染 | `data/深链接口桥-v3.json` | `byUnitId[unitId].links`（仅 `clickable===true` 可点）、`consumeRules`、`degradeCopy` |
| P-208 阶段包 / P-201 / P-204 | `data/阶段包接口桥-v3.json` | `schemaInfo.fields`、`example.scopeUnits`、`example.passLine` |
| P-210 / P-211…P-216 | `data/六科运行桥-v3.json` | `byUnitId[unitId]`（6 张卡：cardPath/bytes/sha256/headings/hasLinksSection/p205LinkCount） |
| P-300 / P-301 / P-302 / P-205 | `data/工具实验桥-v3.json` | `targets[]`（45 对）、`catalogs`；或索引 `byTargetId["targetType:targetId"]` |
| 题 → 节 | `data/互通扩展索引-v3.json` | `byQuestionId[q]`（164 题，仅 3 题有 unitId） |
| 想看给你留了什么提案 | `data/提案-其他项目-v3.json` | `proposals[].to`（25 条，只提案不代改） |

完整硬规则、拒码、命名空间与漂移政策见 `契约-跨项目互通-v3.md`；边界与五步三刀见 `口径-互通扩展-v3.md`。

## 关键数字（现网实测，2027-01-01 10:30 生成时点）

- `byUnitId` **11 节** = P-205 覆盖 7 + P-209 live active 3（SX-4-2 / SX-5-4 / SX-3-2）+ P-208 scope 里多出的 SX-4-5；在 P-401 `types.sections`（58 节）在册 9 节（YW-1-1 / YY-0-2 不在：types 只有 SX25/WL19/HX11/SW3）。
- 题→节：164 题中仅 **3 题**有 `unitId`（GK2026-SX-06→SX-4-2、SX-13→SX-5-4、SX-19→SX-3-2，均 P-401 live active、C 级）；其余 161 题 `unitId:null`（不伪造）。
- **交集 0**：3 个 active 节 × P-205 7 节 = ∅、× P-210 6 卡 = ∅、× P-208 scope = ∅。桥已备好，解锁靠 P-401 把带桥节的题关系转 active（提案 P-209-V3-C1-P01 / P-C3-02）。
- P-205 深链：7 节 64 条（lab 7 / lab-anchor 15 / tool 25 / resource 12 / model 5）；可用 24 / 待修 25 / 待接 1 / 无配套 14；clickable 24；gaps 29；YY-0-2 为 `no_pairing`，其余 6 节 `has_clickable`。
- P-208 阶段包：`workbench/stage-pack/v0.1`，required 13（含 schema 常量，业务 12）、properties 16、字段表 77 行；scope SX-4-4 / WL-3-4（core）+ SX-4-5（safe）；passLine 4 键 objectiveOnly 全 true；weekPlan 仅 1 周；examDate=estimating；**schema 无题号/回忆单元指针字段**。
- P-210 六科卡：6 张同构 v1.0（各 9 个 H2），68,248 B / 698 行；52 条 links（+WL-3-1 12 条 = 64）；`mentionsP209=true` 只是九面快照字样，**真题/模型卡/方法卡 0 命中**；现场 6 卡均未落盘、24 块状态补丁待应用。
- P-300 target 解析：64 links 去重 **45 对**，resolved **41** / unresolved **4**（全为 `targetId:null` 的无配套对，无硬缺失）；分类型 对/解析 lab 6/5、lab-anchor 15/15、tool 8/7、resource 12/11、model 4/3。落地状态：candidate-only 7、blocked 6、external-owned 11、contract-registered 3、runtime-verified 5、registered-documented 4。目录实数 tools 21 / labs 103 / formulas 260（合入态）/ resources 211。
- P-202、P-207 不设通道：`回执/P-202`、`回执/P-207` 目录不存在 → `notConnectable`。
- 提案 25 条（P0 2 / P1 13 / P2 10），只提案不代改。

## 包内文件

| 路径 | 内容 |
| --- | --- |
| `口径-互通扩展-v3.md` | 重叠边界检查 + 候选评估 + 五步三刀 + 交付物表 + 验收 + §6 实跑结果 |
| `契约-跨项目互通-v3.md` | 人读契约（IF-V3-01…04、消费方最小用法、就绪数字、R1–R7、命名空间、漂移政策、提案、回滚点） |
| `build.mjs` | 合 4 通道 + v1/v2 + live 源，独立复算 7 个数据文件（`export buildAll({write})`） |
| `verify.mjs` | 116 项验证（基线 pins、通道共性/专项、确定性、索引、四桥、提案、解析器、CLI 退出码）→ `reports/verify-report.json` |
| `lookup-v3.mjs` | 查询 CLI：`stats / unit / question / deeplink / stage / card / target / proposals / contract / channels / notconnectable` |
| `make-samples.mjs` | 生成 9 个 `samples/*.json` |
| `adapters/unit-resolver.mjs` | 只读解析 unitId → 该节全部桥与指针（拒码 E_SHAPE/E_INDEX/E_UNKNOWN_UNIT） |
| `channels/_通道输出规范-v3.md` | 4 通道共用规范（schema `p209/interop-v3/channel-v1`） |
| `channels/_make-pins-v3.mjs`、`_基线-pins-v3.json` | 生成 82 个基线源（bytes+sha256） |
| `channels/<id>/` | `p205-deeplink`（C1，7 节行）、`p208-stage`（C2，84 行）、`p210-six-subject`（C3，6 卡）、`p300-tools-labs`（C4，86 行）；各含 `channel.json` + `README.md` + `build-channel.mjs` |
| `data/` | 互通扩展索引、深链桥、阶段包桥、六科运行桥、工具实验桥、接口契约、提案（7 文件） |
| `samples/` | 9 个样例（unit×3、question×2、stage-pack-scope、six-card、target-lab、fixture-unit-request〔fixtureOnly〕） |
| `reports/` | `build-report.json`、`verify-report.json` |
| `evidence/` | 实跑日志：`build.log`、`samples.log`、`verify.log`、`cli.log` |

## 验证状态

- `node verify.mjs` → `P209_INTEROP_V3_VERIFY PASS 116/116`（含确定性两遍逐字节一致、基线 82 源哈希、通道 sources 现场复算、四桥与索引独立复算、解析器正反例、CLI 退出码）。
- 4 通道 `source` 合计 10 / 15 / 35 / 40 条，均与基线 pins 一致（已复核 0 不一致）。
- 通道 channel.json 在口径 §6 追加后重跑过（C3 45,672 B `efedf9c5ff82635c…`、C4 116,565 B `d05eedf8a8c2be08…`）以同步口径文档哈希。

## 上游变了怎么办

任一被钉源变化 → verify 先报 drift 失败：① P-205/P-208/P-210/P-300 源变 → 对应通道重跑 `build-channel.mjs`；② 改了口径 md 或通道规范 md（均在 pins 内）→ `node channels/_make-pins-v3.mjs`；之后统一 `node build.mjs && node make-samples.mjs && node verify.mjs`。

## 回滚点

全部为 `回执/P-209/互通/v3/` 下新增文件，不改任何上游：整目录删除即回到 v2 状态。
