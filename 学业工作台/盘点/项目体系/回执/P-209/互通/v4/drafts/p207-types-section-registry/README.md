# p207-types-section-registry · 字段级采用草案

- 提案：P-209 应试专项（互通 v4 并行通道）｜状态：adoption-draft（只提案，未改目标文件）
- 来源：`p209-v4-c5-p6`（通道 `channels/content-resource/channel.json#proposals`）
- 交接：P-207（节登记/生成器）、P-402（题型内容线）；协作 P-205/P-202

## 问题（现盘复核）

- `content/learning/types.json#sections` 仅 **58 节**（SX25/WL19/HX11/SW3）；`content/knowledge/map.json` 有 **158 节**（SX25/WL19/HX11/SW19/YW43/YY41），缺 **100 节 = SW16 + YW43 + YY41**。
- 资源地图 **120 条**引用落在未登记节（SW25/YW55/YY38/WL2，涉及 95 个不同节；WL2 即 p402 待修的 WL-2-5 两条）。
- `section-labs.json` 有 **9 个 SW 实验绑定节**在 map 但不在 types。
- 现有 58 节均 ≥1 type、`nodeIds⊆map 节点`、学科一致；`sectionAliases/itemOverrides` 无悬空。

## 方案：骨架登记与题型填充分两阶段（不伪造题型）

1. **Phase A 结构骨架（本草案 ops，100 条 add）**：每节写
   对象含 subject、title、`registrationStatus=skeleton`、空 `types`、`skeletonSource`（file=map.json；pointer 为 JSON Pointer `/subjects/<si>/chapters/<ci>/sections/<ki>`；mapId、mapTitle）与 note。
   学科/标题/指针全部取自 map.json，**不复制 nodes、不编题型**。
2. **生成器配套（3 条 replace，`应用/scripts/build-relations.mjs`）**：
   - L60-71：`skeleton` 且 `types=[]` 跳过「没有题型定义」硬失败；
   - L182：新增 `activeSubjectCodes`，纯骨架学科（YW/YY）不进题目管线，避免 gk2026-hb-YW/YY 共 89 道无 secId 题涌入 unmapped（76→165）；SW 为混合学科不受影响；
   - L412-413：日志单列 skeleton 计数。
3. **Phase B 题型填充（P-402，不在本草案代填）**：每节补 `id=<secId>-T<n>`、`name`、`nodeIds⊆该节 map nodes[].k`、`questionRule`、`keywords`、`evidenceRef`，再转 `registrationStatus:"registered"`；完成态 skeleton=0。

## 验收（check.mjs，只读）

- C1-C5 基线：58/158/100 计数、100 条 add 路径全部命中 map、原 58 节合法性、别名/覆盖目标、生成器修前硬失败在。
- D1-D6 采纳态：登记进度、**骨架空 types 与题型真实性（禁伪造）**、生成器三处守卫、原节零回归、资源未登记收敛（采纳本草案后仅余 WL-2-5 2 条，p402 后为 0）、Phase B 完成度。
- 当前未采纳：末行 `P209_V4_DRAFT p207-types-section-registry PENDING 6/12 checks`，exit 0；两遍 stdout 一致（C0-C5 基线 PASS，D1-D6 采纳项 PENDING）。

## 边界与回滚

- 不改 map.json（158 节/947 节点为权威源）、不执行 build-relations、不提交生成物、不 git/部署。
- 不把 38 条英语同名板块与 no=117 标点差异当缺失；不登记假 WL-2-5 清零资源缺口。
- 回滚：删除 100 个新键、还原三处生成器锚点并重跑生成器。
