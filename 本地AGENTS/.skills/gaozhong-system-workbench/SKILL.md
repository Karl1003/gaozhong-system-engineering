---
name: gaozhong-system-workbench
description: 用于高中系统工程与学业工作台（守中致通）的任何开发、修改、构建、部署、排障、目录梳理和文件定位。触发词包括高中系统工程、学业工作台、守中致通、三位一体、解行相应、巧传成范、法依程式、子台、知识库、建设区、工具箱、网页版、M5D、巧传成范内嵌。
---

# 高中系统工程 · 学业工作台

## 先读

进入项目先读：

1. `E:\高中系统工程\本地AGENTS\AGENTS.md`
2. `E:\高中系统工程\本地AGENTS\决策台账.md`
3. `E:\高中系统工程\学业工作台\应用\docs\目录总账.md`
4. `E:\高中系统工程\学业工作台\应用\docs\八项原则执行清单.md`
5. `E:\高中系统工程\学业工作台\应用\docs\风格契约.md`
6. `E:\高中系统工程\学业工作台\应用\contracts\module-contract.json`

## 唯一源

| 模块 | 源 |
|---|---|
| 总装面 | `学业工作台\应用\index.html` |
| 主题令牌 | `学业工作台\应用\config\theme.css` |
| 知识库 | `学业工作台\源\知识库\index.html` |
| 建设区 | `学业工作台\源\建设区\建设区.html` |
| 八台 | `学业工作台\子台\` |
| 八台数据 | `学业工作台\子台数据\` |
| 工具箱 | `学业工作台\工具链\巧传成范\site\index.html` |
| 工具箱服务 | `学业工作台\工具链\巧传成范\server\server.js`，`127.0.0.1:8090` |
| 内容源仓 | `学业工作台\content\` |
| 静态产物 | `学业工作台\网页版\`（只由构建生成） |

## 硬规则

- 只改源，不改 `网页版/`。
- 知识库八台入口指向 `子台/`；构建时 `../../子台/` 重写为 `../子台/`。
- `build-web.ps1` 必须复制 `子台/`、`子台数据/`，否则网页版八台 404。
- `#toolbox` 必须内嵌 `?embed=1`，不跳独立巧传成范站。
- 主应用只认 `config/theme.css`，不得再写内联 `:root`。
- 部署只在用户明确说“要部署”时执行，每周最多一次；手机版只在明确要求时处理。
- 旧路径 `E:\Projects\utility-toolbox`、`legacy`、根目录 `工具箱`/`巧传成范`/`知识库`/`法依程式`/`建设区` 永久退场，不要恢复。

## 能力包

按任务再加载对应 Skill，不要在这份里重复它们的细节：

| 任务 | Skill |
|---|---|
| 三维/视差/光标/昼夜/悬浮窗 | `workbench-fx` |
| 虚拟实验室构建、回归、打包与同步 | `lab-automation`（入口）、`lab-interactive-builder`（领域规则） |
| 地图→板块、公式→板块、课表导入、跨源消息 | `workbench-bridge` |
| 内容源增删改、概念卡清理、章节边、卡↔工具 | `workbench-content` |
| 收工复盘、批次规划、指标对比、改回 Skill | `workbench-evolve` |
| 工程经验、验收与交付手册 | `engineering-playbook` |
| 工作流注册表、自动运行、反馈报告 | `workflow-automation` |
| 项目 Skill 校验与打包 | `skill-packager` |
| 八项原则逐条判据与改造 | `principle-practicality` / `principle-systematic` / `principle-modularity` / `principle-minimalism` / `principle-integration` / `principle-unification` / `principle-engineering` |
| 长上下文、提示词、harness、模型选型、外包 | `ai-workflow-engineering` |

组合顺序：`gongkai-hexian` 开工 → 本 Skill 定位与改代码 → `workbench-fx` / `workbench-bridge` 做专项验证 → `workbench-evolve` 收工记账与立下一批。一次只走一条链，不跳步。改完 Skill 或要做自动巡检时走 `skill-packager` / `workflow-automation`。

全量能力索引在 `学业工作台\应用\docs\能力清单.md`（由 `node scripts\build-capability-registry.mjs` 从模块、工具、技能、工作流生成）；找“这项工作归哪条链、跑哪条命令”先查它，不在本文件复制清单。

## 工作流

1. 在 `module-contract.json` 找到目标模块的 `source / style / data / acceptance`。
2. 只改对应源；跨模块共享值先改契约或 `theme.css`。
3. 先跑对应专项脚本，再跑全闸门：

```powershell
cd E:\高中系统工程\学业工作台\应用
node ..\..\本地AGENTS\.skills\workbench-fx\scripts\check-fx.mjs        # 动效/主题改动
node ..\..\本地AGENTS\.skills\workbench-bridge\scripts\check-bridges.mjs # 互连/导入改动
pwsh scripts\check-all.ps1                                             # 全量闸门，末行 FAIL 数
```

4. 要发版：同步改 `VERSION` 与 `config/workbench.json` 的 `version`（形如 `4.5.0-M5D74`），重建并跑全闸门：

```powershell
pwsh scripts\build-all.ps1 -VerifyIdempotent
pwsh scripts\check-all.ps1              # 项数以末行输出为准，末行 FAIL 0 才可交付
```

`scripts\build-web.ps1` 仅在用户明确要求部署导出包时运行，不自动部署。
5. 页面可见的改动，用真实浏览器验证或截图；不要只凭源码说“已完成”。
6. 记账：`本地AGENTS\现在.md` 写本轮一句话＋证据；`学业工作台\更新日志.md` 记版本；遗留进 `学业工作台\工作台账\未完成.md`；长期规则进 `本地AGENTS\决策台账.md`。
7. 提交信息 `M5Dxx：动词短语`，只 `git add` 本轮路径，正文写闸门数字；推送后核对 `HEAD` 与 `origin/main` 相同。

## 常见故障

- 八台 404：先查 `build-web.ps1` 是否复制 `子台/`、`子台数据/`，再查 `源/知识库/index.html` 的 `SUBMAP`。
- 工具箱跳独立站：查 `URLS.toolbox` 是否被重写为 `zones/toolbox/index.html`，以及 `openTool()` 是否走 `toolEmbedUrl()`。
- 主题不跟随：查 `index.html` 是否还内联 `:root`、`theme.css` 是否 200、`syncToolFrame()` 是否执行。
- 旧路径复活：跑 `python scripts\check-engineering-contract.py`，不要靠肉眼搜。
- 桌面快捷方式白屏/无窗口：`学业工作台\start-app.ps1` 只用本 profile 判断可见窗口；若本 profile 有残留无窗口 Edge 进程会先清理再重试，地址带 `?v=VERSION&app=1` 避开旧缓存并隐藏安装按钮；仍失败才回退默认浏览器。先看 `runtime\launch.log`。

## 不做

- 不为了“看起来完成”而手改 `网页版`。
- 不把临时补丁写进主干。
- 不在没有证据时声称已部署、已重建手机版或已验收。
