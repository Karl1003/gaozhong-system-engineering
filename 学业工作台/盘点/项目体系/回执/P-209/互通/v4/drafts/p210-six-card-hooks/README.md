# 采用草案 p210-six-card-hooks

- 项目：P-210 六科学习运行（P-211—P-216）六张运行卡 v1.0
- 提案：P-209 互通 v4 并行通道，只提案不代改；生成时点 2027-01-01T11:00:00+08:00
- 依据：v3 提案 `P-C3-01`、`P-209-V3-C1-P03`、`P-C3-04`、`P-210-V3-01`；口径 `回执/P-209/互通/v4/口径-互通扩展-v4.md`

## 一句话

六卡新增**可选第 10 个 H2 `p209Refs`**（JSON 块：questionIds/recallUnitIds/modelCardIds/methodCardIds + sourceSnapshot），冻结 §4 同步可选契约；只放 id、空数组起步，**不伪造题卡映射**，不改 9 个既有 H2 与 52 条 links。

## 现盘事实（2027-01-01 只读复算）

- 六张派工卡 `回执/P-200/subagents/复核-P210六科首棒-20261230/six-subject-dispatch-20261230/cards/`：合计 **68248 B / 698 行 / 52 links**；每卡 9 个 H2，`p209Refs` 命中 0；`objective.mode=none` 6/6、`objective.sampleIds=[]` 6/6。逐卡字节/sha16 见 draft.json#currentState.facts.cards。
- 正式落盘目标 `回执/P-211…P-216/<sec>-学习节运行卡.md` **0/6 不存在**；`land-six-subject.mjs --check`：已落卡 0/待落卡 6，每科状态补丁 0/4（合计 **24 块待应用**），exit 0。
- 落卡是**字节复制**：land L486 `writeFileSync(target.targetAbs, sourceBuf)`、L489 回读 sha 相等、L623 自测钉住；故落盘前改派工源即可随复制到达，land 脚本无需改、本草案不执行 `--apply`。
- 两个既有校验器只断言 9 个必需 H2 存在（`check-run-cards.mjs` L27/L86、`check-dispatch-pack.mjs` L98），不封闭节集合；实测 **deep 6/6、pack 6/6 均 exit 0**。
- 冻结 `回执/P-210/边界与接口冻结.md`（10871 B，`f0aa0ccc2a8e8361`）§4 契约 L56-L80 无 p209Refs；模板 L44 写「8 节+待补清单」。
- v4 `data/统一查询索引-v4.json`（3402689 B，`4a7be9911dc5173e`）：164 题仅 3 题有 unitId（SX-4-2/SX-5-4/SX-3-2），`withUnitAndSixCard=0`；六节 `byUnitId[sec].p209.liveQuestionCount` 全 0 → 初始块必须为 `[]`。

## 字段级改动（详见 draft.json#fields / #ops，共 5 fields / 12 ops）

1. 六卡 `## 待补清单` 前插 `## p209Refs` + JSON 块（模板见 F1，每卡 ops 带 unitId 与空块）。
2. 冻结 §4 evidence 后增可选 `p209Refs` 与 `practiceRefs`（P-203 样本指针分账），§6 加变更行（版本号 P-210 owner 裁定）。
3. `evidence.objective.sampleIds` 与 p209Refs 分账：真题指针≠客观证据，不改 `mode=none`。
4. 可用性规则：questionId 必须在 `byQuestionId` 且 `unitId===本卡节`、`relation.liveState=active`；modelCardId 限这些题的模型卡；candidate-not-official 的 163 条不得当 active。
5. 模板 L44 同步；deep/pack checker 增**可选**块形状与越界校验（不加入 REQUIRED_SECTIONS，旧卡可过）；land 仅 test 钉住。

## 验收

```
$ node check.mjs
P209_V4_DRAFT_OK p210-six-card-hooks fields=5 ops=12 acceptance=6 state=PENDING
...（C0–C6 基线 PASS；A1–A10 采纳项 PENDING）
P209_V4_DRAFT p210-six-card-hooks PENDING 7/17 checks   # exit 0；两遍逐字节一致
$ node check.mjs --self-test
P209_V4_DRAFT_SELFTEST p210-six-card-hooks PASS 5/5
```

- `node check.mjs --json` 输出机器可读结果；`--self-test` 用内存样例验空块 PASS/缺块 PARTIAL/越界 id FAIL/冻结缺失 DRIFT。

- 六卡块合法且空集规则通过、契约/模板/checker 均采纳 → `PASS` exit 0；部分采纳或块畸形/越界 id → `PARTIAL` exit 2；冻结/六卡结构/land 机制/既有 checker 前置漂移 → `DRIFT` exit 2。
- 索引缺失时非空指针跨核项标 PENDING（并行依赖），不伪造结论。

## 风险 / 回滚 / 不做

- 风险：若先 land 后采纳，须同时改派工源与正式目标并保持字节同文（land `same/diff` 会拦截）；`sourceSnapshot.sha256` 为生成时点快照，回填时按当时索引重算。
- 回滚：删六卡 p209Refs 节、冻结两键与变更行、模板/checker 新增段；无数据迁移。
- 不做：不落盘、不应用 24 补丁、不跑 `--apply`；不伪造映射、不合并 P-203 样本、不改 v1/v2/v3、不 git、不部署。
