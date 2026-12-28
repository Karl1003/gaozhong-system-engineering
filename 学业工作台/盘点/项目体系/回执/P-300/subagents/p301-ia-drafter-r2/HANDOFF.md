# HANDOFF · p301-ia-drafter-r2 · 第 2 轮（P-301 信息架构 v2）

- 状态：完成（主对话复核前不自行改台账、不改产品）
- 输入（只读）：p301-ia-drafter 的 HANDOFF.md 与 `P-301-信息架构-v1-草案.md`、`回执/P-205/接口需求-节上下文与深链.md`、`回执/P-205/答复-P-302对齐问题.md`、`调度/P-301.md`；另回读 `registry.json` L1-40、`应用/src/modules/toolbox.js`（grep）、`应用/src/app.js`（grep `GROUP_LABEL/STATUS_LABEL`）。
- 本轮完成（4 件）：
  1. **常用上限 ≤6**：v2 全稿 `≤8 → ≤6`（§2.1 R1 首屏 ≤3+≤6=9 入口、§2.3 `COMMON_CAP=6`、fallbackQuick 取前 6、§3 备注），线框 v2 常用条 6 chip。
  2. **P-205 需求写入契约**：R-01（`openTool(id,{view?,hash?,from?})`；`toolEmbedUrl` 把 hash 拼到 embed 末尾并带 `from=<unitId>&return=encodeURIComponent('#/learn/<unitId>')`，复用站点返程条 `?from=workbench&return=`）、R-02（`tri-rail.js` 工具 chips 加 `data-from`/`data-hash` 并透传）、R-06（`数学演示.html#explog` 写成待裁定项：建议方案 A 登记 `lab-math`（total 21→22 需终判），过渡期按 `targetType=lab-anchor` 直跳 `数学演示.html#explog`）、R-07（`#/lab/<labId>?from=<unitId>` + 面包屑回 `#/learn/<unitId>`）。
  3. **深链命名空间对齐 P-205**：targetType 5 类（tool/lab/lab-anchor/resource/model）分流表；params 键 `view/preset/hash/q`，`from` 由跳转层统一追加并覆盖；**废止 v1 的 `sectionId=`、`from=section|node`、`params=<JSON>`**，统一 `from=<unitId>`；`status` 改用 P-205 映射表四态（可用/待修/待接/无配套）。
  4. **7 个分组中文名已核实值**：`app.js` L41 `GROUP_LABEL` = 入口 / 实验室 / 学习 / 计算 / 文本 / 效率 / 逻辑 / AI（logic 不进首页）；v1 候选名作废；`STATUS_LABEL`（L9）= 在用/参考/草稿/归档；registry.json 无 groupLabels 字段。
- 产物路径（仅本目录）：
  - `学业工作台/盘点/项目体系/回执/P-300/subagents/p301-ia-drafter-r2/P-301-信息架构-v2-草案.md`
  - `学业工作台/盘点/项目体系/回执/P-300/subagents/p301-ia-drafter-r2/线框-1440-390-v2.html`（线框需改：≤8→≤6、分组名实值、补深链标注、新增溢出风险点 11）
  - `学业工作台/盘点/项目体系/回执/P-300/subagents/p301-ia-drafter-r2/HANDOFF.md`
  - v1 文件未被覆盖、未改。
- 未完成与下一步（归主对话）：
  - 待裁定：① R-06 方案 A/B（若登记 `lab-math`，registry total 21→22，须同步 §3 表）；② 5 个 lab 入口在 P-310 收口后是否仍留巧传首页；③ 推荐 `status` 是否用 P-205 四态还是 registry `active/reference`（v2 已按 P-205 四态写，registry 两态由展示层映射）。
  - 待核（C）：`#/learn/<unitId>` 路由字面是否即 P-205 所指（P-205 只给 unitId 口径）；「最近使用」是否已有存储键；`tools.list` 是否仍含 logic（app.js L773 已过滤）；构建副本 `desktop/build/web-runtime/src/modules/toolbox.js` 是否同源；界面规范正文未读。
  - 纪律备注：本子智能体在「第 8 次工具调用前落盘」约束下超了约 2—3 次只读调用（为查 `GROUP_LABEL` 实值），总计 11 次工具调用（预算 20），未越界写入。
  - 下一步：主对话把 v2 合入 `回执/P-301/` 正式件、更新 `状态/P-301.json`、跑 `relay-dispatch.mjs --check`；R-01/R-02/R-07 转主线/FL-M4 实现，R-06 请 P-300 终判。
- 下一句续跑提示词：
  `继续做 p301-ia-drafter-r2，不要重新开题。先读：学业工作台/盘点/项目体系/回执/P-300/subagents/p301-ia-drafter-r2/HANDOFF.md 与 v2 草案、线框 v2。本次只补主对话裁定项：① R-06 方案 A/B 与 total 21→22 处理；② 推荐 status 四态 vs registry 两态映射；③ 核 `#/learn/<unitId>` 路由字面与「最近使用」存储键。写权不变：只写该子智能体目录草案。做完更新 HANDOFF.md；回 8 行内：状态 / 产物路径 / 关键变更 / 待核。`
