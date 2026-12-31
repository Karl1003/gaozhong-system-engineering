---
name: p209-split-maintain
description: 维护 P-209 应试板块的 v2-split 多文件生成工程（v5.1 主柱 + v2split-exam-v1.5 应试模块 + 数学 19 题三层判断逻辑卡草案：真题/题型/复合）；修改数据读取、内容渲染、页面模板、浏览器交互、应试模块或报告后，重建并跑 51 项内部检查、应试模块 92 项验收与已知基线对比。
---

# P-209 拆分工程维护

## 适用场景

在 `prototype/v2-split/` 内修改生成器、排查构建差异、维护 v5.1 主柱或 `源码/应试/` 四模块，或执行交付验收时使用。原始 `prototype/v2/` 是历史冻结事实源，只读不改。

## 不可破坏的契约

- 只写 `v2-split/`；原始数据、示例、P-206 渲染器、v2 与既有 skills 均只读。
- `check-preview-v2.mjs`、`essence.mjs`、`curation.mjs`、`quality-review.mjs` 必须保持与 `../v2/` 逐字节一致。
- `index.html` 固定为 `12165882` 字节，SHA-256 固定为 `a87bb67f5096c97cd4d49938a4a0af9ad929b0f1f78dcbbe322296785d388be7`；`report.json` 的 `examPatch.version` 固定为 `v2split-exam-v1.5`，`judgment` 摘要固定为 19 真题卡 + 4 题型卡 + 10 复合卡（10 题挂复合、9 题单点）、`reviewStatus='draft'`、v19 v2.1 数据哈希 `75b7389d…57783`。
- 三层判断逻辑卡随默认构建启用（`P209_JUDGMENT_OFF=1` 可关闭，关闭态 12,085,992 B / `8d14bea6…10246`）；只读取 v19 v2.1 判断库，不修改数据源；结果页默认折叠、作答页不渲染，卡片显著标注「规则草案 · 未审定」，按真题判断 / 题型判断 / 复合判断三段呈现。
- `../v2/index.html` 保留旧冻结基线 SHA-256 `4ebb62bf85dbea36c49f950fafa64f9c49d5e2431dd051c9e39e8f9d367e9cb5`；合入应试模块后不再与正式 `index.html` 逐字节相等，这是预期分叉。
- 只能使用 Node 内置模块与 `vendor/temml.cjs`；产物保持离线单文件，运行态无外链、无 `fetch`/`XMLHttpRequest`、无公式库。
- 不改题号、日期、数据口径、旧主柱 DOM 钩子、ARIA、键盘操作和既有 localStorage 键；应试模块固定使用 `p209-v2split-exam-v1`。
- 旧 `回执/P-209/补丁包-v2split/` 已删除；当前唯一实现、验收入口与维护对象为本目录。

## 模块导航

| 要改什么 | 入口 |
| --- | --- |
| 路径与只读源加载、编校、板块索引 | `源码/路径.mjs`、`源码/数据/读取.mjs` |
| 覆盖率、质量统计、缺失计数 | `源码/数据/统计.mjs` |
| 九面、考法、知识坐标、口述稿、计划、覆盖条 | `源码/内容/` |
| 页面 CSS | `源码/样式/页面.mjs` |
| 嵌入 HTML 的浏览器端行为 | `源码/浏览器/`，组装顺序见 `组合.mjs` |
| HTML 骨架、五区、弹层 | `源码/模板/` |
| report、审校 JSON、内部 51 项检查、写盘 | `源码/报告/` |
| 应试模块 M1—M4 | `源码/应试/{数据,判分,存储,界面}.mjs` |
| 判断逻辑卡（数学 19 题三层：真题/题型/复合，规则草案） | `源码/应试/判断.mjs`，只读 v19 v2.1 判断库 |
| 官方应试验收 | 根 `验收-应试模块.mjs`（92 断言，含 Edge 无头运行态与 Q1/Q3 判断卡展开） |
| 调用顺序 | `源码/编排.mjs` 与根 `build-preview-v2.mjs` |

原行号到新模块的完整对应见工程根 `拆分映射表.md`。

## 一键验收

在任意工作目录执行：

```bash
node "prototype/v2-split/skill/p209-split-maintain/scripts/重建并校验.mjs"
```

脚本依次运行构建（51 项内部检查全绿）、字节/SHA 核对、`judgment` 摘要与三层草案标注核对、`验收-应试模块.mjs`（92/92）、`check-preview-v2.mjs`（只允许 3 项已知存量失败：源统计 meta、编校修 P206-EXAM-0580、Edge selftest；否则报错）、四个冻结模块比对与原 v2 基线保留核对。成功末行必须是 `P209_SPLIT_GATE_OK ... checks=51 exam=92/92`。

详细修改流程见 `workflow.md`，高风险细节见 `pitfalls.md`。
