---
name: gaozhong-system-workbench
description: 用于高中系统工程与学业工作台（守中致通）的任何开发、修改、构建、部署、排障、目录梳理和文件定位。触发词包括高中系统工程、学业工作台、守中致通、三位一体、解行相应、巧传成范、法依程式、子台、知识库、建设区、工具箱、网页版、M5D、巧传成范内嵌。
---

# 高中系统工程 · 学业工作台

## 先读

进入项目先读：

1. `E:\高中系统工程\本地AGENTS\AGENTS.md`
2. `E:\高中系统工程\本地AGENTS\决策台账.md`
3. `E:\高中系统工程\产出物\台\学业工作台\应用\docs\目录总账-v1.0.md`
4. `E:\高中系统工程\产出物\台\学业工作台\应用\docs\六项原则执行清单-v1.0.md`
5. `E:\高中系统工程\产出物\台\学业工作台\应用\docs\风格契约-v1.0.md`
6. `E:\高中系统工程\产出物\台\学业工作台\应用\contracts\module-contract.v1.json`

## 唯一源

| 模块 | 源 |
|---|---|
| 总装面 | `学业工作台\应用\index.html` |
| 主题令牌 | `学业工作台\应用\config\theme.css` |
| 知识库 | `学业工作台\源\知识库\index.html` |
| 建设区 | `学业工作台\源\建设区\建设区.html` |
| 八台 | `学业工作台\子台\` |
| 八台数据 | `学业工作台\子台数据\` |
| 工具箱 | `学业工作台\工具链\墨矩器集\site\index.html` |
| 工具箱服务 | `学业工作台\工具链\墨矩器集\server\server.js`，`127.0.0.1:8090` |
| 内容源仓 | `学业工作台\content\` |
| 静态产物 | `学业工作台\网页版\`（只由构建生成） |

## 硬规则

- 只改源，不改 `网页版/`。
- 知识库八台入口指向 `子台/`；构建时 `../../子台/` 重写为 `../子台/`。
- `build-web.ps1` 必须复制 `子台/`、`子台数据/`，否则网页版八台 404。
- `#toolbox` 必须内嵌 `?embed=1`，不跳独立墨矩器集站。
- 主应用只认 `config/theme.css`，不得再写内联 `:root`。
- 部署只在用户明确说“要部署”时执行，每周最多一次；手机版只在明确要求时处理。
- 旧路径 `E:\Projects\utility-toolbox`、`legacy`、根目录 `工具箱`/`巧传成范`/`知识库`/`法依程式`/`建设区` 永久退场，不要恢复。

## 工作流

1. 在 `module-contract.v1.json` 找到目标模块的 `source / style / data / acceptance`。
2. 只改对应源；跨模块共享值先改契约或 `theme.css`。
3. 停掉占用 `网页版` 的服务，再构建：

```powershell
cd E:\高中系统工程\产出物\台\学业工作台\应用
.\scripts\build-config.ps1
.\scripts\build-web.ps1
python .\scripts\check-engineering-contract.py
```

4. 构建后至少检查：`网页版/index.html`、`网页版/zones/knowledge/index.html`、`网页版/zones/子台/模型台.html`、`网页版/zones/toolbox/index.html?embed=1#convert`。
5. 页面可见的改动，用真实浏览器验证；不要只凭源码说“已完成”。
6. 把结论写进 `学业工作台\更新日志.md`；若是长期决策，再写 `本地AGENTS\决策台账.md`。

## 常见故障

- 八台 404：先查 `build-web.ps1` 是否复制 `子台/`、`子台数据/`，再查 `源/知识库/index.html` 的 `SUBMAP`。
- 工具箱跳独立站：查 `URLS.toolbox` 是否被重写为 `zones/toolbox/index.html`，以及 `openTool()` 是否走 `toolEmbedUrl()`。
- 主题不跟随：查 `index.html` 是否还内联 `:root`、`theme.css` 是否 200、`syncToolFrame()` 是否执行。
- 旧路径复活：跑 `check-engineering-contract.py`，不要靠肉眼搜。

## 不做

- 不为了“看起来完成”而手改 `网页版`。
- 不把临时补丁写进主干。
- 不在没有证据时声称已部署、已重建手机版或已验收。
