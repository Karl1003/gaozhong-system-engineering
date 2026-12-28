---
name: sz-learning-tool-recommend
description: 学习节工具推荐规则（第二棒版）：只读 P-205 的 unitId→targetId 映射表 v1，输出可点推荐卡（status=可用且clickable=true）、「即将直达」降级态、原因码、无配套文案、#lesson/<unitId> 返回路由与本地记录字段。用于学习节→工具/实验推荐、映射对齐、无配套判定（触发：工具推荐、学习节推荐、映射对齐、tool recommendation）。
---

# sz-learning-tool-recommend · 学习节工具推荐（第二棒版）

- 项目号：P-302（巧传成范 P-300 下）
- 成熟度：草稿（2 轮试跑：第一棒规则 v2、第二棒规则 v3；未验收）
- 何时用：要给「当前学习节」推荐工具/实验；要把推荐接到 P-205 映射表 v1；要写无配套降级、原因码或本地效果记录时。

## 输入
- `回执/P-205/unitId-targetId-map.json`（schema `shouzhong/unit-target-map/v1`，version `v1`，13 条 links，9 条 gaps；字段 `unitId`/`targetType`/`targetId`/`params`/`source`/`status`/`clickable`/`clickCondition`/`suggestedTargets`/`owner`/`evidence`/`note`）
- `回执/P-205/E05-E06-判据与降级规则.md`（E05 判据、原因码、候选文案、unit 状态机）
- `回执/P-205/接口需求-节上下文与深链.md`（R-03 与文末「第二棒复查补注」：返回路由 `#lesson/<unitId>`）
- 当前 `sectionId`（= `unitId`，如 `WL-3-4`）

## 输出
- 推荐结果：`cards`（≤3 张可点卡：`targetId`、`targetType`、`params`、`status=可用`、`clickable=true`、`reasonCode=OK`、`reason`、`clickCondition`、`owner`、`evidence`）、`upcoming`（待修「即将直达」≤2，`clickable=false`）、`excluded`（待接/无配套/已并入，不展示）、`from`、`returnRoute="#lesson/<unitId>"`、`pairingState`（`has_clickable`/`pending`/`no_pairing`）
- 无配套文案：「本节暂无配套工具/实验」（判定：该 unitId 可用=0 且 待修=0）
- 本地记录字段：`sectionId`、`targetId`、`action`（打开/完成/放弃）、`timestamp`（本地、不联网）

## 工作流步骤
1. 读映射表 v1；确认 schema/version；不另建第二份映射；校验 `status=可用 ⇒ clickable=true`，不一致按不可点保守处理并上报 P-205。
2. 过滤（F1—F6）：仅 `status=可用 && clickable=true` 进 `cards`；`status=待修 && clickable=false` 进 `upcoming`；`待接`/`无配套` 进 `excluded`（不展示）；无配套 `targetId=null` + `suggestedTargets` **忽略（不进 UI、不作「相关但不配套」提示）**，仅进诊断；同落地页去重（F4）。
3. 排序（S1—S4）：可用优先 → 类型序 `lab > lab-anchor > tool > resource > model` → 最近使用 → `targetId` 字典序；可用卡 ≤3，降级槽 ≤2。
4. 生成 `reason`；按 E05 §2.1 复算 `reasonCode`（`OK` / `PARAM_HASH_UNSUPPORTED` / `PARAM_PRESET_UNSUPPORTED` / `PARAM_Q_UNSUPPORTED` / `RESOURCE_MOUNT_PENDING` / `ENTRY_NOT_REGISTERED` / `NO_PAIRING` / 兜底 `PARAM_UNSUPPORTED`）；`from` 与 `return=#lesson/<unitId>` 由跳转层统一追加（不写进 `cards[].params`）。
5. 无配套判定与文案；不展示假入口、不凑泛工具；`upcoming` 不渲染 `href`，面向学生只显示候选文案短语（不展示项目编号）。
6. 本地记录（打开/完成/放弃）；不可点项（`clickable=false`）不得写 `打开`；不写「已掌握/已过关」。

## 自动化命令
- `node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-205\check-link-targets.mjs"`（目标存在性校验，只读其 status）
- `node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-205\check-e05-e06.mjs"`（降级/原因码/返回路由静态校验，只读其输出）
- `node "E:\高中系统工程\学业工作台\盘点\项目体系\relay-dispatch.mjs" --check`

## 数据反馈字段
`成功/失败`、`卡点`、`样例`（推荐卡 JSON）、`耗时`、`下一步`。

## 来源借鉴与许可
- 内部依据：P-205 映射表 v1、`E05-E06-判据与降级规则.md`、`answersForP302`、R-03、接口需求文末补注（`#lesson/<unitId>`）。开源：无直接可并入组件，写「已查无合适，不硬凑」。

## 验收命令
- WL-3-4 出 3 张可点卡（`WL-06`、`分步演示.html#WL-06`、`实验目录.html#exp-WL-06`）+ 2 条「即将直达」；无配套 `lab-model/graph/formula` 不出现、`suggestedTargets` 不展示；SX-4-4 出 2 条「即将直达」不显示无配套文案；`reasonCode` 13/13 与 E05 一致；返回路由为 `#lesson/<unitId>`；不另建映射表。

## 常见坑
- 自建第二份映射或硬编码 targetId；把 `待修`/`待接` 当可点；把 `suggestedTargets` 当「相关但不配套」提示渲染；`from` 写进每条 params 导致双写；沿用已勘误的 `#/learn/<unitId>`；无配套时拿宽泛工具凑数；把「打开工具」记成「已掌握」；对不可点项写 `打开` 记录。
