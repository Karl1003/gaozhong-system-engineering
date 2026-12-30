---
name: dev-quality-kit
description: 守中致通本地开发验证工具箱（截图、视觉回归、可访问性扫描、Schema 校验）。当需要验证页面改动、对比 UI 前后差异、检查可访问性/对比度、校验内容包或模块契约时使用。
---

# dev-quality-kit · 本地开发验证工具箱

## 位置

- 工具目录：`E:\高中系统工程\本地AGENTS\工具\dev-kit`
- 说明文档：同目录 `README.md`
- 依赖已装在本地 `node_modules`，不要重复全局安装，不要下载 Chromium。

## 何时用

- 页面改了 UI：先截图留基线，改完对比差异，并检查 `pageerror`。
- 改主题、对比度、按钮热区：跑可访问性扫描。
- 改内容包、`contracts/`、模块契约：跑 JSON Schema 校验。
- 交付前仍需跑项目总闸 `build-all.ps1` → `check-all.ps1`，本工具只做补充验证。

## 命令（在 dev-kit 目录执行）

```powershell
node verify-kit.mjs
node shot.mjs <url|file> <out.png> [width=1440] [height=900] [--full]
node diff.mjs <a.png> <b.png> <out.png> [threshold=0.1]
node a11y.mjs <url>
node validate-json.mjs <schema.json> <data.json>
```

## 纪律

- 不把工具依赖装到 C 盘，不改全局 npm。
- 不碰 `D:\Apps\守中致通` 与 `D:\Data\ShouzhongZhitong`。
- 视觉对比基线放 E 盘工作目录；截图是证据，不冒充线上页面。