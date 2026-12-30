# 守中致通 · 本地开发验证工具箱（dev-kit）

位置：`E:\高中系统工程\本地AGENTS\工具\dev-kit`
原则：工具放 E 盘、依赖装本地、复用系统 Edge、不下载 Chromium、不碰 `D:\Apps\守中致通` 与 `D:\Data\ShouzhongZhitong`。
定位：给“稳定覆盖版”和后续阶段数据包补上**真浏览器截图、视觉回归、可访问性扫描、内容契约校验**四类可复用的质量能力。

## 一、新装工具（npm 本地依赖，不污染全局）

| 包 | 版本 | 用途 |
| --- | --- | --- |
| `playwright-core` | 1.66.1 | 驱动本机 Edge 做真浏览器渲染、点击、控制台错误检查；不下载浏览器 |
| `pixelmatch` | 7.2.0 | 两张截图逐像素对比，发现 UI 回归 |
| `pngjs` | 7.0.0 | 读写 PNG，配合视觉回归 |
| `ajv` + `ajv-formats` | 8.20.0 / 3.0.1 | JSON Schema 校验，守住内容包与模块契约 |
| `axe-core` | 4.14.1 | 页面可访问性与对比度自动扫描 |

安装位置：`E:\高中系统工程\本地AGENTS\工具\dev-kit\node_modules`。

## 二、已有工具（不重复安装）

| 已有能力 | 位置 | 用途 |
| --- | --- | --- |
| Node 22 / npm 10 | 系统 PATH | 运行构建与脚本 |
| Python 3.13 + PIL / numpy / PyYAML | 系统 PATH | 图像处理、数据检查 |
| Electron + electron-builder + 自带 ajv | `学业工作台\应用\desktop\node_modules` | 桌面外壳与安装包构建 |
| Edge | `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe` | 真浏览器渲染与截图 |
| 构建/闸门脚本 | `学业工作台\应用\scripts\build-all.ps1`、`check-all.ps1` 等 | 构建与 27 项检查 |
| PowerShell 7 | 系统 PATH | 运维与批处理 |
| 项目技能 37 个 | `本地AGENTS\.skills` | 工作流与领域约束 |
| 平台浏览器技能 | `playwright-browser-automation`、`chrome-devtools` 等 | 交互式页面调试 |

## 三、可直接运行的命令

在 `E:\高中系统工程\本地AGENTS\工具\dev-kit` 目录下：

```powershell
# 1. 工具箱自检（启动 Edge 截图 + 自比对 + Schema 校验）
node verify-kit.mjs

# 2. 给本地 HTML 或线上地址截图（可加 --full 整页）
node shot.mjs "E:\高中系统工程\学业工作台\料\学习运营\期末冲刺-2026-12\高一上期末全景.html" ".\out\final.png" 1440 900 --full

# 3. 视觉回归：对比两张截图，第三张是差异图；有差异时退出码为 1
node diff.mjs ".\out\before.png" ".\out\after.png" ".\out\diff.png"

# 4. 可访问性扫描（serious / critical 级问题会让退出码为 1）
node a11y.mjs "file:///E:/高中系统工程/学业工作台/料/学习运营/期末冲刺-2026-12/高一上期末全景.html"

# 5. JSON Schema 校验
node validate-json.mjs ".\schema.json" ".\data.json"
```

## 四、在“稳定覆盖版”里怎么用

- 改 UI 前：先 `shot.mjs` 拍基线；改完再拍一次，`diff.mjs` 看是否误伤其他区域。
- 改页面后：`shot.mjs` 同时收集 `pageerror` 与 `console.error`，有错误退出码为 1。
- 改对比度/主题/按钮热区：`a11y.mjs` 扫一遍，再接项目原有 `check-all.ps1`。
- 改内容包或模块契约：`validate-json.mjs` 先过契约，再跑构建。
- 不替代原有闸门：`build-all.ps1`、`check-all.ps1` 仍是总闸；dev-kit 是补在 UI 与契约层的细粒度验证。

## 五、装配策略（五条准入）

1. 只装现在用得到的，不为“看起来高级”装大包。
2. 复用已有：能用 Electron / Edge / Python 现有库解决的不重复装。
3. 不下载浏览器内核：`playwright-core` + 系统 Edge。
4. 工具放 `本地AGENTS\工具`，依赖本地化、不污染全局 npm。
5. 每个工具都要有验证命令；跑不通的不算装配好。