# 草案 p300-param-direct：P-300 工具/实验参数直达字段级采用

> schema `p209/interop-v4/adoption-draft-v1` ｜ 生成时点 2027-01-01T12:00:00+08:00（v4.1 按现盘刷新：行号 +1、锚点对齐 89833B/690d8aa0） ｜ 状态 `adoption-draft`（只提案，不代改）
> 来源提案：`p300-c4-p1`、`p300-c4-p2`、`p300-c4-p3`、`P-209-V3-C1-P04`

## 一句话

把 P-205 25 条 tool 行卡住的 `hash/view/preset/q/from` 参数，沿「宿主 openTool → toolEmbedUrl/tool-bridge → toolbox 消费 → plugin 合同登记 → P-205 landingStatus」五段补齐；候选 0014/0020 未合入前不伪造可用态。

## 现状（2027-01-01 现盘实测）

- 宿主 `应用/src/app.js` L994-1005 `openTool(id,opts)` 只读 `opts.view`（L997 归一化、L999 固定 `location.hash='toolbox'`）；`toolEmbedUrl` L991 / `toolWindowUrl` L992 仅拼 `graphView`，无 hash/preset/q/from。`网页版/workbench/src/app.js`、`应用/desktop/build/web-runtime/src/app.js` 同形（三份已漂移：应用/src 89833B/690d8aa0，11:18 被改、行号整体 +1、函数体未变；另两份 91868B/cfd333dd）。
- `应用/src/modules/tool-bridge.js` L196-199 `graphViewQuery` 只出 `graphView=`（导出在 L201）；L249-255 `wb-open-tool` 只转发 `{view}`。
- 候选 **0014**（state.toolHash/opts.hash/from、`sz.tool.usage.v1`、WBToolUsage）与 **0020**（toolbox `?graphView/?preset/?q` 消费）在正式三宿主、四 toolbox 副本标记均为 0；仅存于 `回执/P-300/合并交付包/patches/`、`交付/工具改进/out-0014|out-0020`、隔离试跑副本；`候选补丁清单-待主线合入.md` 第 21/27 行仍「未合入（候选）」，P-300 状态第十六棒（09:27）记 17 步未合入，**第十八棒（11:33）更新为 0004–0023 共 20 步未合入、三副本仍不一致**。→ 本草案采纳前须先看 P-300 合入结论：若 0014/0020 已合入，本草案转「核验+补缺」（op 由 add 改 verify），不得重复实现。
- toolbox 活动副本四份同哈希（724467B）：`网页版/workbench/zones/toolbox/app.js`、`应用/desktop/build/web-runtime/zones/toolbox/app.js`、`网页版/tools/app.js`、`工具链/巧传成范/site/app.js`；`应用/zones/toolbox/` 不存在（口述路径已失效）。现 `applyDeepLink`（L16269）只委托 `MOJ_QUICK.applyHash()`。
- P-205 `unitId-targetId-map.v1.1.json`：64 links，tool 25（待修 16/无配套 9，clickable 全 false）；params 键分布 **hash=11、preset=3、q=2、view=3**；`idNamespace`/`landingStatus` 全文 0 命中。
- 数学：`数学演示.html` 内联仅 L1397 判 `#func` 开面板、无 hashchange；但所加载 `math-lab.js` 路由 KEYS 含 `explog` 且有 init/hashchange（v3「页面不消费 #explog」需按两层修正）。
- 分步：`分步演示.html` 内联 0 处 hash 代码；`demo-player.js` L366-368/L505/L510 对 `^(WL|HX|SW)-` 前缀通用解析；`plugin.json` 分步路由仅 3 键（#WL-01/#HX-LAB-1/#SW-36），5 锚点未登记。数学 27 键含 #explog、模型 55 键。

## 字段级草案（8 项，详见 draft.json#fields）

| # | 位置 | 现值 | 拟改 | 兼容 |
|---|---|---|---|---|
| F1 | `app.js#openTool` | 仅 view | 增 hash/q/preset/from 校验与 state 保存 | 向后兼容 |
| F2 | `app.js#toolEmbedUrl/toolWindowUrl` | 仅 graphView query | 增 preset/q/from/return query、hash fragment | 向后兼容 |
| F3 | `tool-bridge.js#graphViewQuery` | 仅 graphView | 第三参 extra 序列化 preset/q（白名单+截断） | 向后兼容 |
| F4 | `tool-bridge.js#wb-open-tool` | 仅转发 view | 转发 hash/preset/q/from，来源校验不放松 | 小版本 |
| F5 | 四份 toolbox `app.js#applyDeepLink` | 仅 MOJ_QUICK.applyHash | 合入 0020 只读解析，非法回落、不回写偏好 | 小版本 |
| F6 | `plugin.json#hashRoutes['分步演示.html']` | 3 键 | 运行态复验后补 5 锚点或登记前缀规则 | 向后兼容 |
| F7 | P-205 `links[]` | 无命名空间/落地态 | 增 `idNamespace`、`landingStatus`，clickable 派生 | 小版本 |
| F8 | P-301 §5.2-5.6 / P-302 §7.4 | 12-28 口径「未实现」 | 合入前标「工具包装深链未支持」，合入后回写证据 | 向后兼容 |

## 验收（`node check.mjs`，只读、确定性）

当前输出末行：`P209_V4_DRAFT p300-param-direct PENDING 7/22 checks`（exit 0）。
9 个采纳 op（O1-O9）PENDING；6 个现盘不变量 test（T1-T6）PASS；A1-A6 PENDING、A7 PASS。
采纳后：op 逐项转 PASS；部分采纳为 PARTIAL（exit 2）；文件消失/JSON 形状漂移/不变量被破坏为 DRIFT（exit 2）。

## 风险与回滚

三宿主副本漂移须逐份合入；0014 含 localStorage 用量事件（`sz.tool.usage.v1` 上限 200 条）需 P-300 确认口径；preset 白名单勿在宿主与 toolbox 复制两份；分步 5 锚点运行态可能已可打开，须先复验再改 P-205 状态。回滚=撤销本草案对应改动，无数据迁移；P-205 新字段可选附加，删除不影响旧消费方。

## 不做

不代改 P-300/P-301/P-303/P-205 任何文件；不做 p300-c4-p1 机器可读总表；不处理实验目录 101 键登记；不写答案/解析、不碰 content/；不 git、不部署、不改 v1/v2/v3。

## 给目标项目窗的一句话

P-300 主线请裁决 0014/0020 合入与三宿主副本同步（20 步包结论出来前本草案 O1–O5 不直接落地，若已合入则改「核验+补缺」），P-205 字段（O7/O8）须恢复排活授权，O6 须 P-312/P-317 运行态复验；P-209 仅提供本草案与只读 check，不代改产品代码。
