# 力的合成与分解 · 平行四边形定则（实验室攻坚件 v1）

> P-300 巧传成范 · 第十三次接力（2026-12-29）｜模块 id：`lab.forces.parallelogram`｜目标 hash：`#parallelogram`
> 性质：**可直接打开运行的可运行件**（不是清单）；合入步骤见 `candidate-patch-merge.json`，由主线执行。

## 文件

| 文件 | 作用 |
|---|---|
| `力的合成与分解.html` | 独立页面（离线，无外链），双模式：合成（F1、F2 → R）/ 分解（R → F1、F2），三角形定则开关，保存读数（事件） |
| `parallelogram-core.js` | 纯函数核心：`resolve` / `resolveByDirs` / `decompose` / `components` / `triangle`（Node 可测） |
| `parallelogram-view.js` | Canvas 2D 视图：平行四边形、分力 / 合力箭头、夹角弧、三角形定则、拖拽命中 |
| `accept.mjs` | 验收脚本（26 项）：核心数值 17 项 + 页面静态结构 9 项 |
| `evidence/` | 运行态截图（见下） |
| `candidate-patch-merge.json` | 合入候选（5 步，交主线） |

## 怎么开

双击 `力的合成与分解.html`；或本地起服务后访问 `…/力的合成与分解.html#parallelogram`。
深链参数：`#parallelogram?f1=3&f2=4&theta=90`。
交互：拖 F1 / F2 端点（合成模式）、拖 R 端点（分解模式）；键盘 ← → 调 θ，R 重置，T 三角形定则。

## 验收命令

```powershell
node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-300\交付\实验室-力的合成与分解\accept.mjs"
```

## 运行态证据（2026-12-29，托管浏览器 Playwright，本地 http.server）

| 证据 | 结果 |
|---|---|
| `evidence/parallelogram-03-fixed.png` | 合成默认 F1=3、F2=4、θ=90° → 读数 R=5.00 N、与 F1 夹角 53.1°、校验 25.00 = 25.00 |
| `evidence/parallelogram-05-compose-triangle.png` | 三角形定则开启：F2 首尾平移到 F1 末端（橙色虚线） |
| `evidence/parallelogram-06-decompose-v3.png` | 分解 R=10、α=30°、β=45° → F1=7.32、F2=5.18，重建 10.00 N / 方向 0.0°；记录表 1 条 |
| 交互实测（evaluate） | F1=5、F2=5、θ=120° → R=5.00、60.0°；θ=0° → R=10.00；保存读数 → 事件 schema v1.1（`at` / `reasonCode`） |

## 与已有件的关系

- 不是 `#equilibrium`（共点力动态平衡·拓展）；本件是**力的合成本体演示**，对应 WL-3-4 实验 WL-06《验证力的平行四边形定则》。
- 事件：`schema=shouzhong/tool-usage-event/v1.1`、`event=complete`、`sectionId=WL-3-4`、`targetId=物理演示.html#parallelogram`、`targetType=lab-anchor`、`reasonCode=待接-待登记`（登记前）。点击 / 保存 ≠ 掌握，不写已过关。

## 边界

- 只写本目录（`回执/P-300/交付/`）；未改 `应用/`、`content/`。
- 单位：力按 N 记（输入未给单位不臆造其它单位）；角度按度。
