---
name: sz-image-model-entry
description: P-303 图像与数形引擎（graph/formula/model-svg）的只读盘点与深链参数（view/preset/q/sectionId/targetId）核对入口技能；用于学习节、实验、工具站调用图像模型时的落位核查、需求候选与协议对齐。触发词：图像模型、数形引擎、graphView、data-graph-preset、formula 检索、model-svg、K-02、图像数形。
---

# sz-image-model-entry · 图像与数形引擎入口盘点与深链对齐

- **项目号**：P-303（图像与数形引擎），服务 P-300 巧传成范大项目；接口位 K-02（`GraphEngine`）
- **成熟度**：草稿（首棒产出，未跑满 ≥3 次稳定验收，不可交接）
- **何时用**：① 核对 `graph` / `formula` 工具深链参数（`graphView`、`preset`、`q`）是否被工具站消费；② 盘点 `应用/zones/model-svg` 四类视图资产；③ 学习节 / 实验调用图像模型时对齐 `sectionId / targetId / params` 与 K-02 签名；④ 评估是否新增矢量图预设（如力的合成 / 平行四边形）
- **输入**：
  - `回执/P-205/接口需求-节上下文与深链.md`（R-05 与参数口径）
  - `回执/P-311/K-01-K-06-接口清单.md` 的 K-02 段
  - `应用/src/modules/tool-bridge.js`（`normalizeGraphView`）
  - `工具链/巧传成范/site/panels/panel-graph.js`、`工具链/巧传成范/site/app.js`（`data-graph-view` / `data-graph-preset` 消费点）
  - `应用/zones/model-svg/`（SVG 资产清单）
- **输出**：
  - 现状盘点表（每条带 `文件:行号`）
  - R-05 消费点核对结论 + 候选需求编号（R-05-A…D）
  - 矢量图预设评估结论（做 / 不做 / 待定 + 依据 + 触发条件）
  - K-02 协议对齐结论（`view` 白名单、`params.preset`、`target` 展开为 `{sectionId,targetId,from}`）
- **工作流步骤**：
  1. 读 R-05 需求与参数口径（`view ∈ math|physics|biology|chemistry`；`preset`；`q`；`hash`；`from`）。
  2. 读 `tool-bridge.js` 的 `normalizeGraphView`，确认白名单与返回值（非 `graph` 返回 `''`）。
  3. grep 工具站 `site/`：`data-graph-view`、`data-graph-preset`、`graphViewApply`、`location.search`；判定 `graphView/preset/q` 是否有查询参数消费点。
  4. 列 `应用/zones/model-svg/` 文件名并读头部，按 `VF-M*`（数学）/`VF-P*`（物理）/化学 / 生物 归类，缺失类写「缺位」。
  5. 评估预设：若需求是矢量几何构造（如力的合成）而画像为函数图像，结论写「待定/不做」，给替代路径（静态 SVG + 演示锚点）与触发条件，不硬塞。
  6. 对齐 K-02：核对签名 `open({view,series,params,target})` 的字段与现有入口（`window.WB.graphView`），标注门面是否待建。
  7. 落盘到 `回执/P-303/`，不改产品；验收命令交主对话代跑。
- **自动化命令**：
  - 验收（主对话代跑）：`node "E:\高中系统工程\学业工作台\盘点\项目体系\relay-dispatch.mjs" --check`
  - 只读核查：`rg -n "graphView|data-graph-preset" "E:\高中系统工程\学业工作台\工具链\巧传成范\site"`；`rg -n "normalizeGraphView" "E:\高中系统工程\学业工作台\应用\src\modules\tool-bridge.js"`
- **数据反馈字段**：`{date, view枚举, preset keys, 消费点命中数(0/≥1), model-svg 四类计数, 预设评估结论(做/不做/待定), K-02 门面状态(已有/待建), 阻塞项}`
- **来源借鉴与许可**：
  - `sourceRefs`：
    - `回执/P-205/接口需求-节上下文与深链.md`（R-05，2026-12-28，项目内部件，无外部许可）
    - `回执/P-311/K-01-K-06-接口清单.md`（K-02 v1 草案，2026-12-28，项目内部件）
    - `调度/P-303.md`（2026-12-28，项目内部件）
    - `应用/src/modules/tool-bridge.js:182-193`、`工具链/巧传成范/site/panels/panel-graph.js:6`、`工具链/巧传成范/site/app.js:6260/7493/10080`（只读引用，未复制代码）
  - 无外部开源借鉴；未引入第三方图库（调度边界：不复制外部图库）
- **验收命令**：见「自动化命令」首行；本棒验收判据见 `调度/P-303.md` §验收判据 7 项
- **常见坑**：
  1. `panel-graph.js` 是整段 HTML 模板拼接（超长单行），行号只到 grep 命中行（6），别按「第 6 行」去数内容；
  2. `graph` 在 `content/indexes/tool-index.json` 为 `status=reference` 且无 `embed`（兜底 `toolboxBase()?embed=1#graph`），消费 `graphView/preset` 前先等 P-301 定登记形态；
  3. 返回路由不是 `#/learn/<unitId>`，正确字面是 `from=<unitId>&return=#lesson/<unitId>`；
  4. `应用/desktop/build/web-runtime/.../panel-graph.js` 与 `工具链/巧传成范/site/panels/panel-graph.js` 是两份，主从关系待核，别当成同一文件；
  5. 「力的合成」是矢量构造不是函数图像，硬塞进 physics 函数画像会破坏画像一致性；先查 `VF-P17` 是否已覆盖静态需求。
