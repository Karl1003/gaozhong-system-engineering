# HANDOFF · p301-ia-drafter · 第 1 轮

- 状态：完成（主对话复核前不自行改台账）
- 本轮完成：
  - 直读 5 份必读输入（findings.md、调度/P-301.md、registry.json、toolbox.js 全文、四线任务分配体系 L155-189）＋续跑协议模板。
  - 落盘 P-301 信息架构 v1 草案：现状整墙证据（toolbox.js L180-245、L197、L237；registry L9/L10-18）、四区设计（推荐 1—3 / 常用 ≤8 / 分组 7 / 搜索）、首屏硬约束 R1—R5（默认不出现 21 卡整墙、全部工具折叠、2 次点击可达）、21 工具路径表（含 targetId，5 个 lab 标归 P-310，logic 不进首页）、空态/无推荐/失败降级文案 A—G、深链规则（`#toolbox/<toolId>`、`?sectionId=&from=`、`?params=`）、给 P-302 的推荐区字段契约（targetId/targetType/title/reason/params/status/matchType/score）、给 P-205 的 sectionId 携带与返回需求。
  - 落盘 1440/390 低保真线框（单文件 HTML，无外网资源、无 JS），同页两块首屏结构 + 10 条横向溢出风险点。
  - 计数核对：learning 3 + calculation 5 + lab 5 + text 2 + efficiency 4 + ai 1 + entry 1 = 21，与 registry `total: 21` 一致。
- 产物路径：
  - `学业工作台/盘点/项目体系/回执/P-300/subagents/p301-ia-drafter/P-301-信息架构-v1-草案.md`
  - `学业工作台/盘点/项目体系/回执/P-300/subagents/p301-ia-drafter/线框-1440-390.html`
  - `学业工作台/盘点/项目体系/回执/P-300/subagents/p301-ia-drafter/HANDOFF.md`
- 未完成与下一步（归主对话）：
  - 待核：① 常用上限取 6（FL-M4 L175「≤6」）还是 8（本任务书「≤8」）——草案按 ≤8 出容器并留 `COMMON_CAP` 常量，请终判；② `tools.groupLabels/statusLabels` 实际中文名（草案 §2.4 为候选）；③ `tools.list` 是否仍含 `logic`（L197 过滤可能为冗余）；④ 常用「最近使用」是否已有存储键；⑤ 现有 section 路由形态（P-205）；⑥ 构建副本 `desktop/build/web-runtime/src/modules/toolbox.js` 是否与源同源；⑦ 界面规范正文未读；⑧ 5 个 lab 入口在 P-310 收口后是否仍留巧传首页（草案保留 2 次点击路径）。
  - 下一步：主对话把草案合入 `回执/P-301/信息架构-v1.md` 与线框，更新 `状态/P-301.json`，跑 `node "E:\高中系统工程\学业工作台\盘点\项目体系\relay-dispatch.mjs" --check`，补 1 项复用物草案（如 `sz-tool-workbench-layout`），再决定是否把 `#toolbox/<toolId>` 深链需求转给主线/FL-M4 实现。
  - 本子智能体未改任何其他路径，未写推荐规则，未碰双基底与工具内部。
- 下一句续跑提示词：
  `继续做 p301-ia-drafter，不要重新开题。先读：学业工作台/盘点/项目体系/回执/P-300/subagents/p301-ia-drafter/HANDOFF.md 与两份产物。本次只补：按主对话终判修订（常用上限 6 或 8、分组显示名、lab 入口去留）并补齐待核项 ②③④。写权不变：只写该子智能体目录草案，不改正式状态、总表、产品、法、content。做完更新 HANDOFF.md；回 12 行内：状态（完成/待续）/ 产物路径 / 未完成与下一句续跑提示词。`
