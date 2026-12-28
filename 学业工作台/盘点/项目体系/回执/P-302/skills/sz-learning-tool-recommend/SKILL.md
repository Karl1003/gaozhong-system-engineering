---
name: sz-learning-tool-recommend
description: 学习节工具推荐规则：只读 P-205 的 unitId→targetId 映射表，输出 1—3 张推荐卡与降级态、无配套文案、本地记录字段。用于学习节→工具/实验推荐、映射对齐、无配套判定（触发：工具推荐、学习节推荐、映射对齐、tool recommendation）。
---

# sz-learning-tool-recommend · 学习节工具推荐

- 项目号：P-302（巧传成范 P-300 下）
- 成熟度：草稿（1 次试跑：p302-rules-drafter / r2 两轮草案，未验收）
- 何时用：要给「当前学习节」推荐工具/实验；要把推荐接到 P-205 映射表；要写无配套降级或本地效果记录时。

## 输入
- `回执/P-205/unitId-targetId-map.json`（schema `shouzhong/unit-target-map/v0`，13 条，字段 unitId/targetType/targetId/params/source/status）
- `回执/P-205/答复-P-302对齐问题.md`、`回执/P-205/接口需求-节上下文与深链.md`（R-03）
- 当前 `sectionId`（= unitId，如 `WL-3-4`）

## 输出
- 推荐结果：`cards`（1—3 张可用卡：targetId、targetType、params、status、reason）、`upcoming`（待修「即将直达」≤2）、`excluded`（不展示）、`from`（回跳 unitId）
- 无配套文案：「本节暂无配套工具/实验」（判定：该 unitId 可用=0 且 待修=0）
- 本地记录字段：`sectionId`、`targetId`、`action`（打开/完成/放弃）、`timestamp`（本地、不联网）

## 工作流步骤
1. 读映射表；确认 version/schema；不另建第二份映射。
2. 过滤（F1—F5）：仅 `status ∈ {可用, 待修}` 且有 `targetId`；`无配套/待接` 不进推荐；同落地页去重（F4）。
3. 排序（S1—S4）：可用优先 → 类型序 `lab > lab-anchor > tool > resource > model` → 最近使用 → targetId 字典序；可用卡 ≤3，降级槽 ≤2。
4. 生成 reason（为什么推这个）；输出 `from` 由跳转层统一追加（不写进 cards[].params）。
5. 无配套判定与文案；不展示假入口、不凑泛工具。
6. 本地记录（打开/完成/放弃）；不写「已掌握/已过关」。

## 自动化命令
- `node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-205\check-link-targets.mjs"`（目标存在性校验，只读其 status）
- `node "E:\高中系统工程\学业工作台\盘点\项目体系\relay-dispatch.mjs" --check`

## 数据反馈字段
`成功/失败`、`卡点`、`样例`（推荐卡 JSON）、`耗时`、`下一步`。

## 来源借鉴与许可
- 内部依据：P-205 映射表 v0、answersForP302、R-03。开源：无直接可并入组件，写「已查无合适，不硬凑」。

## 验收命令
- WL-3-4 只出现可用锚点卡 + 待修降级说明；不出现 lab-model/graph/formula；无配套节显示「本节暂无配套工具/实验」；推荐结果字段与 P-205 同名；不另建映射表。

## 常见坑
- 自建第二份映射或硬编码 targetId；把 `待接` 当可用；`from` 写进每条 params 导致双写；无配套时拿宽泛工具凑数；把「打开工具」记成「已掌握」。
