# p202-section-labs-coverage · 字段级采用草案

- 提案：P-209 应试专项（互通 v4 并行通道）｜状态：adoption-draft（只提案，未改目标文件）
- 来源：`p209-v4-c5-p7`（`channels/content-resource/channel.json#proposals`）
- 交接：P-205 学习节数据互联 / P-202 学习节与跟课学；实验准入 P-300；节登记 P-207/P-402

## 结论：不硬绑 ＋ 缺口登记（零新增 link）

- `section-labs.json` 现 **46 links / 29 secId**（WL8/HX9/SW12）；labId 全在 **103** 项 `LAB_CATALOG`（WL24/HX40/SW39），secId 全在 map.json，nodeIds 全合法。
- v3 在册 **11 单元仅 4 个有可点真实实验**：HX-1-2（HX-LAB-1.2/1.3）、SW-1-2（SW-01）、WL-3-1（WL-04）、WL-3-4（WL-06）。
- 未绑 7 个：**SX-3-2/SX-4-2/SX-4-4/SX-4-5/SX-5-4、YW-1-1、YY-0-2**。
- 另有 **9 个 SW 绑定节**（SW-2-1/2-2/2-5/3-1/3-2/3-3/4-1/5-3/6-1）在 map 但不在 types.sections——实验 link 本身合法，问题归 p207 骨架登记，**不撤绑**。

## 证据与处置

- 数学：`plugin.json#labMath` 有 **24 个交互演示模块**（math-lab.js，如 func/explog/zero/trig），但**不在 LAB_CATALOG、全仓无 secId 映射**；只能登记为 `bindable:false` 候选：
  SX-3-2→func(low)、SX-4-2→explog(medium)、SX-4-4→explog(high，v3 已有待接锚点 `数学演示.html#explog`)、SX-4-5→zero(high)、SX-5-4→trig(medium)。转正须 P-300 建实验/demo 契约＋secId 映射＋P-205/P-202 裁决。
- 语文/英语：YW-1-1、YY-0-2 的 lab/model/tool 目标均 `targetId=null、无配套`；保底 html 是期末练习页；toolbox 21 工具无语文/英语实验（words=词句镜、text=文本处理）。**candidateTargets=[]，禁止跨学科冒充**。

## 字段级 ops（5 条）

1. test `/schema` 与 `/links/0` 锚点（修前现状）；
2. add 新文件 `学业工作台/content/learning/section-lab-gaps.v1.json`（schema `learning/section-lab-gaps/v1`：7 units＋9 SW 处置＋6 条准入契约＋统计）；
3. add `section-labs.json#/gapRegistryRef`（同目录文件名指针，纯增量）。
- **没有任何新增/修改/删除 link 的 op。**

## 验收（check.mjs，只读）

- C1-C4 基线：46/29 合法性、v3 11/4/7 与通道 audit 一致、24 数学模块与工具证据、修前无 gap/无混入。
- D1-D6 采纳态：gap 形状、7 单元候选与空候选、9 SW 可追溯、指针、零伪造（catalog 外 id/数学模块/演示锚点不得进 links）、统计一致。
- 当前未采纳：末行 `P209_V4_DRAFT p202-section-labs-coverage PENDING 5/11 checks`，exit 0；两遍 stdout 一致（C0-C4 基线 PASS，D1-D6 采纳项 PENDING）。

## 边界与回滚

- 不改 experiments-data.js/lab-manifest.js/plugin.json/math-lab.js/toolbox，不执行目标脚本、不 git。
- 回滚：删除 gap 文件与 `gapRegistryRef` 键；links 从未改动。
