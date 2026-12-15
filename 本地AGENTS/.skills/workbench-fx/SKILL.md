---
name: workbench-fx
description: 学业工作台的视觉与交互层改动：三维视差、光标特效、昼夜主题同步、工具悬浮窗、动效降级。当用户说「不够科幻」「层深不够」「光标没有动效」「视差看不出来」「巧传成范不跟昼夜」「独立窗口怎么跳浏览器了」「悬浮窗」或要改 depth.css / cursor-fx / tool-bridge / settings 动效开关时使用。
---

# 学业工作台 · 视觉与交互层

## 先读

1. `学业工作台\应用\styles\depth.css`（层深与视差）
2. `学业工作台\应用\config\settings.js`（动效开关与 `--px/--py/--sy` 唯一写入点）
3. `学业工作台\应用\src\modules\cursor-fx.js`
4. `学业工作台\应用\src\modules\tool-bridge.js`
5. `学业工作台\应用\docs\风格契约.md`

## 硬规则

- `--px`、`--py`、`--sy` 只由 `settings.js` 写；CSS 只读。
- 动效只用 `transform` / `opacity`；过渡 ≤400ms。
- `prefers-reduced-motion` 必须同时复位 `transform` 与 `perspective`，并在 `html.fx-off` 下同样静止。
- 跨源 iframe 不能靠 `contentDocument` 改样式：8090 与 8772/file 不同源，必须 `postMessage({type:'wb-theme'})`。
- 不改 `网页版/`；只改源。

## 三维配方

- 场景根：`body.wb-parallax .wb-depth { perspective: 1000px; transform-style: preserve-3d; }`
- 三层平面分别用不同 `translateZ`，同时带 `rotateY(var(--px)*Ndeg)` 与 `rotateX(var(--py)*Ndeg)`，形成三个自由度：
  - grid：`-70px`，3deg
  - bloom：`30px`，2deg
  - ticks：`90px`，5deg
- 门厅整体只做 2deg 内的俯仰，不做整页旋转，避免文字发虚。
- 指针值按 `-0.5…0.5` 设计；放大位移只加系数，不改 `settings.js` 的归一化。

## 光标

- `cursor-fx.js` 是 canvas 彗尾，默认启用；`?fx=0` 或 `localStorage['wb-cursor-fx']='0'` 关闭。
- 日间白底会吃掉 `screen` 混合：`body[data-theme="light"] #cursorFx { mix-blend-mode: multiply; opacity:.62 }`。
- 输入类控件上不炸火花；触屏不显示。

## 主题与悬浮窗

- `tool-bridge.js` 负责两件事：同步外观、接收工具发来的导航消息。
- 同步：`#toolEmbed iframe` 与 `#floatBound iframe` 都要覆盖；iframe `load` 后再发一次。
- 悬浮：`#floatBound` 内 `.float-window`，可拖、可缩放（`resize:both`，最小 320×260）；浏览器出口只留右上角 ↗。
- 独立窗口 URL 带 `?theme=dark|light`；巧传成范入口脚本读 `theme` 参数并监听 `wb-theme`。

## 验证

```powershell
cd E:\高中系统工程\学业工作台\应用
node ..\..\本地AGENTS\.skills\workbench-fx\scripts\check-fx.mjs
node scripts\check-motion.mjs
pwsh scripts\check-all.ps1
```

页面可见改动必须用真实浏览器截图确认；`check-render` 只看文本与节点，不看层深。

## 不做

- 不为“更科幻”加粒子库、WebGL 或运行时依赖。
- 不在多个 CSS 里重复定义 `--r/--bw/--font-body`。
- 不用 `!important` 抢动效，除非在 reduce / fx-off 降级块。