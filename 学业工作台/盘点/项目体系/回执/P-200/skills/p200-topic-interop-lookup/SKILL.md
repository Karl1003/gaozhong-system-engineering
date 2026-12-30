---
name: p200-topic-interop-lookup
description: 查询守中致通 P-200 跨专题数据/信息能力互通快照（专题能力、共用键口径、能力总线、互通路由、六科首学矩阵、P-209 协作与缺口）。当用户问“某专题提供/消费什么”“某路由/键卡在哪”“六科首学打通到哪”“P-209 对接进展”时使用。
---

# P-200 专题互通能力查询（草案 v0.1）

本目录是 P-200 的只读查询 Skill 草案，**不是运行时自动注册 Skill**；数据来自同目录 `20261230-P200专题互通能力查询台.json`（`回执/P-200/topic-interop-console/`），本身是快照，不是各专题正式状态或验收。

## 快速用法

在 `E:\高中系统工程` 下运行：

```bash
node 学业工作台/盘点/项目体系/回执/P-200/topic-interop-console/lookup-p200-topic-interconnect.mjs --stats
node 学业工作台/盘点/项目体系/回执/P-200/topic-interop-console/lookup-p200-topic-interconnect.mjs --topic P-209
node 学业工作台/盘点/项目体系/回执/P-200/topic-interop-console/lookup-p200-topic-interconnect.mjs --route R12
node 学业工作台/盘点/项目体系/回执/P-200/topic-interop-console/lookup-p200-topic-interconnect.mjs --bus B6
node 学业工作台/盘点/项目体系/回执/P-200/topic-interop-console/lookup-p200-topic-interconnect.mjs --key questionId
node 学业工作台/盘点/项目体系/回执/P-200/topic-interop-console/lookup-p200-topic-interconnect.mjs --gaps P-209
node 学业工作台/盘点/项目体系/回执/P-200/topic-interop-console/lookup-p200-topic-interconnect.mjs --search 回炉
```

- `--stats`：全局计数、专题状态、P-209 摘要。
- `--topic <id>`：专题能力卡（提供/消费/缺口/路由/状态）；`P-209` 额外带 21:03 设计稿 findings。
- `--route <id>` / `--bus <id>`：路由与总线证据、阻塞、下一步。
- `--key <key>`：共用键口径、生产/消费方与约束。
- `--gaps [topic]`：按专题/路由聚合的全量缺口。
- `--search <词>`：跨专题/路由/总线/共用键全文匹配。
- `--help`：用法。未找到时 exit 1。

## 回答前必须遵守

1. 先读快照的 `generatedAt`；若问“现在最新”，重新运行 `build-p200-topic-interop-console.mjs` 并跑 `check-p200-topic-interop-console.mjs`（应为 RESULT PASS）。若基础矩阵或 P-209 状态已更新，本快照可能过期。
2. 区分三类事实：`baseMatrix`（矩阵生成时）/ `sourceSnapshots`（P-209 协作台与审查快照）/ `topics[].stateUpdatedAt`（各专题 state 实时回读）。不要把快照当正式状态或验收。
3. 涉及 P-209 一律称“独立应试专项”，P-200 只做只读协作、不写 P-209、不验收。当前 19 张方法卡全 draft、verified=0；21:03 只出补丁包设计稿（designOnly），有 4 条 required-fix（F-PATH-01/F-V8-02/F-ADAPTER-02/F-ACCEPT-01）。
4. 涉及数据互通时优先回答共用键（subject/unitId/questionId/examId/cardId/taskId/source/evidenceMode/methodologyStatus/reviewStatus）与谁生产、谁消费、有什么约束，不要泛泛说“已打通”。
5. 当前端到端 Ready 0/13、六科 READY 0/6（以快照为准），不要宣称已全链打通。

## 重建与校验

```bash
node 学业工作台/盘点/项目体系/回执/P-200/topic-interop-console/build-p200-topic-interop-console.mjs
node 学业工作台/盘点/项目体系/回执/P-200/topic-interop-console/check-p200-topic-interop-console.mjs
```
