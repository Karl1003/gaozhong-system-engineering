# linkage-reader · P-302 ↔ P-205 对齐只读核查（2026-12-28）

> 范围：仅读委派列出的 7 处输入；未全库通读。行号以本轮实际读取版本为准。

## 1. P-205 状态与映射表首版

- 状态＝**待启动**；updatedAt 2026-12-27；`blockedBy: []`；`lastReceipt: null`（`盘点/项目体系/状态/P-205.json` L4-10）。
- nextAction＝「第一棒：先修 WL-3-4 的 resource #71/#72/#73 与配图/0 节点；建立 unitId→targetId 映射总表，并打通“力的合成和分解→力的合成/向量演示/对应模型”第一条链；每个链接校验目标存在。」（同上 L7；立项卡 L101 同文）。
- 6 个元素 P-205-E01～E06 全部「待启动」（状态 L11-47；立项卡 L90-97）。`调度/P-205.md` **不存在**（读取报 File not found）。
- **映射表首版：未见首版。** 授权范围内无 unitId→targetId 映射文件；最接近的现有数据是：
  - `content/learning/section-labs.json`：schema `learning/section-labs/v1`，`links[]` 共 **46 条**（secId→labId），WL-3-4→WL-06 已存在（L39-43）；字段只有 secId/labId/nodeIds/note（L1-10），**无 targetId**。
  - `应用/data/topic-tools.js`：`WB_TOPIC_TOOLS` schemaVersion 1，tools[id].edges[{topicId,subject,topicTitle,mode,why,at[]}]（L2-40），是专题→工具边，不是 unitId→targetId。
- 需扩读（未读）：`盘点/项目体系/回执/P-205/` 是否已有草案、`应用/src/` 中 toolbox/lab 跳转实现。

## 2. 映射表字段 schema 现有定义/约定

- 唯一已定字段清单＝P-205-E01 验收：「每个映射有 unitId、targetType、targetId、params、来源；可机检」（`状态/P-205.json` L15；立项卡 L92）。**未见 JSON Schema 或契约文件落盘**；`应用/contracts/` 14 个文件中检索 targetId/targetType 无命中，仅 `learning-evidence.json` L205 有可选 `refs.unitId`（证据事件字段，非映射表）。
- 可复用的相邻约定：
  - section-labs：`{secId, labId, nodeIds[], note}`（section-labs.json L1-10）。
  - labs.js：lab 含 `lab.visual.href`（`zones/lab/物理演示.html#phy-exam@wl01`，L52）、`lab.demo.href`（`zones/lab/分步演示.html#WL-01`，L59）。
  - lab-modules.json：模块 `hash` 如 `#WL-01`（L535）、`#phy-exam`（L483）、`#graph`（L632）。
  - 立项卡输入：`content/resources 映射`、`lab/plugin.json 与 hashRoutes`、`model-svg 与图像模型入口`、`P-301 工具目录`（立项卡 L51-54）。

## 3. 学习节→工具深链协议现有约定

- URL 形态：内嵌 `http://127.0.0.1:8090/?embed=1#<id>`；独立窗口 `http://127.0.0.1:8090/#<id>`（`工作台账/20261213-核查/巧传成范链路.md` L44-45、L78、L107）。参数名现有仅 **hash `<id>`** 与 **query `embed=1`**；`embed=1` 只改外观（链路 L98）。
- 目标端定位：`applyHash`→`go(tool)`→`navigate` 点对应 tab；未知 id 只 toast「这个模块还没启用」（链路 L99，引 site/moju-quick.js L456-469、L37-40、site/app.js L15686-15694）。
- 跳转前目标存在性校验：**未见统一校验实现**；现有只是目标端容错（toolbox 数据缺失空态、labkit 缺清单空态与返回学科页、旧路由回 #missing：`应用/contracts/module-contract.json` L204、L230-231、L39）。机检闸门有 `check-connect`「连接分组、上下文命中、目标存在与全量实验索引一致」与 `check-relations`「实验映射引用有效」（`gate-catalog.json` L153-154、L163-166）。
- 无配套降级：验收要求「无配套时显示“本节暂无配套工具/实验”，不显示假入口」（立项卡 L68）；E05「无配套明示；工具页可返回来源学习节」（状态 L36-41；立项卡 L96）——均待启动。
- 返回学习节：立项卡 L29/L96 要求工具页可返回来源学习节；**未见现有 from/back 参数或实现**（深链 URL 未携带来源 secId；需扩读 `应用/src/`、`zones/lab`、`site/` 确认）。
- 已有实例：WL-3-4 已挂 lab WL-06（section-labs L39-43）；#71/#72/#73 坏挂载仍待修（立项卡 L28、L67）。

## 4. P-302 在映射表未出首版前能做什么 / 必须等什么

- **能做**：① 按 E01 五字段（unitId/targetType/targetId/params/来源）先出 P-302 推荐侧草案字段，与 P-205 同名字段；② 复用现有目标 id 体系（工具 id 17 个见链路 L21-39；labId 见 section-labs/labs.js；lab hash 见 lab-modules.json）；③ 沿用 URL 形态约定（`#<id>` / `?embed=1#<id>`）并预置存在性校验清单与降级文案；④ 推荐规则与排序逻辑不依赖映射表，可先做。
- **必须等**：P-205 映射总表首版（E01）落地后确定 targetType 取值表、targetId 命名空间与 params 约定；P-205-E02 深链协议与跳转前校验；返回学习节的来源参数（E05）。映射表落地前 P-302 只写草案、不落产品链接。
- **需向 P-205 提的对齐问题（≤5）**：
  1. unitId 是 secId（如 WL-3-4）还是另有单元层级？与 section-labs.json 的 secId、map.js 的 sections id 是否同源？
  2. targetType 的取值枚举（tool / lab / demo / model / resource …）与各类型 targetId 命名空间是什么？P-302 推荐输出是否直接引用映射表条目？
  3. params 允许哪些键（仅 hash/embed？是否含 `#phy-exam@wl01` 这类带参 hash？是否含回跳 `from=secId`）？
  4. 映射表落盘路径、schema 与校验脚本（复用 check-connect 还是新增）何时出首版？P-302 能否先按草案字段只读对齐？
  5. 「无配套」降级文案与判定由 P-302（推荐为空）还是 P-205（跳转前校验）负责？

## 结论边界

- 未验证 `应用/src/`、`site/`、`zones/lab/` 源码实现细节；第 3 节实现层结论来自核查报告与契约文件，属间接证据（B 级）。
