# P-209 互通 v2 · 跨项目互通与学习吸收扩展（只读包）

> 位置：`学业工作台/盘点/项目体系/回执/P-209/互通/v2/`｜归属：P-209 应试专项
> 性质：**只读消费**；只出索引、桥文件、解析器、契约、样例、提案与验证证据。不写其他项目、不写正式三源、不写 v1、不重造题库、不建回炉/调度引擎、不部署不打包。

## 一句话

v1 把 164 题 / 1223 回忆单元整理成学习吸收层；v2 只做 v1 没做的「接口那一半」——让 P-200 / P-201 / P-203 / P-204 / P-206 / P-401 按 `questionId` 直接拿到 P-209 的内容锚与关系就绪度。

## 快速开始

```bash
node build.mjs          # 重算 6 个 data/*.json + reports/build-report.json（逐字节可复现）
node make-samples.mjs   # 生成 samples/ 10 个样例（fixture 全带 fixtureOnly:true）
node verify.mjs         # 107 项检查 → P209_INTEROP_V2_VERIFY PASS 107/107
node lookup-v2.mjs stats
node lookup-v2.mjs question GK2026-SX-06
```

## 给你（消费方）的最短路径

| 你是 | 读这个 | 按键 |
| --- | --- | --- |
| P-204 回炉 / P-201 今日计划 | `data/回炉接口桥-v2.json` | `byQuestionId[q]`（`eligibleForObjectiveRelearn`、`recallUnitIds`） |
| P-203 证据 | `data/证据接口桥-v2.json` | `byQuestionId[event.refs.questionId]`（`anchors`、`evidenceEligible`） |
| P-206 考法 / P-401 题关系 | `data/考法接口桥-v2.json` | `p206.entries`（825）/ `p401.readiness`（164） |
| P-200 / P-201 接口对齐 | `data/接口契约-v2.json` | `interfaces`、`icds`、`todayPlan`、`p200Routes` |
| 想看给你留了什么提案 | `data/提案-其他项目-v2.json` | `proposals[].to`（21 条，只提案不代改） |
| 只要一眼总览 | `data/互通扩展索引-v2.json` | `summary`、`byQuestionId`（164）、`byP206RecordId`（825） |

完整硬规则与拒码见 `契约-跨项目互通-v2.md`；边界与五步三刀见 `口径-互通扩展-v2.md`。

## 关键数字（现网实测，2027-01-01 09:00 生成）

- 164 题（客观 113 = choice 107 + multi 6；主观 51 = fill 22 + subjective 29）；回忆单元 1223（type 30 / knowledge 825 / composite 40 / question 164 / model 164）。
- 题级回忆单元指针：type 164、composite 99、question 164、model 164、**knowledge 0（无正式外键，不伪造）**。
- P-401 关系就绪：active 3（GK2026-SX-06 / SX-13 / SX-19）、unmapped 72、absent 89、blocked-on-p401 161。
- 候选关系 163（P-200 隔离包）= 160 候选-only + 3 与 live active 重合，一律 `candidate-not-official`；唯一无候选题 GK2026-WL-07。
- **evidenceReadyForObjective = 1**（仅 GK2026-SX-06 为 `objective-auto`；SX-13 填空、SX-19 解答为主观/自评，不计客观证据）。
- P-206 考法 825 条全部对上 v1 知识卡与知识层回忆单元（`recallUnitId=recordId`）。
- 回炉资格：113 客观题有 R2 资格；51 主观题只给内容指针。

## 包内文件

| 路径 | 内容 |
| --- | --- |
| `口径-互通扩展-v2.md` | 重叠边界检查 + 五步三刀 + 交付物表 |
| `契约-跨项目互通-v2.md` | 人读契约（接口总表、规则 R1–R6、命名空间、漂移政策、提案、回滚点） |
| `build.mjs` | 合并 v1 + 4 通道 + live 源，独立复算 6 个数据文件 |
| `verify.mjs` | 107 项验证（基线哈希、通道、索引、解析器、CLI）→ `reports/verify-report.json` |
| `lookup-v2.mjs` | 查询 CLI：`stats / question / relearn / evidence / p206 / relation / proposals / contract / channels` |
| `make-samples.mjs` | 从通道样例生成 10 个 `samples/*.json` |
| `adapters/relearn-resolver.mjs` | 只读解析 P-204 relearnTask 形状（`--expand` 才取正文；拒码 E_SHAPE/E_KIND/E_QUESTION_IDS/E_UNKNOWN_QUESTION） |
| `adapters/evidence-resolver.mjs` | 只读解析 P-203 quiz_attempt 形状（G6 门槛；自评 → E_SELF_EVENT） |
| `adapters/exam-resolver.mjs` | 只读解析 P-206 recordId 与题关系就绪 |
| `channels/<id>/` | 4 个通道的 `channel.json` + `README.md` + `build-channel.mjs`（`p200-p201`、`p204-relearn`、`p203-evidence`、`p206-p401`） |
| `channels/_基线-pins.json` | 32 个基线源（bytes + sha256） |
| `data/` | 互通扩展索引、回炉接口桥、证据接口桥、考法接口桥、接口契约、提案（6 文件） |
| `samples/` | 10 个样例（4 个 fixture 解析样例 + 3 个 fixture 输入 + 3 个真实题级/考法示例） |
| `reports/` | `build-report.json`、`verify-report.json` |
| `evidence/` | 实跑日志：`build.log`、`samples.log`、`verify.log`、`cli.log` |

## 验证状态

- `node verify.mjs` → `P209_INTEROP_V2_VERIFY PASS 107/107`（含确定性重跑、逐字节哈希、5.14 与通道 D 独立复算一致、解析器正反例、CLI 退出码）。
- 基线 pins 32 项全部一致；4 通道 sources 共 53 条（A17 / B11 / C7 中 4 在 pins / D18）无漂移。
- **并行窗隔离**：2027-01-01 另一窗正在 `互通/v1` 内改 `README/build/verify/reports/考标对齐审计.json`（未提交）；v2 不碰这些文件、不把它们放入本棒提交。v1 两主数据（`数据互通索引.json` 1,504,122 B `69282bbc…`、`学习吸收层.json` 3,334,267 B `1ce7f00c…`）未变，为 v2 基线。

## 上游变了怎么办

任一被钉源变化 → verify 会先报 drift 失败，不会静默通过：① 换 P-401/P-206/P-200 源：对应通道重跑 `build-channel.mjs`；② v1 两主文件被重建：更新 `channels/_基线-pins.json` 中该条哈希；之后统一 `node build.mjs && node make-samples.mjs && node verify.mjs`。

## 回滚点

全部为 `回执/P-209/互通/v2/` 下新增文件，不改任何上游：整目录删除即回到 v1 状态。
