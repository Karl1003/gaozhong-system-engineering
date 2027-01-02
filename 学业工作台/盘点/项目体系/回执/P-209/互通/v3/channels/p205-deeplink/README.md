# C1 通道 p205-deeplink · P-205 学习节数据互联与深链（互通 v3）

一句话结论：P-205 v1.1 正式件覆盖 7 个学习节、64 条深链（可用 24 / 待修 25 / 无配套 14 / 待接 1），按 `unitId` 一行一节投影；但 P-209 仅有的 3 条 live active 题关系（SX-4-2 / SX-5-4 / SX-3-2）与这 7 节交集为 **0**，当前无「题→深链」可直接 join。

## entries 结构与主键

- 主键 `unitId`（学习节 id，与 `学业工作台/content/learning/types.json#sections` 的键同命名空间；注意 sections 是对象，58 个键）。
- 7 行固定顺序：WL-3-4 / SX-4-4 / WL-3-1 / YW-1-1 / YY-0-2 / HX-1-2 / SW-1-2。
- 每行：`unitId, subject, inP401Sections, linkCount, byTargetType{lab,lab-anchor,tool,resource,model}, byStatus{可用,待修,无配套,待接}, links[{targetType,targetId,params,status,clickable}], gaps[{id,title,owner,nextCheck}], p209LiveQuestions[]`；links 保持源顺序，不搬 evidence/clickCondition/note 长文。
- `targetId=null`（无配套行）保持 null，不造目标；`clickable=true` 仅出现在 status=可用 行（24 条）。

## 怎么查

```js
const ch = JSON.parse(fs.readFileSync('channel.json','utf8'));
const sx = ch.entries.find(e => e.unitId === 'SX-4-4');
const wl = ch.entries.find(e => e.unitId === 'WL-3-4');
```
- 题反查：先读 v2 `考法接口桥-v2.json#p401.readiness`，只取 `live.state==="active"` 的 `live.secId`（3 题），再按 unitId 查 entries；其余 161 题不得用 `candidate.secId`（candidate-not-official）。
- 完整指针与示例见 `channel.json#howToConsume`（含 SX-4-4、WL-3-4 读法与无配套节 YY-0-2 降级读法）。

## 关键数字（脚本现场实算）

- entries=7；links=64；gaps=29；sources=10。
- byTargetType={"lab":7,"lab-anchor":15,"tool":25,"resource":12,"model":5}。
- byStatus={"可用":24,"待修":25,"无配套":14,"待接":1}；clickable=24。
- types.sections=58；7 个覆盖 unitId 中在册 5 个：WL-3-4、SX-4-4、WL-3-1、HX-1-2、SW-1-2；不在册：YW-1-1、YY-0-2（types 无 YW-/YY- 键）。
- P-209 live active 单位=["SX-4-2","SX-5-4","SX-3-2"]；与 P-205 交集=[]；带 links 的 active 题=0。
- 与 P-205 `mergedChecks` 总计/分节、导出卡 links/summary 交叉校验：全部一致。

## 关键缺口（≤6）

1. 覆盖仅 7 节：按 P-205 自报口径 58 节中 51 节无深链；按 types 实测仅 5 个覆盖节在册（YW-1-1/YY-0-2 不在 58 节内，口径差需对齐）。
2. P-209 active 3 题所在 SX-4-2/SX-5-4/SX-3-2 均未覆盖，交集 0、可 join 题链 0。
3. 64 条中 40 条不可点：待修 25（hash/from 透传、preset/q、资源改挂等）+ 无配套 14 + 待接 1；仅 24 clickable。
4. 29 条 gaps owner 跨 P-301/P-303/P-402/P-312/P-313/P-314/P-317/P-315 等，P-205 不闭环；分布见 summary.gapOwnerProjectDistribution。
5. 候选关系 163 条中 150 个 secId 非真实节 id（150 unresolved，含 89 个 YW/YY EX 节、61 个 EX-B 考试板 id），candidate-not-official 不得当 unit。
6. 24 条 clickable 仅静态校验通过，运行态点击/截图 P-205 第七棒已声明未做；另有 8 个资源 id 错挂/互换待 P-402 改挂。

## 提案（≤5，只提案不代改）

1. **P-401**：后续题关系转 active/补映射优先落在已有深链的 5 个在册节（WL-3-4/SX-4-4/WL-3-1/HX-1-2/SW-1-2）。
2. **P-205**：优先补 SX-4-2/SX-5-4/SX-3-2 三节深链，直接对接仅有的 3 条 live active 题；补齐前题卡不得宣称直达工具。
3. **P-210**：六科运行卡按 unitId 左连本通道，仅 clickable 渲染可点，YY-0-2 走 noPairing 降级，suggestedTargets 不入入口。
4. **P-301/P-303**：落地 R-01/R-02 hash+from 透传、R-07 回跳与 graph preset/formula q，批量解锁待修链。
5. **P-200/P-402**：统筹 active 转写与深链补节优先级、候选隔离与 YW/YY 命名空间裁决；P-402 合入 C-01/C-04/C-05 及 WL-3-1 整章互换。

## 自检

- 复现：`node build-channel.mjs`（只读源；产物为本目录 channel.json 与本 README）；连跑两遍 channel.json sha256 逐字节一致。
- sources=10（主数据 4：map/links/types/考法桥；P-205 回执 3；v1/v2 基线另增 3——考法桥同时是主数据与 v2 基线，按 path 去重；均现场 sha256/bytes）；baselineDrift=3。
- fixtureOnly=false；无演练数据；未改任何其他路径、未 git、未联网。
- 完整 gaps=8 条、proposals=6 条见 channel.json。
