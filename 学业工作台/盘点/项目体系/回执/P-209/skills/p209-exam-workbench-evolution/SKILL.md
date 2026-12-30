---
name: p209-exam-workbench-evolution
description: 迭代 P-209 应试板块「六科作战台」离线单文件原型（build-preview-v2.mjs / index.html / check-preview-v2.mjs）的标准工作流。当用户说「接力」「继续调整」「继续完善 P-209」「完善信息布局 / 数据互联 / 回炉 / 薄弱板块 / 筛选记忆」「把工作经验做成 Skill」或要求给该原型加可验证亮点时使用；覆盖状态锚定、源数据只读利用、单文件构建、静态+Edge 无头自检断言、截图验收、守卫白名单、回执/状态/relay 与显式提交的完整闭环。
---

# P-209 六科作战台迭代工作流

把每次「接力」做成可验证、可回滚、可留痕的一棒：先锚定正式状态，再从本地数据派生新能力，最后用构建检查 + Edge 无头自检 + 截图验收。

## 硬约束（先守边界）

- 只改 `回执/P-209/` 下的原型、校验、Skill 与回执；不写 `学业工作台/应用/`、`content/**`、`法/**`、`项目总表.json`，不动 D 盘数据与他人项目状态。
- 页面是离线单文件：禁止 `http(s)://`、外链脚本/样式/字体、`fetch`、`XMLHttpRequest`、`@import`。
- Node 脚本只读源数据（`content/knowledge/exam-structured/*.json`、`content/knowledge/boards/*.json`、P-208 阶段包、P-201 今日计划）。
- 不 `git add -A`；只显式 stage 本棒文件；`relay-dispatch.mjs` 生成物会改其他状态，不入本棒提交。
- 用户只发「接力」时，只读入口 `学业工作台/盘点/项目体系/接力入口/解行相应-大项目.md`，按其中下一棒施工。

## 工作流

1. **开工锚定**：读接力入口 → `状态/P-209.json` 的 `nextAction`/`lastReceipt` → 上一棒回执；看 `git log -3 --format="%h %s"` 与 `git status --short`。把本轮目标收敛成 1—3 个用户能看见、可断言的变化。
2. **挑数据与落点**：优先用已有本机数据（`marks`、`gaps`、`clearedLog`、`savedSessions`、`todayMode`、`boardRowCounts` 36 组板块、`p209-lecture-view-v1` 筛选记忆）派生，不另起第二套事实源。新状态先定键名、字段、迁移默认值与备份兼容。
3. **改构建器**：在 `回执/P-209/prototype/v2/build-preview-v2.mjs` 同步改 CSS / 内嵌 JS / HTML 模板 / `report`；版本号、`<meta name="p209-version">`、备份 `version`、`report.schema` 一起升。
4. **同步校验**：在 `check-preview-v2.mjs` 加静态断言；在 `runSelftest()` 末尾加 `dbg` 分段断言并 `throw new Error('at 步骤')`；末段 cleanup 必须复位并还原/移除新 localStorage 键（`oldView` 模式）。同时修复因重构而失效的旧静态断言。
5. **跑一键门禁**：`node 回执/P-209/skills/p209-exam-workbench-evolution/scripts/round-gate.mjs "E:\高中系统工程"`。脚本依次跑 build、check-preview（静态 + Edge 无头 `?selftest=1`）、check-p209-prototype、first、six-subjects、v2-gate、verify-handoff、relay-dispatch `--check`。
6. **截图验收**：用工作区临时脚本写种子 `localStorage`，Edge 无头截关键状态（总览/今日/筛选/弹层/回炉/薄弱板块全景/备份）到 `prototype/v2/preview-v<版本>-*.png`；逐张 `Read` 看真实画面，不把构建通过当视觉验收。
7. **交付留痕**：新回执（含「五项原则验收表」5 行 +「开源借鉴卡」+ 产物路径 + 验收命令 + 下一棒）→ 更新 `状态/P-209.json` 与 `状态/P-200.json` → 把新回执名加入 `check-p209-prototype.mjs` 的 `allowedNewFiles` 白名单 → `node 项目体系/relay-dispatch.mjs` 刷新并 `--check` → 显式 `git add` 后提交 → `present_files` 交付 index.html、回执等。

## 常用检查点

- `runSelftest()` 内所有 `document.getElementById(...)` 在新 UI 改动后仍能找到元素；改了按钮文案要同步旧断言。
- 默认无 `p209-lecture-view-v1` 键时全库必须仍是数学 76 条；有键时按记忆恢复。
- 新增交互在 `#p2-zone-overview` 点击委托或对应容器监听里处理，不新增一级导航。
- 回炉评分字段写在 `clearedLog.days[date][i].grade`（`good` / `hard`，旧流水缺省按 `good`）；`marks` 仍只存 `ok` / `stuck`。
- 筛选记忆 `p209-lecture-view-v1` 含 `cur / curLv / curBoard / search / onlyMiss / boardSubj`；`buildBackup().view` 与 `applyBackup` 都要带 `boardSubj`，旧备份无 `view` 时保持现状并 `res.view=0`。

详细数据图、版本清单见 `references/workflow.md`；踩过的坑见 `references/pitfalls.md`。

## 完成定义

- `round-gate.mjs` 全部 PASS；构建 `checks` 全 true；关键截图已 Read。
- 回执、状态、守卫白名单、relay 刷新、提交齐全，最终回复只报关键结果与证据位置。