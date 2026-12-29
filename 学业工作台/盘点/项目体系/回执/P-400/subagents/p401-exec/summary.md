# p401-exec 摘要

- 任务：把 P-401《50题准入方案》转成可执行清单（只读输入；只写本目录 3 个文件）。
- 产出：`50题执行清单.md`（主件）、`summary.md`（本文件）、`HANDOFF.md`。未改 content / 状态 / 产品 / 应用 / 总表；未编造 sectionId；未运行构建或闸门脚本。

## 复核结果

| 项 | 结果 | 依据 |
| --- | --- | --- |
| 50 行是否齐全 | 齐全，50/50（逐题表行号 #1—#50，题 id 与 batch `items[].id` 一一对应） | 逐题表行点数 + batch `items` 只读核对 |
| 分类计数 | 可挂节候选 3 / 需异源校验 3 / 待补 sectionId 42 / 暂不转学习 active 2 = 50 | 逐题表分类列点数（3/3/42/2） |
| 学科分布 | SX 16 / HX 19 / WL 14 / SW 1 = 50 | batch `subject` 原文 |
| kind 分布 | choice 30 / multi 5 / fill 6 / subjective 9 = 50 | batch `kind` 原文 |
| 候选 secId 存在性 | 8 个候选 id（HX-1-1、HX-4-2、WL-3-5、HX-1-2、HX-4-1、HX-4-3、HX-3-1、WL-4-2）在 `content/knowledge/map.json` 与 `content/learning/types.json` 均存在；节标题取自 `map.json` 原文 | 只读检索 |

## 执行顺序（清单第 二 节）

1. 第 0 步共同前置：两本账分列（工厂 50 active ≠ 学习 active 32）；G1–G6 门槛；只降级不删除；闸门命令（`build-relations` → `check-relations` → `validate-content` → `check-all.ps1`，另单独跑 `check-content-factory.mjs`）。
2. 第 1 步 先做 3 题（可挂节候选）：**GK2026-HX-02（候选 HX-1-1）→ GK2026-HX-05（候选 HX-4-2）→ GK2026-WL-05（候选 WL-3-5）**；每题 S1 确认 secId+typeId → S2 补 statusEvidence 四键 → S3 异源校验记录 → S4 写账挂节+重生成 → S5 跑闸门；验收 V1–V3（active 32→33→34→35）。
3. 第 2 步 3 题需异源校验：**GK2026-WL-12（候选 WL-4-2）→ GK2026-HX-16（候选 HX-3-1）→ GK2026-HX-03（候选 HX-1-2/HX-4-1/HX-4-3 跨三节）**；先 T1 异源校验（独立校验人落结构化记录）再走 S1/S2/S4/S5；HX-03 主归属若终判属选必3/必修二 → 改判 C 类。
4. 第 3 步 42 题待补 sectionId：按册分组登记（SX 14、HX 15、WL 12、SW 1），不挂节、不写 active；待对应册/节建入 `map.json` 与 `types.json` 后另立批次。
5. 第 4 步 2 题暂不转学习 active：**GK2026-SX-03、GK2026-SX-15**；保持 unmapped、不挂节、不练用，修题源并人工核原卷后另评。

## 待核（摘要，详见清单第四节）

1. 教材册次归属为方案人工判读，终判归学科负责人。
2. 6 题候选节的 typeId 未定，须从 `types.json` 该节 `types[].id` 选；HX-03 主归属可能改判 C 类。
3. 独立异源校验人未指定；工厂 50 的 `independentCheck.by` 为脚本，不属异源校验。
4. statusEvidence 复算位、写账/挂节落笔位与构建链本轮未运行，须主线确认。
5. `evidenceMode` 未入契约；HX-16—19 为 `fill/解答题`（答案 405/322/214/269 字）预计只能 `self`；WL-08 `kind=choice` 而 `type=多选题`，待核。
6. `check-content-factory.mjs` 不在 `check-all.ps1` 的 28 项中，须单独跑；D-03/D-04 是否已消费契约未核。
7. 771 道 needs-repair 不在本清单范围，不得批量激活。

## 状态块

| 字段 | 内容 |
| --- | --- |
| 已用编号 | 无 |
| 已定粒度 | 分组汇总＋五步执行顺序＋50 题逐题表＋待核 |
| 已用词表 | 可挂节候选 / 需异源校验 / 待补 sectionId / 暂不转学习 active / secId / typeId / statusEvidence / evidenceMode / 异源校验 / 候选·待人工挂接确认 |
| 已定边界 | 只读输入→执行清单；不改 content/状态/产品；不编造 sectionId；只写本目录 3 个文件 |
| 对齐声明 | 与《50题准入方案》《一本账清单》《准入门槛与回滚》《README》一致；50/3/3/42/2 已复核 |
