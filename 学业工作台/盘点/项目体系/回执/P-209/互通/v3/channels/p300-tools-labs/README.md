# C4 p300-tools-labs · P-300 工具/实验/公式/资源 id 解析（v3）

> 生成：build-channel.mjs（固定时点 2027-01-01T10:30:00+08:00，连跑逐字节一致）。只读 P-205 map v1.1 与 P-300 交付物/注册表；只写本目录。

## 一句话结论

P-205 64 条 links 去重为 **45** 个 (targetType,targetId) 对（refCount 合计 64）：身份解析 resolved=41 / unresolved=4（未解析仅 4 个 null 无配套对）；但**参数/主线可达性**另计——tool 7 对的 hash/view/preset/q 透传均为候选未合入（candidate-only），分步演示 5 锚点与数学 #explog 为 blocked，resource 11 对属 WB_RESOURCES 外链（非 P-300 目录），model 3 对为合同登记（P-318 在途）。

## 字段与主键

- `entries[kind=targetResolution]`：一行一个去重对。主键 `targetType + ":" + targetId`（null 键如 `tool:null`）；含 p205RefCount/units/resolved/resolvedTo/evidence/note，以及 identityFound、landingStatus、paramAccepted、reason/detail、p205Statuses。
- `entries[kind=p300Catalog]`：仅与本批解析相关的目录项（tools 21、被引 labs 5、公式 4、资源 11），`count` 为该目录总数。
- **resolved 语义**：id/锚点/资源键在 P-300 冻结口径指定或 P-300 交付的注册表中真实存在（身份层）；`landingStatus` 才表示当前主线能否按 params 直达。resolved=true 不等于可点击。

## 怎么查

```js
const ch = require("./channel.json");
const t = ch.entries.find(e => e.kind==="targetResolution" && e.targetType==="tool" && e.targetId==="graph");
// t.resolved=true；t.landingStatus="candidate-only"；t.paramAccepted=false
```

v3 合并后：`data/工具实验桥-v3.json#targets` 与 `互通扩展索引-v3.json#byTargetId["tool:graph"]`；CLI `lookup-v3.mjs target <type:id>`。

## 计数自检（脚本实算）

- linksTotal=64；uniqueTargetPairs=45；refCount 合计=64
- byTargetType(去重对)={"lab":6,"lab-anchor":15,"tool":8,"resource":12,"model":4}；linksByTargetType(64 条)={"lab":7,"lab-anchor":15,"tool":25,"resource":12,"model":5}
- resolvedByType={"lab":{"resolved":5,"total":6},"lab-anchor":{"resolved":15,"total":15},"tool":{"resolved":7,"total":8},"resource":{"resolved":11,"total":12},"model":{"resolved":3,"total":4}}
- landingStatus={"no-companion":4,"ready":5,"blocked":6,"registered-documented":4,"runtime-verified":5,"candidate-only":7,"external-owned":11,"contract-registered":3}；paramAccepted=false 对数=13
- p205StatusCounts={"可用":24,"待修":25,"无配套":14,"待接":1}；clickable=24
- p300Catalogs={"tools":21,"labs":103,"formulas":260,"formulasExprSubset":224,"resources":211}；catalogRows=41
- P-209 live active 3 题所在节与 P-205 覆盖 7 节交集：[]（GK2026-SX-06→SX-4-2，GK2026-SX-13→SX-5-4，GK2026-SX-19→SX-3-2）
- sources=40（全部现场 bytes/sha256）；gaps=9；proposals=6；entries=86

## 关键缺口（≤6）

- **[P1] p300-c4-g1 各 targetType 身份未解析比例与「身份在、直达断」并存**：45 个去重对中 resolved=41、unresolved=4。分类型未解析比例：lab 1/6（17%）；lab-anchor 0/15（0%）；tool 1/8（13%）；resource 1/12（8%）；model 1/4（25%）；4 个未解析全部是 targetId=null 的「…
- **[P0] p300-c4-g2 openTool 不接受 hash/q/preset：P-205 带参 tool 行在主线不可直达，候选 0014/0020 未合入**：真实 应用/src/app.js 的 openTool(id,opts) 仅读 opts.view、toolEmbedUrl 对 lab-* 只拼 ?embed=1（P-300 openTool 回执 §一；P-301 §5.3）。hash 透传候选 0014 仅隔离副本验证（2026-12-31…
- **[P1] p300-c4-g3 resource 12 对（11 个真实资源键 + 1 个 null）归属不清：WB_RESOURCES 属内容/资源地图侧，P-300 只答跳转形态**：11 个数字键（1/19/22/27/51/66/67/71/84/95/199）在 应用/data/resources.js 的 WB_RESOURCES（211 条，源 料/外部资源/资源地图.json）全部存在，P-302-resource 跳转形态 v1 仅规定外链 target=_bla…
- **[P1] p300-c4-g4 P-300 无跨工具/实验/模型/公式的统一机器可读 id 总表**：工具仅有 tools.json（21）；实验索引是 HTML 内联 JSON（103 行，无独立 .json）；公式在 moju-formulas.js（合入 260 条，expr 子集另存 224 条 JSON）；模型仅见 plugin.json hashRoutes（模型演示 55 键）与 l…
- **[P1] p300-c4-g5 model 命名冲突风险：P-205 模型 hash 与 P-209 v1 回忆单元 MD-* 模型卡同称 model**：P-205 targetType=model 的 nacl/prokcell/compare-cell 是 模型演示.html#<id> 的实验室模型 hash（P-318 在途，24 模型）；P-209 v1 学习吸收层另有 164 个 model 回忆单元 id=MD-*（v1 口径：mode…
- **[P2] p300-c4-g6 分步演示独立页 hash 消费与 P-205「可用」判定冲突，需运行态复核**：P-205 据 demo-player.js location.hash 解析把 分步演示.html#WL-06/#WL-04/#HX-LAB-1.2/#HX-LAB-1.3/#SW-01 标为 可用/clickable=true；P-300 分步演示-hash深链候选的 check-steps-…

## 提案（≤5）

- **p300-c4-p1 → P-300（P1）** 出一份机器可读的工具/实验/模型/公式/资源 id 总表（含 hash 与 params schema）
- **p300-c4-p2 → P-301（P1）** 合入并验收 openTool 的 hash/q/preset 透传（候选 0014/0020），区分直链与工具包装两种形态
- **p300-c4-p3 → P-205（P1）** links 增加 idNamespace 与 landingStatus 字段，复核分步 5 锚点/explog 的 clickable 状态，并为 model 加前缀防 MD-* 冲突
- **p300-c4-p4 → P-402/P-401（P1）** 裁定 WB_RESOURCES 资源键 owner（内容治理 P-402 vs 教材资源 P-401）并收口 #19/#66/#67/#71 挂载节不一致
- **p300-c4-p5 → P-318/P-312（P2）** 模型演示 24 模型 hash 出深链运行态复验与 id 清单；分步演示 hash 候选裁定合入或改走 demo-player（P-312/P-317）

## 边界与复跑

- 只读上游；只写 channel.json 与本 README；不 git、不联网、不写 v3 data/ 与 pins。
- 复跑：`node build-channel.mjs`（连跑两遍 channel.json 逐字节一致）。无 fixtureOnly 样例。
- 候选补丁（0014/0017/0020/分步/数学 hash/coverage）均未合入主线；P-300 在途，漂移以 sources 哈希为准。
