# C5 通道 content-resource：内容/资源族文件指针

> schema `p209/interop-v4/channel-v1` ｜ generatedAt 固定 `2027-01-01T11:00:00+08:00` ｜ status `available-for-consumption`
> 构建：`node build-channel.mjs`（只读源、只写本目录 `channel.json`；确定性输出，两遍逐字节一致）

## 一句话

把现盘四类内容/资源文件（学习节类型与题图、题库、考法分片、资源键）组织成 1211 条带 `sourceRefs` 的指针，供 P-205/P-209 按 unitId/questionId/knowledgeId 定位；不复制正文、不代表准入或运行态可达。

## 覆盖（entries=1211）

- **unit ×11**：v3 `互通扩展索引-v3.json#/byUnitId` 在册 11 节（HX-1-2、SW-1-2、SX-3-2、SX-4-2、SX-4-4、SX-4-5、SX-5-4、WL-3-1、WL-3-4、YW-1-1、YY-0-2）。每节含 types.sections 存在性、section-labs 绑定、question-map 索引、resources 键、v3 深链桥覆盖。
  - types 在册 9/11（YW-1-1、YY-0-2 缺）；section-labs 绑定 4 节 5 条；question-map 有映射 9 节；resources 有键 10 节（YY-0-2=0）；v3 桥覆盖 7 节。
- **question ×164**：`content/quiz/banks/gk2026-hb-*.json` 六文件（HX19/SW22/SX19/WL15/YW22/YY67），逐条 `/items/i` 指针与 hasAnswer/hasSolution 字段（均 true）。
- **knowledge ×825**：`content/knowledge/exam-structured/` 六学科分片 819 + `unassigned.json` 6；每条带 P206-EXAM id、cardId（knowledgeId）与 `/records/i` 指针；meta.totalRecords=825 对账一致。
- **resource ×211**：`应用/data/resources.js#window.WB_RESOURCES` 全键，带 sectionId/title/depth 与键定位。

## 源（sources=31，现场 bytes+sha256，repo-relative）

content/learning 3（types、question-map、section-labs）；quiz/banks 17（gk2025 2 + gk2026 6 + guide 4 + textbook 5，共 2073 items）；exam-structured 8（6 分片+unassigned+meta）；应用/data/resources.js；v3 索引与深链桥 2。

## 关键缺口（gaps=7，详见 channel.json#gaps）

1. 164 真题无 secId 外键；question-map 815 条均为 TEXTBOOK-*，不含 GK2026-*（v3 索引 questionsWithUnit=3）。
2. 825 考法记录与 164 题无共享外键（题库 knowledge 为自由文本）。
3. 资源 #19/#66/#67 错挂 WL-2-1（应 WL-3-1）、#71 错挂 WL-2-4（应 WL-3-4）；YW/YY 节未在 types.sections 登记。
4. unassigned 6 条 `source.file` 自指历史路径 `content/knowledge/unassigned.json`。
5. section-labs 46 绑定仅 WL/HX/SW；11 节中 7 节无实验绑定（含 5 个数学节）。
6. question-map 76 条 unmapped，且口径不含高考真题。
7. 静态指针不证明外链可达/渲染可用，未做运行态实测。

## 提案（proposals=5，前缀 `p209-v4-c5-`）

- p1 P1 真题补 unitId/secId 外键（P-401/P-402）；p2 P1 题↔考法双向键（P-206/P-401）；
- p3 P1 修资源错挂并裁决 YW/YY 节登记（P-402/P-207）；p4 P2 unassigned 路径与分片（P-206）；p5 P2 消费方按 sourceRefs 接入、不复制正文（P-205/P-209）。

## 自检

`node build-channel.mjs` 首行：`P209_INTEROP_V4_CHANNEL_OK content-resource entries=1211 sources=31 gaps=7 proposals=5 bytes=626320`（字节数随源文件变化，以现场重算为准）。
已核：JSON.parse 通过；31 源 bytes/sha256 独立重算 0 不符；无绝对路径/反斜杠；1211 entry 均有 sourceRefs 且无悬挂；id 唯一；两遍构建逐字节一致。

## 边界

只做指针与计数；不复制题干/答案/解析/考法正文，不改 content/ 与 应用/data，不做准入与运行态验收；不 git、不部署、不打包。
