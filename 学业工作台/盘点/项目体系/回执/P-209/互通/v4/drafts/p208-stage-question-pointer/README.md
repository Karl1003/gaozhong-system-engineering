# 采用草案 p208-stage-question-pointer

- 项目：P-208 阶段包（schema `workbench/stage-pack/v0.1`）
- 提案：P-209 互通 v4 并行通道，只提案不代改；生成时点 2027-01-01T11:00:00+08:00
- 依据：v3 提案 `P-208-V3-01`、`P-208-V3-02`、`P-C3-06`；口径 `回执/P-209/互通/v4/口径-互通扩展-v4.md`

## 一句话

给阶段包 schema 加**可选** `p209Refs` 指针（顶层 + `units[]`）与 `passLine.section.questionRefs/source`，**只放 id 不复制题面**；不进 required，旧示例与既有 checker 零改动通过。

## 现盘事实（2027-01-01 只读复算）

- `回执/P-208/stage-pack.schema.v0.1.json`：6579 B，sha256 前16 `fdd38317f0dbcf6a`；required **13**（含 `schema` 常量，业务 12），顶层 properties **16**；`passLine` 仅 `{type:object,required:["section"]}`，无 `properties`、无 `additionalProperties:false`；顶层也未设 `additionalProperties:false`（默认允许新增键）。
- passLine 4 键 section/questionType/recitation/wordlist，`objectiveOnly` 全 true；scope 3 节：core SX-4-4、WL-3-4，safe SX-4-5；weekPlan 1 周；`examDate.status=estimating`；全库无 questionId/recallUnitId/modelCardId 字段；无正式落盘实例（example 是形状参考）。
- `stage-pack.example.v0.1.json`：3721 B，`3000e3e71832e24e`；既有 `check-stage-pack-v01.mjs` 实跑 **exit 0**（v0 旧例兼容）。
- v4 `data/统一查询索引-v4.json`：164 题中仅 3 题有 unitId（GK2026-SX-06→SX-4-2、SX-13→SX-5-4、SX-19→SX-3-2），`withUnitInStagePack=0`，与 scope 3 节交集为空 → 初始指针只能是 `[]`，禁止伪造。

## 字段级改动（详见 draft.json#fields / #ops）

1. `#/properties/p209Refs` 新增可选对象：`questionIds/recallUnitIds/modelCardIds:string[]` + 可选 `note`；不进 required。
2. `#/properties/passLine/properties/section` 新增 `questionRefs:string[]` 与 `source{questionSet,typeIds,minAttemptsSource}`；section 显式 `additionalProperties:true`，不收紧 minAttempts 等示例既有键；`passLine.required` 仍仅 `["section"]`。
3. `#/properties/units/items/properties/p209Refs` 同形单元级指针（落实 V3-01 的 units[] 挂载位；scope 内层扩展留待 V3-02）。
4. 示例四处增量：顶层、`passLine.section`、`units[0]` 空数组 + 基线 note；不改任何既有键值。
5. `test` op：采纳前后均须 `node check-stage-pack-v01.mjs` exit 0。

## 验收

```
$ node check.mjs
P209_V4_DRAFT_OK p208-stage-question-pointer fields=4 ops=8 acceptance=6 state=PENDING
...（C0–C6 基线 PASS；D1–D7 采纳项 PENDING）
P209_V4_DRAFT p208-stage-question-pointer PENDING 7/14 checks   # exit 0；两遍逐字节一致
$ node check.mjs --self-test
P209_V4_DRAFT_SELFTEST p208-stage-question-pointer PASS 3/3
```

- `node check.mjs --json` 输出机器可读结果；`--self-test` 用内存样例验 PASS/PENDING 两态。

- 采纳后 D1–D7 全 PASS → `PASS` exit 0；部分采纳 `PARTIAL` exit 2；$id/required/既有 checker 等前置漂移 `DRIFT` exit 2。
- 不引入 ajv 等外部依赖；本 check 做草案相关结构断言，完整 JSON Schema 校验仍归 P-208 采纳窗校验链。

## 风险 / 回滚 / 不做

- 风险：若 P-208 同期采纳 V3-02 升 schema v0.2（$id/文件名/passLine 子字段变化），JSON Pointer 锚点需按新版重出。
- 回滚：删除 schema 3 处新增键、示例 4 处新增键即可，无数据迁移；草案本身只在 `v4/drafts/p208-stage-question-pointer/`。
- 不做：不实施 V3-02 全量约束；不向 `scope.sections.<学科>` 内层加字段；不复制题面/解析/答案；不改目标文件、不 git、不部署。
