# 样式库 · styles/

外观系统的**代码本体**。十条基底、五种增量、七个留档风格、四个冷光预设，全部以真实 CSS 落在这里，页面直接引用即可，不再重写一遍。

```
应用/styles/
├── bases.css          10 基底 × 昼/夜 令牌 + .ui-* 组件层
├── increments.css     5 增量（micro / kinetic / parallax / cursor / voice）
├── depth.css          Z 轴、统一底板、动效与响应式落点
├── settings.css       设置面板 UI
├── soviet.css         今日任务 / 今日方法的苏维埃波局部皮肤
├── archive.css        7 个已删/已合并风格 + 冷光四预设参数
├── style-lib.js       运行时：读配置 → 套到 [data-wb-module]
├── 预览-全风格.html    20 套基底实样 + 增量演示 + 档案区（双击即开）
└── README.md          本文件
```

## 一、怎么用

整页（总装面）：

```html
<html data-base="coldlight" data-theme="night" data-inc="micro kinetic">
```

模块级换肤（这就是「每个模块都能换」的落点）：

```html
<section data-wb-module="K1">…</section>
```

`style-lib.js` 会按 `localStorage['cf-style-config']` 给它套上 `data-base / data-theme / data-inc`；没有配置时回落 `style-registry.json` 的 `defaults` 列。

局部试穿一个未入册风格（不污染基底库）：

```html
<section data-archive="newspaper" data-theme="day">…</section>
```

冷光四档（同一基底换参数，不算四条风格）：

```html
<section data-base="coldlight" data-theme="night" data-cold="hud" data-scan="1">
```

## 二、令牌清单（与 style-registry.json 同步，禁止别名）

| 令牌 | 含义 |
|---|---|
| `--bg` `--panel` `--mut` | 底 / 面 / 弱底 |
| `--tx` `--tx2` `--tx3` | 正文 / 次文 / 注文 |
| `--line` `--bw` `--r` | 线 / 线宽 / 圆角 |
| `--acc` `--acc2` `--on` | 强调 / 次强调 / 强调上的字色 |
| `--shadow` | 唯一投影，基底自带 |
| `--fd` | 标题字族（衬线/无衬线由基底决定） |
| `--grid` `--halo` `--hue` `--scan` `--depth` | 冷光专用氛围参数 |
| `--fs` `--lh` `--sp1..6` `--dur1..3` `--ease` | 字号 / 行高 / 间距 / 时长 / 曲线 |

十条基底的主色（昼 / 夜强调色）：

| 基底 | 昼 acc | 夜 acc |
|---|---|---|
| paper 纸·合 | `#1a1a1a` | `#e8ece9` |
| claude | `#c96442` | `#e0805f` |
| deepseek | `#4d6bfe` | `#8fa8ff` |
| gpt | `#10a37f` | `#3fd6ac` |
| gemini（后备） | `#7b5cff` | `#a78bff` |
| coldlight 冷光·合 | `#0e7c9b` | `#48d6b0` |
| soviet | `#b23a2b` | `#e35b45` |
| glass（暂留） | `#3aa0ff` | `#6cc4ff` |
| ledger | `#2f5d62` | `#7fbcbf` |
| kraft（暂留） | `#8c3f2b` | `#d4795c` |

## 三、级联与优先级

```
L0 令牌（本目录，不改）
 └ L1 全局 html 上的 data-base / data-theme / data-inc
    └ L2 模块 [data-wb-module]
       └ L3 实例（单页 ≤20 处，写 data-base 覆盖）
          └ L4 试穿（data-archive，不落配置）
```

- 一模块只允许一个基底；增量 ≤3。
- 同域不混明暗：域内若出现两个主题，先改域默认，再谈例外。
- 阅读区（K1 / K5 / K6 / B1 / B3）增量只留 micro。
- 冷光夜版必须整屏，不得嵌进浅色页。

## 四、各基底禁忌（写进代码注释，评审时照此判）

- paper：零装饰动画、正文不用彩色底、标题才用衬线
- claude：正文不发光、光晕 alpha ≤ 0.16、荧光只做描边
- deepseek：公式不超过三色、状态色不超 3 种、只读卡必须有标识
- gpt：不撒花、不倒计时红闪、不自动跳题
- gemini：渐变不做正文底、柔光只做背景、不叠第二层光晕
- coldlight：荧光不进正文、同屏只一个冷光区、扫描线只给工具与门禁
- soviet：砖红 ≤35%、颗粒 ≤0.16、不做长文底
- glass：模糊只做背景、不叠双层玻璃、对比不足先降模糊
- ledger：不用渐变、状态色只给状态点、失败用琥珀不用品红
- kraft：不做满屏牛皮、只用于时间轴与史料、纹理 ≤0.2

## 五、增量说明

| 增量 | 默认 | 作用域 | 关闭后 |
|---|---|---|---|
| micro | 开 | 全站 | 无悬停位移 |
| kinetic | 开·低 | 全站 | 仅状态切换 |
| parallax | 关 | S1 / K3 / K4 / K7 | 静态背景 |
| cursor | 关 | S1 / T1–T4（禁 K1 K5 K6 B1 B3） | 系统光标 |
| voice | 关 | K1 / K5 / T2 | 纯文本 |

`voice` 目前只有界面与播报态，**未接浏览器语音接口**，代码里以 `data-state` 预留。

## 六、验证

- 打开 `预览-全风格.html`：20 套基底、5 增量、7 档案、4 冷光预设一次看全。
- 主题切换后等约 1.8s 再截图，否则会抓到过渡灰纱。
- 20 组对比度（10 基底 × 昼/夜）目前**没有接入正式门禁**：P0-2 的 `check-contrast.js` 已按用户要求撤回，仅留在 `交接/.../交付-P0-2/撤回/`。重新接入前，注册表与本文色值都只是设计值；不得声称 20/20 已通过。

## 七、改法

1. 只改令牌：动 `bases.css`，同步 `应用/config/style-registry.json`，`styleVersion` 升位。
2. 加新基底：加一段 `[data-base="x"][data-theme="day|night"]` → 进 registry → 进预览页 `BASES` 数组。
3. 复活档案风格：从 `archive.css` 摘出那一段，改成正式基底走第 2 步；不要直接引用 `data-archive`。
4. 前端页面接入：`<link>` 两个 CSS + `style-lib.js`，给模块加 `data-wb-module`，其余不动。
